# CloudFront trước nginx + docker compose

```
trình duyệt → CloudFront (vote-app.tsp.com.vn) → nginx (origin-vote-app.tsp.com.vn) → app 192.168.10.65:3001
```

Distribution `vote-app`, ID `E3QRA0KE9W1GBD`, `d2w9z4otsw3zdr.cloudfront.net`, gói Free.
DNS của `tsp.com.vn` quản lý ở Trí Lực (`ns1.triluc.vn`), không nằm trên AWS.

## Cache (do `server.js` đặt)

| Đường dẫn | Cache-Control | CDN | Trình duyệt |
|---|---|---|---|
| `/assets/{img,models,js/vendor}/*` | `public, max-age=3600, s-maxage=86400` | 1 ngày | 1 giờ |
| `/assets/*` còn lại | `public, max-age=0, s-maxage=86400` | 1 ngày | hỏi lại mỗi lần (ETag) |
| `/api/act-img/*?v=…` | `public, max-age=86400, immutable` | 1 ngày | 1 ngày |
| HTML | `no-cache` | không | hỏi lại mỗi lần |
| API còn lại | `no-store` | không | không |

## Origin

1. DNS: `origin-vote-app.tsp.com.vn` trỏ về máy nginx. Trước khi chuyển DNS, cấp một chứng chỉ gồm cả hai tên để trang đang chạy không bị lỗi:

   ```sh
   certbot certonly --nginx --cert-name origin-vote-app.tsp.com.vn -d origin-vote-app.tsp.com.vn -d vote-app.tsp.com.vn
   ```

2. Cấu hình nginx theo `deploy/nginx.conf`, rồi `nginx -t && systemctl reload nginx`.
3. Máy app: đặt biến `BIND_IP` (IP nội bộ), `APP_PORT` (cổng ngoài, mặc định 3000) và `ADMIN_PIN` (không dùng giá trị mặc định) cho docker compose, rồi `docker compose up -d`.

## CloudFront

- Chứng chỉ cho `vote-app.tsp.com.vn` tạo trong ACM ở **us-east-1**, xác thực bằng DNS; giữ bản ghi CNAME xác thực để ACM tự gia hạn.
- Alternate domain name: `vote-app.tsp.com.vn`.
- Origin: `origin-vote-app.tsp.com.vn`, **HTTPS only**.

| Behavior | Cache policy | Origin request policy | Methods |
|---|---|---|---|
| `/assets/*` | `UseOriginCacheControlHeaders-QueryStrings` | không | GET, HEAD |
| `/api/act-img/*` | `UseOriginCacheControlHeaders-QueryStrings` | không | GET, HEAD |
| Default `*` | `CachingDisabled` | `AllViewer` | tất cả (có POST) |

Mọi behavior: Viewer protocol policy = **Redirect HTTP to HTTPS**, Compress = Yes.

`AllViewer` chuyển query string và `x-admin-pin` về origin; thiếu nó thì trang admin báo sai PIN.

### WAF

Core protections chặn body lớn hơn 8 KB, nên admin tải ảnh tiết mục bị `403`. Trong web ACL `CreatedByCloudFront-…` (dùng WAF console mới, phạm vi CloudFront): rule group `AWSManagedRulesCommonRuleSet` → rule `SizeRestrictions_BODY` → đổi action thành **Count**.

Không bật rate limiting: mọi người trong sự kiện dùng chung một IP Wi-Fi.

## DNS

Bản ghi `vote-app`: `CNAME d2w9z4otsw3zdr.cloudfront.net`. Quay về server trực tiếp: đổi lại `A 115.79.214.242`.

Khi không cần quay về nữa (sau sự kiện), cấp lại chứng chỉ chỉ với tên origin, vì Let's Encrypt khó gia hạn tên đã trỏ sang CloudFront, và bỏ tên `cloudfront.net` khỏi `server_name`:

```sh
certbot certonly --nginx --cert-name origin-vote-app.tsp.com.vn -d origin-vote-app.tsp.com.vn
```

## Mỗi lần deploy

```sh
git pull && docker compose restart vote
aws cloudfront create-invalidation --distribution-id E3QRA0KE9W1GBD --paths "/assets/*"
```

Không có AWS CLI thì vào distribution → **Invalidations** → **Create invalidation** → `/assets/*`. Bỏ bước này thì CDN còn phát JS/CSS cũ tối đa 1 ngày.

## Kiểm tra

```sh
curl -sI https://vote-app.tsp.com.vn/assets/js/mobile.js   # lần 2: x-cache: Hit from cloudfront
curl -sI https://vote-app.tsp.com.vn/api/status            # x-cache: Miss from cloudfront
```
