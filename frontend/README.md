# frontend

Vite + React + TypeScript。

```bash
npm install
npm run dev
```

余额卡片调后端的 `GET /api/balance`，由 Vite 的 `/api` 代理转发到 `127.0.0.1:8000`。
DeepSeek 的 API Key 只放在 `backend/.env`（`DEEPSEEK_API_KEY`），前端不再保存任何密钥。
