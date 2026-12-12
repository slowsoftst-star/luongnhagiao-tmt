import {
  CAP_HOC, SCALES, CONTEXTS, PCCV_PRESETS, VUNG, DEFAULT_INPUT, POLICY_VERSION,
  calculate, decode, forecast, forecastCsv, normalize, policyFor, resolvedScale, heSoOf,
  contextRate, thamNienFromMonths,
} from './calc.js';
import { DOCS, DOCS_CHECKED, STATUS_LABEL } from './docs.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (x) => `${(Math.round(x) || 0).toLocaleString('vi-VN')} đ`; // || 0 bỏ "-0"
const num = (x) => Number(x).toLocaleString('vi-VN', { maximumFractionDigits: 4 });
const vnMonth = (ym) => ym.split('-').reverse().join('/');
const vnDate = (d) => d ? d.split('-').reverse().join('/') : '—';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
const STORE_KEY = 'tmt-luong:scenarios';

const form = $('#form');
form.addEventListener('submit', (e) => e.preventDefault());
let state = normalize(structuredClone(DEFAULT_INPUT));
$('#verBadge').textContent = `Chính sách đối chiếu ${vnDate(POLICY_VERSION.replaceAll('.', '-'))}`;

/* ---------- danh sách chọn phụ thuộc cấp học ---------- */
$('#capHoc').innerHTML = Object.entries(CAP_HOC).map(([k, v]) => opt(k, v.label)).join('');
$('#vung').innerHTML = VUNG.map((v) => opt(v, `Vùng ${v} · ${policyFor(state.month).lttv[v].toLocaleString('vi-VN')} đ`)).join('');

function fillDependent() {
  const sk = resolvedScale(state);
  if (sk) {
    const s = SCALES[sk];
    if (state.bac > s.steps) state.bac = s.steps;
    $('#bac').innerHTML = Array.from({ length: s.steps }, (_, i) =>
      opt(i + 1, `${sk} · Bậc ${i + 1}/${s.steps} — hệ số ${heSoOf(sk, i + 1).toLocaleString('vi-VN', { minimumFractionDigits: 2 })}`)).join('');
  }
  $('#context').innerHTML = CONTEXTS.map((c) => opt(c.key, `${c.rates[state.capHoc]}% · ${c.label}`)).join('');
  const presets = PCCV_PRESETS[state.capHoc];
  if (!['none', 'custom', ...presets.map((p) => p.key)].includes(state.pccvKey)) state.pccvKey = 'none';
  $('#pccvKey').innerHTML = opt('none', 'Không có phụ cấp chức vụ · 0') + presets.map((p) => opt(p.key, p.label)).join('')
    + opt('custom', 'Nhập hệ số theo quyết định (HT, PHT…)');
  $('#ctxHint').textContent = state.uuDaiMode === 'group'
    ? `Mức áp dụng cho ${CAP_HOC[state.capHoc].label}: ${contextRate(state.context, state.capHoc)}%. Chỉ chọn nhóm đặc thù khi địa bàn/loại trường có trong danh mục của cơ quan có thẩm quyền.`
    : 'Đang dùng tỷ lệ nhập theo quyết định.';
}

/* ---------- đồng bộ form ⇄ state ---------- */
const getPath = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
function setPath(o, path, v) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((a, k) => a[k], o)[last] = v;
}
const NUMERIC_SELECTS = new Set(['bac', 'khuVuc', 'roundUnit']);

function writeForm() {
  fillDependent();
  for (const el of form.elements) {
    if (!el.name) continue;
    const v = getPath(state, el.name);
    if (el.type === 'checkbox') el.checked = !!v;
    else if (v !== undefined) el.value = v;
  }
  toggleShows();
}
function readField(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'number' || NUMERIC_SELECTS.has(el.name)) return el.value === '' ? 0 : Number(el.value);
  return el.value;
}
function toggleShows() {
  $$('[data-show],[data-hide]').forEach((el) => {
    const rule = el.dataset.show ?? el.dataset.hide;
    const [k, v] = rule.split('=');
    const match = String(getPath(state, k)) === v;
    el.hidden = el.dataset.show ? !match : match;
  });
}

