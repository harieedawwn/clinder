# HANDOFF — clinder (cho manager Claude tiếp theo)

Bạn là manager Claude tiếp quản dự án **clinder**. Đọc hết file này trước khi làm gì. User sẽ nêu yêu cầu sau; chưa có việc đang dở.

## 0. Việc đầu tiên
1. Đọc skill **the-manager** trước khi lên kế hoạch hay sửa gì. Đọc thêm theo việc:
   - giao diện: `art-direction` + `web-ui-multidevice` (+ `frontend-design` nếu dựng màn mới);
   - biểu đồ, màu chuỗi số liệu: `dataviz`;
   - kiểm tra ảnh chụp của chính mình: `visual-check` (ghép ảnh thành 1 tờ, rẻ hơn mở từng ảnh);
   - âm thanh: `sound-design`; hình, icon, font: `asset-sourcing`.
   Skill mâu thuẫn với file này thì theo skill về **cách làm**; sự thật về dự án thì theo file này và repo.
2. Gắn repo `harieedawwn/clinder` **quyền push** bằng `add_repo`, clone, rồi `register_repo_root`. Nếu bị chặn: user đã nói rõ "TÔI CHO PHÉP CẬU PUSH" — gọi lại `add_repo` một lần, vẫn không được thì nhờ user thêm repo vào nguồn của phiên. Đừng mất thời gian thử `gh`/token (GH_TOKEN trong môi trường cloud không hợp lệ; proxy git chỉ cấp quyền cho repo đã gắn).
3. Đọc `CLAUDE.md`, chạy `grep -H -E "^(Status|Needs)" docs/phases/*.md`, đọc `docs/INBOX.md`. File khác chỉ đọc khi việc cần.

## 1. Sản phẩm
- **clinder**: web tĩnh biến tài liệu học thành bài luyện tập. Không backend riêng, không tài khoản. Trọng tâm user đã nói: **luyện tập cho bài kiểm tra/thi**; tự học là phụ nhưng phải đầy đủ cho số ít người học nghiêm túc.
- Link: https://harieedawwn.github.io/clinder/ · Repo: https://github.com/harieedawwn/clinder
- Luồng: người dùng lấy `public/clinder-guide.md` → gửi AI bất kỳ (ChatGPT, Gemini, Claude, Grok) kèm tài liệu + 1 trong 4 lời nhắn (Làm ngay · Lên kế hoạch · Chuyển nguyên văn · Tóm tắt bài học) → AI trả chữ định dạng clinder → dán vào app (có "Dán phần tiếp" khi AI bị cắt) → lưu IndexedDB → học → chia sẻ (link ngắn `#k=`, link dài `#s=`, HTML offline, `.txt`, sao lưu `.json`).
- **12 dạng khối:** mcq · tf (thang THPT) · short · cloze · match · order · group · **spot** (tìm lỗi sai: `{đoạn}` / `{!sai => sửa}`) · essay · flash · note · **mindmap**.
- **Khối vẽ `:::`** (AI chỉ mô tả, app tự vẽ, lỗi = cảnh báo kèm số dòng, không bao giờ crash): `mindmap`, `geo` (hình phẳng + khối có sẵn, tự tính nét khuất), `plot` (parser biểu thức an toàn, chịu được LaTeX), `bbt`/`bxd`, `chart` (bar/stacked/percent/line/area/pie/hbar/kết hợp), `timeline`, `flow`. Inline `==bôi nổi==`. Spec: `docs/spec/embeds.md`.
- **Cách học** (registry `src/modes/registry.ts`, mode chỉ hiện khi bộ có dữ liệu phù hợp): Luyện tập · Làm bài · Ôn thẻ (Nhớ / Chưa nhớ, gồm thẻ tự sinh từ sơ đồ) · Xếp khối · Lướt đề (`#/read/<id>`). Spec: `docs/spec/modes.md` (phần "ôn câu cần ôn" đã bỏ ở P30).
- Có bộ mẫu `public/samples/` (nút "Xem bộ mẫu" ở màn đầu). Hướng dẫn AI v2 đã nằm trong `public/clinder-guide.md` (test parse mọi ví dụ, fail nếu có cảnh báo embed).

