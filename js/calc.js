// Lõi tính lương nhà giáo — không phụ thuộc DOM, dùng chung cho giao diện và test.
// Mọi con số chính sách nằm trong file này; sửa ở đây rồi chạy `npm test`.

export const POLICY_VERSION = '2026.12.12';
export const SUPPORTED = { from: '2026-01', to: '2026-12' }; // kỳ đã đối chiếu đầy đủ

export const SCALES = {
  A0: { start: 2.10, step: 0.31, steps: 10 },
  A1: { start: 2.34, step: 0.33, steps: 9 },
  'A2.2': { start: 4.00, step: 0.34, steps: 8 },
  'A2.1': { start: 4.40, step: 0.34, steps: 8 },
};

// Ánh xạ hạng → bảng lương: TT 31/2026/TT-BGDĐT (dãy hệ số theo NĐ 204/2004).
export const CAP_HOC = {
  MN: { label: 'Mầm non', hang: { III: 'A0', II: 'A1', I: 'A2.2' } },
  TH: { label: 'Tiểu học', hang: { III: 'A1', II: 'A2.2', I: 'A2.1' } },
  THCS: { label: 'THCS', hang: { III: 'A1', II: 'A2.2', I: 'A2.1' } },
  THPT: { label: 'THPT', hang: { III: 'A1', II: 'A2.2', I: 'A2.1' } },
};

// Nhóm hưởng ưu đãi nghề — NĐ 182/2026/NĐ-CP, mức áp dụng từ 01/01/2026. Tỷ lệ theo cấp học.
export const CONTEXTS = [
  { key: 'normal', label: 'Trường thông thường', rates: { MN: 45, TH: 45, THCS: 40, THPT: 40 } },
  { key: 'border', label: 'Xã KV I/II vùng DTTS, miền núi; xã đảo; xã biên giới', rates: { MN: 60, TH: 60, THCS: 45, THPT: 45 } },
  { key: 'special60', label: 'Trường PTDT bán trú; năng khiếu TDTT, nghệ thuật', rates: { MN: 60, TH: 60, THCS: 60, THPT: 60 } },
  { key: 'special80', label: 'PTDT nội trú, THPT chuyên, trường/lớp người khuyết tật', rates: { MN: 80, TH: 80, THCS: 80, THPT: 80 } },
  { key: 'hardship', label: 'Trực tiếp dạy tại địa bàn đặc biệt khó khăn', rates: { MN: 80, TH: 80, THCS: 80, THPT: 80 } },
  { key: 'none', label: 'Không hưởng ưu đãi nghề', rates: { MN: 0, TH: 0, THCS: 0, THPT: 0 } },
];

// Phụ cấp tổ chuyên môn — TT 33/2005/TT-BGDĐT (đã sửa đổi).
export const PCCV_PRESETS = {
  THPT: [{ key: 'tt', value: 0.25, label: 'Tổ trưởng chuyên môn THPT · 0,25' }, { key: 'tp', value: 0.15, label: 'Tổ phó chuyên môn THPT · 0,15' }],
  THCS: [{ key: 'tt', value: 0.20, label: 'Tổ trưởng chuyên môn THCS · 0,20' }, { key: 'tp', value: 0.15, label: 'Tổ phó chuyên môn THCS · 0,15' }],
  TH: [{ key: 'tt', value: 0.20, label: 'Tổ trưởng chuyên môn tiểu học · 0,20' }, { key: 'tp', value: 0.15, label: 'Tổ phó chuyên môn tiểu học · 0,15' }],
  MN: [],
};

export const KHU_VUC = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 1]; // TT 15/2026/TT-BNV
export const VUNG = ['I', 'II', 'III', 'IV'];
const LTTV_2026 = { I: 5310000, II: 4730000, III: 4140000, IV: 3700000 }; // NĐ 293/2025
const LTTV_2027 = { I: 5700000, II: 5080000, III: 4450000, IV: 4040000 }; // NĐ 399/2026

export const TAX_BRACKETS = [ // Luật Thuế TNCN 109/2025/QH15 — biểu 5 bậc, đ/tháng
  { upTo: 10e6, rate: 0.05 },
  { upTo: 30e6, rate: 0.10 },
  { upTo: 60e6, rate: 0.20 },
  { upTo: 100e6, rate: 0.30 },
  { upTo: Infinity, rate: 0.35 },
];

export const CAP_MULTIPLIER = 20;
export const RAISE_MONTHS = 36;      // nâng bậc thường xuyên A0/A1/A2 (TT 08/2013, TT 03/2021)
export const BEYOND_FIRST_MONTHS = 36; // đủ 36 tháng ở bậc cuối → vượt khung 5%

