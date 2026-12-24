# Đánh giá sử dụng AI trong nghiên cứu ReqTestAI

**Đợt kiểm chứng sau khi nộp bài.** Phạm vi hiện có gồm chuẩn bị dữ liệu, chạy thử C04 và thu thập đầu ra cho 60 story. Lịch sử dùng AI khi viết paper cần đối chiếu với các cuộc trò chuyện hoặc bản thảo gốc của nhóm.

## Kết quả thu thập chính

Gemini nhận từng story độc lập với hai cấu hình prompt, mỗi cấu hình ba lượt. Trong 360 lượt theo lịch, 342 lượt đạt kiểm tra cấu trúc (95,0%), 17 lượt có phản hồi lỗi định dạng hoặc kịch bản và một lượt hết số lần thử lại. Năm đầu ra đạt kiểm tra cấu trúc có danh sách testcase rỗng.

Trong 645 testcase của các đầu ra hợp lệ, có 36 testcase (5,58%) ghi rõ cần xác nhận ở tiền điều kiện, dữ liệu, bước hoặc kết quả. Không tìm thấy bản trùng tuyệt đối trên cả bốn trường trong cùng một phản hồi. Các số đếm này bao gồm nhiều lần chạy cùng story. Việc đánh giá sai nghiệp vụ, trùng ý và tỷ lệ phải sửa hoặc loại vẫn chờ rà soát độc lập.

[Prompt, story và thứ tự](research/primary/manifest.json) · [Bảng kết quả](research/RESULTS.md) · [Phản hồi gốc và các lần thử](research/primary/)

## Công cụ và dữ liệu

- ChatGPT/Codex hỗ trợ soạn 60 user story tiếng Anh, 6 câu luyện tập, phiếu chấm và mã xử lý kết quả. Nhóm cần rà soát nội dung tự tạo trước khi dùng để kết luận về tài liệu thực tế.
- Theo thông tin người dùng cung cấp, ba bạn đã chấm 60 story và sử dụng Claude để tổng hợp ba bảng. Chưa có model Claude, prompt tổng hợp hoặc bản chấm trước tổng hợp. Những thông tin này cần nhóm bổ sung từ lịch sử thực tế.
- ReqTestAI gọi Gemini `gemini-3.1-flash-lite` ở nhiệt độ 0,2. Hai cách đặt prompt dùng cùng chỉ dẫn. Few-shot có thêm ba ví dụ gán loại lỗi C01–C03.
- [Prompt đầy đủ, đầu vào và cấu hình](research/pilot/manifest.json) nằm trong bản ghi chạy thử. Mỗi yêu cầu gửi phần chỉ dẫn tương ứng trong prompts và nội dung C04 trong trường requirement. Phiên bản mã gọi API nằm trong [collect.cjs](research/collect.cjs).

## Rà soát thử trên C04

Yêu cầu gốc của C04 là “As a member I want to sign out so that my session ends. After sign-out the old session token must be rejected.”

| Điều kiện | Testcase chi tiết | Scenario Gherkin | Điểm tool | Token đầu vào | Token đầu ra | Thời gian |
|---|---:|---:|---:|---:|---:|---:|
| [Zero-shot](research/pilot/C04-zero-1.json) | 1 | 2 | 65/100 | 1.142 | 1.002 | 3,180 giây |
| [Few-shot](research/pilot/C04-few-1.json) | 1 | 2 | 70/100 | 1.220 | 974 | 3,273 giây |

Cả hai testcase đều kiểm tra lại token sau khi đăng xuất. Cả hai cũng yêu cầu chuyển về trang đích và trả về HTTP 401. C04 chưa quy định hai chi tiết đó. Khi thực hiện kiểm thử, việc bắt buộc đúng mã 401 có thể làm một cách từ chối token hợp lệ bị đánh giá trượt.

**Đề xuất của trợ lý để nhóm xem xét.** Dùng token hợp lệ truy cập tài nguyên được bảo vệ và xác nhận truy cập được. Đăng xuất rồi dùng lại chính token đó, không kèm thông tin xác thực khác. Kỳ vọng hệ thống từ chối token cũ và không trả dữ liệu được bảo vệ. Xác nhận riêng quy định về điều hướng và mã phản hồi.

C04 là một mẫu luyện tập với một lần gọi mỗi điều kiện. Thời gian trong bảng là thời gian chạy công cụ. Phần đối chiếu với người tự làm, mức đồng thuận và khả năng thực thi Katalon cần dữ liệu đo riêng.

Theo quyết định của nhóm, phần thực thi Katalon không thuộc phạm vi báo cáo bổ sung hiện tại. Những số liệu về Katalon đã nêu trong paper cần được ghi là chưa có bằng chứng kiểm chứng trong đợt này.

## Cách hoàn tất đánh giá của nhóm

Với mỗi testcase, lưu mã story, điều kiện, lần chạy, ID testcase, bản thủ công độc lập, bản sinh, quyết định, lý do, bản cuối và thời gian rà soát. Đánh giá cùng tiêu chí về tính đúng yêu cầu, khả năng thực hiện, kết quả quan sát được, trùng lặp và giả định ngoài nguồn.

| Quyết định | Cách ghi |
|---|---|
| Giữ nguyên | Dùng được nguyên văn sau rà soát |
| Sửa | Dùng được sau khi chỉnh, ghi rõ nội dung thay đổi |
| Loại | Không sử dụng, ghi lý do chính như trùng, sai nghiệp vụ hoặc ngoài phạm vi |

Mỗi testcase chỉ nhận một quyết định. Tỷ lệ mỗi nhóm bằng số testcase thuộc nhóm đó chia tổng số testcase đã rà soát, nhân 100%. Công bố thêm số đã rà soát trên tổng số sinh, tách theo điều kiện. Ghi riêng lỗi API và số story thiếu đầu ra. Đối với văn bản, thống nhất đơn vị đoạn hoặc mục trước khi tính. Các tỷ lệ đang chờ dữ liệu người đánh giá.
