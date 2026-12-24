# ReqTestAI

[Hồ sơ nghiên cứu](research/README.md) · [Bảng kết quả tự động](research/RESULTS.md) · [Đánh giá sử dụng AI](AI_EVALUATION.md)

Đợt thực nghiệm bổ sung dùng 60 user story tổng hợp, tiến hành sau khi nộp bài. Các kết quả so sánh với người chấm và số liệu chạy Katalon trong paper vẫn chờ kiểm chứng.

Kết quả đối chiếu hiện có trong [bảng so sánh](research/DOI_CHIEU.md). Ba bảng chấm đã được tổng hợp với sự hỗ trợ của Claude và cần đối chiếu với bản gốc. Phần thực thi Katalon nằm ngoài phạm vi thực nghiệm bổ sung hiện tại.

## Cấu trúc repository

| Thư mục / file | Nội dung |
| --- | --- |
| `research/paper/` | Paper đã nộp |
| `research/review/` | Phiếu chấm và hướng dẫn hiệu chỉnh |
| `research/primary/`, `research/pilot/` | Phản hồi Gemini và cấu hình chạy |
| `research/` | Bộ dữ liệu, kết quả, script phân tích và hướng dẫn thực nghiệm |
| `AI_EVALUATION.md` | File riêng đánh giá sử dụng AI theo yêu cầu của cô |
| `docs/examples/`, `docs/screenshots/` | Ví dụ SRS và ảnh giao diện |
| `public/`, các file `.js` ở thư mục gốc | Giao diện, backend và logic ứng dụng |
| `tests/`, `e2e/` | Kiểm thử đơn vị và giao diện |

Ứng dụng desktop Windows hỗ trợ xác thực yêu cầu, đánh giá khả năng kiểm thử và tạo kịch bản BDD cho Katalon Studio. Giao diện tiếng Việt, trắng làm chủ đạo. Dữ liệu lịch sử lưu cục bộ bằng SQLite.

## Chạy ứng dụng

