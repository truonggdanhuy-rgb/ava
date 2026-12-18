# Ava

Xưởng tạo nhân vật 3D (React + Three.js + Vite).

## Chạy local
```bash
bun install
bun run dev
```

## Deploy
Mỗi lần push lên nhánh `main`, GitHub Actions (`.github/workflows/deploy.yml`) tự build và đưa lên GitHub Pages.

## Thư mục
- `src/` – mã nguồn app
- `public/assets/packs/` – gói nhạc đã mã hóa `.avapack` (xem `AGENTS.md`)
- `scripts/pack-audio.mjs` – công cụ đóng gói nhạc `.mp3` -> `.avapack` và xóa file gốc
- `reference-art/` – ảnh tham khảo (KHÔNG đưa vào bản build)