form.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.name) return;
  if (el.name === 'month' && !el.value) return; // đang gõ dở
  setPath(state, el.name, readField(el));
  if (['capHoc', 'hang', 'scale', 'heSoMode', 'uuDaiMode', 'context'].includes(el.name)) writeForm();
  if (el.name === 'thamNienMonths') updateTnPreview();
  toggleShows();
  render();
});

function updateTnPreview() {
  $('#tnPreview').textContent = `→ ${thamNienFromMonths(Number(state.thamNienMonths) || 0)}%`;
}
$('#applyTn').addEventListener('click', () => {
  state.thamNienPct = thamNienFromMonths(Number(state.thamNienMonths) || 0);
  form.elements.thamNienPct.value = state.thamNienPct;
  render();
});

function load(input, msg) {
  state = normalize(structuredClone(input));
  writeForm(); updateTnPreview(); render();
  if (msg) say(msg);
}
$('#btnSample').addEventListener('click', () => load(DEFAULT_INPUT, 'Đã nạp mẫu: THPT, A1 bậc 7, thâm niên 18%, ưu đãi 40%, 12/2026 → 15.914.591 đ.'));

/* ---------- kết quả ---------- */
let last;
function render() {
  const r = calculate(state);
  last = r;
  const p = r.policy;
  $('#policyInfo').textContent = state.policyMode === 'auto'
    ? `Áp dụng: lương cơ sở ${money(p.lcs)} (${p.source}); mức tham chiếu ${money(p.thamChieu)}; giảm trừ ${money(p.gtBanThan)} + ${money(p.gtNPT)}/người phụ thuộc.`
    : 'Đang dùng thông số nhập tay bên dưới.';
  $('#netValue').textContent = money(r.thucNhan);
  const where = r.scale ? `bảng ${r.scale}, bậc ${state.bac}` : 'hệ số nhập trực tiếp';
  $('#netSub').textContent = `Tháng ${vnMonth(state.month)} · ${CAP_HOC[state.capHoc].label} · ${where} · hệ số ${num(r.heSo)} · ưu đãi ${r.uuDai}% · thâm niên ${r.thamNien}%`;
  $('#kpis').innerHTML = [
    ['Tổng trước khấu trừ', r.tongThuNhap], ['Tổng khấu trừ', -r.tongKhauTru], ['Bảo hiểm', -r.bh.tong], ['Thuế TNCN', -r.tax.thue],
  ].map(([k, v]) => `<li><span>${k}</span><b>${money(v)}</b></li>`).join('');
  $('#warnings').innerHTML = r.warnings.map((w) => `<p class="warn">⚠ ${esc(w)}</p>`).join('');

  const row = (label, amount, formula, cls = '') =>
    `<tr class="${cls}"><th scope="row">${formula
      ? `<details><summary>${esc(label)}</summary><code>${esc(formula)}</code></details>` : esc(label)}</th><td>${money(amount)}</td></tr>`;
  const sec = (t) => `<tr class="sec"><th colspan="2" scope="colgroup">${t}</th></tr>`;
  const b = r.bh, t = r.tax, rt = b.rates;
  $('#linesTable').innerHTML = `<caption class="sr">Chi tiết các khoản lương</caption>
    ${sec('Thu nhập')}
    ${r.lines.map((l) => row(l.label + (l.exempt ? ' ✱' : ''), l.amount, l.formula)).join('')}
    ${row('Tổng thu nhập', r.tongThuNhap, '', 'total')}
    ${sec('Bảo hiểm (người lao động đóng)')}
    ${row('Căn cứ đóng', b.raw, `Sàn ${money(r.policy.thamChieu)} · trần BHXH/BHYT ${money(b.capBhxh)} · trần BHTN ${money(b.capBhtn)}`)}
    ${row(`BHXH · ${num(rt.bhxh)}%`, -b.bhxh, `Căn cứ ${money(b.baseBhxh)} × ${num(rt.bhxh)}%`)}
    ${row(`BHYT · ${num(rt.bhyt)}%`, -b.bhyt, `Căn cứ ${money(b.baseBhxh)} × ${num(rt.bhyt)}%`)}
    ${row(`BHTN · ${num(rt.bhtn)}%`, -b.bhtn, `Căn cứ ${money(b.baseBhtn)} × ${num(rt.bhtn)}%`)}
    ${sec('Thuế thu nhập cá nhân')}
    ${row('Thu nhập chịu thuế', t.chiuThue, `Tổng thu nhập − khoản không tính thuế (✱) ${money(t.mienThue)}`)}
    ${row('Các khoản giảm trừ', t.giamTru, `Bản thân + ${t.npt} người phụ thuộc + bảo hiểm + giảm trừ khác`)}
    ${row('Thu nhập tính thuế', t.tntt, 'max(0, chịu thuế − giảm trừ)')}
    ${row('Thuế TNCN', -t.thue, state.taxMode === 'manual' ? 'Nhập số thuế thực tế' : 'Biểu lũy tiến 5 bậc: 5% · 10% · 20% · 30% · 35%')}
    ${r.khauTru ? row('Khấu trừ khác', -r.khauTru, 'Đoàn phí, tạm ứng…') : ''}
    ${row('Thực nhận', r.thucNhan, 'Tổng thu nhập − bảo hiểm − thuế − khấu trừ khác', 'net-row')}`;

  if (!$('#panel-compare').hidden) renderCompare();
  if (!$('#panel-forecast').hidden) renderForecast();
}

