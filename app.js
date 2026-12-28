/* Giao diện và tính năng. Nội dung bài học nằm ở noi-dung/*.js (window.ND). */
{
const ND = window.ND, K = ND.khac, KHOA = 'ielts-v1', KHOAM = window.IELTS_KHOA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const main = $('#main'), OFF = location.protocol === 'file:';
const homnay = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
const ngay = t => new Date(t).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' });
const nua = x => Math.floor(x * 2 + .5) / 2, so = x => String(x).replace('.', ',');
let baoT; const bao = t => { const b = $('#bao'); b.textContent = t; b.classList.add('on'); clearTimeout(baoT); baoT = setTimeout(() => b.classList.remove('on'), 2600); };

/* Lời báo chỉ dành cho trình đọc màn hình: kết quả chấm không hiện thêm gì trên trang */
const tbDoc = document.body.appendChild(h('<div aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></div>')), tho = s => String(s).replace(/<[^>]+>/g, ' '), docLen = t => { tbDoc.textContent = ''; setTimeout(() => tbDoc.textContent = t, 60); };

/* ---------- Lưu tiến độ: mỗi mục có mốc t, bản mới hơn thắng khi gộp ---------- */
const MUC = ['done', 'score', 'srs', 'ans', 'draft', 'tu', 'loi', 'cfg'];
/* Trên tài khoản, ba mục lớn chia thành nhiều document theo cụm buổi (số buổi mỗi cụm) để document nào cũng dưới 256 KB khi làm hết bài.
   Document cũ chưa chia (ielts-v1-ans, -draft, -loi) vẫn được đọc và gộp, không ghi đè, không xóa. */
const CHIA = { ans: 8, draft: 4, loi: 2 }, ngan = (m, k) => { const o = m === 'srs' && /^ox([abc][12])-/.exec(k); if (o) return 'srs-ox' + o[1]; const b = CHIA[m] && /^b(\d{2,3})(-|$)/.exec(k); return !CHIA[m] ? m : `${m}-${b ? 'b' + Math.ceil(b[1] / CHIA[m]) : 'k'}`; };
let S = Object.fromEntries(MUC.map(m => [m, {}])), ban = {}, noiluu = 'may', mayOk = true, db, uid;
/* Dữ liệu nhập từ file hay tài khoản: chỉ nhận khóa đúng dạng, mục điểm chỉ nhận số */
const soHet = v => Object.fromEntries(Object.entries(v).map(([a, b]) => [a, +b || 0]));
const sach = (m, v) => { const r = structuredClone(v); r.t = +v.t || 0; if (/^(done|score|srs)$/.test(m)) return soHet(r); if (m === 'tu' && !r.x) r.l = (Array.isArray(r.l) ? r.l : []).map(x => ({ ...soHet({ ...x, v: 0 }), v: (Array.isArray(x?.v) ? x.v : []).map(Number) })); return r; };
const gop = (kia, nguon) => { let doi = false; for (const m of MUC) for (const [k, v] of Object.entries(kia?.[m] || {})) { if (!v || typeof v !== 'object' || !/^[a-z0-9-]+$/i.test(k)) continue; const c = S[m][k]; if (!c || (+v.t || 0) > (c.t || 0)) { S[m][k] = sach(m, v); doi = true; if (!nguon) ban[ngan(m, k)] = 1; } } return doi; };
/* localStorage dùng chung giữa các tab: luôn gộp phần tab khác vừa ghi trước khi ghi đè */
let thoMay = null, hongMay; const docMay = () => { let c, j; try { c = localStorage.getItem(KHOAM); if (!c || c === thoMay) return; j = JSON.parse(c); if (!j || typeof j !== 'object') throw 0; } catch { if (c && c !== hongMay) { hongMay = c; try { localStorage.setItem(KHOA + '-hong', c); } catch { } setTimeout(() => bao('Không đọc được tiến độ cũ trong trình duyệt. Nếu có file tiến độ thì vào Sao lưu để nhập lại'), 900); } return; } thoMay = c; return { doi: gop(j, 'may'), thieu: MUC.some(m => Object.entries(S[m]).some(([k, y]) => !j[m]?.[k] || (y.t || 0) > (j[m][k].t || 0))) }; };
let KHOAC = false; const luuMay = () => { if (KHOAC) return true; docMay(); const cu = mayOk; try { const c = JSON.stringify(S); if (c !== thoMay) { localStorage.setItem(KHOAM, c); thoMay = c; } mayOk = true; } catch { mayOk = false; } if (cu !== mayOk) { hienLuu(); if (!mayOk && noiluu !== 'tk') bao('Trình duyệt không lưu được tiến độ. Hãy vào Sao lưu và tải file về'); } return mayOk; };
docMay();
const hoan = (f, cho, max) => { let t, d = 0; return () => { d ||= Date.now(); clearTimeout(t); t = setTimeout(() => { d = 0; f(); }, Math.max(0, Math.min(cho, d + max - Date.now()))); }; };
const henMay = hoan(() => luuMay(), 250, 2000), henDb = hoan(() => dayDb(), 8000, 45000);
const get = (m, k) => { const v = S[m][k]; return v && !v.x ? v : null; };
const put = (m, k, v) => { S[m][k] = { ...v, t: Math.max(Date.now(), (S[m][k]?.t || 0) + 1) }; ban[ngan(m, k)] = 1; henMay(); henDb(); };
const del = (m, k) => put(m, k, { x: 1 });
const xa = new Map(), dangGhi = new Set(); let daDoc = false, henThu, lanThu = 0, huyKy, henKy, lanKy = 0;
const hanGio = (p, ms) => { let t; return Promise.race([p, new Promise((_, ko) => t = setTimeout(() => ko(Error('quá giờ')), ms))]).finally(() => clearTimeout(t)); };
async function dayDb() {
  if (!db || !uid || !daDoc) return; const ds = Object.keys(ban).filter(n => !dangGhi.has(n)).slice(0, 4 - dangGhi.size); if (!ds.length) return; clearTimeout(henThu);
  const kq = await Promise.all(ds.map(async n => {
    const m = n.split('-')[0], v = Object.fromEntries(Object.entries(S[m]).filter(([k]) => ngan(m, k) === n)); dangGhi.add(n); delete ban[n];
    try { await hanGio(db.doc(`data/users/${uid}/${KHOA}-${n}`).set({ v: JSON.parse(JSON.stringify(v)) }), 15e3); return true; } catch { ban[n] = 1; return false; } finally { dangGhi.delete(n); }
  }));
  if (kq.every(Boolean)) { noiluu = 'tk'; lanThu = 0; if (Object.keys(ban).length) henThu = setTimeout(dayDb, 400); } else { noiluu = 'loi'; henThu = setTimeout(dayDb, Math.min(60e3, 2e3 * 2 ** lanThu++)); } hienLuu();
}
const hienLuu = () => { const t = { may: uid || window.IELTS_KHOA !== 'ielts-v1:khach' ? 'Tiến độ đang lưu trong trình duyệt này, sẽ đưa lên tài khoản khi có mạng.' : 'Bạn đang học thử. Tiến độ chỉ lưu trong trình duyệt này.', tk: 'Tiến độ đã lưu vào tài khoản, mở máy khác vẫn còn.', loi: 'Chưa lưu được vào tài khoản. Bản trong trình duyệt vẫn còn, web sẽ thử lại.' }; $$('[data-luu]').forEach(e => e.textContent = noiluu === 'tk' || mayOk ? t[noiluu] : 'Trình duyệt không lưu được tiến độ (hết chỗ hoặc bị chặn). Hãy tải file tiến độ ở mục Sao lưu trước khi đóng trang.'); };
/* Dữ liệu mới từ tab khác, máy khác: vẽ lại khi người học không đang gõ, thi, nghe, ghi âm hay lật thẻ */
let hoanVe = false, tuXa = false, ngayVe; /* hoanVe: bỏ qua vì đang ở ô nhập, vẽ lại khi quay về tab; tuXa: đang vẽ lại do nơi khác, không ghi vị trí đang mở */
/* Ô viết chỉ lưu khi chính ô đó vừa được sửa, để bản cũ ở tab khác không đè bản mới */
const moiGo = e => e.value !== e.defaultValue, daGhi = e => { e.defaultValue = e.value; };
const veTuXa = ep => { const o = document.activeElement?.tagName, go = /INPUT|TEXTAREA|SELECT/.test(o) && !(ep && o === 'TEXTAREA'); if (go) hoanVe = true; if (go || dangThi() || !AU.paused || $('.ghi:not([hidden]),#on>.the,#on>.nh,#lamlai>*', main)) return veNav(); const y = scrollY; hoanVe = false; tuXa = true; try { ve(); } finally { tuXa = false; } scrollTo({ top: y, behavior: 'instant' }); };
const nhanMay = () => { const r = docMay(); if (r?.thieu) henMay(); if (r?.doi) veTuXa(); };
addEventListener('storage', e => { if (e.key === KHOAM) nhanMay(); });
const dongTrang = () => { nhapDo.forEach(f => { try { f(); } catch { } }); luuMay(); dayDb(); };
addEventListener('pagehide', dongTrang); document.addEventListener('visibilitychange', () => { if (document.hidden) dongTrang(); else { nhanMay(); if (hoanVe) veTuXa(true); else if (view === 'hom-nay' && ngayVe !== homnay()) veTuXa(); dayDb(); } });
/* Mục nào ở máy này mới hơn trên tài khoản thì đánh dấu để ghi lên; document chưa có chỉ xét ở lần đọc đầu */
const soXa = dau => { for (const m of MUC) for (const [k, y] of Object.entries(S[m])) { const n = ngan(m, k), v = xa.get(n); if (ban[n] || dangGhi.has(n) || (!v && !dau)) continue; if (!v?.[k] || (y.t || 0) > (+v[k].t || 0)) ban[n] = 1; } };
function theoDoi() {
  try { huyKy?.(); } catch { } clearTimeout(henKy);
  const u = db.collection('data/users/' + uid).onSnapshot(s => {
    let doi = false; for (const x of s.docs) if (x.id.startsWith(KHOA + '-')) { const n = x.id.slice(KHOA.length + 1), v = x.data()?.v; if (!s.metadata.fromCache) xa.set(n, v || {}); doi = gop({ [n.split('-')[0]]: v }, 'db') || doi; }
    if (!s.metadata.fromCache) { const dau = !daDoc; daDoc = true; lanKy = 0; soXa(dau); if (dau) { noiluu = 'tk'; dayDb(); } else if (Object.keys(ban).length) henDb(); }
    if (doi) { luuMay(); veTuXa(); } hienLuu();
  }, () => { noiluu = 'loi'; daDoc = false; hienLuu(); clearTimeout(henKy); henKy = setTimeout(theoDoi, Math.min(60e3, 3e3 * 2 ** lanKy++)); });
  huyKy = typeof u === 'function' ? u : null;
}
async function ketNoi() { try { if (!window.claude?.use || db) return; const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); uid = await u?.id(); if (!d || !uid || db) return; db = d; theoDoi(); } catch { noiluu = 'may'; hienLuu(); } }
ketNoi(); addEventListener('online', () => { lanThu = lanKy = 0; if (!db) ketNoi(); else if (!daDoc) theoDoi(); else dayDb(); });
window.IELTS_XOA = () => { nhapDo = []; ban = {}; db = null; S = Object.fromEntries(MUC.map(m => [m, {}])); KHOAC = true; try { localStorage.removeItem(KHOAM); indexedDB.deleteDatabase(KHOAM + '-ghiam'); } catch { } };

/* ---------- Chỉ mục ---------- */
const BAI = new Map(ND.bai.map(b => [b.id, b])), DE = new Map(ND.de.map(s => [s.id, s])), VIET = new Map(ND.viet.map(v => [v.id, v])), NOI = new Map(ND.noi.map(n => [n.id, n])), TU = new Map(ND.tv.tu.map(w => [w.id, w])), CAU = new Map();
const ghiCau = l => { for (const s of l) for (const g of s.g || []) for (const q of g.q) CAU.set(q.id, { q, g, s }); }; ghiCau([...ND.bai, ...ND.de]);
const BUOI = K.lt.flatMap(c => c.b.map(b => ({ ...b, c })));
/* Hình của từng mục: nét vẽ lấy từ Lucide (giấy phép ISC). Đổi hình thì đổi ở đây, tên theo màu tuyến hoặc theo id mục */
const ICO = {"nt": "<path d='M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5'/><path d='M9 18h6'/><path d='M10 22h4'/>", "tv": "<circle cx='7' cy='12' r='3'/><path d='M10 9v6'/><circle cx='17' cy='12' r='3'/><path d='M14 7v8'/><path d='M22 17v1c0 .5-.5 1-1 1H3c-.5 0-1-.5-1-1v-1'/>", "ls": "<path d='M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3'/>", "rd": "<path d='M12 5v16'/><path d='M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z'/>", "wr": "<path d='M13 21h8'/><path d='m15 5 4 4'/><path d='M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z'/>", "sp": "<path d='M12 19v3'/><path d='M19 10v2a7 7 0 0 1-14 0v-2'/><rect x='9' y='2' width='6' height='13' rx='3'/>", "np": "<path d='M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2'/><rect x='14' y='2' width='8' height='8' rx='1'/>", "bt": "<rect width='8' height='4' x='8' y='2' rx='1' ry='1'/><path d='M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'/><path d='M12 11h4'/><path d='M12 16h4'/><path d='M8 11h.01'/><path d='M8 16h.01'/>", "nentang": "<path d='M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z'/><path d='M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12'/><path d='M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17'/>", "homnay": "<path d='M8 2v3'/><path d='M16 2v3'/><rect x='3' y='3' width='18' height='18' rx='2'/><path d='M3 9h18'/><path d='m9 15 2 2 4-4'/>", "lotrinh": "<path d='M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15'/><circle cx='18' cy='19' r='3'/><circle cx='6' cy='5' r='3'/>", "canhan": "<circle cx='12' cy='8' r='5'/><path d='M20 21a8 8 0 0 0-16 0'/>", "luyenviet": "<path d='M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7'/><path d='M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z'/>", "luyende": "<line x1='10' x2='14' y1='2' y2='2'/><line x1='12' x2='15' y1='14' y2='11'/><circle cx='12' cy='14' r='8'/>", "dapan": "<path d='M13 5h8'/><path d='M13 12h8'/><path d='M13 19h8'/><path d='m3 17 2 2 4-4'/><path d='m3 7 2 2 4-4'/>", "thuatngu": "<path d='M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20'/><path d='m8 13 4-7 4 7'/><path d='M9.1 11h5.7'/>", "huongdan": "<circle cx='12' cy='12' r='10'/><path d='m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z'/>", "choxacnhan": "<path d='M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719'/><path d='M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5'/><path d='M12 17h.01'/>", "saoluu": "<path d='M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z'/><path d='M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7'/><path d='M7 3v4a1 1 0 0 0 1 1h7'/>", "xong": "<path d='M20 6 9 17l-5-5'/>"};
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ICO.nt}</svg>`;
const MUCB = [['nen-tang', 'Nền tảng', 'nt'], ['ngu-phap', 'Ngữ pháp', 'np'], ['tu-vung', 'Từ vựng', 'tv'], ['listening', 'Listening', 'ls'], ['reading', 'Reading', 'rd'], ['writing', 'Writing', 'wr'], ['speaking', 'Speaking', 'sp'], ['luyen-viet', 'Luyện viết', 'wr']];
const TAB = ['band', 0, ['ca-nhan', '', ''], ['luyen-de', 'Luyện đề', ''], ['dap-an', 'Đáp án', ''], ['thuat-ngu', 'Thuật ngữ', ''], ['huong-dan', 'Hướng dẫn', ''], ['ve-web', 'Về web này', ''], ['sao-luu', 'Tài khoản', '']];
const MAU = { 'nen-tang': 'nt', 'tu-vung': 'tv', listening: 'ls', reading: 'rd', writing: 'wr', speaking: 'sp', 'luyen-them': 'nt' }; const MAUB = { k: 'nt', v: 'tv', l: 'ls', r: 'rd', w: 'wr', s: 'sp' }, TENB = { k: 'Kiến thức', v: 'Từ vựng', l: 'Nghe', r: 'Đọc', w: 'Viết', s: 'Nói' };
const TENKN = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const dem = tab => { const l = ND.bai.filter(b => b.tab === tab); return [l.filter(b => get('done', b.id)).length, l.length]; };
const xongBai = (id, v = true) => { v ? put('done', id, { d: 1 }) : del('done', id); };
/* Từ vựng theo band: ND.ox là mục lục (id theo cấp và chủ đề); nội dung từng cấp ở noi-dung/ox-<cấp>.js, nạp khi cần */
const OX = ND.ox, OXI = Object.fromEntries(OX.b.map(([b]) => [b, Object.fromEntries(Object.entries(OX.i[b]).map(([m, l]) => [m, l.split(' ').map(x => /^t[vl]-/.test(x) ? x : `ox${b}-${x}`)]))])), OXT = new Map(OX.b.flatMap(([b]) => Object.entries(OXI[b]).flatMap(([m, l]) => l.map(i => [i, [b, m]]))));
const den = () => Object.keys(S.srs).filter(k => { const c = get('srs', k); return c && c.due <= homnay() && OXT.has(k); });
const THEM = K.them.flatMap(c => c.b.map(b => ({ ...b, c }))); /* buổi đọc thêm, không tính vào lộ trình */
const KT = (K.kt5 || []).map((b, i) => ({ ...b, i, kt: 1, c: K.lt[i] })); /* bài kiểm tra cuối band, mỗi band một bài, không tính vào số buổi */
const BU = new Map([...BUOI, ...THEM, ...KT].map(b => [b.id, b]));
const tenBu = (b, thuong) => b.kt ? `${thuong ? 'b' : 'B'}ài kiểm tra band ${b.c.bd}` : `${thuong ? 'b' : 'B'}uổi ${b.so}`, lienBu = b => `<a href="#${b.id}">‹ ${b.kt ? tenBu(b) : `Buổi ${b.so}: ${b.t}`}</a>`;
/* Đạt hay chưa: bước đã đánh dấu xong mà đúng dưới 60% hoặc bỏ trống câu hỏi thì không hiện ✓. Chỉ là nhãn, không chặn việc học tiếp */
const DAT = .6, canOn = id => { const c = get('score', id); return c?.n ? (c.ok / c.n < DAT ? 'cần ôn' : '') : BAI.get(id)?.g?.length ? 'chưa làm câu hỏi' : ''; };
const lopX = (xong, id) => !xong ? '' : canOn(id) ? 'can' : 'xong';
const xongBuoc = v => { if (v.k !== 'v') return !!get('done', v.l); const l = ND.tv.tu.filter(w => w.cd === v.l); return l.length > 0 && l.every(w => get('srs', w.id)); };
const buocTiep = b => b.v.find(v => !xongBuoc(v));
const quaB = c => !!get('cfg', 'qua-' + c.id)?.v; /* band người học đã chọn bỏ qua sau khi đạt bài kiểm tra */
const buoiTiep = () => BUOI.find(b => !get('done', b.id) && !quaB(b.c));
/* Việc tiếp theo của buổi: bước chưa xong, rồi tới phần bài tập về nhà chưa xong. Hết việc thì trả về undefined */
const btCan = b => btBuoi(b.id).filter(x => !x.them), btCon = b => btCan(b).find(x => demBT(x) < x.p.length);
const ghiPh = b => b.ct ? `học ${b.ph} phút + bài tập ${b.ct} phút` : `khoảng ${b.ph} phút`;
const viecTiep = b => { const v = buocTiep(b); if (v) return { l: v.l, t: TENB[v.k] }; const x = btCon(b); if (x) return { l: phanTiep(x).id, t: b.v.length ? `Bài tập ${x.t}` : x.t }; };
const daVao = b => b.v.some(xongBuoc) || btBuoi(b.id).some(demBT);
const demBuoi = b => { const l = btCan(b); const n = `${l.filter(x => demBT(x) === x.p.length).length}/${l.length} bài`; return b.v.length ? `${b.v.filter(xongBuoc).length}/${b.v.length} bước${l.length ? ` · ${n} tập cần làm` : ''}` : n; };
const soatBuoi = b => { if (!b.kt && !viecTiep(b) && !get('done', b.id)) { xongBai(b.id); bao(`Xong buổi ${b.so}`); } };

/* ---------- Hình: mỗi hình là một ô trong tấm ghép hinh/<tấm>.webp, chỉ mục ở noi-dung/hinh.js (thiếu file này web vẫn chạy) ---------- */
const HINH = ND.hinh || {}, HTU = HINH.tu || {}, HBU = HINH.buoi || {}, NGH = HINH.ng || [], LUOI = { t: [4, 4], b: [2, 3], ...HINH.o };
/* phụ: hình chỉ nhắc lại chữ ngay bên cạnh, trình đọc màn hình bỏ qua. Hình phóng 1% để mép ô bên cạnh không lộ ra */
const tamH = new Map(), duongH = t => `hinh/${encodeURIComponent(t)}.webp`; /* tấm đã xin: 'cho', 'co' hoặc 'hong' */
const napHinh = x => {
  if (!x || tamH.has(x[0])) return; const t = x[0], a = new Image(), o = () => $$('.oh[data-tam]').filter(e => e.dataset.tam === t); tamH.set(t, 'cho');
  a.onload = () => { tamH.set(t, 'co'); o().forEach(e => { e.style.backgroundImage = `url(${duongH(t)})`; e.removeAttribute('data-tam'); }); };
  a.onerror = () => { tamH.set(t, 'hong'); o().forEach(e => e.remove()); setTimeout(() => tamH.delete(t), 5e3); }; a.src = duongH(t);
};
const oHinh = (x, k, { phu } = {}) => { if (!x || tamH.get(x[0]) === 'hong') return ''; const [c, r] = LUOI[k], v = (i, n) => (i * 101 + .5) / (n * 101 - 100) * 100 + '%', co = tamH.get(x[0]) === 'co'; return `<span class="oh oh-${k}" ${phu ? 'aria-hidden="true"' : `role="img" aria-label="${esc(x[2])}"`}${co ? '' : ` data-tam="${esc(x[0])}"`} style="background-size:${c * 101}% ${r * 101}%;background-position:${v(x[1] % c, c)} ${v(Math.floor(x[1] / c), r)}${co ? `;background-image:url(${duongH(x[0])})` : ''}"></span>`; };
/* chỉ tải tấm khi ô hình sắp vào màn hình */
if (ND.hinh) { const xemH = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; xemH.unobserve(e.target); const t = e.target.dataset.tam; if (t) napHinh([t]); }), { rootMargin: '400px 0px' }); new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) [n, ...$$('.oh[data-tam]', n)].forEach(e => e.matches('.oh[data-tam]') && xemH.observe(e)); }))).observe(main, { childList: true, subtree: true }); }

/* ---------- Khung điều hướng ---------- */
let view = '';
/* Mục Cá nhân: tên tự đặt ở cfg.cn-ten, thông tin người học ở cfg.cn */
const CN = [['so-tay', 'Sổ tay'], ['nhat-ky-loi', 'Nhật ký lỗi'], ['lo-trinh-ca-nhan', 'Lộ trình cá nhân']], tenCN = () => String(get('cfg', 'cn-ten')?.v || '') || 'Cá nhân', TENGOC = $('.ten span').firstChild.data;
const veTen = () => { $('.ten span').firstChild.data = String(get('cfg', 'cn')?.ten || '') || TENGOC; };
function veNav() {
  veTen();
  const g = id => view === id ? ' class="on m-' : ' class="m-';
  const hm = m => ic(ICO[m[0].replaceAll('-', '')] ? m[0].replaceAll('-', '') : m[2]), hien = id => view === id ? ' aria-current="page"' : '';
  const moB = bandCot(), moL = luyenCot(), nay = buoiTiep(), dem = c => `${c.b.filter(x => get('done', x.id)).length}/${c.b.length} buổi`;
  /* Nút Học tiếp: tới trang Hôm nay; đang ở Hôm nay thì vào thẳng bước kế */
  const tiep = () => {
    const vt = nay && viecTiep(nay), bk = nay && buocTiep(nay), n = nay && nay.v.length + (btBuoi(nay.id).length ? 1 : 0);
    const phu = !nay ? 'Ôn thẻ từ, làm lại câu sai' : bk ? `Bước ${nay.v.indexOf(bk) + 1}/${n}: ${TENB[bk.k]}, ${bk.p} phút` : vt ? (nay.v.length ? `Bước ${n}/${n}: Bài tập` : 'Bài của buổi') : 'Đã xong, đánh dấu để sang buổi sau';
    const kc = ktCho(); if (kc) return `<a class="tiep" href="#${view === 'hom-nay' ? kc.id : 'hom-nay'}"${view === 'hom-nay' ? '' : hien('hom-nay')}><small>Học tiếp</small><b>Bài kiểm tra band ${kc.c.bd}</b><small>Đúng từ 70% thì sang band sau</small></a><h2 class="hlt">Lộ trình của bạn<a href="#lo-trinh"${view === 'lo-trinh' ? ' class="on"' : ''}${hien('lo-trinh')}>Xem cả lộ trình</a></h2>`;
    return `<a class="tiep" href="#${view === 'hom-nay' && vt ? vt.l : 'hom-nay'}"${view === 'hom-nay' ? '' : hien('hom-nay')}><small>Học tiếp</small><b>${nay ? `Buổi ${nay.so}: ${nay.t}` : 'Đã đi hết lộ trình'}</b><small>${phu}</small></a><h2 class="hlt">Lộ trình của bạn<a href="#lo-trinh"${view === 'lo-trinh' ? ' class="on"' : ''}${hien('lo-trinh')}>Xem cả lộ trình</a></h2>`;
  };
  const cotBand = () => tiep() + K.lt.map((c, i) => { const mo = i === moB, day = view.startsWith(`band-${i + 1}`); return `<div class="bnd"><a href="#band-${i + 1}" class="bn${mo ? ' mo3' : ''}${view === `band-${i + 1}` || (day && !mo) ? ' on' : ''}"${hien(`band-${i + 1}`)}><i>${icBand(i)}</i>Band ${c.bd}${c === nay?.c ? '<span class="day">Đang học</span>' : `<span>${dem(c)}</span>`}</a><button type="button" class="bng" data-gap="${i}" aria-expanded="${mo}" aria-label="${mo ? 'Gập' : 'Mở'} các mục của Band ${c.bd}" title="${mo ? 'Gập lại' : 'Mở ra'}"></button></div>${mo ? `<div class="bnm"><div><a href="#band-${i + 1}-buoi"${g(`band-${i + 1}-buoi`)}"${hien(`band-${i + 1}-buoi`)}><i>${ic('lotrinh')}</i>Các buổi học<span>${dem(c)}</span></a><button type="button" class="luyen${day && LAMUC.test(view) && !moL ? ' on' : ''}" aria-expanded="${moL}"><i>${ic('nentang')}</i>Luyện thêm kỹ năng</button>${!moL ? '' : MUCB.map(m => { const id = `band-${i + 1}-${m[0]}`, [a, b] = demMuc(i, m[0]); return `<a href="#${id}"${g(id)}${m[2]}${b ? '' : ' trong'}"${hien(id)}><i>${hm(m)}</i>${m[1]}<span>${b ? (m[0] === 'tu-vung' ? so4(a) + '/' + so4(b) : `${a}/${b}`) : 'chưa có'}</span></a>`; }).join('')}</div></div>` : ''}`; }).join('');
  $('#nav').innerHTML = TAB.map(t => !t ? '<hr>' : t === 'band' ? cotBand() : typeof t === 'string' ? `<h2>${t}</h2>` : `<a href="#${t[0]}"${g(t[0])}${t[2]}"${hien(t[0])}><i>${hm(t)}</i>${t[0] === 'ca-nhan' ? `<em>${esc(tenCN())}</em>` : t[1]}<span></span></a>`).join('');
  $('#duoi').innerHTML = [['hom-nay', 'Hôm nay'], ['lo-trinh', 'Lộ trình'], ['tu-vung', 'Từ vựng']].map(t => `<a href="#${t[0]}" class="${view === t[0] || (t[0] === 'lo-trinh' && /^band-/.test(view)) ? 'on' : ''}">${t[1]}</a>`).join('') + '<button id="mo-menu" aria-expanded="false">Mục lục</button>';
  $('#mo-menu').onclick = doiCot; veCot();
}
/* Cột mục lục: nút ở đầu trang và Ctrl + B. Màn rộng thì đóng, mở cột và nhớ lại; màn hẹp thì mở mục lục phủ lên trang. */
const manRong = matchMedia('(min-width:1000px)');
const veCot = () => { const d = !!get('cfg', 'cot')?.d, mo = manRong.matches ? !d : $('#nav').classList.contains('mo2'), t = `${mo ? 'Đóng' : 'Mở'} cột bên trái`; document.body.classList.toggle('dong', d); const b = $('#cot'); b.setAttribute('aria-expanded', mo); b.setAttribute('aria-label', t); b.title = t + ' (Ctrl + B)'; $('#mo-menu')?.setAttribute('aria-expanded', mo); };
const doiCot = () => { if (manRong.matches) put('cfg', 'cot', { d: get('cfg', 'cot')?.d ? 0 : 1 }); else { const mo = $('#nav').classList.toggle('mo2'); main.inert = mo; if (mo) $('#nav a')?.focus({ preventScroll: true }); else $('#mo-menu')?.focus({ preventScroll: true }); } if (document.body.classList.contains('dong') !== !!get('cfg', 'cot')?.d && $('#nav').contains(document.activeElement) && manRong.matches) $('#cot').focus(); veCot(); };
$('#cot').onclick = doiCot; new ResizeObserver(([x]) => document.documentElement.style.setProperty('--cao', x.target.offsetHeight + 'px')).observe($('#dau')); manRong.addEventListener('change', () => { $('#nav').classList.remove('mo2'); main.inert = false; veCot(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav').classList.contains('mo2')) doiCot(); });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); if (!e.repeat) doiCot(); } });
let henNap, don = [], nhapDo = []; const khiRoi = f => don.push(f), khiLuu = f => { don.push(f); nhapDo.push(f); }; /* khiLuu: ô viết đang gõ dở, lưu cả khi đổi trang lẫn khi đóng tab */
const tieude = (t, p = '') => `<h1>${t}</h1>${p ? `<p class="mo doc">${p}</p>` : ''}`;
function ve() {
  don.forEach(f => { try { f(); } catch { } }); don = []; nhapDo = [];
  let id = location.hash.slice(1) || 'hom-nay'; try { id = decodeURIComponent(id); } catch { } main.className = ''; main.innerHTML = ''; main.inert = false; $('#nav').classList.remove('mo2');
  ngayVe = homnay(); const cuon = id; let d = id.match(/^(de[1-3A-E])(-l|-r)?$/);
  if (CAU.has(id)) { const s = CAU.get(id).s; id = s.id; } else if (phanCua(id)) id = phanCua(id);
  const bd = id.match(/^band-(\d)(?:-([a-z-]+))?$/), bw = id.match(/^(b\d{2,3})-w$/);
  if (Object.hasOwn(V, id)) { view = /^viet-/.test(id) ? 'luyen-viet' : CN.some(x => x[0] === id) ? 'ca-nhan' : id; V[id](); }
  else if (bd && K.lt[bd[1] - 1] && (!bd[2] || bd[2] === 'buoi' || MUCB.some(m => m[0] === bd[2]))) { view = id; bd[2] === 'buoi' ? veBuoiBand(bd[1] - 1) : bd[2] ? veMucBand(bd[1] - 1, bd[2]) : veBand(bd[1] - 1); }
  else if (NP.has(id.replace(/-(hoc|luyen)$/, ''))) { view = 'ngu-phap'; veNP(NP.get(id.replace(/-(hoc|luyen)$/, '')), id.match(/-(hoc|luyen)$/)?.[1]); }
  else if (BU.has(id)) { view = 'lo-trinh'; BU.get(id).kt ? veKT(BU.get(id)) : veBuoi(BU.get(id)); }
  else if (bw && BU.get(bw[1])?.w) { view = 'lo-trinh'; veVietBuoi(BU.get(bw[1]).w); }
  else if (/^b\d\d-v$/.test(id) && BU.has(id.slice(0, 3)) && ND.tv.cd.some(c => c.id === id)) { view = 'lo-trinh'; veTuVung(id); }
  else if (BT.has(id)) { view = 'lo-trinh'; const b = BT.get(id); choBT(b, () => veBT(b)); }
  else if (BTP.has(id)) { view = 'lo-trinh'; const x = BTP.get(id); choBT(x.b, () => veBT(x.b, x.p)); }
  else if (BAI.has(id)) { view = BAI.get(id).bu ? 'lo-trinh' : BAI.get(id).tab; veBai(BAI.get(id)); }
  else if (d) { view = 'luyen-de'; const kn = d[2] && (d[2] === '-l' ? 'listening' : 'reading'), ba = kn && laDA(d[1]) && buDA(d[1], d[2][1]); if (ba && !daNap(ba)) { const o = h('<div></div>'); main.innerHTML = `<p><a href="#${d[1]}">‹ Đề ${d[1][2]}</a></p>`; main.append(o); choNap([ba], o, () => ve()); } else kn ? veThi(d[1], kn) : veDe(d[1]); }
  else if (DE.has(id)) { view = 'luyen-de'; vePhan(DE.get(id)); }
  else if (LV.has(id)) { view = 'luyen-viet'; veLV(LV.get(id)); }
  else if (HD.has(id)) { view = 'luyen-viet'; veHD(HD.get(id), id); }
  else if (LTK.has(id)) { view = 'luyen-viet'; veTask(LTK.get(id)); }
  else if (VIET.has(id)) { view = VIET.get(id).lui ? 'luyen-viet' : 'writing'; veViet(VIET.get(id)); }
  else if (NOI.has(id)) { view = NOI.get(id).bu ? 'lo-trinh' : 'speaking'; veNoi(NOI.get(id)); }
  else if (ND.tv.cd.some(c => c.id === id)) { view = 'tu-vung'; veTuVung(id); }
  else if (/^tu-[abc][12]-[a-z]$/.test(id) && OXI[id.slice(3, 5)]?.[id[6]]) { view = 'tu-vung'; veTap(id.slice(3, 5), id[6]); }
  else if (K.kt.some(k => k.id === id)) { view = 'luyen-de'; const k = K.kt.find(k => k.id === id); main.innerHTML = `<p><a href="#${id.slice(0, 3)}">‹ ${id.slice(0, 3).replace('de', 'Đề ')}</a></p><article class="doc">${tieude(k.t)}${k.h}</article>`; }
  else { view = 'hom-nay'; V['hom-nay'](); }
  veTuNP(id); veTuBand(id); veTuKT(id); if (view === 'lo-trinh' && id !== 'lo-trinh') { const bk = BU.get(id.split('-')[0]), i = bk?.kt ? bk.i : K.lt.findIndex(c => c.b.some(b => b.id === id.split('-')[0])); if (i >= 0) view = `band-${i + 1}-buoi`; } veNav(); hienLuu(); $$('td', main).forEach(t => t.textContent.length > 45 && t.classList.add('nhieu')); $$('.bo').forEach(b => b.toi(cuon)); const e = document.getElementById(cuon); if (e && main.contains(e)) { e.scrollIntoView({ block: 'center' }); } else scrollTo({ top: 0, behavior: 'instant' });
  const bu = BU.get(id.split('-')[0]) || (/^(hom-nay|lo-trinh)$/.test(id) && buoiTiep()); clearTimeout(henNap); if (bu && coBT(bu.id)) henNap = setTimeout(() => napBT(bu.id).catch(() => { }), 400);
}
main.style.outline = 'none'; addEventListener('hashchange', () => { ve(); if (document.activeElement === document.body) main.focus({ preventScroll: true }); });

/* ---------- So đáp án ---------- */
const chuan = s => String(s ?? '').toLowerCase().replace(/[’‘´`]/g, "'").replace(/[“”"]/g, '').replace(/(\d)\s+%/g, '$1%').replace(/^[£$€]\s*/, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
/* Đáp án dài từ bốn chữ: bỏ qua dấu câu và dạng rút gọn (don't = do not) */
const rongRa = s => chuan(chuan(s).replace(/[,;:?!]/g, ' ').replace(/\bcan't\b|\bcan not\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/'m\b/g, ' am').replace(/'d better\b/g, ' had better').replace(/'d like\b/g, ' would like').replace(/\b(it|that|there|he|she|what|who|where|here)'s\b/g, '$1 is'));
/* Dãy số (điện thoại, thẻ, nhà): cách nhóm chữ số không quan trọng. Ghi sai loại tiền thì vẫn là sai. */
const lienSo = s => /^[\d ]+$/.test(s) ? s.replace(/ /g, '') : s, tien = s => String(s ?? '').match(/[£$€]/)?.[0];
const giong = (v, a) => { const x = chuan(v), z = rongRa(v), m = tien(v); return !!x && a.split('||').some(y => !(m && tien(y) && m !== tien(y)) && (lienSo(chuan(y)) === lienSo(x) || (/[a-z]{2}/i.test(y) && rongRa(y) === z))); };
function dungSai(q, g, a) {
  if (g.k === 'mc2') return g.q.some(p => a?.[p.n] === q.a); /* hai ô chung một câu: xét cả nhóm */
  const v = a?.[q.n]; if (v == null || v === '') return false;
  if (g.k === 'fill') return giong(v, q.a) || !!get('cfg', 'td-' + q.id) && get('cfg', 'td-' + q.id).v === chuan(v); if (g.k === 'tn') return v === '0'; return v === q.a;
}
const hash = s => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const tron = q => { const o = [q.a, ...q.o].map((t, i) => ({ t, v: String(i) })); let s = hash(q.id); for (let i = o.length - 1; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const j = (s >>> 16) % (i + 1);[o[i], o[j]] = [o[j], o[i]]; } return o; };
const LA = 'i ii iii iv v vi vii viii ix x xi xii'.split(' '), CHU = i => String.fromCharCode(65 + i);
const hienA = (q, g, v = q.a) => { if (v == null || v === '') return '(bỏ trống)'; const e = esc(v); if (g.k === 'tn') return v === q.a || v === '0' ? q.a : q.o[+v - 1] ?? e; if (g.k === 'fill') return v === q.a ? q.a.split('||').map(s => s.trim()).join(' / ') : e; if (g.k === 'ch') return g.o[e.charCodeAt(0) - 65] ?? e; const ds = g.k === 'mc' ? q.o : g.o; if (ds) { const i = g.k === 'head' ? LA.indexOf(v) : e.charCodeAt(0) - 65; return ds[i] && !/^vị trí/.test(ds[i]) ? `${e} · ${ds[i]}` : e; } return e; };
function ghiLoi(q, g, a) { if (dungSai(q, g, a)) { if (get('loi', q.id)) put('loi', q.id, { ...get('loi', q.id), ok: 1 }); } else { const c = get('loi', q.id) || {}; put('loi', q.id, { ly: c.ly || '', gh: c.gh || '', v: a?.[q.n] ?? '', n: (c.n || 0) + 1 }); } }

/* ---------- Bộ câu hỏi dùng chung ----------
   ngay=true: chấm từng câu ngay khi trả lời; false: nộp rồi mới chấm
   chia=true: cho làm từng câu hoặc từng nhóm nhỏ (mọi câu vẫn nằm trong trang, chỉ ẩn bớt nên cách chấm không đổi)
   tiep(chính): nút đi tiếp, hiện khi đã chấm xong */
/* Các đáp án khác cũng được chấm đúng: ít thì hiện một dòng, nhiều thì gập lại */
const cachKhac = q => { const d = new Set([lienSo(chuan(q.a.split('||')[0]))]), l = q.a.split('||').slice(1).filter(x => { const y = lienSo(chuan(x)); return !d.has(y) && d.add(y); }).map(x => esc(x.trim())); return !l.length ? '' : l.length < 3 && l.join('').length < 50 ? `<p class="mo">Cũng đúng: ${l.join(' / ')}</p>` : `<details class="khac"><summary>${l.length} cách viết khác cũng đúng</summary><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></details>`; };
const dai = q => q.a.split('||')[0].trim().length > 24 ? ' dai' : '';
function boCau(s, { ngay = false, xong, chia = false, tiep, laiSai = false } = {}) {
  const el = h('<div class="bo"></div>'), A = () => get('ans', s.id)?.a || {}, daNop = () => !!get('score', s.id)?.nop;
  const hien = q => ngay ? get('ans', s.id)?.c?.[q.n] : daNop();
  const gt = (q, g, ok) => { const gap = ok && !ngay && (q.e || q.p || q.x || q.b); return `<div class="gt ${ok ? 'ok' : 'ko'}${gap ? ' gap' : ''}" data-gt="${q.n}"><p><b>${ok ? 'Đúng.' : 'Chưa đúng.'} Đáp án: ${g.k === 'fill' ? esc(q.a.split('||')[0].trim()) : hienA(q, g)}</b></p>${gap ? '<details><summary>Giải thích</summary>' : ''}${g.k === 'fill' ? cachKhac(q) : ''}${q.e ? `<p><q>${esc(q.e)}</q></p>` : ''}${q.p ? `<p><b>Cách nói khác:</b> ${q.p}</p>` : ''}${q.x ? `<p>${q.x}</p>` : ''}${q.b ? `<p><b>Bẫy:</b> ${q.b}</p>` : ''}${gap ? '</details>' : ''}${!ok && g.k === 'fill' && dai(q) && (A()[q.n] || '').trim().split(/\s+/).length > 3 ? `<button data-td="${q.n}">Câu của tôi cũng đúng</button>` : ''}${q.e && (s.pas || s.scr) ? `<button data-xem="${q.n}">Xem trong bài</button>` : ''}</div>`; };
  const veG = (g, gi) => {
    const a = A(), e = h(`<section class="nhom" data-g="${gi}"></section>`), n0 = g.q[0].n, n1 = g.q.at(-1).n;
    if (g.h) e.append(h(`<div class="hd"><b class="r">Câu ${n0}${n1 > n0 ? '–' + n1 : ''}</b>${g.h}</div>`));
    if (g.img) e.append(h(`<div class="hinh"><img src="hinh/${g.img}" alt="Hình của câu ${n0} đến ${n1}"></div>`));
    const cls = q => hien(q) ? (dungSai(q, g, a) ? 'dung' : 'sai') : '', kh = q => hien(q) ? ' disabled' : '';
    const nhap = q => `<span class="dien"><b class="stt">${q.n}</b><input id="${q.id}" data-n="${q.n}" class="${cls(q)}" value="${esc(a[q.n] ?? '')}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu ${q.n}"${kh(q)}></span>`;
    if (g.o && ['match', 'head'].includes(g.k) && !/^vị trí/.test(g.o[0])) e.append(h(`<ul class="ds">${g.o.map((o, i) => `<li><b>${g.k === 'head' ? LA[i] : CHU(i)}</b><p>${o}</p></li>`).join('')}</ul>`));
    if (g.f) { e.append(h(`<div class="mau">${g.f.replace(/\{\{(\d+)\}\}/g, (_, n) => nhap(g.q.find(q => q.n == n)))}</div>`)); g.q.forEach(q => { if (hien(q)) e.append(h(gt(q, g, dungSai(q, g, a)).replace('</b></p>', ` (câu ${q.n})</b></p>`))); }); return e; }
    if (g.k === 'mc2') {
      const ch = g.q.map(q => a[q.n]).filter(Boolean), H = hien(g.q[0]);
      e.append(h(`<div class="cau"><div class="q">${g.q.map(q => `<b id="${q.id}">${q.n}</b>`).join('')}</div><div class="pa">${g.o.map((o, i) => { const c = CHU(i), d = g.q.some(q => q.a === c); return `<label class="${H ? (d ? 'dung' : ch.includes(c) ? 'sai' : '') : ''}"><input type="checkbox" data-g2="${gi}" value="${c}"${ch.includes(c) ? ' checked' : ''}${H ? ' disabled' : ''}><b>${c}</b><span>${o}</span></label>`; }).join('')}</div></div>`));
      if (H) g.q.forEach(q => e.append(h(gt(q, g, dungSai(q, g, a))))); return e;
    }
    for (const q of g.q) {
      let t; const v = a[q.n] ?? '', H = hien(q);
      const rad = (val, lab, i) => `<label class="${H ? (val === (g.k === 'tn' ? '0' : q.a) ? 'dung' : val === v ? 'sai' : '') : ''}"><input type="radio" name="${s.id}-${q.n}" data-n="${q.n}" value="${val}"${val === v ? ' checked' : ''}${H ? ' disabled' : ''}>${lab}</label>`;
      const sel = (vals, labs) => `<select id="${q.id}" data-n="${q.n}" class="${cls(q)}" aria-label="Câu ${q.n}"${kh(q)}><option value="">Chọn</option>${vals.map((x, i) => `<option value="${x}"${x === v ? ' selected' : ''}>${labs?.[i] ?? x}</option>`).join('')}</select>`;
      if (g.k === 'tn') t = `<div class="pa">${tron(q).map(o => rad(o.v, `<span>${o.t}</span>`)).join('')}</div>`;
      else if (g.k === 'mc') t = `<div class="pa">${q.o.map((o, i) => rad(CHU(i), `<b>${CHU(i)}</b><span>${o}</span>`)).join('')}</div>`;
      else if (g.k === 'tf' || g.k === 'yn') t = `<div class="pa ngang">${(g.k === 'tf' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN']).map(x => rad(x, `<span>${x}</span>`)).join('')}</div>`;
      else if (g.k === 'ch') t = `<div class="pa ngang${g.o.every(x => x.length < 3) ? ' chu' : ''}">${g.o.map((x, i) => rad(CHU(i), `<span>${x}</span>`)).join('')}</div>`;
      else if (g.k === 'head') t = sel(LA.slice(0, g.o.length)); else if (g.k === 'match') t = sel(g.o.map((_, i) => CHU(i)));
      else if (g.k === 'para') t = sel(s.pas.filter(p => p.l).map(p => p.l)); else t = '';
      let cq = q.q || ''; if (g.k === 'fill') cq = /___/.test(cq) ? cq.replace(/_{3,}/, `<span class="dien${dai(q)}"><input id="${q.id}" data-n="${q.n}" class="${cls(q)}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Câu ${q.n}"${kh(q)}></span>`) : cq + '<br>' + nhap(q).replace(/<b.*?<\/b>/, '').replace('class="dien"', `class="dien${dai(q)}"`);
      e.append(h(`<div class="cau"${['tn', 'mc', 'tf', 'yn', 'ch'].includes(g.k) ? ` id="${q.id}"` : ''}><div class="q"><b>${q.n}</b><div>${cq}</div></div>${t}${H ? gt(q, g, dungSai(q, g, a)) : ''}</div>`));
    }
    return e;
  };
  const luoi = h('<div class="so40"></div>'), kq = h('<div></div>');
  const dau = h('<div class="bodau"></div>'), di = h('<div class="bodi"><button data-di="-1">Câu trước</button><button data-di="1" class="c">Câu sau</button><span data-het></span></div>'), CQ = s.g.flatMap(g => g.q.map(q => ({ q, g }))), co = chia && CQ.length > 3;
  let nay = null, vt = 0, cuoi = true, loc = false, chiS = null; /* chiS: các câu đang làm lại sau khi làm sai */ const nho = () => co && get('cfg', 'xem')?.k !== 'het', dsSai = () => { const a = A(); return CQ.filter(({ q, g }) => hien(q) && !dungSai(q, g, a)).map(x => x.q); };
  const cho = () => { const a = A(); return CQ.find(({ q }) => !a[q.n])?.q; };
  /* Các nhóm để lần lượt hiện: bảng điền và câu chọn hai đáp án đi nguyên khối; có bài nghe, bài đọc thì tối đa 5 câu một nhóm; xem câu sai thì từng câu */
  const khoi = () => { const S0 = loc ? new Set(dsSai()) : chiS; return s.g.flatMap((g, gi) => {
    const sec = $(`[data-g="${gi}"]`, el), cs = $$('.cau', sec), q = g.q.filter(q => !S0 || S0.has(q)); if (!q.length) return []; const kh = g.f || g.k === 'mc2', m = kh ? q.length : S0 || !(s.scr || s.pas) ? 1 : Math.ceil(q.length / Math.ceil(q.length / 5)), r = [];
    for (let i = 0; i < q.length; i += m) { const l = q.slice(i, i + m); r.push({ sec, q: l, c: kh ? cs : l.map(x => cs[g.q.indexOf(x)]) }); } return r; }); };
  const veXem = () => {
    let ds = khoi(); if (loc && !ds.length) { loc = false; ds = khoi(); } const n = nho(), i = ds.findIndex(u => u.q.some(q => q.n === nay)); vt = i < 0 ? Math.min(vt, ds.length - 1) : i; nay = ds[vt].q[0].n; cuoi = vt === ds.length - 1;
    $$('.nhom,.cau', el).forEach(x => x.hidden = true); $$('.gt.ok', el).forEach(x => x.hidden = loc && !chiS); (n ? [ds[vt]] : ds).forEach(u => { u.sec.hidden = false; u.c.forEach(c => c.hidden = false); });
    const u = ds[vt].q, sai = dsSai().length, tat = CQ.length; el.classList.toggle('nho', n);
    dau.innerHTML = `${n ? `<b>${chiS ? `Làm lại ${vt + 1}/${ds.length}` : loc ? `Câu sai ${vt + 1}/${ds.length}` : `Câu ${u[0].n}${u.length > 1 ? '–' + u.at(-1).n : ''}${ds.length > 1 ? (u.length > 1 ? ' / ' : '/') + Math.max(tat, +CQ.at(-1).n || 0) : ''}`}</b>` : ''}${sai && sai < tat && (daNop() || ngay && !cho()) ? `<button data-loc>${loc ? `Xem cả ${tat} câu` : `Chỉ xem ${sai} câu sai`}</button>` : ''}${co && (ds.length > 1 || !n) ? `<button data-kieu>${n ? 'Hiện cả trang' : s.scr || s.pas ? 'Chia nhóm nhỏ' : 'Làm từng câu'}</button>` : ''}`; dau.hidden = !dau.firstChild;
    const [lui, toi] = $$('button', di), het = $('[data-het]', di), t = ds.length > 1 && ds[Math.min(vt + 1, ds.length - 1)].q.length > 1 ? 'Nhóm' : 'Câu'; di.hidden = !n || (ds.length < 2 && !loc); lui.disabled = !vt; lui.textContent = `${t} trước`; toi.textContent = `${t} sau`; toi.hidden = cuoi; het.innerHTML = cuoi && loc && tiep ? tiep(1) : '';
    $$('a', luoi).forEach((x, k) => x.classList.toggle('nay', n && u.includes(CQ[k].q)));
  };
  /* Sang nhóm chứa câu số n; giữ nguyên chỗ cuộn nếu vẫn cùng một bảng hoặc hình */
  const sang = (n, go) => { const cu = $('.nhom:not([hidden])', el); nay = n; if (loc && !dsSai().some(q => q.n === n)) loc = false; if (chiS && ![...chiS].some(q => q.n === n)) chiS = null; veXem(); veKq(); const m = $('.nhom:not([hidden])', el); (cu === m && $('.cau:not([hidden])', m) || dau).scrollIntoView({ block: 'nearest' }); if (go) $('.nhom:not([hidden]) :is(input,select):not(:disabled)', el)?.focus({ preventScroll: true }); };
  const veLuoi = () => { const a = A(); luoi.innerHTML = s.g.flatMap(g => g.q.map(q => `<a href="#" data-toi="${q.id}" class="${hien(q) ? (dungSai(q, g, a) ? 'dung' : 'sai') : a[q.n] ? 'co' : ''}" aria-label="Câu ${q.n}${hien(q) ? (dungSai(q, g, a) ? ', đúng' : ', sai') : a[q.n] ? ', đã trả lời' : ''}">${q.n}</a>`)).join(''); };
  const tong = () => { const a = A(); let ok = 0, n = 0, tl = 0; for (const g of s.g) for (const q of g.q) { n++; if (a[q.n]) tl++; if (dungSai(q, g, a)) ok++; } return { ok, n, tl }; };
  /* Đúng dưới 60%: nút chính là làm lại câu sai, nút đi tiếp thành nút phụ */
  const nutHet = (ok, n, chinh) => { const it = laiSai && ok < n, duoi = it && ok / n < DAT; return `${duoi ? `<p class="duoi">Đúng dưới 60%. Làm lại câu sai trước rồi hãy đi tiếp.</p><button class="c" data-lais>Làm lại ${n - ok} câu sai</button>${tiep ? tiep(0) : ''}` : `${tiep ? tiep(chinh) : ''}${it ? `<button data-lais>Làm lại ${n - ok} câu sai</button>` : ''}`}<button data-lai>${laiSai || ngay ? 'Làm lại từ đầu' : 'Làm lại phần này'}</button>`; };
  const veKq = () => {
    const { ok, n, tl } = tong(), nb = $('[data-nop]', kq);
    if (nb && !ngay && !daNop()) { nb.className = !nho() || cuoi || tl === n ? 'c' : ''; $('span', kq).textContent = `Đã trả lời ${tl}/${n}`; if (nb.dataset.chac) { delete nb.dataset.chac; nb.textContent = 'Nộp bài và chấm'; $('[data-trong]', kq)?.remove(); } return; }
    kq.innerHTML = '';
    if (ngay) { if (!Object.keys(get('ans', s.id)?.c || {}).length) return; kq.append(h(`<div class="hang"><p><b>${ok}/${n}</b> câu đúng${tl < n ? `, còn ${n - tl} câu` : ''}.</p>${tl === n ? nutHet(ok, n, 1) : ''}</div>`)); }
    else if (daNop()) kq.append(h(`<div class="o"><b class="so">${ok}/${n}</b><p>${xong ? xong(ok, n) : ''} ${ok < n ? `${n - ok} câu sai hiện ở ngay dưới, và đã vào <a href="#nhat-ky-loi">Nhật ký lỗi</a>.` : 'Không có câu sai.'}</p><div class="hang">${nutHet(ok, n, ok === n || (laiSai && ok / n >= DAT))}</div></div>`));
    else if (!s.anNop) kq.append(h(`<div class="hang"><button${!nho() || cuoi || tl === n ? ' class="c"' : ''} data-nop>Nộp bài và chấm</button><span class="mo">Đã trả lời ${tl}/${n}</span></div>`));
  };
  const veLai = () => { $$('.nhom', el).forEach(x => x.remove()); daNop() ? el.prepend(kq, luoi) : el.append(luoi, kq); s.g.forEach((g, i) => el.insertBefore(veG(g, i), di)); veLuoi(); veXem(); veKq(); };
  const datA = (n, v, g) => { const cu = get('ans', s.id) || {}, a = { ...cu.a, [n]: v }; const c = { ...cu.c }; if (ngay && v !== '') c[n] = 1; put('ans', s.id, { a, c }); };
  const baoCau = (q, g) => { const ok = dungSai(q, g, A()); docLen(`Câu ${q.n}: ${ok ? 'đúng' : `chưa đúng, đáp án ${tho(g.k === 'fill' ? q.a.split('||')[0].trim() : hienA(q, g))}`}`); }, veGt = n => { const x = $(`[data-gt="${n}"]`, el); if (x) { x.tabIndex = -1; x.focus({ preventScroll: true }); } };
  const sauNgay = (g, q) => { ghiLoi(q, g, A()); if (!cho()) chiS = null; const gi = s.g.indexOf(g), cu = $(`[data-g="${gi}"]`, el), giu = document.activeElement?.matches('[type=radio],select') && cu.contains(document.activeElement), moi = veG(g, gi), o1 = `[data-n="${q.n}"]`, i = g.q.indexOf(q); /* chỉ thay câu vừa chấm, ô đang bấm tới ở câu khác không bị mất */ if (g.f) { $(o1, cu).replaceWith($(o1, moi)); $$('.gt', cu).forEach(x => x.remove()); cu.append(...$$('.gt', moi)); } else $$('.cau', cu)[i].replaceWith($$('.cau', moi)[i]); veLuoi(); veXem(); veKq(); if (giu) veGt(q.n); baoCau(q, g); const t = tong(); if (t.tl === t.n) { put('score', s.id, { ok: t.ok, n: t.n }); el.dispatchEvent(new Event('du')); } };
  el.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.g2 != null) { const g = s.g[t.dataset.g2], ch = $$('input:checked', t.closest('.pa')).map(x => x.value); if (ch.length > g.q.length) { t.checked = false; return bao(`Chỉ chọn ${g.q.length} đáp án`); } const cu = get('ans', s.id) || {}, a = { ...cu.a }, c = { ...cu.c }; g.q.forEach((q, i) => a[q.n] = ch[i] || ''); const du = ngay && ch.length === g.q.length; if (du) g.q.forEach(q => c[q.n] = 1); put('ans', s.id, { a, c }); if (du) { if (!cho()) chiS = null; g.q.forEach(q => ghiLoi(q, g, a)); veLai(); veGt(g.q[0].n); docLen(`Đúng ${g.q.filter(q => dungSai(q, g, a)).length} trong ${g.q.length} đáp án`); const x = tong(); if (x.tl === x.n) { put('score', s.id, { ok: x.ok, n: x.n }); el.dispatchEvent(new Event('du')); } } else { veLuoi(); veXem(); veKq(); } return; }
    const n = t.dataset.n; if (!n) return; const g = s.g.find(g => g.q.some(q => q.n == n)), q = g.q.find(q => q.n == n); if (ngay && t.dataset.phim) return; datA(n, t.value.trim(), g); if (ngay && t.value.trim()) sauNgay(g, q); else { veLuoi(); veXem(); veKq(); }
  });
  /* Chấm ngay mà dùng bàn phím: mũi tên chỉ chuyển giữa các phương án, phím cách mới chọn; ô chọn thì chấm khi bấm Enter hoặc rời ô */
  if (ngay) {
    el.addEventListener('keydown', ev => { const t = ev.target, d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key]; if (t.type === 'radio' && d) { ev.preventDefault(); const l = $$('input', t.closest('.pa')); l[(l.indexOf(t) + d + l.length) % l.length].focus(); } else if (t.tagName === 'SELECT') { if (ev.key === 'Enter' && t.dataset.phim && t.value) { ev.preventDefault(); chotO(t); } else if (ev.key !== 'Tab' && ev.key !== 'Shift') t.dataset.phim = 1; } });
    el.addEventListener('pointerdown', ev => { if (ev.target.tagName === 'SELECT') delete ev.target.dataset.phim; }); el.addEventListener('focusout', ev => ev.target.tagName === 'SELECT' && ev.target.dataset.phim && ev.target.value && setTimeout(() => chotO(ev.target)));
  }
  const chotO = t => { if (!t.isConnected) return; delete t.dataset.phim; t.dispatchEvent(new Event('change', { bubbles: true })); };
  el.addEventListener('input', ev => { const n = ev.target.dataset.n; if (n && ev.target.tagName === 'INPUT' && ev.target.type !== 'radio' && !ngay) datA(n, ev.target.value); });
  el.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.dien input')) { ev.preventDefault(); const l = $$('.dien input:not(:disabled)', el), k = l[l.indexOf(ev.target) + 1]; const id = k?.id, an = !k || k.closest('[hidden]'); ev.target.blur(); if (nho() && an) { const b = $('[data-di="1"]', di); if (ngay) b.focus({ preventScroll: true }); else if (!cuoi) b.click(); return; } id && document.getElementById(id)?.focus(); } });
  el.addEventListener('click', ev => {
    const t = ev.target.closest('[data-toi],[data-lai],[data-lais],[data-nop],[data-xem],[data-td],[data-di],[data-kieu],[data-loc],[data-trong]'); if (!t) return;
    if (t.dataset.di) { const u = khoi()[vt + +t.dataset.di]; if (u) sang(u.q[0].n, !ev.detail); return; }
    if (t.dataset.kieu != null) { put('cfg', 'xem', { k: nho() ? 'het' : 'nho' }); veXem(); veKq(); return; }
    if (t.dataset.loc != null) { loc = !loc; if (loc) nay = dsSai()[0].n; veXem(); return; }
    if (t.dataset.trong != null) { const q = cho(); if (q) el.toi(q.id); return; }
    if (t.dataset.td) { const n = +t.dataset.td, g = s.g.find(g => g.q.some(q => q.n === n)), q = g.q.find(q => q.n === n); put('cfg', 'td-' + q.id, { v: chuan(A()[n]) }); ghiLoi(q, g, A()); const x = tong(), c = get('score', s.id); if (c) put('score', s.id, { ...c, ok: x.ok, max: Math.max(x.ok, c.max || 0) }); veLai(); return; }
    if (t.dataset.toi) { ev.preventDefault(); sang(CQ.find(x => x.q.id === t.dataset.toi).q.n); const x = document.getElementById(t.dataset.toi); x?.scrollIntoView({ block: 'center' }); (x?.matches('input,select') ? x : $('input', x || el))?.focus({ preventScroll: true }); }
    if (t.dataset.lais != null) { const cu = get('ans', s.id) || {}, a = { ...cu.a }, c = { ...cu.c }, sai = dsSai(), S1 = new Set(s.g.flatMap(g => g.k === 'mc2' && g.q.some(q => sai.includes(q)) ? g.q : g.q.filter(q => sai.includes(q)))); S1.forEach(q => { delete a[q.n]; delete c[q.n]; }); put('ans', s.id, { a, c }); if (!ngay) put('score', s.id, { ...get('score', s.id), nop: 0 }); loc = false; chiS = S1; vt = 0; nay = [...S1][0].n; veLai(); el.dispatchEvent(new Event('lamlai')); el.scrollIntoView(); $('.nhom:not([hidden]) :is(input,select):not(:disabled)', el)?.focus({ preventScroll: true }); return; }
    if (t.dataset.lai != null) { chiS = null; loc = false; nay = null; vt = 0; del('ans', s.id); const c = get('score', s.id); put('score', s.id, { ...c, nop: 0 }); veLai(); el.dispatchEvent(new Event('lamlai')); el.scrollIntoView(); }
    if (t.dataset.nop != null) { const { n, tl } = tong(); if (Date.now() - t.dataset.chac < 600) return; if (tl < n && !t.dataset.chac) { t.dataset.chac = Date.now(); t.textContent = `Còn ${n - tl} câu trống. Bấm lần nữa để nộp`; t.after(h('<button data-trong>Tới câu trống</button>')); docLen(t.textContent); return; } nop(); const x = tong(), o = $('.o', kq); docLen(`Đúng ${x.ok} trong ${x.n} câu`); if (o) { o.tabIndex = -1; o.focus({ preventScroll: true }); } }
    if (t.dataset.xem) el.dispatchEvent(new CustomEvent('xem', { detail: +t.dataset.xem }));
  });
  const nop = () => { const a = A(); if (!get('ans', s.id)) put('ans', s.id, { a: {} }); for (const g of s.g) for (const q of g.q) ghiLoi(q, g, a); const { ok, n } = tong(), c = get('score', s.id); put('score', s.id, { ok, n, nop: 1, max: Math.max(ok, c?.max || 0) }); chiS = null; loc = ok < n; nay = loc ? dsSai()[0].n : null; vt = 0; veLai(); el.dispatchEvent(new Event('nop')); };
  /* Mở lại: đã nộp thì vào câu sai đầu tiên, đang dở thì vào câu chưa trả lời đầu tiên */
  loc = daNop() && dsSai().length > 0; nay = loc ? dsSai()[0].n : tong().tl ? cho()?.n ?? null : null;
  el.append(dau, di, luoi, kq); veLai(); Object.assign(el, { nop, tong, daNop, veLai, cho }); el.toi = id => { const x = CQ.find(x => x.q.id === id); if (!x) return; sang(x.q.n); document.getElementById(id)?.scrollIntoView({ block: 'center' }); }; return el;
}

