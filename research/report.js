import fs from 'node:fs';
import './metrics.js';

const metrics = JSON.parse(fs.readFileSync('metrics.json', 'utf8'));
const reference = JSON.parse(fs.readFileSync('reference.json', 'utf8'));
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const pct = value => value == null ? '—' : (value * 100).toFixed(1) + '%';
const num = value => value == null ? '—' : value.toFixed(2);
const classes = ['Ambiguity', 'Incompleteness', 'Conflict'];
const rows = Object.values(reference);
const counts = classes.map(label => rows.filter(row => row.labels.includes(label)).length);
const clean = rows.filter(row => row.labels.length === 0).length;
const avgRun = (condition, fn) => mean(metrics[condition].runs.map(fn));
const comparison = [
  ['Micro-F1 trung bình', '67,7%', pct(metrics.zero.meanMicroF1), '73,4%', pct(metrics.few.meanMicroF1)],
  ['Spearman trung bình', '0,61', num(avgRun('zero', r => r.rho)), '0,68', num(avgRun('few', r => r.rho))],
  ['MAE trung bình /100', '12,4', num(avgRun('zero', r => r.mae)), '10,1', num(avgRun('few', r => r.mae))],
  ['ICC thỏa thuận đơn trung bình', '0,58', num(avgRun('zero', r => r.iccSingle)), '0,66', num(avgRun('few', r => r.iccSingle))],
];
const lines = [
  '# Đối chiếu kết quả Gemini với ba bảng chấm', '',
  'Đây là đợt kiểm chứng sau khi nộp paper trên 60 story do AI hỗ trợ soạn. Theo người dùng, ba bạn tự chấm và dùng Claude tổng hợp ba bảng. Kinh nghiệm người chấm và việc tiếp xúc với kết quả Gemini chưa được cung cấp. Ba bảng cần đối chiếu bản gốc trước khi coi là dữ liệu chính thức.', '',
  `Nhãn đa số có ${counts[0]} cặp mơ hồ, ${counts[1]} cặp thiếu và ${counts[2]} cặp mâu thuẫn trên 180 cặp story–loại lỗi. Có ${clean} story không có nhãn dương tính. Một story có thể mang nhiều nhãn.`, '',
  '| Chỉ số | Paper zero-shot | Đợt mới zero-shot | Paper few-shot | Đợt mới few-shot |',
  '|---|---:|---:|---:|---:|',
  ...comparison.map(row => '| ' + row.join(' | ') + ' |'), '',
  'Micro-F1 là trung bình ba lượt, coi lượt lỗi như không có phát hiện. Spearman, MAE và ICC là trung bình các chỉ số theo lượt, tính trên đầu ra hợp lệ. Hai bộ dữ liệu khác nhau. Các số paper đã nộp chưa có dữ liệu gốc để tái tính.', '',
  '| Phương pháp | TP | FP | FN | Precision | Recall | F1 |',
  '|---|---:|---:|---:|---:|---:|---:|',
  ...['zero','few'].map(name => { const x = metrics[name].pooledFailuresAsEmpty.micro; return `| Gemini ${name}, gộp ba lượt | ${x.tp} | ${x.fp} | ${x.fn} | ${pct(x.precision)} | ${pct(x.recall)} | ${pct(x.f1)} |`; }),
  (() => { const x=metrics.ruleBasedAmbiguity; return `| Rule-based, chỉ mơ hồ | ${x.tp} | ${x.fp} | ${x.fn} | ${pct(x.precision)} | ${pct(x.recall)} | ${pct(x.f1)} |`; })(), '',
  'Rule-based chỉ đánh giá nhãn mơ hồ, mẫu số là 60 story. Hai hàng Gemini gộp ba lượt trên 180 cặp story–loại lỗi mỗi lượt.', '',
  '| Loại lỗi | F1 zero-shot trung bình | F1 few-shot trung bình |', '|---|---:|---:|',
  ...classes.map(label=>`| ${label} | ${pct(avgRun('zero', r=>r.failuresAsEmpty.perClass[label].f1))} | ${pct(avgRun('few', r=>r.failuresAsEmpty.perClass[label].f1))} |`),
  `| Macro-F1 | ${pct(avgRun('zero', r=>r.failuresAsEmpty.macroF1))} | ${pct(avgRun('few', r=>r.failuresAsEmpty.macroF1))} |`, '',
  '| Khoảng tin cậy bootstrap 95% | Cận dưới | Cận trên |', '|---|---:|---:|',
  ...[['Zero-shot',metrics.pairedBootstrap95.zero],['Few-shot',metrics.pairedBootstrap95.few],['Chênh lệch few − zero',metrics.pairedBootstrap95.difference]].map(([name,x])=>`| ${name} | ${pct(x.lower)} | ${pct(x.upper)} |`), '',
  'Bootstrap theo story, 2.000 mẫu ghép cặp, giữ các nhãn và lượt chạy của cùng story. Chênh lệch tính theo điểm phần trăm.', '',
  '| Đồng thuận người chấm | Kết quả |', '|---|---:|',
  ...classes.map(label=>`| Fleiss kappa — ${label} | ${num(metrics.agreement[label].kappa)} |`),
  `| ICC(A,1) | ${num(metrics.expertICC.single)} |`, `| ICC(A,3) | ${num(metrics.expertICC.average)} |`, '',
  'Các chỉ số đồng thuận có ý nghĩa khi xác nhận ba bảng là ba lượt chấm độc lập và không bị thay đổi nội dung khi tổng hợp. Bản nguồn nhận được và ba file nhập nằm trong thư mục human-import và các file R1–R3 trên máy.', '',
  'Chưa có đánh giá của người đối với bản viết lại và testcase, so sánh thời gian tự làm với AI, hoặc số liệu giữ/sửa/loại. Chi tiết từng lượt trong [metrics.json](metrics.json), [RESULTS.md](RESULTS.md) và [primary](primary/).', ''
];
fs.writeFileSync('DOI_CHIEU.md', lines.join('\n'));
console.log('Updated DOI_CHIEU.md');