/* ---------- tab + địa chỉ #hash ---------- */
const tabs = $$('[role=tab]');
const HASH = { calculator: 'tab-calc', decode: 'tab-decode', compare: 'tab-compare', forecast: 'tab-forecast', library: 'tab-library' };
function selectTab(tab, push = true) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
  });
  if (tab.id === 'tab-compare') renderCompare();
  if (tab.id === 'tab-forecast') renderForecast();
  if (tab.id === 'tab-library') renderDocs();
  if (tab.id === 'tab-decode' && !$('#dcTarget').value && last) $('#dcTarget').value = last.thucNhan;
  const h = Object.keys(HASH).find((k) => HASH[k] === tab.id);
  if (push && location.hash !== `#${h}`) history.replaceState(null, '', `#${h}`);
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const n = tabs[(i + d + tabs.length) % tabs.length];
    n.focus(); selectTab(n);
  });
});
const fromHash = () => { const id = HASH[location.hash.slice(1)]; if (id) selectTab($(`#${id}`), false); };
window.addEventListener('hashchange', fromHash);

/* ---------- lưu trữ & kịch bản ---------- */
function loadSaved() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; }
}
function storeSaved(list) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); return true; } catch { return false; }
}
function refreshSaved() {
  const list = loadSaved();
  $('#savedList').innerHTML = list.length
    ? list.map((s) => opt(s.id, `${s.name} · ${new Date(s.savedAt).toLocaleString('vi-VN')}`)).join('')
    : '<option value="">(chưa có bản nào)</option>';
  $('#cmpChoices').innerHTML = '<legend>Bản đã lưu (tối đa 3)</legend>' + (list.length
    ? list.map((s) => `<label class="check"><input type="checkbox" class="cmpPick" value="${esc(s.id)}"> ${esc(s.name)}</label>`).join('')
    : '<p class="hint">Chưa có bản đã lưu — lưu ở tab Tính lương (mục 5).</p>');
}
const say = (msg) => { $('#saveMsg').textContent = msg; };

