# TMT-LƯƠNG · Lương Nhà Giáo

Web app tính lương nhà giáo công lập năm 2026 (Trần Minh Thuận — SHARE + LEARN).
Trang tĩnh HTML + CSS + JavaScript: **không cần build, không máy chủ, không gửi dữ liệu lương đi đâu**.

## Tính năng
| Tab | Nội dung |
|---|---|
| **Tính lương** | Tháng 01/2026–12/2027 (tự đổi lương cơ sở 2,34 → 2,53 triệu từ 7/2026); hệ số theo hạng, theo bảng hoặc nhập trực tiếp; ưu đãi nghề NĐ 182/2026 theo nhóm × cấp học hoặc nhập %; thâm niên (quy đổi từ số tháng), vượt khung, chức vụ (tổ trưởng THPT 0,25; THCS/TH 0,20; tổ phó 0,15), bảo lưu, khu vực 0,1–1,0; BHXH/BHYT có sàn và trần, BHTN trần theo vùng; thuế TNCN 5 bậc; khoản bổ sung, khấu trừ, làm tròn; công thức từng dòng; in; nạp mẫu đối chiếu. |
| **Giải mã tiền lương** | Từ số tiền đã nhận → các tổ hợp bảng × bậc × ưu đãi × thâm niên (× vượt khung), ngưỡng sai lệch, hệ số đã biết, giữ thâm niên/bậc, kết quả gần nhất ngoài ngưỡng, nút “Áp dụng”. |
| **So sánh kịch bản** | Kịch bản đang nhập cạnh tối đa 3 bản đã lưu và cột mẫu “nâng 1 bậc”, có chênh lệch từng khoản. |
| **Dự báo thu nhập** | 12/24/36/60 tháng theo mốc nâng bậc và mốc thâm niên; vượt khung sau 36 tháng ở bậc cuối; biểu đồ; tải/sao chép CSV. |
| **Văn bản & nguồn** | Thư viện 25 văn bản có tìm kiếm, lọc trạng thái, ngày hiệu lực/áp dụng, liên kết nguồn chính thức; dùng nhanh; giới hạn. |

Kịch bản: lưu trên trình duyệt (localStorage), xuất/nhập `.json`, sao chép/dán dạng văn bản.
Địa chỉ từng tab: `#calculator`, `#decode`, `#compare`, `#forecast`, `#library`.

Mẫu đối chiếu (khớp trang gốc): THPT, A1 bậc 7, thâm niên 18%, ưu đãi 40%, 12/2026 → **15.914.591 đ**;
hệ số 4,68 + tổ phó 0,15 + khu vực 0,1 + thâm niên 13% → **17.499.556 đ**.

## Cấu trúc
```
index.html          giao diện 5 tab
css/styles.css      giao diện, bản in
js/calc.js          toàn bộ con số chính sách + công thức (không phụ thuộc giao diện)
js/docs.js          dữ liệu thư viện văn bản
js/app.js           điều khiển giao diện
tests/calc.test.js  16 bài kiểm tra công thức (node --test)
vercel.json         cấu hình Vercel (bảo mật, không cache cứng)
.github/workflows/  tự chạy kiểm tra mỗi lần đẩy code lên GitHub
```

## Chạy thử trên máy
Cần Node.js 18+ (chỉ để chạy kiểm tra; trang web không cần Node).
```bash
npm test     # 16 bài kiểm tra phải "pass"
npm start    # mở http://localhost:3000
```
Không có Node: mở bằng tiện ích Live Server của VS Code (file `index.html` dùng ES module nên không mở trực tiếp bằng file://).

## Đưa lên GitHub
**Cách 1 — trên web (không cần cài gì):**
1. Vào github.com → **New repository** → đặt tên, ví dụ `luongnhagiao-tmt` → **Create repository**.
2. Bấm **uploading an existing file** → kéo thả *toàn bộ nội dung bên trong* thư mục `luong-nha-giao` (index.html, css, js, tests, …) → **Commit changes**.
   Thư mục `.github` là thư mục ẩn: nếu trình duyệt không kéo được, bỏ qua — app vẫn chạy bình thường.

**Cách 2 — dòng lệnh:**
```bash
cd luong-nha-giao
git init && git add . && git commit -m "TMT-LƯƠNG v2"
git branch -M main
git remote add origin https://github.com/<tài-khoản>/luongnhagiao-tmt.git
git push -u origin main
```

## Deploy Vercel
1. vercel.com → **Add New… → Project** → **Import** repo `luongnhagiao-tmt`.
2. Framework Preset: **Other** · Build Command: *để trống* · Output Directory: *để trống* (hoặc `.`) → **Deploy**.
3. Nhận link dạng `https://luongnhagiao-tmt.vercel.app`. Mỗi lần sửa code trên GitHub, Vercel tự deploy lại.

## Cập nhật chính sách
Sửa ở đầu `js/calc.js` (`policyFor`, `LTTV_*`, `TAX_BRACKETS`, `CONTEXTS`, `PCCV_PRESETS`, `SCALES`, `POLICY_VERSION`)
và thư viện ở `js/docs.js`, chạy `npm test`, rồi đẩy lên GitHub.

## Giới hạn
Dành cho giáo viên công lập hưởng lương Nhà nước, đủ tháng; không tự xét quyền hưởng, địa bàn, chuyển xếp lương,
truy lĩnh, tập sự, nghỉ chế độ; thuế là ước tính tháng cho cá nhân cư trú. Kết quả tham khảo.
