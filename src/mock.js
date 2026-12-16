// 4 case × 2 chế độ, khớp bảng nghiệm thu. Chọn case qua URL: ?mock=1 … ?mock=4
// Mã lý do là mã thật của API 1 (20 = chụp từ màn hình, 33 = faceswap).
const ok = { name: 'api1', passed: true, code: null };
const illumOk = { name: 'illumination', passed: true, code: null };
const pad = { name: 'api1', passed: false, code: 20 };
const swap = { name: 'api1', passed: false, code: 33 };
const illumFail = { name: 'illumination', passed: false, code: 'ILLUMINATION_MISMATCH' };
const obs = ['VIRTUAL_CAMERA_LABEL', 'NO_CAMERA_CONTROLS'];

const CASES = {
  1: { current: [ok], new: [ok, illumOk], signals: [] },          // người thật
  2: { current: [pad], new: [pad, illumOk], signals: [] },        // giơ điện thoại
  3: { current: [swap], new: [swap, illumOk], signals: obs },     // faceswap qua OBS
  4: { current: [ok], new: [ok, illumFail], signals: obs },       // video thật qua OBS
};

export function run(mode) {
  const c = CASES[new URLSearchParams(location.search).get('mock')] ?? CASES[1];
  return Promise.resolve({
    raw: { checks: c[mode], durationMs: 1800 },
    signals: mode === 'new' ? c.signals : [],
  });
}
