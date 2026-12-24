# Đối chiếu kết quả Gemini với ba bảng chấm

Đây là đợt kiểm chứng sau khi nộp paper trên 60 story do AI hỗ trợ soạn. Theo người dùng, ba bạn tự chấm và dùng Claude tổng hợp ba bảng. Kinh nghiệm người chấm và việc tiếp xúc với kết quả Gemini chưa được cung cấp. Ba bảng cần đối chiếu bản gốc trước khi coi là dữ liệu chính thức.

Nhãn đa số có 21 cặp mơ hồ, 28 cặp thiếu và 9 cặp mâu thuẫn trên 180 cặp story–loại lỗi. Có 22 story không có nhãn dương tính. Một story có thể mang nhiều nhãn.

| Chỉ số | Paper zero-shot | Đợt mới zero-shot | Paper few-shot | Đợt mới few-shot |
|---|---:|---:|---:|---:|
| Micro-F1 trung bình | 67,7% | 65.5% | 73,4% | 72.0% |
| Spearman trung bình | 0,61 | 0.74 | 0,68 | 0.75 |
| MAE trung bình /100 | 12,4 | 22.87 | 10,1 | 20.85 |
| ICC thỏa thuận đơn trung bình | 0,58 | 0.60 | 0,66 | 0.68 |

Micro-F1 là trung bình ba lượt, coi lượt lỗi như không có phát hiện. Spearman, MAE và ICC là trung bình các chỉ số theo lượt, tính trên đầu ra hợp lệ. Hai bộ dữ liệu khác nhau. Các số paper đã nộp chưa có dữ liệu gốc để tái tính.

| Phương pháp | TP | FP | FN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|
| Gemini zero, gộp ba lượt | 145 | 124 | 29 | 53.9% | 83.3% | 65.5% |
| Gemini few, gộp ba lượt | 164 | 118 | 10 | 58.2% | 94.3% | 71.9% |
| Rule-based, chỉ mơ hồ | 1 | 0 | 20 | 100.0% | 4.8% | 9.1% |

Rule-based chỉ đánh giá nhãn mơ hồ, mẫu số là 60 story. Hai hàng Gemini gộp ba lượt trên 180 cặp story–loại lỗi mỗi lượt.

| Loại lỗi | F1 zero-shot trung bình | F1 few-shot trung bình |
|---|---:|---:|
| Ambiguity | 55.2% | 69.5% |
| Incompleteness | 67.0% | 68.5% |
| Conflict | 91.9% | 96.1% |
| Macro-F1 | 71.4% | 78.0% |

| Khoảng tin cậy bootstrap 95% | Cận dưới | Cận trên |
|---|---:|---:|
| Zero-shot | 55.3% | 74.0% |
| Few-shot | 62.3% | 79.8% |
| Chênh lệch few − zero | 1.9% | 11.6% |

Bootstrap theo story, 2.000 mẫu ghép cặp, giữ các nhãn và lượt chạy của cùng story. Chênh lệch tính theo điểm phần trăm.

| Đồng thuận người chấm | Kết quả |
|---|---:|
| Fleiss kappa — Ambiguity | 1.00 |
| Fleiss kappa — Incompleteness | 0.76 |
| Fleiss kappa — Conflict | 1.00 |
| ICC(A,1) | 0.98 |
| ICC(A,3) | 0.99 |

Các chỉ số đồng thuận có ý nghĩa khi xác nhận ba bảng là ba lượt chấm độc lập và không bị thay đổi nội dung khi tổng hợp. Bản nguồn nhận được và ba file nhập nằm trong thư mục human-import và các file R1–R3 trên máy.

Chưa có đánh giá của người đối với bản viết lại và testcase, so sánh thời gian tự làm với AI, hoặc số liệu giữ/sửa/loại. Chi tiết từng lượt trong [metrics.json](metrics.json), [RESULTS.md](RESULTS.md) và [primary](primary/).