$('#btnSave').addEventListener('click', () => {
  const name = $('#scName').value.trim() || `Kịch bản ${new Date().toLocaleString('vi-VN')}`;
  const list = loadSaved();
  list.unshift({ id: crypto.randomUUID?.() ?? String(Date.now()), name, savedAt: Date.now(), input: structuredClone(state) });
  say(storeSaved(list) ? `Đã lưu “${name}” trên trình duyệt này.` : 'Không lưu được (trình duyệt chặn bộ nhớ cục bộ).');
  refreshSaved();
});
$('#btnOpen').addEventListener('click', () => {
  const s = loadSaved().find((x) => x.id === $('#savedList').value);
  if (!s) return say('Chưa chọn bản đã lưu.');
  load(s.input, `Đã mở “${s.name}”.`);
});
$('#btnDelete').addEventListener('click', () => {
  const id = $('#savedList').value;
  const list = loadSaved();
  const s = list.find((x) => x.id === id);
  if (!s) return say('Chưa chọn bản đã lưu.');
  storeSaved(list.filter((x) => x.id !== id)); refreshSaved(); say(`Đã xóa “${s.name}”.`);
});

function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([text], { type })), download: name.replace(/[^\p{L}\p{N} _.-]/gu, ''),
  });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const scenarioJson = () => JSON.stringify({ app: 'tmt-luong', version: 2, name: $('#scName').value.trim(), input: state }, null, 2);
$('#btnExport').addEventListener('click', () => {
  download(`${$('#scName').value.trim() || `luong-${state.month}`}.json`, scenarioJson(), 'application/json');
  say('Đã xuất kịch bản (.json). Nếu không thấy file, dùng “Sao chép kịch bản”.');
});
function loadScenarioText(text, from) {
  try {
    const data = JSON.parse(text);
    const input = data.input ?? data;
    if (typeof input !== 'object' || !/^\d{4}-\d{2}$/.test(input.month ?? '')) throw new Error('thiếu tháng tính lương');
    load(input, `Đã nạp kịch bản từ ${from}.`);
    if (data.name) $('#scName').value = data.name;
  } catch (err) {
    say(`Kịch bản không hợp lệ: ${err.message}`);
  }
}
$('#fileImport').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (f) loadScenarioText(await f.text(), f.name);
  e.target.value = '';
});
async function copyText(text, area, done) {
  if (area) area.value = text;
  try { await navigator.clipboard.writeText(text); done('Đã sao chép vào bộ nhớ tạm.'); }
  catch { area?.select(); done('Trình duyệt chặn sao chép — nội dung đã hiện trong ô, bấm Ctrl+C.'); }
}
$('#btnCopy').addEventListener('click', () => copyText(scenarioJson(), $('#scText'), say));
$('#btnPaste').addEventListener('click', () => loadScenarioText($('#scText').value, 'ô văn bản'));
$('#btnReset').addEventListener('click', () => load(DEFAULT_INPUT, 'Đã đưa về mặc định.'));

/* ---------- in ---------- */
$('#btnPrint').addEventListener('click', () => {
  const r = last;
  const ctx = CONTEXTS.find((c) => c.key === state.context);
  $('#printArea').innerHTML = `<h1>Bảng tính lương tham khảo · tháng ${vnMonth(state.month)}</h1>
    <p>${esc(CAP_HOC[state.capHoc].label)} · ${r.scale ? `${state.heSoMode === 'rank' ? `Hạng ${state.hang}, ` : ''}bảng ${r.scale} bậc ${state.bac}` : 'Hệ số nhập trực tiếp'}
    · hệ số ${num(r.heSo)} · ưu đãi ${r.uuDai}%${state.uuDaiMode === 'group' && ctx ? ` (${esc(ctx.label)})` : ''} · thâm niên ${r.thamNien}%
    · vùng ${state.vung} · ${r.tax.npt} người phụ thuộc · lương cơ sở ${money(r.policy.lcs)}</p>
    <table class="lines">${$('#linesTable').innerHTML}</table>
    <p>In lúc ${new Date().toLocaleString('vi-VN')} — TMT-LƯƠNG · SHARE + LEARN. Kết quả tham khảo, không thay thế bảng lương của đơn vị.</p>`;
  $$('#printArea details').forEach((d) => { d.open = true; });
  window.print();
  // Trong khung nhúng (vd. xem trên claude.ai) lệnh in bị chặn mà không báo lỗi.
  if (window.self !== window.top) say('Nếu hộp thoại in không mở: khung xem đang chặn lệnh in — mở trang ở tab riêng (bản Vercel) để in.');
});

