# Nihongo Flashcard

Ứng dụng học tiếng Nhật (Next.js 16, React 19, Tailwind 4): flashcard, lặp lại ngắt quãng, Kanji, bộ thủ, JLPT N5–N1,
tra cứu, luyện nghe và luyện viết. Toàn bộ tiến độ lưu trong `localStorage` của trình duyệt; cài được như ứng dụng (PWA)
và dùng được khi mất mạng với những trang, dữ liệu đã mở.

## Chạy dự án

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # property-based test (Vitest + fast-check) và kiểm tra dữ liệu
npm run lint
npm run build
```

## Các trang

| Đường dẫn | Chức năng |
| --- | --- |
| `/` | Trang chủ: mục tiêu mỗi ngày, chuỗi ngày học, thẻ đến hạn, học tiếp bộ thẻ gần nhất |
| `/flashcard` | **Mọi chế độ học trong một chỗ.** Chọn bộ thẻ (giáo trình nhiều bài, bảng chữ cái, JLPT N5–N1, Kanji, thẻ đến hạn, sổ từ khó) và chế độ: Lật thẻ, Ôn SRS, Trắc nghiệm, Gõ đáp án, Nghe, Viết Kanji. Đường dẫn dạng `/flashcard?deck=lesson:1,2&mode=quiz` chia sẻ được |
| `/grammar` | Bưu thiếp ngữ pháp N5 và N4: mỗi tấm một mẫu câu kèm hội thoại ngắn, nghe cả đoạn hoặc từng câu (hai giọng), mẫu ngữ pháp được tô màu, ẩn/hiện nghĩa tiếng Việt, chế độ luyện nghe che chữ, đóng dấu "済" khi đã thuộc, album theo cấp độ. Nội dung tự soạn trong `src/data/grammar.ts` |
| `/kanji` | 2.400+ Kanji: âm Hán Việt, On/Kun, nghĩa, số nét, thứ tự nét (hoạt hình), tập viết, các từ chứa chữ đó |
| `/radicals` | 214 bộ thủ Khang Hy theo số nét, tên Hán Việt, nghĩa và các Kanji thuộc bộ |
| `/search` | Tra từ trong giáo trình + JLPT và Kanji bằng Kanji, kana, romaji (tự đổi `taberu` → たべる) hoặc tiếng Việt |
| `/stats` | Thống kê, hoạt động 28 ngày, cài đặt (mục tiêu, giao diện sáng/tối, tự phát âm), sao lưu/khôi phục |

Các đường dẫn cũ `/review`, `/alphabet`, `/srs`, `/quiz` tự chuyển sang `/flashcard`.

Mặt sau thẻ có câu ví dụ (Tatoeba) và các chữ Kanji của từ (bấm để xem chi tiết). Trên điện thoại, vuốt phải = đã thuộc,
vuốt trái = chưa thuộc. Từ nào quên nhiều lần tự vào **Sổ từ khó**.

Phím tắt khi học: `D`/`6` đã thuộc, `A`/`4` chưa thuộc, `Space` lật thẻ, `Q`/`7` quay lại,
`R`/`9` xáo trộn, `S`/`5` đổi chiều Nhật↔Việt, `F`/`+` ẩn/hiện Hiragana, `V` phát âm.
Ở chế độ Ôn SRS: `1`–`4` = Quên / Khó / Nhớ / Dễ. Trắc nghiệm và Nghe: `1`–`4` chọn đáp án, `Enter` câu tiếp.

## Cấu trúc

- `src/data/` — dữ liệu bài học. Thêm bài mới: khai báo mảng `Flashcard[]` trong `flashcard.ts` và thêm vào `comon.ts`.
  `data.test.ts` kiểm tra dữ liệu bài học, `publicData.test.ts` kiểm tra dữ liệu sinh ra trong `public/data`.
- `src/lib/` — logic thuần, không phụ thuộc React, đều có property test:
  - `studySession.ts` phiên học (đánh dấu, quay lại, xáo trộn, học lại)
  - `srs.ts`, `progress.ts` lịch ôn tập (SM-2 rút gọn), hàng đợi SRS, sổ từ khó, chuỗi ngày, backup
  - `quiz.ts` tạo câu hỏi và chấm đáp án gõ
  - `decks.ts` mô tả bộ thẻ (`lesson:1,2`, `jlpt:5`, `kanji:lesson`, `due`, `hard`) và tạo thẻ từ dữ liệu JLPT/Kanji
  - `dataClient.ts` tải dữ liệu trong `public/` khi cần; `settings.ts` cài đặt
  - `chapters.ts`, `storage.ts`, `shortcuts.ts`, `speech.ts`
- `src/ui/shell/` khung ứng dụng (thanh bên, tab dưới trên điện thoại, giao diện sáng/tối)
- `src/ui/flashcard/` trung tâm Flashcard: chọn bộ thẻ, trắc nghiệm/nghe/gõ, luyện viết
- `src/ui/study/` thẻ lật 3D và phiên học; `src/ui/kanji/`, `src/ui/search/`, `src/ui/home/`, `src/ui/stats/` các trang còn lại
- `src/ui/common/` thành phần giao diện dùng chung (`ui.tsx`) và kho tiến độ/cài đặt dùng chung (`hooks.ts`)
- `public/sw.js` service worker cho chế độ offline

## Dữ liệu Kanji, JLPT, ví dụ

`public/data/*.json` và `public/strokes/*.json` được tạo bằng `scripts/build_data.py` từ các nguồn dưới đây
(tải về một thư mục rồi chạy `python scripts/build_data.py <thư-mục>`). Bản dịch tiếng Việt cho từ N5/N4 nằm trong
`scripts/data/jlpt-vi.tsv`, bảng 214 bộ thủ trong `scripts/data/radicals.tsv`; sửa ở đó rồi chạy lại script.

## Nguồn dữ liệu và giấy phép

- **KANJIDIC2** — © Electronic Dictionary Research and Development Group (EDRDG), giấy phép CC BY-SA 4.0,
  qua [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT): cách đọc On/Kun, nghĩa tiếng Anh, số nét, cấp JLPT.
- **Danh sách từ vựng JLPT** — Jonathan Waller, [tanos.co.uk](http://www.tanos.co.uk/jlpt/) (CC BY),
  qua [jamsinclair/open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) (MIT).
- **Câu ví dụ** — [Tatoeba](https://tatoeba.org), giấy phép CC BY 2.0 FR.
- **Thứ tự nét** — [AnimCJK](https://github.com/parsimonhi/animCJK), giấy phép Arphic Public License,
  qua [mnako/hanzi-writer-data-ja](https://github.com/mnako/hanzi-writer-data-ja); hiển thị bằng [Hanzi Writer](https://hanziwriter.org) (MIT).
- **Âm Hán Việt** — Unicode Unihan (`kVietnamese`, giấy phép Unicode), Hán Việt tự điển của Thiều Chửu (phạm vi công cộng)
  và danh sách phiên âm cộng đồng qua [ryanphung/chinese-hanviet-cognates](https://github.com/ryanphung/chinese-hanviet-cognates).
- Bảng 214 bộ thủ và bản dịch tiếng Việt từ vựng N5/N4 được biên soạn cho dự án này; có thể còn chỗ chưa chuẩn, mời góp ý.
