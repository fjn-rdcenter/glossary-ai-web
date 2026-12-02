# Deploy frontend

Mỗi môi trường có image riêng, vì Next.js ghi các giá trị build vào bundle. Image không dùng `latest`: server chạy đúng tag ghi trong `GLOSSARYAI_WEBAPP_TAG_VERSION` của `.env`.

| | Image | Port | `COMPOSE_FILE` |
|---|---|---|---|
| staging | `glossary-ai-web-staging:<tag>` | 23000 | `compose.yml:compose.staging.yml` |
| prod | `glossary-ai-web-prod:<tag>` | 13000 | `compose.yml:compose.prod.yml` |

Mọi cấu hình nằm trong một file `.env`, mẫu ở `.env.example`. Mọi key bắt đầu bằng `GLOSSARYAI_WEBAPP_`, trừ `COMPOSE_FILE` và `COMPOSE_PROJECT_NAME` (Compose chỉ đọc đúng hai tên này).

## Build (máy build)

1. Sửa các giá trị build trong `.env` của repo cho đúng môi trường sắp build: `GLOSSARYAI_WEBAPP_API_BASE_URL`, `_NEW_SITE_URL`, `_REDIRECT_HOSTS`, `_USE_LEGACY_EXTRACTION_MEDIA`, `_MEDIA_BASE_URL`. Giá trị của staging và prod ghi trong `.env.example`.
2. Chạy:
   ```bash
   git status                                     # phải sạch
   deploy/build_release.sh staging 0.0.01         # hoặc prod
   ```

- Script in ra các giá trị build trước khi build. Kết quả nằm ở `~/glossary-ai-release/web/<môi-trường>/<tag>/`, và `build.env` trong đó ghi lại các giá trị đã dùng.
- Sửa các giá trị build trên server không có tác dụng: muốn đổi thì phải build lại.
- Proxy dùng lúc build lấy từ `GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING` trong `.env`.
- Prod build lại một tag đã có trên staging thì phải build từ cùng commit, script sẽ kiểm tra.

## Deploy (server)

Copy cả thư mục release vào `<thư-mục-web>/releases/<tag>/`, rồi chạy:

```bash
cd <thư-mục-web>
releases/<tag>/deploy.sh
```

Script kiểm tra trước, rồi cho xem những gì sẽ đổi, gồm cả giá trị build có trong image. Xem kỹ phần này rồi mới trả lời `y/N`. Sau đó nó backup `.env` và file compose vào `backups/`, chạy `docker compose up -d` và chờ web healthy.

**Lần đầu:**

1. Tạo thư mục riêng cho web, không dùng chung với thư mục backend.
2. Tạo `.env`: chép `.env` cũ của web vào, hoặc `cp releases/<tag>/env.example .env`.
3. Đặt `COMPOSE_FILE` và `COMPOSE_PROJECT_NAME` theo môi trường, và `GLOSSARYAI_WEBAPP_MEDIA_STORAGE` (giá trị `MEDIA_STORAGE` cũ). Các key cũ không có tiền tố không còn được đọc.

Nếu container cũ (`glossary-ai-web-staging` hoặc `glossary-ai-web`) còn giữ port, script sẽ dừng nó nhưng không xóa. Muốn quay lại thì chạy `docker compose stop web && docker start <container-cũ>`.

## Đổi `.env`

```bash
docker compose up -d --force-recreate web      # restart không đọc lại .env
```

## Rollback

```bash
releases/<tag-cũ>/deploy.sh
```

## Lỗi khi build: `failed to fetch anonymous token ... Forbidden`

Chạy `docker pull node:20.12.2-alpine3.19`, rồi build lại.