/* ---------- giải mã ---------- */
$('#dcSample').addEventListener('click', () => {
  load({ ...DEFAULT_INPUT, heSoMode: 'scale', scale: 'A2.2', bac: 3, pccvKey: 'tp', khuVuc: 0.1, thamNienPct: 13 },
    'Đã nạp mẫu khu vực ở tab Tính lương.');
  $('#dcTarget').value = 17499556; $('#dcTnMin').value = 13; $('#dcTnMax').value = 14; $('#dcHeSo').value = 4.68; $('#dcTol').value = 0;
  $('#dcContexts').checked = false; $('#dcKeepTn').checked = false; $('#dcKeepBac').checked = false;
  $('#dcMsg').textContent = 'Đã nạp mẫu. Bấm “Tìm tổ hợp phù hợp”.';
});
const dcRow = (f, i, apply) => `<tr><td>${f.scale} · ${f.bac}</td><td>${num(f.heSo)}</td><td>${f.uuDai}%</td><td>${f.thamNien}%</td>
  <td>${f.tnvk}%</td><td>${money(f.value)}</td><td>${f.diff > 0 ? '+' : ''}${money(f.diff)}</td>
  <td>${apply ? `<button type="button" class="btn ghost sm" data-apply="${i}">Áp dụng</button>` : ''}</td></tr>`;
const dcHead = '<thead><tr><th>Bảng · bậc</th><th>Hệ số</th><th>Ưu đãi</th><th>Thâm niên</th><th>Vượt khung</th><th>Số tiền</th><th>Lệch</th><th></th></tr></thead>';
$('#btnDecode').addEventListener('click', () => {
  const target = Number($('#dcTarget').value);
  if (!target) { $('#dcMsg').textContent = 'Nhập số tiền cần giải mã.'; return; }
  const tnMin = Number($('#dcTnMin').value) || 0, tnMax = Number($('#dcTnMax').value) || 0;
  if (tnMin > tnMax) { $('#dcMsg').textContent = 'Thâm niên tối thiểu phải nhỏ hơn hoặc bằng tối đa.'; return; }
  const { matches, nearest, tried } = decode(state, {
    target, field: $('#dcField').value, tolerance: Number($('#dcTol').value) || 0, tnMin, tnMax,
    knownHeSo: Number($('#dcHeSo').value) || null, allScales: $('#dcAllScales').checked, tryContexts: $('#dcContexts').checked,
    keepThamNien: $('#dcKeepTn').checked, keepBac: $('#dcKeepBac').checked,
    searchBeyond: $('#dcBeyond').checked, beyondMax: Number($('#dcVkMax').value) || 15,
  });
  $('#dcMsg').textContent = matches.length
    ? `Đã thử ${tried.toLocaleString('vi-VN')} tổ hợp; ${matches.length} khả năng trong ngưỡng (hiện tối đa 20).`
    : `Đã thử ${tried.toLocaleString('vi-VN')} tổ hợp; không có tổ hợp trong ngưỡng. Xem kết quả gần nhất, hoặc kiểm tra chức vụ, khu vực, người phụ thuộc, khấu trừ.`;
  $('#dcTable').innerHTML = matches.length ? dcHead + `<tbody>${matches.map((f, i) => dcRow(f, i, true)).join('')}</tbody>` : '';
  $('#dcNearWrap').hidden = !nearest.length;
  $('#dcNearWrap').open = !matches.length;
  $('#dcNear').innerHTML = dcHead + `<tbody>${nearest.map((f) => dcRow(f, 0, false)).join('')}</tbody>`;
  $$('[data-apply]', $('#dcTable')).forEach((btn) => btn.addEventListener('click', () => {
    const f = matches[Number(btn.dataset.apply)];
    Object.assign(state, { heSoMode: 'scale', scale: f.scale, bac: f.bac, uuDaiMode: 'manual', uuDaiPct: f.uuDai, thamNienPct: f.thamNien, tnvkPct: f.tnvk });
    writeForm(); render(); selectTab($('#tab-calc')); $('#tab-calc').focus();
  }));
});

