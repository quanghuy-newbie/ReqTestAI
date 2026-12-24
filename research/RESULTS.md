# Kết quả thực nghiệm ReqTestAI

## Thiết kế và phạm vi

Đợt thực nghiệm bổ sung sau khi nộp paper dùng 60 user story tiếng Anh do AI hỗ trợ soạn, gồm 20 câu quản lý tài khoản, 20 câu thương mại điện tử và 20 câu đặt phòng. Mỗi story được gửi riêng cho Gemini theo hai cách: zero-shot (không kèm ví dụ) và few-shot (có ví dụ). Mỗi cách chạy ba lần ở nhiệt độ 0,2. Tổng cộng có 360 lượt trên cùng 60 story. Mẫu thí điểm C04 dùng để kiểm tra kết nối và cấu trúc đầu ra, được tính riêng. [Dữ liệu](stories.json) · [Prompt và lịch chạy](primary/manifest.json)

Ba bảng chấm do nhóm cung cấp qua Claude được dùng để lập mốc đối chiếu: lấy nhãn đa số cho từng loại lỗi và trung bình ba điểm testability cho mỗi story. Điều kiện chấm độc lập, việc người chấm có xem đầu ra Gemini và mức độ giữ nguyên nội dung khi tổng hợp còn cần xác nhận. [Hồ sơ chấm](THUC_NGHIEM.md)

## Tổng quan theo câu hỏi nghiên cứu

| Câu hỏi | Zero-shot | Few-shot | Cách đọc |
|---|---:|---:|---|
| RQ1 · Phát hiện lỗi (micro-F1) | 65,5% | 72,0% | Trung bình ba lượt. Lượt lỗi được tính là không phát hiện nhãn nào. |
| RQ2 · Xếp hạng testability (Spearman) | 0,74 | 0,75 | Đo mức tương ứng về thứ tự giữa điểm AI và điểm nhóm chấm. |
| RQ2 · Sai số điểm testability (MAE, thang 100) | 22,87 | 20,85 | Sai lệch tuyệt đối trung bình trên đầu ra hợp lệ. |
| RQ3 · Số test case sinh được | 323 | 322 | Cộng dồn ba lượt trên cùng bộ story. |
| RQ3 · Số scenario Gherkin | 211 | 216 | Cộng dồn ba lượt trên cùng bộ story. |

[Đối chiếu với paper, kết quả từng loại lỗi và đồng thuận giữa ba bảng chấm](DOI_CHIEU.md)

## Kết quả vận hành theo từng prompt

gemini-3.1-flash-lite · 360/360 lượt đã xử lý · 1 lượt lỗi kết nối hoặc API.

| Prompt | Phản hồi | Hợp lệ | Lỗi đầu ra | Testcase | Scenario | Token vào | Token ra | Trung vị thời gian (ms) | Số story đủ 3 điểm | Trung vị SD |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| zero | 180 | 169 | 11 | 323 | 211 | 204225 | 197817 | 20203.00 | 53 | 1.73 |
| few | 179 | 173 | 6 | 322 | 216 | 217053 | 191022 | 20260.00 | 54 | 2.52 |

Token và thời gian tính trên phản hồi đã lưu, gồm cả đầu ra lỗi. Thời gian gồm xếp hàng, chờ thử lại và kiểm tra kết quả. Khoảng cách giữa các yêu cầu đã thay đổi trong quá trình chạy. Testcase và Scenario chỉ tính trên đầu ra đạt kiểm tra cấu trúc. Mỗi Scenario Outline được đếm một lần. SD là độ lệch chuẩn mẫu của ba điểm cùng story và prompt.

112 gói Katalon từ lượt 1 đã kiểm tra ZIP và đối chiếu văn bản feature. Các bước Groovy cần ánh xạ với ứng dụng đích. Chưa đo tỷ lệ thực thi hoặc độ bao phủ.

[Chi tiết từng lượt](observations.json) · [Cấu hình và thứ tự chạy](primary/manifest.json)

## Kiểm tra tự động theo từng prompt

| Prompt | Lượt hợp lệ có testcase | Lượt hợp lệ không có testcase | Testcase trùng trong cùng lượt | Testcase có dấu cần xác nhận |
|---|---:|---:|---:|---:|
| zero | 167 | 2 | 0 | 18 |
| few | 170 | 3 | 0 | 18 |

Một bản trùng có cùng tiền điều kiện, dữ liệu, các bước và kết quả mong đợi với một bản trước trong cùng phản hồi. Dấu cần xác nhận được tìm bằng cụm “CẦN XÁC NHẬN” hoặc “NEEDS CONFIRMATION” trong bốn trường này. Việc đánh giá đúng nghiệp vụ, trùng ý và quyết định giữ, sửa, loại cần người rà soát.

## Kết luận và giới hạn áp dụng

**Phát hiện lỗi.** Few-shot tăng micro-F1 trung bình 6,5 điểm phần trăm trên bộ này. Khoảng tin cậy bootstrap ghép cặp 95% theo story cho chênh lệch là 1,9 đến 11,6 điểm phần trăm. Gộp ba lượt, few-shot bỏ sót 10 nhãn lỗi và đưa ra 118 cảnh báo ngoài nhãn đa số. Kết quả ủng hộ việc dùng few-shot để lập danh sách vấn đề cho người rà soát. Đối chứng dò từ khóa chỉ phát hiện 1/21 story được gắn nhãn mơ hồ; phép đối chứng này chỉ xét một loại lỗi.

**Chấm testability.** Hai prompt đều xếp thứ tự các story khá gần với nhóm chấm, nhưng điểm few-shot vẫn lệch trung bình 20,85/100. Với một nhóm cần ưu tiên story để đọc lại, thứ hạng cung cấp một tín hiệu hữu ích. Nếu dùng điểm để quyết định một yêu cầu đã đạt ngưỡng hay chưa, sai số này là giới hạn đáng kể. Bảng độ lệch chuẩn bên trên cũng cho thấy điểm cùng một story có thể đổi giữa ba lần chạy.

**Sinh test case và bản viết lại.** 337/342 phản hồi hợp lệ có ít nhất một test case. 645 case là tổng qua các lần lặp; cùng hành vi có thể xuất hiện ở nhiều lượt. Phép kiểm tra trùng chỉ so khớp nguyên văn bốn trường trong cùng phản hồi. Chưa có nhãn đánh giá độ đúng nghiệp vụ, bao phủ nhánh, chất lượng bản viết lại hay tỷ lệ giữ/sửa/loại. Vì vậy RQ3 hiện mới có kết quả về sản lượng và cấu trúc đầu ra.

**Phạm vi suy rộng.** Mỗi đầu vào là một story tổng hợp. Hiệu quả lọc một SRS dài, chất lượng Test Plan hoàn chỉnh, thời gian tiết kiệm so với tự làm và hiệu quả của bộ quy tắc AI mới đều cần phép đo riêng. Số liệu ở đây mô tả cấu hình prompt đã lưu của đợt bổ sung. Việc tái lập các con số của paper đã nộp cần bộ dữ liệu và phiếu chấm gốc.
