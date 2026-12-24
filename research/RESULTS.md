# Kết quả tự động trên bộ dữ liệu bổ sung

gemini-3.1-flash-lite · 360/360 lượt đã xử lý · 1 lượt lỗi kết nối hoặc API.

| Prompt | Phản hồi | Hợp lệ | Lỗi đầu ra | Testcase | Scenario | Token vào | Token ra | Trung vị thời gian (ms) | Số story đủ 3 điểm | Trung vị SD |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| zero | 180 | 169 | 11 | 323 | 211 | 204225 | 197817 | 20203.00 | 53 | 1.73 |
| few | 179 | 173 | 6 | 322 | 216 | 217053 | 191022 | 20260.00 | 54 | 2.52 |

Token và thời gian tính trên phản hồi đã lưu, gồm cả đầu ra lỗi. Thời gian gồm xếp hàng, chờ thử lại và kiểm tra kết quả. Khoảng cách giữa các yêu cầu đã thay đổi trong quá trình chạy. Testcase và Scenario chỉ tính trên đầu ra đạt kiểm tra cấu trúc. Mỗi Scenario Outline được đếm một lần. SD là độ lệch chuẩn mẫu của ba điểm cùng story và prompt.

112 gói Katalon từ lượt 1 đã kiểm tra ZIP và đối chiếu văn bản feature. Các bước Groovy cần ánh xạ với ứng dụng đích. Chưa đo tỷ lệ thực thi hoặc độ bao phủ.

[Chi tiết từng lượt](observations.json) · [Cấu hình và thứ tự chạy](primary/manifest.json)

Kết quả mô tả trên dữ liệu tổng hợp. Chưa có căn cứ so sánh độ chính xác với người chấm.

## Kiểm tra tự động theo từng prompt

| Prompt | Lượt hợp lệ có testcase | Lượt hợp lệ không có testcase | Testcase trùng trong cùng lượt | Testcase có dấu cần xác nhận |
|---|---:|---:|---:|---:|
| zero | 167 | 2 | 0 | 18 |
| few | 170 | 3 | 0 | 18 |

Một bản trùng có cùng tiền điều kiện, dữ liệu, các bước và kết quả mong đợi với một bản trước trong cùng phản hồi. Dấu cần xác nhận được tìm bằng cụm “CẦN XÁC NHẬN” hoặc “NEEDS CONFIRMATION” trong bốn trường này. Việc đánh giá đúng nghiệp vụ, trùng ý và quyết định giữ, sửa, loại cần người rà soát.