/** Chính sách tự động theo tháng tính lương (YYYY-MM). */
export function policyFor(month) {
  const lcs = month >= '2026-07' ? 2530000 : 2340000; // NĐ 73/2024 → NĐ 161/2026
  return {
    lcs,
    thamChieu: lcs, // mức tham chiếu BHXH/BHYT đang bằng lương cơ sở
    lttv: month >= '2027-01' ? LTTV_2027 : LTTV_2026,
    gtBanThan: 15500000, // Luật Thuế TNCN 2025
    gtNPT: 6200000,
    rates: { bhxh: 8, bhyt: 1.5, bhtn: 1 },
    source: month >= '2026-07' ? 'NĐ 161/2026/NĐ-CP' : 'NĐ 73/2024/NĐ-CP',
  };
}

export const heSoOf = (scaleKey, bac) => {
  const s = SCALES[scaleKey];
  if (!s || bac < 1 || bac > s.steps) return NaN;
  return clean(s.start + s.step * (bac - 1), 2);
};
export const scaleFor = (capHoc, hang) => CAP_HOC[capHoc]?.hang[hang];
export const contextRate = (key, capHoc) => CONTEXTS.find((c) => c.key === key)?.rates[capHoc] ?? 0;

/** Thâm niên nhà giáo (NĐ 77/2021): đủ 60 tháng hưởng 5%, mỗi đủ 12 tháng tiếp theo thêm 1%. */
export const thamNienFromMonths = (m) => (m >= 60 ? 5 + Math.floor((m - 60) / 12) : 0);

// Khử sai số dấu phẩy động (4,98 × 2.530.000 = 12599400.000000002) trước khi làm tròn.
const clean = (x, d = 6) => Math.round(x * 10 ** d) / 10 ** d;

export function roundBy(x, mode = 'nearest', unit = 1) {
  const v = clean(x) / unit;
  const r = mode === 'down' ? Math.floor(v) : mode === 'up' ? Math.ceil(v) : Math.round(v);
  return r * unit;
}

export function progressiveTax(tntt, brackets = TAX_BRACKETS) {
  let tax = 0, lower = 0;
  for (const b of brackets) {
    if (tntt <= lower) break;
    tax += (Math.min(tntt, b.upTo) - lower) * b.rate;
    lower = b.upTo;
  }
  return tax;
}

export const addMonths = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};

export const DEFAULT_INPUT = {
  month: '2026-12',
  policyMode: 'auto',
  manual: { lcs: 2530000, thamChieu: 2530000, lttv: 4730000, gtBanThan: 15500000, gtNPT: 6200000, bhxh: 8, bhyt: 1.5, bhtn: 1 },
  capHoc: 'THPT',
  heSoMode: 'rank', // rank: theo hạng · scale: chọn bảng trực tiếp · direct: nhập hệ số
  hang: 'III',
  scale: 'A1',
  bac: 7,
  heSoDirect: 4.32,
  uuDaiMode: 'group',
  context: 'normal',
  uuDaiPct: 40,
  thamNienPct: 18,
  thamNienMonths: 0,
  tnvkPct: 0,
  pccvKey: 'none',
  pccvCustom: 0,
  baoLuu: 0,
  khuVuc: 0,
  vung: 'II',
  npt: 0,
  bhMode: 'auto',
  bhBase: 0,
  taxMode: 'progressive',
  taxManual: 0,
  gtKhac: 0,
  exempt: { uuDai: true, thamNien: true, khuVuc: true },
  tnChiuThue: 0,
  tnKhongChiuThue: 0,
  khauTruKhac: 0,
  rounding: 'nearest',
  roundUnit: 1,
};

/** Gộp input người dùng với mặc định; đọc được cả kịch bản bản cũ (uuDaiGroup, heSoMode 'table'). */
export function normalize(input = {}) {
  const out = {
    ...DEFAULT_INPUT, ...input,
    manual: { ...DEFAULT_INPUT.manual, ...(input.manual || {}) },
    exempt: { ...DEFAULT_INPUT.exempt, ...(input.exempt || {}) },
  };
  if (out.heSoMode === 'table') out.heSoMode = 'rank';
  if (!CAP_HOC[out.capHoc]) out.capHoc = DEFAULT_INPUT.capHoc;
  return out;
}

const fmtN = (x) => Number(x).toLocaleString('vi-VN', { maximumFractionDigits: 4 });