/* ---------- so sánh ---------- */
$('#cmpChoices').addEventListener('change', (e) => {
  if ($$('.cmpPick:checked').length > 3) e.target.checked = false;
  renderCompare();
});
$('#cmpRaise').addEventListener('change', renderCompare);
function renderCompare() {
  const list = loadSaved();
  const cols = [{ name: 'Đang nhập', r: calculate(state) }];
  if ($('#cmpRaise').checked) {
    const sk = resolvedScale(state);
    cols.push(sk && state.bac < SCALES[sk].steps
      ? { name: `Nâng lên bậc ${state.bac + 1}`, r: calculate({ ...state, bac: state.bac + 1 }) }
      : { name: 'Vượt khung +1%', r: calculate({ ...state, tnvkPct: state.tnvkPct ? state.tnvkPct + 1 : 5 }) });
  }
  $$('.cmpPick:checked').map((x) => list.find((s) => s.id === x.value)).filter(Boolean)
    .forEach((s) => cols.push({ name: s.name, r: calculate(s.input) }));
  const amount = (k) => (r) => r.lines.find((l) => l.key === k)?.amount ?? 0;
  const rows = [
    ['Tháng', (r) => vnMonth(r.input.month), false],
    ['Bảng · bậc', (r) => r.scale ? `${r.scale} · ${r.input.bac}` : 'Nhập hệ số', false],
    ['Hệ số lương', (r) => num(r.heSo), false],
    ['Ưu đãi nghề', (r) => `${r.uuDai}%`, false],
    ['Thâm niên', (r) => `${r.thamNien}%`, false],
    ['Lương theo hệ số', amount('luong'), true],
    ['Phụ cấp chức vụ', amount('pccv'), true],
    ['Vượt khung', amount('tnvk'), true],
    ['Thâm niên nhà giáo', amount('thamnien'), true],
    ['Ưu đãi nghề (tiền)', amount('uudai'), true],
    ['Phụ cấp khu vực', amount('khuvuc'), true],
    ['Tổng thu nhập', (r) => r.tongThuNhap, true],
    ['Bảo hiểm', (r) => r.bh.tong, true],
    ['Thuế TNCN', (r) => r.tax.thue, true],
    ['Khấu trừ khác', (r) => r.khauTru, true],
    ['Thực nhận', (r) => r.thucNhan, true],
  ];
  const head = `<thead><tr><th>Khoản</th>${cols.map((c, i) => `<th>${esc(c.name)}</th>${i ? '<th>Chênh</th>' : ''}`).join('')}</tr></thead>`;
  const body = rows.map(([label, f, isMoney]) => {
    const base = f(cols[0].r);
    return `<tr${label === 'Thực nhận' ? ' class="net-row"' : ''}><th scope="row">${label}</th>${cols.map((c, i) => {
      const v = f(c.r);
      const cell = isMoney ? money(v) : esc(v);
      if (!i) return `<td>${cell}</td>`;
      const d = isMoney ? v - base : null;
      return `<td>${cell}</td><td class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d === null ? '' : (d > 0 ? '+' : '') + money(d)}</td>`;
    }).join('')}</tr>`;
  }).join('');
  $('#cmpTable').innerHTML = head + `<tbody>${body}</tbody>`;
}

