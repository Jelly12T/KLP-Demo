import { aggregate } from './aggregate.js';
import { runCurrent, runNew, ENV, MOCK } from './sdk.js';
import defaultCfg from './config.json';

const $ = id => document.getElementById(id);
let cfg = defaultCfg;
let last = null; // giữ result gốc để sửa cấu hình xong áp lại ngay (bước 7)

$('config').value = JSON.stringify(cfg, null, 2);
$('target').textContent = MOCK
  ? 'Đang chạy mock, không gọi SDK thật'
  : `SDK ${ENV.sdkUrl} · API 1 ${ENV.api1}`;

/* ---------- camera ---------- */

// Chưa cấp quyền thì label rỗng. Không tự xin quyền lúc tải trang —
// người dẫn chuyện bấm nút khi cần, tránh popup nhảy ra giữa lúc trình bày.
async function loadCameras() {
  let cams = [];
  try {
    cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  } catch (e) {
    console.warn('enumerateDevices lỗi', e);
  }
  const sel = $('camera');
  const keep = sel.value;
  sel.replaceChildren(...cams.map((c, i) => {
    const o = document.createElement('option');
    o.value = c.deviceId;
    o.textContent = c.label || `Camera ${i + 1}`;
    return o;
  }));
  if (keep && cams.some(c => c.deviceId === keep)) sel.value = keep;
  $('grant').hidden = cams.length > 0 && cams.every(c => c.label);
}

$('grant').onclick = async () => {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: true });
    s.getTracks().forEach(t => t.stop());
  } catch (e) {
    console.warn('Không cấp được quyền camera', e);
  }
  loadCameras();
};

navigator.mediaDevices.addEventListener('devicechange', loadCameras); // bật OBS sau vẫn hiện
loadCameras();

/* ---------- bảng rủi ro ---------- */

const td = text => {
  const c = document.createElement('td');
  c.textContent = text;
  return c;
};

function renderTable(rows) {
  const table = document.createElement('table');
  const head = document.createElement('tr');
  ['Check', 'Kết quả', 'Lý do'].forEach(h => {
    const th = document.createElement('th');
    th.textContent = h;
    head.append(th);
  });
  table.append(head);
  rows.forEach(r => {
    const tr = document.createElement('tr');
    r.forEach(x => tr.append(td(x)));
    table.append(tr);
  });
  return table;
}

function render() {
  const r = aggregate(last.raw, last.signals, cfg);
  const secs = (last.raw.durationMs / 1000).toFixed(1);
  $('verdict').textContent = r.passed
    ? `✅ Thành công${last.mode === 'new' ? ` (${secs}s)` : ''}`
    : '❌ Thất bại';

  // Mã lý do chưa có trong cấu hình thì hiện mã kèm câu SDK trả về, để không bị trống trên sân khấu.
  const msg = (code, detail) => {
    if (code == null || code === '') return '';
    const known = cfg.messages[code];
    if (known) return known;
    return detail ? `${code} — ${detail}` : String(code);
  };

  const rows = [
    ...last.raw.checks.map(c => [
      c.name,
      c.passed ? 'Đạt' : 'Trượt',
      msg(c.code, c.detail),
    ]),
    ...r.signals.map(s => ['tín hiệu', `+${s.weight}`, msg(s.code)]),
  ];

  const summary = document.createElement('p');
  summary.textContent =
    `Chế độ: ${last.mode === 'new' ? 'Mới' : 'Hiện tại'}` +
    ` · Thời gian: ${secs}s` +
    ` · Điểm rủi ro: ${r.score}${r.overRisk ? ' (vượt ngưỡng)' : ''}`;

  $('report').replaceChildren(summary, renderTable(rows));
}

/* ---------- điều khiển ---------- */

$('start').onclick = async () => {
  $('verdict').textContent = '…';
  $('report').replaceChildren();
  $('start').disabled = true;
  const mode = $('mode').value;
  try {
    const run = mode === 'new' ? runNew : runCurrent;
    last = { mode, ...(await run({ deviceId: $('camera').value, container: $('sdk-root') })) };
    render();
  } catch (e) {
    last = null;
    console.error(e);
    $('verdict').textContent = `⚠️ ${e.message}`;
  } finally {
    $('start').disabled = false;
  }
};

$('apply').onclick = () => {
  try {
    cfg = JSON.parse($('config').value);
    if (last) render();
  } catch (e) {
    $('verdict').textContent = `Cấu hình lỗi: ${e.message}`;
  }
};
