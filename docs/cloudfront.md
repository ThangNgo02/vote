# CloudFront trước nginx + docker compose

```
trình duyệt → CloudFront (vote-app.tsp.com.vn) → nginx (origin-vote-app.tsp.com.vn) → app :3000
```

## Cache (do `server.js` đặt)

| Đường dẫn | Cache-Control | CDN | Trình duyệt |
|---|---|---|---|
| `/assets/{img,models,js/vendor}/*` | `public, max-age=3600, s-maxage=86400` | 1 ngày | 1 giờ |
| `/assets/*` còn lại | `public, max-age=0, s-maxage=86400` | 1 ngày | hỏi lại mỗi lần (ETag) |
| `/api/act-img/*?v=…` | `public, max-age=86400, immutable` | 1 ngày | 1 ngày |
| HTML | `no-cache` | không | hỏi lại mỗi lần |
| API còn lại | `no-store` | không | không |

## Chuẩn bị origin

1. DNS: `origin-vote-app.tsp.com.vn` trỏ về máy nginx. Trước khi chuyển DNS, cấp một chứng chỉ gồm cả hai tên để trang hiện tại không bị lỗi:

   ```sh
   certbot certonly --nginx --cert-name origin-vote-app.tsp.com.vn -d origin-vote-app.tsp.com.vn -d vote-app.tsp.com.vn
   ```

2. Thay `APP_PRIVATE_IP` trong `deploy/nginx.conf`, cài vào nginx, rồi `nginx -t && systemctl reload nginx`.
3. Máy app: đặt biến `BIND_IP` (IP nội bộ), `APP_PORT` (cổng ngoài, mặc định 3000) và `ADMIN_PIN` cho docker compose, rồi `docker compose up -d`. Cổng trong `deploy/nginx.conf` phải khớp `APP_PORT`.

## CloudFront

- Chứng chỉ cho `vote-app.tsp.com.vn` tạo trong ACM ở **us-east-1**; thêm tên này làm Alternate domain name.
- Origin: `origin-vote-app.tsp.com.vn`, **HTTPS only**.
- Price class: phải gồm châu Á (Price Class 200 hoặc All).
- Tạo một cache policy `vote-static`: TTL min 0, default 86400, max 31536000; query string **All**; header và cookie **None**; bật Gzip và Brotli.

| Behavior | Cache policy | Origin request policy | Methods |
|---|---|---|---|
| `/assets/*` | `vote-static` | không | GET, HEAD |
| `/api/act-img/*` | `vote-static` | không | GET, HEAD |
| Default `*` | `CachingDisabled` | `AllViewer` | tất cả (có POST) |

Mọi behavior: Viewer protocol policy = **Redirect HTTP to HTTPS**, Compress = Yes.

`AllViewer` chuyển cả `Host` và `x-admin-pin` về origin; thiếu nó thì trang admin báo sai PIN.

Cuối cùng trỏ DNS `vote-app.tsp.com.vn` (CNAME/ALIAS) về `dxxxx.cloudfront.net`.

Sau khi DNS đã sang CloudFront, Let's Encrypt không xác thực được `vote-app.tsp.com.vn` trên nginx nữa và việc gia hạn sẽ lỗi. Cấp lại chứng chỉ chỉ với tên origin, rồi xoá chứng chỉ cũ của `vote-app.tsp.com.vn` nếu còn:

```sh
certbot certonly --nginx --cert-name origin-vote-app.tsp.com.vn -d origin-vote-app.tsp.com.vn
```

## Mỗi lần deploy

```sh
git pull && docker compose restart vote
aws cloudfront create-invalidation --distribution-id DISTRIBUTION_ID --paths "/assets/*"
```

Bỏ bước invalidation thì CDN còn phát JS/CSS cũ tối đa 1 ngày.

## Kiểm tra

```sh
curl -sI https://vote-app.tsp.com.vn/assets/js/mobile.js   # lần 2: x-cache: Hit from cloudfront
curl -sI https://vote-app.tsp.com.vn/api/status            # x-cache: Miss from cloudfront
```