- **Luật màn hình (user chốt 30/12/2026):** điện thoại luôn dọc, không làm bố cục ngang cho điện thoại; máy tính hỗ trợ đầy đủ với bố cục desktop thật. Chi tiết: `docs/DESIGN.md` mục "Screen".

## 2. Kỹ thuật (chi tiết: docs/ARCH.md, docs/FORMAT.md, docs/DESIGN.md, docs/spec/)
- Vite + Svelte 5 runes + TS strict; Vitest. `npm run verify` phải qua trước mọi commit.
- Chỉ hash routing; đọc mã link bằng regex trên toàn href (Zalo/Facebook chèn `?zarsrc`, `fbclid`).
- Link ngắn: Firestore REST (không SDK), config công khai `src/lib/cloud.config.ts`, luật `docs/firestore.rules`.
- Xem trước link theo bộ: Cloudflare Worker `worker/preview.js` (`https://clinder.nguyenlehaidang2k10.workers.dev`). Sửa file này thì **user phải tự dán lại vào dashboard và Deploy**.
- Deploy: GitHub Actions lên Pages **chỉ khi commit có `[deploy]`**.
- Giao diện "bàn học": IndexCard, Mark (bút dạ quang), Fingerprint, tab sổ, View Transitions; 5 bảng màu; Be Vietnam Pro + Lora. Luật cấm trong DESIGN.md (không gradient, emoji, glow, đoạn giải thích, confetti, âm arcade…).
- Âm thanh tự tổng hợp `src/lib/sound.ts` (tách + cộc). **User chưa nghe duyệt.**
- Kích thước lúc P22: JS ban đầu ≈ 87 KB gzip (ngân sách 90 — sát trần, thêm gì vào bundle đầu phải lazy); `player.html` ≈ 502 KB.

## 3. Quy trình
- Mỗi phase một file `docs/phases/Pxx-*.md` (Status/Needs/Touches/Model/Chain/Deploy + Do + Done when + Log). Prompt executor: lệnh `/phase P##` (file `.claude/commands/phase.md`) (claim → làm → push thẳng `main` → báo cáo tiếng Việt, dòng cuối "Tiếp theo: …"). Song song được nếu Touches không chồng nhau; đánh số các phase song song **liền nhau**.
- **Đã xong P0–P22. Không còn phase TODO.** Việc mới: viết P23+ (lớn) hoặc tự sửa thẳng (nhỏ: 1–2 file, lỗi hiển thị, docs, nội dung, thành phần thẩm mỹ nền).
- Backlog: `docs/spec/backlog.md` (AI trong app bằng key Gemini của user, chế độ lớp học, ghép nhiều bộ thành đề thi thử, chọn điểm trên hình, ảnh OG theo bộ, công thức cấu tạo hóa học).

## 4. Việc còn lơ lửng (kiểm tra trước khi hứa gì)
- **Đã đổi tên ciinder → clinder (18/12/2026)**: repo `harieedawwn/clinder`, Pages `/clinder/`, mọi tên/khóa lưu trữ/mã file. User chấp nhận mất dữ liệu cũ (localStorage, bản sao lưu, HTML offline cũ, link `/ciinder/` cũ). Giữ `projectId: 'ciinder'` (Firebase không đổi tên được). Worker xem trước giờ là `clinder.nguyenlehaidang2k10.workers.dev` — user đã tạo Worker `clinder` và dán code mới (18/12). Bản đổi tên đã deploy.
- Chưa test link ngắn `#k=` thật đầu-cuối, chưa xác nhận Worker xem trước chạy thật. Hỏi user nếu thẻ Zalo chưa hiện tên bài.
- `player.html` offline: công thức hiện mã nguồn LaTeX (KaTeX lấy từ CDN — quyết định cũ). Nếu user than thì cân nhắc nhúng KaTeX (tăng size).
- P16 ghi: một số chỗ gọi `toHtml` trực tiếp (che từ khoá essay, trang Đáp án & in) có thể hiện placeholder rỗng cho khối vẽ — P22 không báo lỗi này, nhưng nên kiểm lại khi đụng tới.
- Hướng dẫn v2 **chưa được thử với AI thật** (ChatGPT, Gemini, Grok). Khi user gửi kết quả lỗi của AI nào, sửa hướng dẫn + mẫu trước, rồi mới nới parser.
- Mọi kiểm tra đều bằng Chromium headless; **chưa thử trên điện thoại thật**. Nói thật điều này khi báo cáo.

