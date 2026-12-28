/* Màn nhập mật khẩu gia đình. Mật khẩu không rời trình duyệt: từ nó tính ra khóa, khóa đúng mới mở được bài. */
(async () => {
  const main = document.querySelector('#main'), KT = window.IELTS_KT, hex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
  const db = (che, f) => new Promise((ok, ko) => { const r = indexedDB.open('ielts-nha', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => ko(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('k', che), g = f(t.objectStore('k')); t.oncomplete = () => { d.close(); ok(g.result); }; t.onerror = () => ko(t.error); }; });
  const dung = async b => { try { const a = await crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']), d = hex(KT.thu); await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, a, d.slice(12)); return true; } catch { return false; } };
  const nap = f => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = ko; document.body.append(s); });
  const hong = t => { main.innerHTML = `<section class="dn" role="alert"><h1>Chưa mở được web</h1><p>${t}</p><div class="hang"><button class="c">Tải lại</button></div></section>`; main.querySelector('button').onclick = () => location.reload(); };
  if (!('serviceWorker' in navigator) || !window.crypto?.subtle) return hong('Trình duyệt này không mở được bài đã khóa. Hãy dùng Chrome, Edge hoặc Safari bản mới, và không mở trong cửa sổ ẩn danh.');
  const vao = async () => {
    main.innerHTML = '<p class="tai" role="status">Đang mở web…</p>';
    try {
      await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise((ok, ko) => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ko, 4000); });
      await new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; setTimeout(ok, 1500); navigator.serviceWorker.controller.postMessage('khoa-moi', [c.port2]); });
      sessionStorage.removeItem('ielts-nha-lai');
    } catch { if (!sessionStorage.getItem('ielts-nha-lai')) { sessionStorage.setItem('ielts-nha-lai', '1'); return location.reload(); } sessionStorage.removeItem('ielts-nha-lai'); return hong('Kiểm tra mạng rồi thử lại. Nếu đang dùng cửa sổ ẩn danh, hãy mở bằng cửa sổ thường.'); }
    try { await nap('../cau-hinh.js'); await nap('../dang-nhap.js'); } catch { hong('Kiểm tra mạng rồi thử lại.'); }
  };
  let b; try { b = await db('readonly', s => s.get('k')); } catch { return hong('Trình duyệt đang chặn lưu dữ liệu. Nếu đang dùng cửa sổ ẩn danh, hãy mở bằng cửa sổ thường.'); }
  if (b && await dung(b)) return vao();
  main.innerHTML = '<section class="dn"><h1>Web học của gia đình</h1><p>Nhập mật khẩu để mở bài học. Mỗi máy chỉ cần nhập một lần.</p><form><label for="mk"><b>Mật khẩu</b></label><div class="hang"><input id="mk" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" size="22" required><button class="c">Mở web</button></div><p class="loi" role="alert"></p></form><p class="mo nho">Chưa có mật khẩu thì hỏi người đã gửi link này cho bạn.</p></section>';
  main.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const o = main.querySelector('#mk'), n = main.querySelector('button'), l = main.querySelector('.loi'), x = o.value.toLowerCase().replace(/[^a-z0-9]/g, ''); n.disabled = true; n.textContent = 'Đang mở…'; l.textContent = '';
    const g = await crypto.subtle.importKey('raw', new TextEncoder().encode(x), 'PBKDF2', false, ['deriveBits']), k = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hex(KT.muoi), iterations: KT.vong }, g, 256);
    if (!await dung(k)) { l.textContent = 'Mật khẩu chưa đúng. Kiểm tra lại từng chữ rồi thử lại.'; n.disabled = false; n.textContent = 'Mở web'; o.focus(); return; }
    try { await db('readwrite', s => s.put(k, 'k')); } catch { return hong('Trình duyệt đang chặn lưu dữ liệu. Nếu đang dùng cửa sổ ẩn danh, hãy mở bằng cửa sổ thường.'); }
    vao();
  };
  main.querySelector('#mk').focus();
})();
