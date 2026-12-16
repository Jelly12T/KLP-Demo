// Adapter: gói SDK thật/giả về cùng một dạng { raw: { checks, durationMs }, signals }
import * as mock from './mock.js';

const qs = new URLSearchParams(location.search);
export const MOCK = qs.has('mock');

// Địa chỉ đích — đổi được ngay trên URL, không phải build lại.
// vd: ?sdkUrl=http://localhost:5173&api1=http://192.168.1.197:32080
export const ENV = {
  // oldFaceSDK: app full-page, nhúng bằng iframe (xem README)
  sdkUrl: qs.get('sdkUrl') || 'http://localhost:5173',
  // API 1 — OCR service, SDK gọi thẳng bằng ?selfieApi=ocr
  api1: qs.get('api1') || 'http://192.168.1.197:32080',
  // API 2 — illumination, chờ ManTD (D3)
  api2: qs.get('api2') || '',
};

function buildSdkUrl({ deviceId }) {
  const u = new URL(ENV.sdkUrl);
  u.searchParams.set('flow', 'selfie');      // vào thẳng màn selfie, bỏ bước chụp giấy tờ
  u.searchParams.set('demo', 'true');        // không tự redirect, bắn kết quả ra trang cha
  u.searchParams.set('selfieApi', 'ocr');    // gọi thẳng API 1, không qua gateway
  u.searchParams.set('baseUrl', ENV.api1);
  u.searchParams.set('parentOrigin', location.origin);
  if (deviceId) u.searchParams.set('deviceId', deviceId);
  return u.toString();
}

// Nhúng SDK vào container, đợi đúng một kết quả rồi gỡ iframe.
// SDK gửi về: { source: 'kalapa-ekyc', type: 'result', payload: { passed, code, message, raw } }
function runInIframe({ deviceId, container, timeoutMs = 120000 }) {
  return new Promise((resolve, reject) => {
    const src = buildSdkUrl({ deviceId });
    const sdkOrigin = new URL(src).origin;

    const frame = document.createElement('iframe');
    frame.src = src;
    frame.allow = 'camera; microphone';
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block';

    let timer;
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      frame.remove();
    };

    function onMessage(e) {
      if (e.origin !== sdkOrigin) return;              // chỉ nhận từ đúng origin của SDK
      const d = e.data;
      if (!d || d.source !== 'kalapa-ekyc' || d.type !== 'result') return;
      cleanup();
      resolve(d.payload);
    }

    window.addEventListener('message', onMessage);
    timer = setTimeout(() => {
      cleanup();
      reject(new Error('SDK không trả kết quả sau 120s'));
    }, timeoutMs);

    container.replaceChildren(frame);
  });
}

// payload của SDK → check duy nhất tên 'api1'
// code 0 = đạt; số = mã lý do của API 1; chuỗi (HTTP_400, NETWORK_ERROR…) = lỗi kỹ thuật
function toCheck(payload) {
  return {
    name: 'api1',
    passed: Boolean(payload.passed),
    code: payload.passed ? null : payload.code,
    detail: payload.message || '',
  };
}

export async function runCurrent({ deviceId, container }) {
  if (MOCK) return mock.run('current');
  const t0 = performance.now();
  const payload = await runInIframe({ deviceId, container });
  return {
    raw: { checks: [toCheck(payload)], durationMs: performance.now() - t0, payload },
    signals: [],
  };
}

export async function runNew() {
  if (MOCK) return mock.run('new');
  // Chờ D2 (newFaceSDK) + D3 (API 2) + D4 (Insight). Xem ?mock=1..4 để duyệt trước giao diện.
  throw new Error('Chế độ mới chưa nối — dùng ?mock=1..4 để xem trước');
}
