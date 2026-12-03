# Thiết kế web app LaTeX cho nhóm

## Mục tiêu

Một dự án mã nguồn mở cho nhóm nhỏ. Chủ dự án tự quản lý máy chủ. Thành viên mở link trên trình duyệt, cùng sửa một tài liệu LaTeX và xem chung kết quả biên dịch.

Hai hướng đã cân nhắc là web app tự host và app desktop đóng vai trò máy chủ cho các trình duyệt khác. Đã chốt web app tự host để các thành viên vào bằng link và có thể làm việc khi máy cá nhân của chủ dự án tắt. Giả định ban đầu là nhóm riêng tư, với mục tiêu hỗ trợ 5 người cùng chỉnh sửa một dự án. Mình chọn Docker làm môi trường chạy thử cục bộ đầu tiên. Bản cho nhóm truy cập qua Internet cần một máy chủ có HTTPS.

## Luồng sử dụng

1. Chủ dự án tạo dự án mẫu hoặc nhập ZIP LaTeX, chọn tệp chính, rồi tạo link mời có hạn dùng. Sau khi đổi link mời lấy phiên đăng nhập, thành viên vào được đúng dự án. Chủ dự án có thể vô hiệu hóa link và thu hồi quyền của từng thành viên đã vào.
2. Người dùng chọn tệp trong cây thư mục và chỉnh `.tex` hoặc `.bib`. Họ thấy người đang online và con trỏ của người cùng mở tệp. Trình duyệt giữ thay đổi cục bộ khi mất kết nối, rồi đồng bộ khi kết nối lại. Giao diện phân biệt thay đổi đang chờ với thay đổi đã được máy chủ lưu.
3. Nút Biên dịch đưa bản chụp nội dung đã được máy chủ lưu vào hàng đợi. Trình biên dịch nhận tệp chính và các tệp cần thiết từ cùng bản chụp. Mọi thành viên nhận cùng PDF và trạng thái. Nếu lần mới lỗi, giữ PDF thành công trước đó, hiển thị rõ lần build của PDF và cho bấm vào lỗi có vị trí để mở tệp.
4. Thành viên có quyền truy cập có thể tải PDF và ZIP nguồn, gồm tệp văn bản và hình ảnh đã nhập. Bản đầu có chỉnh nội dung tệp, nhập ảnh từ ZIP và chọn tệp chính. Thành viên có thể trao đổi qua chat và bình luận theo dòng. Viewer có thể chat và bình luận. Owner và Editor có thể chỉnh sửa nội dung và tạo hoặc khôi phục bản chụp. Owner quản lý lời mời và quyền truy cập.

## Kiến trúc đề xuất

- Trình duyệt dùng CodeMirror 6 với Yjs. Backend Rust dùng Yrs và WebSocket cho đồng bộ. Trạng thái con trỏ chỉ tồn tại trong phiên. IndexedDB giữ bản chỉnh sửa cục bộ theo dự án và tài khoản hoặc phiên thành viên. Nếu quyền vừa bị thu hồi, máy chủ từ chối đồng bộ và giao diện báo rõ thay đổi còn nằm cục bộ.
- Một máy chủ ứng dụng và SQLite lưu dự án, thành viên, cập nhật đồng bộ và metadata build. Máy chủ chỉ báo đã lưu sau khi giao dịch lưu thành công. Danh tính ban đầu của khách dựa trên phiên riêng sau khi nhận lời mời. Máy chủ kiểm tra quyền với API, WebSocket, PDF và ZIP. Thu hồi quyền ngắt phiên WebSocket đang mở cho tài nguyên đó.
- Bản đầu dùng Tectonic với bộ tài nguyên đã chuẩn bị trước và kiểm thử trên các mẫu được xác nhận tương thích. Build dùng tiến trình cô lập, không mạng, đọc bản chụp dự án cùng bộ tài nguyên ở chế độ chỉ đọc, ghi ra thư mục kết quả riêng, có giới hạn thời gian, CPU và bộ nhớ. Các mẫu cần engine khác sẽ có thông báo rõ khi xác định được không tương thích. Nếu nhóm có một mẫu thật cần hỗ trợ, dùng mẫu đó làm tiêu chí nghiệm thu và kiểm tra yêu cầu engine trước khi chọn cấu hình biên dịch.
- Giữ một lần build active cho mỗi dự án. Khi người dùng bấm Biên dịch, giao diện đợi máy chủ lưu các sửa đổi của người đó trước khi gửi yêu cầu. Gắn mã phiên bản nội dung vào mọi kết quả; khi có sửa mới trong lúc build, PDF đang xem hiện trạng thái cần build lại.

## Tiêu chí nghiệm thu

- Hai hồ sơ trình duyệt độc lập sửa cùng một vùng trong cùng tệp. Một người ngắt mạng, sửa thêm rồi nối lại. Cả hai nhận cùng nội dung và các thay đổi đã được máy chủ lưu vẫn có sau khi khởi động lại máy chủ.
- Cả hai tải được cùng một PDF. Sau khi cố ý thêm lỗi, cả hai vẫn xem được bản thành công gần nhất và thấy lỗi cùng revision tương ứng.
- Link hết hạn bị từ chối. Người bị thu hồi quyền mất truy cập vào API, WebSocket, PDF và ZIP của dự án. Nhập ZIP giữ đúng tệp nguồn và ảnh; xuất ZIP mở lại được.
- Bản trình diễn chạy trên một máy chủ với một dự án LaTeX nhiều tệp. Công việc triển khai lên Internet diễn ra khi có máy chủ hoặc dịch vụ được chọn.

## Tài liệu kỹ thuật

- [Yjs và đồng bộ thời gian thực](https://docs.yjs.dev/getting-started/a-collaborative-editor)
- [Lưu chỉnh sửa cục bộ bằng IndexedDB](https://docs.yjs.dev/ecosystem/database-provider/y-indexeddb)
- [Yrs và tính tương thích với Yjs](https://github.com/y-crdt/y-crdt)
- [Tùy chọn tài nguyên cục bộ của Tectonic](https://github.com/tectonic-typesetting/tectonic/blob/master/docs/src/ref/v1cli.md)
- [Cô lập tiến trình biên dịch LaTeX](https://docs.overleaf.com/on-premises/welcome/server-pro-vs.-community-edition)