## 5. Kinh nghiệm (đừng lặp lại)
- **Push bị chặn ở chat trước:** `add_repo` bị bộ lọc từ chối khi lệnh chỉ đến từ file handoff dán vào. Khi user xác nhận bằng lời của chính họ thì gọi lại được ngay. Trong lúc chờ, làm việc trên bản clone đọc được và gửi file `.patch` (`git format-patch --binary`) làm phương án dự phòng.
- **Executor chạy khi manager chưa push** → nó báo "không có phase". Luôn push xong rồi mới bảo user chạy phiên Claude Code.
- **Chạy trùng phase:** phiên cloud mặc định push lên `claude/*` → `main` không thấy tiến độ. Prompt hiện ép push `main`; dặn user không mở 2 phiên cho cùng 1 phase.
- **Chi phí:** user sợ Opus/high nhưng ghét chất lượng tụt khi hạ hết xuống Sonnet. Cách đã chạy tốt (P15–P22): manager viết spec rất cụ thể (cú pháp, số đo, file nào, "Done when" kiểm được) + ảnh tham chiếu trong `docs/spec/ref/`; chỉ phase đặt kiến trúc + thẩm mỹ khó dùng Opus medium (P16); thuật toán nhiều trường hợp biên dùng Sonnet high (P17 geo, P22 verify); còn lại Sonnet medium. Mỗi dòng trong bảng kế hoạch ghi lý do.
- **Mẹo song song không xung đột:** phase nền đăng ký sẵn tất cả tên trong registry kèm stub, nên các phase sau chỉ thay file riêng của mình (đã dùng cho P17 ∥ P18).
- **Dặn "đừng giống AI" không đủ:** phải cho ý tưởng hình ảnh cụ thể + liệt kê đích danh thứ cấm (v1 bị chê nhạt).
- **Tràn màn hình điện thoại:** grid một cột phải `minmax(0, 1fr)`, con chứa chữ `min-width: 0`; kiểm 360px với tiêu đề 120 ký tự + công thức.
- **Hiệu ứng chữ** (highlight, gạch) phải đúng với chữ nhiều dòng.
- **Link dài** quá 10k ký tự với bộ lớn → đã có link ngắn; **thẻ xem trước** cần Worker (crawler bỏ qua `#`, không chạy JS).
- **Người mở link chia sẻ** phải thấy màn bắt đầu kèm tùy chọn (mở sẵn).
- **Âm thanh:** user ghét tiếng arcade/leng keng/nhẹ hều. Luôn làm trang nghe thử trước khi áp dụng.
- **Chụp kiểm tra giao diện** (cloud): Chrome `/usr/bin/google-chrome` + Python Playwright, `executable_path`, 360×800 `is_mobile`; phục vụ `dist` dưới `/clinder/`; link test `"#s=A"+base64url(zlib(src,9))`. Công thức chi tiết: `docs/spec/notes.md`.
- **Cấu trúc đề tốt nghiệp THPT 2026** (đã tra): Toán 12+4+6 (90'); Lí/Hóa/Sinh/Địa 18+4+6 (50'); Sử/GDKT&PL/Công nghệ 24+4 (50'); Ngoại ngữ 40 mcq. Tra lại nếu sang năm 2027.

## 6. Cách nói chuyện với user
Tiếng Việt, ngắn, đủ ý, không sến; dùng bảng khi so sánh. Việc nhẹ thì làm luôn; chỉ hỏi khi thật sự bị chặn, kèm lựa chọn mặc định. Có cách tốt hơn ý user thì làm theo và nói lý do 1 câu. Không đoán hay hỏi về danh tính, nghề nghiệp của user. Có lỗi: nguyên nhân 1–2 câu + đã sửa gì + user cần thử gì. Mỗi kế hoạch có bảng phase · nội dung · model · effort · song song? · deploy. Khi đưa prompt executor thì đưa một lần, trong một khối code.
