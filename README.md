# Nihongo Flashcard

Ứng dụng flashcard học tiếng Nhật (Next.js 16, React 19, Tailwind 4). Toàn bộ tiến độ lưu trong `localStorage` của trình duyệt.

## Chạy dự án

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # property-based test (Vitest + fast-check)
npm run lint
npm run build
```

## Các trang

| Đường dẫn | Chức năng |
| --- | --- |
| `/` | Học từ vựng theo từng bài |
| `/review` | Học/test nhiều bài cùng lúc |
| `/alphabet` | Hiragana, Katakana, âm ghép |
| `/srs` | Ôn tập ngắt quãng: các từ đến hạn hôm nay, hoặc học thêm từ mới |
| `/quiz` | Kiểm tra: trắc nghiệm Nhật→Việt, Việt→Nhật, hoặc gõ cách đọc |
| `/stats` | Thống kê tiến độ, chuỗi ngày học, sao lưu/khôi phục tiến độ |

Mỗi thẻ có nút 🔊 phát âm bằng giọng tiếng Nhật của trình duyệt.

Phím tắt khi học: `D`/`6` đã thuộc, `A`/`4` chưa thuộc, `Space` lật thẻ, `Q`/`7` quay lại,
`R`/`9` xáo trộn, `S`/`5` đổi chiều Nhật↔Việt, `F`/`+` ẩn/hiện Hiragana, `V` phát âm.
Ở trang Ôn tập: `1`–`4` = Quên / Khó / Nhớ / Dễ.

## Cấu trúc

- `src/data/` — dữ liệu bài học. Thêm bài mới: khai báo mảng `Flashcard[]` trong `flashcard.ts` và thêm vào `comon.ts`.
  `src/data/data.test.ts` kiểm tra dữ liệu (id trùng, thiếu nghĩa/cách đọc…).
- `src/lib/` — logic thuần, không phụ thuộc React, đều có property test:
  - `studySession.ts` phiên học (đánh dấu, quay lại, xáo trộn, học lại)
  - `srs.ts`, `progress.ts` lịch ôn tập (SM-2 rút gọn), tiến độ, chuỗi ngày, backup
  - `quiz.ts` tạo câu hỏi và chấm đáp án gõ
  - `chapters.ts`, `storage.ts`, `shortcuts.ts`, `speech.ts`
- `src/ui/study/` — màn hình flashcard dùng chung cho `/`, `/review`, `/alphabet`, `/srs`.
- `src/ui/{quiz,srs,stats}/`, `src/ui/common/` — các trang mới và thành phần dùng chung.