export function resolvedScale(inp) {
  if (inp.heSoMode === 'scale') return SCALES[inp.scale] ? inp.scale : null;
  if (inp.heSoMode === 'rank') return scaleFor(inp.capHoc, inp.hang) ?? null;
  return null;
}
export function resolvedHeSo(inp) {
  if (inp.heSoMode === 'direct') return Number(inp.heSoDirect) || 0;
  return heSoOf(resolvedScale(inp), Number(inp.bac));
}
export function resolvedUuDai(inp) {
  if (inp.uuDaiMode === 'manual') return Number(inp.uuDaiPct) || 0;
  return contextRate(inp.context, inp.capHoc);
}
export function resolvedPccv(inp) {
  if (inp.pccvKey === 'custom') return Number(inp.pccvCustom) || 0;
  return PCCV_PRESETS[inp.capHoc]?.find((p) => p.key === inp.pccvKey)?.value ?? 0;
}

/** Tính một tháng lương. Trả về các dòng có công thức và tổng hợp. */
export function calculate(raw) {
  const inp = normalize(raw);
  const auto = policyFor(inp.month);
  const m = inp.manual;
  const p = inp.policyMode === 'manual'
    ? { lcs: +m.lcs, thamChieu: +m.thamChieu, lttvValue: +m.lttv, gtBanThan: +m.gtBanThan, gtNPT: +m.gtNPT,
        rates: { bhxh: +m.bhxh, bhyt: +m.bhyt, bhtn: +m.bhtn }, source: 'Nhập thủ công' }
    : { ...auto, lttvValue: auto.lttv[inp.vung] };
  const R = (x) => roundBy(x, inp.rounding, Number(inp.roundUnit) || 1);
  const warnings = [];
  if (inp.policyMode === 'auto' && (inp.month < SUPPORTED.from || inp.month > SUPPORTED.to)) {
    warnings.push(`Tháng ${inp.month} ngoài kỳ đã đối chiếu (01–12/2026): dùng lương cơ sở và thuế hiện hành gần nhất${inp.month >= '2027-01' ? ', lương tối thiểu vùng theo NĐ 399/2026' : ''}.`);
  }
  if (inp.uuDaiMode === 'group' && inp.context === 'special80' && inp.capHoc !== 'THPT') {
    warnings.push('Mức 80% của THPT chuyên chỉ áp dụng cấp THPT; cấp khác chỉ khi là trường PTDT nội trú hoặc trường/lớp khuyết tật.');
  }

  const hs = resolvedHeSo(inp);
  if (!Number.isFinite(hs) || hs <= 0) warnings.push('Hệ số lương không hợp lệ — kiểm tra bảng/bậc.');
  const hsOk = Number.isFinite(hs) ? hs : 0;
  const pccv = resolvedPccv(inp);
  const uuDai = resolvedUuDai(inp);
  const tn = Number(inp.thamNienPct) || 0;
  const tnvk = Number(inp.tnvkPct) || 0;
  const baoLuu = Number(inp.baoLuu) || 0;
  const khuVuc = Number(inp.khuVuc) || 0;
  if (tn > 0 && tn < 5) warnings.push('Thâm niên nhà giáo chỉ có 0% hoặc từ 5% trở lên.');
  if (tnvk > 0 && tnvk < 5) warnings.push('Thâm niên vượt khung chỉ có 0% hoặc từ 5% trở lên.');
  const sc = resolvedScale(inp);
  if (tnvk > 0 && sc && Number(inp.bac) < SCALES[sc].steps) warnings.push('Vượt khung chỉ áp dụng khi đã ở bậc cuối của bảng.');

  const tnvkHS = clean(hsOk * tnvk / 100); // vượt khung tính trên lương bậc cuối, không gồm chức vụ
  const tnBaseHS = clean(hsOk + pccv + tnvkHS); // căn cứ thâm niên (NĐ 77/2021)
  const udBaseHS = clean(tnBaseHS + baoLuu); // căn cứ ưu đãi (NĐ 182/2026) có thêm bảo lưu, không gồm thâm niên
  const L = p.lcs.toLocaleString('vi-VN');
  const lines = [];
  const add = (key, label, amount, formula, flags = {}) => {
    lines.push({ key, label, amount, formula, ...flags });
    return amount;
  };

  const luong = add('luong', 'Lương theo hệ số', R(hsOk * p.lcs), `${L} × ${fmtN(hsOk)}`, { bh: true });
  const cv = pccv ? add('pccv', 'Phụ cấp chức vụ', R(pccv * p.lcs), `${L} × ${fmtN(pccv)}`, { bh: true }) : 0;
  const vk = tnvk ? add('tnvk', 'Thâm niên vượt khung', R(tnvkHS * p.lcs), `${tnvk}% × ${L} × ${fmtN(hsOk)}`, { bh: true }) : 0;
  const bl = baoLuu ? add('baoluu', 'Hệ số chênh lệch bảo lưu', R(baoLuu * p.lcs), `${L} × ${fmtN(baoLuu)}`, { bh: true }) : 0;
  const th = tn ? add('thamnien', 'Thâm niên nhà giáo', R(tnBaseHS * p.lcs * tn / 100),
    `${tn}% × ${L} × ${fmtN(tnBaseHS)} (lương + chức vụ + vượt khung)`, { bh: true, exempt: inp.exempt.thamNien }) : 0;
  const ud = uuDai ? add('uudai', 'Ưu đãi nghề', R(udBaseHS * p.lcs * uuDai / 100),
    `${uuDai}% × ${L} × ${fmtN(udBaseHS)} (lương + chức vụ + vượt khung + bảo lưu)`, { exempt: inp.exempt.uuDai }) : 0;
  const kv = khuVuc ? add('khuvuc', 'Phụ cấp khu vực', R(khuVuc * p.lcs), `${L} × ${fmtN(khuVuc)}`,
    { exempt: inp.exempt.khuVuc }) : 0;
  const bsct = Number(inp.tnChiuThue) || 0;
  const bskct = Number(inp.tnKhongChiuThue) || 0;
  if (bsct) add('bsct', 'Thu nhập bổ sung chịu thuế', bsct, 'Nhập tay');
  if (bskct) add('bskct', 'Thu nhập bổ sung không chịu thuế', bskct, 'Nhập tay', { exempt: true });

  const tongThuNhap = luong + cv + vk + bl + ud + th + kv + bsct + bskct;

  // Bảo hiểm bắt buộc phần người lao động: sàn = mức tham chiếu, trần BHXH/BHYT = 20 × tham chiếu, BHTN = 20 × LTTV.
  const bhRaw = inp.bhMode === 'manual' ? Number(inp.bhBase) || 0 : luong + cv + vk + bl + th;
  const capBhxh = CAP_MULTIPLIER * p.thamChieu;
  const capBhtn = CAP_MULTIPLIER * p.lttvValue;
  const floor = bhRaw > 0 ? p.thamChieu : 0;
  const baseBhxh = Math.min(Math.max(bhRaw, floor), capBhxh);
  const baseBhtn = Math.min(bhRaw, capBhtn);
  const bhxh = R(baseBhxh * p.rates.bhxh / 100);
  const bhyt = R(baseBhxh * p.rates.bhyt / 100);
  const bhtn = R(baseBhtn * p.rates.bhtn / 100);
  const tongBH = bhxh + bhyt + bhtn;

  // Thuế TNCN.
  const mienThue = lines.filter((l) => l.exempt).reduce((s, l) => s + l.amount, 0);
  const chiuThue = tongThuNhap - mienThue;
  const npt = Math.max(0, Math.floor(Number(inp.npt) || 0));
  const giamTru = p.gtBanThan + npt * p.gtNPT + tongBH + (Number(inp.gtKhac) || 0);
  const tntt = Math.max(0, chiuThue - giamTru);
  const thue = inp.taxMode === 'manual' ? Number(inp.taxManual) || 0 : R(progressiveTax(tntt));

  const khauTru = Number(inp.khauTruKhac) || 0;
  const thucNhan = tongThuNhap - tongBH - thue - khauTru;

  return {
    input: inp, policy: p, heSo: hsOk, scale: sc, uuDai, thamNien: tn, tnvk, pccv, tnBaseHS, udBaseHS,
    lines, tongThuNhap,
    bh: { raw: bhRaw, capBhxh, capBhtn, baseBhxh, baseBhtn, bhxh, bhyt, bhtn, tong: tongBH, rates: p.rates },
    tax: { mienThue, chiuThue, npt, giamTru, tntt, thue },
    khauTru, tongKhauTru: tongBH + thue + khauTru, thucNhan, warnings,
  };
}

