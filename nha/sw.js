/* Mở khóa bài học ngay trong trình duyệt. File trên mạng đều đã mã hóa; không có mật khẩu thì không đọc được. */
const GOC = new URL('./', location.href).pathname, KHOA = /^(app\.js|(noi-dung|audio|hinh)\/.+)$/;
const KIEU = { js: 'text/javascript;charset=utf-8', mp3: 'audio/mp4', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
let k;
const doc = () => new Promise((ok, ko) => { const r = indexedDB.open('ielts-nha', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = ko; r.onsuccess = () => { const d = r.result, g = d.transaction('k').objectStore('k').get('k'); g.onsuccess = () => { d.close(); ok(g.result); }; g.onerror = ko; }; });
const khoa = async () => { if (k) return k; const b = await doc(); if (!b) return; return k = { b, a: await crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']) }; };
const ten = async (b, p) => { const x = new TextEncoder().encode(p), t = new Uint8Array(32 + x.length); t.set(new Uint8Array(b)); t.set(x, 32); return [...new Uint8Array(await crypto.subtle.digest('SHA-256', t))].slice(0, 16).map(v => v.toString(16).padStart(2, '0')).join(''); };
async function mo(p) {
  const c = await khoa(); if (!c) return new Response('', { status: 401 });
  const r = await fetch(`${GOC}k/${await ten(c.b, p)}.bin`); if (!r.ok) return new Response('', { status: r.status });
  try { const d = await r.arrayBuffer(); return new Response(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, c.a, d.slice(12)), { headers: { 'content-type': KIEU[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' } }); }
  catch { k = null; return new Response('', { status: 403 }); }
}
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim())); addEventListener('message', e => { if (e.data === 'khoa-moi') { k = null; e.ports[0]?.postMessage(1); } });
addEventListener('fetch', e => { const u = new URL(e.request.url); if (u.origin !== location.origin || !u.pathname.startsWith(GOC)) return; const p = decodeURIComponent(u.pathname.slice(GOC.length)); if (KHOA.test(p)) e.respondWith(mo(p).catch(() => Response.error())); });
