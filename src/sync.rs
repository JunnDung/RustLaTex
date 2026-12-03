use axum::{
    extract::{
        Path, Query, State,
        ws::{CloseFrame, Message, WebSocket, WebSocketUpgrade},
    },
    http::HeaderMap,
    response::Response,
};
use base64::{Engine as _, engine::general_purpose::STANDARD as B64};
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    collections::{HashMap, HashSet},
    sync::Arc,
    time::Duration,
};
use tokio::sync::{Mutex, RwLock, broadcast, mpsc};
use uuid::Uuid;
use yrs::{
    Doc, GetString, ReadTxn, StateVector, Text, Transact, Update,
    updates::{decoder::Decode, encoder::Encode},
};

use crate::{
    AppState,
    auth::{ApiError, require_project_member},
    db::{Database, Member},
    files::MAX_SINGLE_FILE_BYTES,
};

#[derive(Deserialize)]
pub struct WsQuery {
    pub token: Option<String>,
}

#[derive(Debug, Clone)]
enum WsOutbound {
    Text(String),
    Revoked(String),
    Shutdown,
}

#[derive(Debug, Clone, Serialize)]
pub struct OnlinePeer {
    pub conn_id: String,
    pub member_id: String,
    pub display_name: String,
    pub role: String,
    pub color: String,
    pub active_file_id: Option<String>,
}

#[derive(Clone)]
struct CachedDoc {
    doc_epoch: i64,
    doc: Arc<Mutex<Doc>>,
}

struct PeerEntry {
    info: OnlinePeer,
    tx: mpsc::UnboundedSender<WsOutbound>,
    awareness_clients: HashMap<String, HashSet<u32>>, // file_id -> set of Yjs clientIDs
    awareness_states: HashMap<String, HashMap<u32, (i64, String)>>, // file_id -> client_id -> (doc_epoch, update_b64)
}

struct ProjectRoom {
    docs: RwLock<HashMap<String, CachedDoc>>,
    peers: RwLock<HashMap<String, PeerEntry>>,
    events_tx: broadcast::Sender<Value>,
}

impl ProjectRoom {
    fn new() -> Self {
        let (events_tx, _) = broadcast::channel(128);
        Self {
            docs: RwLock::new(HashMap::new()),
            peers: RwLock::new(HashMap::new()),
            events_tx,
        }
    }
}

#[derive(Clone)]
pub struct SyncHub {
    rooms: Arc<RwLock<HashMap<String, Arc<ProjectRoom>>>>,
}

impl Default for SyncHub {
    fn default() -> Self {
        Self::new()
    }
}

