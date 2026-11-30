# Bot Elec AI v2.0 — Cloud Webhook (Vercel)

Gói triển khai độc lập cho **Bot Elec AI** trên Vercel Serverless (`Root Directory: scripts/zalo-bot/cloud`).

## Biến môi trường cần cấu hình (Vercel Environment Variables)
- `ZALO_BOT_TOKEN`: Token Bot Zalo từ Zalo Bot Platform
- `ZALO_WEBHOOK_SECRET`: Secret Token khớp với `secret_token` đã đăng ký qua `setWebhook`
- `GEMINI_API_KEY` (hoặc `VITE_GEMINI_KEY`): Khóa Gemini AI (hỗ trợ nhiều key cách nhau bằng dấu phẩy)
- `GROQ_API_KEY` (hoặc `VITE_GROQ_API_KEY`): Khóa Groq AI dự phòng
- `AGNES_API_KEY` (hoặc `VITE_AGNES_API_KEY`): Khóa Agnes AI dự phòng

## Endpoints
- `GET /`: Neural Cloud Command Center (100% SVG, Simulator đa lượt, RAG Knowledge Matrix)
- `GET /api/zalo-bot`: Kiểm tra trạng thái Webhook, phiên bản v2.0, số tài liệu RAG và AI Keys
- `POST /api/zalo-bot`: Nhận Webhook từ Zalo Bot Platform, giả lập (`action: "simulate"`), và tra cứu tri thức (`action: "search-kb"` / `"list-kb"`)