/* ---------- dự báo ---------- */
['#fcRaise', '#fcSenior', '#fcMonths', '#fcBeyond'].forEach((s) => $(s).addEventListener('input', renderForecast));
let fcRows = [];
function renderForecast() {
  const months = Number($('#fcMonths').value) || 36;
  const nextRaise = $('#fcRaise').value || null, nextSenior = $('#fcSenior').value || null;
  fcRows = forecast(state, { months, nextRaise, nextSenior, assumeBeyond: $('#fcBeyond').checked });
  const r0 = calculate(state);
  $('#fcStart').textContent = `Xuất phát: tháng ${vnMonth(state.month)} · ${CAP_HOC[state.capHoc].label} · ${r0.scale ? `bảng ${r0.scale}, bậc ${state.bac}` : 'hệ số nhập'}, hệ số ${num(r0.heSo)} · thâm niên ${r0.thamNien}% · ưu đãi ${r0.uuDai}% · lương cơ sở ${money(r0.policy.lcs)}.`
    + (nextRaise || nextSenior ? '' : ' Chưa nhập mốc nào — thu nhập giữ nguyên.');
  const total = fcRows.reduce((s, r) => s + r.thucNhan, 0);
  const lastRow = fcRows.at(-1);
  $('#fcKpis').innerHTML = [
    ['Thực nhận tháng đầu', fcRows[0].thucNhan], [`Thực nhận tháng ${vnMonth(lastRow.month)}`, lastRow.thucNhan],
    ['Tăng so với tháng đầu', lastRow.thucNhan - fcRows[0].thucNhan], [`Cộng dồn ${months} tháng`, total],
  ].map(([k, v]) => `<li><span>${k}</span><b>${money(v)}</b></li>`).join('');
  // Bảng: tháng đầu, các tháng có sự kiện, tháng cuối.
  const shown = fcRows.filter((r, i) => i === 0 || r.events.length || i === fcRows.length - 1);
  $('#fcTable').innerHTML = `<thead><tr><th>Tháng</th><th>Sự kiện</th><th>Bậc</th><th>Hệ số</th><th>Thâm niên</th><th>Vượt khung</th><th>Tổng thu nhập</th><th>Thực nhận</th></tr></thead>
    <tbody>${shown.map((r) => `<tr><td>${vnMonth(r.month)}</td><td class="ev">${esc(r.events.join(', ') || '—')}</td><td>${r.bac ?? '—'}</td><td>${num(r.heSo)}</td>
      <td>${r.thamNien}%</td><td>${r.tnvk}%</td><td>${money(r.tongThuNhap)}</td><td><b>${money(r.thucNhan)}</b></td></tr>`).join('')}</tbody>`;
  drawChart();
}
function drawChart() {
  const fig = $('#fcChart');
  const W = Math.max(320, fig.clientWidth || 640), H = 200, padL = 8, padB = 22, top = 24;
  const min = Math.min(...fcRows.map((r) => r.thucNhan)) * 0.95, max = Math.max(...fcRows.map((r) => r.thucNhan));
  const bw = (W - padL * 2) / fcRows.length;
  const y = (v) => top + (H - top) * (1 - (v - min) / (max - min || 1));
  fig.innerHTML = `<svg viewBox="0 0 ${W} ${H + padB}" width="${W}" height="${H + padB}" role="img"
    aria-label="Thực nhận theo tháng, từ ${money(fcRows[0].thucNhan)} đến ${money(fcRows.at(-1).thucNhan)}">
    <text x="${padL}" y="14" class="ax">Thực nhận (triệu đồng/tháng) · thanh đậm là tháng có thay đổi</text>
    ${fcRows.map((r, i) => {
      const x = padL + i * bw;
      const yy = y(r.thucNhan);
      const label = i % 12 === 0 ? `<text x="${i ? x + bw / 2 : x}" y="${H + 16}" text-anchor="${i ? 'middle' : 'start'}" class="ax">${vnMonth(r.month)}</text>` : '';
      const val = r.events.length || i === 0 ? `<text x="${x + bw / 2}" y="${yy - 4}" text-anchor="middle" class="val">${(r.thucNhan / 1e6).toFixed(1)}</text>` : '';
      return `<g><title>${vnMonth(r.month)}: ${money(r.thucNhan)}</title><rect x="${x + bw * 0.1}" y="${yy}" width="${Math.max(1, bw * 0.8)}" height="${H - yy}" class="bar${r.events.length ? ' hot' : ''}"/>${label}${val}</g>`;
    }).join('')}</svg>`;
}
new ResizeObserver(() => { if (fcRows.length && !$('#panel-forecast').hidden) drawChart(); }).observe($('#fcChart'));
const fcName = () => `du-bao-luong-${state.month}-${$('#fcMonths').value}thang.csv`;
$('#fcCsv').addEventListener('click', () => {
  download(fcName(), '﻿' + forecastCsv(fcRows), 'text/csv;charset=utf-8'); // BOM để Excel đọc đúng tiếng Việt
  $('#fcMsg').textContent = 'Đã tải CSV. Nếu không thấy file, dùng “Sao chép CSV”.';
});
$('#fcCopy').addEventListener('click', () => copyText(forecastCsv(fcRows), null, (m) => { $('#fcMsg').textContent = m; }));