impl SyncHub {
    pub fn new() -> Self {
        Self {
            rooms: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    async fn get_or_create_room(&self, project_id: &str) -> Arc<ProjectRoom> {
        {
            let rooms = self.rooms.read().await;
            if let Some(r) = rooms.get(project_id) {
                return Arc::clone(r);
            }
        }
        let mut rooms = self.rooms.write().await;
        Arc::clone(
            rooms
                .entry(project_id.to_string())
                .or_insert_with(|| Arc::new(ProjectRoom::new())),
        )
    }

    async fn get_or_load_doc(
        &self,
        db: &Database,
        room: &ProjectRoom,
        project_id: &str,
        file_id: &str,
    ) -> Result<Option<CachedDoc>, ApiError> {
        let Some(db_epoch) = db.get_file_epoch(project_id, file_id)? else {
            return Ok(None);
        };
        {
            let docs = room.docs.read().await;
            if let Some(cached) = docs.get(file_id)
                && cached.doc_epoch == db_epoch
            {
                return Ok(Some(cached.clone()));
            }
        }

        let Some(file) = db.get_file_by_id(project_id, file_id)? else {
            return Ok(None);
        };
        if file.meta.is_binary {
            return Ok(None);
        }

        let updates = db.load_yrs_updates(file_id)?;
        let doc = Doc::new();
        let ytext = doc.get_or_insert_text("content");
        if updates.is_empty() {
            let text = String::from_utf8_lossy(&file.content);
            let mut txn = doc.transact_mut();
            if !text.is_empty() {
                ytext.insert(&mut txn, 0, &text);
            }
        } else {
            let mut txn = doc.transact_mut();
            for blob in updates {
                if let Ok(update) = Update::decode_v1(&blob) {
                    let _ = txn.apply_update(update);
                }
            }
        }

        let fresh = CachedDoc {
            doc_epoch: file.meta.doc_epoch,
            doc: Arc::new(Mutex::new(doc)),
        };
        let mut docs = room.docs.write().await;
        match docs.get(file_id) {
            Some(existing) if existing.doc_epoch >= fresh.doc_epoch => Ok(Some(existing.clone())),
            _ => {
                docs.insert(file_id.to_string(), fresh.clone());
                Ok(Some(fresh))
            }
        }
    }

    pub async fn invalidate_file(&self, project_id: &str, file_id: &str) {
        let room = {
            let rooms = self.rooms.read().await;
            rooms.get(project_id).cloned()
        };
        if let Some(room) = room {
            {
                let mut docs = room.docs.write().await;
                docs.remove(file_id);
            }
            let mut peers = room.peers.write().await;
            for peer in peers.values_mut() {
                peer.awareness_states.remove(file_id);
            }
        }
    }

    pub async fn invalidate_project_docs(&self, project_id: &str) {
        let room = {
            let rooms = self.rooms.read().await;
            rooms.get(project_id).cloned()
        };
        if let Some(room) = room {
            {
                let mut docs = room.docs.write().await;
                docs.clear();
            }
            let mut peers = room.peers.write().await;
            for peer in peers.values_mut() {
                peer.awareness_states.clear();
            }
        }
    }

    pub async fn subscribe_project_events(&self, project_id: &str) -> broadcast::Receiver<Value> {
        let room = self.get_or_create_room(project_id).await;
        room.events_tx.subscribe()
    }

    pub async fn broadcast_project_event(&self, project_id: &str, payload: Value) {
        let rooms = self.rooms.read().await;
        let Some(room) = rooms.get(project_id) else {
            return;
        };
        let _ = room.events_tx.send(payload.clone());
        let msg = payload.to_string();
        let peers = room.peers.read().await;
        for peer in peers.values() {
            let _ = peer.tx.send(WsOutbound::Text(msg.clone()));
        }
    }

    async fn broadcast_except(&self, room: &ProjectRoom, skip_conn_id: &str, payload: Value) {
        let msg = payload.to_string();
        let peers = room.peers.read().await;
        for (cid, peer) in peers.iter() {
            if cid != skip_conn_id {
                let _ = peer.tx.send(WsOutbound::Text(msg.clone()));
            }
        }
    }

    async fn broadcast_presence(&self, room: &ProjectRoom) {
        let peers = room.peers.read().await;
        let online: Vec<OnlinePeer> = peers.values().map(|p| p.info.clone()).collect();
        let msg = json!({
            "type": "presence",
            "peers": online,
        })
        .to_string();
        for peer in peers.values() {
            let _ = peer.tx.send(WsOutbound::Text(msg.clone()));
        }
    }

    /// Forcefully close all live WebSocket connections belonging to a revoked member on a project.
    pub async fn kick_member(&self, project_id: &str, member_id: &str) {
        let room = {
            let rooms = self.rooms.read().await;
            rooms.get(project_id).cloned()
        };
        let Some(room) = room else {
            return;
        };

        let mut removed_awareness: Vec<(String, Vec<u32>)> = Vec::new();
        {
            let mut peers = room.peers.write().await;
            let to_remove: Vec<String> = peers
                .iter()
                .filter(|(_, p)| p.info.member_id == member_id)
                .map(|(cid, _)| cid.clone())
                .collect();
            for cid in to_remove {
                if let Some(peer) = peers.remove(&cid) {
                    for (fid, cids) in peer.awareness_clients {
                        if !cids.is_empty() {
                            removed_awareness.push((fid, cids.into_iter().collect()));
                        }
                    }
                    let _ = peer.tx.send(WsOutbound::Revoked(
                        "Your access to this project has been revoked by the owner.".to_string(),
                    ));
                }
            }
        }

        for (file_id, client_ids) in removed_awareness {
            self.broadcast_except(
                &room,
                "",
                json!({
                    "type": "awareness_remove",
                    "file_id": file_id,
                    "client_ids": client_ids,
                }),
            )
            .await;
        }
        self.broadcast_presence(&room).await;
    }

    pub async fn disconnect_project(&self, project_id: &str) {
        let room = {
            let mut rooms = self.rooms.write().await;
            rooms.remove(project_id)
        };
        if let Some(room) = room {
            let mut peers = room.peers.write().await;
            for (_, peer) in peers.drain() {
                let _ = peer.tx.send(WsOutbound::Shutdown);
            }
        }
    }
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum ClientWsMsg {
    SubscribeFile {
        file_id: String,
        #[serde(default)]
        state_vector_b64: Option<String>,
        #[serde(default)]
        doc_epoch: Option<i64>,
    },
    DocUpdate {
        file_id: String,
        update_b64: String,
        #[serde(default)]
        client_msg_id: Option<String>,
        #[serde(default)]
        doc_epoch: Option<i64>,
    },
    AwarenessUpdate {
        file_id: String,
        update_b64: String,
        #[serde(default)]
        client_id: Option<u32>,
        #[serde(default)]
        doc_epoch: Option<i64>,
    },
    Ping,
}

pub async fn ws_project_handler(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<WsQuery>,
    Path(project_id): Path<String>,
) -> Result<Response, ApiError> {
    let member = require_project_member(&state.db, &headers, q.token.as_deref(), &project_id)?;
    let _project = state
        .db
        .get_project(&project_id)?
        .ok_or_else(|| ApiError::not_found("Project not found"))?;

    Ok(ws.on_upgrade(move |socket| handle_socket(socket, state, project_id, member)))
}

async fn handle_socket(socket: WebSocket, state: AppState, project_id: String, member: Member) {
    let conn_id = Uuid::new_v4().to_string();
    let room = state.sync.get_or_create_room(&project_id).await;
    let (tx, mut rx) = mpsc::unbounded_channel::<WsOutbound>();

    {
        let mut peers = room.peers.write().await;
        peers.insert(
            conn_id.clone(),
            PeerEntry {
                info: OnlinePeer {
                    conn_id: conn_id.clone(),
                    member_id: member.id.clone(),
                    display_name: member.display_name.clone(),
                    role: member.role.clone(),
                    color: member.color.clone(),
                    active_file_id: None,
                },
                tx: tx.clone(),
                awareness_clients: HashMap::new(),
                awareness_states: HashMap::new(),
            },
        );
    }

    // Send welcome message with current revision
    if let Ok(Some(proj)) = state.db.get_project(&project_id) {
        let _ = tx.send(WsOutbound::Text(
            json!({
                "type": "welcome",
                "conn_id": conn_id,
                "member": member,
                "revision": proj.revision,
                "last_good_revision": proj.last_good_revision,
            })
            .to_string(),
        ));
    }
    state.sync.broadcast_presence(&room).await;

    let (mut ws_sink, mut ws_stream) = socket.split();

    let writer = tokio::spawn(async move {
        while let Some(out) = rx.recv().await {
            match out {
                WsOutbound::Text(txt) => {
                    if ws_sink.send(Message::Text(txt.into())).await.is_err() {
                        break;
                    }
                }
                WsOutbound::Revoked(reason) => {
                    let _ = ws_sink
                        .send(Message::Text(
                            json!({
                                "type": "revoked",
                                "message": reason,
                            })
                            .to_string()
                            .into(),
                        ))
                        .await;
                    let _ = ws_sink
                        .send(Message::Close(Some(CloseFrame {
                            code: 4003,
                            reason: "Access revoked".into(),
                        })))
                        .await;
                    break;
                }
                WsOutbound::Shutdown => {
                    let _ = ws_sink.send(Message::Close(None)).await;
                    break;
                }
            }
        }
    });

    while let Some(Ok(msg)) = ws_stream.next().await {
        match msg {
            Message::Text(raw) => {
                let Ok(parsed) = serde_json::from_str::<ClientWsMsg>(&raw) else {
                    continue;
                };
                match parsed {
                    ClientWsMsg::Ping => {
                        let _ = tx.send(WsOutbound::Text(json!({ "type": "pong" }).to_string()));
                    }
                    ClientWsMsg::SubscribeFile {
                        file_id,
                        state_vector_b64,
                        doc_epoch,
                    } => {
                        // Verify membership is still active
                        if !state
                            .db
                            .is_member_active(&project_id, &member.id)
                            .unwrap_or(false)
                        {
                            let _ = tx.send(WsOutbound::Revoked(
                                "Your access to this project has been revoked.".to_string(),
                            ));
                            break;
                        }

                        {
                            let mut peers = room.peers.write().await;
                            if let Some(p) = peers.get_mut(&conn_id) {
                                p.info.active_file_id = Some(file_id.clone());
                            }
                        }
                        state.sync.broadcast_presence(&room).await;

                        let Ok(Some(cached)) = state
                            .sync
                            .get_or_load_doc(&state.db, &room, &project_id, &file_id)
                            .await
                        else {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "error",
                                    "message": "Text file not found",
                                    "file_id": file_id,
                                })
                                .to_string(),
                            ));
                            continue;
                        };

                        let rev = state
                            .db
                            .get_project(&project_id)
                            .ok()
                            .flatten()
                            .map(|p| p.revision)
                            .unwrap_or(1);

                        if let Some(client_epoch) = doc_epoch
                            && client_epoch != cached.doc_epoch
                        {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "epoch_mismatch",
                                    "file_id": file_id,
                                    "client_epoch": client_epoch,
                                    "server_epoch": cached.doc_epoch,
                                    "revision": rev,
                                })
                                .to_string(),
                            ));
                            continue;
                        }

