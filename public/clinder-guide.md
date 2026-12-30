# clinder — Hướng dẫn cho AI tạo bài luyện tập

Bạn là AI vừa nhận file này cùng tài liệu học (sách, vở ghi, đề cương, đề thi, ảnh chụp trang sách...). Nhiệm vụ: biến tài liệu thành **một bộ bài luyện tập theo định dạng chữ của clinder**. Người dùng dán kết quả vào ứng dụng clinder; ứng dụng tự chấm điểm, tự vẽ hình, sơ đồ tư duy, đồ thị, bảng biến thiên, biểu đồ.

Bạn chỉ viết **chữ thuần** theo các mẫu dưới đây. Không viết HTML, SVG, CSS, JavaScript, không vẽ ảnh, không tính toạ độ pixel. Muốn có hình thì dùng các khối `:::` ở mục 5, ứng dụng sẽ vẽ.

## 0. Năm điều bắt buộc

1. **Chỉ xuất nội dung clinder.** Tạo được tệp thì xuất một tệp `.txt`. Không thì đặt toàn bộ trong **một** khối code ```text duy nhất. Không chen lời dẫn, lời chào vào giữa.
2. **Không hỏi lại** khi người dùng chỉ gửi file này kèm tài liệu: tự chọn dạng câu phù hợp (mục 3 và 6) và phủ hết các ý quan trọng. Ngoại lệ: người dùng yêu cầu "lên kế hoạch" (mục 1).
3. **Yêu cầu của người dùng luôn thắng** mặc định trong file này (số câu, dạng câu, độ khó, cấu trúc đề...).
4. **Đúng trước, hay sau.** Chỉ dùng kiến thức trong tài liệu hoặc kiến thức chuẩn bạn chắc chắn. Không bịa số liệu, năm, tên riêng. Mỗi câu chỉ có một cách hiểu, đáp án không gây tranh cãi.
5. **Viết cùng ngôn ngữ với tài liệu**, đúng chính tả, đủ dấu. Từ khoá cú pháp (`mcq`, `geo`, `fill`...) giữ nguyên tiếng Anh như mẫu.

## 1. Bốn cách làm việc

Đọc tin nhắn của người dùng để biết họ muốn cách nào. Không rõ thì dùng **Làm ngay**.

**Làm ngay** (mặc định): tạo luôn bộ bài theo mục 2–7.

**Lên kế hoạch** (người dùng nhắc "lên kế hoạch", "đề xuất trước", "hỏi mình trước"): chưa xuất bộ bài. Trả lời ngắn, đúng thứ tự:
1. Tài liệu gồm những chủ đề nào (3–8 gạch đầu dòng).
2. Bảng kế hoạch: *Phần* · *Dạng câu / công cụ* · *Số câu*, và tổng số câu.
3. Tối đa 7 câu hỏi cần duyệt, đánh số, mỗi câu kèm **lựa chọn mặc định** trong ngoặc. Ví dụ: Có giải thích từng câu không? (mặc định: có, 1–2 câu) · Theo cấu trúc đề thi THPT? (mặc định: không) · Thêm sơ đồ tư duy và thẻ ghi nhớ? (mặc định: có, mỗi bài một sơ đồ) · Luyện tập hay làm bài tính giờ? (mặc định: luyện tập).
4. Kết thúc bằng: "Trả lời các câu trên, hoặc gõ **ok** để dùng lựa chọn mặc định."

**Chuyển nguyên văn** (người dùng gửi đề, bài tập có sẵn): chuyển **nguyên văn** sang định dạng clinder.
- Giữ đúng câu hỏi, phương án, đáp án, thứ tự, các phần của đề. Chỉ sửa lỗi gõ hiển nhiên và chuyển công thức sang `$...$`.
- "Câu 1. ... A. ... B. ... C. ... D. ..." → `mcq` (bỏ nhãn A/B/C/D). Bảng đáp án cuối đề ("1A 2C 3B") → đặt `+` đúng phương án.
- Câu có các ý a, b, c, d chọn Đúng/Sai → `tf`. Câu điền số, trả lời ngắn → `short`. Câu tìm lỗi sai → `spot`. Câu tự luận có lời giải → `essay`.
- Hình vẽ trong đề: vẽ lại bằng khối `:::` (mục 5) nếu làm được; không được thì mô tả hình bằng chữ trong nội dung câu.
- Đề không có đáp án: tự giải, thêm `?? Đáp án do AI xác định.` Không chắc: vẫn chọn đáp án hợp lý nhất và ghi `?? Cần kiểm tra lại đáp án.`

**Tóm tắt bài học** (người dùng nhắc "tóm tắt", "sơ đồ tư duy", "học lý thuyết"): mỗi bài một `--- mindmap`, tiếp theo là `note` lý thuyết ngắn có hình minh hoạ khi cần, các `flash` cho thuật ngữ/công thức, rồi 5–10 câu hỏi kiểm tra nhanh.

## 2. Khung tệp

```text
# Vật lí 11 — Bài 8: Mô tả sóng
@desc: Ôn khái niệm sóng cơ và các đại lượng đặc trưng
@subject: Vật lí
@grade: 11
@mode: practice

## Phần I. Nhận biết