/* ---------- thư viện văn bản ---------- */
const STATUS_GROUP = { current: 'current', partial: 'current', future: 'future', expired: 'expired', draft: 'draft', guidance: 'guidance' };
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
['#docSearch', '#docFilter'].forEach((s) => $(s).addEventListener('input', renderDocs));
function renderDocs() {
  const q = fold($('#docSearch').value.trim());
  const f = $('#docFilter').value;
  const list = DOCS.filter((d) => (f === 'all' || STATUS_GROUP[d.status] === f)
    && (!q || fold([d.code, d.title, d.topic, d.summary, d.used].join(' ')).includes(q)));
  $('#docCount').textContent = `${list.length}/${DOCS.length} văn bản · đối chiếu ${vnDate(DOCS_CHECKED)} · bấm liên kết để mở nguồn chính thức`;
  $('#docList').innerHTML = list.map((d) => `<article class="doc">
    <h4><span class="code">${esc(d.code)}</span> <span class="pill ${d.status}">${STATUS_LABEL[d.status]}</span></h4>
    <p><b>${esc(d.title)}</b> · ${esc(d.topic)}</p>
    <div class="meta">${d.issued ? `<span>Ban hành: ${vnDate(d.issued)}</span>` : ''}${d.effective ? `<span>Hiệu lực: ${vnDate(d.effective)}</span>` : ''}
      ${d.applies ? `<span>Áp dụng mức hưởng từ: ${vnDate(d.applies)}</span>` : ''}${d.end ? `<span>Hết hiệu lực: ${vnDate(d.end)}</span>` : ''}</div>
    <p>${esc(d.summary)}</p>
    <p><i>Trong công cụ:</i> ${esc(d.used)}</p>
    <p><a href="${esc(d.url)}" target="_blank" rel="noopener">Mở nguồn chính thức ↗</a>${d.extra ? ` · <a href="${esc(d.extra)}" target="_blank" rel="noopener">Bản PDF ↗</a>` : ''}</p>
  </article>`).join('') || '<p class="hint">Không có văn bản phù hợp.</p>';
}

/* ---------- khởi động ---------- */
$('#fcRaise').min = state.month;
$('#fcSenior').min = state.month;
writeForm();
updateTnPreview();
refreshSaved();
render();
fromHash();