                        let client_sv = state_vector_b64
                            .as_deref()
                            .and_then(|s| B64.decode(s).ok())
                            .and_then(|b| StateVector::decode_v1(&b).ok())
                            .unwrap_or_default();

                        let (diff, server_sv) = {
                            let doc = cached.doc.lock().await;
                            let txn = doc.transact();
                            let diff = txn.encode_state_as_update_v1(&client_sv);
                            let server_sv = txn.state_vector().encode_v1();
                            (diff, server_sv)
                        };

                        let _ = tx.send(WsOutbound::Text(
                            json!({
                                "type": "sync_state",
                                "file_id": file_id,
                                "doc_epoch": cached.doc_epoch,
                                "update_b64": B64.encode(diff),
                                "server_sv_b64": B64.encode(server_sv),
                                "revision": rev,
                            })
                            .to_string(),
                        ));

                        // Replay active peers' same-epoch awareness so live cursors appear right after reconnect.
                        let replay: Vec<(String, String)> = {
                            let peers = room.peers.read().await;
                            let mut list = Vec::new();
                            for (cid, peer) in peers.iter() {
                                if cid == &conn_id {
                                    continue;
                                }
                                if let Some(by_client) = peer.awareness_states.get(&file_id) {
                                    for (epoch, update_b64) in by_client.values() {
                                        if *epoch == cached.doc_epoch {
                                            list.push((peer.info.member_id.clone(), update_b64.clone()));
                                        }
                                    }
                                }
                            }
                            list
                        };
                        for (peer_member_id, update_b64) in replay {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "awareness_update",
                                    "file_id": file_id,
                                    "doc_epoch": cached.doc_epoch,
                                    "update_b64": update_b64,
                                    "member_id": peer_member_id,
                                })
                                .to_string(),
                            ));
                        }
                    }
                    ClientWsMsg::DocUpdate {
                        file_id,
                        update_b64,
                        client_msg_id,
                        doc_epoch,
                    } => {
                        if member.role == "viewer" {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "error",
                                    "message": "Read-only viewers cannot edit documents",
                                    "client_msg_id": client_msg_id,
                                })
                                .to_string(),
                            ));
                            continue;
                        }
                        // Enforce active membership on EVERY write before persisting!
                        if !state
                            .db
                            .is_member_active(&project_id, &member.id)
                            .unwrap_or(false)
                        {
                            let _ = tx.send(WsOutbound::Revoked(
                                "Your access to this project has been revoked.".to_string(),
                            ));
                            break;
                        }

                        let Ok(raw_bytes) = B64.decode(&update_b64) else {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "error",
                                    "message": "Invalid base64 CRDT update payload",
                                    "client_msg_id": client_msg_id,
                                })
                                .to_string(),
                            ));
                            continue;
                        };
                        if raw_bytes.len() > MAX_SINGLE_FILE_BYTES {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "error",
                                    "message": "CRDT update exceeds 10 MiB limit",
                                    "client_msg_id": client_msg_id,
                                })
                                .to_string(),
                            ));
                            continue;
                        }
                        let Ok(update) = Update::decode_v1(&raw_bytes) else {
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "error",
                                    "message": "Invalid CRDT update payload",
                                    "client_msg_id": client_msg_id,
                                })
                                .to_string(),
                            ));
                            continue;
                        };

                        let Ok(Some(cached)) = state
                            .sync
                            .get_or_load_doc(&state.db, &room, &project_id, &file_id)
                            .await
                        else {
                            continue;
                        };

                        if let Some(client_epoch) = doc_epoch
                            && client_epoch != cached.doc_epoch
                        {
                            let rev = state
                                .db
                                .get_project(&project_id)
                                .ok()
                                .flatten()
                                .map(|p| p.revision)
                                .unwrap_or(1);
                            let _ = tx.send(WsOutbound::Text(
                                json!({
                                    "type": "epoch_mismatch",
                                    "file_id": file_id,
                                    "client_epoch": client_epoch,
                                    "server_epoch": cached.doc_epoch,
                                    "client_msg_id": client_msg_id,
                                    "revision": rev,
                                })
                                .to_string(),
                            ));
                            continue;
                        }

                        // CRITICAL INVARIANT: Keep the per-file Yrs Doc lock across apply + SQLite persist
                        // so concurrent peers can NEVER overwrite materialized content out-of-order,
                        // and ALWAYS persist to SQLite with atomic doc_epoch verification BEFORE
                        // acknowledging or broadcasting!
                        let persist_result = {
                            let doc = cached.doc.lock().await;
                            let live_epoch = state
                                .db
                                .get_file_epoch(&project_id, &file_id)
                                .ok()
                                .flatten();
                            if live_epoch != Some(cached.doc_epoch) {
                                Ok(Err(live_epoch.unwrap_or(0)))
                            } else {
                                let ytext = doc.get_or_insert_text("content");
                                let apply_ok = {
                                    let mut txn = doc.transact_mut();
                                    txn.apply_update(update).is_ok()
                                };
                                if !apply_ok {
                                    continue;
                                }
                                let materialized = {
                                    let txn = doc.transact();
                                    ytext.get_string(&txn)
                                };
                                if materialized.len() > MAX_SINGLE_FILE_BYTES {
                                    let _ = tx.send(WsOutbound::Text(
                                        json!({
                                            "type": "error",
                                            "message": "Document exceeds 10 MiB maximum size",
                                            "client_msg_id": client_msg_id,
                                        })
                                        .to_string(),
                                    ));
                                    continue;
                                }
                                state.db.persist_yrs_update(
                                    &project_id,
                                    &file_id,
                                    Some(cached.doc_epoch),
                                    &raw_bytes,
                                    &materialized,
                                    &member.id,
                                )
                            }
                        };

                        match persist_result {
                            Ok(Ok(new_revision)) => {
                                // 1. Acknowledge sender that update is durably stored
                                let _ = tx.send(WsOutbound::Text(
                                    json!({
                                        "type": "ack",
                                        "file_id": file_id,
                                        "doc_epoch": cached.doc_epoch,
                                        "client_msg_id": client_msg_id,
                                        "revision": new_revision,
                                    })
                                    .to_string(),
                                ));
                                // 2. Broadcast CRDT delta to all other connected peers
                                state
                                    .sync
                                    .broadcast_except(
                                        &room,
                                        &conn_id,
                                        json!({
                                            "type": "doc_update",
                                            "file_id": file_id,
                                            "doc_epoch": cached.doc_epoch,
                                            "update_b64": update_b64,
                                            "revision": new_revision,
                                            "sender_member_id": member.id,
                                        }),
                                    )
                                    .await;
                            }
                            Ok(Err(server_epoch)) => {
                                // File epoch advanced (or file deleted) concurrently; drop stale cached doc
                                // and tell the client to reload the authoritative epoch.
                                state.sync.invalidate_file(&project_id, &file_id).await;
                                let rev = state
                                    .db
                                    .get_project(&project_id)
                                    .ok()
                                    .flatten()
                                    .map(|p| p.revision)
                                    .unwrap_or(1);
                                let _ = tx.send(WsOutbound::Text(
                                    json!({
                                        "type": "epoch_mismatch",
                                        "file_id": file_id,
                                        "client_epoch": doc_epoch.unwrap_or(cached.doc_epoch),
                                        "server_epoch": server_epoch,
                                        "client_msg_id": client_msg_id,
                                        "revision": rev,
                                    })
                                    .to_string(),
                                ));
                            }
                            Err(err) => {
                                let _ = tx.send(WsOutbound::Text(
                                    json!({
                                        "type": "error",
                                        "message": format!("Failed to persist update: {err}"),
                                        "client_msg_id": client_msg_id,
                                    })
                                    .to_string(),
                                ));
                            }
                        }
                    }
                    ClientWsMsg::AwarenessUpdate {
                        file_id,
                        update_b64,
                        client_id,
                        doc_epoch,
                    } => {
                        let current_epoch = state
                            .db
                            .get_file_epoch(&project_id, &file_id)
                            .ok()
                            .flatten();
                        let Some(server_epoch) = current_epoch else {
                            continue;
                        };
                        if let Some(client_epoch) = doc_epoch
                            && client_epoch != server_epoch
                        {
                            // Ignore stale-epoch relative cursor positions.
                            continue;
                        }
                        if let Some(cid) = client_id {
                            let mut peers = room.peers.write().await;
                            if let Some(p) = peers.get_mut(&conn_id) {
                                p.awareness_clients
                                    .entry(file_id.clone())
                                    .or_default()
                                    .insert(cid);
                                p.awareness_states
                                    .entry(file_id.clone())
                                    .or_default()
                                    .insert(cid, (server_epoch, update_b64.clone()));
                            }
                        }
                        // Ephemeral cursor/selection state: relay in memory only, never persisted.
                        state
                            .sync
                            .broadcast_except(
                                &room,
                                &conn_id,
                                json!({
                                    "type": "awareness_update",
                                    "file_id": file_id,
                                    "doc_epoch": server_epoch,
                                    "update_b64": update_b64,
                                    "member_id": member.id,
                                }),
                            )
                            .await;
                    }
                }
            }
            Message::Close(_) => break,
            _ => {}
        }
    }

    // Cleanup disconnected peer & remove their ephemeral cursors
    let removed_awareness = {
        let mut peers = room.peers.write().await;
        peers
            .remove(&conn_id)
            .map(|p| p.awareness_clients)
            .unwrap_or_default()
    };
    for (file_id, cids) in removed_awareness {
        if !cids.is_empty() {
            let list: Vec<u32> = cids.into_iter().collect();
            state
                .sync
                .broadcast_except(
                    &room,
                    &conn_id,
                    json!({
                        "type": "awareness_remove",
                        "file_id": file_id,
                        "client_ids": list,
                    }),
                )
                .await;
        }
    }
    state.sync.broadcast_presence(&room).await;
    // Drop sender so the writer task drains any final frames (such as Revoked + CloseFrame 4003)
    drop(tx);
    let mut writer = writer;
    if tokio::time::timeout(Duration::from_millis(250), &mut writer)
        .await
        .is_err()
    {
        writer.abort();
    }
}
