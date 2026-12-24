# Research materials

## Bắt đầu từ đây

- [Paper đã nộp](paper/REQTESTAI_RESEARCH.docx)
- [Dữ liệu 60 story](stories.json) và [phiếu chấm, hướng dẫn](review/)
- [Kết quả tự động](RESULTS.md) và [đối chiếu với paper](DOI_CHIEU.md)
- [Phản hồi thí điểm](pilot/) và [phản hồi thực nghiệm chính](primary/)
- Các script thu thập và thống kê nằm trong thư mục này để giữ nguyên các lệnh chạy.

## Hướng dẫn thực nghiệm

[Hồ sơ thực nghiệm và bảng chấm thử](THUC_NGHIEM.md) · [Đánh giá sử dụng AI](../AI_EVALUATION.md)

[Bảng so sánh với paper](DOI_CHIEU.md) được tạo lại bằng `node research/report.js` sau khi có ba file chấm. Các bảng được người dùng cung cấp qua Claude, cần xác nhận với người chấm trước khi công bố. Phần thực thi Katalon đã được loại khỏi phạm vi đợt làm việc này.

`paper/REQTESTAI_RESEARCH.docx` is the submitted paper, retained as submitted.

This is a new post-submission study. The submitted results remain unverified. The 60 English stories in stories.json were drafted by ChatGPT for this replication, with 20 each in account management (A), commerce (E) and booking (B). They are synthetic and include intentionally problematic examples. The original sample and human ratings are unavailable here.

1. Use [review/calibration.md](review/calibration.md) and agree on the rubric. Each reviewer opens one offline HTML form in `review/` and returns the completed JSON. Record actual experience and changes to the protocol. Regenerate forms with `node research/forms.js` if needed. The repository contains the imported rating data and model outputs, so a future blinded study needs a separate distribution of only the forms and calibration guide.

   Run `node research/baseline.js` to reproduce the frozen ambiguity predictions in baseline.json. The English entries in the original ReqTestAI dictionary are quickly, fast, user-friendly, easy, appropriate, usually and etc. Matching uses case-insensitive word boundaries. One or more matches count as a single positive for a story. Incompleteness and conflict are outside the baseline scope. The script checks the story and engine hashes before these predictions are used by metrics.js.
2. Put R1.json through R3.json in research/. Run `node research/reference.js` to validate the dataset hash and compute majority labels and mean testability scores. Labels follow ambiguity, incompleteness, conflict order. Each story gives three binary pairs.
3. Model collection is independent of the ratings. For this replication collection started before annotation was complete. Keep outputs away from reviewers and document any previous exposure. From the project root on Windows run `npm ci` then `node_modules\.bin\electron.cmd research/collect.cjs --main`. Uses the Windows ReqTestAI key or GEMINI_API_KEY. Two prompts, three requests per story per condition, temperature 0.2, 360 scheduled requests. The manifest records the input stories, prompts, adapter hash and randomized dispatch order. Up to six requests may overlap. Each sends the story as a JSON requirement in a new conversation. A rate limit or transient failure can trigger two retries. Exhausted transport attempts are recorded in transport.jsonl. Completed responses including invalid outputs are preserved and skipped on resume. Run in a separate copy without the primary folder to repeat collection from scratch.
4. Run `node research/automated.js` to rebuild [the descriptive report](RESULTS.md), observations.json and data/Katalon-run1.zip. The ZIP contains individual bundles for all valid first runs for inspection. The results directory contains model outputs and should be withheld from blinded reviewers.
5. With three complete forms and all scheduled responses, run `node research/metrics.js`. Metrics include Fleiss’ kappa, ICC(A,1) and ICC(A,3) for independent scores, single-measure absolute agreement for the fixed model/reference pair, Spearman with average ranks, MAE and resolved leave-one-out comparisons. Zero denominators are null. Missing predictions in invalid responses count as empty sets for detection. Paired percentile intervals resample whole stories 2,000 times across runs and conditions for mean micro-F1 and few minus zero. Pooled counts are reported separately.

The pilot directory records only C04 connectivity and schema checks. C04 is excluded from the primary study. The Katalon study requires a frozen application, 18 stories with six per domain, reference flows, fixtures, bindings and execution logs. Use run 1 for rewrite and Katalon review. Record timing separately on 12 executable stories. No execution, coverage or time-saving estimates are available yet.

Collection log: 360 scheduled trials, 383 attempts including retries. The initial concurrent run paused after a transport failure. On resumption, dispatches were spaced by 4.1 seconds following per-minute rate limits. A19 few-shot run 1 exhausted all three attempts and counts as a failure. The transport log duplicates its error record for auditing. Each scheduled trial is counted once. The recorded duration includes queueing, backoff and validation. It cannot establish manual time savings. [First-run Katalon bundles](Katalon-run1.zip) cover all valid first-run outputs, including stories outside any future execution subset.
