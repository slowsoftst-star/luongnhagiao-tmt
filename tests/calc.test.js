import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  heSoOf, scaleFor, policyFor, roundBy, progressiveTax, thamNienFromMonths, contextRate, addMonths,
  calculate, decode, forecast, forecastCsv, normalize, DEFAULT_INPUT,
} from '../js/calc.js';

const amt = (r, k) => r.lines.find((l) => l.key === k)?.amount ?? 0;

test('bảng hệ số A0, A1, A2.2, A2.1 và ánh xạ hạng', () => {
  assert.equal(heSoOf('A1', 1), 2.34);
  assert.equal(heSoOf('A1', 7), 4.32);
  assert.equal(heSoOf('A1', 9), 4.98);
  assert.equal(heSoOf('A0', 10), 4.89);
  assert.equal(heSoOf('A2.2', 8), 6.38);
  assert.equal(heSoOf('A2.1', 8), 6.78);
  assert.ok(Number.isNaN(heSoOf('A1', 10)));
  assert.equal(scaleFor('MN', 'III'), 'A0');
  assert.equal(scaleFor('THPT', 'I'), 'A2.1');
});

test('ưu đãi theo nhóm và cấp học (NĐ 182/2026)', () => {
  assert.equal(contextRate('normal', 'MN'), 45);
  assert.equal(contextRate('normal', 'THPT'), 40);
  assert.equal(contextRate('border', 'TH'), 60);
  assert.equal(contextRate('border', 'THCS'), 45);
  assert.equal(contextRate('hardship', 'THCS'), 80);
});

test('lương cơ sở đổi từ tháng 7/2026, LTTV đổi từ 2027', () => {
  assert.equal(policyFor('2026-06').lcs, 2340000);
  assert.equal(policyFor('2026-07').lcs, 2530000);
  assert.equal(policyFor('2026-12').lttv.II, 4730000);
  assert.equal(policyFor('2027-01').lttv.I, 5700000);
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', 36), '2029-01');
});

test('làm tròn không lệch vì sai số dấu phẩy động', () => {
  assert.equal(roundBy(4.98 * 2530000, 'up'), 12599400);
  assert.equal(roundBy(1005523.2, 'nearest'), 1005523);
  assert.equal(roundBy(1005523.2, 'up'), 1005524);
  assert.equal(roundBy(1005523.8, 'down'), 1005523);
  assert.equal(roundBy(1005523, 'nearest', 1000), 1006000);
});

test('thuế lũy tiến 5 bậc', () => {
  assert.equal(progressiveTax(0), 0);
  assert.equal(progressiveTax(5e6), 250000);
  assert.equal(progressiveTax(50e6), 6500000);
  assert.equal(progressiveTax(150e6), 500000 + 2e6 + 6e6 + 12e6 + 50e6 * 0.35);
});

test('quy đổi tháng thâm niên', () => {
  assert.equal(thamNienFromMonths(59), 0);
  assert.equal(thamNienFromMonths(60), 5);
  assert.equal(thamNienFromMonths(72), 6);
  assert.equal(thamNienFromMonths(180), 15);
});

test('mẫu đối chiếu 1 của trang gốc: THPT A1 bậc 7, thâm niên 18%, ưu đãi 40% → 15.914.591 đ', () => {
  const r = calculate(DEFAULT_INPUT);
  assert.equal(amt(r, 'luong'), 10929600);
  assert.equal(amt(r, 'thamnien'), 1967328);
  assert.equal(amt(r, 'uudai'), 4371840);
  assert.equal(r.tongThuNhap, 17268768);
  assert.deepEqual([r.bh.bhxh, r.bh.bhyt, r.bh.bhtn], [1031754, 193454, 128969]);
  assert.equal(r.tongKhauTru, 1354177);
  assert.equal(r.thucNhan, 15914591);
});

const SAMPLE_2 = { ...DEFAULT_INPUT, heSoMode: 'direct', heSoDirect: 4.68, pccvKey: 'tp', khuVuc: 0.1, thamNienPct: 13 };

test('mẫu đối chiếu 2: hệ số 4,68, tổ phó THPT, khu vực 0,1, thâm niên 13% → 17.499.556 đ', () => {
  const r = calculate(SAMPLE_2);
  assert.equal(r.pccv, 0.15);
  assert.equal(amt(r, 'khuvuc'), 253000);
  assert.equal(r.thucNhan, 17499556);
});

