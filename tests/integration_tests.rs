use base64::{Engine as _, engine::general_purpose::STANDARD as B64};
use futures_util::{SinkExt, StreamExt};
use reqwest::{Client, StatusCode, multipart};
use rustlatex::{
    AppState,
    archive::build_project_zip,
    build::parse_tex_log,
    build_router,
    db::Database,
};
use serde_json::{Value, json};
use std::{
    collections::{HashMap, HashSet},
    io::Cursor,
    net::SocketAddr,
    time::Duration,
};
use tempfile::NamedTempFile;
use tokio::{net::TcpListener, task::JoinHandle};
use tokio_tungstenite::{connect_async, tungstenite::Message as WsMsg};
use yrs::{
    Doc, GetString, ReadTxn, StateVector, Text, Transact, Update,
    updates::{decoder::Decode, encoder::Encode},
};
use zip::ZipArchive;

struct TestServer {
    addr: SocketAddr,
    handle: JoinHandle<()>,
}

impl TestServer {
    async fn start_with_db(db: Database) -> Self {
        let state = AppState::new(db);
        let app = build_router(state);
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let handle = tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });
        Self { addr, handle }
    }

    async fn start_in_memory() -> Self {
        let db = Database::open_in_memory().unwrap();
        Self::start_with_db(db).await
    }

    fn url(&self, path: &str) -> String {
        format!("http://{}{}", self.addr, path)
    }

    fn ws_url(&self, path: &str) -> String {
        format!("ws://{}{}", self.addr, path)
    }
}

impl Drop for TestServer {
    fn drop(&mut self) {
        self.handle.abort();
    }
}

fn client_with_cookies() -> Client {
    Client::builder().cookie_store(true).build().unwrap()
}