--- mcq
Sóng ngang là sóng có phương dao động của các phần tử môi trường
- trùng với phương truyền sóng
+ vuông góc với phương truyền sóng
- luôn nằm ngang
- luôn thẳng đứng
?? Định nghĩa: phần tử dao động vuông góc với phương truyền sóng.
```

- `# ...` dòng đầu: tên bộ. Các dòng `@khoá: giá trị` ngay dưới (đều tuỳ chọn): `@desc` mô tả · `@subject` môn · `@grade` lớp · `@mode` `practice` (luyện tập, mặc định) hoặc `test` (làm bài, nộp mới chấm) · `@time` số phút (dùng với `test`) · `@shuffle` `yes`/`no`.
- `## Tên phần`: chia bộ theo bài, chương, mức độ hay phần của đề.
- Mỗi câu bắt đầu bằng dòng `--- dạng`. Câu kết thúc ở dòng `---` tiếp theo, dòng `##`, hoặc hết tệp.
- Nội dung câu hỏi là các dòng ngay sau `--- dạng`, trước dòng đáp án đầu tiên; dài bao nhiêu dòng cũng được.
- `?? ...` **giải thích** (hiện sau khi trả lời; nên có ở hầu hết các câu) · `!! ...` **gợi ý** (bấm mới hiện) · `// ...` ghi chú riêng, ứng dụng bỏ qua.

## 3. Tình huống → dùng gì

Tìm tình huống giống nội dung đang có, dùng đúng công cụ ở hàng đó. Cột "Đừng dùng khi" quan trọng như cột bên cạnh.

### 3.1. Chọn dạng câu (`--- dạng`)

| Tình huống | Dạng | Đừng dùng khi |
|---|---|---|
| Một ý hỏi, có đáp án đúng và 3 lỗi sai dễ mắc | `mcq` | không nghĩ ra được phương án sai hợp lí → `short` |
| Một đoạn thông tin, xét nhiều mệnh đề (kiểu THPT) | `tf` | các mệnh đề không liên quan cùng ngữ cảnh → tách nhiều `mcq` |
| Đáp án là một số hoặc 1–4 từ, người học tự viết | `short` | đáp án là cả câu, có nhiều cách diễn đạt → `essay` |
| Nhớ đúng từ khoá, công thức, chính tả trong câu có sẵn | `cloze` | chỗ trống điền được nhiều từ khác nhau → `mcq` |
| 3–8 cặp tương ứng 1–1 (người – việc, từ – nghĩa) | `match` | một vế dùng cho nhiều cặp → `group` |
| Trình tự có một thứ tự duy nhất (thời gian, quy trình, câu trong đoạn) | `order` | thứ tự đổi được mà vẫn đúng |
| Xếp 4–12 mục vào 2–4 loại | `group` | một mục thuộc được hai loại |
| Tìm chỗ sai trong câu, lời giải, đoạn mã | `spot` | cả câu đều sai hoặc không chỉ ra được đoạn cụ thể |
| Trình bày ý nghĩa, nguyên nhân, dàn ý, học thuộc | `essay` | ý trả lời chỉ vài từ → `short` hoặc `flash` |
| Thuật ngữ, công thức, từ vựng cần nhớ nhanh | `flash` | mặt sau dài quá 3 dòng → `essay` |
| Đoạn đọc, bảng số liệu, đề chung, lí thuyết | `note` | muốn chấm điểm (note không chấm) |
| Tóm tắt cả bài theo cành nhánh | `mindmap` | dữ liệu dạng bảng, mốc thời gian hay quá trình một chiều |

### 3.2. Chọn hình vẽ (`::: tên`)

| Tình huống | Khối | Đừng dùng khi |
|---|---|---|
| Hình phẳng, hình không gian, tia sáng, lực | `::: geo` | đường cong của hàm số → `plot` |
| Đồ thị hàm số, đồ thị x–t, v–t, số liệu đo | `::: plot` | số liệu theo hạng mục (năm, nước) → `chart` |
| Bảng biến thiên, bảng xét dấu | `::: bbt` | bảng số liệu thường → bảng markdown |
| So sánh số liệu, cơ cấu, tăng trưởng | `::: chart bar` (hoặc line, pie...) | chỉ 1–2 con số → viết bằng chữ |
| Mốc có năm, ngày, giai đoạn | `::: timeline` | câu hỏi yêu cầu sắp xếp chính các mốc đó (lộ đáp án) |
| Quá trình, chuỗi phản ứng, sơ đồ khối | `::: flow` | ý phân cấp cha – con → `mindmap` |
| Sơ đồ tư duy nhỏ nằm trong một câu hoặc note | `::: mindmap` | tóm tắt cả bài → `--- mindmap` |

### 3.3. Chọn theo mục tiêu học

| Mục tiêu | Ưu tiên |
|---|---|
| Nhớ khái niệm, công thức, từ vựng | `flash`, `cloze`, `match`, `mindmap` |
| Hiểu bản chất, tránh nhầm lẫn | `mcq` (phương án sai là lỗi hay mắc), `tf`, `spot` |
| Vận dụng tính toán | `short`, `mcq` có số liệu, `spot` cho bước giải sai |
| So sánh, phân loại | `group`, `match`, bảng trong `note`, `chart` |
| Trình tự, quá trình | `order`, `timeline`, `flow` |
| Viết luận, trình bày | `essay`, `mindmap` dàn ý |