test('tổ trưởng THPT 0,25; THCS 0,20; mầm non không có mẫu', () => {
  assert.equal(calculate({ ...DEFAULT_INPUT, pccvKey: 'tt' }).pccv, 0.25);
  assert.equal(calculate({ ...DEFAULT_INPUT, capHoc: 'THCS', pccvKey: 'tt' }).pccv, 0.2);
  assert.equal(calculate({ ...DEFAULT_INPUT, capHoc: 'MN', pccvKey: 'tt' }).pccv, 0);
});

test('bảo lưu vào căn cứ ưu đãi nhưng không vào căn cứ thâm niên', () => {
  const r = calculate({ ...DEFAULT_INPUT, baoLuu: 0.5 });
  assert.equal(r.tnBaseHS, 4.32);
  assert.equal(r.udBaseHS, 4.82);
  assert.equal(amt(r, 'uudai'), Math.round(4.82 * 2530000 * 0.4));
});

test('bỏ miễn thuế ưu đãi + thâm niên và thêm thu nhập → phát sinh thuế', () => {
  const r = calculate({ ...DEFAULT_INPUT, exempt: { uuDai: false, thamNien: false, khuVuc: true }, tnChiuThue: 10e6 });
  const tntt = 27268768 - 15500000 - 1354177;
  assert.equal(r.tax.tntt, tntt);
  assert.equal(r.tax.thue, Math.round(500000 + (tntt - 10e6) * 0.1));
});

test('trần 20 lần và sàn mức tham chiếu', () => {
  const hi = calculate({ ...DEFAULT_INPUT, bhMode: 'manual', bhBase: 200e6 });
  assert.equal(hi.bh.baseBhxh, 20 * 2530000);
  assert.equal(hi.bh.baseBhtn, 20 * 4730000);
  const lo = calculate({ ...DEFAULT_INPUT, bhMode: 'manual', bhBase: 1e6 });
  assert.equal(lo.bh.baseBhxh, 2530000);
});

test('thông số thủ công dùng tỷ lệ bảo hiểm nhập tay', () => {
  const r = calculate({ ...DEFAULT_INPUT, policyMode: 'manual', manual: { ...DEFAULT_INPUT.manual, bhxh: 10 } });
  assert.equal(r.bh.bhxh, Math.round(12896928 * 0.1));
});

test('kịch bản bản cũ vẫn đọc được', () => {
  assert.equal(normalize({ heSoMode: 'table' }).heSoMode, 'rank');
});

test('giải mã tìm lại mẫu 1 và mẫu 2', () => {
  const d1 = decode({ ...DEFAULT_INPUT, bac: 1, thamNienPct: 0 }, { target: 15914591 });
  assert.ok(d1.matches.some((f) => f.scale === 'A1' && f.bac === 7 && f.uuDai === 40 && f.thamNien === 18));
  const d2 = decode({ ...SAMPLE_2, heSoMode: 'rank' }, { target: 17499556, tnMin: 13, tnMax: 14, knownHeSo: 4.68, tryContexts: false });
  assert.equal(d2.matches[0].thamNien, 13);
  assert.equal(d2.matches[0].diff, 0);
  const d3 = decode(DEFAULT_INPUT, { target: 15914000, tolerance: 0 });
  assert.equal(d3.matches.length, 0);
  assert.ok(d3.nearest.length > 0);
});

test('dự báo theo tháng: nâng bậc, mốc vượt khung sau 36 tháng ở bậc cuối, thâm niên mỗi 12 tháng', () => {
  const rows = forecast({ ...DEFAULT_INPUT, bac: 8 }, { months: 60, nextRaise: '2027-03', nextSenior: '2027-06' });
  const at = (m) => rows.find((r) => r.month === m);
  assert.equal(at('2027-02').bac, 8);
  assert.equal(at('2027-03').bac, 9);
  assert.equal(at('2030-02').tnvk, 0);
  assert.equal(at('2030-03').tnvk, 5);
  assert.equal(at('2027-06').thamNien, 19);
  assert.equal(at('2028-06').thamNien, 20);
  assert.equal(rows.length, 60);
  assert.ok(forecastCsv(rows).split('\n').length === 61);
});
