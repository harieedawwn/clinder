# Notes for executors (research done once)

## Screenshot recipe (cloud Claude Code)
- Chrome at /usr/bin/google-chrome + Python Playwright: `p.chromium.launch(executable_path="/usr/bin/google-chrome")`,
  context `viewport={"width":360,"height":800}, is_mobile=True`.
- Serve the build under the Pages base: copy `dist` to `/tmp/site/clinder` and run `python3 -m http.server 8765 -d /tmp/site`,
  open `http://localhost:8765/clinder/`.
- Test link for any source text: `"#s=A" + base64url(zlib.compress(src.encode(), 9))` without `=` padding.
- Overflow check: `document.documentElement.scrollWidth <= innerWidth`.

## Facts checked (Dec 2026)
- Thi tốt nghiệp THPT 2026 (same format as 2025): Toán 12 mcq + 4 tf + 6 short (90'); Lí, Hóa, Sinh, Địa 18 + 4 + 6 (50');
  Sử, GDKT&PL, Công nghệ 24 + 4 (50'); Ngoại ngữ 40 mcq (50'); Ngữ văn tự luận. tf = 4 ý, chấm 0,1/0,25/0,5/1.