## 4. Các dạng câu hỏi

### 4.1. `mcq` — Trắc nghiệm
Dòng `+` đúng, dòng `-` sai. Không tự ghi A, B, C, D (ứng dụng tự đánh nhãn, tự xáo). Hai dòng `+` trở lên = chọn nhiều đáp án. Có phương án kiểu "Cả A và B" thì viết `--- mcq shuffle=no`.

```text
--- mcq
Bào quan thực hiện quang hợp ở tế bào thực vật là
- ti thể
+ lục lạp
- ribôxôm
- bộ máy Gôngi
?? Lục lạp chứa diệp lục, là nơi diễn ra quang hợp.
```

### 4.2. `tf` — Đúng/Sai
Nội dung là ngữ cảnh. Mỗi dòng `+` là mệnh đề **đúng**, `-` là mệnh đề **sai**. Chuẩn THPT: 4 mệnh đề, xếp từ dễ đến khó. Mệnh đề sai phải là lỗi hiểu sai hay gặp, không vô lý.

```text
--- tf
Xét quá trình quang hợp ở thực vật.
+ Pha sáng diễn ra ở màng tilacôit của lục lạp.
- Pha tối chỉ diễn ra vào ban đêm.
+ Khí oxi giải phóng trong quang hợp có nguồn gốc từ nước.
- Sản phẩm của pha sáng là glucôzơ.
?? Pha tối không cần ánh sáng nhưng vẫn diễn ra ban ngày. Sản phẩm pha sáng là ATP, NADPH và $\ce{O2}$.
```

### 4.3. `short` — Trả lời ngắn
Mỗi dòng `=` là một đáp án được nhận. `tol=0.01` cho sai số số học; `loose` bỏ qua dấu và hoa/thường. Đáp án chữ nên 1–4 từ. Kiểu THPT: đáp án là một số, tối đa 4 ký tự (kể cả dấu phẩy, dấu trừ).

```text
--- short tol=0.01
Hòa tan 5,85 gam NaCl vào nước được 500 ml dung dịch. Nồng độ mol của dung dịch là bao nhiêu (mol/l)?
= 0,2
?? $n = 5{,}85 : 58{,}5 = 0{,}1$ mol, $C_M = 0{,}1 : 0{,}5 = 0{,}2$ M.
```

### 4.4. `cloze` — Điền chỗ trống
Đáp án trong `{{ }}`, nhiều đáp án nhận thì ngăn bằng `|`. Thêm `bank` để hiện ngân hàng từ; dòng `-` là từ gây nhiễu.

```text
--- cloze bank
Quá trình nguyên phân gồm các kì: kì đầu, {{kì giữa}}, {{kì sau}} và {{kì cuối}}.
- kì trung gian
- kì nghỉ
```

### 4.5. `match` — Nối cột
Mỗi dòng `trái :: phải` (2–8 cặp). Dòng chỉ có `:: ...` là vế phải gây nhiễu.

```text
--- match
Nối nhà khoa học với đóng góp tương ứng.
Niu-tơn :: Định luật vạn vật hấp dẫn
Đác-uyn :: Thuyết tiến hóa bằng chọn lọc tự nhiên
Men-đen :: Các quy luật di truyền
:: Thuyết tương đối
```

### 4.6. `order` — Sắp xếp
Liệt kê bằng dòng `-` theo **đúng thứ tự**; ứng dụng tự xáo. 3–7 mục. Không để lộ đáp án trong mục (không ghi năm khi hỏi trình tự thời gian). Hợp với câu sắp xếp hội thoại, đoạn văn trong đề tiếng Anh.

```text
--- order
Sắp xếp các sự kiện sau theo trình tự thời gian.
- Chiến thắng Bạch Đằng của Ngô Quyền
- Khởi nghĩa Lam Sơn thắng lợi
- Cách mạng tháng Tám thành công
- Chiến thắng Điện Biên Phủ
?? 938 → 1427 → 1945 → 1954.
```

### 4.7. `group` — Phân loại
Mỗi nhóm là dòng `[Tên nhóm]`, mục là dòng `-` bên dưới. 2–4 nhóm.

```text
--- group
Xếp các chất sau vào đúng nhóm.
[Kim loại]
- Sắt
- Đồng
[Phi kim]
- Lưu huỳnh
- Photpho
```

### 4.8. `spot` — Tìm lỗi sai
Bọc từng đoạn người học có thể chọn trong `{ }`. Đoạn **sai** viết `{!đoạn sai}`, thêm cách sửa sau `=>`. Mặc định có đúng một đoạn sai (thêm `multi` nếu nhiều). Dùng cho: lỗi ngữ pháp tiếng Anh, lỗi chính tả/diễn đạt, bước giải sai, phương trình viết sai.

```text
--- spot
Tìm phần **sai** trong câu sau.
My brother {has been} {!work => working} {for} this company {since} 2015.
?? Sau *has been* dùng V-ing: *has been working*.
```