/**
 * Giải mã: tìm các tổ hợp bảng/bậc/ưu đãi/thâm niên/vượt khung cho ra số tiền mục tiêu,
 * giữ nguyên các thông số khác của input. Chỉ là khả năng số học, không xác nhận bảng lương.
 */
export function decode(base, {
  target, field = 'thucNhan', tolerance = 0, tnMin = 0, tnMax = 40, knownHeSo = null,
  allScales = false, tryContexts = true, keepThamNien = false, keepBac = false,
  searchBeyond = false, beyondMax = 15, limit = 20,
}) {
  const inp = normalize(base);
  let scales;
  if (keepBac) scales = [resolvedScale(inp)].filter(Boolean);
  else if (allScales || inp.heSoMode !== 'rank') scales = Object.keys(SCALES);
  else scales = [...new Set(Object.values(CAP_HOC[inp.capHoc].hang))];
  const rates = tryContexts
    ? [...new Set(CONTEXTS.map((c) => c.rates[inp.capHoc]))]
    : [resolvedUuDai(inp)];
  const tns = keepThamNien ? [Number(inp.thamNienPct) || 0]
    : [0, ...Array.from({ length: Math.max(0, tnMax - 4) }, (_, i) => i + 5)].filter((t) => t === 0 ? tnMin <= 0 : t >= tnMin && t <= tnMax);
  const all = [];
  let tried = 0;
  for (const sk of scales) {
    const steps = SCALES[sk].steps;
    const bacs = keepBac ? [Number(inp.bac)] : Array.from({ length: steps }, (_, i) => i + 1);
    for (const bac of bacs) {
      const hs = heSoOf(sk, bac);
      if (knownHeSo && Math.abs(hs - knownHeSo) > 0.001) continue;
      const vks = searchBeyond && bac === steps ? [0, ...Array.from({ length: beyondMax - 4 }, (_, i) => i + 5)] : [Number(inp.tnvkPct) || 0];
      for (const pct of rates) for (const tn of tns) for (const vk of vks) {
        tried++;
        const r = calculate({ ...inp, heSoMode: 'scale', scale: sk, bac, uuDaiMode: 'manual', uuDaiPct: pct, thamNienPct: tn, tnvkPct: vk });
        const value = field === 'tongThuNhap' ? r.tongThuNhap : r.thucNhan;
        all.push({ scale: sk, bac, heSo: hs, uuDai: pct, thamNien: tn, tnvk: vk, value, diff: value - target });
      }
    }
  }
  all.sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff));
  const matches = all.filter((x) => Math.abs(x.diff) <= tolerance).slice(0, limit);
  const nearest = all.filter((x) => Math.abs(x.diff) > tolerance).slice(0, 5);
  return { matches, nearest, tried };
}