/* ---------- Bài đọc, transcript, tô sáng câu chứa đáp án ---------- */
const gon = t => { const m = [], r = []; [...t].forEach((c, i) => { c = c === '’' || c === '‘' ? "'" : c.toLowerCase(); if ('“”"*'.includes(c)) return; if (/\s/.test(c)) { if (r.at(-1) === ' ') return; c = ' '; } r.push(c); m.push(i); }); return [r.join(''), m]; };
function toSang(p, ds) {
  const t = [...p.textContent].join(''), [g, m] = gon(t), v = [];
  for (const { n, e } of ds) for (const phan of e.split(' … ')) { const k = gon(phan)[0].trim(), i = g.indexOf(k); if (i >= 0) v.push([m[i], m[i + k.length - 1] + 1, n]); }
  if (!v.length) return; v.sort((a, b) => a[0] - b[0]); const gopv = []; for (const x of v) { const l = gopv.at(-1); if (l && x[0] < l[1]) { l[1] = Math.max(l[1], x[1]); l[2].push(x[2]); } else gopv.push([x[0], x[1], [x[2]]]); }
  p.textContent = ''; let c = 0; for (const [a, b, n] of gopv) { p.append(t.slice(c, a)); const k = document.createElement('mark'); k.dataset.q = n.join(' '); k.textContent = t.slice(a, b); const s = document.createElement('sup'); s.textContent = ' ' + [...new Set(n)].join(', '); k.append(s); p.append(k); c = b; } p.append(t.slice(c));
}
const cauE = s => s.g.flatMap(g => g.q.filter(q => q.e).map(q => ({ n: q.n, e: q.e })));
function baiDoc(s, sang) {
  const e = h(`<article class="bd${s.pas.some(p => p.l) ? '' : ' dl'}">${s.t ? `<h2>${s.t.replace(/^.*?: /, '')}</h2>` : ''}</article>`);
  for (const p of s.pas) { if (p.tt) { e.append(h(`<h3>${p.t}</h3>`)); continue; } const x = h(`<p>${p.l ? `<b>${p.l}</b>` : ''}<span>${p.t}</span></p>`); if (sang) toSang($('span', x), cauE(s)); e.append(x); } return e;
}
const tenNoi = s => s === 'S' ? '' : (s === 'LECT' ? 'Giảng viên' : s === 'GUIDE' ? 'Hướng dẫn viên' : s === 'NARR' ? 'Người dẫn' : s[0] + s.slice(1).toLowerCase()) + ':';
function banNghe(s, au) {
  const e = h('<div class="tr"></div>');
  for (const l of s.scr.l) { if (l.n) { e.append(h(`<h4 class="so-doan">${l.n}</h4>`)); continue; } if (l.s === 'NARR') continue; const x = h(`<p${l.b != null ? ` data-b="${l.b}"` : ''}><b>${tenNoi(l.s)}</b> <span></span></p>`); $('span', x).textContent = l.t; toSang($('span', x), cauE(s)); e.append(x); }
  e.addEventListener('click', ev => { const p = ev.target.closest('[data-b]'); if (p && au) au.toi(+p.dataset.b); }); return e;
}
/* Nút quay lại câu đang xem, chỉ cần khi bài và câu hỏi không nằm cạnh nhau */
const veCau = (n, p) => { $('#ve-cau')?.remove(); if (p.closest('.hai') && innerWidth > 899) return; const e = h(`<button id="ve-cau" class="c">Về câu ${n}</button>`); e.onclick = () => { e.remove(); $$(`[data-gt="${n}"]`, main).find(x => x.offsetParent)?.scrollIntoView({ block: 'center' }); }; main.append(e); };
/* Màn hẹp: bài đọc và câu hỏi xếp chồng. Một nút đổi qua lại, nhớ chỗ đang đọc và câu đang làm. */
function doiDoc() {
  const e = h('<button id="doi-doc" class="c"></button>'), cho = new Map(); let cu = '';
  const hai = () => $$('.hai', main).find(x => x.offsetParent), hoi = H => $('.bo', H), o = () => { const H = hai(); return H && hoi(H).getBoundingClientRect().top > innerHeight * .5 ? 'doc' : 'hoi'; };
  const ten = () => { const t = o() === 'doc' ? 'Câu hỏi' : 'Bài đọc'; if (t !== cu) e.textContent = cu = t; }, dinh = () => $('#dau').offsetHeight + ($('.thanh', main)?.offsetHeight || 0) + 8;
  e.onclick = () => { const H = hai(); if (!H) return; const c = cho.get(H) || {}, tu = o(), sang = tu === 'doc' ? 'hoi' : 'doc', x = k => k === 'doc' ? $('.bd', H) : hoi(H); c[tu] = x(tu).getBoundingClientRect().top; cho.set(H, c); scrollBy({ top: x(sang).getBoundingClientRect().top - Math.min(c[sang] ?? dinh(), dinh()), behavior: 'instant' }); ten(); };
  addEventListener('scroll', ten, { passive: true }); khiRoi(() => removeEventListener('scroll', ten)); main.append(e); requestAnimationFrame(ten);
}
const nhay = (r, n) => { const k = $$('mark[data-q]', r).find(m => m.dataset.q.split(' ').includes(String(n))); if (k) { const p = k.closest('p'), d = p.closest('details'); if (d) d.open = true; p.scrollIntoView({ block: 'center' }); veCau(n, p); p.classList.add('nhay'); setTimeout(() => p.classList.remove('nhay'), 2200); } else bao('Không tìm thấy trong bài'); };

/* ---------- Audio ---------- */
/* Mỗi lúc chỉ một nguồn phát: máy nghe, câu lẻ, từ vựng, giọng máy, bản ghi */
const nguonT = new Set(), imKhac = a => { nguonT.forEach(x => x !== a && x.pause()); $$('audio', main).forEach(x => x !== a && x.pause()); if (a !== 'w') { luotW++; try { nguonW?.stop(); } catch { } nguonW = null; } if (a !== 's') window.speechSynthesis?.cancel(); };
const tieng = () => { const a = new Audio(); a.addEventListener('play', () => imKhac(a)); nguonT.add(a); return a; }; document.addEventListener('play', e => imKhac(e.target), true);
const AU = tieng(); AU.preload = 'auto'; const kho = new Map(); let mayHien = null;
const napDau = a => new Promise((ok, ko) => { a.onloadedmetadata = ok; a.onerror = ko; a.load(); }), loiAudio = x => bao(x?.name === 'NotAllowedError' ? 'Trình duyệt chặn tự phát. Bấm Phát lần nữa' : 'Chưa tải được audio. Kiểm tra mạng rồi bấm lại');
/* File nghe nằm trong gói (xem goi() ở dung.py): xin đúng đoạn byte; máy chủ trả cả gói thì cắt ra và giữ gói gần nhất cho các bài cùng gói */
let goiGan = {};
const taiAudio = async f => {
  const g = ND.khac.goi?.[f], ok = r => { if (!r.ok) throw 0; return r.blob(); }; if (!g) return fetch(f).then(ok); const [t, b, n] = g, cat = x => x.slice(b, b + n, 'audio/mp4');
  if (goiGan.t === t) return cat(await goiGan.p);
  const r = await fetch(t, { headers: { Range: `bytes=${b}-${b + n - 1}` } }).catch(() => fetch(t)); if (r.status === 206) { const x = await r.blob(); if (x.size === n) return x.slice(0, n, 'audio/mp4'); }
  goiGan = { t, p: r.status === 200 ? r.blob() : fetch(t).then(ok) }; goiGan.p.catch(() => goiGan = {}); return cat(await goiGan.p);
};
const nguon = async f => {
  if (OFF) return f; const p = kho.get(f) || taiAudio(f).then(b => URL.createObjectURL(b)).catch(() => { kho.delete(f); return f; });
  kho.delete(f); kho.set(f, p); if (kho.size > 8) { const [k, c] = kho.entries().next().value; kho.delete(k); c.then(u => /^blob:/.test(u) && ![...nguonT].some(a => a.src === u) && URL.revokeObjectURL(u)); } return p;
};
const pg = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
function mayNghe(id, scr) {
  const e = h(`<div class="may"><button class="phat">Phát</button><button data-lui aria-label="Tua lại 5 giây">‹ 5<i>&nbsp;giây</i></button><input type="range" min="0" max="${scr.d}" step="0.1" value="0" aria-label="Vị trí trong bài nghe"><span>0:00 / ${pg(scr.d)}</span><select aria-label="Tốc độ">${[.75, .85, 1, 1.15, 1.25].map(x => `<option value="${x}"${x === (get('cfg', 'tocdo-nghe')?.v || 1) ? ' selected' : ''}>${so(x)}×</option>`).join('')}</select></div>`);
  const [bt, lui, ran, tx, td] = [$('.phat', e), $('[data-lui]', e), $('input', e), $('span', e), $('select', e)]; let san = false, cho = false, doi = false, luot = 0; /* san: AU đã mang bài này; cho: đang nạp; luot: đổi khi bấm dừng hoặc rời trang để bỏ lần nạp cũ */
  const hien = t => { ran.value = t; tx.textContent = `${pg(t)} / ${pg(scr.d)}`; ran.setAttribute('aria-valuetext', `${pg(t)} trên ${pg(scr.d)}`); }; hien(+get('cfg', 'au-' + id)?.p || 0);
  const P = () => { bt.textContent = cho || (san && doi && !AU.paused) ? 'Đang tải' : san && !AU.paused ? 'Dừng' : 'Phát'; };
  const phat = async () => {
    const l = ++luot; cho = true; P();
    try { if (!san) { AU.pause(); const u = await nguon(scr.au); if (l !== luot) return; AU.src = u; AU.currentTime = +ran.value; san = true; } AU.playbackRate = +td.value; await AU.play(); }
    catch (x) { if (l !== luot) return; if (x?.name !== 'NotAllowedError') { san = doi = false; AU.pause(); kho.delete(scr.au); goiGan = {}; } loiAudio(x); } finally { if (l === luot) { cho = false; P(); } }
  };
  const dung = () => { luot++; cho = false; AU.pause(); P(); }, toi = t => { t = Math.min(Math.max(0, t), scr.d); if (san) AU.currentTime = t; hien(t); }, nay = () => san ? AU.currentTime : +ran.value;
  const T = () => { if (!san) return; hien(AU.currentTime); let k; $$('.tr p[data-b]', main).forEach(p => { p.classList.remove('dang'); if (+p.dataset.b <= AU.currentTime) k = p; }); k?.classList.add('dang'); };
  const luu = () => { const p = AU.ended ? 0 : AU.currentTime; if (san && Math.abs(p - (get('cfg', 'au-' + id)?.p || 0)) > .3) put('cfg', 'au-' + id, { p }); };
  const nghe = { timeupdate: T, play: P, pause: () => { P(); luu(); }, waiting: () => { doi = true; P(); }, playing: () => { doi = false; P(); }, error: () => { if (san && !cho) { san = doi = false; AU.pause(); kho.delete(scr.au); P(); loiAudio(); } } };
  for (const k in nghe) AU.addEventListener(k, nghe[k]); khiLuu(luu); const huy = () => { luot++; mayHien = null; for (const k in nghe) AU.removeEventListener(k, nghe[k]); AU.pause(); }; khiRoi(huy); e.huy = () => { luu(); huy(); san = false; }; e.dat = toi => { hien(Math.min(Math.max(0, toi), scr.d)); };
  bt.onclick = () => cho || (san && !AU.paused) ? dung() : phat(); lui.onclick = () => toi(nay() - 5); ran.oninput = () => toi(+ran.value); td.onchange = () => { if (san) AU.playbackRate = +td.value; put('cfg', 'tocdo-nghe', { v: +td.value }); };
  ran.onkeydown = ev => { const d = { ArrowLeft: -5, ArrowRight: 5 }[ev.key]; if (d) { ev.preventDefault(); toi(nay() + d); } }; mayHien = { bat: bt.onclick, lui: lui.onclick };
  e.toi = async b => { toi(b); if (!san || AU.paused) await phat(); }; return e;
}
const coGiong = () => window.speechSynthesis && speechSynthesis.getVoices().some(v => /^en/i.test(v.lang)); window.speechSynthesis?.getVoices();
function doc(t) { if (!coGiong()) return false; const vs = speechSynthesis.getVoices(), u = new SpeechSynthesisUtterance(t); u.voice = vs.find(v => /en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)); u.lang = u.voice.lang; u.rate = .92; imKhac('s'); speechSynthesis.cancel(); speechSynthesis.speak(u); return true; }
/* Phím tắt khi trang có máy nghe và không ở ô nhập: cách = phát/dừng, mũi tên trái = lùi 5 giây */
document.addEventListener('keydown', e => {
  if (!mayHien || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing || e.target.closest?.('input,textarea,select,audio,[contenteditable]')) return;
  if (e.key === ' ' && !e.target.closest?.('button,summary,[role=button]')) { e.preventDefault(); if (!e.repeat) mayHien.bat(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); mayHien.lui(); }
});
let ctx, nguonW, luotW = 0; const dem2 = new Map(), auW = tieng(); let dungW;
async function docTu(w, cau) {
  const a = w.a; if (!a) return doc(cau ? w.e : w.w.replace(/\bsth\b/g, 'something').replace(/\bsb\b/g, 'somebody')) || bao('Máy này không có giọng đọc tiếng Anh. Thử mở bằng Chrome hoặc Edge'); const f = `audio/${a[0]}.mp3`, [b, d] = cau ? [a[3], a[4]] : [a[1], a[2]]; imKhac('w'); const l = ++luotW;
  try {
    if (OFF) { clearTimeout(dungW); if (!auW.src.endsWith(f)) auW.src = f; auW.currentTime = b; await auW.play(); clearTimeout(dungW); dungW = setTimeout(() => auW.pause(), d * 1000); return; }
    ctx ||= new (window.AudioContext || webkitAudioContext)(); await ctx.resume(); if (!dem2.has(f)) dem2.set(f, fetch(f).then(r => r.arrayBuffer()).then(x => ctx.decodeAudioData(x))); if (dem2.size > 3) dem2.delete(dem2.keys().next().value); const buf = await dem2.get(f); if (l !== luotW) return; try { nguonW?.stop(); } catch { } nguonW = ctx.createBufferSource(); nguonW.buffer = buf; nguonW.connect(ctx.destination); nguonW.start(0, b, d);
  } catch { if (!OFF) dem2.delete(f); if (OFF ? auW.error : l === luotW) doc(cau ? w.e : w.w) || bao('Chưa phát được âm thanh'); }
}