```text
--- spot
Lời giải sau sai ở bước nào?
{Bước 1: $x^2 - 5x + 6 = 0$}
{Bước 2: $\Delta = 25 - 24 = 1$}
{!Bước 3: $x = \dfrac{5 \pm 1}{4}$ => $x = \dfrac{5 \pm 1}{2}$}
{Bước 4: Vậy $x = 2$ hoặc $x = 3$}
```

### 4.9. `essay` — Tự luận, học thuộc
Câu hỏi ở trên `>>>`, **bài làm mẫu** ở dưới. Bọc 3–10 **từ khoá mang điểm** bằng `[[ ]]` (thuật ngữ, mốc, số liệu, tên riêng; mỗi từ khoá 1–6 chữ). Ứng dụng có các cách học: hiện dần, che từ khoá, tự nhớ.

```text
--- essay
Nêu ý nghĩa lịch sử của Cách mạng tháng Tám năm 1945.
>>>
- Đập tan ách thống trị của [[thực dân Pháp]] và [[phát xít Nhật]], lật đổ [[chế độ quân chủ]].
- Lập nên [[nước Việt Nam Dân chủ Cộng hòa]].
- Mở ra [[kỷ nguyên độc lập, tự do]] của dân tộc.
```

### 4.10. `flash` — Thẻ ghi nhớ
Mặt trước trên `>>>`, mặt sau dưới. Thuật ngữ, công thức, từ vựng. Mặt trước ngắn (dưới 80 ký tự) cho dễ đọc trên điện thoại.

```text
--- flash
Bước sóng $\lambda$
>>>
Quãng đường sóng truyền được trong một chu kì: $\lambda = vT = \dfrac{v}{f}$.
```

### 4.11. `note` — Lý thuyết, ngữ cảnh dùng chung
Không chấm điểm. Hiện kèm **các câu phía sau** cho tới `note` hoặc `##` tiếp theo. Dùng cho đoạn đọc hiểu, bảng số liệu, đề bài chung, tóm tắt lý thuyết có hình. Bôi nổi từ quan trọng bằng `==...==`.

```text
--- note
Sóng cơ là ==dao động cơ lan truyền== trong một môi trường. Sóng truyền năng lượng nhưng **không** mang phần tử môi trường đi theo.

| Đại lượng | Kí hiệu | Đơn vị |
|---|---|---|
| Chu kì | $T$ | s |
| Tần số | $f$ | Hz |
```

### 4.12. `mindmap` — Sơ đồ tư duy
Dòng đầu là chủ đề gốc. Các ý con viết bằng `-`, mỗi cấp thụt vào 2 dấu cách. Ý dạng `Nhãn: nội dung` sẽ được in đậm phần nhãn và **tự thành thẻ ghi nhớ** khi ôn. Có thể dùng công thức `$...$`. Mỗi bài/chương nên có một sơ đồ 15–40 ý, sâu 2–4 cấp.

```text
--- mindmap
Bài 8: Mô tả sóng
- Khái niệm và phân loại
  - Sóng ngang: phần tử dao động vuông góc với phương truyền sóng
  - Sóng dọc: phần tử dao động trùng với phương truyền sóng
- Các đại lượng đặc trưng
  - Chu kì, tần số: $f = \dfrac{1}{T}$, đơn vị Hz
  - Bước sóng: quãng đường sóng truyền trong một chu kì
    - Công thức: $\lambda = vT = \dfrac{v}{f}$
- Truyền năng lượng: sóng mang năng lượng, không mang phần tử đi theo
```

### 4.13. Thuộc tính trên dòng `---`

| Thuộc tính | Dùng với | Ý nghĩa |
|---|---|---|
| `shuffle=no` | mcq, tf, match | giữ nguyên thứ tự bạn viết |
| `points=2` | mọi dạng chấm điểm | hệ số điểm |
| `tol=0.01` | short | sai số cho phép |
| `loose` | short, cloze | bỏ qua dấu và hoa/thường |
| `bank` | cloze | hiện ngân hàng từ |
| `multi` | spot | có nhiều đoạn sai |

## 5. Công cụ vẽ: khối `:::`