/**
 * Dự báo theo tháng: giữ chính sách của tháng xuất phát; tăng bậc/vượt khung tại mốc nhập,
 * sau đó mỗi 36 tháng (bậc) hoặc 12 tháng (vượt khung); thâm niên +1% mỗi 12 tháng từ mốc nhập.
 */
export function forecast(base, { months = 36, nextRaise = null, nextSenior = null, assumeBeyond = true } = {}) {
  const inp = normalize(base);
  const sk = resolvedScale(inp);
  const steps = sk ? SCALES[sk].steps : null;
  let bac = Number(inp.bac), tn = Number(inp.thamNienPct) || 0, vk = Number(inp.tnvkPct) || 0;
  let raiseAt = nextRaise, seniorAt = nextSenior;
  const rows = [];
  for (let i = 0; i < months; i++) {
    const month = addMonths(inp.month, i);
    const events = [];
    if (raiseAt && month === raiseAt) {
      if (sk && bac < steps) {
        bac += 1; events.push(`Nâng bậc ${bac}`);
        raiseAt = addMonths(month, bac === steps ? BEYOND_FIRST_MONTHS : RAISE_MONTHS);
      } else if (sk && assumeBeyond) {
        vk = vk ? vk + 1 : 5; events.push(`Vượt khung ${vk}%`);
        raiseAt = addMonths(month, 12);
      } else raiseAt = null;
    }
    if (seniorAt && month === seniorAt) {
      tn = tn ? tn + 1 : 5; events.push(`Thâm niên ${tn}%`);
      seniorAt = addMonths(month, 12);
    }
    const r = calculate({ ...inp, bac, thamNienPct: tn, tnvkPct: vk }); // giữ chính sách tháng xuất phát
    rows.push({ month, bac: sk ? bac : null, heSo: r.heSo, thamNien: tn, tnvk: vk, tongThuNhap: r.tongThuNhap, thucNhan: r.thucNhan, events });
  }
  return rows;
}

export function forecastCsv(rows) {
  const head = 'Thang,Bac,He so,Tham nien %,Vuot khung %,Tong thu nhap,Thuc nhan,Su kien';
  return [head, ...rows.map((r) => [r.month, r.bac ?? '', r.heSo, r.thamNien, r.tnvk, r.tongThuNhap, r.thucNhan, `"${r.events.join('; ')}"`].join(','))].join('\n');
}
