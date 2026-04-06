# Schema & dữ liệu (`@manga/db`)

Các thay đổi schema gần đây (tham chiếu khi migrate tay trên MongoDB):

## Page

- **`pageIndex`**: nguồn crawl và API studio dùng `pageIndex`. Tài liệu cũ chỉ có `index` vẫn đọc được (API sort có fallback).
- **`lastCrawledAt`**: optional; thêm bằng crawl hoặc upload studio.

## Chapter

- **`url`**: unique sparse — chapter từ crawl có URL; studio có thể không có.
- **`sourceUpdatedLabel`**: chuỗi từ site (vd. “2 ngày trước”).
- **`lastCrawledAt`**: thời điểm crawl/sync gần nhất.

## Manga

- **`lastCrawledAt`**: cập nhật khi crawl manga hoặc khi studio sửa manga.

Không có migration tự động trong repo: dùng Mongo shell / Compass để đổi tên field hoặc backfill nếu cần (ví dụ copy `index` → `pageIndex`).