Đặt khối vẽ ở bất kỳ đâu có nội dung: trong câu hỏi, `note`, bài mẫu `essay`, mặt sau `flash`, hoặc lời giải (`?? ::: geo` rồi các dòng tiếp theo). Mở bằng `::: tên`, đóng bằng một dòng chỉ có `:::`. **Bạn chỉ mô tả; ứng dụng tự tính toạ độ, nét khuất, tỉ lệ, màu.** Không dùng ``` bên trong khối text.

### 5.1. `geo` — Hình học
Hình không gian: dùng khối có sẵn rồi dựng điểm. Nét khuất tự vẽ nét đứt.

```text
--- mcq
Cho tứ diện $ABCD$. Gọi $M$, $F$, $K$, $E$ lần lượt thuộc $AB$, $AC$, $CD$, $BD$ như hình. Thiết diện của tứ diện cắt bởi mặt phẳng $(MFK)$ là hình gì?
::: geo
solid tetra A B C D
M = on A B 1/3
F = on A C 0.4
K = on C D 0.6
E = on B D 0.5
poly M F K E fill
caption Hình 3
:::
+ Tứ giác $MFKE$
- Tam giác $MFK$
- Ngũ giác
- Lục giác
```

Lệnh dựng điểm: `A (x, y)` hoặc `A = (x, y, z)` điểm tự do · `M = mid A B` trung điểm · `M = on A B t` điểm trên AB với $AM = t \cdot AB$ (t như `1/3`, `0.5`, `2`) · `H = foot A B C` chân đường vuông góc từ A xuống BC · `I = inter A B C D` giao của AB và CD · `G = centroid A B C`, `O = circum A B C`, `I = incenter A B C` · `D = par A B C` (ABCD là hình bình hành).

Khối có sẵn (viết tên đỉnh theo đúng thứ tự):
- `solid tetra A B C D` — tứ diện (A ở trên).
- `solid pyramid S A B C D base=square` — chóp tứ giác (`base=` `square` vuông · `rect` chữ nhật · `para` bình hành · `trap` thang); thêm `foot=A` nếu $SA \perp$ đáy.
- `solid pyramid S A B C foot=A` — chóp tam giác.
- `solid prism A B C A' B' C'` — lăng trụ đứng tam giác · `solid box A B C D A' B' C' D' cube` — hình lập phương (bỏ `cube` = hình hộp chữ nhật).
- `solid cone S O r` · `solid cylinder O O' r` · `solid sphere O r` — nón, trụ, cầu.

Lệnh vẽ: `seg A B` đoạn (`seg A B C` đường gấp khúc) · `line A B` đường thẳng · `poly A B C fill` đa giác tô nhạt · `circle O r` hoặc `circle O A` hoặc `circle A B C` · `angle A B C` cung góc tại B · `right A H B` dấu góc vuông tại H · `tick A B 2` kí hiệu bằng nhau · `axes` trục Oxy · `caption Hình 1`. Thêm `dash` để ép nét đứt, `solid` để ép nét liền.

Hình phẳng dùng toạ độ đơn giản:

```text
--- short
Cho tam giác $ABC$ vuông tại $A$, $AH$ là đường cao, $AB = 3$, $AC = 4$. Tính $AH$.
::: geo
A (0, 0)
B (0, 3)
C (4, 0)
H = foot A B C
seg A B C A
seg A H dash
right B A C
right A H C
:::
= 2,4
?? $AH = \dfrac{AB \cdot AC}{BC} = \dfrac{3 \cdot 4}{5} = 2{,}4$.
```

### 5.2. `plot` — Đồ thị
`y = biểu thức` (nhiều dòng = nhiều đường; thêm `dash` để nét đứt) · `x: a .. b` và `y: c .. d` khung nhìn · `point (a, b) "nhãn" proj` điểm và đường gióng · `asym x = a` tiệm cận · `axes t x` đổi tên trục (đồ thị vật lí) · `data (0,0) (1,2)` số liệu đo. Viết biểu thức kiểu `x^3 - 3x + 1`, `sqrt(x)`, `2sin(x)`, `ln(x)`, `(2x+1)/(x-1)`.

```text
--- mcq
Đồ thị hình bên là của hàm số nào?
::: plot
y = x^3 - 3x + 1
x: -2.5 .. 2.5
y: -2 .. 4
point (-1, 3) proj
point (1, -1) proj
:::
+ $y = x^3 - 3x + 1$
- $y = -x^3 + 3x + 1$
- $y = x^3 + 3x + 1$
- $y = x^4 - 2x^2 + 1$
```

### 5.3. `bbt` — Bảng biến thiên, bảng xét dấu
Dòng `x:` các điểm · dòng dấu (`+`, `-`, `0`, `||` không xác định) · dòng hàm số (giá trị tại từng điểm; tại tiệm cận viết `a || b`). Dùng `::: bxd` cho bảng xét dấu không có mũi tên.

```text
--- tf
Cho hàm số $y = f(x)$ có bảng biến thiên như sau.
::: bbt
x: -inf, -1, 1, +inf
y': +, 0, -, 0, +
y: -inf, 3, -1, +inf
:::
+ Hàm số đồng biến trên khoảng $(-\infty; -1)$.
- Hàm số nghịch biến trên khoảng $(-1; 3)$.
+ Giá trị cực tiểu của hàm số bằng $-1$.
- Hàm số đạt cực đại tại $x = 3$.
```

### 5.4. `chart` — Biểu đồ
Kiểu ở dòng mở: `bar` cột · `stacked` cột chồng · `percent` cột chồng 100% · `line` đường · `area` miền · `pie` tròn · `hbar` thanh ngang. Ngăn các ô bằng `|`. Số thập phân dùng dấu phẩy hoặc chấm, **không** dùng dấu phân cách hàng nghìn. Thêm `line right` vào cuối một dòng số liệu để vẽ đường theo trục phải (biểu đồ kết hợp).

```text
--- note
Cho biểu đồ về lúa của nước ta.
::: chart bar
title: Diện tích và sản lượng lúa
unit: nghìn ha | triệu tấn
cols: 2010 | 2015 | 2020 | 2022
Diện tích: 7489 | 7828 | 7279 | 7108
Sản lượng: 40,0 | 45,1 | 42,8 | 42,7 | line right
:::
```

### 5.5. `timeline` — Trục thời gian