Mở `release/ReqTestAI-1.0.1-Windows.exe` hoặc tải bản Windows portable từ [GitHub Releases](https://github.com/quanghuy-newbie/ReqTestAI/releases/latest). Bản chưa ký số nên Windows có thể hiển thị thông tin nhà phát hành chưa xác định.

Chạy từ source với Node.js 24 trở lên:

```powershell
npm ci
npm start
```

Hoặc mở `start.cmd`. `npm run web` chạy giao diện trên localhost để phát triển. `npm run build` đóng gói Windows x64 portable vào `release/`.

## Luồng sử dụng

1. Nhập user story, mô tả SRS hoặc kéo thả file PDF/DOCX/TXT (8 MB, tối đa 40.000 ký tự; PDF tối đa 100 trang).
2. Kiểm tra văn bản trích xuất. PDF text sạch dùng parser nhanh hiện có. Nếu PDF thiếu text layer hoặc text trích xuất có dấu hiệu lỗi, tool tự thử Marker (mode `balanced` cho scan gần như không có text, `fast` cho text lỗi). Marker là tùy chọn; cần cài `marker-pdf` trong Python environment. Có thể đặt `MARKER_PYTHON` để chỉ rõ Python executable. Bảng/phân cột vẫn cần đọc lại.
3. Thả tài liệu để Gemini tự phân tích và tạo Test Plan. Khi chưa có Gemini key, ứng dụng tạo bản nháp cục bộ.
4. Chạy phân tích, xem vấn đề, điểm số, bản sửa, acceptance criteria và giả định.
5. Sửa yêu cầu và chạy lại; lịch sử giữ từng phiên phân tích. Chọn hai báo cáo trong lịch sử để so sánh. Điểm chỉ so sánh trực tiếp khi trọng số và đầu vào tương đương.
6. Ghi chú và xác nhận đã rà soát. Xuất JSON, báo cáo Markdown, `.feature` hoặc gói Katalon ZIP.

## Kết nối AI

Gemini key được mã hóa bằng kho bảo mật của Windows và tự nạp khi mở ứng dụng. Key không được ghi vào SQLite, localStorage hoặc báo cáo.

Có thể cung cấp `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` qua biến môi trường. Bản portable cũng đọc `.env` bên cạnh executable; source web đọc `.env` tại repo. `.env` chứa bí mật dạng văn bản, cần tự quản lý và không commit. Desktop chạy source kế thừa biến môi trường của tiến trình; dùng giao diện nhập key là cách đơn giản nhất.

Chế độ AI gọi Gemini generateContent qua HTTPS. Có timeout 120 giây, kiểm tra JSON/schema và parse Gherkin bằng parser Cucumber trước khi lưu.

## Ý nghĩa kết quả

- Phát hiện: Ambiguity, Incompleteness, Conflict; kèm từ vi phạm, mức độ và giải thích.
- Bốn điểm 0–10: clarity, measurability, completeness, determinism.
- Điểm tổng = `round(10 * sum(weight * component) / sum(weight))`. Server tính lại điểm tổng từ các điểm thành phần, không tin điểm tổng do AI tự trả.
- AI đề xuất bản sửa, tiêu chí chấp nhận, giả định và Gherkin. Đây là hỗ trợ rà soát theo các nguyên tắc chất lượng yêu cầu/INVEST, không chứng nhận tuân thủ IEEE.
- Cục bộ là bộ luật rà soát từ ngữ, actor, kết quả quan sát, số liệu, biên, luồng lỗi và khoảng số đảo ngược. Không có suy luận ngữ nghĩa đầy đủ; bản viết lại và Gherkin là khung dự thảo tổng quát. Không tự đặt ngưỡng nghiệp vụ.
- Không công bố độ chính xác/F1, phần trăm bao phủ hay tiết kiệm thời gian khi chưa có bộ dữ liệu gán nhãn và kết quả chạy thực nghiệm.

## Gói Katalon

ZIP chứa cấu trúc để ghép vào **bản sao dự án Katalon hiện có**:

```text
Include/features/ReqTestAI_<id>.feature
Include/scripts/groovy/reqtestai/r<id>/RequirementSteps.groovy
Test Cases/ReqTestAI_<id>.tc
Scripts/ReqTestAI_<id>/Script<timestamp>.groovy
analysis.json
README.txt
```

Feature đã được kiểm tra cú pháp. Step definitions được sinh từ đúng nội dung các bước, có tham số cho Scenario Outline. Runner dùng `CucumberKW.runFeatureFile` và GLUE riêng cho mỗi báo cáo. Các bước chưa triển khai chủ động ném lỗi, không báo pass giả. QA cần ánh xạ WebUI/Object Repository, thêm assertion và dữ liệu theo ứng dụng đích rồi mới chạy. Import Cucumber mặc định là `cucumber.api` theo dự án Katalon mẫu; phiên bản dùng `io.cucumber` cần cập nhật import tương ứng.

Tài liệu chính thức: [Katalon BDD](https://docs.katalon.com/katalon-studio/bdd-testing/create-bdd-test-cases-in-katalon-studio), [runFeatureFile](https://docs.katalon.com/katalon-studio/keywords/keyword-description-in-katalon-studio/cucumber-keywords/cucumber-run-feature-file).

## Dữ liệu và kiến trúc

Desktop dùng Electron, renderer sandbox và không có Node integration. Backend HTTP chỉ lắng nghe `127.0.0.1` trên cổng ngẫu nhiên. Chặn thao tác ghi khác origin; CSP chỉ cho phép tài nguyên của app. Không tải nội dung HTML từ tài liệu vào UI; nội dung được escape khi hiển thị.

SQLite desktop ở `%APPDATA%/reqtestai/data/reqtestai.db` (đường dẫn thực tế theo Electron userData). Source web lưu `data/reqtestai.db`. Lịch sử chứa văn bản yêu cầu, kết quả và ghi chú; sao lưu bằng cách đóng app rồi sao chép thư mục data. Xóa báo cáo qua giao diện là xóa khỏi lịch sử hiện hành, không phải xóa an toàn các dấu vết SQLite/backup. Bản nháp đầu vào lưu trong storage của renderer; không lưu key tại đó.

Các module: `desktop.cjs` khởi tạo cửa sổ, `server.js` xử lý nhập file/lịch sử/API, `core.js` bộ luật và adapter AI, `katalon.js` xuất gói bàn giao, `public/` giao diện.

### PDF và Marker

PDF được kiểm tra bằng parser hiện có trước. Chỉ khi text quá ít hoặc tỷ lệ ký tự bất thường cao, server mới gọi Marker qua Python CLI; kết quả Marker được giới hạn 12 MB và thời gian chạy 5 phút. Marker không được cài kèm Electron để tránh làm bản portable phình lớn; cài `marker-pdf` riêng và cấu hình `MARKER_PYTHON` nếu lệnh `python` không trỏ đúng môi trường. Scan routing dùng `balanced`, text-layer lỗi dùng `fast`.

## Kiểm thử

```powershell
npm test
npx playwright install chromium
npm run test:ui
npm run test:desktop
```

Unit tests xác minh công thức, phát hiện lỗi, hợp đồng adapter API bằng phản hồi mô phỏng, parser và ZIP. E2E kiểm tra luồng giao diện, rà soát/lịch sử, xuất file, xử lý PDF và chặn dữ liệu không hợp lệ. Desktop smoke chạy Electron thật. Chưa thể xác nhận gọi AI thật nếu chưa có key; chưa có ứng dụng đích/Katalon để xác nhận thực thi kiểm thử nghiệp vụ.
