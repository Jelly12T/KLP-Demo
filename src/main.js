import { aggregate } from './aggregate.js';
import { runCurrent, runNew } from './sdk.js';
import defaultCfg from './config.json';

const $ = id => document.getElementById(id);
let cfg = defaultCfg;
let last = null; // giữ result gốc để sửa cấu hình xong áp lại ngay (bước 7)
$('config').value = JSON.stringify(cfg, null, 2);

async function loadCameras() {
  // Chưa cấp quyền thì label rỗng → xin quyền 1 lần rồi tắt
  const s = await navigator.mediaDevices.getUserMedia({ video: true });
  s.getTracks().forEach(t => t.stop());
  const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  $('camera').innerHTML = cams.map(c => `<option value="${c.deviceId}">${c.label}</option>`).join('');
}
navigator.mediaDevices.addEventListener('devicechange', loadCameras); // bật OBS sau vẫn hiện
loadCameras();

function render() {
  const r = aggregate(last.raw, last.signals, cfg);
  const secs = (last.raw.durationMs / 1000).toFixed(1);
  $('verdict').textContent = r.passed
    ? `✅ Thành công${last.mode === 'new' ? ` (${secs}s)` : ''}`
    : '❌ Thất bại';

  const msg = code => (code ? cfg.messages[code] ?? code : '');
  const rows = [
    ...last.raw.checks.map(c => [c.name, c.passed ? 'Đạt' : 'Trượt', msg(c.code)]),
    ...r.signals.map(s => ['tín hiệu', `+${s.weight}`, msg(s.code)]),
  ];
  $('report').innerHTML = `
    <p>Chế độ: ${last.mode === 'new' ? 'Mới' : 'Hiện tại'} · Điểm rủi ro: ${r.score}
       ${r.overRisk ? ' (vượt ngưỡng)' : ''}</p>
    <table>
      <tr><th>Check</th><th>Kết quả</th><th>Lý do</th></tr>
      ${rows.map(row => `<tr>${row.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}
    </table>`;
}

$('start').onclick = async () => {
  $('verdict').textContent = '…';
  const mode = $('mode').value;
  const run = mode === 'new' ? runNew : runCurrent;
  last = { mode, ...(await run({ deviceId: $('camera').value, container: $('sdk-root') })) };
  render();
};

$('apply').onclick = () => {
  try {
    cfg = JSON.parse($('config').value);
    if (last) render();
  } catch (e) {
    $('verdict').textContent = `Cấu hình lỗi: ${e.message}`;
  }
};