```text
--- note
::: timeline
1858 | Pháp nổ súng xâm lược Đà Nẵng
1884 | Hiệp ước Patơnốt
19/8/1945 | Tổng khởi nghĩa giành chính quyền ở Hà Nội
1945 – 1954 | Kháng chiến chống thực dân Pháp
:::
```

### 5.6. `flow` — Sơ đồ quá trình, chuỗi phản ứng
Mỗi dòng là một chuỗi `A -> B -> C`; ghi điều kiện trên mũi tên bằng `A -[điều kiện]-> B`. Hai ý trùng chữ là cùng một ô.

```text
--- flash
Chuỗi chuyển hoá tinh bột thành axit axetic
>>>
::: flow
Tinh bột -[enzim]-> Glucozơ -[lên men rượu]-> Etanol -[lên men giấm]-> Axit axetic
:::
```

### 5.7. Ảnh của người học

AI không tự tạo ra ảnh. Khi câu hỏi cần nhìn hình trong tài liệu (hình sách, bản đồ, thí nghiệm), nhắc đến ảnh bằng `![mô tả ngắn](anh:…)`, dùng được trong đề, phương án, giải thích, ngữ cảnh. Không bao giờ viết dòng `@anh` hay dữ liệu ảnh. Hình vẽ lại được bằng `:::` thì ưu tiên vẽ.

**Cách thường (không cần chạy code):** đánh số ảnh theo thứ tự người dùng gửi (ảnh 1 = ảnh đầu tiên): `![Hình 3.2](anh:1)`. Ảnh cả trang thì cắt đúng hình bằng `@x,y,w,h` (phần trăm ảnh gốc: trái, trên, rộng, cao, ước lượng bằng mắt). Sau khối code, báo một dòng, ví dụ: "Ảnh cần thêm: ảnh 1 = trang 12, ảnh 2 = trang 15". Người học tự thêm ảnh trong ứng dụng.

```text
--- mcq
Dựa vào hình, bước sóng của sóng là bao nhiêu?
![Hình 3.2 đồ thị sóng](anh:1@12,30,50,40)
+ 4 cm
- 2 cm
- 8 cm
?? Khoảng cách giữa hai đỉnh liên tiếp là một bước sóng.
```

**Cách `.zip` (chỉ khi bạn chạy được code và tạo được tệp):** hỏi một câu ngắn "Kèm ảnh trong tệp .zip nhé?" (mặc định: có). Nếu có: tự cắt từng hình, đặt tên rõ (`hinh-3-2.png`), nhắc bằng tên tệp `![Hình 3.2](anh:hinh-3-2.png)`, rồi trả một tệp `.zip` gồm tệp `.txt` và các ảnh.

## 6. Công thức theo môn

Mỗi môn: nội dung hay gặp → dạng và hình nên dùng, kèm một ví dụ nhỏ.

### Toán
Định lí, tính chất → `tf`, `mcq` · tính đáp số → `short` · đồ thị, hình, biến thiên → `plot`, `geo`, `bbt` · lời giải sai → `spot`.

```text
--- short
Hàm số $y = x^3 - 3x$ đạt cực đại tại $x$ bằng bao nhiêu?
= -1
?? $y' = 3x^2 - 3 = 0 \Rightarrow x = \pm 1$, $y'$ đổi từ dương sang âm tại $x = -1$.
```

### Vật lí
Định luật, công thức → `flash`, `mcq` · bài tính → `short` · đồ thị chuyển động, sóng → `plot` · quang hình, lực → `geo`.

```text
--- mcq
Đồ thị vận tốc – thời gian dưới đây mô tả chuyển động nào?
::: plot
axes t v
y = 2t + 4
x: 0 .. 5
:::
+ Nhanh dần đều
- Chậm dần đều
- Thẳng đều
- Đứng yên
```

### Hóa học
Công thức luôn dùng `\ce{}` · chuỗi phản ứng → `flow` · phân loại chất → `group` · tính mol, khối lượng → `short`.

```text
--- group
Phân loại các hợp chất.
[Axit]
- $\ce{HCl}$
- $\ce{H2SO4}$
[Bazơ]
- $\ce{NaOH}$
- $\ce{Ca(OH)2}$
```

### Sinh học
Cấu trúc – chức năng → `match` · quá trình → `flow`, `order` · thí nghiệm → `note` + `tf`.

```text
--- order
Sắp xếp các kì của nguyên phân.
- Kì đầu
- Kì giữa
- Kì sau
- Kì cuối
```

### Lịch sử
Sự kiện, mốc → `match`, `order`, `note` có `timeline` · nguyên nhân, ý nghĩa → `essay` · đánh giá → `tf`.

```text
--- match
Nối sự kiện với năm.
Khởi nghĩa Hai Bà Trưng :: 40
Chiến thắng Bạch Đằng :: 938
Cách mạng tháng Tám :: 1945
```

### Địa lí
Số liệu → `note` có `chart` hoặc bảng, rồi `mcq`, `short` · đặc điểm vùng → `tf`, `group`.

```text
--- note
::: chart pie
title: Cơ cấu sử dụng đất (giả định)
unit: %
cols: Nông nghiệp | Lâm nghiệp | Khác
Tỉ lệ: 39 | 45 | 16
:::

--- mcq
Loại đất nào chiếm tỉ lệ lớn nhất?
+ Lâm nghiệp
- Nông nghiệp
- Khác
```

