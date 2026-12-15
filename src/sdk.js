// Adapter: gói SDK thật/giả về cùng một dạng { raw: { checks, durationMs }, signals }
import * as mock from './mock.js';

export const MOCK = new URLSearchParams(location.search).has('mock');

// TODO: điền khi có từ NamNH (API 1) và ManTD (API 2)
const ENV = { baseURL: '', endpoint: '/ekyc/check-selfie-validation', api2: '', apiKey: '' };

// init → onEnd → start, trả về Promise của result
const runSdk = (sdk, config) => new Promise(resolve => {
  sdk.init(config);
  sdk.onEnd(resolve);
  sdk.start();
});

export async function runCurrent({ deviceId, container }) {
  if (MOCK) return mock.run('current');
  const t0 = performance.now();
  const res = await runSdk(window.OldFaceSDK, { // TODO: tên global thật
    baseURL: ENV.baseURL, endpoint: ENV.endpoint, apiKey: ENV.apiKey, deviceId, container,
  });
  const checks = [{ name: 'api1', passed: res.status === 'success', code: res.reasonCode }];
  return { raw: { checks, durationMs: performance.now() - t0 }, signals: [] };
}

export async function runNew({ deviceId, container }) {
  if (MOCK) return mock.run('new');
  const sessionId = crypto.randomUUID();
  const insight = window.InsightSDK; // TODO: tên global thật
  insight.init({ sessionId });
  insight.start();
  const t0 = performance.now();
  const res = await runSdk(window.NewFaceSDK, {
    apiURL: ENV.api2, apiKey: ENV.apiKey, deviceId, sessionId, container,
    onCameraReady: ({ track }) => insight.attachTrack(track), // contract chốt với Nam
  });
  const signals = await insight.getSignals(); // mảng mã tín hiệu, vd ['VIRTUAL_CAMERA_LABEL']
  // res.checks: [{ name: 'api1' | 'illumination', passed, code }] — theo response API 2
  return { raw: { sessionId, checks: res.checks, durationMs: performance.now() - t0 }, signals };
}
