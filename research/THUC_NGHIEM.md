# ReqTestAI · Hồ sơ thực nghiệm bổ sung

## Phạm vi và trạng thái

Đợt kiểm chứng sau khi nộp [paper](paper/REQTESTAI_RESEARCH.docx) sử dụng [60 user story tổng hợp](stories.json). Mỗi lĩnh vực có 20 câu. Sáu [câu luyện tập](review/calibration.md) nằm ngoài bộ chính. Bảng dưới đây ghi nhận một lượt chấm thử do người dùng cung cấp qua hội thoại. Chưa xác nhận người chấm, kinh nghiệm hay mức hỗ trợ của AI. Bản thử được lưu riêng để tránh tính trùng vào ba phiếu độc lập.

| Hạng mục | Trạng thái |
|---|---|
| Chấm thử | 24/60 câu (40%), gồm 20 câu tài khoản và 4 câu thương mại điện tử |
| Còn lại trong bản thử | E05–E20 và B01–B20 |
| Ba bảng chấm | Đã nhập ba bảng 60 câu do nhóm cung cấp. Claude hỗ trợ tổng hợp. Cần xác nhận kinh nghiệm, điều kiện chấm và đối chiếu bản gốc. |
| Đối chứng bằng luật | Đã chạy trên 60 câu cho nhãn mơ hồ |
| Gemini | [Kết quả tự động](RESULTS.md) và [cấu hình 360 lượt chính](primary/manifest.json). Mẫu C04 tính riêng. |
| RQ1 và RQ2 | Đã tính trong [bảng đối chiếu](DOI_CHIEU.md), chờ xác nhận dữ liệu chấm. |
| RQ3 | Chờ người đánh giá bản viết lại và testcase. Phần thực thi Katalon được loại khỏi phạm vi đợt làm việc này. |

## Bảng chấm thử

Mỗi câu có thể mang nhiều nhãn. Trong 24 câu có 10 câu mơ hồ, 13 câu thiếu, 4 câu mâu thuẫn và 7 câu không bị gắn lỗi. Điểm testability trung bình là **49,69/100**. Mỗi điểm tổng bằng 2,5 nhân tổng bốn điểm thành phần, giữ nguyên số thập phân trước khi lấy trung bình. Chỉ tính các câu đã chấm.

| ID | Lỗi | Rõ ràng | Đo được | Đầy đủ | Xác định | TS /100 | Trích dẫn và giải thích |
|---|---|---:|---:|---:|---:|---:|---|
| A01 | Thiếu | 7 | 8 | 6 | 7 | 70 | "Accept 2 to 30 letters": chưa nói xử lý dấu cách, số, ký tự đặc biệt |
| A02 | Mơ hồ, Thiếu | 2 | 1 | 2 | 1 | 15 | "appropriately": cần nêu hành vi khi trùng email |
| A03 | Mơ hồ, Thiếu | 3 | 1 | 3 | 2 | 22.5 | "a short time": cần thời hạn cụ thể |
| A04 | Thiếu, Mâu thuẫn | 3 | 4 | 5 | 2 | 35 | "from 8 to 30" và "under 10": độ dài 8–9 vừa được nhận vừa bị từ chối; chưa nói trên 30 |
| A05 | Không | 9 | 9 | 8 | 9 | 87.5 | — |
| A06 | Mơ hồ, Thiếu | 3 | 1 | 2 | 1 | 17.5 | "inactive": cần tiêu chí và số ngày không hoạt động |
| A07 | Thiếu | 8 | 8 | 7 | 8 | 77.5 | "upload a JPEG": chưa nói xử lý định dạng khác |
| A08 | Mơ hồ, Thiếu | 3 | 3 | 2 | 3 | 27.5 | "after verification": xác minh gì, dùng phương thức 2FA nào |
| A09 | Mâu thuẫn | 1 | 1 | 4 | 0 | 15 | "allowed to log in" và "attempts must be denied" |
| A10 | Mơ hồ, Thiếu | 3 | 2 | 2 | 2 | 22.5 | "a convenient format": cần định dạng và phạm vi dữ liệu |
| A11 | Không | 9 | 10 | 8 | 10 | 92.5 | — |
| A12 | Thiếu | 6 | 3 | 3 | 3 | 37.5 | "before my session expires": cần báo trước bao lâu |
| A13 | Không | 9 | 9 | 8 | 9 | 87.5 | — |
| A14 | Mâu thuẫn | 2 | 3 | 5 | 1 | 27.5 | "erase all my data immediately" và "keep my profile for 30 days" |
| A15 | Không | 8 | 9 | 8 | 9 | 85 | — |
| A16 | Mơ hồ, Thiếu | 2 | 2 | 2 | 2 | 20 | "suspicious devices": cần tiêu chí và tác động của việc chặn |
| A17 | Không | 9 | 9 | 8 | 9 | 87.5 | — |
| A18 | Mơ hồ, Thiếu | 3 | 2 | 2 | 2 | 22.5 | "important account changes": cần danh sách thay đổi và kênh báo |
| A19 | Không | 9 | 9 | 8 | 9 | 87.5 | — |
| A20 | Mơ hồ, Thiếu | 4 | 4 | 3 | 3 | 35 | "when authorized": ai cấp quyền, trong điều kiện nào |
| E01 | Không | 9 | 10 | 8 | 9 | 90 | — |
| E02 | Mơ hồ, Thiếu | 5 | 4 | 4 | 4 | 42.5 | "shown first": ở màn hình nào, thứ tự và khoảng thời gian ra sao |
| E03 | Mơ hồ | 7 | 8 | 7 | 7 | 72.5 | "quantities above available stock": tính riêng lần thêm hay cộng cả số đã có trong giỏ |
| E04 | Mâu thuẫn | 1 | 1 | 4 | 0 | 15 | "two valid coupons together" và "at most one coupon" |

## Tổng hợp chính thức

Khi có đủ ba phiếu độc lập, [reference.js](reference.js) lấy đa số cho từng loại lỗi và trung bình ba điểm TS. Các nhãn ban đầu được giữ để tính mức đồng thuận. [Quy trình](README.md) mô tả cách thu thập kết quả và đối chiếu với Gemini. Các con số đã nộp trong paper được giữ riêng cho đến khi có bằng chứng đối chiếu.