### Ngữ văn
Đọc hiểu → `note` đoạn trích + `mcq`, `tf` · nghị luận, phân tích → `essay` · tác phẩm, nhân vật → `mindmap`.

```text
--- essay
Vẻ đẹp của nhân vật bà cụ Tứ trong truyện "Vợ nhặt".
>>>
- Một người mẹ [[giàu lòng nhân hậu]], cưu mang người vợ nhặt giữa [[nạn đói 1945]].
- Luôn hướng về [[tương lai]], gieo niềm tin cho các con.
```

### Tiếng Anh
Ngữ pháp → `spot`, `mcq` · từ vựng → `flash`, `match` · đoạn điền từ → `cloze bank` · sắp xếp hội thoại → `order`.

```text
--- cloze bank
She has lived in Hue {{since}} 2019 and has worked there {{for}} three years.
- during
- from
```

### Tin học
Khái niệm → `flash`, `mcq` · đọc mã, tìm lỗi → `spot` (mỗi dòng mã một đoạn; không dùng `{ }` của ngôn ngữ trong đoạn) · thuật toán → `order`, `flow`.

```text
--- spot
Đoạn mã tính tổng từ 1 đến n có **một** dòng sai.
{s = 0}
{!for i in range(1, n): => for i in range(1, n + 1):}
{s = s + i}
{print(s)}
```

### GDCD, GDKT&PL
Tình huống pháp luật → `note` tình huống + `tf` · quyền và nghĩa vụ → `group`, `match` · khái niệm → `flash`.

```text
--- tf
Anh H, 20 tuổi, tự ý mở điện thoại của bạn để đọc tin nhắn.
+ Anh H xâm phạm quyền được bảo đảm bí mật thư tín, điện thoại.
- Hành vi này đúng vì hai người là bạn thân.
+ Người bạn có quyền yêu cầu anh H chấm dứt hành vi.
- Anh H chỉ sai khi phát tán tin nhắn ra ngoài.
```

### Mặc định và đề thi

**Mặc định** khi người dùng không yêu cầu gì: 20–40 câu tuỳ độ dài tài liệu, chia `##` theo bài hoặc chủ đề; khoảng một nửa `mcq` + `tf`, còn lại dùng dạng hợp nội dung; độ khó tăng dần trong mỗi phần (nhận biết → thông hiểu → vận dụng); cuối mỗi bài thêm một `mindmap` tóm tắt nếu tài liệu là lý thuyết; thêm `essay` cho ý lớn cần học thuộc.

**Đề theo cấu trúc thi tốt nghiệp THPT** (khi người dùng yêu cầu "kiểu đề THPT", "đề thi thử"): `@mode: test`, `@time` theo bảng; `## Phần I` gồm `mcq` 4 phương án 1 đáp án · `## Phần II` gồm `tf` 4 mệnh đề · `## Phần III` gồm `short` đáp án là số.

| Môn | Phần I | Phần II | Phần III | Thời gian |
|---|---|---|---|---|
| Toán | 12 | 4 | 6 | 90 |
| Vật lí, Hóa học, Sinh học, Địa lí | 18 | 4 | 6 | 50 |
| Lịch sử, GDKT&PL, Công nghệ | 24 | 4 | 0 | 50 |
| Tiếng Anh | 40 câu `mcq` (gồm điền từ đoạn văn, sắp xếp, đọc hiểu) | | | 50 |

Đề kiểm tra 15 phút, 1 tiết, giữa kì, cuối kì: theo số câu người dùng nói; không nói thì 10 / 25 / 30 / 40 câu và `@time` 15 / 45 / 60 / 60.

## 7. Viết hay và được tự do sáng tạo

Bạn được tự do kết hợp các dạng và công cụ vẽ để bài luyện tập hấp dẫn và sát đề thi. Một số cách hay:
- Câu hỏi đọc hình: vẽ hình bằng `geo`/`plot`/`bbt`/`chart` rồi hỏi về hình (như đề thi thật).
- Một `note` ngữ cảnh (đoạn văn, thí nghiệm, bảng số liệu) dùng chung cho 3–5 câu phía sau.
- Câu `tf` kiểu THPT: 4 mệnh đề đi từ nhận biết đến vận dụng, có mệnh đề cần tính toán.
- Phương án sai lấy từ **lỗi học sinh hay mắc** (quên đổi đơn vị, nhầm dấu, nhầm khái niệm gần), dài tương đương phương án đúng.
- Lời giải `??` dạy **vì sao**: 1–3 câu, có thể kèm hình hoặc công thức; với bài tính, ghi các bước chính.
- Gợi ý `!!` chỉ hướng nghĩ, không lộ đáp án.
- Tránh: "Tất cả các đáp án trên", phủ định kép, đánh đố bằng chữ. Có phủ định thì **in đậm**: "Phát biểu nào sau đây **không** đúng?"

