# KLP-Demo

App demo trả lời câu hỏi "RASP + PAD Level 2 đã đủ chưa?".
Trái là màn hình người dùng, phải là bảng rủi ro (mô phỏng phần server ra quyết định).

## Chạy

Cần **hai** dev server:

```sh
# 1. oldFaceSDK — repo ekyc-web-sdk, branch kawi-demo
cd ekyc-web-sdk/ekyc-tiktok-frontend
npm install --legacy-peer-deps
npx vite build          # một lần, để asset MediaPipe ở /dist/libs/ phân giải được
npx vite --port 5173

# 2. app demo (repo này)
npm install
npx vite --port 5174
```

Mở <http://localhost:5174>.

## Tham số URL

| Tham số | Mặc định | Ý nghĩa |
|---|---|---|
| `?sdkUrl=` | `http://localhost:5173` | gốc của oldFaceSDK |
| `?api1=` | `http://192.168.1.197:32080` | OCR service (API 1). Cần VPN nếu ở ngoài văn phòng |
| `?mock=1..4` | – | chạy 4 case của bảng nghiệm thu, không gọi SDK thật |

## Cách nối với oldFaceSDK

SDK là một app full-page, không phải thư viện UMD, nên app demo nhúng bằng `<iframe>`:

```
{sdkUrl}/?flow=selfie&demo=true&selfieApi=ocr&baseUrl={api1}&parentOrigin={origin}&deviceId={deviceId}
```

- `flow=selfie` — vào thẳng màn selfie, bỏ bước chụp giấy tờ
- `demo=true` — SDK không tự redirect, và bắn kết quả ra trang cha
- `selfieApi=ocr` — gọi thẳng API 1, không qua gateway (không cần token)
- `deviceId` — chọn camera (camera thật hoặc OBS) mà không phải vào cài đặt trình duyệt

SDK gửi về bằng `postMessage`:

```js
{ source: 'kalapa-ekyc', type: 'result', payload: { passed, code, message, raw } }
```

`code` là `0` khi đạt, là mã lý do của API 1 khi trượt (`20` chụp từ màn hình, `33` faceswap),
hoặc chuỗi `HTTP_4xx` / `NETWORK_ERROR` / `CLIENT_ERROR` khi lỗi kỹ thuật.

## Trạng thái

- Chế độ **Hiện tại** — đã nối với SDK thật.
- Chế độ **Mới** — chờ D2 (newFaceSDK), D3 (API 2 illumination), D4 (Insight web SDK).
  Hiện xem trước bằng `?mock=`.