#[tokio::test]
async fn test_projects_invites_expiry_revocation_and_cross_project_isolation() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let guest1 = client_with_cookies();
    let guest2 = client_with_cookies();

    // 1. Owner creates Project A and Project B
    let proj_a: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Project Alpha", "owner_name": "Alice", "template": "article" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let proj_a_id = proj_a["project"]["id"].as_str().unwrap().to_string();

    let proj_b: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Project Beta", "owner_name": "Alice", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let proj_b_id = proj_b["project"]["id"].as_str().unwrap().to_string();

    // 2. Expiring invitation token (1 second)
    let exp_inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", proj_a_id)))
        .json(&json!({ "label": "Short lived", "expires_in_seconds": 1 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let exp_token = exp_inv["token"].as_str().unwrap();
    tokio::time::sleep(Duration::from_millis(1250)).await;

    let exp_res = guest1
        .post(srv.url(&format!("/api/invites/{}/redeem", exp_token)))
        .json(&json!({ "display_name": "Bob" }))
        .send()
        .await
        .unwrap();
    assert_eq!(exp_res.status(), StatusCode::GONE);

    // 3. Revoked invitation link
    let rev_inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", proj_a_id)))
        .json(&json!({ "label": "Will revoke", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let rev_inv_id = rev_inv["invite"]["id"].as_str().unwrap();
    let rev_token = rev_inv["token"].as_str().unwrap();

    let del_inv = owner
        .delete(srv.url(&format!("/api/projects/{}/invites/{}", proj_a_id, rev_inv_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(del_inv.status(), StatusCode::OK);

    let rev_redeem = guest1
        .post(srv.url(&format!("/api/invites/{}/redeem", rev_token)))
        .json(&json!({ "display_name": "Bob" }))
        .send()
        .await
        .unwrap();
    assert_eq!(rev_redeem.status(), StatusCode::GONE);

    // 4. Valid single-use invite redeemed by Guest 1, rejected for Guest 2
    let good_inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", proj_a_id)))
        .json(&json!({ "label": "One seat", "expires_in_seconds": 3600, "max_uses": 1 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let good_token = good_inv["token"].as_str().unwrap();

    let join1 = guest1
        .post(srv.url(&format!("/api/invites/{}/redeem", good_token)))
        .json(&json!({ "display_name": "Bob" }))
        .send()
        .await
        .unwrap();
    assert_eq!(join1.status(), StatusCode::OK);
    let join1_json: Value = join1.json().await.unwrap();
    let bob_member_id = join1_json["member"]["id"].as_str().unwrap().to_string();

    let join2 = guest2
        .post(srv.url(&format!("/api/invites/{}/redeem", good_token)))
        .json(&json!({ "display_name": "Charlie" }))
        .send()
        .await
        .unwrap();
    assert_eq!(join2.status(), StatusCode::GONE);

    // 5. Guest 1 can access Project A, CANNOT access Project B (cross-project isolation)
    let ok_a = guest1
        .get(srv.url(&format!("/api/projects/{}", proj_a_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(ok_a.status(), StatusCode::OK);

    for forbidden_path in [
        format!("/api/projects/{}", proj_b_id),
        format!("/api/projects/{}/files", proj_b_id),
        format!("/api/projects/{}/export.zip", proj_b_id),
        format!("/api/projects/{}/pdf", proj_b_id),
    ] {
        let r = guest1.get(srv.url(&forbidden_path)).send().await.unwrap();
        assert_eq!(r.status(), StatusCode::FORBIDDEN, "expected 403 on {}", forbidden_path);
    }

    // Editor cannot create invites
    let ed_inv = guest1
        .post(srv.url(&format!("/api/projects/{}/invites", proj_a_id)))
        .json(&json!({ "label": "Sneaky" }))
        .send()
        .await
        .unwrap();
    assert_eq!(ed_inv.status(), StatusCode::FORBIDDEN);

    // 6. Owner revokes Bob -> Bob immediately loses access to API, ZIP, PDF
    let revoke = owner
        .delete(srv.url(&format!("/api/projects/{}/members/{}", proj_a_id, bob_member_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(revoke.status(), StatusCode::OK);

    for blocked in [
        format!("/api/projects/{}", proj_a_id),
        format!("/api/projects/{}/export.zip", proj_a_id),
        format!("/api/projects/{}/pdf", proj_a_id),
    ] {
        let r = guest1.get(srv.url(&blocked)).send().await.unwrap();
        assert_eq!(r.status(), StatusCode::FORBIDDEN, "expected revoked 403 on {}", blocked);
    }
}

#[tokio::test]
async fn test_yrs_crdt_convergence_after_disconnect_and_server_restart() {
    let tmp_db = NamedTempFile::new().unwrap();
    let db_path = tmp_db.path().to_path_buf();

    // Start Server Instance 1
    let db1 = Database::open(&db_path).unwrap();
    let srv1 = TestServer::start_with_db(db1).await;
    let owner = client_with_cookies();
    let guest = client_with_cookies();

    let created: Value = owner
        .post(srv1.url("/api/projects"))
        .json(&json!({ "title": "CRDT Test", "owner_name": "Alice", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let owner_token = created["member_token"].as_str().unwrap().to_string();

    let inv: Value = owner
        .post(srv1.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "label": "Peer", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let joined: Value = guest
        .post(srv1.url(&format!("/api/invites/{}/redeem", inv["token"].as_str().unwrap())))
        .json(&json!({ "display_name": "Bob" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let bob_token = joined["member_token"].as_str().unwrap().to_string();

    let files_resp: Value = owner
        .get(srv1.url(&format!("/api/projects/{}/files", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let file_id = files_resp["files"][0]["id"].as_str().unwrap().to_string();

    // Connect both Alice and Bob over WebSocket
    let (mut ws_alice, _) = connect_async(srv1.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, owner_token
    )))
    .await
    .unwrap();
    let (mut ws_bob, _) = connect_async(srv1.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, bob_token
    )))
    .await
    .unwrap();

    let doc_alice = Doc::with_client_id(1001);
    let doc_bob = Doc::with_client_id(2002);
    let _ = doc_alice.get_or_insert_text("content");
    let _ = doc_bob.get_or_insert_text("content");

    // Helper to subscribe and apply sync_state
    async fn subscribe_doc(
        ws: &mut tokio_tungstenite::WebSocketStream<
            tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>,
        >,
        doc: &Doc,
        file_id: &str,
    ) -> StateVector {
        let sv = doc.transact().state_vector().encode_v1();
        ws.send(WsMsg::Text(
            json!({
                "type": "subscribe_file",
                "file_id": file_id,
                "state_vector_b64": B64.encode(sv),
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        loop {
            let msg = tokio::time::timeout(Duration::from_secs(5), ws.next())
                .await
                .unwrap()
                .unwrap()
                .unwrap();
            if let WsMsg::Text(txt) = msg {
                let v: Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "sync_state" && v["file_id"] == file_id {
                    let diff = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                    let u = Update::decode_v1(&diff).unwrap();
                    doc.transact_mut().apply_update(u).unwrap();
                    let server_sv_bytes = B64.decode(v["server_sv_b64"].as_str().unwrap()).unwrap();
                    return StateVector::decode_v1(&server_sv_bytes).unwrap();
                }
            }
        }
    }

    subscribe_doc(&mut ws_alice, &doc_alice, &file_id).await;
    subscribe_doc(&mut ws_bob, &doc_bob, &file_id).await;

    let initial_text = doc_alice.get_or_insert_text("content").get_string(&doc_alice.transact());
    assert_eq!(
        initial_text,
        doc_bob.get_or_insert_text("content").get_string(&doc_bob.transact())
    );

    // Bob goes OFFLINE!
    ws_bob.close(None).await.unwrap();
    drop(ws_bob);

    // Find target line index inside the same paragraph line
    let target_pos = initial_text.find("Write your first paragraph here.").unwrap() as u32;

    // Alice edits the line while online and waits for SQLite persist-before-ack
    let sv_before_alice = doc_alice.transact().state_vector();
    {
        let ytext = doc_alice.get_or_insert_text("content");
        let mut txn = doc_alice.transact_mut();
        ytext.insert(&mut txn, target_pos, "[ALICE-EDIT] ");
    }
    let alice_update = doc_alice.transact().encode_state_as_update_v1(&sv_before_alice);
    ws_alice
        .send(WsMsg::Text(
            json!({
                "type": "doc_update",
                "file_id": file_id,
                "update_b64": B64.encode(&alice_update),
                "client_msg_id": "alice-1",
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

    // Wait for explicit ack
    loop {
        let msg = tokio::time::timeout(Duration::from_secs(5), ws_alice.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = msg {
            let v: Value = serde_json::from_str(&txt).unwrap();
            if v["type"] == "ack" && v["client_msg_id"] == "alice-1" {
                assert!(v["revision"].as_i64().unwrap() >= 2);
                break;
            }
        }
    }

    // Bob edits the EXACT SAME line OFFLINE (simulating local IndexedDB edit)
    {
        let ytext = doc_bob.get_or_insert_text("content");
        let mut txn = doc_bob.transact_mut();
        ytext.insert(&mut txn, target_pos + 32, " [BOB-OFFLINE-EDIT]");
    }

    // Bob reconnects, syncs server state, and pushes offline CRDT delta!
    let (mut ws_bob2, _) = connect_async(srv1.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, bob_token
    )))
    .await
    .unwrap();
    let server_sv = subscribe_doc(&mut ws_bob2, &doc_bob, &file_id).await;
    let bob_missing = doc_bob.transact().encode_state_as_update_v1(&server_sv);
    assert!(bob_missing.len() > 2);

    ws_bob2
        .send(WsMsg::Text(
            json!({
                "type": "doc_update",
                "file_id": file_id,
                "update_b64": B64.encode(&bob_missing),
                "client_msg_id": "bob-offline-1",
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

    // Wait for Bob's ack
    loop {
        let msg = tokio::time::timeout(Duration::from_secs(5), ws_bob2.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = msg {
            let v: Value = serde_json::from_str(&txt).unwrap();
            if v["type"] == "ack" && v["client_msg_id"] == "bob-offline-1" {
                break;
            }
        }
    }

    // Alice receives Bob's broadcast doc_update and applies it
    loop {
        let msg = tokio::time::timeout(Duration::from_secs(5), ws_alice.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = msg {
            let v: Value = serde_json::from_str(&txt).unwrap();
            if v["type"] == "doc_update" && v["file_id"] == file_id {
                let bytes = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                let u = Update::decode_v1(&bytes).unwrap();
                doc_alice.transact_mut().apply_update(u).unwrap();
                break;
            }
        }
    }

    let alice_final = doc_alice.get_or_insert_text("content").get_string(&doc_alice.transact());
    let bob_final = doc_bob.get_or_insert_text("content").get_string(&doc_bob.transact());
    assert_eq!(alice_final, bob_final);
    assert!(alice_final.contains("[ALICE-EDIT]"));
    assert!(alice_final.contains("[BOB-OFFLINE-EDIT]"));

    // Shut down Server 1 and restart Server 2 on the SAME SQLite file!
    drop(ws_alice);
    drop(ws_bob2);
    drop(srv1);

    let db2 = Database::open(&db_path).unwrap();
    let srv2 = TestServer::start_with_db(db2).await;

    let file_after_restart: Value = Client::new()
        .get(srv2.url(&format!("/api/projects/{}/files/{}", project_id, file_id)))
        .bearer_auth(&owner_token)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(file_after_restart["content"].as_str().unwrap(), alice_final);

    // Also verify a fresh WebSocket client gets the exact converged CRDT state after restart
    let (mut ws_fresh, _) = connect_async(srv2.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, owner_token
    )))
    .await
    .unwrap();
    let doc_fresh = Doc::with_client_id(3003);
    let _ = doc_fresh.get_or_insert_text("content");
    subscribe_doc(&mut ws_fresh, &doc_fresh, &file_id).await;
    assert_eq!(
        doc_fresh.get_or_insert_text("content").get_string(&doc_fresh.transact()),
        alice_final
    );
}

#[tokio::test]
async fn test_revoked_member_live_websocket_closes_immediately() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let guest = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Kick Test", "owner_name": "Alice" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    let inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let joined: Value = guest
        .post(srv.url(&format!("/api/invites/{}/redeem", inv["token"].as_str().unwrap())))
        .json(&json!({ "display_name": "Eve" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let eve_id = joined["member"]["id"].as_str().unwrap().to_string();
    let eve_token = joined["member_token"].as_str().unwrap().to_string();

    let (mut ws_eve, _) = connect_async(srv.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, eve_token
    )))
    .await
    .unwrap();

    // Wait for initial welcome frame
    let first = tokio::time::timeout(Duration::from_secs(3), ws_eve.next())
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    assert!(matches!(first, WsMsg::Text(_)));

    // Owner revokes Eve while her WebSocket is open
    let rev = owner
        .delete(srv.url(&format!("/api/projects/{}/members/{}", project_id, eve_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(rev.status(), StatusCode::OK);

    // Assert Eve receives revoked notice and her live WS closes with 4003
    let mut saw_revoked = false;
    let mut saw_close_4003 = false;
    let deadline = tokio::time::Instant::now() + Duration::from_secs(3);
    while tokio::time::Instant::now() < deadline {
        match tokio::time::timeout(Duration::from_secs(2), ws_eve.next()).await {
            Ok(Some(Ok(WsMsg::Text(t)))) => {
                let v: Value = serde_json::from_str(&t).unwrap();
                if v["type"] == "revoked" {
                    saw_revoked = true;
                }
            }
            Ok(Some(Ok(WsMsg::Close(frame)))) => {
                if let Some(cf) = frame
                    && cf.code == tokio_tungstenite::tungstenite::protocol::frame::coding::CloseCode::Library(4003)
                {
                    saw_close_4003 = true;
                }
                break;
            }
            Ok(None) => break,
            _ => break,
        }
    }
    assert!(saw_revoked, "expected revoked JSON event before WS close");
    assert!(saw_close_4003, "expected WS close code 4003 on member revocation");

    // Reconnecting WS must be rejected with HTTP 403
    let reconnect = connect_async(srv.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, eve_token
    )))
    .await;
    assert!(reconnect.is_err());
}

#[tokio::test]
async fn test_zip_round_trip_byte_for_byte_and_security_validation() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    // Realistic binary PNG header + random non-UTF8 payload
    let fake_png: Vec<u8> = vec![
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0xFF, 0xFE, 0x42, 0x99, 0x11,
    ];
    let originals: Vec<(String, Vec<u8>)> = vec![
        (
            "paper.tex".to_string(),
            b"\\documentclass{article}\n\\begin{document}\n\\input{sections/intro}\n\\end{document}\n".to_vec(),
        ),
        (
            "sections/intro.tex".to_string(),
            b"\\section{Intro}\nHello binary asset!\n".to_vec(),
        ),
        (
            "refs/bib.bib".to_string(),
            b"@book{k, title={T}, author={A}, year={2026}}\n".to_vec(),
        ),
        ("figures/plot.png".to_string(), fake_png.clone()),
    ];

    let zip_bytes = build_project_zip(&originals).unwrap();
    let form = multipart::Form::new()
        .text("title", "ZIP Roundtrip")
        .text("owner_name", "Alice")
        .part(
            "file",
            multipart::Part::bytes(zip_bytes)
                .file_name("roundtrip.zip")
                .mime_str("application/zip")
                .unwrap(),
        );

    let import_resp = owner
        .post(srv.url("/api/projects/import-zip"))
        .multipart(form)
        .send()
        .await
        .unwrap();
    assert_eq!(import_resp.status(), StatusCode::CREATED);
    let imported: Value = import_resp.json().await.unwrap();
    let project_id = imported["project"]["id"].as_str().unwrap();
    // Auto-detected main file should be paper.tex
    assert_eq!(imported["project"]["main_file"].as_str().unwrap(), "paper.tex");

    // Export ZIP and verify byte-for-byte identity for EVERY entry
    let export_bytes = owner
        .get(srv.url(&format!("/api/projects/{}/export.zip", project_id)))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();

    let mut archive = ZipArchive::new(Cursor::new(export_bytes)).unwrap();
    assert_eq!(archive.len(), originals.len());
    let mut exported_map: HashMap<String, Vec<u8>> = HashMap::new();
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).unwrap();
        let name = entry.name().unwrap().to_string();
        let mut buf = Vec::new();
        std::io::Read::read_to_end(&mut entry, &mut buf).unwrap();
        exported_map.insert(name, buf);
    }
    for (path, orig_bytes) in &originals {
        assert_eq!(
            exported_map.get(path).expect("missing exported entry"),
            orig_bytes,
            "byte mismatch on {}",
            path
        );
    }

    // Security check: path traversal ZIP must be rejected with 400
    let evil_zip = build_project_zip(&[("../escape.tex".to_string(), b"bad".to_vec())]).unwrap();
    let evil_form = multipart::Form::new().part(
        "file",
        multipart::Part::bytes(evil_zip)
            .file_name("evil.zip")
            .mime_str("application/zip")
            .unwrap(),
    );
    let evil_resp = owner
        .post(srv.url("/api/projects/import-zip"))
        .multipart(evil_form)
        .send()
        .await
        .unwrap();
    assert_eq!(evil_resp.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn test_pdf_compilation_last_good_pdf_stale_revision_and_clickable_errors() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Build Pipeline", "owner_name": "Alice", "template": "article" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // 1. Initial successful build (using deterministic builtin engine)
    let build1: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "builtin" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(build1["build"]["status"], "succeeded");
    assert_eq!(build1["build"]["source_revision"], 1);
    assert_eq!(build1["project"]["last_good_revision"], 1);

    let pdf_resp1 = owner
        .get(srv.url(&format!("/api/projects/{}/pdf", project_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(pdf_resp1.status(), StatusCode::OK);
    assert_eq!(pdf_resp1.headers()["x-rustlatex-build-revision"], "1");
    assert_eq!(pdf_resp1.headers()["x-rustlatex-current-revision"], "1");
    let pdf1_bytes = pdf_resp1.bytes().await.unwrap();
    assert!(pdf1_bytes.starts_with(b"%PDF-1.4"));
    assert!(pdf1_bytes.ends_with(b"%%EOF\n"));

    // 2. Edit main.tex to introduce an intentional syntax error on line 5
    let broken_tex = "\\documentclass{article}\n\\begin{document}\n\\section{Broken}\n\\begin{itemize}\n  \\item Missing end itemize!\n\\end{document}\n";
    let upd = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": broken_tex }))
        .send()
        .await
        .unwrap();
    assert_eq!(upd.status(), StatusCode::CREATED);

    // Before compiling, PDF headers should reflect stale revision (build=1, current=2)
    let stale_pdf = owner
        .get(srv.url(&format!("/api/projects/{}/pdf", project_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(stale_pdf.headers()["x-rustlatex-build-revision"], "1");
    assert_eq!(stale_pdf.headers()["x-rustlatex-current-revision"], "2");

    // 3. Compile broken document -> fails with clickable file:line diagnostic, KEEPS last-good PDF!
    let build2: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "builtin" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(build2["build"]["status"], "failed");
    assert_eq!(build2["build"]["source_revision"], 2);
    assert_eq!(build2["project"]["last_good_revision"], 1);
    let diags = build2["build"]["diagnostics"].as_array().unwrap();
    assert!(!diags.is_empty());
    assert!(diags.iter().any(|d| d["file"] == "main.tex" && d["line"].as_u64().is_some()));

    // Last-good PDF from rev #1 is still served intact!
    let pdf_after_fail = owner
        .get(srv.url(&format!("/api/projects/{}/pdf", project_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(pdf_after_fail.status(), StatusCode::OK);
    assert_eq!(pdf_after_fail.headers()["x-rustlatex-build-revision"], "1");
    assert_eq!(pdf_after_fail.bytes().await.unwrap(), pdf1_bytes);

    // 4. Verify external TeX/Tectonic log parser extracts file:line and engine incompatibility hints
    let sample_log = "\
error: ./sections/intro.tex:18: Undefined control sequence \\foo
! Missing $ inserted.
l.42 \\alpha + beta
LaTeX Warning: Reference `sec:missing' on page 1 undefined on input line 55.
Fatal Package fontspec Error: The fontspec package requires either XeTeX or LuaTeX.
";
    let known: HashSet<String> = ["main.tex", "sections/intro.tex"]
        .into_iter()
        .map(String::from)
        .collect();
    let parsed = parse_tex_log(sample_log, "main.tex", &known);
    assert!(parsed.iter().any(|d| d.file == "sections/intro.tex" && d.line == Some(18)));
    assert!(parsed.iter().any(|d| d.line == Some(42) && d.message.contains("Missing $")));
    assert!(parsed.iter().any(|d| d.severity == "warning" && d.line == Some(55)));
    assert!(parsed.iter().any(|d| d.message.contains("Engine incompatibility")));
}

#[tokio::test]
async fn test_snapshots_diff_restore_and_comments() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "History Test", "owner_name": "Alice", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // Create named snapshot
    let snap: Value = owner
        .post(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .json(&json!({ "label": "Milestone v1" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let snap_id = snap["snapshot"]["id"].as_str().unwrap().to_string();

    // Edit main.tex
    let edited = "\\documentclass{article}\n\\begin{document}\nUpdated paragraph!\n\\end{document}\n";
    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": edited }))
        .send()
        .await
        .unwrap();

    // Diff snapshot against current workspace
    let diff: Value = owner
        .get(srv.url(&format!("/api/projects/{}/snapshots/{}/diff", project_id, snap_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let diff_files = diff["files"].as_array().unwrap();
    assert_eq!(diff_files.len(), 1);
    assert_eq!(diff_files[0]["path"], "main.tex");
    assert!(diff_files[0]["additions"].as_u64().unwrap() >= 1);

    // Restore snapshot
    let rest: Value = owner
        .post(srv.url(&format!("/api/projects/{}/snapshots/{}/restore", project_id, snap_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(rest["restored"], true);

    // Verify diff is now empty (exact match with restored snapshot)
    let diff_after: Value = owner
        .get(srv.url(&format!("/api/projects/{}/snapshots/{}/diff", project_id, snap_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(diff_after["files"].as_array().unwrap().len(), 0);

    // Collaborative comments CRUD
    let c: Value = owner
        .post(srv.url(&format!("/api/projects/{}/comments", project_id)))
        .json(&json!({ "file_path": "main.tex", "line_number": 6, "body": "Please expand intro" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let cid = c["comment"]["id"].as_str().unwrap();

    let resolved: Value = owner
        .patch(srv.url(&format!("/api/projects/{}/comments/{}", project_id, cid)))
        .json(&json!({ "resolved": true }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(resolved["comment"]["resolved"], true);

    let del = owner
        .delete(srv.url(&format!("/api/projects/{}/comments/{}", project_id, cid)))
        .send()
        .await
        .unwrap();
    assert_eq!(del.status(), StatusCode::OK);
}

#[tokio::test]
async fn test_25_concurrent_users_crdt_stress_and_convergence() {
    use std::time::Instant;

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "25-User Stress Test", "owner_name": "Lead", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let owner_token = created["member_token"].as_str().unwrap().to_string();

    let files_resp: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let file_id = files_resp["files"][0]["id"].as_str().unwrap().to_string();

    let inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "label": "Stress Invite", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let inv_token = inv["token"].as_str().unwrap().to_string();

    let num_users: usize = 25;
    let edits_per_user: usize = 12; // 300 concurrent CRDT SQLite WAL persist-before-ack writes!

    let mut tokens = vec![owner_token.clone()];
    for i in 1..num_users {
        let c = client_with_cookies();
        let joined: Value = c
            .post(srv.url(&format!("/api/invites/{}/redeem", inv_token)))
            .json(&json!({ "display_name": format!("Member{}", i + 1) }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        tokens.push(joined["member_token"].as_str().unwrap().to_string());
    }

    let mut handles = Vec::new();
    let overall_start = Instant::now();

    for (u_idx, tok) in tokens.into_iter().enumerate() {
        let ws_url = srv.ws_url(&format!("/ws/projects/{}?token={}", project_id, tok));
        let fid = file_id.clone();
        handles.push(tokio::spawn(async move {
            let (mut ws, _) = connect_async(&ws_url).await.unwrap();
            let doc = Doc::with_client_id(10_000 + u_idx as u64);
            let _ = doc.get_or_insert_text("content");

            let sv = doc.transact().state_vector().encode_v1();
            ws.send(WsMsg::Text(
                json!({
                    "type": "subscribe_file",
                    "file_id": fid,
                    "state_vector_b64": B64.encode(sv),
                })
                .to_string()
                .into(),
            ))
            .await
            .unwrap();

            // Wait for initial sync_state
            loop {
                let msg = tokio::time::timeout(Duration::from_secs(10), ws.next())
                    .await
                    .unwrap()
                    .unwrap()
                    .unwrap();
                if let WsMsg::Text(txt) = msg {
                    let v: Value = serde_json::from_str(&txt).unwrap();
                    if v["type"] == "sync_state" && v["file_id"] == fid {
                        let diff = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                        let u = Update::decode_v1(&diff).unwrap();
                        doc.transact_mut().apply_update(u).unwrap();
                        break;
                    }
                }
            }

            let mut ack_latencies_ms = Vec::with_capacity(edits_per_user);
            for step in 0..edits_per_user {
                let sv_before = doc.transact().state_vector();
                {
                    let ytext = doc.get_or_insert_text("content");
                    let mut txn = doc.transact_mut();
                    ytext.insert(&mut txn, 0, &format!("% U{}_S{}\n", u_idx, step));
                }
                let delta = doc.transact().encode_state_as_update_v1(&sv_before);
                let msg_id = format!("u{}-s{}", u_idx, step);
                let t_send = Instant::now();
                ws.send(WsMsg::Text(
                    json!({
                        "type": "doc_update",
                        "file_id": fid,
                        "update_b64": B64.encode(&delta),
                        "client_msg_id": msg_id,
                    })
                    .to_string()
                    .into(),
                ))
                .await
                .unwrap();

                loop {
                    let msg = tokio::time::timeout(Duration::from_secs(15), ws.next())
                        .await
                        .unwrap()
                        .unwrap()
                        .unwrap();
                    if let WsMsg::Text(txt) = msg {
                        let v: Value = serde_json::from_str(&txt).unwrap();
                        if v["type"] == "doc_update" && v["file_id"] == fid {
                            let bytes = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                            let u = Update::decode_v1(&bytes).unwrap();
                            doc.transact_mut().apply_update(u).unwrap();
                        } else if v["type"] == "ack" && v["client_msg_id"] == msg_id {
                            ack_latencies_ms.push(t_send.elapsed().as_secs_f64() * 1000.0);
                            break;
                        }
                    }
                }
            }

            // Drain remaining broadcasts briefly
            let drain_deadline = tokio::time::Instant::now() + Duration::from_millis(800);
            while tokio::time::Instant::now() < drain_deadline {
                match tokio::time::timeout(Duration::from_millis(120), ws.next()).await {
                    Ok(Some(Ok(WsMsg::Text(txt)))) => {
                        let v: Value = serde_json::from_str(&txt).unwrap();
                        if v["type"] == "doc_update" && v["file_id"] == fid {
                            let bytes = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                            let u = Update::decode_v1(&bytes).unwrap();
                            doc.transact_mut().apply_update(u).unwrap();
                        }
                    }
                    _ => break,
                }
            }

            let final_text = doc.get_or_insert_text("content").get_string(&doc.transact());
            (final_text, ack_latencies_ms)
        }));
    }

    let mut all_latencies = Vec::new();
    let mut client_texts = Vec::new();
    for h in handles {
        let (txt, lats) = h.await.unwrap();
        client_texts.push(txt);
        all_latencies.extend(lats);
    }
    let total_secs = overall_start.elapsed().as_secs_f64();

    // Verify exact server materialized SQLite text contains ALL 300 concurrent edits!
    let server_file: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files/{}", project_id, file_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let server_text = server_file["content"].as_str().unwrap();

    for u in 0..num_users {
        for s in 0..edits_per_user {
            let marker = format!("% U{}_S{}", u, s);
            assert!(
                server_text.contains(&marker),
                "Server SQLite missing concurrent edit {}",
                marker
            );
        }
    }
    for (idx, ct) in client_texts.iter().enumerate() {
        assert_eq!(ct, server_text, "Client {} diverged from server SQLite state!", idx);
    }

    all_latencies.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let p50 = all_latencies[all_latencies.len() / 2];
    let p95 = all_latencies[(all_latencies.len() * 95) / 100];
    let p99 = all_latencies[(all_latencies.len() * 99) / 100];
    println!(
        "25-USER STRESS PASS: {} concurrent persisted CRDT writes in {:.2}s ({:.1} writes/s) | persist-ack p50={:.2}ms p95={:.2}ms p99={:.2}ms",
        all_latencies.len(),
        total_secs,
        all_latencies.len() as f64 / total_secs,
        p50,
        p95,
        p99
    );
}

#[tokio::test]
async fn test_viewer_role_enforcement_chat_and_quick_fixes() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let viewer = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Viewer & Chat Test", "owner_name": "Prof", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // Owner creates a read-only viewer invite
    let inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "label": "Reviewer", "role": "viewer", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(inv["invite"]["role"], "viewer");

    let joined: Value = viewer
        .post(srv.url(&format!("/api/invites/{}/redeem", inv["token"].as_str().unwrap())))
        .json(&json!({ "display_name": "Advisor" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(joined["member"]["role"], "viewer");
    let viewer_token = joined["member_token"].as_str().unwrap().to_string();

    // Viewer CAN read project & send team chat & search
    assert_eq!(
        viewer.get(srv.url(&format!("/api/projects/{}", project_id))).send().await.unwrap().status(),
        StatusCode::OK
    );
    let chat_resp = viewer
        .post(srv.url(&format!("/api/projects/{}/chat", project_id)))
        .json(&json!({ "body": "Great draft, check Lemma 1!" }))
        .send()
        .await
        .unwrap();
    assert_eq!(chat_resp.status(), StatusCode::CREATED);

    let chat_list: Value = owner
        .get(srv.url(&format!("/api/projects/{}/chat", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(chat_list["messages"].as_array().unwrap().len(), 1);
    assert_eq!(chat_list["messages"][0]["body"], "Great draft, check Lemma 1!");

    // Viewer CANNOT create files or snapshots (403 Forbidden)
    let bad_write = viewer
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "hack.tex", "content": "nope" }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_write.status(), StatusCode::FORBIDDEN);

    let bad_snap = viewer
        .post(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .json(&json!({ "label": "nope" }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_snap.status(), StatusCode::FORBIDDEN);

    // Viewer CANNOT mutate document over WebSocket
    let files_resp: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let file_id = files_resp["files"][0]["id"].as_str().unwrap().to_string();
    let (mut ws_v, _) = connect_async(srv.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, viewer_token
    )))
    .await
    .unwrap();
    let fake_doc = Doc::new();
    let yt = fake_doc.get_or_insert_text("content");
    {
        let mut txn = fake_doc.transact_mut();
        yt.insert(&mut txn, 0, "VIEWER_HACK");
    }
    let upd = fake_doc.transact().encode_state_as_update_v1(&StateVector::default());
    ws_v.send(WsMsg::Text(
        json!({
            "type": "doc_update",
            "file_id": file_id,
            "update_b64": B64.encode(upd),
            "client_msg_id": "v1",
        })
        .to_string()
        .into(),
    ))
    .await
    .unwrap();

    let mut saw_error = false;
    for _ in 0..5 {
        let msg = tokio::time::timeout(Duration::from_secs(3), ws_v.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(t) = msg {
            let v: Value = serde_json::from_str(&t).unwrap();
            if v["type"] == "error" && v["message"].as_str().unwrap_or("").contains("Read-only") {
                saw_error = true;
                break;
            }
        }
    }
    assert!(saw_error, "expected WS error rejecting viewer doc_update");

    // Verify Error Assist hints + One-Click Quick Fixes + Theorem compilation
    let broken_with_thm = "\\documentclass{article}\n\\begin{document}\n\\begin{theorem}[Convergence]\nEvery CRDT merges.\n\\end{theorem}\n\\begin{itemize}\n  \\item Forgot close\n\\end{document}\n";
    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": broken_with_thm }))
        .send()
        .await
        .unwrap();

    let build: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "builtin" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(build["build"]["status"], "failed");
    let diags = build["build"]["diagnostics"].as_array().unwrap();
    let fixable = diags
        .iter()
        .find(|d| d["quick_fix"].is_object() && d["hint"].is_string())
        .expect("expected diagnostic with hint and quick_fix");
    assert!(fixable["quick_fix"]["text"].as_str().unwrap().contains("\\end{itemize}"));
}

#[tokio::test]
async fn test_mcp_jsonrpc_ai_bridge_git_bundle_and_bibtex_tools() {
    use rustlatex::bibtex::{parse_arxiv_atom, parse_crossref_json};

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Git & MCP Paper", "owner_name": "Alice", "template": "article" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let owner_token = created["member_token"].as_str().unwrap().to_string();

    // 1. MCP initialize & tools/list
    let init: Value = Client::new()
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&owner_token)
        .json(&json!({ "jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {} }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(init["result"]["serverInfo"]["name"], "rustlatex-mcp");

    let tools: Value = Client::new()
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&owner_token)
        .json(&json!({ "jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {} }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(tools["result"]["tools"].as_array().unwrap().len(), 18);

    // 2. MCP write_file creates an automatic revertible snapshot and updates content
    let snaps_before: Value = owner
        .get(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let snap_count_before = snaps_before["snapshots"].as_array().unwrap().len();

    let write_res: Value = Client::new()
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&owner_token)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {
                "name": "write_file",
                "arguments": {
                    "path": "sections/mcp_notes.tex",
                    "content": "\\section{MCP Added}\n\\begin{theorem}[MCP]\nVerified via JSON-RPC.\n\\end{theorem}\n",
                    "summary": "AI added theorem section"
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(write_res["result"]["isError"], false);

    let snaps_after: Value = owner
        .get(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        snaps_after["snapshots"].as_array().unwrap().len(),
        snap_count_before + 1
    );

    // 3. MCP search_project & compile_pdf
    let search_res: Value = Client::new()
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&owner_token)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": { "name": "search_project", "arguments": { "query": "JSON-RPC" } }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(search_res["result"]["content"][0]["text"].as_str().unwrap().contains("sections/mcp_notes.tex"));

    let comp_res: Value = Client::new()
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&owner_token)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 5,
            "method": "tools/call",
            "params": { "name": "compile_pdf", "arguments": {} }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(comp_res["result"]["isError"], false);

    // 4. Native Git Bundle export -> actually `git clone` it and verify commit history!
    let bundle_resp = owner
        .get(srv.url(&format!("/api/projects/{}/git/bundle", project_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(bundle_resp.status(), StatusCode::OK);
    let bundle_bytes = bundle_resp.bytes().await.unwrap();
    assert!(bundle_bytes.starts_with(b"# v2 git bundle"));

    let tmp = tempfile::tempdir().unwrap();
    let bpath = tmp.path().join("paper.bundle");
    let clone_dir = tmp.path().join("cloned");
    std::fs::write(&bpath, &bundle_bytes).unwrap();
    let status = std::process::Command::new("git")
        .args(["clone", bpath.to_str().unwrap(), clone_dir.to_str().unwrap()])
        .output()
        .unwrap();
    assert!(status.status.success(), "git clone bundle failed: {}", String::from_utf8_lossy(&status.stderr));
    let git_log = std::process::Command::new("git")
        .args(["log", "--oneline"])
        .current_dir(&clone_dir)
        .output()
        .unwrap();
    let log_str = String::from_utf8_lossy(&git_log.stdout);
    assert!(log_str.lines().count() >= 3, "expected >=3 commits in cloned git bundle, got:\n{}", log_str);
    assert!(clone_dir.join("sections/mcp_notes.tex").is_file());

    // 5. BibTeX formatter + duplicate detector + arXiv & Crossref parsers
    let raw_bib = "@article{zeta,\n title={Z Paper},\n author={Z Author},\n year={2025}\n}\n@book{alpha,\n author={A Author},\n title={A Book},\n year={2024}\n}\n@article{alpha,\n author={Dup},\n title={Dup},\n year={2024}\n}\n";
    let fmt_resp: Value = owner
        .post(srv.url(&format!("/api/projects/{}/bibtex/format", project_id)))
        .json(&json!({ "content": raw_bib }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fmt_resp["entry_count"], 3);
    assert_eq!(fmt_resp["duplicate_keys"], json!(["alpha"]));
    let formatted_str = fmt_resp["formatted"].as_str().unwrap();
    assert!(formatted_str.find("@book{alpha,").unwrap() < formatted_str.find("@article{zeta,").unwrap());

    let arxiv_xml = "<feed><entry><title>Attention Is All You Need</title><author><name>Ashish Vaswani</name></author><published>2017-06-12T00:00:00Z</published></entry></feed>";
    let arx = parse_arxiv_atom("1706.03762", arxiv_xml).unwrap();
    assert_eq!(arx.year, "2017");
    assert!(arx.bibtex.contains("eprint        = {1706.03762}"));

    let crossref_json = json!({
        "message": {
            "type": "proceedings-article",
            "title": ["Conflict-Free Replicated Data Types"],
            "author": [{ "given": "Marc", "family": "Shapiro" }],
            "container-title": ["SSS"],
            "issued": { "date-parts": [[2011]] }
        }
    });
    let cr = parse_crossref_json("10.1007/978-3-642-24550-3_29", &crossref_json).unwrap();
    assert_eq!(cr.year, "2011");
    assert!(cr.bibtex.contains("@inproceedings{shapiro2011"));
}

#[tokio::test]
async fn test_mcp_v04_full_spec_tokens_resources_prompts_proposals_and_audit() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "MCP v0.4 Full Spec Paper",
            "template": "ieee",
            "owner_name": "Dr. MCP"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));

    // 1. Create scoped MCP agent tokens (read + write)
    let read_tok_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Reviewer Bot", "scope": "read", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let read_secret = read_tok_res["secret"].as_str().unwrap().to_string();
    let read_tok_id = read_tok_res["token"]["id"].as_str().unwrap().to_string();
    assert!(read_secret.starts_with("rlt_mcp_"));

    let write_tok_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Claude Code", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let write_secret = write_tok_res["secret"].as_str().unwrap().to_string();
    assert!(write_secret.starts_with("rlt_mcp_"));

    let http = Client::new();

    // 2. Protocol handshake: initialize, notifications/initialized (202), ping
    let init_resp = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": { "protocolVersion": "2025-11-25" }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(init_resp.status(), StatusCode::OK);
    assert_eq!(
        init_resp
            .headers()
            .get("mcp-protocol-version")
            .and_then(|v| v.to_str().ok()),
        Some("2025-11-25")
    );
    let init_json: Value = init_resp.json().await.unwrap();
    assert_eq!(init_json["result"]["protocolVersion"], "2025-11-25");
    assert!(init_json["result"]["capabilities"]["resources"].is_object());
    assert!(init_json["result"]["capabilities"]["prompts"].is_object());

    let notif_resp = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }))
        .send()
        .await
        .unwrap();
    assert_eq!(notif_resp.status(), StatusCode::ACCEPTED);

    let ping_json: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": 2, "method": "ping" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(ping_json["result"], json!({}));

    // 3. Resources (list, templates/list, read)
    let res_list: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": 3, "method": "resources/list" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let resources = res_list["result"]["resources"].as_array().unwrap();
    assert!(resources.len() >= 5);

    let tpl_list: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": 4, "method": "resources/templates/list" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        tpl_list["result"]["resourceTemplates"][0]["uriTemplate"],
        "rustlatex://project/files/{path}"
    );

    let read_summary: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 5,
            "method": "resources/read",
            "params": { "uri": "rustlatex://project/summary" }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        read_summary["result"]["contents"][0]["text"]
            .as_str()
            .unwrap()
            .contains("MCP v0.4 Full Spec Paper")
    );

    let read_main_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 6,
            "method": "resources/read",
            "params": { "uri": "rustlatex://project/files/main.tex" }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let orig_main = read_main_res["result"]["contents"][0]["text"]
        .as_str()
        .unwrap()
        .to_string();
    assert!(orig_main.contains("\\documentclass"));

    // 4. Prompts (list & get)
    let prompts_list: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": 7, "method": "prompts/list" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(prompts_list["result"]["prompts"].as_array().unwrap().len(), 7);

    let prompt_get: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 8,
            "method": "prompts/get",
            "params": {
                "name": "translate_academic_paper",
                "arguments": { "file_path": "main.tex", "target_language": "Vietnamese" }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        prompt_get["result"]["messages"][0]["content"]["text"]
            .as_str()
            .unwrap()
            .contains("Vietnamese")
    );

    // 5. Read-only scope enforcement: write_file & patch_file must be denied
    let denied_write: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 9,
            "method": "tools/call",
            "params": {
                "name": "write_file",
                "arguments": { "path": "hack.tex", "content": "nope" }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(denied_write["result"]["isError"], true);
    assert!(
        denied_write["result"]["content"][0]["text"]
            .as_str()
            .unwrap()
            .contains("Forbidden")
    );

    // 6. Write-scoped token: patch_file, read_file with line range, get_outline_and_labels, comments & chat
    let patched_marker = "SURGICAL_PATCH_MARKER \\ref{ghost_label} \\cite{ghost_cite}";
    let patch_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 10,
            "method": "tools/call",
            "params": {
                "name": "patch_file",
                "arguments": {
                    "path": "main.tex",
                    "old_text": "\\end{document}",
                    "new_text": format!("{}\n\\end{{document}}", patched_marker),
                    "summary": "MCP surgical patch"
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(patch_res["result"]["isError"], false);

    let ranged_read: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 11,
            "method": "tools/call",
            "params": {
                "name": "read_file",
                "arguments": { "path": "main.tex", "start_line": 1, "end_line": 5 }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        ranged_read["result"]["content"][0]["text"]
            .as_str()
            .unwrap()
            .starts_with("1: ")
    );

    let outline_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 12,
            "method": "tools/call",
            "params": { "name": "get_outline_and_labels", "arguments": {} }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let outline_text = outline_res["result"]["content"][0]["text"].as_str().unwrap();
    assert!(outline_text.contains("ghost_label"));
    assert!(outline_text.contains("ghost_cite"));

    // Agent review comment & team chat (with scoped token where actor.member is None)
    let comment_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 13,
            "method": "tools/call",
            "params": {
                "name": "add_review_comment",
                "arguments": {
                    "file_path": "main.tex",
                    "line_number": 3,
                    "body": "Consider clarifying Theorem 1 assumptions."
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(comment_res["result"]["isError"], false);

    let chat_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 14,
            "method": "tools/call",
            "params": {
                "name": "post_team_chat",
                "arguments": { "body": "Claude Code finished citation audit!" }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(chat_res["result"]["isError"], false);

    // 7. Human-in-the-Loop AI Diff Proposals (propose_edit -> diff -> accept / reject)
    let proposed_text = format!("{}\n% ACCEPTED_BY_HUMAN_DIFF\n", orig_main);
    let prop1_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret) // even a read token can submit safe reviewable proposals!
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 15,
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "main.tex",
                    "title": "Tighten Abstract & Remove Ghost Refs",
                    "rationale": "Fixes broken references cleanly",
                    "proposed_content": proposed_text
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(prop1_res["result"]["isError"], false);
    let prop1_payload: Value =
        serde_json::from_str(prop1_res["result"]["content"][0]["text"].as_str().unwrap()).unwrap();
    let prop1_id = prop1_payload["proposal_id"].as_str().unwrap().to_string();

    let prop2_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 16,
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "main.tex",
                    "title": "Unwanted Rewrite",
                    "proposed_content": "discard me"
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let prop2_payload: Value =
        serde_json::from_str(prop2_res["result"]["content"][0]["text"].as_str().unwrap()).unwrap();
    let prop2_id = prop2_payload["proposal_id"].as_str().unwrap().to_string();

    let diff_res: Value = owner
        .get(srv.url(&format!("/api/projects/{}/proposals/{}/diff", project_id, prop1_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(diff_res["additions"].as_u64().unwrap() >= 1);

    let accept_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/proposals/{}/accept", project_id, prop1_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(accept_res["proposal"]["status"], "accepted");

    let reject_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/proposals/{}/reject", project_id, prop2_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(reject_res["proposal"]["status"], "rejected");

    // Verify accepted content is now live in main.tex
    let after_accept: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": 17,
            "method": "resources/read",
            "params": { "uri": "rustlatex://project/files/main.tex" }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        after_accept["result"]["contents"][0]["text"]
            .as_str()
            .unwrap()
            .contains("% ACCEPTED_BY_HUMAN_DIFF")
    );

    // 8. Token revocation takes effect immediately
    let del_status = owner
        .delete(srv.url(&format!(
            "/api/projects/{}/mcp/tokens/{}",
            project_id, read_tok_id
        )))
        .send()
        .await
        .unwrap()
        .status();
    assert_eq!(del_status, StatusCode::OK);

    let revoked_call = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": 18, "method": "ping" }))
        .send()
        .await
        .unwrap();
    assert_eq!(revoked_call.status(), StatusCode::FORBIDDEN);

    // 9. Audit log & AI Context Bundle
    let audit: Value = owner
        .get(srv.url(&format!("/api/projects/{}/mcp/audit", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let entries = audit["entries"].as_array().unwrap();
    assert!(entries.len() >= 8);
    assert!(entries.iter().any(|e| e["tool_or_uri"] == "patch_file"));
    assert!(entries.iter().any(|e| e["tool_or_uri"] == "propose_edit"));

    let ctx: Value = owner
        .get(srv.url(&format!("/api/projects/{}/ai/context?file_path=main.tex", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let bundle = ctx["bundle"].as_str().unwrap();
    assert!(bundle.contains("MCP v0.4 Full Spec Paper"));
    assert!(bundle.contains("% ACCEPTED_BY_HUMAN_DIFF"));
}

#[tokio::test]
async fn test_mcp_2026_07_28_stateless_discover_structured_completions_and_sse_subscriptions() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "MCP 2026-07-28 Live Spec Paper",
            "template": "article",
            "owner_name": "Prof. Stateless"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));

    let tok: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "MCP2 Agent", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let secret = tok["secret"].as_str().unwrap().to_string();

    let http = Client::new();
    let meta_2026 = json!({
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientInfo": { "name": "TestMCP2Client", "version": "2.0.0" },
        "io.modelcontextprotocol/clientCapabilities": {},
        "traceparent": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
    });

    // 1. Stateless server/discover WITHOUT any initialize handshake!
    let disc_resp = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .header("MCP-Protocol-Version", "2026-07-28")
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "disc-1",
            "method": "server/discover",
            "params": { "_meta": meta_2026 }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(disc_resp.status(), StatusCode::OK);
    assert_eq!(
        disc_resp
            .headers()
            .get("mcp-protocol-version")
            .and_then(|v| v.to_str().ok()),
        Some("2026-07-28")
    );
    let disc: Value = disc_resp.json().await.unwrap();
    assert_eq!(disc["result"]["supportedVersions"][0], "2026-07-28");
    assert_eq!(disc["result"]["capabilities"]["subscriptions"]["resourceSubscriptions"], true);
    assert!(disc["result"]["ttlMs"].as_u64().unwrap() > 0);
    assert_eq!(disc["result"]["cacheScope"], "private");
    assert_eq!(
        disc["result"]["_meta"]["io.modelcontextprotocol/serverInfo"]["name"],
        "rustlatex-mcp"
    );
    assert_eq!(
        disc["result"]["_meta"]["traceparent"],
        "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
    );

    // 2. UnsupportedProtocolVersionError (-32022, HTTP 400 Bad Request)
    let bad_ver_resp = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "bad-ver",
            "method": "tools/list",
            "params": {
                "_meta": { "io.modelcontextprotocol/protocolVersion": "1999-01-01" }
            }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_ver_resp.status(), StatusCode::BAD_REQUEST);
    let bad_ver: Value = bad_ver_resp.json().await.unwrap();
    assert_eq!(bad_ver["error"]["code"], -32022);
    assert_eq!(bad_ver["error"]["data"]["requested"], "1999-01-01");
    assert!(
        bad_ver["error"]["data"]["supported"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v == "2026-07-28")
    );

    // 3. Tool Annotations, Output Schemas, Cache Hints, Structured Content & Resource Links
    let tools_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "tools-1",
            "method": "tools/list",
            "params": { "_meta": meta_2026 }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(tools_res["result"]["cacheScope"], "public");
    assert!(tools_res["result"]["ttlMs"].as_u64().unwrap() > 0);
    let tools = tools_res["result"]["tools"].as_array().unwrap();
    assert_eq!(tools.len(), 18);
    for t in tools {
        assert!(t["annotations"].is_object(), "missing annotations on {}", t["name"]);
        assert!(t["outputSchema"].is_object(), "missing outputSchema on {}", t["name"]);
    }

    let read_tool: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "call-read",
            "method": "tools/call",
            "params": {
                "name": "read_file",
                "arguments": { "path": "main.tex" },
                "_meta": meta_2026
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(read_tool["result"]["structuredContent"]["path"], "main.tex");
    assert!(read_tool["result"]["structuredContent"]["total_lines"].as_u64().unwrap() > 5);
    assert!(
        read_tool["result"]["content"]
            .as_array()
            .unwrap()
            .iter()
            .any(|c| c["type"] == "resource_link" && c["uri"] == "rustlatex://project/files/main.tex")
    );

    // 4. completion/complete for prompts & resources
    let comp_lang: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "comp-1",
            "method": "completion/complete",
            "params": {
                "ref": { "type": "ref/prompt", "name": "translate_academic_paper" },
                "argument": { "name": "target_language", "value": "viet" },
                "_meta": meta_2026
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(comp_lang["result"]["completion"]["values"], json!(["Vietnamese"]));

    let comp_file: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "comp-2",
            "method": "completion/complete",
            "params": {
                "ref": { "type": "ref/resource", "uri": "rustlatex://project/files/{path}" },
                "argument": { "name": "path", "value": "main" },
                "_meta": meta_2026
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(comp_file["result"]["completion"]["values"], json!(["main.tex"]));

    // 5. Live MCP 2026-07-28 `subscriptions/listen` SSE stream!
    let mut sub_resp = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .header("Accept", "text/event-stream")
        .header("MCP-Protocol-Version", "2026-07-28")
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "sub-live-42",
            "method": "subscriptions/listen",
            "params": {
                "resourcesListChanged": true,
                "resourceSubscriptions": ["rustlatex://project/files/main.tex"],
                "_meta": meta_2026
            }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(sub_resp.status(), StatusCode::OK);
    assert!(
        sub_resp
            .headers()
            .get("content-type")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .contains("text/event-stream")
    );

    // Read first SSE message -> MUST be `notifications/subscriptions/acknowledged`
    let first_chunk = tokio::time::timeout(Duration::from_secs(5), sub_resp.chunk())
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    let first_text = String::from_utf8_lossy(&first_chunk);
    let ack_line = first_text
        .lines()
        .find_map(|l| l.strip_prefix("data:"))
        .expect("expected SSE data line for subscription ack")
        .trim();
    let ack_json: Value = serde_json::from_str(ack_line).unwrap();
    assert_eq!(ack_json["method"], "notifications/subscriptions/acknowledged");
    assert_eq!(
        ack_json["params"]["_meta"]["io.modelcontextprotocol/subscriptionId"],
        "sub-live-42"
    );

    // Trigger a live file mutation via `patch_file` -> SSE stream MUST receive `notifications/resources/updated`!
    let patch_resp = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "patch-trigger",
            "method": "tools/call",
            "params": {
                "name": "patch_file",
                "arguments": {
                    "path": "main.tex",
                    "old_text": "\\end{document}",
                    "new_text": "% LIVE_SSE_EVENT\n\\end{document}"
                },
                "_meta": meta_2026
            }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(patch_resp.status(), StatusCode::OK);

    let second_chunk = tokio::time::timeout(Duration::from_secs(5), sub_resp.chunk())
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    let second_text = String::from_utf8_lossy(&second_chunk);
    let upd_line = second_text
        .lines()
        .find_map(|l| l.strip_prefix("data:"))
        .expect("expected SSE data line for resource updated")
        .trim();
    let upd_json: Value = serde_json::from_str(upd_line).unwrap();
    assert_eq!(upd_json["method"], "notifications/resources/updated");
    assert_eq!(upd_json["params"]["uri"], "rustlatex://project/files/main.tex");
    assert_eq!(
        upd_json["params"]["_meta"]["io.modelcontextprotocol/subscriptionId"],
        "sub-live-42"
    );
}

#[tokio::test]
async fn test_synctex_forward_reverse_and_external_parser() {
    use rustlatex::build::parse_synctex_text;

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    // Create project using the new NeurIPS multi-file template (theorem + algorithm + ablation table)
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "NeurIPS SyncTeX Paper",
            "owner_name": "Researcher",
            "template": "neurips"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // Compile with built-in Rust Fast-PDF engine -> populates SyncTeX index & page_count
    let build_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "builtin" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(build_res["build"]["status"], "succeeded");
    assert!(build_res["build"]["page_count"].as_u64().unwrap() >= 1);
    assert_eq!(build_res["build"]["has_synctex"], true);

    // Forward SyncTeX lookup on included file sections/method.tex
    let fwd: Value = owner
        .get(srv.url(&format!(
            "/api/projects/{}/synctex?file=sections/method.tex&line=10",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fwd["mode"], "forward");
    assert_eq!(fwd["has_synctex"], true);
    assert!(fwd["page"].as_u64().unwrap() >= 1);
    assert!(fwd["matched_line"].as_u64().is_some());

    // Reverse SyncTeX lookup: page 1 -> source file & line
    let rev: Value = owner
        .get(srv.url(&format!("/api/projects/{}/synctex?page=1", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(rev["mode"], "reverse");
    assert!(rev["file"].as_str().is_some());
    assert!(rev["line"].as_u64().unwrap() >= 1);

    // Unit-test external TeX / Tectonic .synctex parser
    let sample_synctex = "\
SyncTeX Version:1
Input:1:/tmp/src/main.tex
Input:2:/tmp/src/sections/method.tex
{1
h1,12:4736286,7864320,1000,1000,0
{2
v2,24:4736286,9000000,1000,1000,0
}2
";
    let known: HashSet<String> = ["main.tex", "sections/method.tex"]
        .into_iter()
        .map(String::from)
        .collect();
    let (entries, pages) = parse_synctex_text(sample_synctex, &known, "main.tex");
    assert_eq!(pages, 2);
    assert!(entries.iter().any(|e| e.file == "main.tex" && e.line == 12 && e.page == 1));
    assert!(entries.iter().any(|e| e.file == "sections/method.tex" && e.line == 24 && e.page == 2));
}

#[tokio::test]
async fn test_openalex_parser_readiness_and_arxiv_export_suite() {
    use flate2::read::GzDecoder;
    use rustlatex::bibtex::parse_openalex_works;
    use std::io::Read;

    // 1. Unit-test OpenAlex JSON -> verified BibTeX parser
    let mock_oa = json!({
        "results": [{
            "id": "https://openalex.org/W2626778328",
            "display_name": "Attention Is All You Need",
            "publication_year": 2017,
            "type": "proceedings-article",
            "cited_by_count": 145000,
            "doi": "https://doi.org/10.48550/arXiv.1706.03762",
            "open_access": { "oa_url": "https://arxiv.org/abs/1706.03762" },
            "primary_location": { "source": { "display_name": "Advances in Neural Information Processing Systems" } },
            "authorships": [
                { "author": { "display_name": "Ashish Vaswani" } },
                { "author": { "display_name": "Noam Shazeer" } }
            ]
        }]
    });
    let parsed = parse_openalex_works(&mock_oa);
    assert_eq!(parsed.len(), 1);
    assert_eq!(parsed[0].source, "openalex");
    assert_eq!(parsed[0].cited_by_count, Some(145000));
    assert!(parsed[0].bibtex.contains("@inproceedings{vaswani2017attention"));
    assert!(parsed[0].bibtex.contains("10.48550/arXiv.1706.03762"));

    // 2. Create multi-file project & inject a TODO comment + undefined cite
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "Camera Ready Export Paper",
            "owner_name": "Alice",
            "template": "article"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({
            "path": "sections/introduction.tex",
            "content": "\\section{Introduction}\n% TODO: secret reviewer note should be stripped!\nAchieves 99\\% accuracy \\cite{lamport1994latex,missing2026}.\n"
        }))
        .send()
        .await
        .unwrap();

    // 3. BibTeX audit
    let bib_audit: Value = owner
        .get(srv.url(&format!("/api/projects/{}/bibtex/audit", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        bib_audit["undefined_citations"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v == "missing2026")
    );
    assert!(
        bib_audit["unused_entries"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v == "knuth1984tex")
    );

    // 4. Readiness report
    let readiness: Value = owner
        .get(srv.url(&format!("/api/projects/{}/readiness?venue=neurips", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(readiness["venue"], "NeurIPS");
    assert_eq!(readiness["max_pages"], 9);
    assert_eq!(readiness["ready_for_submission"], false);
    assert!(!readiness["todo_leaks"].as_array().unwrap().is_empty());

    // 5. Export arXiv .tar.gz with flatten=true & strip_comments=true -> verify valid ustar + stripped TODO + preserved \%
    let tgz_resp = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=tar.gz&flatten=true&strip_comments=true",
            project_id
        )))
        .send()
        .await
        .unwrap();
    assert_eq!(tgz_resp.status(), StatusCode::OK);
    let tgz_bytes = tgz_resp.bytes().await.unwrap();
    let mut gz = GzDecoder::new(&tgz_bytes[..]);
    let mut tar_bytes = Vec::new();
    gz.read_to_end(&mut tar_bytes).unwrap();
    assert!(tar_bytes.len() >= 1536);
    assert_eq!(&tar_bytes[257..262], b"ustar");
    let tar_str = String::from_utf8_lossy(&tar_bytes);
    assert!(tar_str.contains("\\section{Introduction}"));
    assert!(tar_str.contains("99\\% accuracy"));
    assert!(!tar_str.contains("secret reviewer note"));

    // 6. Export Markdown & Standalone HTML
    let md_text = owner
        .get(srv.url(&format!("/api/projects/{}/export/markdown", project_id)))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(md_text.contains("## Introduction"));

    let html_text = owner
        .get(srv.url(&format!("/api/projects/{}/export/html", project_id)))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(html_text.contains("<!DOCTYPE html>"));
    assert!(html_text.contains("<h2>Introduction</h2>"));
}

#[tokio::test]
async fn test_streaming_ai_copilot_models_and_vision_ocr() {
    use axum::{
        Router,
        response::{IntoResponse, sse::{Event, Sse}},
        routing::{get, post},
    };
    use futures_util::stream;
    use std::convert::Infallible;

    // Spin up a local mock OpenAI-compatible server for deterministic offline tests
    let mock_router = Router::new()
        .route(
            "/v1/models",
            get(|| async {
                axum::Json(json!({
                    "data": [
                        { "id": "qwen3-coder:latest" },
                        { "id": "qwen3-vl:latest" }
                    ]
                }))
            }),
        )
        .route(
            "/v1/chat/completions",
            post(|axum::Json(body): axum::Json<Value>| async move {
                let is_stream = body["stream"].as_bool().unwrap_or(false);
                let is_vision = body["messages"][0]["content"].is_array();
                if is_vision {
                    return axum::Json(json!({
                        "choices": [{
                            "message": { "content": "```latex\n\\begin{equation}\nE = mc^2\n\\end{equation}\n```" }
                        }]
                    }))
                    .into_response();
                }
                if is_stream {
                    let chunks = vec![
                        Ok::<Event, Infallible>(Event::default().data(
                            json!({ "choices": [{ "delta": { "content": "Polished " } }] }).to_string(),
                        )),
                        Ok(Event::default().data(
                            json!({ "choices": [{ "delta": { "content": "LaTeX sentence." } }] }).to_string(),
                        )),
                        Ok(Event::default().data("[DONE]")),
                    ];
                    return Sse::new(stream::iter(chunks)).into_response();
                }
                axum::Json(json!({
                    "choices": [{ "message": { "content": "Fallback reply" } }]
                }))
                .into_response()
            }),
        );
    let mock_listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let mock_addr = mock_listener.local_addr().unwrap();
    tokio::spawn(async move {
        let _ = axum::serve(mock_listener, mock_router).await;
    });
    let mock_base = format!("http://{}/v1", mock_addr);

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "AI Stream & OCR Test", "owner_name": "Alice", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({
            "path": "main.tex",
            "content": "\\documentclass{article}\n\\begin{document}\nRough draft line.\n\\end{document}\n"
        }))
        .send()
        .await
        .unwrap();

    // 1. Model auto-detection
    let models_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/ai/models", project_id)))
        .json(&json!({ "base_url": mock_base }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(models_res["count"], 2);
    assert!(models_res["models"].as_array().unwrap().iter().any(|m| m == "qwen3-coder:latest"));

    // 2. Streaming SSE selection rewrite -> emits token deltas + auto-creates spliced AI Diff Proposal!
    let stream_text = owner
        .post(srv.url(&format!("/api/projects/{}/ai/stream", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "model": "qwen3-coder:latest",
            "task": "polish",
            "file_path": "main.tex",
            "selected_text": "Rough draft line.",
            "selection_start_line": 3,
            "selection_end_line": 3,
            "submit_as_proposal": true
        }))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(stream_text.contains("\"delta\":\"Polished \""));
    assert!(stream_text.contains("\"done\":true"));
    assert!(stream_text.contains("Polished LaTeX sentence."));
    assert!(stream_text.contains("\\\\documentclass{article}"));

    // 3. Multimodal Image-to-LaTeX Vision OCR
    let ocr_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/ai/ocr", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "model": "qwen3-vl:latest",
            "image_data_url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
            "mode": "equation"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(ocr_res["latex"], "\\begin{equation}\nE = mc^2\n\\end{equation}");
}

#[tokio::test]
async fn test_mcp_2026_07_28_tasks_extension_mrtr_and_new_tools() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "MCP Tasks 2026 Paper", "owner_name": "Alice", "template": "neurips" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    let tok_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Tasks Agent", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let secret = tok_res["secret"].as_str().unwrap().to_string();
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));
    let http = reqwest::Client::new();
    let meta_tasks = json!({
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientInfo": { "name": "test-tasks-client", "version": "1.0.0" },
        "io.modelcontextprotocol/clientCapabilities": {
            "extensions": { "io.modelcontextprotocol/tasks": {} }
        }
    });

    // 1. server/discover advertises official `io.modelcontextprotocol/tasks` extension
    let disc: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "disc-tasks",
            "method": "server/discover",
            "params": { "_meta": meta_tasks }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        disc["result"]["capabilities"]["extensions"]["io.modelcontextprotocol/tasks"]["version"],
        "2026-07-28"
    );

    // 2. Async server-directed `compile_pdf` task -> CreateTaskResult -> poll `tasks/get` to completed
    let create_task: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "compile-async",
            "method": "tools/call",
            "params": {
                "name": "compile_pdf",
                "arguments": { "async_task": true },
                "_meta": meta_tasks
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(create_task["result"]["resultType"], "task");
    let task_id = create_task["result"]["task"]["taskId"].as_str().unwrap().to_string();

    let mut final_task = Value::Null;
    for _ in 0..300 {
        let poll: Value = http
            .post(&mcp_url)
            .bearer_auth(&secret)
            .json(&json!({
                "jsonrpc": "2.0",
                "id": "poll-compile",
                "method": "tasks/get",
                "params": { "taskId": task_id, "_meta": meta_tasks }
            }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        if poll["result"]["status"] == "completed" || poll["result"]["status"] == "failed" {
            final_task = poll["result"].clone();
            break;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    assert_eq!(final_task["status"], "completed");
    assert_eq!(final_task["result"]["structuredContent"]["status"], "succeeded");

    // 3. Human-in-the-Loop MRTR `input_required` via `propose_edit(await_approval: true)` -> resume via `tasks/update`
    let mrtr_create: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "prop-mrtr",
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "sections/method.tex",
                    "title": "MRTR Approved Edit",
                    "proposed_content": "\\section{Method}\nApproved via MCP 2026-07-28 tasks/update!\n",
                    "await_approval": true
                },
                "_meta": meta_tasks
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mrtr_create["result"]["resultType"], "task");
    assert_eq!(mrtr_create["result"]["task"]["status"], "input_required");
    let mrtr_tid = mrtr_create["result"]["task"]["taskId"].as_str().unwrap().to_string();

    let mrtr_get: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "get-mrtr",
            "method": "tasks/get",
            "params": { "taskId": mrtr_tid, "_meta": meta_tasks }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mrtr_get["result"]["status"], "input_required");
    let req_key = mrtr_get["result"]["inputRequests"]
        .as_object()
        .unwrap()
        .keys()
        .next()
        .unwrap()
        .clone();

    let mrtr_upd: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "upd-mrtr",
            "method": "tasks/update",
            "params": {
                "taskId": mrtr_tid,
                "inputResponses": {
                    req_key: { "action": "accept", "content": { "decision": "accept" } }
                },
                "_meta": meta_tasks
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mrtr_upd["result"]["status"], "completed");
    assert_eq!(mrtr_upd["result"]["result"]["structuredContent"]["status"], "accepted");

    // 4. Verify `tasks/cancel` works cleanly
    let cancel_create: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "prop-cancel",
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "sections/method.tex",
                    "title": "Cancel Me",
                    "proposed_content": "cancelled",
                    "await_approval": true
                },
                "_meta": meta_tasks
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let cancel_tid = cancel_create["result"]["task"]["taskId"].as_str().unwrap().to_string();
    let cancel_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "do-cancel",
            "method": "tasks/cancel",
            "params": { "taskId": cancel_tid, "_meta": meta_tasks }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(cancel_res.get("error").is_none());

    // 5. Verify new v0.6.0 MCP tools: `audit_manuscript_readiness` + `export_arxiv_package` + resource `readiness`
    let audit_tool: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "call-audit",
            "method": "tools/call",
            "params": {
                "name": "audit_manuscript_readiness",
                "arguments": { "venue": "neurips" },
                "_meta": meta_tasks
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(audit_tool["result"]["structuredContent"]["venue"], "NeurIPS");
    assert!(audit_tool["result"]["structuredContent"]["score"].as_u64().unwrap() > 0);

    let arxiv_tool: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "call-arxiv",
            "method": "tools/call",
            "params": {
                "name": "export_arxiv_package",
                "arguments": { "flatten": true, "strip_comments": true, "format": "tar.gz" },
                "_meta": meta_tasks
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(arxiv_tool["result"]["structuredContent"]["format"], "tar.gz");
    assert!(arxiv_tool["result"]["structuredContent"]["archive_bytes"].as_u64().unwrap() > 100);
}

#[tokio::test]
async fn test_stability_hardening_unicode_tables_mcp_edge_cases_and_guards() {
    use rustlatex::build::BuildCoordinator;
    use rustlatex::latex_pdf::compile_latex_builtin;

    // 1. Unicode multi-byte table cells must never panic during PDF truncation
    let vn_table_tex = r#"\documentclass{article}
\begin{document}
\section{Báo cáo Tiếng Việt}
\begin{table}
\caption{Bảng kết quả thử nghiệm tiếng Việt có dấu rất dài}
\begin{tabular}{lll}
\toprule
Phương pháp nghiên cứu & Độ chính xác trung bình trên tập kiểm thử & Ghi chú bổ sung chi tiết \\
\midrule
Mô hình đề xuất cải tiến với cơ chế chú ý đa tầng & 98.76\% (vượt trội hoàn toàn so với đối chứng) & Ổn định tuyệt đối \\
\bottomrule
\end{tabular}
\end{table}
\end{document}
"#;
    let mut files_map = HashMap::new();
    files_map.insert("main.tex".to_string(), vn_table_tex.as_bytes().to_vec());
    let pdf_out = compile_latex_builtin(&files_map, "main.tex");
    assert!(pdf_out.succeeded, "Unicode table PDF build failed: {}", pdf_out.log);
    assert!(
        pdf_out.pdf.as_deref().unwrap_or_default().starts_with(b"%PDF-1.4"),
        "expected valid PDF-1.4 output"
    );

    // 2. BuildCoordinator RAII guard must always release lock on drop
    let coord = BuildCoordinator::new();
    {
        let guard = coord.try_acquire("proj-1", "b1").expect("first acquire");
        guard.set_build_id("build-real-1");
        assert!(coord.is_active("proj-1"));
        assert!(coord.try_acquire("proj-1", "b2").is_err());
        // guard drops here without explicit release()
    }
    assert!(!coord.is_active("proj-1"));
    let guard2 = coord.try_acquire("proj-1", "b2").expect("re-acquire after drop");
    guard2.release();
    assert!(!coord.is_active("proj-1"));

    // 3. Server-level hardening checks (REST + MCP edge cases)
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Hardening Suite", "owner_name": "Alice", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // .git path segment rejected, .gitignore allowed
    let git_reject = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": ".git/hooks/post-commit", "content": "echo pwn" }))
        .send()
        .await
        .unwrap();
    assert_eq!(git_reject.status(), StatusCode::BAD_REQUEST);

    let gitignore_ok = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": ".gitignore", "content": "*.aux\n" }))
        .send()
        .await
        .unwrap();
    assert_eq!(gitignore_ok.status(), StatusCode::CREATED);

    // Empty title rejected on project PATCH
    let bad_title = owner
        .patch(srv.url(&format!("/api/projects/{}", project_id)))
        .json(&json!({ "title": "   " }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_title.status(), StatusCode::BAD_REQUEST);

    // Empty file_path rejected on comment POST
    let bad_comment = owner
        .post(srv.url(&format!("/api/projects/{}/comments", project_id)))
        .json(&json!({ "file_path": "  ", "line_number": 1, "body": "Check this" }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_comment.status(), StatusCode::BAD_REQUEST);

    // Unicode chat length counts chars, not bytes (1500 'á' = 3000 bytes, <= 2000 chars)
    let ok_unicode_chat = owner
        .post(srv.url(&format!("/api/projects/{}/chat", project_id)))
        .json(&json!({ "body": "á".repeat(1500) }))
        .send()
        .await
        .unwrap();
    assert_eq!(ok_unicode_chat.status(), StatusCode::CREATED);

    let too_long_chat = owner
        .post(srv.url(&format!("/api/projects/{}/chat", project_id)))
        .json(&json!({ "body": "a".repeat(2001) }))
        .send()
        .await
        .unwrap();
    assert_eq!(too_long_chat.status(), StatusCode::BAD_REQUEST);

    // Upload a binary file for MCP binary patch protection test
    let bin_form = multipart::Form::new().part(
        "file",
        multipart::Part::bytes(vec![0x89, 0x50, 0x4E, 0x47, 0x00, 0xFF])
            .file_name("diagram.png")
            .mime_str("image/png")
            .unwrap(),
    );
    let bin_up = owner
        .post(srv.url(&format!("/api/projects/{}/files/upload", project_id)))
        .multipart(bin_form)
        .send()
        .await
        .unwrap();
    assert_eq!(bin_up.status(), StatusCode::CREATED);

    // MCP edge cases: inverted read_file range, UTF-8 traceparent, empty old_text, binary patch, unknown URI/prompt
    let tok_resp: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "EdgeTester", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let secret = tok_resp["secret"].as_str().unwrap().to_string();
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));
    let http = Client::new();
    let utf8_trace = "đồng-bộ-tiếng-việt-traceparent-🚀-9999";

    // Inverted start_line > end_line must return clean tool error (no panic)
    let inv_read: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "inv-read",
            "method": "tools/call",
            "params": {
                "name": "read_file",
                "arguments": { "path": "main.tex", "start_line": 10, "end_line": 2 },
                "_meta": { "traceparent": utf8_trace }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(inv_read["result"]["isError"], true);

    // start_line past EOF returns clean empty content (no panic)
    let eof_read: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "eof-read",
            "method": "tools/call",
            "params": {
                "name": "read_file",
                "arguments": { "path": "main.tex", "start_line": 9999 }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(eof_read["result"]["isError"], false);

    // Empty old_text in patch_file rejected cleanly
    let empty_patch: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "empty-patch",
            "method": "tools/call",
            "params": {
                "name": "patch_file",
                "arguments": { "path": "main.tex", "old_text": "", "new_text": "oops" }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(empty_patch["result"]["isError"], true);

    // Binary patch_file rejected cleanly
    let bin_patch: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "bin-patch",
            "method": "tools/call",
            "params": {
                "name": "patch_file",
                "arguments": { "path": "diagram.png", "old_text": "PNG", "new_text": "JPG" }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(bin_patch["result"]["isError"], true);

    // Unknown resource URI returns JSON-RPC error -32002 (not raw HTTP 404)
    let unknown_res = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "bad-uri",
            "method": "resources/read",
            "params": {
                "uri": "rustlatex://project/files/does_not_exist.tex",
                "_meta": { "traceparent": utf8_trace }
            }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(unknown_res.status(), StatusCode::OK);
    let unknown_res_json: Value = unknown_res.json().await.unwrap();
    assert_eq!(unknown_res_json["error"]["code"], -32002);

    // Unknown prompt returns JSON-RPC error -32602
    let unknown_prompt = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "bad-prompt",
            "method": "prompts/get",
            "params": { "name": "nonexistent_prompt" }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(unknown_prompt.status(), StatusCode::OK);
    let unknown_prompt_json: Value = unknown_prompt.json().await.unwrap();
    assert_eq!(unknown_prompt_json["error"]["code"], -32602);

    // Valid resource read with multi-byte UTF-8 traceparent succeeds
    let ok_res: Value = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "ok-uri",
            "method": "resources/read",
            "params": {
                "uri": "rustlatex://project/summary",
                "_meta": { "traceparent": utf8_trace }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(ok_res.get("error").is_none());
    assert!(ok_res["result"]["contents"][0]["text"].is_string());
}

#[tokio::test]
async fn test_external_tex_engine_compile_synctex_fallback_and_diagnostics() {
    use rustlatex::build::{detect_available_engines, parse_synctex_text};

    // 1. Unit-verify SyncTeX shipout-wrapper filtering & Windows paths
    let real_tectonic_synctex = "\
SyncTeX Version:1
Input:1:C:\\Temp\\probe\\src\\main.tex
Input:2:
{1
[1,26:4736287,45984661:27131904,41248374,0
(1,26:8275231,6898975:23592960,0,0
h1,26:8275231,6898975:23592960,0,0
)
(1,14:8275231,12135301:23592960,794988,231021
g1,14:11586739,12135301
)
(1,18:8275231,22171998:23592960,538214,179404
g1,18:10786897,22171998
)
}1
Input:49:C:\\Temp\\probe\\src\\sections/details.tex
{2
[1,29:4736287,45984661:27131904,41248374,0
(1,29:8275231,6898975:23592960,0,0
h1,29:8275231,6898975:23592960,0,0
)
(49,1:8275231,9258271:23592960,660603,188743
g49,1:8275231,9258271
)
(49,12:8275231,15327083:6830861,623900,267389
g49,12:16656281,15327083
)
}2
";
    let known: HashSet<String> = ["main.tex", "sections/details.tex"]
        .into_iter()
        .map(String::from)
        .collect();
    let (parsed_st, parsed_pages) = parse_synctex_text(real_tectonic_synctex, &known, "main.tex");
    assert_eq!(parsed_pages, 2);
    let page1_first = parsed_st.iter().find(|e| e.page == 1).expect("page 1 anchor");
    assert_eq!(page1_first.file, "main.tex");
    assert_eq!(page1_first.line, 14, "shipout wrapper line 26 must not shadow page 1 start");
    let page2_first = parsed_st.iter().find(|e| e.page == 2).expect("page 2 anchor");
    assert_eq!(page2_first.file, "sections/details.tex");
    assert_eq!(page2_first.line, 1, "shipout wrapper line 29 must not shadow page 2 start");

    // 2. Unit-verify Tectonic duplicate error deduplication + Windows drive-letter paths
    let dup_log = "\
error: C:\\Users\\demo\\src\\sections\\details.tex:6: Undefined control sequence
! Undefined control sequence.
l.6 Bad macro \\nonexistentmacro
--- TeX Log ---
! Undefined control sequence.
l.6 Bad macro \\nonexistentmacro
";
    let diags = parse_tex_log(dup_log, "main.tex", &known);
    let errors: Vec<_> = diags.iter().filter(|d| d.severity == "error").collect();
    assert_eq!(errors.len(), 1, "expected 1 deduplicated error, got {:?}", errors);
    assert_eq!(errors[0].file, "sections/details.tex");
    assert_eq!(errors[0].line, Some(6));
    assert!(errors[0].context.as_deref().unwrap_or("").contains("\\nonexistentmacro"));
    assert!(errors[0].hint.is_some());

    // 3. Server capabilities & engine selector behavior
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let caps: Value = owner
        .get(srv.url("/api/capabilities"))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let resolved_auto = caps["resolved_auto_engine"].as_str().unwrap().to_string();

    let engines = detect_available_engines();
    let first_external = engines
        .iter()
        .find(|e| !matches!(e.id.as_str(), "auto" | "builtin") && e.available)
        .map(|e| e.id.clone());

    if let Some(ref ext) = first_external {
        assert_eq!(&resolved_auto, ext);
    } else {
        assert_eq!(resolved_auto, "builtin");
    }

    // Create project for live engine verification
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "External TeX Verification",
            "owner_name": "Alice",
            "template": "blank"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let owner_token = created["member_token"].as_str().unwrap().to_string();

    // Unsupported engine name returns 400 cleanly
    let bad_eng = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "nonexistent_engine" }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_eng.status(), StatusCode::BAD_REQUEST);

    // Unavailable external engine returns 400 cleanly
    if let Some(unavail) = engines
        .iter()
        .find(|e| !matches!(e.id.as_str(), "auto" | "builtin") && !e.available)
    {
        let unavail_resp = owner
            .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
            .json(&json!({ "engine": unavail.id }))
            .send()
            .await
            .unwrap();
        assert_eq!(unavail_resp.status(), StatusCode::BAD_REQUEST);
    }

    // If no external TeX engine is installed on this host, verify `auto` falls back to `builtin` and return.
    let Some(ext_engine) = first_external else {
        let fallback_build: Value = owner
            .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
            .json(&json!({ "engine": "auto" }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(fallback_build["build"]["status"], "succeeded");
        assert_eq!(fallback_build["build"]["engine"], "builtin");
        return;
    };

    // 4. Write a real multi-page, multi-file document with math, packages, and cross-references
    let main_tex = r#"\documentclass[11pt]{article}
\usepackage{amsmath,amssymb,amsthm}
\usepackage{booktabs}
\usepackage{hyperref}

\newtheorem{theorem}{Theorem}

\title{External Engine Multi-Page Verification}
\author{RustLaTex QA}
\date{2026}

\begin{document}
\maketitle

\section{Introduction}\label{sec:intro}
This paper tests live compilation, cross-references to Section~\ref{sec:details} and Equation~\eqref{eq:euler}, and bidirectional SyncTeX.

\begin{equation}\label{eq:euler}
e^{i\pi} + 1 = 0
\end{equation}

\begin{theorem}[Spectral Symmetry]
Every real symmetric matrix has real eigenvalues.
\end{theorem}

\clearpage
\input{sections/details}

\end{document}
"#;
    let details_tex = r#"\section{Detailed Analysis}\label{sec:details}
As introduced in Section~\ref{sec:intro}, Equation~\eqref{eq:euler} connects fundamental constants.

\begin{table}[h]
\centering
\caption{Engine Comparison}
\label{tab:engines}
\begin{tabular}{lr}
\toprule
Engine & Mode \\
\midrule
Tectonic & External \\
Fast-PDF & Built-in \\
\bottomrule
\end{tabular}
\end{table}

Table~\ref{tab:engines} confirms multi-file cross-reference and SyncTeX fidelity.
"#;

    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": main_tex }))
        .send()
        .await
        .unwrap();
    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "sections/details.tex", "content": details_tex }))
        .send()
        .await
        .unwrap();

    // 5. Compile via `auto` -> must pick external engine, produce >= 2-page PDF + SyncTeX
    let ext_build: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "auto" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(ext_build["build"]["status"], "succeeded", "log: {}", ext_build["build"]["log"]);
    assert_eq!(ext_build["build"]["engine"], ext_engine);
    assert!(ext_build["build"]["page_count"].as_u64().unwrap() >= 2);
    assert_eq!(ext_build["build"]["has_synctex"], true);

    let ext_pdf_bytes = owner
        .get(srv.url(&format!("/api/projects/{}/pdf", project_id)))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    assert!(ext_pdf_bytes.starts_with(b"%PDF-"));
    assert!(ext_pdf_bytes.len() > 2000);

    // 6. Forward & Reverse SyncTeX via external engine
    let fwd_p1: Value = owner
        .get(srv.url(&format!(
            "/api/projects/{}/synctex?file=main.tex&line=16",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fwd_p1["engine"], ext_engine);
    assert_eq!(fwd_p1["page"], 1);

    let fwd_p2: Value = owner
        .get(srv.url(&format!(
            "/api/projects/{}/synctex?file=sections/details.tex&line=1",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fwd_p2["engine"], ext_engine);
    assert_eq!(fwd_p2["page"], 2);

    let rev_p1: Value = owner
        .get(srv.url(&format!("/api/projects/{}/synctex?page=1", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(rev_p1["engine"], ext_engine);
    assert_eq!(rev_p1["file"], "main.tex");
    assert!(rev_p1["line"].as_u64().unwrap() < 26, "page 1 reverse SyncTeX must not land on \\clearpage");

    let rev_p2: Value = owner
        .get(srv.url(&format!("/api/projects/{}/synctex?page=2", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(rev_p2["engine"], ext_engine);
    assert_eq!(rev_p2["file"], "sections/details.tex");
    assert_eq!(rev_p2["line"], 1);

    // 7. MCP `compile_pdf` respects `engine` parameter (`auto` -> external, `builtin` -> Fast-PDF)
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));
    let mcp_ext: Value = Client::new()
        .post(&mcp_url)
        .bearer_auth(&owner_token)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "mcp-ext",
            "method": "tools/call",
            "params": { "name": "compile_pdf", "arguments": { "engine": "auto" } }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mcp_ext["result"]["isError"], false);
    assert_eq!(mcp_ext["result"]["structuredContent"]["engine"], ext_engine);

    let mcp_builtin: Value = Client::new()
        .post(&mcp_url)
        .bearer_auth(&owner_token)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "mcp-builtin",
            "method": "tools/call",
            "params": { "name": "compile_pdf", "arguments": { "engine": "builtin" } }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mcp_builtin["result"]["isError"], false);
    assert_eq!(mcp_builtin["result"]["structuredContent"]["engine"], "builtin");

    // 8. Re-compile with external engine, then introduce syntax error -> clean diagnostics + last-good PDF preserved
    let good_ext: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": ext_engine }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(good_ext["build"]["status"], "succeeded");
    let good_rev = good_ext["build"]["source_revision"].as_i64().unwrap();

    let broken_tex = "\\documentclass{article}\n\\begin{document}\n\\section{Broken}\nBoom \\nonexistentmacro{x}\n\\end{document}\n";
    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": broken_tex }))
        .send()
        .await
        .unwrap();

    let fail_ext: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": ext_engine }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fail_ext["build"]["status"], "failed");
    assert_eq!(fail_ext["build"]["engine"], ext_engine);
    let fail_diags = fail_ext["build"]["diagnostics"].as_array().unwrap();
    assert!(!fail_diags.is_empty());
    assert!(
        fail_diags.iter().any(|d| d["severity"] == "error" && d["line"] == 4),
        "expected line 4 error diagnostic, got {:?}",
        fail_diags
    );

    // Last-good external PDF is preserved intact
    let preserved = owner
        .get(srv.url(&format!("/api/projects/{}/pdf", project_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(preserved.status(), StatusCode::OK);
    assert_eq!(
        preserved.headers()["x-rustlatex-build-revision"],
        good_rev.to_string().as_str()
    );
}

fn value_matches_json_type(val: &Value, expected: &str) -> bool {
    match expected {
        "object" => val.is_object(),
        "array" => val.is_array(),
        "string" => val.is_string(),
        "boolean" => val.is_boolean(),
        "integer" => val.as_i64().is_some() || val.as_u64().is_some(),
        "number" => val.is_number(),
        "null" => val.is_null(),
        _ => true,
    }
}

fn assert_matches_output_schema(ctx: &str, schema: &Value, value: &Value) {
    if let Some(ty) = schema.get("type") {
        let type_ok = match ty {
            Value::String(s) => value_matches_json_type(value, s),
            Value::Array(arr) => arr
                .iter()
                .filter_map(|v| v.as_str())
                .any(|s| value_matches_json_type(value, s)),
            _ => true,
        };
        assert!(
            type_ok,
            "{}: value {:?} does not match schema type {:?}",
            ctx, value, ty
        );
    }
    if let Some(obj) = value.as_object() {
        if let Some(req) = schema.get("required").and_then(|v| v.as_array()) {
            for r in req.iter().filter_map(|v| v.as_str()) {
                assert!(
                    obj.contains_key(r),
                    "{}: missing required key '{}' in {:?}",
                    ctx,
                    r,
                    obj.keys().collect::<Vec<_>>()
                );
            }
        }
        if let Some(props) = schema.get("properties").and_then(|v| v.as_object()) {
            for (k, prop_schema) in props {
                if let Some(prop_val) = obj.get(k) {
                    assert_matches_output_schema(&format!("{}.{}", ctx, k), prop_schema, prop_val);
                }
            }
        }
    }
    if let (Some(arr), Some(item_schema)) = (value.as_array(), schema.get("items")) {
        for (idx, item) in arr.iter().enumerate() {
            assert_matches_output_schema(&format!("{}[{}]", ctx, idx), item_schema, item);
        }
    }
}

#[tokio::test]
async fn test_mcp_all_tools_output_schema_contract_and_error_handling() {
    use rustlatex::bibtex::parse_arxiv_atom;

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "MCP Schema Contract Paper",
            "owner_name": "Alice",
            "template": "neurips"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));

    let write_tok: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Contract Bot", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let write_secret = write_tok["secret"].as_str().unwrap().to_string();

    let read_tok: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Read Bot", "scope": "read" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let read_secret = read_tok["secret"].as_str().unwrap().to_string();

    let http = Client::new();

    // GET on Streamable HTTP endpoint returns spec-compliant 405 with Allow: POST + MCP-Protocol-Version
    let get_resp = http
        .get(&mcp_url)
        .bearer_auth(&write_secret)
        .send()
        .await
        .unwrap();
    assert_eq!(get_resp.status(), StatusCode::METHOD_NOT_ALLOWED);
    assert_eq!(
        get_resp.headers().get("allow").and_then(|v| v.to_str().ok()),
        Some("POST")
    );
    assert_eq!(
        get_resp
            .headers()
            .get("mcp-protocol-version")
            .and_then(|v| v.to_str().ok()),
        Some("2026-07-28")
    );

    // Generic notifications/* returns 202 Accepted
    let generic_notif = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({ "jsonrpc": "2.0", "method": "notifications/roots/list_changed" }))
        .send()
        .await
        .unwrap();
    assert_eq!(generic_notif.status(), StatusCode::ACCEPTED);

    // initialize advertises 18 tools and tasks extension
    let init: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "init-contract",
            "method": "initialize",
            "params": { "protocolVersion": "2025-11-25" }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert!(
        init["result"]["serverInfo"]["description"]
            .as_str()
            .unwrap()
            .contains("18 annotated tools")
    );
    assert!(
        init["result"]["capabilities"]["extensions"]["io.modelcontextprotocol/tasks"].is_object()
    );

    // Fetch tools/list and verify all 18 tool definitions
    let tools_list: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": "tl", "method": "tools/list", "params": {} }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let tools_arr = tools_list["result"]["tools"].as_array().unwrap();
    assert_eq!(tools_arr.len(), 18);

    let mut schemas: HashMap<String, Value> = HashMap::new();
    for t in tools_arr {
        let name = t["name"].as_str().unwrap().to_string();
        assert!(t["title"].is_string(), "missing title on {}", name);
        assert!(t["description"].is_string(), "missing description on {}", name);
        assert!(t["inputSchema"].is_object(), "missing inputSchema on {}", name);
        assert!(t["outputSchema"].is_object(), "missing outputSchema on {}", name);
        for hint in ["title", "readOnlyHint", "destructiveHint", "idempotentHint", "openWorldHint"] {
            assert!(t["annotations"].get(hint).is_some(), "missing annotation {} on {}", hint, name);
        }
        schemas.insert(name, t["outputSchema"].clone());
    }
    let compile_def = tools_arr.iter().find(|t| t["name"] == "compile_pdf").unwrap();
    assert!(
        compile_def["inputSchema"]["properties"].get("engine").is_some(),
        "compile_pdf inputSchema must expose engine parameter"
    );

    // Helper for calling a tool and validating its structuredContent against its outputSchema
    let call_checked = |name: &'static str, args: Value| {
        let http = http.clone();
        let mcp_url = mcp_url.clone();
        let write_secret = write_secret.clone();
        let schema = schemas.get(name).cloned().unwrap();
        async move {
            let resp = http
                .post(&mcp_url)
                .bearer_auth(&write_secret)
                .json(&json!({
                    "jsonrpc": "2.0",
                    "id": format!("call-{}", name),
                    "method": "tools/call",
                    "params": { "name": name, "arguments": args }
                }))
                .send()
                .await
                .unwrap();
            assert_eq!(resp.status(), StatusCode::OK, "non-200 on {}", name);
            let body: Value = resp.json().await.unwrap();
            assert!(body.get("error").is_none(), "JSON-RPC error on {}: {:?}", name, body);
            assert_eq!(body["result"]["isError"], false, "tool error on {}: {:?}", name, body);
            let sc = &body["result"]["structuredContent"];
            assert!(sc.is_object(), "missing structuredContent on {}", name);
            assert_matches_output_schema(name, &schema, sc);
            body["result"].clone()
        }
    };

    call_checked("list_files", json!({})).await;
    call_checked("read_file", json!({ "path": "main.tex", "start_line": 1, "end_line": 8 })).await;
    call_checked(
        "write_file",
        json!({
            "path": "sections/contract.tex",
            "content": "\\section{Contract}\\label{sec:contract}\nChecking \\ref{sec:missing} and \\cite{missing_ref}.\n",
            "summary": "Add contract test file"
        }),
    )
    .await;
    call_checked(
        "patch_file",
        json!({
            "path": "sections/contract.tex",
            "old_text": "Checking",
            "new_text": "Verified",
            "summary": "Patch contract file"
        }),
    )
    .await;
    call_checked("search_project", json!({ "query": "Verified" })).await;
    let outline = call_checked("get_outline_and_labels", json!({})).await;
    assert!(
        outline["structuredContent"]["defined_labels"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v == "sec:contract")
    );
    assert!(
        outline["structuredContent"]["broken_refs"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v == "sec:missing")
    );
    assert!(
        outline["structuredContent"]["undefined_citations"]
            .as_array()
            .unwrap()
            .iter()
            .any(|v| v == "missing_ref")
    );

    let snap = call_checked("create_snapshot", json!({ "label": "Contract Checkpoint" })).await;
    let snap_id = snap["structuredContent"]["id"].as_str().unwrap().to_string();

    let prop = call_checked(
        "propose_edit",
        json!({
            "path": "sections/contract.tex",
            "title": "Contract Proposal",
            "rationale": "Schema verification",
            "proposed_content": "\\section{Contract}\nUpdated.\n"
        }),
    )
    .await;
    assert_eq!(prop["structuredContent"]["status"], "pending");
    call_checked("list_proposals", json!({})).await;

    call_checked("compile_pdf", json!({ "engine": "builtin" })).await;
    call_checked("get_diagnostics", json!({})).await;
    call_checked("audit_manuscript_readiness", json!({ "venue": "neurips" })).await;
    call_checked(
        "export_arxiv_package",
        json!({ "flatten": true, "strip_comments": true, "format": "tar.gz" }),
    )
    .await;
    call_checked(
        "add_review_comment",
        json!({ "file_path": "main.tex", "line_number": 2, "body": "Looks solid." }),
    )
    .await;
    call_checked("post_team_chat", json!({ "body": "Contract suite passed." })).await;
    call_checked("restore_snapshot", json!({ "snapshot_id": snap_id })).await;

    // Offline schema validation for network-backed citation tools + read-only/empty-query guards
    let sample_cite = parse_arxiv_atom(
        "1706.03762",
        "<feed><entry><title>Attention Is All You Need</title><author><name>Ashish Vaswani</name></author><published>2017-06-12T00:00:00Z</published></entry></feed>",
    )
    .unwrap();
    assert_matches_output_schema(
        "fetch_citation",
        schemas.get("fetch_citation").unwrap(),
        &serde_json::to_value(&sample_cite).unwrap(),
    );
    assert_matches_output_schema(
        "search_literature",
        schemas.get("search_literature").unwrap(),
        &json!({ "query": "attention", "source": "openalex", "count": 1, "results": [sample_cite] }),
    );
    let ro_cite: Value = http
        .post(&mcp_url)
        .bearer_auth(&read_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "ro-cite",
            "method": "tools/call",
            "params": { "name": "fetch_citation", "arguments": { "query": "1706.03762", "append_to_bib": true } }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(ro_cite["result"]["isError"], true);

    // Invalid engine on compile_pdf & invalid format on export_arxiv_package return clean JSON-RPC tool errors
    let bad_eng_resp = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "bad-eng",
            "method": "tools/call",
            "params": { "name": "compile_pdf", "arguments": { "engine": "does_not_exist" } }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_eng_resp.status(), StatusCode::OK);
    let bad_eng: Value = bad_eng_resp.json().await.unwrap();
    assert_eq!(bad_eng["jsonrpc"], "2.0");
    assert_eq!(bad_eng["result"]["isError"], true);

    // Verify export_arxiv_package across all supported formats (`zip`, `tex`) matches outputSchema
    let zip_pkg = call_checked(
        "export_arxiv_package",
        json!({ "flatten": true, "strip_comments": true, "format": "zip" }),
    )
    .await;
    assert_eq!(zip_pkg["structuredContent"]["format"], "zip");
    let tex_pkg = call_checked(
        "export_arxiv_package",
        json!({ "flatten": true, "strip_comments": true, "format": "tex" }),
    )
    .await;
    assert_eq!(tex_pkg["structuredContent"]["format"], "tex");

    // MRTR tasks/update structuredContent matches propose_edit outputSchema (including path) + tasks/cancel returns summary
    let mrtr_c: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "mrtr-c",
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "sections/mrtr_contract.tex",
                    "title": "MRTR Schema Check",
                    "proposed_content": "\\section{MRTR}\nOK.\n",
                    "await_approval": true
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let tid = mrtr_c["result"]["task"]["taskId"].as_str().unwrap().to_string();
    let mrtr_g: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": "mrtr-g", "method": "tasks/get", "params": { "taskId": tid } }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let req_key = mrtr_g["result"]["inputRequests"].as_object().unwrap().keys().next().unwrap().clone();
    let mrtr_u: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "mrtr-u",
            "method": "tasks/update",
            "params": {
                "taskId": tid,
                "inputResponses": { req_key: { "action": "accept", "content": { "decision": "accept" } } }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mrtr_u["result"]["status"], "completed");
    assert_matches_output_schema(
        "tasks/update(propose_edit)",
        schemas.get("propose_edit").unwrap(),
        &mrtr_u["result"]["result"]["structuredContent"],
    );
    assert_eq!(
        mrtr_u["result"]["result"]["structuredContent"]["path"],
        "sections/mrtr_contract.tex"
    );

    // Human UI REST approval syncs an input_required task to completed on tasks/get
    let mrtr_ui: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "mrtr-ui",
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "sections/mrtr_ui.tex",
                    "title": "Human UI Accept Sync",
                    "proposed_content": "\\section{UI}\nAccepted by human.\n",
                    "await_approval": true
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let ui_tid = mrtr_ui["result"]["task"]["taskId"].as_str().unwrap().to_string();
    let ui_pid = mrtr_ui["result"]["proposal_id"].as_str().unwrap().to_string();
    let ui_acc = owner
        .post(srv.url(&format!("/api/projects/{}/proposals/{}/accept", project_id, ui_pid)))
        .send()
        .await
        .unwrap();
    assert_eq!(ui_acc.status(), StatusCode::OK);
    let synced_task: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": "mrtr-ui-get", "method": "tasks/get", "params": { "taskId": ui_tid } }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(synced_task["result"]["status"], "completed");
    assert_matches_output_schema(
        "tasks/get(human_accept)",
        schemas.get("propose_edit").unwrap(),
        &synced_task["result"]["result"]["structuredContent"],
    );

    // tasks/cancel returns cancelled task summary
    let cancel_c: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "cancel-c",
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "sections/cancel_contract.tex",
                    "title": "Cancel Check",
                    "proposed_content": "cancel",
                    "await_approval": true
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let cancel_tid = cancel_c["result"]["task"]["taskId"].as_str().unwrap().to_string();
    let cancel_resp: Value = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .json(&json!({ "jsonrpc": "2.0", "id": "cancel-go", "method": "tasks/cancel", "params": { "taskId": cancel_tid } }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(cancel_resp["result"]["taskId"], cancel_tid);
    assert_eq!(cancel_resp["result"]["status"], "cancelled");

    // SSE subscription receives notification when a subscribed file is deleted
    let file_to_del: Value = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "sections/temp_del.tex", "content": "% temp\n" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let del_file_id = file_to_del["file"]["id"].as_str().unwrap().to_string();

    let mut sub_resp = http
        .post(&mcp_url)
        .bearer_auth(&write_secret)
        .header("Accept", "text/event-stream")
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "sub-del-1",
            "method": "subscriptions/listen",
            "params": {
                "resourcesListChanged": true,
                "resourceSubscriptions": ["rustlatex://project/files/sections/temp_del.tex"]
            }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(sub_resp.status(), StatusCode::OK);
    let _ack = tokio::time::timeout(Duration::from_secs(5), sub_resp.chunk())
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    let del_resp = owner
        .delete(srv.url(&format!("/api/projects/{}/files/{}", project_id, del_file_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(del_resp.status(), StatusCode::OK);
    let del_chunk = tokio::time::timeout(Duration::from_secs(5), sub_resp.chunk())
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    let del_text = String::from_utf8_lossy(&del_chunk);
    let del_data = del_text
        .lines()
        .find_map(|l| l.strip_prefix("data:"))
        .expect("expected SSE event on delete")
        .trim();
    let del_ev: Value = serde_json::from_str(del_data).unwrap();
    assert_eq!(del_ev["method"], "notifications/resources/updated");
    assert_eq!(
        del_ev["params"]["uri"],
        "rustlatex://project/files/sections/temp_del.tex"
    );
}

#[tokio::test]
async fn test_mcp_stdio_bridge_end_to_end() {
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
    use tokio::process::Command;

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "Stdio Bridge Paper",
            "owner_name": "Alice",
            "template": "article"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let mcp_url = srv.url(&format!("/api/projects/{}/mcp", project_id));

    let tok: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Stdio Agent", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let secret = tok["secret"].as_str().unwrap().to_string();

    let bin = env!("CARGO_BIN_EXE_rustlatex");
    let mut child = Command::new(bin)
        .args(["--mcp-stdio", "--url", &mcp_url, "--token", &secret])
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::null())
        .spawn()
        .expect("failed to spawn rustlatex --mcp-stdio");

    let mut stdin = child.stdin.take().unwrap();
    let stdout = child.stdout.take().unwrap();
    let mut lines = BufReader::new(stdout).lines();

    async fn send_line(stdin: &mut tokio::process::ChildStdin, v: Value) {
        let s = format!("{}\n", v);
        stdin.write_all(s.as_bytes()).await.unwrap();
        stdin.flush().await.unwrap();
    }
    async fn next_json(
        lines: &mut tokio::io::Lines<BufReader<tokio::process::ChildStdout>>,
    ) -> Value {
        let raw = tokio::time::timeout(Duration::from_secs(10), lines.next_line())
            .await
            .expect("stdio response timeout")
            .unwrap()
            .expect("unexpected stdio EOF");
        serde_json::from_str::<Value>(&raw).expect("invalid JSON from stdio bridge")
    }

    // 1. Stateless server/discover
    send_line(&mut stdin, json!({ "jsonrpc": "2.0", "id": 1, "method": "server/discover", "params": {} })).await;
    let disc = next_json(&mut lines).await;
    assert_eq!(disc["id"], 1);
    assert_eq!(disc["result"]["supportedVersions"][0], "2026-07-28");

    // 2. Unsupported protocol version forwarded verbatim as -32022
    send_line(
        &mut stdin,
        json!({
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/list",
            "params": { "_meta": { "io.modelcontextprotocol/protocolVersion": "1999-01-01" } }
        }),
    )
    .await;
    let bad_ver = next_json(&mut lines).await;
    assert_eq!(bad_ver["id"], 2);
    assert_eq!(bad_ver["error"]["code"], -32022);

    // 3. Dual-era initialize + notifications/initialized + ping
    send_line(
        &mut stdin,
        json!({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "initialize",
            "params": { "protocolVersion": "2025-11-25" }
        }),
    )
    .await;
    let init = next_json(&mut lines).await;
    assert_eq!(init["result"]["protocolVersion"], "2025-11-25");

    send_line(&mut stdin, json!({ "jsonrpc": "2.0", "method": "notifications/initialized" })).await;
    send_line(&mut stdin, json!({ "jsonrpc": "2.0", "id": 4, "method": "ping" })).await;
    let ping = next_json(&mut lines).await;
    assert_eq!(ping["id"], 4);
    assert_eq!(ping["result"], json!({}));

    // 4. tools/list & tools/call(get_outline_and_labels)
    send_line(&mut stdin, json!({ "jsonrpc": "2.0", "id": 5, "method": "tools/list", "params": {} })).await;
    let tl = next_json(&mut lines).await;
    assert_eq!(tl["result"]["tools"].as_array().unwrap().len(), 18);

    send_line(
        &mut stdin,
        json!({
            "jsonrpc": "2.0",
            "id": 6,
            "method": "tools/call",
            "params": { "name": "get_outline_and_labels", "arguments": {} }
        }),
    )
    .await;
    let outline = next_json(&mut lines).await;
    assert_eq!(outline["result"]["isError"], false);
    assert!(outline["result"]["structuredContent"]["defined_labels"].is_array());
    assert!(outline["result"]["structuredContent"]["undefined_citations"].is_array());

    // 5. subscriptions/listen SSE over stdio + live update + notifications/cancelled
    send_line(
        &mut stdin,
        json!({
            "jsonrpc": "2.0",
            "id": "stdio-sub-1",
            "method": "subscriptions/listen",
            "params": {
                "resourcesListChanged": true,
                "resourceSubscriptions": ["rustlatex://project/files/main.tex"]
            }
        }),
    )
    .await;
    let ack = next_json(&mut lines).await;
    assert_eq!(ack["method"], "notifications/subscriptions/acknowledged");

    let http = Client::new();
    let patch_resp = http
        .post(&mcp_url)
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "http-patch",
            "method": "tools/call",
            "params": {
                "name": "patch_file",
                "arguments": {
                    "path": "main.tex",
                    "old_text": "\\end{document}",
                    "new_text": "% STDIO_TEST_EVENT\n\\end{document}"
                }
            }
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(patch_resp.status(), StatusCode::OK);

    let upd = next_json(&mut lines).await;
    assert_eq!(upd["method"], "notifications/resources/updated");
    assert_eq!(upd["params"]["uri"], "rustlatex://project/files/main.tex");

    send_line(
        &mut stdin,
        json!({
            "jsonrpc": "2.0",
            "method": "notifications/cancelled",
            "params": { "requestId": "stdio-sub-1" }
        }),
    )
    .await;

    drop(stdin);
    let status = tokio::time::timeout(Duration::from_secs(5), child.wait())
        .await
        .expect("stdio bridge exit timeout")
        .unwrap();
    assert!(status.success(), "stdio bridge exited with {:?}", status);
}

#[tokio::test]
async fn test_ai_copilot_ocr_context_security_and_edge_cases() {
    use axum::{
        Router,
        body::{Body, Bytes},
        http::HeaderMap as MockHeaders,
        response::{IntoResponse, Response},
        routing::{get, post},
    };
    use futures_util::stream;

    // 1. Mock provider #1: full OpenAI-compatible server with reasoning tokens, split UTF-8 chunks,
    //    <think> tag output, and Authorization verification.
    let sentinel_key = "sk-rustlatex-zero-persist-audit-token-4242";
    let expected_auth = format!("Bearer {}", sentinel_key);
    let expected_auth_models = expected_auth.clone();
    let expected_auth_chat = expected_auth.clone();

    let mock_router = Router::new()
        .route(
            "/v1/models",
            get(move |headers: MockHeaders| {
                let auth_ok = headers
                    .get("authorization")
                    .and_then(|v| v.to_str().ok())
                    .map(|v| v == expected_auth_models)
                    .unwrap_or(false);
                async move {
                    if !auth_ok {
                        return (
                            StatusCode::UNAUTHORIZED,
                            axum::Json(json!({ "error": "unauthorized" })),
                        )
                            .into_response();
                    }
                    axum::Json(json!({
                        "data": [
                            { "id": "qwen3:1.7b" },
                            { "id": "qwen3-vl:2b" }
                        ]
                    }))
                    .into_response()
                }
            }),
        )
        .route(
            "/v1/chat/completions",
            post(move |headers: MockHeaders, axum::Json(body): axum::Json<Value>| {
                let auth_ok = headers
                    .get("authorization")
                    .and_then(|v| v.to_str().ok())
                    .map(|v| v == expected_auth_chat)
                    .unwrap_or(false);
                async move {
                    if !auth_ok {
                        return (
                            StatusCode::UNAUTHORIZED,
                            axum::Json(json!({ "error": "missing bearer key" })),
                        )
                            .into_response();
                    }
                    let is_stream = body["stream"].as_bool().unwrap_or(false);
                    let is_vision = body["messages"][0]["content"].is_array();
                    if is_vision {
                        return axum::Json(json!({
                            "choices": [{
                                "message": {
                                    "content": "<think>Reading equation...</think>\n```latex\n\\begin{equation}\n\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}\n\\end{equation}\n```"
                                }
                            }]
                        }))
                        .into_response();
                    }
                    if is_stream {
                        // Emit reasoning delta, then split a multi-byte UTF-8 Vietnamese word ("Tiếng Việt")
                        // across two raw byte chunks to verify byte-safe SSE buffering.
                        let line1 = format!(
                            "data: {}\n\n",
                            json!({ "choices": [{ "delta": { "content": "", "reasoning": "Thinking step 1" } }] })
                        );
                        let line2 = format!(
                            "data: {}\n\n",
                            json!({ "choices": [{ "delta": { "content": "Tiếng Việt — improved sentence." } }] })
                        );
                        let line2_bytes = line2.as_bytes();
                        // Split right inside the UTF-8 sequence of 'ế'
                        let split_at = line2
                            .find('ế')
                            .map(|idx| idx + 1)
                            .unwrap_or(line2_bytes.len() / 2);
                        let part_a = Bytes::copy_from_slice(&line2_bytes[..split_at]);
                        let part_b = Bytes::copy_from_slice(&line2_bytes[split_at..]);
                        let chunks: Vec<Result<Bytes, std::io::Error>> = vec![
                            Ok(Bytes::from(line1)),
                            Ok(part_a),
                            Ok(part_b),
                            Ok(Bytes::from("data: [DONE]\n\n")),
                        ];
                        return Response::builder()
                            .status(StatusCode::OK)
                            .header("content-type", "text/event-stream")
                            .body(Body::from_stream(stream::iter(chunks)))
                            .unwrap();
                    }
                    axum::Json(json!({
                        "choices": [{
                            "message": { "content": "<think>Internal draft</think>\n\\begin{equation}\nE = mc^2\n\\end{equation}" }
                        }]
                    }))
                    .into_response()
                }
            }),
        );
    let mock_listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let mock_addr = mock_listener.local_addr().unwrap();
    tokio::spawn(async move {
        let _ = axum::serve(mock_listener, mock_router).await;
    });
    let mock_base = format!("http://{}/v1", mock_addr);

    // 2. Mock provider #2: Ollama native `/api/tags` fallback when `/v1/models` returns empty
    let tags_router = Router::new()
        .route("/v1/models", get(|| async { axum::Json(json!({ "data": [] })) }))
        .route(
            "/api/tags",
            get(|| async {
                axum::Json(json!({
                    "models": [
                        { "name": "qwen3-coder:latest" },
                        { "name": "qwen3-vl:2b" }
                    ]
                }))
            }),
        );
    let tags_listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let tags_addr = tags_listener.local_addr().unwrap();
    tokio::spawn(async move {
        let _ = axum::serve(tags_listener, tags_router).await;
    });
    let tags_base = format!("http://{}/v1", tags_addr);

    // Use a real on-disk SQLite file so we can audit the raw DB/WAL bytes for zero API-key persistence!
    let tmp_db = NamedTempFile::new().unwrap();
    let db_path = tmp_db.path().to_path_buf();
    let db = Database::open(&db_path).unwrap();
    let srv = TestServer::start_with_db(db).await;

    let owner = client_with_cookies();
    let viewer = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "AI Security & Edge Cases", "owner_name": "Alice", "template": "article" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // Create a viewer member via invite
    let inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "label": "ReadOnly", "role": "viewer", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let redeemed = viewer
        .post(srv.url(&format!("/api/invites/{}/redeem", inv["token"].as_str().unwrap())))
        .json(&json!({ "display_name": "ViewerBob" }))
        .send()
        .await
        .unwrap();
    assert_eq!(redeemed.status(), StatusCode::OK);

    // Put duplicate text on lines 3 and 6 of main.tex to test line-windowed selection splicing
    let dup_tex = "\\documentclass{article}\n\\begin{document}\nRepeated sentence.\n\\section{Results}\nSome body text.\nRepeated sentence.\n\\end{document}\n";
    let up = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": dup_tex }))
        .send()
        .await
        .unwrap();
    assert_eq!(up.status(), StatusCode::CREATED);

    // A. Zero-Key AI Context Bundle includes project files, outline, bibliography, diagnostics, and source
    let ctx: Value = viewer
        .get(srv.url(&format!("/api/projects/{}/ai/context?file_path=main.tex", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let bundle = ctx["bundle"].as_str().unwrap();
    assert!(bundle.contains("## Project Files"), "bundle missing Project Files");
    assert!(bundle.contains("`main.tex`"), "bundle missing main.tex in Project Files");
    assert!(bundle.contains("## Outline"), "bundle missing Outline");
    assert!(bundle.contains("Results"), "bundle missing Results section in Outline");
    assert!(bundle.contains("## Bibliography"), "bundle missing Bibliography section");
    assert!(bundle.contains("@"), "bundle missing BibTeX entry content");
    assert!(bundle.contains("## Diagnostics"), "bundle missing Diagnostics");
    assert!(bundle.contains("## Source (`main.tex`)"), "bundle missing Source");

    // B. Model auto-detection: unreachable -> 400; 401 -> 400 (no key leak); Ollama /api/tags fallback -> 200
    let unreach = owner
        .post(srv.url(&format!("/api/projects/{}/ai/models", project_id)))
        .json(&json!({ "base_url": "http://127.0.0.1:1/v1" }))
        .send()
        .await
        .unwrap();
    assert_eq!(unreach.status(), StatusCode::BAD_REQUEST);

    let unauth = owner
        .post(srv.url(&format!("/api/projects/{}/ai/models", project_id)))
        .json(&json!({ "base_url": mock_base, "api_key": "wrong-key" }))
        .send()
        .await
        .unwrap();
    assert_eq!(unauth.status(), StatusCode::BAD_REQUEST);
    let unauth_text = unauth.text().await.unwrap();
    assert!(!unauth_text.contains("wrong-key"));

    let tags_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/ai/models", project_id)))
        .json(&json!({ "base_url": tags_base }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(tags_res["count"], 2);
    assert!(tags_res["models"].as_array().unwrap().iter().any(|m| m == "qwen3-vl:2b"));

    let authed_models: Value = owner
        .post(srv.url(&format!("/api/projects/{}/ai/models", project_id)))
        .json(&json!({ "base_url": mock_base, "api_key": sentinel_key }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(authed_models["count"], 2);

    // C. Streaming selection rewrite with reasoning tokens + split UTF-8 + duplicate line window
    let stream_resp = owner
        .post(srv.url(&format!("/api/projects/{}/ai/stream", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "api_key": sentinel_key,
            "model": "qwen3:1.7b",
            "task": "polish",
            "file_path": "main.tex",
            "selected_text": "Repeated sentence.",
            "selection_start_line": 6,
            "selection_end_line": 6,
            "submit_as_proposal": true
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(stream_resp.status(), StatusCode::OK);
    let stream_body = stream_resp.text().await.unwrap();
    assert!(stream_body.contains("\"thinking\":\"Thinking step 1\""));
    assert!(stream_body.contains("Tiếng Việt — improved sentence."));

    let done_payload: Value = stream_body
        .lines()
        .filter_map(|l| l.strip_prefix("data:"))
        .filter_map(|d| serde_json::from_str::<Value>(d.trim()).ok())
        .find(|v| v["done"] == true)
        .expect("expected done SSE event");
    let prop_id = done_payload["proposal"]["id"].as_str().unwrap().to_string();
    let proposed_content = done_payload["proposal"]["proposed_content"].as_str().unwrap();
    let prop_lines: Vec<&str> = proposed_content.lines().collect();
    assert_eq!(prop_lines[2], "Repeated sentence.", "line 3 must stay untouched");
    assert_eq!(prop_lines[5], "Tiếng Việt — improved sentence.", "line 6 must be rewritten");

    // Diff + Accept proposal -> auto-snapshot + updates file
    let diff_res: Value = owner
        .get(srv.url(&format!("/api/projects/{}/proposals/{}/diff", project_id, prop_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(diff_res["additions"], 1);
    assert_eq!(diff_res["deletions"], 1);

    let acc_res = owner
        .post(srv.url(&format!("/api/projects/{}/proposals/{}/accept", project_id, prop_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(acc_res.status(), StatusCode::OK);

    // D. Viewer permissions: read-only tasks (formula) allowed, file rewrite tasks (polish) -> 403
    let viewer_formula = viewer
        .post(srv.url(&format!("/api/projects/{}/ai/assist", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "api_key": sentinel_key,
            "model": "qwen3:1.7b",
            "task": "formula",
            "file_path": "main.tex",
            "instruction": "Einstein equation"
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(viewer_formula.status(), StatusCode::OK);
    let vf_json: Value = viewer_formula.json().await.unwrap();
    assert_eq!(vf_json["reply"], "\\begin{equation}\nE = mc^2\n\\end{equation}");

    let viewer_rewrite = viewer
        .post(srv.url(&format!("/api/projects/{}/ai/stream", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "api_key": sentinel_key,
            "model": "qwen3:1.7b",
            "task": "polish",
            "file_path": "main.tex"
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(viewer_rewrite.status(), StatusCode::FORBIDDEN);

    // E. Vision OCR strips <think> + fences and rejects invalid data URLs
    let bad_ocr = owner
        .post(srv.url(&format!("/api/projects/{}/ai/ocr", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "api_key": sentinel_key,
            "model": "qwen3-vl:2b",
            "image_data_url": "https://example.com/not-a-data-url.png",
            "mode": "equation"
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(bad_ocr.status(), StatusCode::BAD_REQUEST);

    let good_ocr: Value = owner
        .post(srv.url(&format!("/api/projects/{}/ai/ocr", project_id)))
        .json(&json!({
            "base_url": mock_base,
            "api_key": sentinel_key,
            "model": "qwen3-vl:2b",
            "image_data_url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
            "mode": "equation"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        good_ocr["latex"],
        "\\begin{equation}\n\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}\n\\end{equation}"
    );

    // F. Zero-Persistence Privacy Audit: sentinel API key MUST NOT exist anywhere in SQLite (.db / -wal / -shm)
    for suffix in ["", "-wal", "-shm"] {
        let p = format!("{}{}", db_path.display(), suffix);
        if let Ok(bytes) = std::fs::read(&p) {
            assert!(
                !bytes.windows(sentinel_key.len()).any(|w| w == sentinel_key.as_bytes()),
                "API key leaked into SQLite file: {}",
                p
            );
        }
    }
}

#[tokio::test]
async fn test_publication_readiness_venues_bibtex_and_all_export_formats() {
    use flate2::read::GzDecoder;
    use std::io::{Cursor, Read};
    use zip::ZipArchive;

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    // 1. Create a real multi-section NeurIPS template project
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "Publication Readiness & Multi-Format Export Suite",
            "owner_name": "Alice",
            "template": "neurips"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // 2. Endpoint validation & viewer RBAC checks
    let empty_search = owner
        .post(srv.url(&format!("/api/projects/{}/bibtex/search", project_id)))
        .json(&json!({ "query": "   " }))
        .send()
        .await
        .unwrap();
    assert_eq!(empty_search.status(), StatusCode::BAD_REQUEST);

    let empty_lookup = owner
        .post(srv.url(&format!("/api/projects/{}/bibtex/lookup", project_id)))
        .json(&json!({ "query": "", "append_to_bib": false }))
        .send()
        .await
        .unwrap();
    assert_eq!(empty_lookup.status(), StatusCode::BAD_REQUEST);

    let empty_append = owner
        .post(srv.url(&format!("/api/projects/{}/bibtex/append", project_id)))
        .json(&json!({ "bibtex": "   " }))
        .send()
        .await
        .unwrap();
    assert_eq!(empty_append.status(), StatusCode::BAD_REQUEST);

    // Viewer cannot append BibTeX entries
    let inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "role": "viewer", "max_uses": 5 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let viewer = client_with_cookies();
    let redeem_resp = viewer
        .post(srv.url(&format!("/api/invites/{}/redeem", inv["token"].as_str().unwrap())))
        .json(&json!({ "display_name": "Bob Viewer" }))
        .send()
        .await
        .unwrap();
    assert_eq!(redeem_resp.status(), StatusCode::OK);
    let viewer_append = viewer
        .post(srv.url(&format!("/api/projects/{}/bibtex/append", project_id)))
        .json(&json!({ "bibtex": "@article{v2026, author={V}, title={T}, year=2026}" }))
        .send()
        .await
        .unwrap();
    assert_eq!(viewer_append.status(), StatusCode::FORBIDDEN);

    // 3. Inject realistic manuscript artifacts:
    //    - %!TEX directive, ./sections/method relative input, % TODO leak, \% escaped percent
    //    - commented-out \cite{commented2026} (must NOT count as undefined) + real \cite{missing2026}
    //    - verbatim environment containing `%` (must NOT be stripped)
    //    - auxiliary junk files (.aux, .log, .out, .synctex.gz, main.pdf)
    let files_list: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let main_id = files_list["files"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["path"] == "main.tex")
        .unwrap()["id"]
        .as_str()
        .unwrap()
        .to_string();
    let orig_main: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files/{}", project_id, main_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let patched_main = format!(
        "%!TEX program = xelatex\n{}",
        orig_main["content"]
            .as_str()
            .unwrap()
            .replace(
                "\\input{sections/method}",
                "\\input{./sections/method}\n% TODO: remove private draft comment before arXiv\n% \\cite{commented2026}\nWe achieved 98.5\\% accuracy \\cite{missing2026}.\n\\begin{verbatim}\nprintf(\"100% verbatim % intact\");\n\\end{verbatim}"
            )
    );
    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": patched_main }))
        .send()
        .await
        .unwrap();

    for junk in ["main.aux", "main.log", "main.out", "main.synctex.gz", "main.pdf"] {
        owner
            .post(srv.url(&format!("/api/projects/{}/files", project_id)))
            .json(&json!({ "path": junk, "content": format!("JUNK {}", junk) }))
            .send()
            .await
            .unwrap();
    }

    // Add single-line, unbraced numeric year, and nested-brace BibTeX entries + format them
    let messy_bib = "@comment{skip me}\n@article{single2024, author={Alice Smith}, title={Single Line}, year=2024}\n@inproceedings{nested2023,\n  title = {{Deep {CRDT} Synthesis}},\n  author = \"Bob Lee\",\n  year = 2023\n}\n@book{single2024,\n  author = {Dup},\n  title = {Dup},\n  year = {2024}\n}\n";
    let fmt_resp: Value = owner
        .post(srv.url(&format!("/api/projects/{}/bibtex/format", project_id)))
        .json(&json!({ "content": messy_bib }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fmt_resp["entry_count"], 3);
    assert_eq!(fmt_resp["duplicate_keys"], json!(["single2024"]));
    let formatted_bib = fmt_resp["formatted"].as_str().unwrap();
    assert!(formatted_bib.contains("@inproceedings{nested2023,"));
    assert!(formatted_bib.contains("title  = {{Deep {CRDT} Synthesis}}"));
    assert!(formatted_bib.contains("year   = {2023}"));
    assert!(formatted_bib.contains("year   = {2024}"));
    assert!(!formatted_bib.contains("@comment"));

    // BibTeX audit must detect missing2026, ignore commented2026, and report unused knuth1984tex
    let audit: Value = owner
        .get(srv.url(&format!("/api/projects/{}/bibtex/audit", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let undefs = audit["undefined_citations"].as_array().unwrap();
    assert!(undefs.iter().any(|v| v == "missing2026"));
    assert!(!undefs.iter().any(|v| v == "commented2026"));
    assert!(audit["unused_entries"].as_array().unwrap().iter().any(|v| v == "knuth1984tex"));

    // 4. Readiness audit across all 6 advertised venue budgets + document-order section breakdown
    let expected_venues = [
        ("neurips", "NeurIPS", 9),
        ("icml", "ICML", 8),
        ("iclr", "ICLR", 10),
        ("ieee", "IEEE Conference", 6),
        ("acm", "ACM", 10),
        ("thesis", "Thesis / Dissertation", 120),
    ];
    for (slug, expected_name, expected_max_pages) in expected_venues {
        let rep: Value = owner
            .get(srv.url(&format!("/api/projects/{}/readiness?venue={}", project_id, slug)))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(rep["venue"], expected_name);
        assert_eq!(rep["max_pages"], expected_max_pages);
        assert!(rep["score"].as_u64().unwrap() < 100);
        assert_eq!(rep["ready_for_submission"], false);
        assert!(rep["total_words"].as_u64().unwrap() > 100);
        assert!(rep["abstract_words"].as_u64().unwrap() > 25);
        assert!(!rep["todo_leaks"].as_array().unwrap().is_empty());

        // Sections must follow document reading order: Introduction -> Method & Theoretical Guarantees -> Ablation Study -> Conclusion
        let sec_titles: Vec<&str> = rep["section_words"]
            .as_array()
            .unwrap()
            .iter()
            .map(|s| s["title"].as_str().unwrap())
            .collect();
        assert_eq!(
            sec_titles,
            vec![
                "Introduction",
                "Method & Theoretical Guarantees",
                "Ablation Study",
                "Conclusion"
            ]
        );
    }

    // 5. Inspect arXiv .tar.gz bytes: valid ustar, ./sections/method inlined, %!TEX / \% / verbatim % preserved, TODO stripped, no aux junk
    let tgz_bytes = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=tar.gz&flatten=true&strip_comments=true",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    let mut gz = GzDecoder::new(&tgz_bytes[..]);
    let mut tar_bytes = Vec::new();
    gz.read_to_end(&mut tar_bytes).unwrap();
    assert_eq!(&tar_bytes[257..262], b"ustar");
    let tar_str = String::from_utf8_lossy(&tar_bytes);
    assert!(tar_str.contains("%!TEX program = xelatex"));
    assert!(tar_str.contains("Strong Eventual Convergence"));
    assert!(tar_str.contains("98.5\\% accuracy"));
    assert!(tar_str.contains("printf(\"100% verbatim % intact\");"));
    assert!(!tar_str.contains("remove private draft comment"));
    for junk in ["main.aux", "main.log", "main.out", "main.synctex.gz", "main.pdf", "sections/method.tex"] {
        assert!(!tar_str.contains(junk), "tar.gz unexpectedly contained {}", junk);
    }

    // 6. Inspect arXiv .zip bytes: exact entries, no aux junk, no inlined sections/method.tex
    let zip_bytes = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=zip&flatten=true&strip_comments=true",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    let mut za = ZipArchive::new(Cursor::new(zip_bytes.to_vec())).unwrap();
    let mut zip_names: Vec<String> = (0..za.len())
        .map(|i| za.by_index(i).unwrap().name().unwrap().to_string())
        .collect();
    zip_names.sort();
    assert_eq!(zip_names, vec!["main.tex", "references.bib"]);
    let mut zip_main = String::new();
    za.by_name("main.tex").unwrap().read_to_string(&mut zip_main).unwrap();
    assert!(zip_main.contains("%!TEX program = xelatex"));
    assert!(zip_main.contains("Strong Eventual Convergence"));
    assert!(!zip_main.contains("remove private draft comment"));

    // 7. Inspect flattened .tex & strip_comments=false toggle
    let flat_tex = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=tex&flatten=true&strip_comments=true",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert_eq!(flat_tex, zip_main);

    let unstripped_tex = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=tex&flatten=true&strip_comments=false",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(unstripped_tex.contains("remove private draft comment"));

    // 8. Inspect Clean GitHub-Flavored Markdown (.md)
    let md = owner
        .get(srv.url(&format!("/api/projects/{}/export/markdown", project_id)))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(md.contains("# Sparse State-Space Collaborative Optimization for Fast Document Synthesis"));
    assert!(md.contains("## Method & Theoretical Guarantees"));
    assert!(md.contains("**Theorem (Strong Eventual Convergence).**"));
    assert!(md.contains("$50\\times$"));
    assert!(md.contains("| Configuration | P95 Sync (ms) | Build Time (ms) | Peak RAM (MB) |\n| --- | --- | --- | --- |"));
    assert!(!md.contains("\\input{"));

    // 9. Inspect Standalone Printable HTML (.html)
    let html = owner
        .get(srv.url(&format!("/api/projects/{}/export/html", project_id)))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(html.contains("<!DOCTYPE html>"));
    assert!(html.contains("@media print"));
    assert!(html.contains("<h2>Method &amp; Theoretical Guarantees</h2>"));
    assert!(html.contains("<blockquote>"));
    assert!(html.contains("<table>"));
    assert!(html.contains("<thead><tr><th>Configuration</th>"));
    assert!(html.contains("<td><strong>78</strong></td>"));
    assert!(html.contains("<span class=\"math-inline\">$50\\times$</span>"));
    assert!(html.contains("<pre><code>printf(&quot;100% verbatim % intact&quot;);</code></pre>"));
    assert!(!html.contains("<p>| Configuration"));
    assert!(!html.contains("**Abstract.**"));

    // 10. Create snapshot, export native Git .bundle, and `git clone` it to confirm working repo
    owner
        .post(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .json(&json!({ "label": "Camera-ready snapshot" }))
        .send()
        .await
        .unwrap();
    let bundle_bytes = owner
        .get(srv.url(&format!("/api/projects/{}/git/bundle", project_id)))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    assert!(bundle_bytes.starts_with(b"# v2 git bundle"));
    let tmp = tempfile::tempdir().unwrap();
    let bundle_path = tmp.path().join("pub.bundle");
    let clone_dir = tmp.path().join("cloned");
    std::fs::write(&bundle_path, &bundle_bytes).unwrap();
    let clone_out = std::process::Command::new("git")
        .args(["clone", bundle_path.to_str().unwrap(), clone_dir.to_str().unwrap()])
        .output()
        .unwrap();
    assert!(
        clone_out.status.success(),
        "git clone failed: {}",
        String::from_utf8_lossy(&clone_out.stderr)
    );
    assert!(clone_dir.join("main.tex").is_file());
    assert!(clone_dir.join("sections/method.tex").is_file());
    assert!(clone_dir.join("references.bib").is_file());
}

#[tokio::test]
async fn test_git_snapshots_diff_restore_bundle_and_server_restart_persistence() {
    let tmp_db = NamedTempFile::new().unwrap();
    let db_path = tmp_db.path().to_path_buf();

    // Start Server Instance 1 backed by a real SQLite file on disk
    let db1 = Database::open(&db_path).unwrap();
    let srv1 = TestServer::start_with_db(db1).await;
    let owner = client_with_cookies();
    let viewer = client_with_cookies();

    let created: Value = owner
        .post(srv1.url("/api/projects"))
        .json(&json!({
            "title": "Git  -- History & Snapshots!",
            "owner_name": "Alice",
            "template": "blank"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let owner_token = created["member_token"].as_str().unwrap().to_string();

    // Connect a live WebSocket client to verify snapshot_created broadcasts for AI auto-snapshots
    let ws_url = srv1.ws_url(&format!("/ws/projects/{}?token={}", project_id, owner_token));
    let (mut ws, _) = connect_async(&ws_url).await.unwrap();

    // Set initial multi-file state + Snapshot V1
    let main_v1 = "\\documentclass{article}\n\\begin{document}\nV1 Baseline Paragraph.\n\\end{document}\n";
    let sec_v1 = "\\section{Notes}\nInitial notes v1.\n";
    owner
        .post(srv1.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": main_v1 }))
        .send()
        .await
        .unwrap();
    owner
        .post(srv1.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "sections/notes.tex", "content": sec_v1 }))
        .send()
        .await
        .unwrap();

    let snap1: Value = owner
        .post(srv1.url(&format!("/api/projects/{}/snapshots", project_id)))
        .json(&json!({ "label": "Milestone V1" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let snap1_id = snap1["snapshot"]["id"].as_str().unwrap().to_string();
    assert_eq!(snap1["snapshot"]["file_count"].as_i64().unwrap(), 2);

    // Modify main.tex, add extra.tex, and create Snapshot V2 (with empty label -> default label)
    let main_v2 = "\\documentclass{article}\n\\begin{document}\nV2 Expanded Paragraph.\n\\end{document}\n";
    owner
        .post(srv1.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": main_v2 }))
        .send()
        .await
        .unwrap();
    owner
        .post(srv1.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "extra.tex", "content": "Extra appendix v2.\n" }))
        .send()
        .await
        .unwrap();
    let snap2: Value = owner
        .post(srv1.url(&format!("/api/projects/{}/snapshots", project_id)))
        .json(&json!({ "label": "" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let snap2_id = snap2["snapshot"]["id"].as_str().unwrap().to_string();
    assert!(snap2["snapshot"]["label"].as_str().unwrap().starts_with("Snapshot at rev #"));

    // Create & accept an AI proposal -> must auto-create snapshot AND broadcast `snapshot_created` over WS
    let prop: Value = owner
        .post(srv1.url(&format!("/api/projects/{}/proposals", project_id)))
        .json(&json!({
            "file_path": "main.tex",
            "title": "Polish abstract wording",
            "proposed_content": "\\documentclass{article}\n\\begin{document}\nV3 AI Polished Paragraph.\n\\end{document}\n"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let prop_id = prop["proposal"]["id"].as_str().unwrap();

    let acc = owner
        .post(srv1.url(&format!("/api/projects/{}/proposals/{}/accept", project_id, prop_id)))
        .send()
        .await
        .unwrap();
    assert_eq!(acc.status(), StatusCode::OK);

    // Confirm WebSocket received `snapshot_created` for the AI auto-snapshot
    let mut saw_ai_snap_ws = false;
    let deadline = tokio::time::Instant::now() + Duration::from_secs(3);
    while tokio::time::Instant::now() < deadline {
        match tokio::time::timeout(Duration::from_millis(400), ws.next()).await {
            Ok(Some(Ok(WsMsg::Text(txt)))) => {
                if let Ok(v) = serde_json::from_str::<Value>(&txt)
                    && v["type"] == "snapshot_created"
                    && v["snapshot"]["label"]
                        .as_str()
                        .unwrap_or("")
                        .contains("Before accepting AI edit: Polish abstract wording")
                {
                    saw_ai_snap_ws = true;
                    break;
                }
            }
            _ => break,
        }
    }
    assert!(saw_ai_snap_ws, "Expected WS broadcast `snapshot_created` on AI proposal accept");
    let _ = ws.close(None).await;

    // Verify Snapshot-to-Snapshot diff (`?compare_to=`) between V1 and V2
    let diff_v1_v2: Value = owner
        .get(srv1.url(&format!(
            "/api/projects/{}/snapshots/{}/diff?compare_to={}",
            project_id, snap1_id, snap2_id
        )))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        diff_v1_v2["target_label"].as_str().unwrap(),
        snap2["snapshot"]["label"].as_str().unwrap()
    );
    let files_v1_v2 = diff_v1_v2["files"].as_array().unwrap();
    let paths_v1_v2: HashSet<&str> = files_v1_v2
        .iter()
        .map(|f| f["path"].as_str().unwrap())
        .collect();
    assert!(paths_v1_v2.contains("main.tex"));
    assert!(paths_v1_v2.contains("extra.tex"));
    assert!(!paths_v1_v2.contains("sections/notes.tex"));

    // Verify Viewer role can list/diff snapshots and export .bundle, but gets 403 on create/restore
    let inv: Value = owner
        .post(srv1.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "role": "viewer", "label": "Reviewer" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let inv_tok = inv["token"].as_str().unwrap();
    let redeem = viewer
        .post(srv1.url(&format!("/api/invites/{}/redeem", inv_tok)))
        .json(&json!({ "display_name": "Bob Viewer" }))
        .send()
        .await
        .unwrap();
    assert_eq!(redeem.status(), StatusCode::OK);
    assert_eq!(
        viewer
            .get(srv1.url(&format!("/api/projects/{}/snapshots", project_id)))
            .send()
            .await
            .unwrap()
            .status(),
        StatusCode::OK
    );
    assert_eq!(
        viewer
            .post(srv1.url(&format!("/api/projects/{}/snapshots", project_id)))
            .json(&json!({ "label": "Should fail" }))
            .send()
            .await
            .unwrap()
            .status(),
        StatusCode::FORBIDDEN
    );
    assert_eq!(
        viewer
            .post(srv1.url(&format!("/api/projects/{}/snapshots/{}/restore", project_id, snap1_id)))
            .send()
            .await
            .unwrap()
            .status(),
        StatusCode::FORBIDDEN
    );

    // Drop Server Instance 1 completely and start Server Instance 2 on the SAME SQLite file
    drop(srv1);
    let db2 = Database::open(&db_path).unwrap();
    let srv2 = TestServer::start_with_db(db2).await;

    // Confirm all 4 snapshots (Initial project state + V1 + V2 + AI auto-snapshot) survived server restart
    let snaps_after_restart: Value = Client::new()
        .get(srv2.url(&format!("/api/projects/{}/snapshots", project_id)))
        .bearer_auth(&owner_token)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let snap_list = snaps_after_restart["snapshots"].as_array().unwrap();
    assert_eq!(snap_list.len(), 4, "Expected all 4 snapshots to persist across server restart");

    // Verify git/status reports slugified clone_hint and commit_count = snapshots + 1 = 5
    let gs: Value = Client::new()
        .get(srv2.url(&format!("/api/projects/{}/git/status", project_id)))
        .bearer_auth(&owner_token)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(gs["git_available"], true);
    assert_eq!(gs["commit_count"].as_u64().unwrap(), 5);
    assert!(
        gs["clone_hint"]
            .as_str()
            .unwrap()
            .contains("git-history-snapshots.bundle"),
        "Expected collapsed slug in clone_hint, got {:?}",
        gs["clone_hint"]
    );

    // Export .bundle after restart and clone it with real `git clone`
    let bundle_resp = Client::new()
        .get(srv2.url(&format!("/api/projects/{}/git/bundle", project_id)))
        .bearer_auth(&owner_token)
        .send()
        .await
        .unwrap();
    assert_eq!(bundle_resp.status(), StatusCode::OK);
    let cd = bundle_resp
        .headers()
        .get(reqwest::header::CONTENT_DISPOSITION)
        .unwrap()
        .to_str()
        .unwrap()
        .to_string();
    assert!(cd.contains("git-history-snapshots.bundle"), "Unexpected header: {cd}");
    let bundle_bytes = bundle_resp.bytes().await.unwrap();
    assert!(bundle_bytes.starts_with(b"# v2 git bundle"));

    let tmp_clone = tempfile::tempdir().unwrap();
    let bundle_file = tmp_clone.path().join("exported.bundle");
    let clone_dir = tmp_clone.path().join("repo");
    std::fs::write(&bundle_file, &bundle_bytes).unwrap();
    let clone_out = std::process::Command::new("git")
        .args(["clone", bundle_file.to_str().unwrap(), clone_dir.to_str().unwrap()])
        .output()
        .unwrap();
    assert!(
        clone_out.status.success(),
        "git clone failed: {}",
        String::from_utf8_lossy(&clone_out.stderr)
    );
    let log_out = std::process::Command::new("git")
        .args(["-C", clone_dir.to_str().unwrap(), "log", "--reverse", "--format=%s"])
        .output()
        .unwrap();
    assert!(log_out.status.success());
    let log_lines: Vec<String> = String::from_utf8_lossy(&log_out.stdout)
        .lines()
        .map(str::to_string)
        .collect();
    assert_eq!(log_lines.len(), 5, "Expected 5 commits in cloned bundle: {log_lines:?}");
    assert!(log_lines[0].contains("Initial project state"));
    assert!(log_lines[1].contains("Milestone V1"));
    assert!(log_lines[2].contains("Snapshot at rev #"));
    assert!(log_lines[3].contains("Before accepting AI edit: Polish abstract wording"));
    assert!(log_lines[4].contains("Workspace state at rev #"));

    // Verify HEAD content matches V3 AI polished text
    let head_main = std::fs::read_to_string(clone_dir.join("main.tex")).unwrap();
    assert!(head_main.contains("V3 AI Polished Paragraph."));
    assert!(clone_dir.join("extra.tex").is_file());

    // Restore Snapshot V1 after server restart and verify multi-file revert (extra.tex deleted, main.tex reverted)
    let restored: Value = Client::new()
        .post(srv2.url(&format!("/api/projects/{}/snapshots/{}/restore", project_id, snap1_id)))
        .bearer_auth(&owner_token)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(restored["restored"], true);
    let restored_files = restored["files"].as_array().unwrap();
    let restored_paths: HashSet<&str> = restored_files
        .iter()
        .map(|f| f["path"].as_str().unwrap())
        .collect();
    assert!(restored_paths.contains("main.tex"));
    assert!(restored_paths.contains("sections/notes.tex"));
    assert!(!restored_paths.contains("extra.tex"), "extra.tex should be removed after restoring V1");

    // Confirm diff of V1 vs Current Workspace is now empty
    let diff_final: Value = Client::new()
        .get(srv2.url(&format!("/api/projects/{}/snapshots/{}/diff", project_id, snap1_id)))
        .bearer_auth(&owner_token)
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(diff_final["files"].as_array().unwrap().len(), 0);
}

#[tokio::test]
async fn test_fast_pdf_last_good_page_count_preservation_and_20sec_synctex_consistency() {
    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Fast-PDF 20-Sec Verify", "owner_name": "Alice", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    // Build a 20-section / 20-equation / 10-table document
    let mut lines = vec![
        "\\documentclass[11pt]{article}".to_string(),
        "\\title{20-Section Benchmark Document}".to_string(),
        "\\author{Test Suite}".to_string(),
        "\\begin{document}".to_string(),
        "\\maketitle".to_string(),
    ];
    let mut section_lines = Vec::new();
    for s in 1..=20 {
        section_lines.push(lines.len() + 1);
        lines.push(format!("\\section{{Section {s}: Verification}}\\label{{sec:s{s}}}"));
        lines.push(format!(
            "Section~\\ref{{sec:s{s}}} checks multi-page Fast-PDF rendering and SyncTeX consistency via Eq.~\\eqref{{eq:e{s}}}."
        ));
        lines.push(format!("\\begin{{equation}}\\label{{eq:e{s}}}"));
        lines.push(format!("f_{s}(x) = \\sum_{{i=1}}^{{n}} \\frac{{x_i^{s}}}{{{s} + 1}}"));
        lines.push("\\end{equation}".to_string());
        if s <= 10 {
            lines.push("\\begin{table}[h]".to_string());
            lines.push(format!("\\caption{{Stage {s} Results}}"));
            lines.push("\\begin{tabular}{lrr}".to_string());
            lines.push("\\toprule".to_string());
            lines.push("Metric & Mean & P95 \\\\".to_string());
            lines.push("\\midrule".to_string());
            lines.push(format!("Build {s} & 1.5 & 2.0 \\\\"));
            lines.push("\\bottomrule".to_string());
            lines.push("\\end{tabular}".to_string());
            lines.push("\\end{table}".to_string());
        }
        lines.push(String::new());
    }
    lines.push("\\end{document}".to_string());
    let doc = lines.join("\n");

    let put_resp = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": doc }))
        .send()
        .await
        .unwrap();
    assert_eq!(put_resp.status(), StatusCode::CREATED);

    let build1: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "builtin" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(build1["build"]["status"], "succeeded");
    assert_eq!(build1["build"]["engine"], "builtin");
    assert_eq!(build1["build"]["has_synctex"], true);
    let good_pages = build1["build"]["page_count"].as_u64().unwrap();
    assert!(good_pages >= 4, "20-sec/20-eq/10-table doc should span >=4 pages, got {good_pages}");

    // Verify reverse SyncTeX on every page matches forward SyncTeX for that page's primary line
    for page in 1..=good_pages {
        let rev: Value = owner
            .get(srv.url(&format!("/api/projects/{}/synctex?page={}", project_id, page)))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        let rev_line = rev["line"].as_u64().unwrap();
        let fwd: Value = owner
            .get(srv.url(&format!(
                "/api/projects/{}/synctex?file=main.tex&line={}",
                project_id, rev_line
            )))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        // Forward SyncTeX for a line starting a page should land on that page (unless a multi-line table straddled from page-1)
        let fwd_page = fwd["page"].as_u64().unwrap();
        assert!(
            fwd_page == page || fwd_page + 1 == page,
            "Page {page} reverse line {rev_line} forward-mapped to unexpected page {fwd_page}"
        );
    }

    // Verify Section 20 forward-maps to the last page
    let last_sec_line = *section_lines.last().unwrap();
    let fwd_last: Value = owner
        .get(srv.url(&format!(
            "/api/projects/{}/synctex?file=main.tex&line={}",
            project_id, last_sec_line
        )))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(fwd_last["page"].as_u64().unwrap(), good_pages);

    // Introduce a syntax error and compile -> failed build must preserve last_good_page_count on GET /api/projects/{id}
    let broken = "\\documentclass{article}\n\\begin{document}\n\\begin{itemize}\n\\item broken\n\\end{enumerate}\n\\end{document}\n";
    owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": broken }))
        .send()
        .await
        .unwrap();

    let build2: Value = owner
        .post(srv.url(&format!("/api/projects/{}/builds", project_id)))
        .json(&json!({ "engine": "builtin" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(build2["build"]["status"], "failed");
    assert_eq!(build2["build"]["page_count"], 0);
    assert_eq!(build2["build"]["diagnostics"][0]["quick_fix"]["action"], "replace_line");

    let proj_after_fail: Value = owner
        .get(srv.url(&format!("/api/projects/{}", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        proj_after_fail["last_good_page_count"].as_u64().unwrap(),
        good_pages,
        "GET /api/projects/{{id}} must preserve last_good_page_count after a failed build"
    );
}

#[tokio::test]
async fn test_ai_proposal_conflict_blocks_stale_accept_and_preserves_state() {
    let srv = TestServer::start_in_memory().await;
    let owner = Client::builder().cookie_store(true).build().unwrap();
    let mcp_http = Client::new();

    // 1. Create project & set initial main.tex
    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "Stale Proposal Conflict Guard",
            "template": "minimal",
            "owner_name": "Alice"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();
    let original = "\\documentclass{article}\n\\begin{document}\nOriginal claim.\n\\end{document}\n";
    let proposed = "\\documentclass{article}\n\\begin{document}\nRevised claim.\n\\end{document}\n";
    let peer_edit = "\\documentclass{article}\n\\begin{document}\nPeer amended the claim.\n\\end{document}\n";

    let put_orig = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": original }))
        .send()
        .await
        .unwrap();
    assert_eq!(put_orig.status(), StatusCode::CREATED);

    // 2. Create scoped write MCP token & submit MRTR propose_edit
    let tok_res: Value = owner
        .post(srv.url(&format!("/api/projects/{}/mcp/tokens", project_id)))
        .json(&json!({ "label": "Conflict Guard Bot", "scope": "write" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let secret = tok_res["secret"].as_str().unwrap().to_string();

    let propose: Value = mcp_http
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "prop-1",
            "method": "tools/call",
            "params": {
                "name": "propose_edit",
                "arguments": {
                    "path": "main.tex",
                    "title": "Revise claim",
                    "proposed_content": proposed,
                    "await_approval": true
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let prop_id = propose["result"]["proposal_id"].as_str().unwrap().to_string();
    let task_id = propose["result"]["task"]["taskId"].as_str().unwrap().to_string();
    assert_eq!(propose["result"]["task"]["status"], "input_required");

    // 3. Before concurrent edit, /diff reports is_stale = false
    let diff_fresh: Value = owner
        .get(srv.url(&format!("/api/projects/{}/proposals/{}/diff", project_id, prop_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(diff_fresh["is_stale"], false);
    assert_eq!(
        diff_fresh["current_revision"].as_i64(),
        diff_fresh["proposal"]["base_revision"].as_i64()
    );

    let initial_snaps: Value = owner
        .get(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let initial_snap_count = initial_snaps["snapshots"].as_array().unwrap().len();

    // 4. Concurrent edit advances project revision
    let put_peer = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": peer_edit }))
        .send()
        .await
        .unwrap();
    assert_eq!(put_peer.status(), StatusCode::CREATED);

    // 5. /diff now flags is_stale = true with updated current_revision
    let diff_stale: Value = owner
        .get(srv.url(&format!("/api/projects/{}/proposals/{}/diff", project_id, prop_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(diff_stale["is_stale"], true);
    assert!(
        diff_stale["current_revision"].as_i64().unwrap()
            > diff_stale["proposal"]["base_revision"].as_i64().unwrap()
    );

    // 6. Browser REST accept must fail with 409 Conflict and leave doc, snapshots, proposal, task untouched
    let rest_accept = owner
        .post(srv.url(&format!(
            "/api/projects/{}/proposals/{}/accept",
            project_id, prop_id
        )))
        .send()
        .await
        .unwrap();
    assert_eq!(rest_accept.status(), StatusCode::CONFLICT);
    let rest_body: Value = rest_accept.json().await.unwrap();
    assert_eq!(rest_body["error"], "conflict");
    assert!(
        rest_body["message"]
            .as_str()
            .unwrap_or("")
            .contains("Workspace changed")
    );

    // 7. MCP tasks/update accept must also fail with -32009 and preserve all state
    let mcp_accept: Value = mcp_http
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "upd-stale",
            "method": "tasks/update",
            "params": {
                "taskId": task_id,
                "inputResponses": {
                    format!("approve_{}", prop_id): {
                        "action": "accept",
                        "content": { "decision": "accept" }
                    }
                }
            }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(mcp_accept["error"]["code"], -32009);
    assert!(
        mcp_accept["error"]["message"]
            .as_str()
            .unwrap_or("")
            .contains("Workspace changed")
    );

    // Verify file content, snapshot count, and MRTR task state remain intact
    let proj_state: Value = owner
        .get(srv.url(&format!("/api/projects/{}", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let main_id = proj_state["files"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["path"] == "main.tex")
        .unwrap()["id"]
        .as_str()
        .unwrap()
        .to_string();
    let file_now: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files/{}", project_id, main_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(file_now["content"].as_str().unwrap(), peer_edit);

    let snaps_after_conflict: Value = owner
        .get(srv.url(&format!("/api/projects/{}/snapshots", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(
        snaps_after_conflict["snapshots"].as_array().unwrap().len(),
        initial_snap_count
    );

    let task_still_waiting: Value = mcp_http
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "get-stale",
            "method": "tasks/get",
            "params": { "taskId": task_id }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(task_still_waiting["result"]["status"], "input_required");

    // 8. Rejecting the stale proposal still succeeds cleanly and resolves the MRTR task
    let reject_res = owner
        .post(srv.url(&format!(
            "/api/projects/{}/proposals/{}/reject",
            project_id, prop_id
        )))
        .send()
        .await
        .unwrap();
    assert_eq!(reject_res.status(), StatusCode::OK);
    let reject_body: Value = reject_res.json().await.unwrap();
    assert_eq!(reject_body["proposal"]["status"], "rejected");

    let task_after_reject: Value = mcp_http
        .post(srv.url(&format!("/api/projects/{}/mcp", project_id)))
        .bearer_auth(&secret)
        .json(&json!({
            "jsonrpc": "2.0",
            "id": "get-rejected",
            "method": "tasks/get",
            "params": { "taskId": task_id }
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(task_after_reject["result"]["status"], "completed");
    assert_eq!(
        task_after_reject["result"]["result"]["structuredContent"]["status"],
        "rejected"
    );
}

#[tokio::test]
async fn test_ws_stale_epoch_subscribe_and_update_rejected_without_corrupting_sqlite() {
    let db = Database::open_in_memory().unwrap();
    let srv = TestServer::start_with_db(db).await;
    let owner = client_with_cookies();
    let peer = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({ "title": "Epoch Protocol Guard", "owner_name": "Owner", "template": "blank" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    let inv: Value = owner
        .post(srv.url(&format!("/api/projects/{}/invites", project_id)))
        .json(&json!({ "label": "Peer", "role": "editor", "expires_in_seconds": 3600 }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let joined: Value = peer
        .post(srv.url(&format!("/api/invites/{}/redeem", inv["token"].as_str().unwrap())))
        .json(&json!({ "display_name": "Peer" }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let peer_token = joined["member_token"].as_str().unwrap().to_string();

    let files_resp: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let file_id = files_resp["files"][0]["id"].as_str().unwrap().to_string();
    assert_eq!(files_resp["files"][0]["doc_epoch"].as_i64().unwrap(), 1);

    // Peer syncs on epoch 1 and creates a local delta against epoch 1
    let (mut ws_peer, _) = connect_async(srv.ws_url(&format!(
        "/ws/projects/{}?token={}",
        project_id, peer_token
    )))
    .await
    .unwrap();

    let peer_doc = Doc::with_client_id(9101);
    let peer_text = peer_doc.get_or_insert_text("content");
    let sv1 = peer_doc.transact().state_vector().encode_v1();
    ws_peer
        .send(WsMsg::Text(
            json!({
                "type": "subscribe_file",
                "file_id": file_id,
                "doc_epoch": 1,
                "state_vector_b64": B64.encode(&sv1),
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

    loop {
        let frame = tokio::time::timeout(Duration::from_secs(5), ws_peer.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = frame {
            let v: Value = serde_json::from_str(&txt).unwrap();
            if v["type"] == "sync_state" {
                assert_eq!(v["doc_epoch"].as_i64(), Some(1));
                let diff = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                let mut txn = peer_doc.transact_mut();
                let _ = txn.apply_update(Update::decode_v1(&diff).unwrap());
                break;
            }
        }
    }

    // Generate a stale epoch-1 update before server replaces the file
    let stale_update_bytes = {
        let mut txn = peer_doc.transact_mut();
        peer_text.insert(&mut txn, 0, "% STALE EPOCH 1 EDIT\n");
        txn.encode_update_v1()
    };

    // Owner replaces main.tex via API -> advances doc_epoch to 2
    let replacement = "\\documentclass{article}\n\\begin{document}\nEpoch 2 authoritative only.\n\\end{document}\n";
    let upsert_resp = owner
        .post(srv.url(&format!("/api/projects/{}/files", project_id)))
        .json(&json!({ "path": "main.tex", "content": replacement }))
        .send()
        .await
        .unwrap();
    assert_eq!(upsert_resp.status(), StatusCode::CREATED);
    let upsert_json: Value = upsert_resp.json().await.unwrap();
    assert_eq!(upsert_json["file"]["doc_epoch"].as_i64(), Some(2));

    // 1. Stale epoch-1 subscribe_file must return epoch_mismatch (never sync_state)
    let stale_sv = peer_doc.transact().state_vector().encode_v1();
    ws_peer
        .send(WsMsg::Text(
            json!({
                "type": "subscribe_file",
                "file_id": file_id,
                "doc_epoch": 1,
                "state_vector_b64": B64.encode(&stale_sv),
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

    loop {
        let frame = tokio::time::timeout(Duration::from_secs(5), ws_peer.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = frame {
            let v: Value = serde_json::from_str(&txt).unwrap();
            assert_ne!(v["type"], "sync_state", "stale subscribe must not receive sync_state");
            if v["type"] == "epoch_mismatch" {
                assert_eq!(v["client_epoch"].as_i64(), Some(1));
                assert_eq!(v["server_epoch"].as_i64(), Some(2));
                break;
            }
        }
    }

    // 2. Stale epoch-1 doc_update must return epoch_mismatch without mutating SQLite
    ws_peer
        .send(WsMsg::Text(
            json!({
                "type": "doc_update",
                "file_id": file_id,
                "doc_epoch": 1,
                "update_b64": B64.encode(&stale_update_bytes),
                "client_msg_id": "stale-msg-1",
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

    loop {
        let frame = tokio::time::timeout(Duration::from_secs(5), ws_peer.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = frame {
            let v: Value = serde_json::from_str(&txt).unwrap();
            assert_ne!(v["type"], "ack", "stale doc_update must never be acked");
            if v["type"] == "epoch_mismatch" {
                assert_eq!(v["client_msg_id"].as_str(), Some("stale-msg-1"));
                assert_eq!(v["server_epoch"].as_i64(), Some(2));
                break;
            }
        }
    }

    // SQLite content must remain byte-for-byte equal to the epoch-2 replacement
    let stored: Value = owner
        .get(srv.url(&format!("/api/projects/{}/files/{}", project_id, file_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(stored["content"].as_str().unwrap(), replacement);

    // 3. Fresh epoch-2 subscribe_file converges cleanly to replacement
    let fresh_doc = Doc::with_client_id(9102);
    let fresh_text = fresh_doc.get_or_insert_text("content");
    let sv2 = fresh_doc.transact().state_vector().encode_v1();
    ws_peer
        .send(WsMsg::Text(
            json!({
                "type": "subscribe_file",
                "file_id": file_id,
                "doc_epoch": 2,
                "state_vector_b64": B64.encode(&sv2),
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

    loop {
        let frame = tokio::time::timeout(Duration::from_secs(5), ws_peer.next())
            .await
            .unwrap()
            .unwrap()
            .unwrap();
        if let WsMsg::Text(txt) = frame {
            let v: Value = serde_json::from_str(&txt).unwrap();
            if v["type"] == "sync_state" {
                assert_eq!(v["doc_epoch"].as_i64(), Some(2));
                let diff = B64.decode(v["update_b64"].as_str().unwrap()).unwrap();
                let mut txn = fresh_doc.transact_mut();
                let _ = txn.apply_update(Update::decode_v1(&diff).unwrap());
                break;
            }
        }
    }

    assert_eq!(fresh_text.get_string(&fresh_doc.transact()), replacement);
}

#[tokio::test]
async fn test_arxiv_packager_graphicspath_todo_precision_commented_verbatim_and_html_embedded_figures()
{
    use flate2::read::GzDecoder;
    use std::io::{Cursor, Read};
    use zip::ZipArchive;

    let srv = TestServer::start_in_memory().await;
    let owner = client_with_cookies();

    let created: Value = owner
        .post(srv.url("/api/projects"))
        .json(&json!({
            "title": "ArXiv Regression Paper",
            "owner_name": "Alice",
            "template": "blank"
        }))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    let project_id = created["project"]["id"].as_str().unwrap().to_string();

    let upsert = |path: &'static str, content: &'static str| {
        let owner = owner.clone();
        let url = srv.url(&format!("/api/projects/{}/files", project_id));
        async move {
            let r = owner
                .post(&url)
                .json(&json!({ "path": path, "content": content }))
                .send()
                .await
                .unwrap();
            assert!(r.status().is_success(), "upsert {path} failed");
        }
    };

    upsert(
        "main.tex",
        "%!TEX program = xelatex\n\\documentclass{article}\n\\usepackage{amsmath,booktabs,graphicx}\n\\graphicspath{{figures/}}\n\\title{ArXiv Regression}\n\\begin{document}\n\\maketitle\n\\begin{abstract}Short test abstract for venue budget validation.\\end{abstract}\n\\input{sections/intro}\n\\include{sections/method}\n\\bibliography{references}\n\\end{document}\n",
    )
    .await;
    upsert(
        "sections/intro.tex",
        "\\section{Intro}\\label{sec:intro}\n% TODO: real comment leak\nUnlike an ad-hoc hack or Hack's law, we cite \\cite{vaswani2017attention} with $98.5\\%$ and $\\text{my\\_var}$.\n",
    )
    .await;
    upsert(
        "sections/method.tex",
        "\\section{Method \\& Results}\n\\begin{equation}\na = b + c \\label{eq:abc}\n\\end{equation}\n\\begin{figure}[h]\n\\includegraphics{curve}\n\\caption{Curve caption.}\\label{fig:curve}\n\\end{figure}\n% \\begin{verbatim}\n% TODO: secret commented verbatim critique\n% \\end{verbatim}\n\\begin{verbatim}\nprintf(\"100% verbatim % ok\");\n\\end{verbatim}\n\\begin{tabular}{lcc}\n\\toprule\nModel & Acc (\\%) & Params \\\\\n\\midrule\nBaseline & 84.2\\% & 12M \\\\ \\hline\nMethod \\& Theory & 91.7\\% & 8M \\\\\nOurs & \\textbf{96.4\\%} & \\textbf{6M}\n\\end{tabular}\n",
    )
    .await;
    upsert(
        "references.bib",
        "@inproceedings{vaswani2017attention,\n  author = {Ashish Vaswani},\n  title = {{Attention Is All You Need}},\n  booktitle = {NeurIPS},\n  year = {2017}\n}\n@book{knuth1984tex,\n  author = {Donald Knuth},\n  title = {The TeXbook},\n  year = {1984}\n}\n",
    )
    .await;
    upsert("main.aux", "\\relax\n").await;

    // Upload real PNG figure into figures/curve.png
    let png_bytes = base64::engine::general_purpose::STANDARD
        .decode("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAADklEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==")
        .unwrap();
    let form = reqwest::multipart::Form::new()
        .text("folder", "figures")
        .part(
            "file",
            reqwest::multipart::Part::bytes(png_bytes.clone())
                .file_name("curve.png")
                .mime_str("image/png")
                .unwrap(),
        );
    let up = owner
        .post(srv.url(&format!("/api/projects/{}/files/upload", project_id)))
        .multipart(form)
        .send()
        .await
        .unwrap();
    assert!(up.status().is_success());

    // 1. Readiness audit: graphicspath resolved, prose "hack" NOT flagged, 2 real TODO comments flagged, manifest preview populated
    let rep: Value = owner
        .get(srv.url(&format!("/api/projects/{}/readiness?venue=neurips", project_id)))
        .send()
        .await
        .unwrap()
        .json()
        .await
        .unwrap();
    assert_eq!(rep["missing_figures"], json!([]));
    assert_eq!(rep["broken_refs"], json!([]));
    assert_eq!(rep["undefined_citations"], json!([]));
    assert_eq!(rep["score"], 89); // 100 - 3 (unused bib) - 8 (TODOs)
    assert_eq!(rep["ready_for_submission"], true);
    let todos = rep["todo_leaks"].as_array().unwrap();
    assert_eq!(todos.len(), 2);
    assert!(todos.iter().all(|t| !t["snippet"].as_str().unwrap().contains("ad-hoc hack")));
    assert_eq!(
        rep["package_preview"]["packaged_files"],
        json!(["figures/curve.png", "main.tex", "references.bib"])
    );
    assert_eq!(
        rep["package_preview"]["inlined_inputs"],
        json!(["sections/intro.tex", "sections/method.tex"])
    );
    assert_eq!(rep["package_preview"]["excluded_junk"], json!(["main.aux"]));
    assert_eq!(rep["package_preview"]["stripped_comment_lines"], 4);

    // 2. arXiv .tar.gz and .zip: commented-out verbatim block stripped cleanly, binary PNG intact
    let tgz_bytes = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=tar.gz&flatten=true&strip_comments=true",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    let mut gz = GzDecoder::new(&tgz_bytes[..]);
    let mut tar_bytes = Vec::new();
    gz.read_to_end(&mut tar_bytes).unwrap();
    let tar_str = String::from_utf8_lossy(&tar_bytes);
    assert!(!tar_str.contains("secret commented verbatim critique"));
    assert!(!tar_str.contains("real comment leak"));
    assert!(tar_str.contains("printf(\"100% verbatim % ok\");"));
    assert!(tar_str.contains("figures/curve.png"));

    let zip_bytes = owner
        .get(srv.url(&format!(
            "/api/projects/{}/export/arxiv?format=zip&flatten=true&strip_comments=true",
            project_id
        )))
        .send()
        .await
        .unwrap()
        .bytes()
        .await
        .unwrap();
    let mut za = ZipArchive::new(Cursor::new(zip_bytes.to_vec())).unwrap();
    let mut fig_buf = Vec::new();
    za.by_name("figures/curve.png")
        .unwrap()
        .read_to_end(&mut fig_buf)
        .unwrap();
    assert_eq!(fig_buf, png_bytes);

    // 3. Markdown & Standalone HTML: math, tables, embedded data-URI figure, references
    let md = owner
        .get(srv.url(&format!("/api/projects/{}/export/markdown", project_id)))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(md.contains("$98.5\\%$"));
    assert!(md.contains("$\\text{my\\_var}$"));
    assert!(!md.contains("\\label{eq:abc}"));
    assert!(md.contains("![Figure](figures/curve.png)"));
    assert!(md.contains("| Method & Theory | 91.7% | 8M |"));
    assert!(md.contains("| Ours | **96.4%** | **6M** |"));
    assert!(md.contains("## References"));
    assert!(md.contains("Attention Is All You Need"));
    assert!(!md.contains("knuth1984tex"));

    let html = owner
        .get(srv.url(&format!("/api/projects/{}/export/html", project_id)))
        .send()
        .await
        .unwrap()
        .text()
        .await
        .unwrap();
    assert!(html.contains("<figure>\n  <img src=\"data:image/png;base64,"));
    assert!(html.contains("<figcaption>Curve caption.</figcaption>"));
    assert!(!html.contains("![Figure]("));
    assert!(!html.contains("\\label{eq:abc}"));
    assert!(html.contains("<td>Method &amp; Theory</td>"));
    assert!(html.contains("<h2>References</h2>"));
}