/* ---------- Đồng hồ ---------- */
function dongHo(e, giay, het, demLen) { let t0 = Date.now(), chay = true, bao5 = false; const v = () => { const c = Math.max(0, giay - (Date.now() - t0) / 1000); e.textContent = pg(c); e.classList.toggle('gap', c < 300 && giay > 600 || c < 10); if (giay > 600 && c < 300 && c > 290 && !bao5) { bao5 = true; docLen('Còn 5 phút'); } if (c <= 0) { dung(); het?.(); } }; const i = setInterval(v, 250); const dung = () => { if (chay) { chay = false; clearInterval(i); } }; khiRoi(dung); v(); return dung; }

/* ---------- Các tab ---------- */
const hangBai = l => `<ul class="ga">${l.map(b => `<li class="${lopX(get('done', b.id), b.id)}"><span class="tick">${ic('xong')}</span><a href="#${b.id}"><b>${b.t}</b>${b.sao ? `<i class="sao" title="Mức ưu tiên">${'★'.repeat(b.sao)}</i>` : ''}<span>${get('done', b.id) && canOn(b.id) ? `<em>${canOn(b.id)}</em> · ` : ''}${get('score', b.id)?.n ? `${get('score', b.id).ok}/${get('score', b.id).n} · ` : ''}${b.ph} phút</span></a></li>`).join('')}</ul>`;
const theoNhom = l => { const g = new Map(); l.forEach(b => g.set(b.nh || '', [...(g.get(b.nh || '') || []), b])); return [...g].map(([k, v]) => (k ? `<h2>${k}</h2>` : '') + hangBai(v)).join(''); };
const TT = { 'nen-tang': ['Nền tảng', 'Phát âm, ngữ pháp cốt lõi và cách học từ. Mỗi bài có câu tự kiểm tra ở cuối, chấm ngay từng câu.'], listening: ['Listening', 'Bốn Part, 40 câu, khoảng 30 phút, chỉ nghe một lần. Học từng dạng câu hỏi trước, sau đó làm nguyên Part.'], reading: ['Reading', 'Ba bài đọc, 40 câu, 60 phút, không có thêm giờ chép đáp án. Số sao cho biết dạng nào nên học trước.'] };
function tuyen(b) {
  const mau = ['#5cbcf2', '#ff8496', '#5fd49a', '#ffbe55'], n = K.lt.length, ci = b ? K.lt.findIndex(c => c.id === b.c.id) : n;
  const X = i => 70 + i * (1060 / (n - 1)), ga = K.lt.map((c, i) => { const x = c.b.filter(z => get('done', z.id)).length; return { x: X(i), t: c.t, p: `${x}/${c.b.length} buổi`, xong: x === c.b.length, nay: i === ci }; });
  const duong = mau.map((m, k) => `<path d="M10 ${86 + k * 9}H1190" stroke="${m}" stroke-width="7" fill="none"/>`).join('');
  const tau = x => `<g transform="translate(${x} 0)"><path d="M0 40l-11-17h22z" fill="#ffc93c"/><rect x="-46" y="-4" width="92" height="28" rx="6" fill="#ffc93c"/><text y="15" text-anchor="middle" style="fill:#111a3a">Bạn ở đây</text></g>`;
  const rong = `<svg class="rong" viewBox="-30 0 1260 190" role="img" aria-label="Bản đồ lộ trình gồm ${n} chặng">${duong}${ga.map(g => `<rect x="${g.x - 13}" y="74" width="26" height="52" rx="13" fill="${g.xong ? '#ffc93c' : '#fff'}" stroke="#0a1a4f" stroke-width="5"/><text x="${g.x}" y="152" text-anchor="middle">${esc(g.t)}</text><text class="phu" x="${g.x}" y="173" text-anchor="middle">${g.p}</text>${g.nay ? `<g transform="translate(0 24)">${tau(g.x)}</g>` : ''}`).join('')}</svg>`;
  const hep = `<svg class="hep" viewBox="0 0 340 ${n * 54 + 10}" role="img" aria-label="Bản đồ lộ trình gồm ${n} chặng">${mau.map((m, k) => `<path d="M${14 + k * 8} 0V${n * 54 + 10}" stroke="${m}" stroke-width="6"/>`).join('')}${ga.map((g, i) => `<rect x="4" y="${i * 54 + 18}" width="46" height="22" rx="11" fill="${g.xong ? '#ffc93c' : '#fff'}" stroke="#0a1a4f" stroke-width="4"/><text x="64" y="${i * 54 + 28}">${esc(g.t)}</text><text class="phu" x="64" y="${i * 54 + 46}">${g.nay ? 'Bạn ở đây · ' : ''}${g.p}</text>`).join('')}</svg>`;
  return rong + hep;
}
const dangThi = () => { const m = location.hash.match(/^#(de[\dA-E])(-[lr])$/); return !!m && !!get('cfg', 'thi-' + m[1] + m[2])?.b; };
/* ---------- Ba việc của Hôm nay: ôn thẻ, sửa câu sai, học tiếp ----------
   s: 'lam' còn phải làm, 'xong' đã làm hôm nay, 'trong' hôm nay không có. cfg.ontd: ngày ôn xong thẻ, cfg.sua: số câu sai đã làm lại trong ngày */
const SUAN = 5, trongHN = t => t >= new Date().setHours(0, 0, 0, 0);
/* Tính là đã học hôm nay: xong một bước, xong trọn một bài, hoặc các phần đã làm cộng lại khoảng 30 phút. Bài kiểm tra band không tính */
const hocHN = () => { if ([...BUOC.keys()].some(id => trongHN(get('done', id)?.t))) return true; let ph = 0; for (const b of ND.bt) { if (BU.get(b.bu)?.kt) continue; const n = b.p.filter(p => xongP(p) && trongHN(Math.max(get('done', p.id)?.t || 0, get('score', p.id)?.t || 0))).length; if (!n) continue; if (b.p.every(xongP)) return true; ph += b.ph * n / b.p.length; } return ph >= 30; };
function viec3() {
  const hn = homnay(), dh = den().length, on = get('cfg', 'ontd')?.d === hn, loi = Object.keys(S.loi).filter(k => get('loi', k) && !get('loi', k).ok && (CAU.has(k) || phanCua(k))).length, c = get('cfg', 'sua'), sua = c?.d === hn ? c.n : 0, it = Math.min(loi, SUAN - sua), b = buoiTiep(), kt = ktCho(), vt = b && viecTiep(b), hoc = hocHN(), g = Math.min(dh, 40);
  const m = kt ? { t: tenBu(kt), p: '35 câu, khoảng một giờ. Đúng từ 70% thì sang band sau.', l: kt.id, n: 'Vào làm' } : !b ? { t: 'Làm đề thi thử', p: 'Bạn đã đi hết lộ trình. Mỗi tuần bấm giờ một đề.', l: 'luyen-de', n: 'Chọn đề' } : vt ? { t: `${hoc ? 'Học thêm' : daVao(b) ? 'Học tiếp' : 'Bắt đầu'} buổi ${b.so}`, p: `${hoc ? 'Hôm nay bạn đã học. Còn sức thì làm tiếp: ' : ''}${vt.t}${!hoc && buocTiep(b) ? `, ${buocTiep(b).p} phút` : ''}`, l: vt.l, n: hoc ? 'Học thêm' : daVao(b) ? 'Học tiếp' : 'Bắt đầu' } : { t: `Kết thúc buổi ${b.so}`, p: 'Đã làm hết các bước và bài tập cần làm.', bu: b.id, n: `Xong buổi ${b.so}` };
  return [
    { t: 'Ôn thẻ từ', s: dh && !on ? 'lam' : on ? 'xong' : 'trong', p: dh && !on ? `${g} thẻ đến hạn, khoảng ${Math.max(1, Math.round(g / 6))} phút` : on ? (dh ? `Đã ôn hôm nay. Còn ${dh} thẻ, ôn thêm cũng được` : 'Đã ôn hết thẻ của hôm nay') : 'Chưa có thẻ nào đến hạn', l: 'on-the', n: on ? 'Ôn thêm' : 'Ôn thẻ', _: on && !dh },
    { t: 'Sửa câu sai', s: it > 0 ? 'lam' : sua ? 'xong' : 'trong', p: it > 0 ? `${it} câu, khoảng ${Math.max(1, Math.round(it * .8))} phút${loi > it ? `. Sau đó còn ${loi - it} câu` : ''}` : sua ? `Đã làm lại ${sua} câu, đúng ${c.ok || 0}${loi ? `, còn ${loi} câu để hôm sau` : ''}` : 'Không có câu sai nào', l: 'sua-cau-sai', n: it > 0 ? 'Sửa câu sai' : 'Sửa thêm', _: !loi },
    { ...m, s: hoc && !kt ? 'xong' : 'lam' }
  ].map(v => v._ && v.s === 'xong' ? { ...v, l: 'hom-nay', n: '' } : v);
}
/* Nút cuối mỗi việc: dẫn thẳng tới việc kế tiếp của hôm nay */
const nutViecSau = () => { const v = viec3().find(v => v.s === 'lam' && v.l && location.hash !== '#' + v.l); return v ? `<a class="nut c" href="#${v.l}">Việc tiếp: ${v.t}</a><a class="nut" href="#hom-nay">Về Hôm nay</a>` : '<a class="nut c" href="#hom-nay">Về Hôm nay</a>'; };

/* ---------- Bài kiểm tra cuối band: b106–b110. Nghe, đọc, ngữ pháp và từ chấm tự động; viết và nói tự soát.
   cfg.kt-<id>: { max, n, ok, lan }. K.kton[id]: nhóm câu nào thì ôn bài nào ---------- */
const DATKT = .7, phanKT = b => btBuoi(b.id).flatMap(x => x.p).filter(p => p.n && !p.k), kqKT = b => { const c = get('cfg', 'kt-' + b.id); return c?.n ? c : null; }, datKT = b => { const c = kqKT(b); return !!c && c.max / c.n >= DATKT; };
const diemKT = b => { const l = phanKT(b), lam = l.filter(p => get('score', p.id)?.nop); return { n: l.reduce((s, p) => s + p.n, 0), ok: lam.reduce((s, p) => s + get('score', p.id).ok, 0), du: l.length > 0 && lam.length === l.length, lam: lam.length }; };
const ghiKT = b => { const d = diemKT(b), c = get('cfg', 'kt-' + b.id) || {}; if (!d.du) { if (c.ghi) put('cfg', 'kt-' + b.id, { ...c, ghi: 0 }); return; } if (!c.ghi || d.ok !== c.ok) put('cfg', 'kt-' + b.id, { max: Math.max(d.ok, c.max || 0), n: d.n, ok: d.ok, lan: (c.lan || 0) + (c.ghi ? 0 : 1), ghi: 1 }); };
/* Bài kiểm tra đang chờ: vừa học hết một band, chưa làm bài của band đó và chưa vào band sau */
const ktCho = () => { const b = buoiTiep(), i = b ? K.lt.findIndex(c => c.id === b.c.id) - 1 : K.lt.length - 1, k = KT[i]; return k && !quaB(k.c) && k.c.b.every(x => get('done', x.id)) && !kqKT(k) && !(b && daVao(b)) ? k : null; };
const dongKT = i => { const k = KT[i]; if (!k) return ''; const c = kqKT(k), lam = diemKT(k).lam; return `<a class="ktd${c && datKT(k) ? ' dat' : ''}" href="#${k.id}"><span><b>Bài kiểm tra band ${k.c.bd}</b><small>${c ? `Cao nhất ${c.max}/${c.n}, ${datKT(k) ? 'đạt' : 'chưa tới 70%'}` : lam ? 'Đang làm dở' : '35 câu. Đúng từ 70% thì sang band sau, làm lúc nào cũng được'}</small></span><i>${c ? 'Xem kết quả' : lam ? 'Làm tiếp' : 'Vào làm'}</i></a>`; };
function veKT(b) {
  const c = b.c, sau = K.lt[b.i + 1], d = diemKT(b), l = btBuoi(b.id), can = Math.ceil(d.n * DATKT), cu = kqKT(b), dat = d.du && d.ok / d.n >= DATKT, tiep = l.find(x => demBT(x) < x.p.length), con = c.b.filter(x => !get('done', x.id)).length, bo = K.lt.slice(0, b.i + 1).filter(x => !quaB(x)).flatMap(x => x.b).filter(x => !get('done', x.id)).length, tung = dat || datKT(b), qua = K.lt.slice(0, b.i + 1).some(quaB), lam = l.some(x => demBT(x)) || l.some(x => x.p.some(p => get('ans', p.id)));
  main.innerHTML = `<p><a href="#band-${b.i + 1}">‹ Band ${c.bd}</a></p>` + tieude(tenBu(b), `${d.n} câu chấm tự động, thêm một phần viết và một phần nói để bạn tự soát. Đúng từ ${can} câu (70%) là đủ nền để sang ${sau ? `band ${sau.bd}` : 'luyện đề'}. Không đạt vẫn học tiếp được.`) + `<div id="ktq"></div>
    <ol class="ktl">${l.map(x => { const p = x.p.find(p => p.n && !p.k), s = p && get('score', p.id), xg = demBT(x) === x.p.length; return `<li class="${xg ? s?.nop && s.ok / p.n < DATKT ? 'cx' : 'xg' : ''}${x === tiep ? ' nay' : ''}"><a href="#${phanTiep(x).id}"><b>${x.t}</b><span>${s?.nop ? `đúng ${s.ok}/${p.n}` : p ? `${p.n} câu · ${x.ph} phút` : xg ? 'đã tự soát' : `tự soát · ${x.ph} phút`}</span></a></li>`; }).join('')}</ol>
    <p class="hang">${tiep && !d.du ? `<a class="nut c" href="#${phanTiep(tiep).id}">${lam ? 'Làm tiếp' : 'Bắt đầu'}: ${tiep.t}</a>` : ''}${lam ? '<button data-ktlai>Làm lại cả bài</button>' : ''}${qua ? '<button data-huyqua>Học lại các buổi đã bỏ qua</button>' : ''}</p>
    <p class="mo nho doc">Đề do Claude soạn, bám những gì band này dạy. Mức 70% và band chỉ là ước lượng.${cu ? ` Bạn đã làm trọn bài ${cu.lan} lần, cao nhất ${cu.max}/${cu.n}.` : ''}</p>`;
  const nl = $('[data-ktlai]'); if (nl) nl.onclick = () => { if (!nl.dataset.chac) { nl.dataset.chac = 1; nl.textContent = 'Bấm lần nữa để xóa câu trả lời cũ'; return; } l.forEach(x => { x.p.forEach(p => { del('ans', p.id); if (get('score', p.id)) put('score', p.id, { ...get('score', p.id), nop: 0 }); del('done', p.id); if (get('draft', p.id)?.nop) put('draft', p.id, { ...get('draft', p.id), nop: 0 }); }); del('done', x.id); del('cfg', 'bt-' + x.id); }); ghiKT(b); ve(); };
  const hq = $('[data-huyqua]'); if (hq) hq.onclick = () => { K.lt.slice(0, b.i + 1).forEach(x => quaB(x) && del('cfg', 'qua-' + x.id)); bao('Đã đưa các buổi trở lại lộ trình'); ve(); };
  if (!d.du) return; const o = $('#ktq');
  choNap([b.id], o, () => {
    /* gom câu sai theo bài cần ôn, nhóm sai nhiều nhất trước */
    const G = new Map(); for (const [p, a, z, t, l2] of K.kton?.[b.id] || []) { const P = BTP.get(p)?.p, A = get('ans', p)?.a || {}; for (const g of P?.g || []) for (const q of g.q) if (q.n >= a && q.n <= z) { const x = G.get(l2) || { t, l: l2, n: 0, s: 0 }; x.n++; if (!dungSai(q, g, A)) x.s++; G.set(l2, x); } }
    const on = [...G.values()].filter(x => x.s).sort((x, y) => y.s - x.s || y.s / y.n - x.s / x.n).slice(0, 3), dau = sau?.b.find(x => !get('done', x.id)) || sau?.b[0], ph = Math.round(d.ok / d.n * 100);
    o.innerHTML = `<section class="o ktk ${dat ? 'dat' : ''}"><b class="so">${d.ok}/${d.n}</b><h2>${dat ? `Đạt ${ph}%, sang ${sau ? `band ${sau.bd}` : 'luyện đề'} được rồi` : tung ? `Lần này đúng ${ph}%. Bạn đã đạt trước đó (${kqKT(b).max}/${d.n}), vẫn sang band sau được` : `Đúng ${ph}%, cần thêm ${can - d.ok} câu nữa mới đạt`}</h2>
      ${on.length ? `<p>${dat ? 'Còn vài chỗ nên xem lại khi rảnh:' : 'Ôn những bài này trước, rồi làm lại bài kiểm tra:'}</p><ul class="kto">${on.map(x => `<li><a href="#${x.l}">${x.t}</a><span>sai ${x.s}/${x.n} câu</span></li>`).join('')}</ul>` : ''}
      <p class="hang">${tung ? (!sau ? '<a class="nut c" href="#luyen-de">Làm đề thi thử</a>' : bo ? `<button class="c" data-qua>Bỏ qua ${bo} buổi chưa học, sang band ${sau.bd}</button><a class="nut" href="#band-${b.i + 1}-buoi">Vẫn học nốt band này</a>` : `<a class="nut c" href="#${dau.id}">Sang band ${sau.bd}: Buổi ${dau.so}</a>`) : `${on[0] ? `<a class="nut c" href="#${on[0].l}">Ôn: ${on[0].t}</a>` : ''}${sau && !con ? `<a class="nut" href="#${dau.id}">Vẫn sang band ${sau.bd}</a>` : ''}`}</p></section>`;
    $$('.kto a, .hang a.nut', o).forEach(a => { const l = a.getAttribute('href').slice(1); if (on.some(x => x.l === l)) a.addEventListener('click', () => ktTu = { b, l }); });
    const q = $('[data-qua]', o); if (q) q.onclick = () => { put('cfg', 'qua-' + c.id, { v: 1 }); K.lt.slice(0, b.i).forEach(x => { if (x.b.some(y => !get('done', y.id))) put('cfg', 'qua-' + x.id, { v: 1 }); }); bao(`Đã chuyển sang band ${sau.bd}. Muốn học lại thì vào Lộ trình, mở Bài kiểm tra band ${c.bd}`); location.hash = dau.id; };
  });
}
const V = {
  'hom-nay'() {
    const b = buoiTiep(), kt = ktCho(), xong = BUOI.filter(b => get('done', b.id)).length, moi = !xong && b && !daVao(b), VB = viec3(), con = VB.filter(v => v.s === 'lam').length;
    const dd = [...BAI.values(), ...DE.values(), ...[...BTP.values()].map(x => ({ ...x.p, t: `${x.b.t}: ${x.p.t}` }))].filter(s => { const a = get('ans', s.id), sc = get('score', s.id); return a && Object.values(a.a || {}).some(Boolean) && !sc?.nop && !(sc?.n && (s.ngay || BAI.has(s.id))); }).slice(0, 4), nh = Object.keys(S.draft).filter(k => get('draft', k)?.w && VIET.has(k) && !get('tu', k)).slice(0, 3);
    const thi = get('cfg', 'thi')?.d, ngayC = thi ? Math.ceil((new Date(thi + 'T00:00') - new Date()) / 864e5) : null, no = BUOI.find(x => get('done', x.id) && btCon(x)), xn = no && btCon(no), dau = VB.find(v => v.s === 'lam');
    const cu = b && KT[K.lt.findIndex(c => c.id === b.c.id) - 1], rot = cu && !daVao(b) && kqKT(cu) && !datKT(cu) && cu;
    main.innerHTML = `<section class="tuyen"><div class="dauh"><div><h1>${con ? `Hôm nay: ${con} việc` : 'Xong việc hôm nay'}</h1><p>Đã xong ${xong}/${BUOI.length} buổi${ngayC > 0 ? ` · còn ${ngayC} ngày tới kỳ thi` : ''}${moi ? ' · <a href="#huong-dan">Cách dùng web</a>' : ''}</p></div>${b ? oHinh(HBU[b.id], 'b') : ''}</div>
      <ol class="v3">${VB.map((v, i) => `<li class="${v.s}"><b class="n">${v.s === 'xong' ? '✓' : i + 1}</b><div><h2>${v.t}</h2><p>${v.p}</p></div>${v.s === 'trong' ? '' : v.bu ? `<button class="nut${v === dau ? '' : ' p'}" data-buoi="${v.bu}">${v.n}</button>` : `<a class="nut${v === dau ? '' : ' p'}" href="#${v.l}">${v.n}</a>`}</li>`).join('')}</ol></section>
    ${['1', '2', '3', ...DSA].flatMap(x => ['l', 'r'].map(k => [`de${x}`, k])).filter(([d, k]) => get('cfg', `thi-${d}-${k}`)?.b).map(([d, k]) => `<p class="o hang day"><span>Bạn đang thi dở <b>Đề ${d[2]}, ${k === 'l' ? 'Listening' : 'Reading'}</b>.${k === 'r' ? ' Đồng hồ vẫn chạy.' : ''}</span><a class="nut" href="#${d}-${k}">Thi tiếp</a></p>`).join('')}
    ${moi && KT[0] && kqKT(KT[0]) ? `<p class="o hang day"><span>${tenBu(KT[0])}: đúng <b>${kqKT(KT[0]).max}/${kqKT(KT[0]).n}</b>. ${datKT(KT[0]) ? 'Bạn đã đạt, có thể bỏ qua band này.' : 'Bắt đầu từ buổi 1 là đúng chỗ.'}</span><a class="nut" href="#${KT[0].id}">Xem kết quả</a></p>` : moi && KT[0] ? `<p class="o hang day"><span>Đã biết chút tiếng Anh? Làm bài kiểm tra band ${KT[0].c.bd} để biết nên bắt đầu từ đâu.</span><a class="nut" href="#${KT[0].id}">Xem bài kiểm tra</a></p>` : ''}
    ${rot ? `<p class="o hang day"><span>${tenBu(rot)}: <b>${kqKT(rot).max}/${kqKT(rot).n}</b>, chưa tới 70%. Nên ôn vài bài trước khi sang band ${b.c.bd}.</span><a class="nut" href="#${rot.id}">Xem bài cần ôn</a></p>` : ''}
    ${no ? `<p class="o hang day"><span>Buổi ${no.so} còn bài tập: <b>${xn.t}</b>, xong ${demBT(xn)}/${xn.p.length} phần</span><a class="nut" href="#${phanTiep(xn).id}">Làm nốt</a></p>` : ''}
    ${b && !kt ? `<h2>Buổi ${b.so}: ${b.t}</h2><p class="mo">${daVao(b) ? demBuoi(b) : `${b.c.t} · ${ghiPh(b)}`} · <a href="#${b.id}">Xem cả buổi</a></p>${viecBuoi(b)}` : ''}
    ${dd.length + nh.length ? `<h2>Đang làm dở</h2><ul>${dd.map(s => `<li><a href="#${s.id}">${s.t}</a></li>`).join('')}${nh.map(k => `<li><a href="#${k}">Bài viết: ${VIET.get(k).t}</a></li>`).join('')}</ul>` : ''}<p class="mo nho" data-luu></p>`;
    ganBuoi();
  },
  'on-the'() {
    view = 'hom-nay'; const dh = den(); main.classList.add('m-tv'); main.innerHTML = `<p><a href="#hom-nay">‹ Hôm nay</a></p><h1>Ôn thẻ đến hạn</h1><div id="on"></div>`;
    if (dh.length) moLuot(dh, [], 1); else $('#on').innerHTML = `<p>Không còn thẻ nào đến hạn hôm nay.</p><p class="hang">${nutViecSau()}</p>`;
  },
  'sua-cau-sai'() { view = 'hom-nay'; const c = get('cfg', 'sua'), con = SUAN - (c?.d === homnay() ? c.n : 0); veLoi(false, true, con > 0 ? con : SUAN); },
  'lo-trinh'() {
    const thi = get('cfg', 'thi')?.d || '', b = buoiTiep(), cl = BUOI.filter(b => !get('done', b.id) && !quaB(b.c)).length; let gy = '';
    if (thi) { const n = Math.ceil((new Date(thi + 'T00:00') - new Date()) / 864e5); gy = n > 0 ? `Còn ${n} ngày, còn ${cl} buổi: học khoảng ${Math.max(1, Math.ceil(cl / Math.max(1, n / 7)))} buổi mỗi tuần.${n < 28 ? ' Bốn tuần cuối nên bấm giờ đề thi thử mỗi tuần một đề.' : ''}` : 'Ngày thi đã qua. Đổi ngày mới nếu bạn thi lại.'; }
    main.innerHTML = tieude('Lộ trình', `${BUOI.length} buổi nối tiếp, không gắn ngày. Cứ có thời gian thì học buổi kế tiếp.`) + `<div class="o hang"><label for="ngay-thi"><b>Ngày thi</b> (nếu đã có)</label><input type="date" id="ngay-thi" value="${esc(thi)}"><span>${gy}</span></div>` +
      `<div class="ltbd">${K.lt.map(c => { const n = c.b.filter(x => get('done', x.id)).length, l = c.b.length, nay = c.b.some(x => x.id === b?.id); return `<details${nay ? ' open' : ''}><summary><b class="so">${c.bd}</b><span><b>${c.t.split(': ')[1]}${nay ? ' · bạn đang ở đây' : ''}</b><small>${l ? `${n}/${l} buổi${quaB(c) ? ', đã bỏ qua phần còn lại' : ''}` : 'đề thi thử'}</small><i class="vach"><u style="width:${l ? n / l * 100 : 0}%"></u></i></span></summary><p class="mo doc">${c.m}</p>${dsBuoi(c, b)}${dongKT(K.lt.indexOf(c))}<p><a href="#band-${K.lt.indexOf(c) + 1}">Luyện thêm kỹ năng của band ${c.bd}</a></p>${c === K.lt.at(-1) ? `<h3>Ba đề thi thử</h3><p class="mo doc">Bấm giờ như thật, mỗi tuần một đề.</p><p class="hang">${[1, 2, 3].map(k => `<a class="nut" href="#de${k}">Đề ${k}</a>`).join('')}</p>` : ''}</details>`; }).join('')}</div>${K.them.map(c => `<h2>Đọc thêm, ngoài lộ trình</h2><div class="ltbd"><details><summary><b class="so">Thêm</b><span><b>${c.t}</b><small>${c.b.filter(x => get('done', x.id)).length}/${c.b.length} buổi</small></span></summary><p class="mo doc">${c.m}</p>${dsBuoi(c)}</details></div>`).join('')}`;
    $('#ngay-thi').onchange = e => { put('cfg', 'thi', { d: e.target.value }); ve(); }; ganBuoi();
  },
  'huong-dan'() { main.innerHTML = tieude('Hướng dẫn') + `<article class="doc">${K.hd}</article>`; },
  'nen-tang'() { const [t, p] = TT['nen-tang']; main.classList.add('m-nt'); main.innerHTML = tieude(t, p) + theoNhom(ND.bai.filter(b => b.tab === 'nen-tang')); },
  listening() { kyNang('listening'); }, reading() { kyNang('reading'); },
  writing() {
    main.classList.add('m-wr'); const it = v => { const t = get('tu', v.id)?.l?.at(-1); return `<li class="${t ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${v.id}"><b>${v.t}</b><span>${v.dang}${t ? ` · tự chấm ${so(t.band)}` : ''}</span></a></li>`; };
    main.innerHTML = tieude('Writing', 'Task 1 viết ít nhất 150 từ trong 20 phút, Task 2 ít nhất 250 từ trong 40 phút. Task 2 nặng điểm hơn.') + `<h2>Bài học</h2>` + theoNhom(ND.bai.filter(b => b.tab === 'writing')) + [1, 2].map(k => `<h2>Đề luyện Task ${k}</h2><ul class="ga">${ND.viet.filter(v => v.task === k).map(it).join('')}</ul>`).join('');
    main.append(h(`<div>${theoBuoi('w')}</div>`));
  },
  speaking() {
    main.classList.add('m-sp'); main.innerHTML = tieude('Speaking', 'Nói trực tiếp với giám khảo 11–14 phút, gồm ba phần. Ghi âm rồi nghe lại là cách nhanh nhất để thấy lỗi của mình.') + `<h2>Bài học</h2>` + theoNhom(ND.bai.filter(b => b.tab === 'speaking')) + [1, 2, 3].map(k => `<h2>Luyện Part ${k}</h2><ul class="ga">${ND.noi.filter(v => v.p === k && !v.bu).map(v => { const t = get('tu', v.id)?.l?.at(-1); return `<li class="${t ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${v.id}"><b>${v.t}</b><span>${v.q.length} câu${t ? ` · tự chấm ${so(t.band)}` : ''}</span></a></li>`; }).join('')}</ul>`).join('') + theoBuoi('s');
  },
  'tu-vung'() { veKhoTu(); },
  'nguon-anh'() { /* gập theo giấy phép */
    view = 'tu-vung'; const g = new Map(); NGH.forEach(x => g.set(x[3], [...(g.get(x[3]) || []), x]));
    main.innerHTML = `<p><a href="#tu-vung">‹ Từ vựng</a></p>` + tieude('Nguồn ảnh', 'Tác giả và giấy phép của từng hình trên web. Ảnh đã được cắt và thu nhỏ.') + `<div class="doc">${[...g].sort((a, b) => b[1].length - a[1].length).map(([k, l]) => `<details><summary>${esc(k)} · ${l.length} hình</summary><div><ul class="ngh">${l.map(x => `<li><b>${esc(x[0])}</b>: ${/^https?:/.test(x[4]) ? `<a href="${esc(x[4])}" target="_blank" rel="noopener">${esc(x[1])}</a>` : esc(x[1])} · ${esc(x[2])}</li>`).join('')}</ul></div></details>`).join('') || '<p>Chưa có ảnh nào.</p>'}</div>`;
  },
  'luyen-de'() {
    main.innerHTML = tieude('Luyện đề', 'Ba đề thi thử đủ bốn kỹ năng, do Claude tự soạn theo cấu trúc IELTS Academic. Đây không phải đề thi thật.') + `<div class="o3">${['de1', 'de2', 'de3'].map((d, i) => `<a class="o" href="#${d}"><h3>Đề ${i + 1}</h3><p>${['Dễ hơn đề thật một chút', 'Ngang đề thật', 'Khó hơn đề thật'][i]}</p><p class="mo">${[['l', 'Listening'], ['r', 'Reading']].map(([k, t]) => { const b = bandDe(d, k); return b == null ? `${t}: chưa làm` : `${t}: band ${so(b)}`; }).join(' · ')}</p></a>`).join('')}</div><h2>Năm đề IELTS A đến E</h2><p class="mo doc">Cũng là các buổi ${BU.get('b91').so} đến ${BU.get('b99').so} (đề A đến C) và ${BU.get('b100').so} đến ${BU.get('b105').so} (đề D, E) của lộ trình. Ở đây bạn thi trọn phần, bấm giờ và xem band; điểm tính chung với buổi học.</p><div class="o3">${DSA.map((x, i) => { const d = 'de' + x; return `<a class="o" href="#${d}"><h3>Đề ${x}</h3><p>${i < 3 ? 'Band 5.5–6.5' : 'Band 6.5 trở lên'}</p><p class="mo">${[['l', 'Listening'], ['r', 'Reading']].map(([k, t]) => { const b = bandDe(d, k); return b == null ? `${t}: chưa làm` : `${t}: band ${so(b)}`; }).join(' · ')}</p></a>`; }).join('')}</div><h2>Luyện thêm</h2><p class="mo doc">Bộ câu ngắn cho ngữ pháp, từ vựng và cách nói khác. Chấm ngay từng câu.</p><div class="m-nt">${hangBai(ND.bai.filter(b => b.tab === 'luyen-them'))}</div><h2>Đề chính thức miễn phí</h2><ul class="doc"><li><a href="https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/academic" target="_blank" rel="noopener">British Council: đề luyện Academic đủ 4 kỹ năng</a></li><li><a href="https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/ielts-familiarisation-test" target="_blank" rel="noopener">British Council: làm quen giao diện thi trên máy</a></li></ul>`;
  },
  'dap-an'() {
    main.innerHTML = tieude('Đáp án', 'Mở sau khi đã làm bài. Lời giải từng câu nằm trong bài sau khi nộp. Đáp án đề A đến E xem ngay trong từng bài sau khi nộp.') + ['de1', 'de2', 'de3'].map((d, i) => `<h2>Đề ${i + 1}</h2>${ND.de.filter(s => s.id.startsWith(d)).map(s => `<details><summary>${s.t.replace(/^Đề \d · /, '')}</summary><div class="scroll"><table>${s.g.flatMap(g => g.q.map(q => `<tr><td><b>${q.n}</b></td><td>${hienA(q, g)}</td></tr>`)).join('')}</table></div></details>`).join('')}<details><summary>Writing và Speaking: bài mẫu</summary><div><ul>${[...ND.viet, ...ND.noi].filter(v => v.id.startsWith(d)).map(v => `<li><a href="#${v.id}">${v.t}</a></li>`).join('')}</ul></div></details>`).join('');
  },
  'thuat-ngu'() { main.innerHTML = tieude('Thuật ngữ', 'Từ viết tắt và cách gọi hay gặp trong tài liệu IELTS.') + `<div class="scroll"><table><tr><th>Thuật ngữ</th><th>Nghĩa</th><th>Ghi chú</th></tr>${K.tn.map(t => `<tr><td><b>${t.w}</b></td><td>${t.n}</td><td>${t.x}</td></tr>`).join('')}</table></div>`; },
  'nhat-ky-loi'() { veLoi(); },
  've-web'() { main.innerHTML = tieude('Về web này') + `<article class="doc">${K.cho}</article>`; },
  'sao-luu'() {
    main.innerHTML = tieude('Tài khoản') + `<div id="tai-khoan"></div><div class="doc"><h2>Sao lưu</h2><p>Tải tiến độ ra một file để giữ riêng. Bản ghi âm Speaking chỉ nằm trong trình duyệt nên không có trong file này.</p><div class="hang"><button class="c" id="xuat">Tải file tiến độ</button><button id="chep">Chép vào bộ nhớ tạm</button></div><h2>Nhập lại tiến độ</h2><p>Mục nào mới hơn sẽ được giữ, nên nhập nhầm file cũ không làm mất bài mới.</p><input type="file" id="tep" accept=".json,application/json" aria-label="Chọn file tiến độ"><p>Hoặc dán nội dung vào đây:</p><textarea id="dan" rows="4" aria-label="Dán nội dung tiến độ"></textarea><button id="nhap">Nhập nội dung đã dán</button></div>`;
    window.IELTS_TK($('#tai-khoan')); hienLuu();
    const dl = () => JSON.stringify({ khoa: KHOA, ngay: new Date().toISOString(), S }), nhap = t => { try { const j = JSON.parse(t); if (j.khoa !== KHOA || !j.S || typeof j.S !== 'object' || !MUC.some(m => Object.keys(j.S[m] || {}).length)) throw 0; gop(j.S); const ok = luuMay(); dayDb(); if (ok || noiluu === 'tk') bao('Đã nhập tiến độ'); veNav(); } catch { bao('Đây không phải file tiến độ của web. Chọn file có tên ielts-tien-do-….json'); } };
    $('#xuat').onclick = async () => { const d = new Date(), f = `ielts-tien-do-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; try { const D = window.claude?.use && await claude.use('downloads'); if (D) { await D.save({ filename: f, data: dl() }); return bao('Đã tải file'); } } catch { return bao('Chưa tải được. Hãy dùng nút Chép vào bộ nhớ tạm'); } const a = h('<a></a>'); a.href = URL.createObjectURL(new Blob([dl()], { type: 'application/json' })); a.download = f; document.body.append(a); a.click(); a.remove(); };
    $('#chep').onclick = () => chep(dl()); $('#tep').onchange = async e => e.target.files[0] && nhap(await e.target.files[0].text()); $('#nhap').onclick = () => nhap($('#dan').value);
  }
};
const chep = async t => { try { await navigator.clipboard.writeText(t); bao('Đã chép'); } catch { const a = h('<textarea></textarea>'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); bao(ok ? 'Đã chép' : 'Trình duyệt không cho chép. Hãy bôi đen chữ rồi chép tay'); } };
const dsBuoc = (b, bt = '') => `<ol class="buoc">${b.v.map(v => `<li class="m-${MAUB[v.k]}${xongBuoc(v) ? ' ' + lopX(1, v.l) : v === buocTiep(b) ? ' nay' : ''}"><a href="#${v.l}"><i>${ic(MAUB[v.k])}</i><b>${TENB[v.k]}</b><span>${v.t}</span><small>${xongBuoc(v) && canOn(v.l) ? `<em>${canOn(v.l)}</em>` : `${v.p} phút`}</small></a></li>`).join('')}${bt}</ol>`;
/* Dòng thứ bảy ở Hôm nay: bài tập về nhà */
const dsBuoi = (c, nay) => `<ol class="lt">${c.b.map(x => { const d = get('done', x.id), v = x.v.length ? x.v.map(v => [MAUB[v.k], xongBuoc(v), xongBuoc(v) && canOn(v.l)]) : btBuoi(x.id).map(y => ['nt', demBT(y) === y.p.length, onBT(y)]); return `<li class="${d ? 'xong' : ''}${x.id === nay?.id ? ' nay' : ''}"><a href="#${x.id}"><b class="n">${x.so}</b><span><b>${x.t}</b><small>${x.ct ? ghiPh(x) : x.ph + ' phút'}${d ? ' · học ngày ' + ngay(d.t) : x.id === nay?.id ? ' · buổi tiếp theo' : ''}</small></span>${oHinh(HBU[x.id], 'b', { phu: 1 })}<i class="cham" title="${v.filter(y => y[1]).length}/${v.length} ${x.v.length ? 'bước' : 'bài'} đã xong${v.some(y => y[2]) ? `, ${v.filter(y => y[2]).length} cần ôn` : ''}">${v.map(y => `<u class="m-${y[0]}${y[2] ? ' nua' : y[1] ? ' on' : ''}"></u>`).join('')}</i></a></li>`; }).join('')}</ol>`;
const dongBT = b => { const l = btCan(b), n = l.filter(x => demBT(x) === x.p.length).length, o = l.reduce((s, y) => s + onBT(y), 0), x = btCon(b) || l.find(onBT) || l[0]; return l.length ? `<li class="m-nt${n === l.length ? (o ? ' can' : ' xong') : buocTiep(b) ? '' : ' nay'}"><a href="#${phanTiep(x).id}"><i>${ic('bt')}</i><b>Bài tập</b><span>${x.t}</span><small>${n === l.length && o ? `<em>${o} phần cần ôn</em>` : `${n}/${l.length} bài, ${b.ct} phút`}</small></a></li>` : ''; };
/* Bài tập của buổi: cần làm trước, làm thêm gập lại cho tới khi đã bắt đầu */
const haiNhomBT = b => { const l = btBuoi(b.id), c = btCan(b), t = l.filter(x => x.them); return !b.ct ? dsBT(l) : `<h3>Cần làm, ${b.ct} phút</h3>${dsBT(c)}${t.length ? `<details class="lth"${t.some(demBT) ? ' open' : ''}><summary>Làm thêm, ${t.length} bài, ${t.reduce((s, x) => s + x.ph, 0)} phút</summary><div><p class="mo">Không bắt buộc. Làm khi còn sức hoặc khi thấy phần này còn yếu.</p>${dsBT(t)}</div></details>` : ''}`; };
const viecBuoi = b => `${b.v.length ? dsBuoc(b, dongBT(b)) : dsBT(btBuoi(b.id))}<p><b>Xong khi:</b> ${b.x}</p><button data-buoi="${b.id}"${viecTiep(b) ? '' : ' class="c"'}>Đánh dấu đã học xong</button>`;
const ganBuoi = () => $$('[data-buoi]').forEach(b => b.onclick = () => { const id = b.dataset.buoi, x = !get('done', id); xongBai(id, x); bao(x ? 'Đã ghi nhận buổi học' : 'Đã bỏ đánh dấu'); ve(); });
const theoBuoi = k => { const l = BUOI.map(b => ({ b, v: b.v.find(v => v.k === k) })).filter(x => x.v); return `<h2>Trong ${l.length} buổi học</h2><ul class="ga">${l.map(({ b, v }) => `<li class="${lopX(xongBuoc(v), v.l)}"><span class="tick">${ic('xong')}</span><a href="#${v.l}"><b>${v.t}</b><span>${xongBuoc(v) && canOn(v.l) ? `<em>${canOn(v.l)}</em> · ` : ''}Buổi ${b.so} · ${v.p} phút</span></a></li>`).join('')}</ul>`; };
function kyNang(t) { main.classList.add('m-' + MAU[t]); const [a, p] = TT[t]; main.innerHTML = tieude(a, p) + theoNhom(ND.bai.filter(b => b.tab === t)) + theoBuoi(t[0]) + `<h2>Luyện nguyên phần</h2><ul class="ga">${ND.de.filter(s => s.kn === t).map(s => `<li class="${get('score', s.id)?.nop ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${s.id}"><b>${s.t}</b><span>${get('score', s.id)?.nop ? `${get('score', s.id).ok}/${s.n}` : s.n + ' câu'}</span></a></li>`).join('')}</ul>`; }

/* Buổi học: sáu bước, bước nào cũng là một trang riêng */
const thanhBuoc = id => { const b = BU.get(id.slice(0, 3)); return `<p><a href="#${b.id}">‹ Buổi ${b.so}: ${b.t}</a></p><nav class="tb" aria-label="Các bước của buổi ${b.so}">${b.v.map(v => `<a href="#${v.l}" class="m-${MAUB[v.k]}${v.l === id ? ' on' : ''}${xongBuoc(v) ? ' ' + lopX(1, v.l) : ''}"${v.l === id ? ' aria-current="step"' : ''}><i>${ic(MAUB[v.k])}</i>${TENB[v.k]}${xongBuoc(v) && canOn(v.l) ? '<small>cần ôn</small>' : ''}</a>`).join('')}</nav>`; };
function chanBuoc(id) {
  const b = BU.get(id.slice(0, 3)), i = b.v.findIndex(v => v.l === id), v = b.v[i], sau = b.v[i + 1], e = h('<div class="hang chan"></div>');
  const bt = !sau && (btCon(b) || btBuoi(b.id)[0]), toi = sau ? [sau.l, TENB[sau.k]] : bt ? [phanTiep(bt).id, `bài tập ${bt.t}`] : [b.id, `tổng kết buổi ${b.so}`];
  const veC = () => { const x = v.k === 'v' || xongBuoc(v), o = v.k === 'v' ? '' : canOn(id); /* o: chưa đạt, nút đi tiếp thành nút phụ */
    e.innerHTML = o ? `<p class="duoi">${o === 'cần ôn' && Object.values(get('ans', id)?.a || {}).filter(Boolean).length < (get('score', id)?.n || 0) ? 'Bạn đang làm lại. Trả lời hết để có điểm mới.' : o === 'cần ôn' ? 'Bước này đúng dưới 60%, nên làm lại câu sai ở trên rồi hãy đi tiếp.' : 'Trả lời hết câu hỏi ở trên để biết mình nắm được chưa.'}</p>${x ? `<a class="nut" href="#${toi[0]}">Vẫn sang ${toi[1]}</a><button data-xb>Bỏ đánh dấu đã xong</button>` : `<button data-xb>Vẫn sang ${toi[1]}</button>`}` : x ? `<a class="nut c" href="#${toi[0]}">Sang ${toi[1]}</a>${v.k === 'v' ? '' : '<button data-xb>✓ Đã xong · bỏ đánh dấu</button>'}` : `<button data-xb class="c">Xong, sang ${toi[1]}</button><a class="nut" href="#${toi[0]}">Để sau, sang ${sau ? 'bước kế' : 'phần kế'}</a>`; const n = $('[data-xb]', e); if (n) n.onclick = () => { xongBai(id, !x); if (!x) { soatBuoi(b); location.hash = toi[0]; return; } veC(); const t = $('.tb'); if (t) t.replaceWith(h(`<div>${thanhBuoc(id)}</div>`).lastElementChild); }; }; veC(); e.ve = () => { veC(); const t = $('.tb'); if (t) t.replaceWith(h(`<div>${thanhBuoc(id)}</div>`).lastElementChild); }; return e;
}
function veBuoi(b) {
  const t = viecTiep(b), D = BUOI.includes(b) ? BUOI : THEM, i = D.indexOf(b), x = get('done', b.id), sau = D[i + 1], cuoi = D === BUOI ? ['luyen-de', 'Làm đề thi thử'] : ['lo-trinh', 'Về Lộ trình'];
  main.innerHTML = `<section class="tuyen buoi"><p class="so31">${D === BUOI ? `Buổi ${b.so}<span>/${BUOI.length}</span>` : 'Đọc thêm'}</p><div><h1>${b.t}</h1><p>${b.c.t}${D === BUOI ? '' : ', ngoài lộ trình IELTS'} · ${ghiPh(b)}, chia làm hai lần học cũng được</p><p class="hang">${t ? `<a class="nut" href="#${t.l}">${daVao(b) ? 'Học tiếp' : 'Bắt đầu'}: ${t.t}</a>` : x ? `<a class="nut" href="#${sau ? sau.id : cuoi[0]}">${sau ? `Sang buổi ${sau.so}` : cuoi[1]}</a>` : `<button class="nut" data-buoi="${b.id}">Đánh dấu xong buổi ${b.so}</button>`}<span>${demBuoi(b)}</span></p></div>${oHinh(HBU[b.id], 'b')}</section>${DSA[Math.floor((+b.id.slice(1) - 91) / 3)] ? (() => { const n = +b.id.slice(1) - 91, d = 'de' + DSA[Math.floor(n / 3)], k = n % 3; return `<p class="o hang day"><span>${k < 2 ? `Muốn làm liền cả phần ${k ? 'Đọc trong 60 phút' : 'Nghe, mỗi Part một lần'} rồi xem band?` : `Đủ bốn kỹ năng thì xem band tổng của Đề ${d[2]}.`}</span><a class="nut" href="#${d}${['-l', '-r', ''][k]}">${k < 2 ? 'Thi như thật' : 'Xem band'}</a></p>`; })() : ''}
    <div class="hai2"><div>${b.v.length ? `<h2>Sáu bước của buổi</h2>${dsBuoc(b)}${btBuoi(b.id).length || b.bt.length ? '<h2>Bài tập về nhà</h2>' : ''}` : `<h2>${['Bài của buổi', 'Bài của buổi, đề do Claude soạn', 'Bài của buổi, do Claude soạn', 'Bài của buổi, làm đề chính thức'][b.tu || 0]}</h2>`}${btBuoi(b.id).length ? haiNhomBT(b) : ''}${b.bt.length ? `<ul>${b.bt.map(m => `<li>${m}</li>`).join('')}</ul>` : ''}</div><div><h2>Học xong bạn làm được</h2><ul>${b.mt.map(m => `<li>${m}</li>`).join('')}</ul><p><b>Xong khi:</b> ${b.x}</p><div id="so-buoi"></div>${b.hoc.length ? `<h3>Đọc thêm trên web</h3><ul>${b.hoc.map(k => `<li><a href="#${k}">${(BAI.get(k) || VIET.get(k) || NOI.get(k) || { t: k }).t}</a></li>`).join('')}</ul>` : ''}${b.tu ? `<p class="mo nho">${b.tu === 3 ? 'Đề nằm ở trang của ielts.org và British Council, cần có mạng để mở.' : `${b.tu === 2 ? 'Bài' : 'Đề'} tự soạn theo khuôn IELTS, không phải đề thi thật. Độ khó là ước lượng.`}</p>` : ``}</div></div>
    <div class="hang chan"><button data-buoi="${b.id}"${x || t ? '' : ' class="c"'}>${x ? 'Bỏ đánh dấu' : 'Đánh dấu đã học xong buổi này'}</button>${D[i - 1] ? `<a class="nut" href="#${D[i - 1].id}">Buổi ${D[i - 1].so}</a>` : ''}${sau ? `<a class="nut" href="#${sau.id}">Buổi ${sau.so}: ${sau.t}</a>` : `<a class="nut" href="#${cuoi[0]}">${cuoi[1]}</a>`}${t ? `<a class="nut" href="#${t.l}">${daVao(b) ? 'Học tiếp' : 'Bắt đầu'}: ${t.t}</a>` : ''}</div>`; if (b.st) $('#so-buoi').append(oSo(b)); ganBuoi();
}
/* Chép chính tả từng câu của bài nghe */
const tach = t => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
function soChep(goc, go) { const a = tach(goc), g = tach(go), n = a.length, m = g.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === g[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); const dung = new Set(); let i = 0, j = 0; while (i < n && j < m) { if (a[i] === g[j]) { dung.add(i); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; } let k = 0; const ra = goc.split(/\s+/).map(w => { const c = tach(w), ok = c.every((_, q) => dung.has(k + q)); k += c.length; return ok ? esc(w) : `<mark>${esc(w)}</mark>`; }).join(' '); return { ra, ok: dung.size, n }; }
function chepTa(b) {
  const L = b.scr.l.filter(l => !l.n), ds = L.map((l, i) => ({ t: l.t, s: l.s, b: l.b, e: (L.slice(i + 1).find(x => x.b != null)?.b ?? b.scr.d) - .1, i })).filter(l => l.s !== 'NARR' && l.b != null && l.t.split(' ').length >= 5 && l.t.split(' ').length <= 24).slice(0, 10), ma = b.id + '-chep', D = () => get('draft', ma)?.c || {};
  const e = h(`<section class="chep"><h2>Chép chính tả</h2><p class="mo doc">Bấm nghe từng câu, gõ lại đúng từng chữ rồi so. Từ tô vàng là từ bạn thiếu hoặc nghe sai. Nghe tối đa ba lần trước khi xem.</p><ol></ol><div class="tong"></div></section>`), o = $('ol', e); let hen, dg, luot = 0; const a = tieng(); /* dg: nút của câu đang nghe */
  const thoi = () => { luot++; clearTimeout(hen); a.pause(); if (dg) dg.textContent = 'Nghe'; dg = null; }; a.onpause = () => { if (a.paused && dg?.textContent === 'Dừng') thoi(); }; khiRoi(() => { thoi(); nguonT.delete(a); });
  const tong = () => { const v = ds.map(d => D()[d.i]).filter(x => x?.x); if (!v.length) return $('.tong', e).textContent = ''; const r = ds.filter(d => D()[d.i]?.x).map(d => soChep(d.t, D()[d.i].g)); $('.tong', e).innerHTML = `<p><b>${Math.round(100 * r.reduce((s, x) => s + x.ok, 0) / r.reduce((s, x) => s + x.n, 0))}%</b> số từ đúng trong ${v.length} câu đã so.</p>`; };
  ds.forEach(d => { const c = D()[d.i], li = h(`<li><div class="hang"><button data-n>Nghe</button><input aria-label="Chép câu ${d.i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(c?.g || '')}"><button data-s>So</button></div><p class="kq"></p></li>`), ip = $('input', li), so1 = () => { const r = soChep(d.t, ip.value); $('.kq', li).innerHTML = `<b>${r.ok}/${r.n}</b> ${r.ra}`; };
    $('[data-n]', li).onclick = async ev => {
      const n = ev.currentTarget, dangNghe = dg === n; thoi(); if (dangNghe) return; const l = luot; dg = n; n.textContent = 'Đang tải'; imKhac(a);
      try { if (!a.getAttribute('src')) { const u = await nguon(b.scr.au); if (l !== luot) return; a.src = u; } if (a.readyState < 1) await napDau(a); if (l !== luot) return; a.currentTime = d.b; await a.play(); if (l !== luot) return; n.textContent = 'Dừng'; hen = setTimeout(thoi, (d.e - d.b) * 1000); }
      catch (x) { if (l !== luot) return; thoi(); a.removeAttribute('src'); kho.delete(b.scr.au); loiAudio(x); }
    };
    const luu = x => { put('draft', ma, { c: { ...D(), [d.i]: { g: ip.value, x: x || D()[d.i]?.x || 0 } } }); daGhi(ip); }; ip.onchange = () => luu(0); khiLuu(() => moiGo(ip) && luu(0)); $('[data-s]', li).onclick = () => { if (!ip.value.trim()) return bao('Gõ câu bạn nghe được trước đã'); luu(1); so1(); tong(); }; ip.onkeydown = ev => { if (ev.key === 'Enter') $('[data-s]', li).click(); }; if (c?.x) so1(); o.append(li); }); tong(); return e;
}
/* Viết trong buổi: dựng câu theo gợi ý, rồi một đoạn hoặc bài trọn vẹn */
function veVietBuoi(w) {
  main.classList.add('m-wr'); const D = () => get('draft', w.id) || {}, V0 = w.viet && VIET.get(w.viet);
  main.innerHTML = thanhBuoc(w.id) + `<article class="doc"><h1>${w.t}</h1>${w.h}</article><h2>Dựng câu</h2><p class="mo doc">Viết câu theo gợi ý và yêu cầu, rồi mở câu mẫu để so. Câu của bạn khác mẫu mà đúng ngữ pháp, đủ ý thì vẫn được.</p><ol class="dc doc"></ol><div id="doan"></div>`;
  w.c.forEach((c, i) => { const v = D().c?.[i], li = h(`<li><p>${c.g}</p>${c.y ? `<p class="mo nho">${c.y}</p>` : ''}<textarea rows="2" lang="en" spellcheck="false" aria-label="Câu ${i + 1}">${esc(v?.g || '')}</textarea><button data-m>Xem câu mẫu</button><div class="mauc"></div></li>`), ta = $('textarea', li), mo = () => { const ok = c.m.some(m => tach(m).join(' ') === tach(ta.value).join(' ')); $('.mauc', li).innerHTML = `${ok ? '<p class="okc"><b>Trùng câu mẫu.</b></p>' : ''}${c.m.map(m => `<p class="vanmau">${esc(m)}</p>`).join('')}`; $('[data-m]', li).hidden = true; }, luu = x => { put('draft', w.id, { ...D(), c: { ...D().c, [i]: { g: ta.value, x: x || D().c?.[i]?.x || 0 } } }); daGhi(ta); };
    ta.onchange = () => luu(0); khiLuu(() => moiGo(ta) && luu(0)); $('[data-m]', li).onclick = () => { luu(1); mo(); }; if (v?.x) mo(); $('.dc').append(li); });
  const o = $('#doan');
  if (V0) o.append(h(`<section class="doc"><h2>Bài viết trọn vẹn</h2><p>${V0.t} · Task ${V0.task} · ${V0.dang}. Trang bài viết có đồng hồ, đếm từ, bài mẫu và bảng tự chấm.</p><p><a class="nut c" href="#${V0.id}">${get('draft', V0.id)?.w ? 'Viết tiếp' : 'Vào viết bài'}</a></p></section>`));
  if (w.de) { const s = h(`<section class="doc"><h2>${V0 ? 'Khởi động bằng một đoạn' : 'Viết đoạn'}</h2><p class="vanmau">${w.de}</p><textarea class="v ngan" lang="en" spellcheck="false" aria-label="Đoạn văn của bạn">${esc(D().w || '')}</textarea><div class="hang"><span data-d></span><button class="c" data-n>Xem đoạn mẫu</button><button data-c>Chép để nhờ Claude chấm</button></div><div data-o></div></section>`), ta = $('textarea', s), dt = () => { const n = demTu(ta.value); $('[data-d]', s).textContent = `${n} từ${n < w.it ? `, cần ít nhất ${w.it}` : ''}`; }, luu = () => { if (moiGo(ta)) { put('draft', w.id, { ...D(), w: ta.value }); daGhi(ta); } }, mo = () => $('[data-o]', s).innerHTML = `<h3>Đoạn mẫu</h3><div class="vanmau">${w.mau}</div><p class="mo">${w.sotu} từ · tự soạn</p>${w.gc}`; let t; dt(); ta.oninput = () => { dt(); clearTimeout(t); t = setTimeout(luu, 500); }; khiLuu(luu);
    $('[data-n]', s).onclick = () => { luu(); put('draft', w.id, { ...D(), nop: 1 }); mo(); }; if (D().nop) mo(); $('[data-c]', s).onclick = () => chep(`Chấm giúp mình đoạn viết tiếng Anh này: chỉ ra lỗi ngữ pháp, từ vựng, rồi viết lại các câu yếu.\n\nĐỀ: ${h(`<div>${w.de}</div>`).textContent}\n\nBÀI (${demTu(ta.value)} từ):\n${ta.value}`); V0 ? o.prepend(s) : o.append(s); }
  main.append(chanBuoc(w.id));
}

/* Bài đang dở: nút nhảy thẳng tới câu chưa trả lời, đặt ngay dưới tên bài */
const lamTiep = (bo, sau) => { const { n, tl } = bo.tong(), q = bo.cho(); if (!tl || !q || bo.daNop() || !sau) return; const e = h(`<p class="hang"><button class="c">Làm tiếp câu ${q.n}</button><span class="mo">Đã trả lời ${tl}/${n}</span></p>`); $('button', e).onclick = () => { bo.toi(bo.cho()?.id || q.id); e.remove(); }; sau.after(e); };
function veBai(b) {
  main.classList.add('m-' + (b.bu ? MAUB[b.k] : MAU[b.tab])); const l = ND.bai.filter(x => x.tab === b.tab), i = l.indexOf(b), sau = l[i + 1], ten = { 'nen-tang': 'Nền tảng', 'luyen-them': 'Luyện thêm' }[b.tab] || TENKN[b.tab];
  main.innerHTML = (b.bu ? thanhBuoc(b.id) : `<p><a href="#${b.tab === 'luyen-them' ? 'luyen-de' : b.tab}">‹ ${ten}</a></p>`) + `<article class="doc"><h1>${b.t}</h1><p class="mo">${b.sao ? `<span class="sao">${'★'.repeat(b.sao)}</span> · ` : ''}khoảng ${b.ph} phút</p>${b.h}<p class="mo nho">Nguồn: ${b.ng}</p></article><div id="kt"></div><div class="hang" style="margin-top:28px"><button id="xong"></button>${sau ? `<a class="nut" href="#${sau.id}">Bài sau: ${sau.t}</a>` : ''}</div>`;
  let chan; if (b.bu) $('#xong').parentElement.replaceWith(chan = chanBuoc(b.id)); else {
  const nx = () => { const x = get('done', b.id); $('#xong').textContent = x ? `${canOn(b.id) ? '' : '✓ '}Đã học · bỏ đánh dấu` : 'Đánh dấu đã học'; $('#xong').className = x ? '' : 'c'; }; nx(); $('#xong').onclick = () => { xongBai(b.id, !get('done', b.id)); nx(); veNav(); }; }
  if (b.g) {
    const k = $('#kt'), dl = b.pas || b.scr; k.append(h(`<h2>${b.k === 'l' ? 'Nghe và trả lời' : b.k === 'r' ? 'Bài đọc' : dl ? 'Bài tập áp dụng' : 'Tự kiểm tra'}</h2>`)); let au;
    if (b.scr?.au) { au = mayNghe(b.id, b.scr); k.append(au); } if (b.pas) k.append(baiDoc({ pas: b.pas, g: b.g }, false));
    const bo = boCau(b, { ngay: true, chia: true, laiSai: true }); if (chan) ['du', 'lamlai'].forEach(x => bo.addEventListener(x, chan.ve)); lamTiep(bo, $('.doc h1')); bo.classList.add('doc'); if (b.bu && b.pas) { main.classList.add('main-rong'); const hai = h('<div class="hai"></div>'), pp = h('<div></div>'); pp.append(bo); hai.append($('.bd', k), pp); k.append(hai); doiDoc(); } else k.append(bo); if (b.bu && b.scr?.au) { k.append(chepTa(b)); const nh = h('<section class="doc"><h2>Nhại theo</h2><p class="mo">Mở lời thoại (hiện sau khi trả lời hết câu hỏi), bấm một câu để nghe rồi nói đè theo: đúng nhịp, đúng chỗ nối âm. Ghi âm cả đoạn, nghe lại và so với bản gốc.</p></section>'); nh.append(ghiAm(b.id + '-nhai')); k.append(nh); }
    const them = () => { if (!dl || $('#xemtr')) return; if (b.pas) { $('.bd', k).replaceWith(baiDoc({ pas: b.pas, g: b.g }, true)); } else k.append(h('<h3 id="xemtr">Lời thoại</h3>'), banNghe(b, au)); };
    if (bo.tong().tl === bo.tong().n) them(); bo.addEventListener('du', them); bo.addEventListener('xem', e => { them(); nhay(k, e.detail); });
    bo.addEventListener('lamlai', () => { $('#xemtr')?.nextSibling?.remove(); $('#xemtr')?.remove(); if (b.pas) $('.bd', k).replaceWith(baiDoc({ pas: b.pas, g: b.g }, false)); });
  }
}

/* ---------- Bài tập về nhà: mỗi bài nhiều phần, mỗi lần một phần ---------- */
const BT = new Map(ND.bt.map(b => [b.id, b])), BTP = new Map(ND.bt.flatMap(b => b.p.map(p => [p.id, { p, b }])));
/* Lúc mở web chỉ có mục lục (id, tên, số câu). Nội dung từng buổi ở noi-dung/bt-bNN.js, nạp bằng thẻ script để bản offline cũng chạy, rồi gộp vào đúng các đối tượng của mục lục. */
const napRoi = new Map(), coBT = bu => ND.bt.some(b => b.bu === bu), daNap = bu => ND.bt.every(b => b.bu !== bu || b.du);
const phanCua = id => { const m = id.match(/^(b\d{2,3}-.+)-\d+$/); return m && BTP.has(m[1]) ? m[1] : null; };
const gopBT = bu => { for (const b of window.NDB?.[bu] || []) { const c = BT.get(b.id); if (!c || c.du) continue; b.p.forEach(p => { const x = BTP.get(p.id); if (x) Object.assign(x.p, p); }); const { p, ...r } = b; Object.assign(c, r); c.du = c.p.every(x => b.p.some(p => p.id === x.id)); ghiCau(c.p); } if (window.NDB) delete NDB[bu]; return daNap(bu); };
const napBT = bu => { if (!napRoi.has(bu)) napRoi.set(bu, new Promise((ok, ko) => { const s = document.createElement('script'), t = setTimeout(ko, 25e3); s.onload = () => { clearTimeout(t); s.remove(); gopBT(bu) ? ok() : ko(); }; s.onerror = () => { clearTimeout(t); s.remove(); ko(); }; s.src = `noi-dung/bt-${bu}.js`; document.head.append(s); }).catch(() => { napRoi.delete(bu); throw Error('Chưa tải được bài tập ' + bu); })); return napRoi.get(bu); };
/* Chạy f khi mọi buổi trong ds đã có nội dung; trong lúc chờ hiện trạng thái ở o, hỏng thì có nút thử lại */
function choNap(ds, o, f) {
  ds = ds.filter(x => !daNap(x)); if (!ds.length) return f(); let con = true; khiRoi(() => con = false);
  const thu = () => { o.innerHTML = '<p class="tai" role="status" data-nap>Đang tải bài tập…</p>'; Promise.all(ds.map(napBT)).then(() => { if (con) { o.innerHTML = ''; f(); } }, () => { if (!con) return; o.innerHTML = '<div class="o doc" role="alert"><p><b>Chưa tải được bài tập.</b> Kiểm tra mạng rồi thử lại, hoặc tải lại trang. Tiến độ của bạn vẫn còn nguyên.</p><button class="c" data-thu>Thử lại</button></div>'; $('[data-thu]', o).onclick = thu; }); }; thu();
}
function choBT(b, f) { if (daNap(b.bu)) return f(); const B = BU.get(b.bu), o = h('<div></div>'); main.innerHTML = `<p>${lienBu(B)}</p><h1>${b.t}</h1>`; main.append(o); choNap([b.bu], o, () => { ve(); }); }
const xongP = p => !!get('done', p.id) || !!get('score', p.id)?.nop || !!(p.ngay && get('score', p.id)?.n), demBT = b => b.p.filter(xongP).length, onBT = b => BU.get(b.bu)?.kt ? 0 : b.p.filter(p => xongP(p) && canOn(p.id)).length, btBuoi = id => ND.bt.filter(b => b.bu === id).sort((a, b) => (a.them || 0) - (b.them || 0));
/* Phần nên mở: phần đang dở, xong rồi thì phần chưa làm kế tiếp */
const phanTiep = b => { const p = BTP.get(get('cfg', 'bt-' + b.id)?.p)?.p, i = b.p.indexOf(p); return p && !xongP(p) ? p : b.p.slice(i + 1).find(x => !xongP(x)) || b.p.find(x => !xongP(x)) || p || b.p[0]; };
const dsBT = l => `<ul class="ga m-ls">${l.map(b => { const n = demBT(b), o = onBT(b); return `<li class="${n === b.p.length ? (o ? 'can' : 'xong') : ''}"><span class="tick">${ic('xong')}</span><a href="#${b.id}"><b>${b.t}</b><span>${o ? `<em>${o} phần cần ôn</em> · ` : ''}${n ? `${n}/${b.p.length} phần · ` : ''}${b.ph} phút</span></a></li>`; }).join('')}</ul>`;
const oSo = b => { const e = h(`<section class="so-tay"><h3>Sổ tay buổi ${b.so}</h3>${b.st ? `<p>${b.st}</p>` : ''}<textarea rows="6" aria-label="Sổ tay buổi ${b.so}" placeholder="Ghi ở đây, web tự lưu">${esc(get('draft', b.id + '-so')?.w || '')}</textarea></section>`), ta = $('textarea', e); let t; const luu = () => { clearTimeout(t); if (moiGo(ta)) { put('draft', b.id + '-so', { w: ta.value }); daGhi(ta); } }; ta.oninput = () => { clearTimeout(t); t = setTimeout(luu, 500); }; khiLuu(luu); return e; };
V['so-tay'] = () => { main.innerHTML = dauCN('so-tay', 'Ghi chép của bạn theo từng buổi, tự lưu cùng tiến độ. Đọc lại vài phút trước mỗi buổi học.'); const co = [...BU.values()].filter(b => !b.kt && get('draft', b.id + '-so')?.w), nay = buoiTiep(); if (nay && !co.includes(nay)) co.unshift(nay); const o = h('<div class="doc"></div>'); co.forEach(b => o.append(oSo(b))); const kh = [...BU.values()].filter(b => !b.kt && !co.includes(b)); o.append(h(`<label class="hang"><b>Mở sổ của buổi khác</b><select id="so-khac"><option value="">Chọn buổi</option>${kh.map(b => `<option value="${b.id}">Buổi ${b.so}: ${b.t}</option>`).join('')}</select></label>`)); main.append(o); $('#so-khac').onchange = e => { const b = BU.get(e.target.value); if (!b) return; o.insertBefore(oSo(b), o.lastElementChild); $(`option[value="${b.id}"]`, e.target).remove(); e.target.value = ''; }; };
/* Các đoạn trong một bài nghe: [{n, b, e, l}] */
const doanNghe = scr => { const r = []; for (const x of scr.l) { if (x.n) r.push({ n: x.n, b: x.b, l: [] }); else { if (!r.length) r.push({ n: '', b: x.b, l: [] }); r.at(-1).l.push(x); } } r.forEach((d, i) => d.e = r[i + 1] ? Math.max(d.l.at(-1).b + .5, r[i + 1].b - 1.5) : scr.d); return r; };
function nhaiTheo(b, ds) {
  const D = ds.flatMap(p => doanNghe(p.scr).map(d => ({ ...d, au: p.scr.au, p }))), ma = b.id + '-doc', e = h(`<section class="doc"><p>Chọn một đoạn. Nghe bản gốc, nói đè theo hai ba lượt, rồi ghi âm và nghe so: âm cuối, trọng âm, chỗ nối âm.</p><div class="hang"><label class="hang"><b>Đoạn</b><select>${D.map((d, i) => `<option value="${i}">${d.p.t}${d.n ? (/^\d+$/.test(d.n) ? `, số ${d.n}` : `: ${d.n}`) : ''}</option>`).join('')}</select></label><button class="c" data-g>Nghe bản gốc</button></div><div class="tr"></div><div data-ga></div></section>`), s = $('select', e), g = $('[data-g]', e), a = tieng(); let den = 0, d, luot = 0, cho = false;
  a.ontimeupdate = () => { if (a.currentTime >= den) a.pause(); }; a.onpause = () => { if (!cho) g.textContent = 'Nghe bản gốc'; }; a.onplay = () => g.textContent = 'Dừng'; const thoi = () => { luot++; cho = false; a.pause(); g.textContent = 'Nghe bản gốc'; }; khiRoi(() => { thoi(); mayHien = null; nguonT.delete(a); }); mayHien = { bat: () => g.click(), lui: () => a.currentTime = Math.max(d.b, a.currentTime - 5) };
  const phat = async (t, k) => {
    const l = ++luot; cho = true; a.pause(); imKhac(a); g.textContent = 'Đang tải';
    try { const u = await nguon(d.au); if (l !== luot) return; if (a.dataset.u !== u) { a.src = u; a.dataset.u = u; } if (a.readyState < 1) await napDau(a); if (l !== luot) return; den = k; a.currentTime = t; await a.play(); if (l === luot) { cho = false; g.textContent = 'Dừng'; } }
    catch (x) { if (l !== luot) return; delete a.dataset.u; kho.delete(d.au); thoi(); loiAudio(x); }
  };
  const mo = () => { thoi(); d = D[+s.value]; $('.tr', e).innerHTML = d.l.map((l, i) => `<p data-i="${i}"><b>${tenNoi(l.s)}</b> ${esc(l.t)}</p>`).join(''); const o = $('[data-ga]', e); o.innerHTML = ''; o.append(ghiAm(`${ma}-${s.value}`)); put('cfg', ma, { i: s.value }); };
  s.value = get('cfg', ma)?.i || String(Math.max(0, D.reduce((m, x, i) => x.l.length > D[m].l.length && x.l.length < 12 ? i : m, 0))); mo(); s.onchange = mo; g.onclick = () => a.paused && !cho ? phat(d.b, d.e) : thoi(); $('.tr', e).onclick = ev => { const p = ev.target.closest('[data-i]'); if (p) { const i = +p.dataset.i; phat(d.l[i].b, d.l[i + 1]?.b ?? d.e); } }; return e;
}
/* Phần viết: ô viết tự lưu, đếm từ, bài mẫu mở sau khi viết, danh sách tự soát */
function oViet(p, xong) {
  const ghi = /^b124-/.test(p.id), NM = ghi ? 'Xem cách ghi mẫu' : 'Xem bài mẫu'; /* buổi đề chính thức: ô này để ghi điểm bằng tiếng Việt */
  const D = () => get('draft', p.id) || {}, s = h(`<section class="doc">${p.img ? `<div class="hinh"><img src="hinh/${p.img}" alt="Hình của đề"></div>` : ''}<textarea class="v ngan" lang="${ghi ? 'vi' : 'en'}" spellcheck="false" aria-label="${ghi ? 'Ghi chép' : 'Bài viết'} của bạn" placeholder="Viết ở đây, web tự lưu">${esc(D().w || '')}</textarea><div class="hang"><span data-d></span><button data-n>${NM}</button>${ghi ? '' : '<button data-c>Chép để nhờ Claude chấm</button>'}</div><div data-o></div></section>`), ta = $('textarea', s); let t;
  const dt = () => { const n = demTu(ta.value); $('[data-d]', s).textContent = `${n} từ${n < p.it ? `, cần ít nhất ${p.it}` : ''}`; }, luu = () => { clearTimeout(t); if (moiGo(ta)) { put('draft', p.id, { ...D(), w: ta.value }); daGhi(ta); } };
  const mo = () => { const o = $('[data-o]', s); o.innerHTML = `<h3>${ghi ? 'Cách ghi mẫu' : 'Bài mẫu để so'}</h3><div class="maub">${p.mau}</div>${p.soat ? `<h3>Tự soát</h3><ul class="soat">${p.soat.map((x, i) => `<li><label><input type="checkbox" data-i="${i}"${D().s?.[i] ? ' checked' : ''}><span>${x}</span></label></li>`).join('')}</ul>` : ''}`; o.onchange = e => put('draft', p.id, { ...D(), s: { ...D().s, [e.target.dataset.i]: e.target.checked ? 1 : 0 } }); };
  dt(); ta.oninput = () => { dt(); clearTimeout(t); t = setTimeout(luu, 500); }; khiLuu(luu); if (D().nop) mo();
  $('[data-n]', s).onclick = e => { luu(); if (demTu(ta.value) < Math.max(1, p.it / 2) && !e.target.dataset.c) { e.target.dataset.c = 1; e.target.textContent = ghi ? 'Còn ngắn. Bấm lần nữa để xem mẫu' : 'Bài còn ngắn. Bấm lần nữa để xem bài mẫu'; return; } put('draft', p.id, { ...D(), nop: 1 }); mo(); if (!xongP(p)) xongBai(p.id, true); xong(); };
  if (!ghi) $('[data-c]', s).onclick = () => chep(`Chấm giúp mình bài viết tiếng Anh này: chỉ ra lỗi ngữ pháp, từ vựng, rồi viết lại các câu yếu.\n\nĐỀ: ${p.t}\n${h(`<div>${p.h}</div>`).textContent.trim()}\n\nBÀI (${demTu(ta.value)} từ):\n${ta.value}`); return s;
}
/* Danh sách phần: gập lại một dòng, mở ra thấy tên và tiến độ từng phần */
const ttPhan = p => { const n = (p.g || []).reduce((s, g) => s + g.q.length, 0), sc = get('score', p.id), a = Object.values(get('ans', p.id)?.a || {}).filter(Boolean).length; return xongP(p) ? n && sc?.n ? `đúng ${sc.ok}/${sc.n}${canOn(p.id) && !BU.get(p.id.split('-')[0])?.kt ? ', cần ôn' : ''}` : 'đã xong' : a ? `đang dở ${a}/${n}` : p.k === 'viet' ? get('draft', p.id)?.w ? 'đang viết' : 'bài viết' : p.k === 'noi' ? 'nói và ghi âm' : p.k === 'doc' ? 'đọc và ghi âm' : `${n} câu`; };
const thanhPhan = (b, p) => `<nav class="phan" aria-label="Các phần của bài"><details><summary><b>Phần ${b.p.indexOf(p) + 1}/${b.p.length}</b><span class="vach" aria-hidden="true">${b.p.map(x => `<i class="${xongP(x) ? (canOn(x.id) ? 'cg' : 'xg') : ''}${x === p ? ' on' : ''}"></i>`).join('')}</span><span class="mo">Xem các phần</span></summary><ol>${b.p.map((x, i) => `<li><a href="#${x.id}" class="${x === p ? 'on' : ''}"${x === p ? ' aria-current="step"' : ''}><b class="${xongP(x) && !canOn(x.id) ? 'xg' : ''}">${xongP(x) && !canOn(x.id) ? '✓' : i + 1}</b><span>${x.t}</span><small>${ttPhan(x)}</small></a></li>`).join('')}</ol></details></nav>`;
function veBT(b, p) {
  if (!p) p = phanTiep(b); if (!tuXa && get('cfg', 'bt-' + b.id)?.p !== p.id) put('cfg', 'bt-' + b.id, { p: p.id });
  const i = b.p.indexOf(p), B = BU.get(b.bu), l = b.them ? btBuoi(b.bu) : btCan(B), sau = b.p[i + 1]; main.classList.add('m-' + (p.pas ? 'rd' : p.scr || (p.k === 'doc' && b.p.some(x => x.scr?.au)) ? 'ls' : 'nt'));
  main.innerHTML = `<p>${lienBu(B)}</p><h1>${b.t}</h1>${b.p.length > 1 ? thanhPhan(b, p) : ''}${i === 0 && b.h ? `<article class="doc">${b.h}</article>` : ''}<article class="doc"><h2>${p.t}</h2>${p.h}</article><div id="kt"></div>`;
  const k = $('#kt'), chan = h('<div class="hang chan"></div>'); let au;
  /* Sang đâu: phần sau, hết phần thì phần còn bỏ sót, rồi bài khác chưa xong, rồi về buổi */
  const toi = () => { const sot = !sau && b.p.find(x => x !== p && !xongP(x)), bs = !sau && !sot && (l.slice(l.indexOf(b) + 1).find(x => demBT(x) < x.p.length) || l.find(x => x !== b && demBT(x) < x.p.length)); const truoc = bs && l.indexOf(bs) < l.indexOf(b), pt = bs && phanTiep(bs); return sau ? [sau.id, `Phần sau: ${sau.t}`, sau.t] : sot ? [sot.id, `Phần chưa làm: ${sot.t}`, sot.t] : bs ? [pt.id, truoc ? `Còn thiếu: ${bs.t}, ${pt.t}` : `Bài sau: ${bs.t}`, bs.t] : [b.bu, B.kt ? 'Xem kết quả' : `Về buổi ${B.so}`, B.kt ? 'kết quả' : `buổi ${B.so}`]; };
  const nutToi = c => { const [a, t] = toi(); return `<a class="nut${c ? ' c' : ''}" href="#${a}">${t}</a>`; };
  const veC = () => { const x = xongP(p); chan.innerHTML = !p.k ? nutToi(x && (B.kt || !canOn(p.id))) : x ? `${nutToi(1)}<button data-x>✓ Đã xong · bỏ đánh dấu</button>` : `<button data-x class="c">Xong phần này</button><a class="nut" href="#${toi()[0]}">Để sau, sang ${toi()[2]}</a>`; const n = $('[data-x]', chan); if (n) n.onclick = () => { xongBai(p.id, !get('done', p.id)); veC(); tick(); if (!x) location.hash = toi()[0]; }; };
  const tick = () => { $('.phan')?.replaceWith(h(thanhPhan(b, p))); if (B.kt) ghiKT(B); const d = b.p.every(xongP); if (d !== !!get('done', b.id)) { xongBai(b.id, d); if (d) { bao(`Xong cả bài ${b.t}`); soatBuoi(B); } } veNav(); };
  if (p.scr?.au) {
    au = mayNghe(p.id, p.scr); k.append(au); const ds = doanNghe(p.scr).filter(d => d.n), laSo = ds.every(d => /^\d+$/.test(d.n));
    if (ds.length > 1) { const c = h(`<div class="tabs doan" aria-label="Nghe từng đoạn"><span class="mo">Nghe từng ${laSo ? 'số' : 'đoạn'}</span>${ds.map(d => `<button data-b="${d.b}">${d.n}</button>`).join('')}</div>`); c.onclick = e => { const x = e.target.closest('[data-b]'); if (x) au.toi(+x.dataset.b); }; k.append(c); }
  }
  if (p.k === 'doc' && b.p.some(x => x.scr?.au)) k.append(nhaiTheo(b, b.p.filter((x, n) => x.scr?.au && b.p.findIndex(y => y.scr?.au === x.scr.au) === n)));
  if (p.gio) { const g = h(`<div class="thanh"><span class="gio">${p.gio}:00</span><button>Bấm giờ</button></div>`); $('button', g).onclick = e => { e.target.hidden = true; dongHo($('.gio', g), p.gio * 60, () => bao('Hết giờ. Bạn vẫn làm tiếp được.')); }; k.append(g); }
  if (p.k === 'noi') k.append(h('<h3>Ghi âm câu trả lời</h3>'), ghiAm(p.id), h('<h3>Ghi ý trước khi nói</h3>'));
  if (p.k === 'viet' || p.k === 'noi') {
    /* đề IELTS A đến E: viết và nói xong thì tự chấm band để trang đề cộng ra band tổng */
    const loai = p.id.match(/^b(?:93|96|99|102|105)-(?:(w[12])-p1|noi-p2)$/), cham = () => { if (loai && get('draft', p.id)?.nop && !$('.tc', k)) k.append(tuCham(p.id, loai[1] || 's')); };
    k.append(oViet(p, () => { veC(); tick(); cham(); })); cham();
  }
  if (p.g) {
    const bo = boCau(p, { ngay: !!p.ngay, chia: true, tiep: nutToi, laiSai: !B.kt }); lamTiep(bo, $$('.doc > h2', main).find(x => x.textContent === h(`<p>${p.t}</p>`).textContent)); bo.classList.add('doc'); let hop = k;
    if (p.pas) { main.classList.add('main-rong'); hop = h('<div class="hai"></div>'); const pp = h('<div></div>'); pp.append(bo); hop.append(baiDoc({ pas: p.pas, g: p.g }, bo.daNop()), pp); k.append(hop); doiDoc(); } else k.append(bo);
    const o = h('<div></div>'); k.append(o);
    const them = () => { if (p.pas) { $('.bd', k).replaceWith(baiDoc({ pas: p.pas, g: p.g }, true)); return; } if (!p.scr?.au || o.firstChild) return; const gap = (t, ...x) => { const e = h(`<details class="doc"><summary>${t}</summary><div></div></details>`); $('div', e).append(...x); return e; }; o.append(h('<h2 class="lt2">Nghe lại sau khi chấm</h2>'), gap('Lời thoại, có tô chỗ chứa đáp án', h('<p class="mo">Bấm vào một câu để nghe lại đúng câu đó.</p>'), banNghe(p, au)), gap('Chép chính tả từng câu', chepTa(p))); };
    if (bo.daNop()) them(); bo.addEventListener('nop', () => { them(); tick(); veC(); bo.scrollIntoView(); }); bo.addEventListener('du', () => { veC(); tick(); }); bo.addEventListener('xem', e => { them(); nhay(k, e.detail); }); bo.addEventListener('lamlai', () => { o.innerHTML = ''; if (p.pas) $('.bd', k).replaceWith(baiDoc({ pas: p.pas, g: p.g }, false)); tick(); veC(); });
  }
  veC(); main.append(chan, h(`<p class="mo nho">Nguồn: ${b.ng}</p>`));
}

/* ---------- Ngữ pháp: gom theo chủ đề, nội dung lấy từ bài giảng và bài tập đã có (bản đồ ở noi-dung/ngu-phap.js) ----------
   Tiến độ ở cfg[np-…]: d = phần đã đọc, max = điểm luyện cao nhất, lan = số lượt, q = câu của lượt này, da = câu đã gặp */
const NPC = ND.np?.c || [], NP = new Map(NPC.flatMap((c, i) => c.b.map(t => [t.id, { ...t, c, i }]))), NPN = 10, NPD = 8;
const npCfg = t => get('cfg', t.id) || {}, npGhi = (t, o) => put('cfg', t.id, { ...get('cfg', t.id), ...o });
const npDoc = (t, x) => !!npCfg(t).d?.[x] || !!get('done', x.split('#')[0]), npDaDoc = t => t.h.filter(x => npDoc(t, x)).length, npDat = t => (npCfg(t).max || 0) >= NPD, npXong = t => npDat(t) && npDaDoc(t) === t.h.length;
/* '01-03,07' thành ['01', '02', '03', '07'] */
const npSo = r => r.split(',').flatMap(x => { const [a, b = a] = x.split('-'); return Array.from({ length: b - a + 1 }, (_, i) => String(+a + i).padStart(2, '0')); });
/* Câu sai thuộc chủ đề nào: tìm theo câu, rồi theo phần, rồi theo cả bài tập */
const npQ = new Map(), npP = new Map(); for (const t of NP.values()) { for (const x of t.l) { const [i, r] = x.split(':'); r ? npSo(r).forEach(n => npQ.set(`${i}-${n}`, t)) : npP.set(i, t); } } for (const t of NP.values()) for (const x of t.b) if (!npP.has(x)) npP.set(x, t);
const npCua = k => { const p = k.replace(/-\d+$/, ''); return npQ.get(k) || npP.get(p) || npP.get(BTP.get(p)?.b.id); };
const npYeu = () => { const m = new Map(); for (const k of Object.keys(S.loi)) { const v = get('loi', k); if (!v || v.ok) continue; const t = npCua(k); if (t) m.set(t, (m.get(t) || 0) + 1); } return m; };
const npBT = x => { if (BT.has(x)) { const b = BT.get(x), n = demBT(b); return { x: n === b.p.length, l: x, t: b.t, s: `${n}/${b.p.length} phần` }; } const { p, b } = BTP.get(x); return { x: xongP(p), l: x, t: `${b.t}: ${p.t}`, s: xongP(p) ? 'đã xong' : p.n ? p.n + ' câu' : 'bài viết' }; };
const npViec = t => { const i = t.h.findIndex(x => !npDoc(t, x)); if (i >= 0) return { l: t.id + '-hoc', t: `${i ? 'Học tiếp' : 'Bắt đầu'}: ${t.h[i].split('#')[1]}` }; if (!npDat(t)) return { l: t.id + '-luyen', t: `Luyện nhanh ${NPN} câu` }; const b = t.b.map(npBT).find(x => !x.x); return b && { l: b.l, t: `Làm bài tập: ${b.t}` }; };
const npDong = t => { const d = npDaDoc(t), m = npCfg(t).max; return npXong(t) ? `nắm được · ${m}/${NPN}` : m != null ? `đã học ${d}/${t.h.length} · luyện ${m}/${NPN}` : d ? `đã học ${d}/${t.h.length}` : `${t.h.length} phần`; };
let npTu = null; /* chủ đề vừa mở, để bài giảng và bài tập có đường quay lại */
V['ngu-phap'] = () => {
  main.classList.add('m-np'); const l = [...NP.values()], y = [...npYeu()].sort((a, b) => b[1] - a[1]).slice(0, 3), gan = NP.get(get('cfg', 'np')?.v), nay = gan && !npXong(gan) ? gan : l.find(t => !npXong(t)), v = nay && npViec(nay), moi = !l.some(t => npDaDoc(t) || npCfg(t).max != null), kt = (ND.np?.kt || []).map(([i, p]) => { const b = BT.get(i), x = b ? demBT(b) === b.p.length : !!get('score', i)?.n; return { i, p: b && demBT(b) ? `${demBT(b)}/${b.p.length} phần` : !b && x ? `${get('score', i).ok}/${get('score', i).n}` : p, x, t: (b || BAI.get(i)).t }; });
  main.innerHTML = tieude('Ngữ pháp', `${l.length} chủ đề, đi từ câu đơn tới câu phức. Mỗi chủ đề có khuôn câu, bài giảng chia nhỏ, câu luyện và bài tập.`) +
    (nay ? `<section class="o npn"><h2>${moi ? 'Bắt đầu từ' : 'Học tiếp'}: ${nay.t}</h2><p class="mo">${nay.d}</p><div class="hang"><a class="nut c" href="#${v.l}">${v.t}</a><a class="nut" href="#${nay.id}">Xem chủ đề</a></div></section>` : `<section class="o npn"><h2>Bạn đã nắm được cả ${l.length} chủ đề</h2><p class="mo">Luyện lại chủ đề nào cũng có câu khác.</p></section>`) +
    (y.length ? `<div class="hang npy"><b>Còn hay sai</b>${y.map(([t, n]) => `<a class="nut" href="#${t.id}">${t.t} <small>${n} câu</small></a>`).join('')}</div>` : !get('score', 'lt-ngu-phap')?.n ? '<p class="doc">Chưa rõ mình yếu chỗ nào? <a href="#lt-ngu-phap">Làm thử 20 câu</a>, web sẽ chỉ ra chủ đề cần học trước.</p>' : '') +
    `<div class="ltbd npc">${NPC.map((c, i) => { const b = l.filter(t => t.i === i), n = b.filter(npXong).length; return `<details${nay?.i === i ? ' open' : ''}><summary><b class="so">${n}/${b.length}</b><span><b>${c.t}</b><small>${c.m}</small><i class="vach"><u style="width:${n / b.length * 100}%"></u></i></span></summary><ul class="ga">${b.map(t => `<li class="${npXong(t) ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${t.id}"><b>${t.t}</b><span>${npDong(t)}</span></a></li>`).join('')}</ul></details>`; }).join('')}<details><summary><b class="so">${kt.filter(x => x.x).length}/${kt.length}</b><span><b>Kiểm tra tổng hợp</b><small>Trộn nhiều chủ đề, để xem còn hổng chỗ nào</small></span></summary><ul class="ga">${kt.map(x => `<li class="${x.x ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${x.i}"><b>${x.t}</b><span>${x.p}</span></a></li>`).join('')}</ul></details></div>
    <p class="mo nho doc">Nắm được một chủ đề khi đã học hết bài giảng và đúng từ ${NPD}/${NPN} câu trong một lượt luyện nhanh.</p>`;
};
function veNP(t, k) { main.classList.add('m-np'); if (!tuXa && get('cfg', 'np')?.v !== t.id) put('cfg', 'np', { v: t.id }); k === 'hoc' ? npHoc(t) : k === 'luyen' ? npLuyen(t) : npChuDe(t); }
function npChuDe(t) {
  const l = [...NP.values()], sau = l[l.indexOf(t) + 1], v = npViec(t), d = npDaDoc(t), c = npCfg(t), y = npYeu().get(t), bt = t.b.map(npBT), nay = d < t.h.length ? 0 : npDat(t) ? 2 : 1;
  const buoc = (i, xong, a, b, s, p) => `<li class="m-np${xong ? ' xong' : i === nay ? ' nay' : ''}"><a href="#${a}"><i>${ic(i ? 'bt' : 'rd')}</i><b>${b}</b><span>${s}</span><small>${p}</small></a></li>`;
  main.innerHTML = `<p><a href="#ngu-phap">‹ Ngữ pháp</a></p><h1>${t.t}</h1><p class="mo doc">${t.d}</p>
    <h2>Khuôn câu cần nhớ</h2><dl class="khuon">${t.k.map(([a, b, n]) => `<div><dt>${esc(a)}</dt><dd><q lang="en">${esc(b)}</q><small>${esc(n)}</small></dd></div>`).join('')}</dl>
    ${v ? `<p class="hang"><a class="nut c" href="#${v.l}">${v.t}</a></p>` : ''}
    <h2>Học và luyện</h2><ol class="buoc np">${buoc(0, d === t.h.length, t.id + '-hoc', 'Bài giảng', `${t.h.length} phần ngắn, mỗi lần một phần`, `${d}/${t.h.length} phần`)}${buoc(1, npDat(t), t.id + '-luyen', 'Luyện nhanh', `${NPN} câu trộn, chấm ngay từng câu${y ? `, có câu bạn từng sai` : ''}`, c.max != null ? `cao nhất ${c.max}/${NPN}` : 'chưa làm')}</ol>
    ${bt.length ? `<h2>Bài tập</h2><ul class="ga">${bt.map(x => `<li class="${x.x ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${x.l}"><b>${x.t}</b><span>${x.s}</span></a></li>`).join('')}</ul>` : ''}
    ${sau ? `<div class="hang chan"><a class="nut" href="#${sau.id}">Chủ đề sau: ${sau.t}</a></div>` : ''}`;
}
/* Bài giảng: cắt đúng phần cần từ bài gốc theo tiêu đề, mỗi lần một phần */
const npCat = x => { const [i, ten] = x.split('#'), o = h(`<div>${BAI.get(i).h}</div>`), r = h('<div></div>'); let e = $$('h2', o).find(y => y.textContent.trim() === ten)?.nextSibling; while (e && e.nodeName !== 'H2') { const n = e.nextSibling; r.append(e); e = n; } return r; };
function npHoc(t) {
  let i = Math.max(0, t.h.findIndex(x => !npDoc(t, x))); const n = t.h.length;
  const veP = go => {
    const x = t.h[i], [g, ten] = x.split('#'), b = BAI.get(g), cuoi = i === n - 1;
    main.innerHTML = `<p><a href="#${t.id}">‹ ${t.t}</a></p><div class="npt"><b>Phần ${i + 1}/${n}</b><span class="vach" aria-hidden="true">${t.h.map((y, j) => `<i class="${npDoc(t, y) ? 'xg' : ''}${j === i ? ' on' : ''}"></i>`).join('')}</span></div><article class="doc"><h1 tabindex="-1">${ten}</h1></article>
      <div class="hang chan">${i ? '<button data-lui>Phần trước</button>' : ''}<button class="c" data-toi>${cuoi ? `Luyện nhanh ${NPN} câu` : `Phần sau: ${t.h[i + 1].split('#')[1]}`}</button></div><p class="mo nho">Trích từ bài <a href="#${g}">${b.t}</a></p>`;
    $('article', main).append(...npCat(x).childNodes); $$('td', main).forEach(y => y.textContent.length > 45 && y.classList.add('nhieu'));
    const lui = $('[data-lui]', main); if (lui) lui.onclick = () => { i--; veP(1); };
    $('[data-toi]', main).onclick = () => { if (!npCfg(t).d?.[x]) npGhi(t, { d: { ...npCfg(t).d, [x]: 1 } }); if (cuoi) location.hash = t.id + '-luyen'; else { i++; veP(1); veNav(); } };
    if (go) { scrollTo({ top: 0, behavior: 'instant' }); $('h1', main).focus({ preventScroll: true }); }
  }; veP();
}
/* Kho câu của chủ đề; bỏ bảng điền và câu chọn hai đáp án vì không tách lẻ được */
const npKho = t => t.l.flatMap(x => { const [i, r] = x.split(':'), s = BAI.get(i) || BTP.get(i)?.p, so = r && new Set(npSo(r).map(n => `${i}-${n}`)); return (s?.g || []).flatMap(g => g.f || g.k === 'mc2' || g.k === 'match' ? [] : g.q.filter(q => !so || so.has(q.id)).map(q => ({ q, g }))); });
const npXao = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[l[i], l[j]] = [l[j], l[i]]; } return l; };
/* Một lượt: tối đa bốn câu từng sai, rồi câu chưa gặp, thiếu thì lấy câu đã gặp */
function npRut(t, kho) {
  const c = npCfg(t), da = new Set(c.da || []), sai = npXao(kho.filter(x => { const v = get('loi', x.q.id); return v && !v.ok; })).slice(0, 4), con = kho.filter(x => !sai.includes(x)), moi = npXao(con.filter(x => !da.has(x.q.id))), cu = npXao(con.filter(x => da.has(x.q.id)));
  const q = npXao([...sai, ...moi, ...cu].slice(0, NPN)).map(x => x.q.id), het = moi.length <= NPN - sai.length; del('ans', t.id + '-luyen'); npGhi(t, { q, da: het ? q : [...new Set([...da, ...q])] });
}
function npLuyen(t) {
  main.innerHTML = `<p><a href="#${t.id}">‹ ${t.t}</a></p><h1>Luyện nhanh: ${t.t}</h1><div id="kt" class="npl"></div>`; const o = $('#kt'), id = t.id + '-luyen';
  const lam = lai => {
    const kho = npKho(t), M = new Map(kho.map(x => [x.q.id, x])), a = get('ans', id)?.a || {}, c = npCfg(t).q; if (lai || !c?.length || c.some(x => !M.has(x)) || c.every((_, i) => a[i + 1])) npRut(t, kho);
    const s = { id, t: t.t, g: npCfg(t).q.map((k, i) => { const { q, g } = M.get(k); return { ...g, h: (g.h || '').replace(/(Lesson [\d.]+, |Mind Map, )?(Exercise|Bài|Part) [\dA-Z]+[.:] ?/, '').replace(/^((?:<[^>]+>)*)(\p{Ll})/u, (_, x, y) => x + y.toUpperCase()), q: [{ ...q, n: i + 1, q: (q.q || '').replace(/^((?:<[^>]+>)*)\(\d+\)\s*/, '$1') }] }; }) };
    const bo = boCau(s, { ngay: true, chia: true, tiep: () => `<button class="c" data-moi>Lượt mới, ${NPN} câu khác</button><a class="nut" href="#${t.id}">Về chủ đề</a>` }); bo.classList.add('doc'); o.innerHTML = ''; o.append(bo);
    bo.addEventListener('du', () => { const { ok, n } = bo.tong(), cu = npCfg(t), xt = npXong(t); npGhi(t, { max: Math.max(ok, cu.max || 0), lan: (cu.lan || 0) + 1 }); bao(!xt && npXong(t) ? `Nắm được chủ đề ${t.t}` : ok >= NPD ? `Đúng ${ok}/${n}, tốt lắm` : `Đúng ${ok}/${n}. Cần từ ${NPD} câu, thử lượt nữa nhé`); veNav(); });
  };
  o.addEventListener('click', e => { if (e.target.closest('[data-moi]')) { lam(true); $('h1', main).scrollIntoView(); $('.nhom:not([hidden]) input', o)?.focus({ preventScroll: true }); } });
  const can = [...new Set(t.l.map(x => x.split(':')[0]).filter(x => !BAI.has(x)).map(x => x.split('-')[0]))]; choNap(can, o, () => lam());
}
/* Mở bài giảng, bài tập từ mục Ngữ pháp thì thêm đường quay lại và giữ mục lục ở Ngữ pháp */
function veTuNP(id) {
  if (view === 'ngu-phap') { npTu = NP.get(id.replace(/-(hoc|luyen)$/, '')) || { id: 'ngu-phap', t: '', b: (ND.np?.kt || []).map(x => x[0]), h: [] }; return; }
  const x = BT.has(id) ? id : BTP.get(id)?.b.id, co = npTu && (npTu.b.some(y => y === id || y === x || BTP.get(y)?.b.id === x && x) || npTu.h.some(y => y.split('#')[0] === id)); if (!co) { npTu = null; return; }
  view = 'ngu-phap'; const p = $('p', main), a = h(`<a href="#${npTu.id}">‹ Ngữ pháp${npTu.t ? ': ' + npTu.t : ''}</a>`); if (p) p.prepend(a, ' · ');
}

/* ---------- Học theo band: năm band ở cột trái, mỗi band đủ tám mục. Bài nào ở band nào ghi ở noi-dung/theo-band.txt (K.tb).
   Trang này chỉ gom và dẫn tới bài đã có, nên tiến độ dùng chung với Lộ trình ---------- */
const KNB = { l: 'listening', r: 'reading', w: 'writing', s: 'speaking' }, thuTuB = x => { const b = BU.get(x.split('-')[0]); return b && BUOI.includes(b) ? b.so * 10 + 'klrws'.indexOf(x.at(-1)) : 0; };
/* Các nhóm của một mục: nhóm Bài học gồm bài Kiến thức và bước Nghe, Đọc, Viết, Nói của từng buổi */
const TB = K.lt.map((c, i) => Object.fromEntries(MUCB.map(([m]) => {
  const g = (K.tb?.[i]?.[m] || []).map(([t, l]) => [t, [...l]]), buoc = c.b.flatMap(b => b.v.filter(v => KNB[v.k] === m).map(v => v.l));
  if (buoc.length) { let h = g.find(x => x[0] === 'Bài học'); if (!h) g.unshift(h = ['Bài học', []]); h[1] = [...h[1], ...buoc].sort((a, b) => thuTuB(a) - thuTuB(b)); }
  if (m === 'tu-vung') { const v = c.b.flatMap(b => b.v.filter(v => v.k === 'v').map(v => v.l)); if (v.length) g.unshift(['Từ của từng buổi', v]); } return [m, g];
})));
const BUOC = new Map(K.lt.flatMap(c => c.b.flatMap(b => b.v.map(v => [v.l, { v, b }])))), BMI = new Map(TB.flatMap((t, i) => MUCB.flatMap(([m]) => t[m].flatMap(([, l]) => l.map(x => [x, [i, m]])))));
const cauB = x => { const [k, m] = x.split('-'); return ND.lv[k === 'cau' ? 'cau' : 'vl'].filter(c => c.m === +m); };
function mucB(x) {
  if (/^(cau|lai)-\d$/.test(x)) { const l = cauB(x), n = demLV(l), k = x.slice(0, 3); return { x: n === l.length, t: `${k === 'cau' ? 'Câu tiếng Việt, viết sang tiếng Anh' : 'Viết lại câu cho giữ nguyên nghĩa'}, mức ${MUCDO[x.at(-1)].toLowerCase()}`, l: 'viet-' + k, s: `${n}/${l.length} câu` }; }
  if (BT.has(x)) { const b = BT.get(x), n = demBT(b); return { x: n === b.p.length, t: b.t, s: n ? `${n}/${b.p.length} phần` : b.ph + ' phút' }; }
  if (BUOC.has(x)) { const { v, b } = BUOC.get(x), w = v.k === 'v' ? ND.tv.tu.filter(w => w.cd === x) : 0; return { x: xongBuoc(v), t: v.t, s: `Buổi ${b.so} · ${w ? `${daThuoc(w.map(y => y.id))}/${w.length} từ` : v.p + ' phút'}` }; }
  if (NP.has(x)) { const t = NP.get(x); return { x: npXong(t), t: t.t, s: npDong(t) }; }
  if (LTK.has(x)) { const t = LTK.get(x), n = demLV(t.cau); return { x: n === t.cau.length, t: `Task ${t.task}, ${t.dang}: ${t.t}`, s: `${n}/${t.cau.length} câu` }; }
  if (DE.has(x)) { const s = DE.get(x), d = get('score', x); return { x: !!d?.nop, t: s.t, s: d?.nop ? `${d.ok}/${s.n}` : s.n + ' câu' }; }
  if (VIET.has(x) || NOI.has(x)) { const v = VIET.get(x) || NOI.get(x), t = get('tu', x)?.l?.at(-1); return { x: !!t, t: v.t, s: (v.dang || v.q.length + ' câu') + (t ? ` · tự chấm ${so(t.band)}` : '') }; }
  const b = BAI.get(x), d = get('score', x); return { x: !!get('done', x), t: b.t, s: `${d?.n ? `${d.ok}/${d.n} · ` : ''}${b.ph} phút` };
}
const demNhom = l => [l.filter(x => mucB(x).x).length, l.length], oxB = i => OX.b[i][0];
const demMuc = (i, m) => { if (m === 'tu-vung') { const l = idsOX(oxB(i)); return [daThuoc(l), l.length]; } return demNhom(TB[i][m].flatMap(g => g[1])); };
/* Phần trăm của band: trung bình các mục có bài, để vài nghìn từ vựng không lấn hết các mục khác */
const phanTram = i => { const l = MUCB.map(m => demMuc(i, m[0])).filter(x => x[1]), p = l.reduce((a, [x, n]) => a + x / n, 0) / l.length * 100; return (p > 0 && p < 1 ? 1 : Math.floor(p)) + '%'; };
const icBand = i => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => `<rect x="${1.5 + k * 4.4}" y="${17 - k * 3.6}" width="3" height="${4.5 + k * 3.6}" rx="1"${k > i ? ' opacity=".25"' : ''}/>`).join('')}</svg>`;
/* Band đang mở ở cột: band của trang đang xem, không thì band mở gần nhất, không thì band của buổi tiếp theo */
let bandTu = null, bandGan = null, bandNay = null, cotMo = null; /* cotMo: band đang mở ở cột trái, -1 là gập hết */
/* Sang band khác thì band đó tự mở; còn ở trong một band thì giữ đúng ý người học, kể cả sau khi tải lại trang */
const bandCot = () => {
  if (cotMo === null) { const l = get('cfg', 'bn'); [cotMo, bandNay] = l ? [l.m, l.b] : [bandMo(), null]; }
  const n = view.match(/^band-(\d)/)?.[1] - 1; if (n >= 0 && n !== bandNay) cotMo = bandNay = n; return cotMo;
};
/* Luyện thêm kỹ năng: gập sẵn; vào một mục kỹ năng thì tự mở, ra khỏi mục thì về như người học đã để */
const LAMUC = /^band-\d-(?!buoi$)/; let luyenMo = null, luyenTruoc = false;
const luyenCot = () => { const t = LAMUC.test(view); if (t !== luyenTruoc || luyenMo === null) luyenMo = t || !!get('cfg', 'bn')?.k; luyenTruoc = t; return luyenMo; };
const nhoCot = () => put('cfg', 'bn', { m: cotMo, b: bandNay, k: get('cfg', 'bn')?.k ? 1 : 0 });
const gapBand = (i, mo, nut) => {
  cotMo = mo ? i : -1; nhoCot(); veNav();
  const n = $('#nav'), d = $$('.bnd', n)[i]; $(nut ? '.bng' : '.bn', d).focus({ preventScroll: true }); if (!mo) return;
  const x = d.nextElementSibling, K1 = n.getBoundingClientRect(), D1 = d.getBoundingClientRect(), thua = D1.bottom + $('div', x).scrollHeight + 12 - K1.bottom;
  if (thua > 0) n.scrollTop += Math.min(thua, D1.top - K1.top); x.classList.add('moi');
};
$('#nav').addEventListener('click', e => {
  const g = e.target.closest('.bng'), a = e.target.closest('.bn');
  if (e.target.closest('.luyen')) { luyenMo = !luyenMo; put('cfg', 'bn', { m: cotMo, b: bandNay, k: luyenMo ? 1 : 0 }); veNav(); const n = $('#nav'), l = $('.luyen', n); l.focus({ preventScroll: true }); if (luyenMo) { const x = l.closest('.bnm').getBoundingClientRect().bottom + 12 - n.getBoundingClientRect().bottom; if (x > 0) n.scrollTop += Math.min(x, l.getBoundingClientRect().top - n.getBoundingClientRect().top); } return; }
  if (g) return gapBand(+g.dataset.gap, g.getAttribute('aria-expanded') === 'false', true);
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const i = $$('.bn', $('#nav')).indexOf(a);
  if (!view.startsWith(`band-${i + 1}`)) { cotMo = i; return; } /* từ trang khác: mở trang của band */
  e.preventDefault(); gapBand(i, cotMo !== i);
});
const bandMo = () => { const m = view.match(/^band-(\d)/); if (m) return bandGan = m[1] - 1; return bandGan ?? Math.max(0, K.lt.indexOf(buoiTiep()?.c)); };
const hangB = x => { const o = mucB(x), lv = /^(cau|lai)-\d$/.test(x); const c = !o.x ? 0 : BT.has(x) ? onBT(BT.get(x)) : BUOC.has(x) || BAI.has(x) ? canOn(x) : 0; return `<li class="${c ? 'can' : o.x ? 'xong' : ''}"><span class="tick">${ic('xong')}</span><a href="#${o.l || x}"${lv ? ` data-lv="${x}"` : ''}><b>${o.t}</b><span>${c ? `<em>${typeof c === 'string' ? c : 'cần ôn'}</em> · ` : ''}${o.s}</span></a></li>`; };
const ganLV = () => $$('[data-lv]', main).forEach(a => a.addEventListener('click', () => { const [k, m] = a.dataset.lv.split('-'); put('cfg', k === 'cau' ? 'lv' : 'vl', { n: '', m }); }));
const gapB = (t, l, mo) => { const [n, k] = demNhom(l); return `<details${mo ? ' open' : ''}><summary><b class="so">${n}/${k}</b><span><b>${t}</b><i class="vach"><u style="width:${n / k * 100}%"></u></i></span></summary><ul class="ga">${l.map(hangB).join('')}</ul></details>`; };
const MOTAB = { 'nen-tang': 'Phát âm và ngữ pháp cốt lõi', 'ngu-phap': 'Khuôn câu, bài giảng ngắn và bài tập', 'tu-vung': 'Thẻ từ Oxford đúng cấp của band', listening: 'Nghe từng dạng bài, có lời thoại sau khi chấm', reading: 'Đọc từng dạng câu hỏi, có giải thích từng câu', writing: 'Từ câu, đoạn tới bài viết trọn vẹn', speaking: 'Câu hỏi, bài mẫu và ghi âm', 'luyen-viet': 'Gõ từng câu, đáp án mở dần' };
function veBand(i) {
  const c = K.lt[i], b = buoiTiep(), n = c.b.filter(x => get('done', x.id)).length, day = b?.c.id === c.id && viecTiep(b);
  main.innerHTML = tieude(`Band ${c.bd}`, c.m) + (day ? `<div class="o hang day bnt"><p>Bạn đang học band này, đã xong ${n}/${c.b.length} buổi.</p><a class="nut c" href="#${day.l}">Học tiếp buổi ${b.so}: ${day.t}</a></div>` : '') +
    `<ol class="buoc bnl"><li class="m-tv"><a href="#band-${i + 1}-buoi"><i>${ic('lotrinh')}</i><b>Các buổi học</b><span>Học chính, làm lần lượt từng buổi</span><small>${n}/${c.b.length} buổi</small></a></li></ol>${dongKT(i)}<h2>Luyện thêm kỹ năng</h2><p class="mo doc">Không bắt buộc. Dùng khi muốn luyện riêng chỗ còn yếu.</p><ol class="buoc bnl">${MUCB.map(m => { const [x, k] = demMuc(i, m[0]), h = ICO[m[0].replaceAll('-', '')] ? m[0].replaceAll('-', '') : m[2]; return `<li class="m-${m[2]}${k && x === k ? ' xong' : ''}"><a href="#band-${i + 1}-${m[0]}"><i>${ic(h)}</i><b>${m[1]}</b><span>${k ? MOTAB[m[0]] : 'Band này chưa có bài riêng'}</span><small>${k ? `${so4(x)}/${so4(k)} ${m[0] === 'tu-vung' ? 'từ' : 'bài'}` : ''}</small></a></li>`; }).join('')}</ol>
    <p class="mo nho doc">Bài làm ở đây và trong các buổi học tính chung, không phải làm hai lần. Band của từng bài là ước lượng.</p>`;
}
function veBuoiBand(i) {
  const c = K.lt[i], b = buoiTiep(), n = c.b.filter(x => get('done', x.id)).length;
  main.innerHTML = `<p><a href="#band-${i + 1}">‹ Band ${c.bd}</a></p>` + tieude(`Các buổi học <span class="bnh">band ${c.bd}</span>`, `Đã xong ${n}/${c.b.length} buổi. Học lần lượt từ trên xuống.`) + `<div class="doc">${dsBuoi(c, b)}${dongKT(i)}</div>`;
}
const TRONGB = { 'nen-tang': 'Phần nền tảng nằm ở band 2.0–3.5 và 3.5–4.5. Còn vấp chỗ nào thì mở lại hai band đó.', 'ngu-phap': 'Tới band này bạn đã học hết 19 chủ đề ngữ pháp. Còn hay sai chủ đề nào thì mở lại ở band trước.', 'luyen-viet': 'Câu của mục Luyện viết bắt đầu từ band 3.5–4.5. Ở band này, bạn tập viết câu ngắn ở <a href="#band-1-writing">Writing của band 2.0–3.5</a>.' };
const CACHB = { listening: 'Cách làm từng dạng câu hỏi', reading: 'Cách làm từng dạng câu hỏi', writing: 'Cách làm từng dạng đề', speaking: 'Cách trả lời từng Part' };
const keoTab = () => { const t = $('.bns', main), a = $('.on', t); t.scrollLeft = a.offsetLeft - t.offsetLeft - (t.clientWidth - a.offsetWidth) / 2; };
function veMucBand(i, m) {
  const M = MUCB.find(x => x[0] === m), c = K.lt[i], g = TB[i][m], tv = m === 'tu-vung', moiTv = tv ? idsOX(oxB(i)).filter(x => !get('srs', x)) : [], dh = tv ? den() : [], tat = g.flatMap(x => x[1]), sau = tat.find(x => !mucB(x).x); bandTu = { i, m };
  main.classList.add('m-' + M[2]);
  const dau = `<p><a href="#band-${i + 1}">‹ Band ${c.bd}</a></p><h1>${M[1]} <span class="bnh">band ${c.bd}</span></h1><nav class="tabs bns" aria-label="Các mục của band ${c.bd}">${MUCB.map(x => `<a href="#band-${i + 1}-${x[0]}" class="${x[0] === m ? 'on' : ''}"${x[0] === m ? ' aria-current="page"' : ''}>${x[1]}</a>`).join('')}</nav>`;
  const cach = CACHB[m] ? ND.bai.filter(b => b.tab === m) : [], n = cach.filter(b => get('done', b.id)).length, o = sau && !tv && mucB(sau);
  const khung = cach.length ? `<details class="bnc"><summary><b>${CACHB[m]}</b><span class="mo">đã đọc ${n}/${cach.length} · dùng cho mọi band</span></summary>${hangBai(cach)}</details>` : '';
  const than = `<div class="ltbd">${g.map(([t, l]) => gapB(t, l, !tv && l.includes(sau))).join('')}</div>`;
  const cuoi = `<p class="mo nho"><a href="#${m}">Xem ${M[1]} của mọi band</a></p>`;
  if (tv) {
    const b = oxB(i), [x, k] = demMuc(i, m);
    main.innerHTML = dau + `<div id="on"></div><div class="tvan"><p class="doc">Đã học <b>${so4(x)}</b> trên ${so4(k)} từ cấp ${OX.b[i][2]}.</p><div class="o hang day tvh"><p>${dh.length ? `<b>${dh.length}</b> thẻ đến hạn ôn, rồi tới từ mới của band này` : moiTv.length ? 'Học từ mới của band này' : 'Bạn đã học hết từ của band này'}</p><span class="hang">${chonGM()}<button class="c" id="hoc">${x ? 'Học tiếp' : 'Bắt đầu học'}</button></span></div>
      <h2>Theo chủ đề</h2><ul class="tvc">${Object.keys(OX.m).filter(y => OXI[b][y]).map(y => { const l = OXI[b][y], n = daThuoc(l); return `<li class="${y === 'z' ? 'z' : ''}${n === l.length ? ' xong' : ''}"><a href="#tu-${b}-${y}"><b>${OX.m[y]}</b><span>${n}/${l.length}</span></a></li>`; }).join('')}</ul>${g.length ? '<h2>Từ trong các buổi học</h2>' + than : ''}${cuoi}</div>`;
    $('#gm').onchange = e => put('cfg', 'moi', { v: +e.target.value }); $('#hoc').onclick = () => moLuot(dh, moiTv); keoTab(); return;
  }
  main.innerHTML = dau + (o ? `<div class="o hang day bnt"><p>${tat.some(x => mucB(x).x) ? 'Bài kế tiếp' : 'Bắt đầu từ'}: <b>${o.t}</b></p><a class="nut c" href="#${o.l || sau}"${/^(cau|lai)-/.test(sau) ? ` data-lv="${sau}"` : ''}>Vào học</a></div>` : tat.length ? `<p class="doc">Bạn đã làm hết ${M[1]} của band ${c.bd}.</p>` : `<p class="o doc">${TRONGB[m] || 'Band này chưa có bài riêng cho mục này.'}</p>`) + khung + (tat.length ? than : '') + cuoi; ganLV(); keoTab();
}
/* Mở bài từ một band thì có đường quay lại và cột trái giữ đúng chỗ. Trang của tám mục mở từ nơi khác thì tô band của chính bài đó */
let ktTu = null; /* mở bài ôn từ trang kết quả kiểm tra band thì có đường về */
function veTuKT(id) { if (!ktTu || id === ktTu.b.id) return; if (id.split('-')[0] !== ktTu.l.split('-')[0] && id !== ktTu.l) { ktTu = null; return; } const p = $('p', main), a = h(`<a href="#${ktTu.b.id}">‹ Kết quả kiểm tra band ${ktTu.b.c.bd}</a>`), x = h('<p></p>'); x.append(a); main.prepend(x); }
function veTuBand(id) {
  if (/^band-/.test(view)) { if (/^band-\d(-buoi)?$/.test(view)) bandTu = null; return; }
  if (id === 'luyen-viet') id = 'viet-' + (get('cfg', 'lvt')?.k || 'cau'); const cha = (view === 'ngu-phap' && npTu?.t && npTu.id) || (BMI.has(id) && id) || BTP.get(id)?.b.id || (LV.get(id)?.tk?.id) || id.replace(/-(hoc|luyen|bai)$/, ''), c = LV.get(id), muc = c && !c.tk ? `${c.k}-${c.m}` : /^viet-(cau|lai)$/.test(id) ? id.slice(5) + '-' + LV.get(get('cfg', id === 'viet-cau' ? 'lvn' : 'vln')?.id)?.m : id === 'viet-task' ? get('cfg', 'ltn')?.id : cha, ox = id.match(/^tu-([abc][12])-/);
  const cho = BMI.get(muc) || (ox && [OX.b.findIndex(b => b[0] === ox[1]), 'tu-vung']), t = bandTu, trong = t && (cho ? cho[0] === t.i && cho[1] === t.m : BAI.get(id)?.tab === t.m || (view === 'ngu-phap' && t.m === 'ngu-phap' && id !== 'ngu-phap'));
  if (trong) { view = `band-${t.i + 1}-${t.m}`; const a = h(`<a href="#${view}">‹ Band ${K.lt[t.i].bd}: ${MUCB.find(x => x[0] === t.m)[1]}</a>`), p = $('p', main), d = p?.firstElementChild; if (d?.tagName === 'A' && p.firstChild === d) p.prepend(a, ' · '); else { const x = h('<p></p>'); x.append(a); main.prepend(x); } return; }
  bandTu = null; if (cho && MUCB.some(m => m[0] === view) && view !== id) view = `band-${cho[0] + 1}-${cho[1]}`;
}

/* ---------- Từ vựng ---------- */
let phien = null;
const so4 = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), daThuoc = l => l.filter(i => get('srs', i)).length, tenBand = b => OX.b.find(x => x[0] === b), idsOX = b => Object.entries(OXI[b]).flatMap(([m, l]) => m === 'z' ? [] : l);
const napOXr = new Map(), napOX = b => { if (!napOXr.has(b)) napOXr.set(b, new Promise((ok, ko) => { const s = document.createElement('script'), t = setTimeout(ko, 25e3); s.onload = () => { clearTimeout(t); s.remove(); const l = window.NDX?.[b]; if (!l) return ko(); for (const [i, w, k, ip, m, n, c, e, v, g] of l) { const id = /^tl-/.test(i) ? i : `ox${b}-${i}`; TU.set(id, { id, w, k, i: ip, n, c, e, v, g, cd: `tu-${b}-${m}` }); } delete NDX[b]; cm = null; ok(); }; s.onerror = () => { clearTimeout(t); s.remove(); ko(); }; s.src = `noi-dung/ox-${b}.js`; document.head.append(s); }).catch(() => { napOXr.delete(b); throw Error('Chưa tải được từ vựng'); })); return napOXr.get(b); };
const canOX = ids => [...new Set(ids.filter(i => !TU.has(i)).map(i => OXT.get(i)[0]))];
/* Chạy f khi đã có nội dung các từ trong ids */
function choOX(ids, o, f) {
  const c = canOX(ids); if (!c.length) return f(); let con = true; khiRoi(() => con = false);
  const thu = () => { o.innerHTML = '<p class="tai" role="status" data-nap>Đang tải từ vựng…</p>'; Promise.all(c.map(napOX)).then(() => { if (con) { o.innerHTML = ''; f(); } }, () => { if (!con) return; o.innerHTML = '<div class="o doc" role="alert"><p><b>Chưa tải được từ vựng.</b> Kiểm tra mạng rồi thử lại. Tiến độ của bạn vẫn còn nguyên.</p><button class="c" data-thu>Thử lại</button></div>'; $('[data-thu]', o).onclick = thu; }); }; thu();
}
const GM = () => +get('cfg', 'moi')?.v || 12, chonGM = () => `<label class="hang">Từ mới mỗi lượt <select id="gm">${[5, 8, 12, 20, 30].map(x => `<option${x === GM() ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
/* Bắt đầu một lượt: thẻ đến hạn trước (tối đa 40), rồi từ mới. du: các từ mới kế tiếp, bù vào khi bấm Đã biết */
function moLuot(dh, moi, hn) {
  dh = dh.sort((a, b) => get('srs', a).due - get('srs', b).due).slice(0, 40); const g = GM(), ids = [...dh, ...moi.slice(0, g)], du = moi.slice(g, g + 60);
  if (!ids.length) return bao('Hôm nay không còn thẻ nào. Mai quay lại nhé'); choOX([...ids, ...du], $('#on'), () => { phien = { q: ids.map(i => TU.get(i)), du: du.map(i => TU.get(i)), tong: ids.length, biet: 0, hn }; veThe(); if (hn) $('#on .the')?.focus({ preventScroll: true }); });
}
/* Trang chính: thanh tích lũy, một nút học, năm band gập */
function veKhoTu() {
  main.classList.add('m-tv'); const B = OX.b, dau = Math.max(0, K.lt.indexOf(buoiTiep()?.c)), con = b => idsOX(b).some(i => !get('srs', i)), ch = get('cfg', 'tvb')?.v; let nay = B.some(x => x[0] === ch) && con(ch) ? ch : [...B.slice(dau), ...B].map(x => x[0]).find(con) || 'c1';
  const D = B.map(([b, so, c]) => { const l = idsOX(b); return { b, so, c, n: l.length, x: daThuoc(l) }; }), x = D.reduce((a, d) => a + d.x, 0), dh = den(), moi = idsOX(nay).filter(i => !get('srs', i)), [nb, nso] = tenBand(nay), cdm = moi.length ? OX.m[OXT.get(moi[0])[1]] : '', cdB = ND.tv.cd.filter(c => c.bu), lh = tuHinh(ND.tv.tu); let tl = 0;
  main.innerHTML = tieude('Từ vựng') + `<div id="on"></div><div class="tvan"><section class="tvr" aria-label="Tích lũy theo Oxford 3000 và 5000"><p><b>${so4(x)}</b> trên ${so4(OX.n)} từ Oxford đã học</p>
    <div class="tvt" aria-hidden="true">${D.map(d => `<i class="${d.b === nay ? 'nay' : ''}" style="flex:${d.n}"><u style="width:${d.x / d.n * 100}%"></u></i>`).join('')}<em style="left:${OX.n3 / OX.n * 100}%"></em></div><div class="tvm" aria-hidden="true"><span style="width:${OX.n3 / OX.n * 100}%">Oxford 3000</span><span>Oxford 5000</span></div></section>
    <div class="o hang day tvh"><p>${dh.length ? `<b>${dh.length}</b> thẻ đến hạn ôn${dh.length > 40 ? ' (mỗi lượt 40 thẻ)' : ''}, rồi tới từ mới` : 'Từ mới'} của band <b>${nso}</b>${cdm ? `, chủ đề <b>${cdm}</b>` : ''}</p><span class="hang">${chonGM()}<button class="c" id="hoc">${x ? 'Học tiếp' : 'Bắt đầu học'}</button></span></div>
    <h2>Từ vựng theo band</h2><div class="ltbd">${D.map(d => { tl += d.n; const z = OXI[d.b].z || []; return `<details${d.b === nay ? ' open' : ''}><summary><b class="so">${d.so}</b><span><b>${so4(d.n)} từ cấp ${d.c}${d.b === nay ? ' · bạn đang học' : ''}</b><small>${so4(d.x)}/${so4(d.n)} từ · học hết band này là có ${so4(tl)} từ</small><i class="vach"><u style="width:${d.x / d.n * 100}%"></u></i></span></summary>${d.b === nay ? '' : `<p><button data-band="${d.b}">Học band này</button></p>`}<ul class="tvc">${Object.keys(OX.m).filter(m => OXI[d.b][m]).map(m => { const l = OXI[d.b][m], k = daThuoc(l); return `<li class="${m === 'z' ? 'z' : ''}${k === l.length ? ' xong' : ''}"><a href="#tu-${d.b}-${m}"><b>${OX.m[m]}</b><span>${k}/${l.length}</span></a></li>`; }).join('')}</ul></details>`; }).join('')}</div>
    <h2>Từ của từng buổi học</h2><p class="hang"><select id="tvb" aria-label="Chọn buổi"><option value="">Chọn buổi</option>${cdB.map(c => `<option value="${c.id}">${c.t}</option>`).join('')}</select></p>
    <h2>Từ có hình</h2><p class="hang"><button id="goh">Nhìn hình gõ từ</button><span class="mo nho">đã gõ ${lh.filter(hangH).length}/${lh.length} từ</span></p><details class="doc"><summary>Bộ từ có hình và giọng đọc thu sẵn</summary><div><ul class="tvc">${ND.tv.cd.filter(c => !c.bu).map(c => { const l = ND.tv.tu.filter(w => w.cd === c.id); return `<li><a href="#${c.id}"><b>${c.t}</b><span>${l.filter(w => get('srs', w.id)).length}/${l.length}</span></a></li>`; }).join('')}</ul></div></details>
    <p class="mo nho doc">Danh sách từ và cấp lấy từ <a href="https://www.oxfordlearnersdictionaries.com/about/wordlists/oxford3000-5000" target="_blank" rel="noopener">Oxford 3000 và Oxford 5000</a>. Nghĩa, cụm từ và câu ví dụ do Claude soạn. Cấp A1 tới C1 được xếp vào band theo mức gần nhất, chỉ là ước lượng.${NGH.length ? ' <a href="#nguon-anh">Nguồn ảnh trên web</a>' : ''}</p></div>`;
  $('#gm').onchange = e => put('cfg', 'moi', { v: +e.target.value }); $('#hoc').onclick = () => moLuot(dh, moi); $('#goh').onclick = () => goHinh(luotH(ND.tv.tu), ND.tv.tu); $('#tvb').onchange = e => { if (e.target.value) location.hash = e.target.value; };
  $$('[data-band]').forEach(b => b.onclick = () => { put('cfg', 'tvb', { v: b.dataset.band }); ve(); });
}
/* Một chủ đề của một band */
function veTap(b, m) {
  main.classList.add('m-tv'); const ids = OXI[b][m], o = h('<div></div>'); main.innerHTML = '<p><a href="#tu-vung">‹ Từ vựng</a></p>' + tieude(OX.m[m], `Band ${tenBand(b)[1]}, ${ids.length} ${m === 'z' ? 'từ và cụm từ ngoài danh sách Oxford' : `từ cấp ${tenBand(b)[2]}`}`); main.append(o); choOX(ids, o, () => veBo(ids.map(i => TU.get(i)), o));
}
/* Khối dùng chung của một bộ từ: số thẻ, nút học, danh sách gập */
function veBo(l, o, ng = '') {
  const hn = homnay(), dh = l.filter(w => { const c = get('srs', w.id); return c && c.due <= hn; }).map(w => w.id), moi = l.filter(w => !get('srs', w.id)).map(w => w.id), lh = tuHinh(l).length > 4 ? tuHinh(l) : [], coH = l.filter(w => HTU[w.id]).length > l.length / 2;
  o.innerHTML = `<div id="on"></div><div class="tvan"><div class="o hang day bdo"><p><b>${dh.length}</b> thẻ đến hạn · <b>${moi.length}</b> từ chưa học · <b>${l.length - moi.length}</b> đã học</p>${chonGM()}<span class="hang"><button class="c" id="hoc">Bắt đầu ôn</button>${lh.length ? `<button id="goh">Nhìn hình gõ từ</button><span class="mo nho">đã gõ ${lh.filter(hangH).length}/${lh.length} từ có hình</span>` : ''}</span></div><details class="dsw"><summary>Xem cả ${l.length} từ</summary><div>${ng ? `<p class="mo nho">Nguồn: ${ng}</p>` : ''}<input id="loc" type="search" placeholder="Lọc từ hoặc nghĩa" aria-label="Lọc danh sách từ"><div class="scroll"><table><tbody id="dst"></tbody></table></div><button id="them" hidden>Hiện thêm</button></div></details></div>`;
  let gioi = 20; const ds = () => { const f = bo($('#loc').value.trim()), k = l.filter(w => !f || bo(w.w + ' ' + w.n + ' ' + w.c).includes(f)); if (f) k.sort((a, b) => (bo(b.w) === f) - (bo(a.w) === f)); $('#dst').innerHTML = k.slice(0, gioi).map(w => `<tr>${coH ? `<td class="th">${oHinh(HTU[w.id], 't')}</td>` : ''}<td><b lang="en">${w.w}</b> <span class="mo">${w.k}</span>${w.i ? `<br><span class="ipa">${w.i}</span>` : ''}</td><td>${w.n}<br><span class="mo" lang="en">${w.c || w.e}</span></td><td><button data-nghe="${w.id}" aria-label="Nghe ${w.w}">Nghe</button></td></tr>`).join(''); $('#them').hidden = k.length <= gioi; }; ds();
  $('#loc').oninput = () => { $('.dsw').open = true; ds(); }; $('#them').onclick = () => { gioi += 40; ds(); }; $('#dst').onclick = e => { const b = e.target.closest('[data-nghe]'); b && docTu(TU.get(b.dataset.nghe)); };
  if (lh.length) $('#goh').onclick = () => goHinh(luotH(l), l); $('#gm').onchange = e => put('cfg', 'moi', { v: +e.target.value }); $('#hoc').onclick = () => moLuot(dh, moi);
}
/* Bộ từ của một buổi (bNN-v) hoặc bộ từ theo chủ đề có sẵn (tv-*) */
function veTuVung(cd) {
  main.classList.add('m-tv'); const C = ND.tv.cd.find(c => c.id === cd), l = ND.tv.tu.filter(w => w.cd === cd), o = h('<div></div>'), trb = !!C.bu;
  main.innerHTML = (trb ? thanhBuoc(cd) : '<p><a href="#tu-vung">‹ Từ vựng</a></p>') + tieude(trb ? `Từ vựng · ${C.t.replace(/^.*? · /, '')}` : C.t, `${l.length} thẻ. Mỗi ngày ôn hết thẻ đến hạn rồi mới học thẻ mới.`); main.append(o); veBo(l, o, C.ng); if (trb) main.append(chanBuoc(cd));
}
const tinh = (c, g) => { let { e = 2.5, i = 0, n = 0 } = c || {}; if (g === 0) return { e: Math.max(1.3, e - .2), i: 0, n: 0 }; if (g === 1) return { e: Math.max(1.3, e - .15), i: Math.max(1, Math.round(i * 1.2)), n: n + 1 }; i = n === 0 ? (g === 3 ? 4 : 1) : n === 1 ? (g === 3 ? 7 : 3) : Math.round(i * e * (g === 3 ? 1.3 : 1)); return { e: g === 3 ? e + .15 : e, i: Math.min(i, 180), n: n + 1 }; };
const gapO = w => { const l = (w.g || '').split(' ').map(x => BU.get('b' + x)).filter(Boolean); return l.length ? `<p class="mo nho">Có trong buổi ${l.map(b => b.so).sort((a, b) => (+a || 999) - (+b || 999)).join(', ')}</p>` : ''; };
function veThe() {
  const o = $('#on'); if (!o) return; const w = phien.q[0]; if (!w && phien.hn) { put('cfg', 'ontd', { d: homnay() }); o.onkeydown = null; o.innerHTML = `<section class="tvx"><h2 tabindex="-1">Ôn xong ${phien.tong} thẻ</h2><p>Web đã hẹn ngày ôn lại cho từng thẻ.</p><div class="hang">${nutViecSau()}</div></section>`; phien = null; veNav(); $('h2', o).focus({ preventScroll: true }); return; } if (!w) { const nx = $('.chan', main); o.innerHTML = `<section class="tvx"><h2 tabindex="-1">Xong lượt này</h2><p>Bạn đã học ${phien.tong} thẻ${phien.biet ? `, trong đó ${phien.biet} từ đã biết sẵn` : ''}. Web đã hẹn ngày ôn cho từng thẻ.</p><div class="hang"><button${nx ? '' : ' class="c"'} data-nua>Học lượt nữa</button><button data-ve>Về danh sách</button></div></section>`; phien = null; o.onkeydown = null; veNav(); $('[data-ve]', o).onclick = ve; $('[data-nua]', o).onclick = () => { ve(); const n = $('#hoc'); if (n) n.click(); }; $('h2', o).focus({ preventScroll: true }); return; }
  let lat = false; const a = HTU[w.id], c = get('srs', w.id), cho = g => { const i = tinh(c, g).i; return i ? i + ' ngày' : 'lát nữa'; };
  o.innerHTML = `<div class="tvl"><span class="mo">Còn ${phien.q.length} thẻ${c ? '' : ' · từ mới'}</span><button data-dung>Dừng</button></div><div class="the" tabindex="0" role="button"><div><div class="w">${w.w}</div>${w.i ? `<p><span class="ipa">${w.i}</span></p>` : ''}<p class="mo">Nhớ nghĩa rồi bấm để lật</p></div></div><div class="hang" style="justify-content:center;margin-top:16px"><button data-n1>Nghe từ</button><button data-n2 hidden>Nghe câu ví dụ</button>${c ? '' : '<button data-biet>Đã biết từ này</button>'}</div><div class="dg" hidden>${['Quên', 'Khó', 'Nhớ', 'Dễ'].map((t, g) => `<button data-d="${g}">${t}<small>${cho(g)}</small></button>`).join('')}</div>`;
  const the = $('.the', o), flip = () => { if (lat) return; lat = true; the.firstElementChild.innerHTML = `${oHinh(a, 't')}<div><div class="w" style="font-size:30px">${w.w}</div><p><span class="ipa">${w.i}</span> <span class="mo">${w.k}</span></p><p class="ng">${w.n}</p>${w.c ? `<p lang="en"><b>${w.c}</b></p>` : ''}<p class="vd" lang="en">${w.e}</p><p class="mo">${w.v}</p>${gapO(w)}</div>`; const nb = $('[data-biet]', o); if (nb) nb.hidden = true; the.setAttribute('role', 'group'); the.setAttribute('aria-label', 'Mặt sau thẻ'); docLen(`${w.w}: ${tho(w.n)}`); $('.dg', o).hidden = false; $('[data-n2]', o).hidden = false; if (a) $('.dg', o).scrollIntoView({ block: 'nearest' }); };
  napHinh(a); the.onclick = flip; $('[data-n1]', o).onclick = () => docTu(w); $('[data-n2]', o).onclick = () => docTu(w, 1);
  const cham = g => { const k = tinh(c, g); put('srs', w.id, { ...k, due: homnay() + k.i }); phien.q.shift(); if (g === 0) phien.q.splice(Math.min(4, phien.q.length), 0, w); veThe(); $('.the', o)?.focus({ preventScroll: true }); };
  $('[data-dung]', o).onclick = () => { const hn = phien.hn; phien = null; o.onkeydown = null; if (hn) location.hash = 'hom-nay'; else ve(); }; const nb = $('[data-biet]', o); if (nb) nb.onclick = () => { put('srs', w.id, { e: 2.6, i: 30, n: 3, due: homnay() + 30 }); phien.q.shift(); phien.biet++; const t = phien.du?.shift(); if (t) { phien.q.push(t); phien.tong++; } veThe(); ($('[data-biet]', o) || $('.the', o))?.focus({ preventScroll: true }); };
  $$('[data-d]', o).forEach(b => b.onclick = () => cham(+b.dataset.d)); o.onkeydown = e => { if (e.target.matches('button') && e.key !== '1' && e.key !== '2' && e.key !== '3' && e.key !== '4') return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } else if (lat && '1234'.includes(e.key)) cham(+e.key - 1); };
  if (o.getBoundingClientRect().top < 60 || o.getBoundingClientRect().bottom > innerHeight) o.scrollIntoView({ block: 'start' });
}

/* ---------- Nhìn hình gõ từ: mỗi lần một từ, so từng chữ bằng doiLV của Luyện viết.
   Kết quả lưu ở done với id <id từ>-hinh, không đụng lịch ôn srs ---------- */
const maH = w => w.id + '-hinh', tuHinh = l => l.filter(w => HTU[w.id]?.[3]), hangH = w => { const d = get('done', maH(w)); return !d ? 0 : d.b || d.g || d.s ? 1 : 2; };
const luotH = l => tuHinh(l).map(w => [w, hangH(w), get('done', maH(w))?.t || 0, Math.random()]).sort((a, b) => a[1] - b[1] || (a[1] && a[2] - b[2]) || a[3] - b[3]).slice(0, 10).map(x => x[0]).sort(() => Math.random() - .5);
function goHinh(ds, l) {
  const o = $('#on'); if (!o || !ds.length) return; let i = 0; const lai = []; phien = null; o.onkeydown = null;
  const len = () => { const r = o.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) o.scrollIntoView({ block: 'start' }); };
  const thoat = () => { ve(); $('#goh')?.focus(); };
  const cau = () => {
    const w = ds[i], c = { id: maH(w), a: [w.w] }, chu = w.w.replace(/[^a-z]/gi, '').length; let g = 0, s = 0, truoc = false, xong = false, hoi = 0; napHinh(HTU[ds[i + 1]?.id]);
    o.innerHTML = `<section class="lv nh" aria-label="Nhìn hình gõ từ"><div class="lvdi"><b>Từ ${i + 1}/${ds.length}</b><button data-thoat>Dừng</button></div><progress max="${ds.length}" value="${i}" aria-label="Số từ đã xong"></progress><div class="nhc">${oHinh(HTU[w.id], 't')}<div><p class="ng">${w.n}</p><div data-go><label for="nho">Gõ từ tiếng Anh <span class="mo">(${chu} chữ)</span></label><input id="nho" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="nhb"><div class="lvda"><b>Đáp án</b><p></p></div><p id="nhb" role="status"></p><div class="hang"><button data-goi>Gợi ý 1 chữ</button><button data-bo>Xem đáp án</button></div></div><div data-kq></div></div></div></section>`;
    const n = $('#nho'), ra = $('.lvda p', o), tb = $('#nhb'), nb = $('[data-bo]', o);
    const ket = bo => {
      if (xong) return; xong = true; const luc = Date.now(), kho = bo || g || s; if (kho) lai.push(w); put('done', maH(w), { d: 1, g, s, b: bo ? 1 : 0 });
      const loi = bo ? 'Bạn đã xem đáp án.' : kho ? `Xong.${g ? ` Đã dùng gợi ý ${g} chữ.` : ''}${s ? ` Gõ lệch ${s} lần.` : ''}` : 'Đúng ngay.'; docLen(`${loi} ${w.w}`); $('[data-go]', o).remove(); $('progress', o).value = i + 1;
      $('[data-kq]', o).innerHTML = `<div class="gt ${bo ? 'ko' : 'ok'}"><b>${loi}</b></div><p class="tu" lang="en">${w.w}</p><p><span class="ipa">${w.i}</span> <span class="mo">${w.k}</span></p><p><b lang="en">${w.c}</b></p><p class="vd" lang="en">${w.e}</p><p class="mo">${w.v}</p><div class="hang"><button data-n1>Nghe từ</button><button data-n2>Nghe câu ví dụ</button></div><p><button class="c" data-tiep>${ds[i + 1] ? 'Từ tiếp theo' : 'Xem kết quả'}</button></p>`;
      $('[data-n1]', o).onclick = () => docTu(w); $('[data-n2]', o).onclick = () => docTu(w, 1); const t = $('[data-tiep]', o);
      /* gõ xong chữ cuối hay bấm luôn Enter: bỏ qua phím bấm quá sớm để còn kịp xem từ */
      t.onclick = e => { if (!e.detail && Date.now() - luc < 600) return; i++; ds[i] ? cau() : het(); }; t.focus({ preventScroll: true }); if (t.getBoundingClientRect().bottom > innerHeight - 70) t.scrollIntoView({ block: 'end' });
    };
    const xem = moi => {
      const r = doiLV(c, n.value), v = n.value, sai = r.sai, con = w.w.slice(r.ra.length).replace(/[a-z]/gi, '_').replace(/ /g, '  ');
      ra.innerHTML = `<span lang="en">${esc(r.ra)}</span>${sai ? `<mark class="xau">${esc(v.slice(r.den))}</mark>` : `<i role="img" aria-label="còn ${con.replace(/[^_]/g, '').length} chữ">${con}</i>`}`;
      n.classList.toggle('xau', sai); n.setAttribute('aria-invalid', sai); if (sai && !truoc && moi) s++; truoc = sai;
      tb.textContent = sai ? /[ăâđêôơưà-ỹ]/i.test(v.slice(r.den)) ? 'Bàn phím đang gõ dấu tiếng Việt. Chuyển sang tiếng Anh rồi gõ lại phần màu đỏ.' : 'Phần màu đỏ chưa đúng. Xóa phần đỏ rồi gõ tiếp, hoặc bấm Gợi ý 1 chữ.' : '';
      if (r.cho && moi) ket(false);
    };
    /* chấm cả khi bàn phím đang ghép chữ: Gboard trên Android coi cả từ là đang ghép tới khi gõ dấu cách */
    n.oninput = () => { hoi = 0; nb.textContent = 'Xem đáp án'; xem(true); };
    $('[data-goi]', o).onclick = () => { const r = doiLV(c, n.value), t = r.goi(); if (!t) return; g++; const d = n.value.slice(0, r.den); n.value = d + (/\s$/.test(d) ? t.trimStart() : t); truoc = false; xem(true); if (!xong) n.focus({ preventScroll: true }); };
    nb.onclick = () => { if (!hoi) { hoi = 1; nb.textContent = 'Bấm lần nữa để xem'; return; } ket(true); }; $('[data-thoat]', o).onclick = thoat; xem(false); n.focus({ preventScroll: true }); len();
  };
  const het = () => {
    const n = ds.length, dung = n - lai.length, con = lai.slice(); veNav();
    o.innerHTML = `<section class="lv nh"><h2 tabindex="-1">Đúng ngay ${dung}/${n} từ</h2><p class="mo">${con.length ? 'Các từ bạn gõ lệch, dùng gợi ý hoặc đã xem đáp án:' : 'Bạn nhớ hết các từ của lượt này.'}</p>${con.length ? `<ul class="nhl">${con.map(w => `<li>${oHinh(HTU[w.id], 't', { phu: 1 })}<span><b lang="en">${w.w}</b> <span class="ipa">${w.i}</span><br>${w.n}</span><button data-nghe="${w.id}" aria-label="Nghe ${w.w}">Nghe</button></li>`).join('')}</ul>` : ''}<div class="hang">${con.length ? `<button class="c" data-on>Ôn lại ${con.length} từ sai</button>` : ''}<button data-moi${con.length || $('.chan', main) ? '' : ' class="c"'}>Lượt mới</button><button data-thoat>Về danh sách từ</button></div></section>`;
    $$('[data-nghe]', o).forEach(b => b.onclick = () => docTu(TU.get(b.dataset.nghe))); $('[data-thoat]', o).onclick = thoat; $('[data-moi]', o).onclick = () => goHinh(luotH(l), l); const b = $('[data-on]', o); if (b) b.onclick = () => goHinh(con.sort(() => Math.random() - .5), l); $('h2', o).focus({ preventScroll: true }); len();
  };
  cau();
}

/* ---------- Đề thi ---------- */
const doiBand = (k, d) => { const b = K.band.doi[k]; for (const [m, x] of b) if (d >= m) return x; return 0; };
/* Đề IELTS A đến E nằm ở các buổi b91–b105: mỗi đề ba buổi Nghe, Đọc, Viết và Nói. Trang #deA gom lại để thi như thật, điểm ghi chung với bài trong buổi */
const DSA = [...'ABCDE'], laDA = d => DSA.includes(d[2]), buDA = (d, k) => `b${91 + DSA.indexOf(d[2]) * 3 + 'lrw'.indexOf(k === 's' ? 'w' : k)}`;
const baiDA = (d, k) => ({ l: [1, 2, 3, 4].map(i => 'nghe' + i), r: [1, 2, 3].map(i => 'doc' + i), w: ['w1', 'w2'], s: ['noi'] })[k].map(x => BT.get(`${buDA(d, k)}-${x}`)).filter(Boolean);
const phanDe = (d, k) => laDA(d) ? baiDA(d, k).map(b => b.p[k === 's' ? 1 : 0]) : ND.de.filter(s => s.id.startsWith(`${d}-${k}`));
const bandDe = (d, k) => { const p = phanDe(d, k), t = get('cfg', `thi-${d}-${k}`); if (t && !t.b && t.o != null) return doiBand(k, t.o); /* điểm lần thi như thật, làm lại câu sai không đổi */ if (!p.length || !p.every(s => get('score', s.id)?.nop)) return null; return doiBand(k, p.reduce((a, s) => a + get('score', s.id).ok, 0)); };
const tuBand = id => get('tu', id)?.l?.at(-1)?.band;
function bandKN(d) { const A = laDA(d), w = ND.viet.filter(v => v.id.startsWith(d)), [a, b] = A ? phanDe(d, 'w') : [w.find(v => v.task === 1), w.find(v => v.task === 2)], sp = (A ? phanDe(d, 's') : ND.noi.filter(v => v.id.startsWith(d))).map(v => tuBand(v.id)); return { l: bandDe(d, 'l'), r: bandDe(d, 'r'), w: a && b && tuBand(a.id) != null && tuBand(b.id) != null ? nua((tuBand(a.id) + 2 * tuBand(b.id)) / 3) : null, s: sp.length && sp.every(x => x != null) ? nua(sp.reduce((x, y) => x + y, 0) / sp.length) : null }; }
const phNghe = d => Math.round(phanDe(d, 'l').reduce((s, x) => s + (x.scr?.d || x.dn || 0), 0) / 60) + 2; /* audio cộng 2 phút xem lại */
function veDe(d) {
  const A = laDA(d), i = A ? DSA.indexOf(d[2]) + 1 : +d[2], B = bandKN(d), it = (k, t, m, p, nut) => `<section class="o m-${m}"><h3>${t}</h3><b class="so">${B[k] == null ? '–' : so(B[k])}</b><p class="mo">${p}</p>${nut}</section>`, du = Object.values(B).every(x => x != null), kt = K.kt.find(k => k.id.startsWith(d));
  const li = l => `<ul>${l.map(v => `<li><a href="#${v.id}">${v.t.replace(/^Đề (\d · |IELTS [A-E], )/, '')}</a></li>`).join('')}</ul>`, lay = k => A ? baiDA(d, k) : k === 'w' ? ND.viet.filter(v => v.id.startsWith(d)) : k === 's' ? ND.noi.filter(v => v.id.startsWith(d)) : phanDe(d, k), con = [['l', 'Listening'], ['r', 'Reading'], ['w', 'Writing'], ['s', 'Speaking']].filter(x => B[x[0]] == null).map(x => x[1]);
  main.innerHTML = `<p><a href="#luyen-de">‹ Luyện đề</a></p>` + tieude(A ? 'Đề IELTS ' + d[2] : 'Đề thi thử ' + i, (A ? (i < 4 ? 'Ước lượng ở band 5.5–6.5.' : 'Ước lượng ở band 6.5 trở lên.') : ['Dễ hơn đề thật một chút.', 'Ngang đề thật.', 'Khó hơn đề thật.'][i - 1]) + ' Đề do Claude tự soạn, band quy đổi chỉ để tham khảo.') + (kt ? `<p><a class="nut" href="#${kt.id}">Kiến thức cần có trước khi làm</a></p>` : '') + (du ? `<p class="hang"><span class="bandto">${so(nua((B.l + B.r + B.w + B.s) / 4))}</span> <span>band tổng ước tính (Writing và Speaking do bạn tự chấm)</span></p>` : con.length < 4 ? `<p class="mo">Còn ${con.join(', ')} là có band tổng. Writing và Speaking tính theo điểm bạn tự chấm.</p>` : '') +
    `<div class="o3">${it('l', 'Listening', 'ls', `4 Part, 40 câu, khoảng ${phNghe(d)} phút (thi thật khoảng 30 phút)`, `<p><a class="nut c" href="#${d}-l">${get('cfg', `thi-${d}-l`)?.b ? 'Thi tiếp' : 'Thi như thật'}</a></p><p>Hoặc luyện từng Part:</p>${li(lay('l'))}`)}${it('r', 'Reading', 'rd', '3 bài, 40 câu, 60 phút', `<p><a class="nut c" href="#${d}-r">${get('cfg', `thi-${d}-r`)?.b ? 'Thi tiếp' : 'Thi như thật'}</a></p><p>Hoặc luyện từng bài:</p>${li(lay('r'))}`)}${it('w', 'Writing', 'wr', '2 bài, 60 phút', li(lay('w')))}${it('s', 'Speaking', 'sp', '3 phần, 11–14 phút', li(lay('s')))}</div>`;
}
function vePhan(s) {
  const kn = s.kn === 'listening'; main.classList.add('m-' + MAU[s.kn]); const nop = !!get('score', s.id)?.nop, d = s.id.slice(0, 3);
  main.innerHTML = `<p><a href="#${d}">‹ Đề ${d[2]}</a></p><h1>${s.t.replace(/^Đề \d · /, '')}</h1>`;
  if (kn) {
    const au = s.scr.au ? mayNghe(s.id, s.scr) : h('<p>Phần này chưa có audio. Đọc lời thoại sau khi làm.</p>'); main.append(h(`<p class="mo doc">Chế độ luyện: được dừng và tua lại. Muốn nghe một lần như thật, vào <a href="#${d}-l">Thi như thật</a>.</p>`), au); const bo = boCau(s); bo.classList.add('doc'); main.append(bo);
    const tr = h('<div class="doc"></div>'); main.append(tr); const f = () => { tr.innerHTML = '<h2>Lời thoại</h2><p class="mo">Bấm vào một câu để nghe từ câu đó. Phần tô vàng chứa đáp án, số nhỏ là số câu.</p>'; tr.append(banNghe(s, au)); }; if (nop) f(); bo.addEventListener('nop', () => { f(); bo.scrollIntoView(); }); bo.addEventListener('lamlai', () => tr.innerHTML = ''); bo.addEventListener('xem', e => nhay(tr, e.detail));
  } else {
    main.classList.add('main-rong'); const th = h(`<div class="thanh"><span class="gio">${s.ph}:00</span><button data-g>Bấm giờ ${s.ph} phút</button></div>`), hai = h('<div class="hai"></div>'), tr = h('<div></div>'); let dung; const bo = boCau(s); hai.append(baiDoc(s, nop), tr); tr.append(bo); main.append(th, hai);
    $('[data-g]', th).onclick = e => { dung?.(); e.target.textContent = 'Bấm giờ lại'; dung = dongHo($('.gio', th), s.ph * 60, () => bao('Hết giờ. Bạn vẫn có thể làm nốt rồi nộp')); }; doiDoc();
    bo.addEventListener('nop', () => { dung?.(); $('.bd', hai).replaceWith(baiDoc(s, true)); tr.scrollTop = 0; }); bo.addEventListener('lamlai', () => $('.bd', hai).replaceWith(baiDoc(s, false))); bo.addEventListener('xem', e => nhay(hai, e.detail));
  }
}
function veThi(d, kn) {
  const k = kn[0], ps = phanDe(d, k), ma = `thi-${d}-${k}`, t = get('cfg', ma), giay = 3600; main.classList.add('m-' + MAU[kn], 'main-rong');
  const xong = t?.o != null || ps.every(s => get('score', s.id)?.nop);
  if (!t?.b) {
    main.innerHTML = `<p><a href="#${d}">‹ Đề ${d[2]}</a></p><div class="doc">${tieude(`Đề ${d[2]} · ${TENKN[kn]}: thi như thật`)}${kn === 'listening' ? `<ul><li>Bốn Part phát nối tiếp, mỗi Part chỉ nghe <b>một lần</b>, không dừng, không tua.</li><li>Sau Part 4 có 2 phút xem lại đáp án rồi tự nộp.</li><li>Đeo tai nghe và chuẩn bị khoảng ${phNghe(d)} phút không bị làm phiền. Thi thật khoảng 30 phút vì có thêm thời gian đọc câu hỏi.</li></ul>` : '<ul><li>Ba bài đọc, 40 câu, đúng 60 phút. Hết giờ web tự nộp.</li><li>Chuyển qua lại giữa ba bài bằng nút phía trên.</li><li>Đóng trang thì đồng hồ vẫn chạy.</li></ul>'}<p>${xong || ps.some(s => get('ans', s.id)) ? '<b>Bắt đầu thi sẽ xóa câu trả lời cũ của phần này.</b>' : ''}</p><button class="c" id="bd">Bắt đầu thi</button></div>${xong ? ketQua() : ''}`;
    $('#bd').onclick = () => { for (const s of ps) { if (get('ans', s.id)) del('ans', s.id); if (get('score', s.id)) put('score', s.id, { ...get('score', s.id), nop: 0 }); } put('cfg', ma, { b: Date.now() }); if (kn === 'listening') { AU.src = ''; } ve(); }; return;
  }
  function ketQua() { const o = t?.o ?? ps.reduce((a, s) => a + (get('score', s.id)?.ok || 0), 0); return `<div class="o" style="margin-top:24px"><p>Lần gần nhất</p><b class="so">${o}/40</b><p>Band ${so(doiBand(k, o))} (tham khảo)</p><ul>${ps.map(s => `<li><a href="#${s.id}">Xem lời giải: ${s.t.replace(/^Đề \d · /, '')}</a>${t?.l ? ` · ${t.l[ps.indexOf(s)]}/${s.n}` : get('score', s.id)?.nop ? ` · ${get('score', s.id).ok}/${s.n}` : ''}</li>`).join('')}</ul></div>`; }
  let hien = 0, het = false; const th = h(`<div class="thanh"><span class="gio"></span><div class="tabs" style="margin:0">${ps.map((s, i) => `<button data-p="${i}">${kn === 'listening' ? 'Part' : 'Bài'} ${i + 1}</button>`).join('')}</div><button data-nopb class="c">Nộp bài</button></div>`), khung = h('<div></div>'); main.append(th, khung);
  const bos = ps.map(s => boCau({ ...s, anNop: true })); const hop = ps.map((s, i) => { if (kn === 'listening') { const x = h('<div class="doc"></div>'); x.append(bos[i]); return x; } const x = h('<div class="hai"></div>'), r = h('<div></div>'); r.append(bos[i]); x.append(baiDoc(s, false), r); return x; });
  const mo = i => { hien = i; hop.forEach((x, j) => x.hidden = i !== j); hop.forEach((x, j) => x.style.display = i === j ? '' : 'none'); $$('[data-p]', th).forEach((b, j) => b.classList.toggle('on', i === j)); scrollTo({ top: 0, behavior: 'instant' }); }; khung.append(...hop); mo(0); $$('[data-p]', th).forEach(b => b.onclick = () => mo(+b.dataset.p));
  const nop = () => { if (het) return; het = true; bos.forEach(b => b.nop()); const l = ps.map(s => get('score', s.id)?.ok || 0); put('cfg', ma, { b: 0, o: l.reduce((a, x) => a + x, 0), l }); AU.pause(); ve(); const s = l.reduce((a, x) => a + x, 0), o = $('.o', main); if (o) { o.tabIndex = -1; o.focus({ preventScroll: true }); o.scrollIntoView({ block: 'center' }); } docLen(`Đã nộp bài. Đúng ${s} trong 40 câu, band ${so(doiBand(k, s))}`); };
  $('[data-nopb]', th).onclick = e => { const c = bos.reduce((a, b) => a + b.tong().n - b.tong().tl, 0); if (Date.now() - e.target.dataset.chac < 600) return; if (!e.target.dataset.chac) { e.target.dataset.chac = Date.now(); e.target.textContent = c ? `Còn ${c} câu trống. Bấm lần nữa để nộp` : 'Bấm lần nữa để nộp'; docLen(e.target.textContent); setTimeout(() => { delete e.target.dataset.chac; e.target.textContent = 'Nộp bài'; }, 12000); return; } nop(); };
  if (kn === 'reading') doiDoc();
  if (kn === 'reading') dongHo($('.gio', th), giay - (Date.now() - t.b) / 1000, nop);
  else {
    const g = $('.gio', th); g.style.fontSize = '17px'; let p = t.p || 0; const b = h('<button class="c">Phát Part ' + (p + 1) + '</button>'); g.after(b); if (t.p != null) g.textContent = 'Bài thi đang dở'; const TU2 = () => { if (!het) g.textContent = `Part ${p + 1} · còn ${pg(Math.max(0, (AU.duration || 0) - AU.currentTime))}`; };
    let con = true; const chay = async () => { b.remove(); mo(p); put('cfg', ma, { b: t.b, p }); g.textContent = 'Đang tải audio…'; try { if (!ps[p].scr.au) throw 0; const u = await nguon(ps[p].scr.au); if (!con || het) return; AU.src = u; AU.playbackRate = 1; await AU.play(); if (ps[p + 1]?.scr.au) nguon(ps[p + 1].scr.au); } catch { if (!con) return; kho.delete(ps[p].scr.au); g.textContent = 'Chưa phát được audio.'; g.after(b); b.textContent = 'Thử lại'; b.onclick = chay; } }, soat = s => { g.style.fontSize = ''; AU.removeEventListener('timeupdate', TU2); dongHo(g, s, nop); }, E = () => { if (p < 3) { p++; chay(); } else { put('cfg', ma, { b: t.b, p, s: Date.now() }); soat(120); bao('Bạn có 2 phút xem lại đáp án'); } },
      /* audio bị dừng từ ngoài (rút tai nghe, phím dừng): cho phát tiếp đúng chỗ, không nghe lại từ đầu */
      NG = () => { if (!con || het || AU.ended || !AU.currentTime) return; b.textContent = 'Phát tiếp'; b.onclick = () => AU.play().catch(loiAudio); g.after(b); docLen('Bài nghe đã dừng. Bấm Phát tiếp'); }, CH = () => { if (b.textContent === 'Phát tiếp') { b.remove(); b.onclick = chay; } };
    b.onclick = chay; AU.addEventListener('ended', E); AU.addEventListener('timeupdate', TU2); AU.addEventListener('pause', NG); AU.addEventListener('play', CH); if (t.s) { b.remove(); mo(3); soat(120 - (Date.now() - t.s) / 1000); } khiRoi(() => { con = false; AU.removeEventListener('pause', NG); AU.removeEventListener('play', CH); AU.removeEventListener('ended', E); AU.removeEventListener('timeupdate', TU2); AU.pause(); });
  }
}

/* ---------- Tự chấm theo tiêu chí ---------- */
function tuCham(id, loai, them = () => ({}), sau) {
  const tc = K.band[loai], e = h(`<section><h2>Tự chấm</h2><p class="mo doc">Chọn mức sát nhất cho từng tiêu chí. Mô tả tóm ý từ <a href="${K.band.link[loai]}" target="_blank" rel="noopener">bảng tiêu chí chính thức</a>. Kết quả là [Ước đoán].${loai === 's' ? '' : ` Phân vân thì so với <a href="#wr-mau-task${loai[1]}">ba bài band 5, 6, 7 của cùng một đề</a>.`}</p><div class="tc">${tc.map((c, i) => `<label>${c.t}<select data-i="${i}" id="tc-${id}-${i}"><option value="">Chọn band</option>${[4, 5, 6, 7, 8, 9].map(b => `<option value="${b}">${b}</option>`).join('')}</select><p>${c.m}</p></label>`).join('')}</div><div class="hang"><span class="bandto">–</span><button class="c" disabled>Lưu điểm tự chấm</button></div><div class="ls"></div></section>`);
  const sl = $$('select', e), bt = $('button', e), tb = () => { const v = sl.map(s => +s.value); return v.every(Boolean) ? nua(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  sl.forEach((s, i) => s.onchange = () => { s.nextElementSibling.textContent = s.value ? tc[i].b[s.value] : tc[i].m; const b = tb(); $('.bandto', e).textContent = b == null ? '–' : so(b); bt.disabled = b == null; });
  const ls = () => { const l = get('tu', id)?.l || []; $('.ls', e).innerHTML = l.length ? `<h3>Các lần tự chấm</h3><ul>${l.slice(-6).reverse().map(x => `<li>${ngay(x.d)}: <b>${so(x.band)}</b> (${x.v.join(', ')})${x.w ? ` · ${x.w} từ` : ''}</li>`).join('')}</ul>` : ''; }; ls();
  bt.onclick = () => { const l = [...(get('tu', id)?.l || []), { d: Date.now(), v: sl.map(s => +s.value), band: tb(), ...them() }].slice(-20); put('tu', id, { l }); ls(); bao('Đã lưu điểm tự chấm'); sau?.(); }; return e;
}
const demTu = t => (t.trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%-]*/gu) || []).length;
function veViet(v) {
  main.classList.add('m-wr'); const ph = v.task === 1 ? 20 : 40, it = v.task === 1 ? 150 : 250, tt = v.t;
  main.innerHTML = `<p><a href="#${v.lui || 'writing'}">‹ ${v.lui ? 'Đề này' : 'Writing'}</a></p>${tieude(tt, `Task ${v.task} · ${v.dang} · ít nhất ${it} từ · ${ph} phút`)}<div class="doc vanmau">${v.de}</div>${v.img ? `<div class="hinh doc"><img src="hinh/${v.img}" alt="Biểu đồ hoặc sơ đồ của đề"></div>` : ''}<div class="thanh"><span class="gio">${ph}:00</span><button id="g">Bấm giờ</button><span id="dem"></span></div><textarea class="v" id="bv" spellcheck="false" lang="en" aria-label="Bài viết của bạn" placeholder="Viết bài ở đây. Web tự lưu nháp."></textarea><div class="hang" style="margin-top:12px"><button class="c" id="nop">Nộp và xem bài mẫu</button><button id="cp">Chép để nhờ Claude chấm</button></div><div id="sau"></div>`;
  const ta = $('#bv'), dt = () => { const n = demTu(ta.value); $('#dem').textContent = `${n} từ${n >= it ? ', đủ số từ' : `, còn thiếu ${it - n}`}`; }; ta.defaultValue = ta.value = get('draft', v.id)?.w || ''; daGhi(ta); dt(); let hn; const luu = () => { clearTimeout(hn); if (moiGo(ta)) { put('draft', v.id, { ...get('draft', v.id), w: ta.value }); daGhi(ta); } }; ta.oninput = () => { dt(); clearTimeout(hn); hn = setTimeout(luu, 500); }; khiLuu(luu);
  let dung; $('#g').onclick = e => { dung?.(); e.target.textContent = 'Bấm giờ lại'; dung = dongHo($('.gio'), ph * 60, () => bao('Hết giờ')); ta.focus(); };
  const mo = () => { const s = $('#sau'); s.innerHTML = `<div class="doc"><h2>Phân tích đề</h2>${v.phantich}<h2>Dàn ý</h2>${v.dany}<h2>Bài mẫu</h2><div class="vanmau">${v.mau}</div><p class="mo">${v.sotu} từ · tự soạn</p><h2>Từ và cấu trúc đáng học</h2>${v.tu}${v.cham ? `<h2>Chấm bài mẫu</h2>${v.cham}` : ''}</div>`; s.append(tuCham(v.id, v.task === 1 ? 'w1' : 'w2', () => ({ w: demTu(ta.value) }))); };
  $('#nop').onclick = e => { luu(); if (demTu(ta.value) < it && !e.target.dataset.c) { e.target.dataset.c = 1; e.target.textContent = 'Bài chưa đủ số từ. Bấm lần nữa để xem bài mẫu'; return; } dung?.(); put('draft', v.id, { ...get('draft', v.id), w: ta.value, nop: 1 }); mo(); $('#sau').scrollIntoView(); }; if (get('draft', v.id)?.nop) mo();
  $('#cp').onclick = () => chep(`Chấm giúp mình bài IELTS Writing Task ${v.task} này theo 4 tiêu chí, chỉ ra lỗi và viết lại các câu yếu.\n\nĐỀ:\n${h(`<div>${v.de}</div>`).textContent.trim()}\n\nBÀI VIẾT (${demTu(ta.value)} từ):\n${ta.value}`);
}

/* ---------- Speaking ---------- */
const IDB = () => new Promise((ok, ko) => { const r = indexedDB.open(KHOAM + '-ghiam', 1); r.onupgradeneeded = () => r.result.createObjectStore('g', { keyPath: 'k' }); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const kv = async (m, f) => { const d = await IDB(); return new Promise((ok, ko) => { const r = f(d.transaction('g', m).objectStore('g')); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); };
const tatGhi = new Set(); addEventListener('pagehide', () => tatGhi.forEach(f => f())); /* đóng trang là nhả micro */
function ghiAm(the, khac) {
  const e = h(`<div class="ga2"><div class="hang"><button data-ghi>Ghi âm</button><span class="ghi" hidden>● Đang ghi</span><span class="gio" style="font-size:19px"></span></div><p class="mo nho" data-tb></p><div data-ds></div></div>`), b = $('[data-ghi]', e), g = $('.gio', e), tb = $('[data-tb]', e); let mr, dung, st, xin = false, roi = false, url = []; const thaMic = () => st?.getTracks().forEach(t => t.stop());
  const ds = async () => { let l = []; try { l = (await kv('readonly', s => s.getAll())).filter(x => x.the === the).sort((a, b) => b.k - a.k); } catch { } if (roi) return; const o = $('[data-ds]', e); o.innerHTML = ''; url.forEach(u => URL.revokeObjectURL(u)); url = []; l.slice(0, 5).forEach(x => { const r = h(`<div class="hang"><span class="mo nho">${new Date(x.k).toLocaleString('vi-VN')}</span><button data-x>Xóa</button></div>`), u = URL.createObjectURL(x.b), a = new Audio(u); url.push(u); a.controls = true; r.prepend(a); $('[data-x]', r).onclick = async () => { await kv('readwrite', s => s.delete(x.k)); ds(); }; o.append(r); }); }; ds();
  const tat = () => { if (mr?.state === 'recording') mr.stop(); };
  e.batdau = async (giay = 180) => { if (xin || mr?.state === 'recording') return false; xin = true; dung?.(); try { if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw { name: 'KhongCo' }; st = await navigator.mediaDevices.getUserMedia({ audio: true }); if (roi) { thaMic(); return false; } const c = []; mr = new MediaRecorder(st); mr.ondataavailable = x => c.push(x.data); mr.onstop = async () => { thaMic(); tatGhi.delete(tat); dung?.(); g.textContent = ''; b.textContent = 'Ghi âm lại'; $('.ghi', e).hidden = true; docLen('Đã dừng ghi'); try { await kv('readwrite', s => s.put({ k: Date.now(), the, b: new Blob(c, { type: mr.mimeType }) })); } catch { tb.textContent = 'Trình duyệt không cho lưu bản ghi.'; } ds(); }; mr.start(); tatGhi.add(tat); b.textContent = 'Dừng ghi'; $('.ghi', e).hidden = false; docLen('Đang ghi âm'); tb.textContent = 'Bản ghi chỉ nằm trong trình duyệt này, không gửi đi đâu.'; dung = dongHo(g, giay, tat); return true; } catch (x) { thaMic(); if (roi) return false; tb.textContent = x?.name === 'NotFoundError' ? 'Không tìm thấy micro. Bạn vẫn dùng được đồng hồ và nói thành tiếng.' : 'Micro chưa dùng được ở đây (chưa cấp quyền hoặc ứng dụng chặn). Bạn vẫn dùng được đồng hồ, hoặc ghi âm bằng điện thoại.'; dung = dongHo(g, giay); return false; } finally { xin = false; } };
  b.onclick = () => mr?.state === 'recording' ? tat() : e.batdau(); khiRoi(() => { roi = true; tat(); url.forEach(u => URL.revokeObjectURL(u)); }); e.tat = tat; return e;
}
function veNoi(n) {
  main.classList.add('m-sp'); main.innerHTML = (n.bu ? thanhBuoc(n.id) : `<p><a href="#speaking">‹ Speaking</a></p>`) + tieude(n.t, ['', 'Trả lời mỗi câu 2–3 câu, khoảng 15–25 giây.', 'Một phút chuẩn bị, sau đó nói tối đa hai phút.', 'Trả lời mỗi câu 4–6 câu: nêu ý, giải thích, ví dụ.'][n.p]);
  const nghe = q => { const b = h('<button>Nghe câu hỏi</button>'); b.onclick = () => doc(q) || bao('Máy này không có giọng đọc tiếng Anh. Thử mở bằng Chrome hoặc Edge'); return b; };
  if (n.mo) main.append(h(`<article class="doc">${n.mo}</article>`));
  if (n.the) {
    const t = h(`<div class="doc o vanmau">${n.the}</div>`), dk = h(`<div class="thanh"><span class="gio">1:00</span><button class="c" data-c>Bắt đầu 1 phút chuẩn bị</button><span data-t></span></div>`), gc = h('<textarea rows="4" aria-label="Ghi chú chuẩn bị" placeholder="Ghi chú nhanh: 4–6 từ khóa" class="doc"></textarea>'), ga = ghiAm(n.id); main.append(t, dk, gc, ga); let dung; const c = $('[data-c]', dk), noi = async () => { dung?.(); $('[data-t]', dk).textContent = 'Nói đi! Web dừng sau 2 phút.'; c.textContent = 'Làm lại từ đầu'; c.dataset.p = 2; dung = dongHo($('.gio', dk), 120, () => { $('[data-t]', dk).textContent = 'Hết 2 phút.'; }); await ga.batdau(120); };
    c.onclick = () => { if (c.dataset.p === '1') return noi(); ga.tat(); dung?.(); c.dataset.p = 1; c.textContent = 'Nói luôn, không chờ'; $('[data-t]', dk).textContent = 'Chuẩn bị: ghi từ khóa, đừng viết cả câu.'; dung = dongHo($('.gio', dk), 60, noi); };
  }
  n.q.forEach((x, i) => { const s = h(`<section class="doc"><h3>${n.the ? x.q : `${i + 1}. ${x.q}`}</h3></section>`); if (!n.the) { const b = nghe(x.q); s.append(b, ghiAm(n.id + '-' + i)); } const m = h(`<details><summary>${n.the ? 'Bài nói mẫu' : 'Câu trả lời mẫu'}</summary><div class="vanmau">${x.a}</div></details>`); if (coGiong()) { const b = h('<button>Nghe đọc mẫu</button>'); b.onclick = () => { if (speechSynthesis.speaking) return speechSynthesis.cancel(); doc($$('p', m).filter(p => !/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽềềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(p.textContent)).map(p => p.textContent).join(' ')); }; $('div', m).append(b); } s.append(m); main.append(s); });
  main.append(tuCham(n.id, 's')); if (n.bu) main.append(chanBuoc(n.id)); khiRoi(() => window.speechSynthesis?.cancel());
}

/* ---------- Nhật ký lỗi ---------- */
const LYDO = ['', 'Không biết từ', 'Nghe không kịp', 'Sai chính tả hoặc số ít, số nhiều', 'Hiểu sai câu hỏi', 'Mắc bẫy thông tin nhiễu', 'Sai ngữ pháp', 'Hết giờ, đoán bừa', 'Bất cẩn'];
const nguCanh = (q, g) => { if (q.q) return q.q; if (g.f) { const e = h(`<div>${g.f.replace(/\{\{(\d+)\}\}/g, (_, n) => n == q.n ? '<b data-o>______</b>' : '(…)')}</div>`), o = $('[data-o]', e); return (o?.closest('li,tr,p') || e).innerHTML.replace(/<\/td>/g, ' ').replace(/<td>/g, ''); } return g.h; };
function veLoi(thieu, lam, it) { /* it: lượt sửa ngắn mở từ Hôm nay, tối đa it câu */
  const dauT = p => it ? '<p><a href="#hom-nay">‹ Hôm nay</a></p><h1>Sửa câu sai</h1>' : dauCN('nhat-ky-loi', p);
  let l = Object.keys(S.loi).filter(k => get('loi', k) && (CAU.has(k) || (phanCua(k) && !daNap(k.split('-')[0])))).sort((a, b) => !!get('loi', a).ok - !!get('loi', b).ok || S.loi[b].t - S.loi[a].t), chua = l.filter(k => !get('loi', k).ok); const tong = l.length, conS = chua.length, dem = {}; l.forEach(k => { const r = get('loi', k).ly; if (r) dem[r] = (dem[r] || 0) + 1; });
  /* câu của bài tập về nhà: nạp các buổi có mặt trong 80 câu đầu trước; buổi nào hỏng thì vẫn hiện phần còn lại */
  const can = [...new Set(l.slice(0, 80).filter(k => !CAU.has(k)).map(k => k.split('-')[0]))];
  if (can.length && !thieu) { main.innerHTML = dauT() + '<p class="tai" role="status" data-nap>Đang tải các câu sai…</p>'; let con = true; khiRoi(() => con = false); Promise.allSettled(can.map(napBT)).then(() => con && veLoi(true, lam, it)); return; }
  l = l.slice(0, 80).filter(k => CAU.has(k)); chua = chua.filter(k => CAU.has(k));
  if (it && !chua.length && !can.some(x => !daNap(x))) { main.innerHTML = dauT() + `<p>Không còn câu sai nào cần sửa.</p><p class="hang">${nutViecSau()}</p>`; return; }
  main.innerHTML = dauT('Câu nào sai sẽ tự vào đây. Ghi lý do sai để biết mình hay mắc lỗi gì.') + (l.length ? `<div class="hang"><button class="c" id="lai"${chua.length ? '' : ' disabled'}>Làm lại ${Math.min(chua.length, 15)} câu sai</button><span class="mo">${conS} câu chưa sửa được, ${tong - conS} câu đã làm lại đúng</span></div>${Object.keys(dem).length ? `<p>Lý do hay gặp: ${Object.entries(dem).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `<b>${esc(k)}</b> (${n})`).join(', ')}.</p>` : ''}<div id="lamlai"></div><div id="dsl">${l.map(k => { const { q, g, s } = CAU.get(k), v = get('loi', k); return `<div class="cau" data-k="${k}" hidden><p class="mo nho">${v.ok ? '✓ Đã làm lại đúng · ' : ''}<a href="#${k}">${s.t}, câu ${q.n}</a></p><div>${nguCanh(q, g)}</div><p>Bạn trả lời: ${g.k === 'fill' ? esc(v.v || '(bỏ trống)') : hienA(q, g, v.v)}<br>Đáp án: <b>${hienA(q, g)}</b></p><div class="hang"><select aria-label="Lý do sai">${LYDO.map(x => `<option${x === v.ly ? ' selected' : ''} value="${x}">${x || 'Lý do sai'}</option>`).join('')}</select><input aria-label="Ghi chú" placeholder="Ghi chú của bạn" value="${esc(v.gh)}" style="flex:1 1 200px"><button data-xoa>Xóa khỏi nhật ký</button></div></div>`; }).join('')}</div><button id="them10" hidden></button>` : tong ? '' : '<div class="o doc"><h3>Chưa có câu sai nào</h3><p>Làm bài tự kiểm tra hoặc một phần đề. Câu sai sẽ hiện ở đây kèm đáp án.</p><p><a class="nut c" href="#nen-tang">Tới Nền tảng</a></p></div>');
  if (can.length) { const x = h(`<div class="o doc" role="alert"><p><b>Chưa tải được câu sai của ${can.filter(x => !daNap(x)).map(x => tenBu(BU.get(x), 1)).join(', ')}.</b> Kiểm tra mạng rồi thử lại.</p><button class="c">Thử lại</button></div>`); $('button', x).onclick = () => veLoi(false, lam, it); $('h1', main).after(x); }
  const d = $('#dsl'); if (!d) return; const t10 = $('#them10'), mo10 = () => { const an = $$('.cau[hidden]', d); an.slice(0, 10).forEach(x => x.hidden = false); t10.hidden = an.length <= 10; t10.textContent = `Xem thêm, còn ${an.length - 10} câu`; }; t10.onclick = mo10; mo10(); d.onchange = e => { const k = e.target.closest('[data-k]').dataset.k, t = S.loi[k].t; const c = get('loi', k); put('loi', k, e.target.tagName === 'SELECT' ? { ...c, ly: e.target.value } : { ...c, gh: e.target.value }); }; d.onclick = e => { if (e.target.dataset.xoa != null) { const c = e.target.closest('[data-k]'); del('loi', c.dataset.k); c.remove(); veNav(); } };
  $('#lai').onclick = () => {
    const o = $('#lamlai'), ds = chua.slice(0, it || 15); let i = 0, dung = 0, mn; d.hidden = t10.hidden = $('#lai').parentElement.hidden = true; o.innerHTML = '<h2></h2><div></div><p class="hang"><button class="c" data-sau hidden></button><button data-thoi>' + (it ? 'Dừng, về Hôm nay' : 'Dừng, về danh sách') + '</button></p>'; const thoi = () => { if (it) location.hash = 'hom-nay'; else ve(); };
    const sau = $('[data-sau]', o); $('[data-thoi]', o).onclick = thoi; sau.onclick = () => { i++; i < ds.length ? hoi(ds[i]) : xongLuot(); };
    const xongLuot = () => { const con = Object.keys(S.loi).filter(k => get('loi', k) && !get('loi', k).ok && (CAU.has(k) || phanCua(k))).length; o.innerHTML = `<div class="o doc"><b class="so">${dung}/${ds.length}</b><p>câu đã sửa được trong lượt này. ${con ? `Còn ${con} câu chưa sửa.` : 'Không còn câu nào chưa sửa.'}</p><p class="hang">${it ? nutViecSau() : ''}${con ? `<button${it ? '' : ' class="c"'} data-nua>Làm lượt nữa</button>` : ''}${it ? '' : `<button${con ? '' : ' class="c"'} data-thoi>Về danh sách</button>`}</p></div>`; const th = $('[data-thoi]', o); if (th) th.onclick = thoi; const n = $('[data-nua]', o); if (n) n.onclick = () => veLoi(false, true, it && SUAN); };
    const hoi = k => {
      mn?.huy(); mn = null; const { q, g, s } = CAU.get(k); $('h2', o).textContent = `Làm lại câu sai: ${i + 1}/${ds.length}`; sau.hidden = false; sau.className = ''; sau.textContent = 'Bỏ qua câu này'; const c = h(`<div class="cau"><p class="mo nho">${s.t}, câu ${q.n}</p>${g.k === 'mc2' ? '<p>Câu này có hai đáp án đúng. Chọn một trong hai.</p>' : ''}${q.q && g.h ? `<div class="mo yc">${g.h}</div>` : ''}${g.img ? `<div class="hinh"><img src="hinh/${g.img}" alt="Hình của câu hỏi"></div>` : ''}<div class="q"><b>${i + 1}</b><div>${nguCanh(q, g)}${s.pas || s.scr ? `<p class="mo nho"><a href="#${k}">Mở bài gốc</a></p>` : ''}</div></div></div>`), vals = g.k === 'tn' ? tron(q).map(o => [o.v, o.t]) : g.k === 'mc' ? q.o.map((t, i) => [CHU(i), t]) : g.k === 'tf' ? ['TRUE', 'FALSE', 'NOT GIVEN'].map(x => [x, x]) : g.k === 'yn' ? ['YES', 'NO', 'NOT GIVEN'].map(x => [x, x]) : g.k === 'fill' ? null : g.k === 'para' ? s.pas.filter(p => p.l).map(p => [p.l, p.l]) : g.o.map((t, i) => [g.k === 'head' ? LA[i] : CHU(i), t]);
      const chamc = v => { const a = { [q.n]: v }, ok = g.k === 'mc2' ? g.q.some(p => p.a === v) : dungSai(q, g, a); const cu = get('loi', k); put('loi', k, ok ? { ...cu, ok: 1 } : { ...cu, v, n: (cu.n || 0) + 1 }); $$('.pa input,form input,form button', c).forEach(x => x.disabled = true); $$('.pa input', c).forEach(x => { const dg = g.k === 'tn' ? x.value === '0' : g.k === 'mc2' ? g.q.some(p => p.a === x.value) : x.value === q.a; if (dg) x.closest('label').classList.add('dung'); else if (x.value === v) x.closest('label').classList.add('sai'); }); docLen(`${ok ? 'Đúng' : 'Chưa đúng'}. Đáp án: ${tho(g.k === 'fill' ? q.a.split('||')[0].trim() : hienA(q, g))}`); if (ok) dung++; const sc = get('cfg', 'sua'), hn = homnay(); put('cfg', 'sua', { d: hn, n: (sc?.d === hn ? sc.n : 0) + 1, ok: (sc?.d === hn ? sc.ok || 0 : 0) + ok }); sau.className = 'c'; sau.textContent = i + 1 < ds.length ? 'Câu sau' : 'Xem kết quả'; c.append(h(`<div class="gt ${ok ? 'ok' : 'ko'}"><p><b>${ok ? 'Đúng.' : 'Chưa đúng.'} Đáp án: ${g.k === 'fill' ? esc(q.a.split('||')[0].trim()) : hienA(q, g)}</b></p>${g.k === 'fill' ? cachKhac(q) : ''}${q.e ? `<p><q>${esc(q.e)}</q></p>` : ''}${q.x ? `<p>${q.x}</p>` : ''}</div>`)); veNav(); sau.focus({ preventScroll: true }); };
      if (vals) { const p = h(`<div class="pa">${vals.map(([v, t]) => `<label><input type="radio" name="ll-${k}" value="${v}"><span>${v !== t && !['tn', 'ch'].includes(g.k) ? `<b>${v}</b> ` : ''}${t}</span></label>`).join('')}</div>`); p.onchange = e => chamc(e.target.value); p.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = $$('input', p); l[(l.indexOf(e.target) + d + l.length) % l.length].focus(); }; /* mũi tên chỉ di chuyển, phím cách mới chọn */ c.append(p); } else { const f = h(`<form class="hang" style="margin:8px 0"><input id="ll-${k}" aria-label="Câu trả lời" autocomplete="off"><button>Kiểm tra</button></form>`); f.onsubmit = e => { e.preventDefault(); $('input', f).value.trim() && chamc($('input', f).value); }; c.append(f); } if (s.scr?.au) { mn = mayNghe(s.id, s.scr); /* mở sẵn gần chỗ có đáp án, lùi 15 giây để nghe được mạch */ const e = q.e && chuan(q.e), x = e && s.scr.l.find(l => l.b != null && l.t && (chuan(l.t).includes(e) || e.includes(chuan(l.t)))); mn.dat(x ? x.b - 15 : 0); c.prepend(mn); } else if (s.pas) { const x = h('<details class="doc"><summary>Mở bài đọc</summary><div></div></details>'); $('div', x).append(baiDoc({ pas: s.pas, g: s.g }, false)); c.append(x); } $('div', o).replaceChildren(c); o.scrollIntoView();
    }; hoi(ds[0]);
  }; if (lam && chua.length) $('#lai').click();
}

/* ---------- Luyện viết: câu tiếng Việt, gõ tiếng Anh, đáp án mở dần theo chữ đã gõ ---------- */
ND.lv.cau.forEach(c => c.k = 'cau'); ND.lv.vl.forEach(c => c.k = 'lai'); ND.lv.tk.forEach(t => { t.cau.forEach(c => { c.k = 'task'; c.tk = t; }); VIET.set(t.id + '-bai', { ...t, id: t.id + '-bai', lui: t.id, cau: null }); });
const LTK = new Map(ND.lv.tk.map(t => [t.id, t])), KTL = new Map(ND.lv.kt.map(k => [k[0], k])), LVG = [...ND.lv.cau, ...ND.lv.vl, ...ND.lv.tk.flatMap(t => t.cau)], LV = new Map(LVG.map(c => [c.id, c])), HD = new Map(ND.lv.hd.flatMap(x => [x.id, ...x.m.map(m => m.id)].map(i => [i, x]))), LVN = new Map(ND.lv.nh.map(n => [n[0], n])), MUCDO = ['', 'Dễ', 'Vừa', 'Khó'];
/* Đáp án viết dạng {a|b|}; ⟨a¦b⟩ là cách viết tắt hoặc chính tả Anh/Mỹ do dung.py thêm. Đổi thành đồ thị từng chữ. */
const LVMO = '{⟨', LVDONG = '}⟩', LVGIUA = '|¦', moc = new Map();
const cayLV = t => { let i = 0; const doan = trong => { const r = []; while (i < t.length) { const c = t[i]; if (LVMO.includes(c)) { i++; const l = [doan(true)]; while (LVGIUA.includes(t[i])) { i++; l.push(doan(true)); } i++; r.push({ l, tat: c === '⟨' }); } else if (trong && (LVDONG + LVGIUA).includes(c)) break; else { r.push(c); i++; } } return r; }; return doan(false); };
const dauLV = n => n.map(x => typeof x === 'string' ? x : dauLV(x.l[0])).join('').replace(/\s+/g, ' ');
ND.lv.cau.forEach(c => LV.set(c.id + 'n', c)); /* id của chế độ Nghe chép đã bỏ, mở về đúng câu */
const chuanLV = c => /[.,;:!?"'’‘“”()]/.test(c) ? '' : /[\s–-]/.test(c) ? ' ' : c.toLowerCase();
function mocLV(c) {
  if (moc.has(c.id)) return moc.get(c.id); const E = [], nut = k => E.push({ k, d: [] }) - 1, cuoi = new Set();
  const noi = (n, tu, k) => { for (const x of n) { const den = nut(k); if (typeof x === 'string') E[tu].d.push([den, x]); else for (const l of x.l) E[noi(l, tu, k)].d.push([den, null]); tu = den; } return tu; };
  const cay = c.a.map(cayLV), dau = cay.map((n, k) => { const s = nut(k); cuoi.add(noi(n, s, k)); return s; }); const r = { E, cuoi, dau, cay }; moc.set(c.id, r); return r;
}
/* Các vị trí còn khớp, xếp theo thứ tự ưu tiên của đáp án */
const moLV = (M, ds) => { const co = new Map(); const di = (n, sp, o) => { const k = n * 2 + sp; if (co.has(k)) return; co.set(k, { n, sp, o }); for (const [d, c] of M.E[n].d) { if (c == null) di(d, sp, o); else { const z = chuanLV(c); if (z === '') di(d, sp, o + c); else if (z === ' ' && sp) di(d, sp, o); } } }; ds.forEach(x => di(x.n, x.sp, x.o)); return [...co.values()]; };
function doiLV(c, go) {
  const M = mocLV(c); let S = moLV(M, M.dau.map(n => ({ n, sp: 1, o: '' }))), i = 0, cach = true;
  for (; i < go.length; i++) { const z = chuanLV(go[i]); if (z === '' || (z === ' ' && cach)) continue; const T = []; for (const s of S) for (const [d, ch] of M.E[s.n].d) if (ch != null && chuanLV(ch) === z && !(z === ' ' && s.sp)) T.push({ n: d, sp: z === ' ' ? 1 : 0, o: s.o + ch }); if (!T.length) break; S = moLV(M, T); cach = z === ' '; }
  const xong = i === go.length && S.find(s => M.cuoi.has(s.n)), s0 = S[0];
  const tiep = s => { /* chữ kế tiếp trên đường ưu tiên */ for (const x of moLV(M, [s])) for (const [d, ch] of M.E[x.n].d) if (ch != null && chuanLV(ch) !== '' && !(chuanLV(ch) === ' ' && x.sp)) return { n: d, sp: chuanLV(ch) === ' ' ? 1 : 0, o: x.o + ch, ch }; };
  let con = 0; if (!cach) for (let s = tiep(s0); s && s.ch !== ' ' && s.ch !== '-'; s = tiep(s)) con++;
  return { den: i, sai: i < go.length, ra: s0.o, con, cho: xong || null, k: xong ? M.E[xong.n].k : -1, nua: S.some(tiep), goi: () => { const s = S.map(tiep).find(Boolean); if (!s) return ''; if (s.ch !== ' ') return s.ch; const t = tiep(s); return ' ' + (t ? t.ch : ''); } };
}
const cachLV = (c, k) => { const t = [], tim = n => n.forEach(x => { if (typeof x === 'string') return; if (!x.tat) { const v = [...new Set(x.l.map(l => dauLV(l).trim()))].filter(Boolean); if (v.length > 1) t.push(v.join(' / ')); else if (v.length && x.l.length > 1) t.push(`(${v[0]})`); } }); tim(mocLV(c).cay[k]); return { c: hoaLV(dauLV(mocLV(c).cay[k])), t }; };
const hoaLV = s => (s = s.trim().replace(/\s+([,.;:?])/g, '$1')).charAt(0).toUpperCase() + s.slice(1);
const locLV = () => { const f = get('cfg', 'lv') || {}; return ND.lv.cau.filter(c => (!f.n || (f.n === 'IELTS' || f.n === 'Điện' ? LVN.get(c.n)[2] === f.n : c.n === f.n)) && (!f.m || c.m === +f.m)); };
const locVL = () => { const f = get('cfg', 'vl') || {}; return ND.lv.vl.filter(c => (!f.n || c.n === f.n) && (!f.m || c.m === +f.m)); };
const tiepLV = (l, id) => { const i = l.findIndex(c => c.id === id), v = [...l.slice(i + 1), ...l.slice(0, Math.max(i, 0))]; return v.find(c => !get('done', c.id)) || v.find(c => get('done', c.id)?.b) || null; };
const ttLV = c => { const d = get('done', c.id); return d ? d.b ? 'đã xem đáp án' : d.g ? `đúng, gợi ý ${d.g} chữ` : 'tự viết đúng' : get('draft', c.id)?.w ? 'đang viết dở' : ''; };
const demLV = l => l.filter(c => get('done', c.id)).length;
const tabLV = k => { if (get('cfg', 'lvt')?.k !== k) put('cfg', 'lvt', { k }); return `<div class="tabs">${[['cau', 'Luyện câu'], ['lai', 'Viết lại câu']].map(t => `<a href="#viet-${t[0]}" class="${t[0] === k ? 'on' : ''}"${t[0] === k ? ' aria-current="page"' : ''}>${t[1]}</a>`).join('')}</div>`; };
/* mỗi lần chỉ hiện một câu: câu đang dở, không thì câu chưa làm kế tiếp */
const moCauLV = (l, n) => l.find(c => c.id === n && !get('done', n)) || tiepLV(l, n) || l.find(c => c.id === n) || l[0];
V['luyen-viet'] = () => V[get('cfg', 'lvt')?.k === 'lai' ? 'viet-lai' : 'viet-cau']();
V['viet-cau'] = () => veLV(moCauLV(locLV(), get('cfg', 'lvn')?.id), 'cau');
V['viet-lai'] = () => veLV(moCauLV(locVL(), get('cfg', 'vln')?.id), 'lai');
V['viet-task'] = () => V['viet-cau']();
const chonLV = (v, n, s) => `<option value="${v}"${String(s || '') === v ? ' selected' : ''}>${n}</option>`, deLV = t => `<div class="vanmau">${t.de}</div>${t.img ? `<div class="hinh"><img src="hinh/${t.img}" alt="Biểu đồ hoặc sơ đồ của đề"></div>` : ''}`;
/* Kiến thức cần có: hai bài hướng dẫn Task 1, Task 2; mỗi lần chỉ mở một mục */
const DHD = { 'Line graph': 'line', 'Bar chart': 'bar', 'Pie chart': 'pie', Table: 'table', Map: 'map', Process: 'process', 'Agree or disagree': 'opinion', 'Advantages outweigh disadvantages': 'advdis' };
const mucHD = t => { const id = `kt${t.task}-${DHD[t.dang] || 'khac'}`; return HD.get(id).m.find(m => m.id === id); };
function veHD(x, id) {
  main.classList.add('m-wr'); let nh = ''; const tt = m => get('done', m.id) ? '✓ đã đọc' : `${m.ph} phút`;
  main.innerHTML = `<section class="lv hd">${tabLV('task')}<p><a href="#viet-task">‹ Viết task</a></p><h1>Kiến thức cần có</h1><div class="hdc">${ND.lv.hd.map(y => `<a class="nut${y === x ? ' c' : ''}" href="#${y.id}"${y === x ? ' aria-current="page"' : ''}>${y.t}</a>`).join('')}</div><p class="mo">${x.gt}</p>
    ${x.m.map((m, i) => `${m.nh !== nh ? `<h2>${nh = m.nh}</h2>` : ''}<details name="hd" data-m="${m.id}"><summary><span>${m.t}</span><small class="mo">${tt(m)}</small></summary><div class="doc">${m.h}<p class="mo nho">Nguồn: ${m.ng}</p><p><button class="c">${x.m[i + 1] ? 'Đã đọc, mở mục tiếp' : 'Đã đọc xong'}</button></p></div></details>`).join('')}</section>`;
  const toi = d => d.scrollIntoView({ block: 'start', behavior: 'instant' }), ds = $$('.hd details', main);
  ds.forEach((d, i) => { $('summary', d).onclick = () => setTimeout(() => d.open && toi(d)); $('button', d).onclick = () => { put('done', x.m[i].id, { d: 1 }); $('small', d).textContent = tt(x.m[i]); d.open = false; const s = ds[i + 1]; if (s) { s.open = true; toi(s); $('summary', s).focus({ preventScroll: true }); } else { toi(d); $('summary', d).focus({ preventScroll: true }); } }; });
  const d = ds.find(d => d.dataset.m === id); if (d) { d.open = true; setTimeout(() => toi(d)); }
}
/* Loa của Luyện câu, Viết lại câu: file đọc sẵn, chỉnh tốc độ giữ nguyên cao độ, nhớ tốc độ đã chọn */
const AUL = tieng(), LOA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';
/* mo: nghe được ngay (Luyện câu, hình loa cạnh câu); Viết lại câu chỉ mở khi xong vì loa đọc đáp án */
function loaLV(c, mo) {
  const f = `audio/${c.id}.mp3`, hinh = mo, v = get('cfg', 'tocdo')?.v || 1;
  const e = h(`<div class="lvloa"><button type="button"${hinh ? ' class="c loa" title="Nghe câu tiếng Anh (Ctrl + dấu cách khi đang gõ)"' : ''}>${LOA}<span></span></button><label>Tốc độ<select>${[.5, .6, .75, .85, 1, 1.1, 1.25].map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${so(x)}×${x === .5 ? ' chậm nhất' : x === 1 ? ' bình thường' : x === 1.25 ? ' nhanh nhất' : ''}</option>`).join('')}</select></label><span class="mo"></span></div>`);
  const [b, tx, td, gc] = [$('button', e), $('button span', e), $('select', e), $(':scope>span', e)]; let luot = 0, cho = false, roi = false;
  const P = () => { b.disabled = !mo; gc.textContent = mo ? '' : 'Loa mở khi bạn viết xong câu'; const dang = !AUL.paused && !AUL.ended; if (hinh) { b.setAttribute('aria-label', cho ? 'Đang tải' : dang ? 'Dừng' : 'Nghe câu tiếng Anh'); b.classList.toggle('dang', cho || dang); } else tx.textContent = cho ? 'Đang tải' : dang ? 'Dừng' : roi ? 'Nghe lại' : 'Nghe câu tiếng Anh'; };
  const dung = () => { luot++; cho = false; AUL.pause(); P(); };
  const phat = async im => { if (!mo) return; const l = ++luot; cho = true; P(); try { const u = await nguon(f); if (l !== luot) return; AUL.src = u; AUL.defaultPlaybackRate = AUL.playbackRate = +td.value; await AUL.play(); roi = true; } catch (x) { if (l === luot) { if (x?.name !== 'NotAllowedError') kho.delete(f); if (!im) loiAudio(x); } } finally { if (l === luot) { cho = false; P(); } } };
  AUL.pause(); AUL.onplay = AUL.onpause = AUL.onended = P; khiRoi(() => { luot++; AUL.onplay = AUL.onpause = AUL.onended = null; AUL.pause(); });
  b.onclick = () => cho || (!AUL.paused && !AUL.ended) ? dung() : phat(); td.onchange = () => { AUL.playbackRate = +td.value; put('cfg', 'tocdo', { v: +td.value }); };
  P(); e.phat = phat; e.bat = () => { mo = true; P(); }; return e;
}
function veTask(t) {
  main.classList.add('m-wr'); if (get('cfg', 'ltn')?.id !== t.id) put('cfg', 'ltn', { id: t.id }); const x = demLV(t.cau), n = t.cau.length, d = get('draft', t.id + '-bai'), kt = moCauLV(t.cau, get('cfg', t.id)?.id), ng = ND.lv.ng[t.s];
  const hay = u => `${demLV(u.cau) === u.cau.length ? '✓ ' : ''}${u.dang}: ${u.t}`;
  main.innerHTML = `<section class="lv">${tabLV('task')}<h2 class="hdt">Kiến thức cần có</h2><div class="hdo">${ND.lv.hd.map(x => `<a href="#${x.id}"><b>${x.t}</b><span class="mo">${x.m.length} mục · đã đọc ${demLV(x.m)}</span></a>`).join('')}</div><h2 class="hdt">Luyện theo đề</h2><div class="lvloc"><label>Chọn đề<select id="lt-n">${[[1, 0], [2, 0], [1, 1], [2, 1]].map(([k, da]) => `<optgroup label="${da ? 'Đề đã thi 2026' : 'Đề trong các buổi học'}, Task ${k}">${ND.lv.tk.filter(u => u.task === k && !!u.ngay === !!da).map(u => chonLV(u.id, hay(u), t.id)).join('')}</optgroup>`).join('')}</select></label></div>
    <h1 class="dai">${t.t}</h1><p class="mo">Task ${t.task} · ${t.dang}${t.ngay ? ` · thi ngày ${t.ngay}` : ''}</p><p>Chưa quen dạng này? <a href="#${mucHD(t).id}">Đọc hướng dẫn: ${mucHD(t).t}</a></p>${deLV(t)}
    <p class="mo nho">${t.ngay ? `Đề do thí sinh ghi lại, có thể khác bản gốc vài chữ. Nguồn: <a href="${esc(ng[1])}" target="_blank" rel="noopener">${esc(ng[0])}</a>.${t.img ? ' Hình và số liệu được dựng lại gần đúng để luyện tập.' : ''}` : `Đề và bài mẫu tự soạn.`}</p>
    <div class="ltb"><div><h2>1. Tập từng câu</h2><p>Viết bài mẫu theo dàn ý, mỗi lần một câu. Đáp án mở dần theo chữ bạn gõ.</p><progress max="${n}" value="${x}" aria-label="Số câu đã xong"></progress><p class="hang"><a class="nut c" href="#${kt.id}">${x === n ? 'Tập lại' : x ? 'Tập tiếp' : 'Bắt đầu tập'}</a><span class="mo">${x}/${n} câu</span></p></div>
    <div><h2>2. Tự viết cả bài</h2><p>${t.task === 1 ? '20 phút, ít nhất 150 từ' : '40 phút, ít nhất 250 từ'}. Nộp xong mới hiện bài mẫu và bảng tự chấm.</p><p class="hang"><a class="nut" href="#${t.id}-bai">${d?.nop ? 'Xem lại bài đã nộp' : d?.w ? 'Viết tiếp' : 'Viết cả bài'}</a></p></div></div></section>`;
  $('#lt-n').onchange = e => location.hash = e.target.value;
}
function veLV(c, k = c.k) {
  main.classList.add('m-wr'); const T = c?.tk, cf = k === 'lai' ? 'vl' : 'lv', loc0 = k === 'lai' ? locVL : k === 'task' ? () => T.cau : locLV; let f = get('cfg', cf) || {}, l = loc0(); if (c && !l.includes(c)) { f = {}; put('cfg', cf, f); l = loc0(); }
  const x = demLV(l), nhom = k === 'lai' ? `<label>Cách đổi<select id="lv-n">${chonLV('', 'Tất cả', f.n)}${ND.lv.kt.map(n => chonLV(n[0], n[1], f.n)).join('')}</select></label>` : `<label>Nhóm câu<select id="lv-n">${chonLV('', 'Tất cả', f.n)}${['IELTS', 'Điện'].map(g => `<optgroup label="${g === 'Điện' ? 'Ngành điện' : 'IELTS'}">${chonLV(g, g === 'Điện' ? 'Cả ngành điện' : 'Cả IELTS', f.n)}${ND.lv.nh.filter(n => n[2] === g).map(n => chonLV(n[0], n[1], f.n)).join('')}</optgroup>`).join('')}</select></label>`,
    dau = `<section class="lv">${tabLV(k)}` + (T ? `<p><a href="#${T.id}">‹ ${T.t}</a></p><details class="tk"><summary>Xem lại đề và dàn ý</summary><div>${deLV(T)}<h3>Dàn ý</h3>${T.dany}</div></details>` : `<div class="hang lvloc">${nhom}<label>Mức<select id="lv-m">${chonLV('', 'Mọi mức', f.m)}${[1, 2, 3].map(m => chonLV(String(m), MUCDO[m], f.m)).join('')}</select></label></div>`),
    loc = () => { if (!T) $('#lv-n').onchange = $('#lv-m').onchange = () => { put('cfg', cf, { n: $('#lv-n').value, m: $('#lv-m').value }); if (location.hash === '#viet-' + k) ve(); else location.hash = 'viet-' + k; }; };
  if (!c) { main.innerHTML = dau + '<h1>Không có câu nào ở nhóm và mức này</h1><p>Chọn mức khác để viết tiếp.</p></section>'; loc(); return; }
  const i = l.indexOf(c), ke = (d, t) => l[i + d] ? `<a href="#${l[i + d].id}">${t}</a>` : `<span class="mo">${t}</span>`, nho = k === 'lai' ? 'vln' : T ? T.id : 'lvn'; if (get('cfg', nho)?.id !== c.id) put('cfg', nho, { id: c.id });
  const nn = T ? c.d : k === 'lai' ? `${KTL.get(c.n)[1]} · ${MUCDO[c.m]}` : `${LVN.get(c.n)[2] === 'Điện' ? 'Ngành điện · ' : ''}${LVN.get(c.n)[1]} · ${MUCDO[c.m]}`;
  main.innerHTML = dau + `<div class="lvdi">${ke(-1, '‹ Câu trước')}<b>Câu ${i + 1}/${l.length}</b>${ke(1, 'Câu sau ›')}</div><progress max="${l.length}" value="${x}" aria-label="Số câu đã xong"></progress>
    <p class="mo lvten"><span>${nn}</span><span id="lvx">đã xong ${x}/${l.length}</span></p>${k === 'lai' ? `<h1 class="dai" lang="en">${esc(c.g0)}</h1><p class="lvyc"><b>Yêu cầu:</b> ${esc(c.y)}</p><details class="tk"><summary>Xem nghĩa và cách đổi</summary><div><p>${esc(c.v)}</p><p>${esc(KTL.get(c.n)[2])}</p>${c.t ? `<p>${esc(c.t)}</p>` : ''}</div></details>` : T ? `<h1 class="dai">${c.v}</h1>` : `<div class="lvcau"><h1>${c.v}</h1><div id="lvloa"></div></div>`}${k === 'lai' ? '<div id="lvloa"></div>' : ''}
    ${c.t && k !== 'lai' ? `<details class="tk"><summary>Xem từ cần dùng</summary><div><ul>${c.t.split(';').map(x => `<li>${esc(x.trim())}</li>`).join('')}</ul></div></details>` : ''}
    <label for="lvo">Câu tiếng Anh của bạn</label><textarea id="lvo" rows="3" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
    <div class="lvda" aria-live="off"><b>Đáp án</b><p id="lvra"></p></div><p id="lvbao" role="status"></p>
    <div class="hang" id="lvnut"><button data-goi>Gợi ý 1 chữ</button><button data-bo>Xem đáp án</button><button class="c" data-xong hidden>Xong câu này</button></div><div id="lvkq"></div></section>`;
  loc(); const loa = T ? null : loaLV(c, k === 'cau'); if (loa) $('#lvloa').replaceWith(loa); const o = $('#lvo'), ra = $('#lvra'), tb = $('#lvbao'), nx = $('[data-xong]'), nb = $('[data-bo]'); let d = get('draft', c.id) || {}, g = d.g || 0, s = d.s || 0, truoc = false, hx, xong = false, hoi = 0; o.value = d.w || '';
  const luu = () => put('draft', c.id, { w: o.value, g, s });
  const ket = (bo, r) => {
    if (xong) return; xong = true; clearTimeout(hx); o.readOnly = true; $('#lvnut').hidden = true; tb.textContent = ''; $('.lvda').hidden = true; loa?.bat(); const viet = o.value.trim(); docLen(bo ? `Đáp án: ${c.g}` : 'Đúng rồi'); put('done', c.id, { d: 1, g, s, b: bo ? 1 : 0 }); del('draft', c.id); veNav();
    const kq = bo ? -1 : r.k, th = [...c.a.keys()].sort((a, b) => (b === kq) - (a === kq)), kt = tiepLV(l, c.id), ng = ND.lv.ng[c.s];
    const tiepNut = `<p>${kt ? `<a class="nut c" href="#${kt.id}">${get('done', kt.id) ? 'Viết lại câu đã xem đáp án' : 'Câu tiếp theo'}</a>` : T ? `Bạn đã tập xong cả bài mẫu. <a class="nut c" href="#${T.id}-bai">Tự viết cả bài</a>` : `Bạn đã viết xong cả ${l.length} câu ở phần này. Chọn nhóm khác ở trên để viết tiếp.`}</p>`;
    $('#lvkq').innerHTML = `<div class="gt ${bo ? 'ko' : 'ok'}"><b>${bo ? 'Đáp án đầy đủ' : 'Đúng rồi'}</b><p>${bo ? 'Câu này được đưa vào danh sách viết lại.' : `Câu của bạn khớp cách viết ${kq + 1} trong ${c.a.length} cách.${g ? ` Đã dùng gợi ý ${g} chữ.` : ''}${s ? ` Gõ lệch ${s} lần.` : ''}`}</p></div>
      ${tiepNut}<h2>Các cách viết</h2><ol class="lvc">${th.map(j => { const x = cachLV(c, j); return `<li${j === kq ? ' class="on"' : ''}><p lang="en"><b class="n">${j + 1}</b>${esc(j === kq ? hoaLV(viet) : x.c)}${j === kq ? ' <small>câu của bạn</small>' : ''}</p>${j === kq && chuanCau(viet) !== chuanCau(x.c) ? `<p lang="en">${esc(x.c)}</p>` : ''}${x.t.length ? `<p class="mo nho" lang="en">Thay được: ${x.t.map(esc).join('; ')}</p>` : ''}</li>`; }).join('')}</ol>
      <p class="mo nho">${k === 'cau' ? `Câu gốc: <span lang="en">${esc(c.g)}</span>${c.rg ? ' (đã rút gọn)' : ''}<br>Nguồn: <a href="${esc(ng[1])}" target="_blank" rel="noopener">${esc(ng[0])}</a>` : k === 'lai' ? `Câu gốc: <span lang="en">${esc(c.g0)}</span><br>Câu tự soạn.` : 'Câu trong bài mẫu tự soạn.'}</p>
      <div class="hang"><button data-lai>Viết lại câu này</button>${T && coGiong() ? '<button data-nghe>Nghe câu mẫu</button>' : ''}<button data-cham>Chép để nhờ Claude chấm</button></div>`;
    $('[data-lai]').onclick = () => { del('done', c.id); ve(); }; $('#lvx').textContent = `đã xong ${demLV(l)}/${l.length}`; $('.lv progress').value = demLV(l); const nn = $('[data-nghe]'); if (nn) nn.onclick = () => doc(c.g);
    $('[data-cham]').onclick = () => chep(`Chấm giúp mình câu ${k === 'lai' ? 'viết lại' : 'dịch'} này: đúng ngữ pháp và đủ ý chưa, sửa thế nào cho tự nhiên hơn?\n\n${k === 'lai' ? `CÂU GỐC: ${c.g0}\nYÊU CẦU: ${c.y}` : `TIẾNG VIỆT: ${c.v}`}\nCÂU CỦA MÌNH: ${viet}\nĐÁP ÁN THAM KHẢO: ${c.g}`);
  };
  const xem = moi => {
    clearTimeout(hx); const r = doiLV(c, o.value), v = o.value; const sai = r.sai;
    ra.innerHTML = r.ra ? `<span lang="en">${esc(hoaLV(r.ra) + (/\s$/.test(r.ra) ? ' ' : ''))}</span><i aria-label="còn ${r.con} chữ">${'_'.repeat(sai ? 0 : r.con)}</i>${sai ? `<mark class="xau">${esc(v.slice(r.den))}</mark>` : ''}` : sai ? `<mark class="xau">${esc(v)}</mark>` : '<span class="mo">Gõ chữ đầu tiên, đáp án sẽ mở theo.</span>';
    o.classList.toggle('xau', sai); if (sai && !truoc && moi) s++; truoc = sai;
    tb.textContent = sai ? /[ăâđêôơưà-ỹ]/i.test(v.slice(r.den)) ? 'Bàn phím đang gõ dấu tiếng Việt. Chuyển sang tiếng Anh rồi gõ lại phần màu đỏ.' : 'Phần màu đỏ chưa khớp cách viết nào. Xóa phần đỏ rồi gõ tiếp, hoặc bấm Gợi ý 1 chữ.' : r.cho && r.nua ? 'Câu này đã đủ. Bấm Xong câu này, hoặc viết tiếp nếu bạn còn ý.' : '';
    nx.hidden = !r.cho; if (moi) luu(); if (r.cho && moi && !r.nua) ket(false, r); return r;
  };
  o.oninput = e => { hoi = 0; nb.textContent = 'Xem đáp án'; if (!e.isComposing) xem(true); }; o.addEventListener('compositionend', () => xem(true));
  o.onkeydown = e => { if (k === 'cau' && e.ctrlKey && e.code === 'Space') { e.preventDefault(); if (!e.repeat) loa.phat(); return; } if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const r = doiLV(c, o.value); if (r.cho) ket(false, r); } };
  nx.onclick = () => { const r = doiLV(c, o.value); if (r.cho) ket(false, r); };
  $('[data-goi]').onclick = () => { const r = doiLV(c, o.value), t = r.goi(); if (!t) return; g++; o.value = o.value.slice(0, r.den) + (/\s$/.test(o.value.slice(0, r.den)) ? t.trimStart() : t); truoc = false; xem(true); if (!xong) { o.focus(); o.setSelectionRange(o.value.length, o.value.length); } };
  nb.onclick = () => { if (!hoi) { hoi = 1; nb.textContent = 'Bấm lần nữa để xem'; return; } ket(true); };
  const dx = get('done', c.id); if (dx && !o.value) tb.textContent = `Bạn đã làm câu này: ${ttLV(c)}. Viết lại để nhớ lâu hơn.`; else xem(false); if (!o.value) ra.innerHTML = '<span class="mo">Gõ chữ đầu tiên, đáp án sẽ mở theo.</span>'; const chuot = matchMedia('(hover:hover)').matches; if (chuot) o.focus({ preventScroll: true });
  if (k === 'cau') loa.addEventListener('click', e => { if (chuot && e.detail && !xong && e.target.closest('button')) o.focus({ preventScroll: true }); });
}
const chuanCau = t => [...t].map(chuanLV).join('').replace(/\s+/g, ' ').trim();

/* ---------- Cá nhân: Sổ tay, Nhật ký lỗi, Lộ trình cá nhân ---------- */
let cnt = 'lo-trinh-ca-nhan'; /* tab mở gần nhất, chỉ nhớ trong lần mở web này để không ghi thêm lên tài khoản */
const dauCN = (k, p = '') => {
  cnt = k; const n = Object.keys(S.loi).filter(x => get('loi', x) && !get('loi', x).ok).length;
  return `<div class="cnh"><h1>${esc(tenCN())}</h1><button data-doiten>Đổi tên mục</button></div><div class="tabs cnt">${CN.map(x => `<a href="#${x[0]}"${x[0] === k ? ' class="on" aria-current="page"' : ''}>${x[1]}${x[0] === 'nhat-ky-loi' && n ? ` (${n})` : ''}</a>`).join('')}</div>${p ? `<p class="mo doc">${p}</p>` : ''}`;
};
main.addEventListener('click', e => {
  if (!e.target.closest('[data-doiten]')) return; const c = $('.cnh'), f = h(`<form class="cnh"><label>Tên mục <input maxlength="24" value="${esc(tenCN())}" autocomplete="off"></label><button class="c">Lưu tên</button><button type="button" data-huy>Hủy</button></form>`), i = $('input', f);
  const ve2 = () => { $('h1', c).textContent = tenCN(); f.replaceWith(c); $('button', c).focus(); };
  c.replaceWith(f); i.focus(); i.select(); f.onsubmit = e => { e.preventDefault(); put('cfg', 'cn-ten', { v: i.value.trim() }); veNav(); ve2(); bao('Đã đổi tên mục'); }; $('[data-huy]', f).onclick = ve2; f.onkeydown = e => { if (e.key === 'Escape') ve2(); };
});
V['ca-nhan'] = () => V[cnt]();
/* Những gì đã học, gom theo ngày: [{ khoa: ngày, m: Map(id, { l, t, p, m }) }], ngày mới trước. Phần của một bài tập, câu luyện viết và thẻ từ gộp thành một dòng */
const BC = new Map(BUOI.flatMap(b => b.v.map(v => [v.l, { b, v }])));
function daHoc() {
  const N = new Map(), them = (t, id, f) => { if (!(t > 0)) return; const d = new Date(t), k = d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(); if (!N.has(k)) N.set(k, { t, m: new Map() }); const m = N.get(k).m, c = m.get(id); m.set(id, { ...c, ...f(c), n: (c?.n || 0) + 1 }); };
  const buoc = (id, x, them2 = '') => { const y = BC.get(id); return y ? { l: id, t: `${TENB[y.v.k]}: ${y.v.t}`, p: `Buổi ${y.b.so}${them2}`, m: MAUB[y.v.k] } : { l: id, t: x.t, p: (x.nhan || 'Bài học') + them2, m: x.m || 'nt' }; };
  for (const id of Object.keys(S.done)) {
    const d = get('done', id); if (!d || BTP.has(id)) continue;
    if (BU.has(id)) them(d.t, id, () => ({ l: id, t: `Xong ${tenBu(BU.get(id), 1)}: ${BU.get(id).t}`, p: 'Buổi học', m: 'tv', dau: 1 }));
    else if (LV.has(id)) them(d.t, '+lv', c => ({ l: 'luyen-viet', t: `Luyện viết ${(c?.n || 0) + 1} câu`, p: 'Luyện viết', m: 'wr' }));
    else if (HD.has(id)) them(d.t, id, () => ({ l: id, t: HD.get(id).m.find(m => m.id === id)?.t || HD.get(id).t, p: 'Kiến thức viết task', m: 'wr' }));
    else if (/-hinh$/.test(id) && TU.has(id.slice(0, -5))) them(d.t, '+hinh', c => ({ l: 'tu-vung', t: `Nhìn hình gõ ${(c?.n || 0) + 1} từ`, p: 'Từ vựng', m: 'tv' }));
    else { const x = BAI.get(id) || VIET.get(id) || NOI.get(id); if (x || BC.has(id)) them(d.t, id, () => buoc(id, { ...x, m: MAU[x?.tab] || (VIET.has(id) ? 'wr' : NOI.has(id) ? 'sp' : 'nt') })); }
  }
  for (const [id, { p, b }] of BTP) if (xongP(p)) them(Math.max(get('done', id)?.t || 0, get('score', id)?.t || 0), b.id, c => ({ l: b.id, t: b.t, p: `${BU.get(b.bu)?.kt ? tenBu(BU.get(b.bu)) : `Bài tập buổi ${BU.get(b.bu)?.so ?? ''}`}, ${(c?.n || 0) + 1}/${b.p.length} phần`, m: 'nt' }));
  for (const t of NP.values()) { const c = get('score', t.id + '-luyen'); if (c?.n) them(c.t, t.id, () => ({ l: t.id, t: `Luyện ngữ pháp: ${t.t}`, p: `Đúng ${+c.ok || 0}/${c.n} câu`, m: 'np' })); }
  for (const [id, x] of DE) { const c = get('score', id); if (c?.nop) them(c.t, id, () => ({ l: id, t: x.t, p: `Đúng ${+c.ok || 0}/${x.n} câu`, m: MAU[x.kn] })); }
  for (const id of Object.keys(S.tu)) { const x = VIET.get(id) || NOI.get(id), c = get('tu', id), l = c?.l?.at(-1); if (x && l) them(c.t, id, () => buoc(id, { t: x.t, nhan: VIET.has(id) ? 'Writing' : 'Speaking', m: VIET.has(id) ? 'wr' : 'sp' }, `, tự chấm ${so(+l.band || 0)}`)); }
  for (const id of Object.keys(S.srs)) if (get('srs', id) && OXT.has(id)) them(get('srs', id).t, '+tu', c => ({ l: 'tu-vung', t: `Ôn ${(c?.n || 0) + 1} thẻ từ`, p: 'Từ vựng', m: 'tv' }));
  return [...N].sort((a, b) => b[0] - a[0]).map(x => ({ t: x[1].t, l: [...x[1].m.values()].sort((a, b) => (b.dau || 0) - (a.dau || 0)) }));
}
V['lo-trinh-ca-nhan'] = () => {
  const i = get('cfg', 'cn') || {}, thi = get('cfg', 'thi')?.d || '', con = thi ? Math.ceil((new Date(thi + 'T00:00') - new Date()) / 864e5) : 0, N = daHoc(), b = buoiTiep(), vt = b && viecTiep(b), BAND = ['', 'Chưa biết', 'Mới bắt đầu', ...Array.from({ length: 13 }, (_, k) => so(2.5 + k / 2))], GIO = ['', '15 phút', '30 phút', '45 phút', '60 phút', '90 phút', 'Từ 2 tiếng'];
  const chon = (id, l, v) => `<select id="${id}">${[...new Set([...l, String(v || '')])].map(x => `<option value="${esc(x)}"${x === String(v || '') ? ' selected' : ''}>${esc(x) || 'Chưa chọn'}</option>`).join('')}</select>`;
  const tom = [i.hien && `hiện tại ${esc(i.hien)}`, i.muc && `mục tiêu ${esc(i.muc)}`, con > 0 && `còn ${con} ngày tới kỳ thi`, i.gio && `mỗi ngày ${esc(i.gio).toLowerCase()}`].filter(Boolean), trong = !tom.length;
  const kn = (t, k) => { const l = [...ND.bai.filter(b => b.tab === t).map(b => b.id), ...BUOI.flatMap(b => b.v.filter(v => v.k === k).map(v => v.l))]; return [l.filter(x => get('done', x)).length, l.length]; };
  const hg = [['Buổi học', 'lo-trinh', 'tv', BUOI.filter(b => get('done', b.id)).length, BUOI.length], ['Nền tảng', 'nen-tang', 'nt', ...dem('nen-tang')], ['Listening', 'listening', 'ls', ...kn('listening', 'l')], ['Reading', 'reading', 'rd', ...kn('reading', 'r')], ['Writing', 'writing', 'wr', ...kn('writing', 'w')], ['Speaking', 'speaking', 'sp', ...kn('speaking', 's')], ['Từ vựng', 'tu-vung', 'tv', daThuoc([...OXT.keys()]), OXT.size], ['Luyện viết', 'luyen-viet', 'wr', demLV(LVG), LVG.length], ['Bài tập về nhà', 'lo-trinh', 'nt', ND.bt.filter(x => demBT(x) === x.p.length).length, ND.bt.length]];
  main.innerHTML = dauCN('lo-trinh-ca-nhan') + `<div class="cn"><details class="cni"${trong ? ' open' : ''}><summary><span><b id="cn-t">${esc(i.ten || TENGOC)}</b><small>${trong ? 'Điền vài dòng để web nhớ mục tiêu của bạn' : tom.join(' · ')}</small></span><span class="sua">Thông tin của tôi</span></summary><div class="cnf"><label>Tên<input id="cn-ten" maxlength="40" value="${esc(i.ten || TENGOC)}" autocomplete="off"></label><label>Trình độ hiện tại${chon('cn-hien', BAND, i.hien)}</label><label>Band mục tiêu${chon('cn-muc', ['', ...BAND.slice(5)], i.muc)}</label><label>Ngày thi<input type="date" id="cn-thi" value="${esc(thi)}"></label><label>Mỗi ngày học${chon('cn-gio', GIO, i.gio)}</label><label class="r">Ghi chú về mục tiêu<textarea id="cn-gc" rows="3" maxlength="1000">${esc(i.gc || '')}</textarea></label><p class="mo nho r">Tự lưu cùng tiến độ, chỉ bạn thấy.</p></div></details>
    ${b ? `<p class="o hang day"><span>Tiếp theo: <b>Buổi ${b.so}: ${b.t}</b></span><a class="nut c" href="#${vt ? vt.l : b.id}">Học tiếp</a></p>` : ''}
    <h2>Đã học tới đâu</h2><div class="cnv">${hg.map(([t, l, m, x, n]) => `<a href="#${l}" class="m-${m}"><b>${t}</b><i><u style="width:${n ? x / n * 100 : 0}%"></u></i><span>${x}/${n}</span></a>`).join('')}</div>
    <h2>Các bài đã học</h2>${N.length ? `<p class="mo">Bạn đã học ${N.length} ngày. Bấm vào một ngày để xem các bài.</p><div id="cn-n"></div><button id="cn-them" hidden>Xem các ngày trước</button>` : '<div class="o doc"><h3>Chưa có bài nào</h3><p>Học xong một bài, web tự ghi vào đây theo từng ngày.</p></div>'}</div>`;
  if (N.length) { let da = 0; const o = $('#cn-n'), n = $('#cn-them'), hien = () => { N.slice(da, da + 7).forEach((x, j) => o.append(h(`<details${da + j ? '' : ' open'}><summary>${thuNgay(x.t)}<span class="mo">${x.l.length} mục</span></summary><ul class="cnd">${x.l.map(y => `<li class="m-${y.m}${y.dau ? ' dau' : ''}"><a href="#${y.l}"><i>${ic(y.m)}</i><span>${y.t}</span><small>${y.p}</small></a></li>`).join('')}</ul></details>`))); da += 7; n.hidden = da >= N.length; }; hien(); n.onclick = () => { const c = o.children.length; hien(); $('summary', o.children[c]).focus(); }; }
  let hen; const luu = () => { clearTimeout(hen); const v = { ten: $('#cn-ten').value.trim(), hien: $('#cn-hien').value, muc: $('#cn-muc').value, gio: $('#cn-gio').value, gc: $('#cn-gc').value }, c = get('cfg', 'cn') || {}; if (v.ten === TENGOC) v.ten = ''; if (Object.keys(v).some(k => v[k] !== String(c[k] || ''))) put('cfg', 'cn', v); if ($('#cn-thi').value !== (get('cfg', 'thi')?.d || '')) put('cfg', 'thi', { d: $('#cn-thi').value }); veTen(); $('#cn-t').textContent = v.ten || TENGOC; };
  $('.cnf').oninput = () => { clearTimeout(hen); hen = setTimeout(luu, 500); }; khiLuu(luu);
};
const thuNgay = t => { const s = new Date(t).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' }), d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return `<b>${d === 0 ? 'Hôm nay' : d === 1 ? 'Hôm qua' : s[0].toUpperCase() + s.slice(1)}</b>`; };

/* ---------- Tìm kiếm ---------- */
const bo = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[’‘´`]/g, "'").replace(/\s+/g, ' ').toLowerCase();
let cm; const chiMuc = () => cm ||= [...BUOI.map(b => ({ l: b.id, t: `Buổi ${b.so}: ${b.t}`, p: b.c.t, k: bo(`buoi ${b.so}: ${b.t}`), g: bo(`buoi ${b.so}`) })), ...[...TU.values()].map(w => ({ l: '', w, t: w.w, p: w.i ? `${w.i} · ${w.n}` : w.n, k: bo(w.w + ' ' + w.n + ' ' + w.c), g: bo(w.w) })), ...ND.tv.cd.map(c => ({ l: c.id, t: c.t, p: 'Chủ đề từ vựng', k: bo(c.t), g: bo(c.t) })), ...ND.bt.map(b => ({ l: b.id, t: b.t, p: BU.get(b.bu)?.kt ? tenBu(BU.get(b.bu)) : `Bài tập về nhà, buổi ${BU.get(b.bu)?.so ?? ''}`, k: bo(b.t + ' ' + b.p.map(p => p.t).join(' ')), g: bo(b.t) })), ...ND.lv.cau.map(c => ({ l: c.id, t: c.v, p: 'Câu luyện viết', k: bo(c.v + ' ' + c.t), g: bo(c.v) })), ...ND.lv.tk.map(t => ({ l: t.id, t: t.t, p: `Viết task ${t.task} · ${t.dang}`, k: bo(t.t + ' ' + t.dang + ' ' + tho(t.de)), g: bo(t.t) })), ...[...NP.values()].map(t => ({ l: t.id, t: t.t, p: 'Ngữ pháp', k: bo('ngu phap ' + t.t + ' ' + t.d + ' ' + t.k.map(x => x.join(' ')).join(' ')), g: bo(t.t) })), ...CN.map(x => ({ l: x[0], t: x[1], p: 'Mục cá nhân', k: bo('ca nhan ' + x[1]), g: bo(x[1]) })), { l: 'viet-cau', t: 'Luyện câu', p: 'Dịch câu tiếng Việt sang tiếng Anh', k: 'luyen viet dich cau', g: 'luyen cau' }, { l: 'viet-lai', t: 'Viết lại câu', p: 'Luyện viết', k: 'viet lai cau paraphrase', g: 'viet lai cau' }, ...ND.bai.map(b => ({ l: b.id, t: b.t, p: 'Bài học', k: bo(b.t + ' ' + tho(b.h)), g: bo(b.t) })), ...KT.map(b => ({ l: b.id, t: tenBu(b), p: '35 câu, đúng 70% thì lên band', k: bo('bai kiem tra cuoi band ' + b.c.bd), g: bo(tenBu(b)) })), ...DSA.map(d => ({ l: 'de' + d, t: `Đề IELTS ${d}`, p: 'Thi như thật, tự quy ra band', k: bo(`de ielts ${d} thi nhu that`), g: bo(`de ielts ${d}`) })), ...[...ND.de, ...ND.viet, ...ND.noi].map(s => ({ l: s.id, t: s.t, p: 'Bài luyện', k: bo(s.t + ' ' + (s.dang || '')), g: bo(s.t) })), ...K.tn.map(t => ({ l: 'thuat-ngu', t: t.w, p: tho(t.n), k: bo(t.w + ' ' + tho(t.n)), g: bo(t.w) }))];
let napHet = 0; const o = $('#tim'), kq = $('#kq'); o.oninput = () => { const f = bo(o.value.trim()); if (f.length < 2) { kq.hidden = true; return; } if (napHet < 2) { if (!napHet) { napHet = 1; Promise.all(OX.b.map(x => napOX(x[0]))).then(() => { napHet = 2; if (document.activeElement === o) o.oninput(); }, () => napHet = 0); } } const r = chiMuc().filter(x => x.k.includes(f)).sort((a, b) => ((b.g === f) - (a.g === f)) || (b.g.startsWith(f) - a.g.startsWith(f)) || (b.g.includes(f) - a.g.includes(f))).slice(0, 14); kq.innerHTML = r.length ? r.map((x, i) => `<a href="#${x.l || x.w.cd}" data-i="${i}">${x.t}<small>${x.p}</small></a>`).join('') : '<p style="padding:8px 12px">Không thấy kết quả. Thử từ ngắn hơn.</p>'; kq.hidden = false; clearTimeout(o._t); o._t = setTimeout(() => docLen(r.length ? `${r.length} kết quả` : 'Không thấy kết quả'), 700); $$('a', kq).forEach((a, i) => a.onclick = () => { kq.hidden = true; if (r[i].w) { docTu(r[i].w); const w = r[i].w; setTimeout(() => { const f = $('#loc'); if (f) { f.value = w.w; f.oninput(); f.scrollIntoView({ block: 'center' }); } }, 60); } }); };
o.onkeydown = e => { if (e.key === 'Escape') { kq.hidden = true; } if (e.key === 'Enter') $('a', kq)?.click(); }; { const T = $('.tim'); T.addEventListener('keydown', e => { if (e.key === 'Escape' && !kq.hidden) { kq.hidden = true; o.focus(); } }); T.addEventListener('focusout', e => { if (e.relatedTarget && !T.contains(e.relatedTarget)) kq.hidden = true; }); } document.addEventListener('click', e => { if (!e.target.closest('.tim')) kq.hidden = true; });
const boot = d => { if (d?.S) gop(d.S, 'db'); ve(); }; window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