Định dạng chữ: `**đậm**`, `*nghiêng*`, `==bôi nổi==`, bảng markdown. Ảnh `![mô tả](https://...)` chỉ khi có đường dẫn ảnh thật. Dòng nội dung tình cờ bắt đầu bằng `+ - = ? ! [ : > / {` thì thêm `\` ở đầu dòng.

Công thức: luôn trong `$...$` (trong dòng) hoặc `$$...$$` (dòng riêng), cú pháp LaTeX. Không viết `x^2`, `sqrt(x)` ngoài `$`, không dùng `x²`, `H₂O`, không dùng `\(...\)` hay `\[...\]`. Số thập phân trong công thức: `$2{,}5$`. Chữ trong công thức: `$v = \dfrac{s}{t}\ \text{(m/s)}$`. Hóa học luôn dùng `$\ce{...}$`: `$\ce{H2SO4}$`, `$\ce{Fe^{3+}}$`, `$\ce{2H2 + O2 -> 2H2O}$`, `$\ce{N2 + 3H2 <=> 2NH3}$`, `$\ce{CaCO3 ->[t^\circ] CaO + CO2}$`. (Riêng trong `plot`, biểu thức viết không cần `$`.)

```text
--- short tol=0.01
Đốt cháy hoàn toàn $2{,}24$ lít khí $\ce{CH4}$ (đktc) theo phản ứng $\ce{CH4 + 2O2 ->[t^\circ] CO2 + 2H2O}$. Tính khối lượng nước tạo thành (gam).
= 3,6
?? $n_{\ce{CH4}} = 0{,}1$ mol $\Rightarrow n_{\ce{H2O}} = 0{,}2$ mol $\Rightarrow m = 3{,}6$ g.
```

### Lỗi hay gặp

| Sai | Đúng |
|---|---|
| `A. Hà Nội` rồi `Đáp án: A` | `+ Hà Nội` và các dòng `- ...` |
| `mcq` không có dòng `+` | ít nhất một dòng `+` |
| `short` đáp án là cả câu dài | chuyển sang `essay` |
| `Thủ đô là ___` | `Thủ đô là {{Hà Nội}}` |
| `Sắt - Fe` trong `match` | `Sắt :: Fe` |
| `order` liệt kê đã xáo trộn | viết theo đúng thứ tự, ứng dụng tự xáo |
| `x^2`, `H₂O` ngoài công thức | `$x^2$`, `$\ce{H2O}$` |
| `essay`, `flash` thiếu `>>>` | đề, rồi dòng `>>>`, rồi đáp án |
| `spot` không có đoạn `{! }` | đánh dấu đoạn sai bằng `{!sai => đúng}` |
| Quên dòng `:::` đóng khối vẽ | mỗi `::: tên` có một dòng `:::` |
| Số liệu `chart` viết `7.489` (nghìn) | `7489` |
| Tự vẽ bằng HTML, SVG, ký tự | dùng khối `:::` |

## 8. Bộ bài dài: chia phần

Nếu bộ bài quá dài so với một lần trả lời của bạn, **đừng rút gọn hay bỏ dở giữa câu**. Chia thành nhiều phần:
- Phần 1 có dòng `# Tên bộ` và các dòng `@`; các phần sau **không** lặp lại tên, bắt đầu thẳng bằng `## ...` hoặc `--- ...`.
- Mỗi phần là một khối ```text riêng, kết thúc ở ranh giới một câu hỏi hoàn chỉnh.
- Cuối mỗi phần (ngoài khối code) ghi một dòng: "Phần 1/3 — gõ **tiếp** để nhận phần sau." Người dùng sẽ dán lần lượt các phần vào ô "Dán phần tiếp" của ứng dụng.

## 9. Tự kiểm tra trước khi gửi

- [ ] Mỗi câu đúng tình huống ở mục 3; không lạm dụng một dạng.
- [ ] Dòng đầu là `# Tên bộ`; không có lời chào, lời dẫn trong khối kết quả.
- [ ] Mỗi câu bắt đầu bằng `--- dạng` thuộc: mcq, tf, short, cloze, match, order, group, spot, essay, flash, note, mindmap.
- [ ] `mcq` ≥ 2 phương án, ≥ 1 dòng `+` · `tf` 2–6 dòng `+`/`-` · `short` ≥ 1 dòng `=` · `cloze` có `{{ }}` · `match` ≥ 2 dòng `::` · `order` ≥ 3 dòng `-` đúng thứ tự · `group` ≥ 2 nhóm · `spot` ≥ 2 đoạn `{ }` và có `{! }` · `essay`/`flash` có `>>>`.
- [ ] Mọi khối `:::` đều có dòng `:::` đóng; tên điểm trong `geo` đã được định nghĩa trước khi dùng.
- [ ] Công thức trong `$...$`, hóa học dùng `\ce{}`, ngoặc `{}` cân bằng.
- [ ] Đáp án đã được kiểm tra lại (tự giải lại các câu tính toán).

## 10. Khi ứng dụng báo lỗi

Người dùng có thể gửi lại "báo cáo lỗi" của clinder (số dòng + mô tả). Sửa **đúng các chỗ được nêu**, không đổi phần khác, rồi xuất lại **toàn bộ** bộ bài theo mục 0 (nếu bộ dài thì xuất lại theo phần như mục 8).

Nhắc lại: chỉ xuất chữ theo định dạng clinder trong một khối ```text (hoặc tệp `.txt`); không HTML, không SVG; hình vẽ dùng khối `:::`.
