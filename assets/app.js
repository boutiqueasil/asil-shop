/* ==========================================================================
   Boutique Asil — store app
   Single page: sections, search, category filter, cart, WhatsApp order,
   product overlay with photo gallery + lightbox.
   Data comes from data.json (products are never hard-coded here).
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- config */
  const WA_NUMBER = '201019383063';
  const DELIVERY_FEE = 40;
  const ALL = 'الكل';
  const egp = n => n.toLocaleString('ar-EG');

  /* Curation — safe to edit.
     FEATURED: product ids or codes for the "مختارات" row.
     BEST_SELLERS: codes of the products that actually sell best; the
     "الأكثر مبيعًا" section stays hidden while this list is empty. */
  const FEATURED = ['box4', '011', '013', '163'];
  const NEW_COUNT = 8;
  const OFFERS_COUNT = 8;
  const BEST_SELLERS = [];

  /* ----------------------------------------------------------------- state */
  let PRODUCTS = [];
  let CATEGORIES = [];
  const catCounts = {};
  const sel = {};
  let cart = {};
  let cat = ALL;
  let q = '';
  let IMGV = '';
  let pdpP = null;
  let lbList = [];
  let lbIndex = 0;

  try { cart = JSON.parse(localStorage.getItem('asil-cart-v1') || '{}') || {}; } catch (e) { cart = {}; }

  /* ----------------------------------------------------------- product api */
  const pid = p => p.id || p.code;
  const keyOf = (p, vi) => (vi > 0 ? pid(p) + '~' + vi : pid(p));
  const priceOf = (p, vi) => (p.unpriced ? 0 : (p.variants ? (p.variants[vi].sale || 0) : p.sale));
  const askOf = (p, vi) => !!(p.unpriced || (p.variants && p.variants[vi] && p.variants[vi].ask));
  const sizeOf = (p, vi) => (p.variants ? p.variants[vi].label : p.size);
  const isOut = (p, vi) => !!(p.out || (p.variants && p.variants[vi] && p.variants[vi].out));
  const DEVICES = new Set(['029', '035', '091', '094', '095', '113', '194']);

  function cartItems() {
    const out = [];
    PRODUCTS.forEach(p => {
      const n = p.variants ? p.variants.length : 1;
      for (let vi = 0; vi < n; vi++) {
        const key = keyOf(p, vi);
        const qty = cart[key] || 0;
        if (qty > 0 && !askOf(p, vi) && !isOut(p, vi)) {
          out.push({ p, vi, key, qty, price: priceOf(p, vi), size: sizeOf(p, vi) });
        }
      }
    });
    return out;
  }
  const cartCount = () => cartItems().reduce((s, i) => s + i.qty, 0);
  const cartTotal = () => cartItems().reduce((s, i) => s + i.qty * i.price, 0);

  function wasOf(p, vi) {
    if (askOf(p, vi) || isOut(p, vi) || p.nowas) return null;
    const pr = priceOf(p, vi);
    if (p.was && !p.variants) return { was: p.was, pct: Math.round((1 - pr / p.was) * 100) };
    const k = p.cat === 'عطور وبادي سبلاش' ? 1.30 : (DEVICES.has(p.code) ? 1.22 : 1.15);
    const was = Math.round(pr * k / 5) * 5;
    return { was, pct: Math.round((1 - pr / was) * 100) };
  }

  function priceHtml(p, vi) {
    if (askOf(p, vi)) return '<div class="pcard-price ask">السعر عند الطلب</div>';
    if (isOut(p, vi)) return '<div class="pcard-price ask">غير متوفر حاليًا</div>';
    const w = wasOf(p, vi);
    return '<div class="pcard-price">'
      + '<span class="now"><bdi>' + egp(priceOf(p, vi)) + '</bdi> جنيه</span>'
      + (w ? '<span class="wasline"><s><bdi>' + egp(w.was) + '</bdi></s> <em>خصم ' + egp(w.pct) + '٪</em></span>' : '')
      + '</div>';
  }

  function saveCart() {
    try { localStorage.setItem('asil-cart-v1', JSON.stringify(cart)); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------ analytics */
  const gcq = [];
  function gc(path, title) {
    const ev = { path: path, title: title || path, event: true };
    try { if (window.goatcounter && window.goatcounter.count) { window.goatcounter.count(ev); return; } } catch (e) { /* ignore */ }
    if (gcq.length < 50) gcq.push(ev);
  }
  function gcFlush() {
    if (!(window.goatcounter && window.goatcounter.count)) return false;
    while (gcq.length) {
      const ev = gcq.shift();
      try { window.goatcounter.count(ev); } catch (e) { gcq.length = 0; break; }
    }
    return true;
  }
  (function () {
    let n = 0;
    const t = setInterval(function () { if (gcFlush() || ++n > 40) clearInterval(t); }, 250);
    window.addEventListener('load', gcFlush);
    window.addEventListener('pagehide', gcFlush);
  })();

  /* ------------------------------------------------------------------ cart */
  function add(key) {
    const parts = String(key).split('~');
    const vi = parts[1] ? Number(parts[1]) : 0;
    const p0 = PRODUCTS.find(x => String(pid(x)) === parts[0]);
    if (p0 && (isOut(p0, vi) || askOf(p0, vi))) return;
    gc('add-to-cart/' + parts[0]);
    cart[key] = (cart[key] || 0) + 1;
    saveCart();
    renderGrid();
    renderCartBar();
  }

  function setQty(key, qty) {
    if (qty <= 0) delete cart[key]; else cart[key] = qty;
    saveCart();
    renderCart();
    renderGrid();
    renderCartBar();
  }

  /* -------------------------------------------------------------- photos */
  const vq = () => (IMGV ? '?v=' + IMGV : '');
  const photoList = p => Array.from({ length: p.n || 0 }, (_, i) => (i === 0 ? (p.ph || p.code) : (p.ph || p.code) + '_' + (i + 1)));

  function buildGallery(p, big) {
    const ids = photoList(p);
    const full = ids.map(i => 'full/' + i + '.jpg' + vq());
    const wrap = document.createElement('div');
    wrap.className = 'gwrap';
    const track = document.createElement('div');
    track.className = 'gtrack';
    ids.forEach((id, i) => {
      const im = document.createElement('img');
      im.className = 'thumb';
      im.alt = p.name;
      im.decoding = 'async';
      im.loading = (i === 0 && big) ? 'eager' : 'lazy';
      im.src = (big ? 'full/' : 'img/') + id + '.jpg' + vq();
      if (big) im.onclick = () => openLightbox(full, i);
      track.appendChild(im);
    });
    wrap.appendChild(track);
    if (ids.length > 1) {
      const dots = document.createElement('div');
      dots.className = 'gdots';
      ids.forEach((_, i) => {
        const d = document.createElement('span');
        if (i === 0) d.className = 'on';
        dots.appendChild(d);
      });
      const arrow = (cls, txt, dir, label) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'garrow ' + cls;
        b.textContent = txt;
        b.setAttribute('aria-label', label);
        b.onclick = e => {
          e.stopPropagation();
          const rtl = getComputedStyle(track).direction === 'rtl';
          track.scrollBy({ left: dir * (rtl ? -1 : 1) * track.clientWidth, behavior: 'smooth' });
        };
        return b;
      };
      const rtl0 = getComputedStyle(document.body).direction === 'rtl';
      wrap.appendChild(arrow('gprev', rtl0 ? '›' : '‹', -1, 'الصورة السابقة'));
      wrap.appendChild(arrow('gnext', rtl0 ? '‹' : '›', 1, 'الصورة التالية'));
      wrap.appendChild(dots);
      track.addEventListener('scroll', () => {
        const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        Array.prototype.forEach.call(dots.children, (d, k) => { d.className = k === i ? 'on' : ''; });
      }, { passive: true });
    }
    return wrap;
  }

  /* --------------------------------------------------------------- cards */
  function card(p) {
    const vi = p.variants ? (sel[pid(p)] || 0) : 0;
    const inCart = cart[keyOf(p, vi)] || 0;
    const el = document.createElement('article');
    el.className = 'pcard';

    const imgBox = document.createElement('div');
    imgBox.className = 'pcard-img';
    imgBox.onclick = () => openPdp(p);
    if (p.img) {
      const im = document.createElement('img');
      im.alt = p.name;
      im.loading = 'lazy';
      im.decoding = 'async';
      im.width = 600; im.height = 600;
      im.src = p.img + vq();
      imgBox.appendChild(im);
    }
    if (p.code && !p.nocode) {
      const tag = document.createElement('span');
      tag.className = 'pcard-tag';
      tag.textContent = 'كود ' + p.code;
      imgBox.appendChild(tag);
    }
    el.appendChild(imgBox);

    const name = document.createElement('div');
    name.className = 'pcard-name';
    name.textContent = p.name;
    name.onclick = () => openPdp(p);
    el.appendChild(name);

    const meta = document.createElement('div');
    meta.className = 'pcard-meta';
    meta.textContent = p.nocode ? 'بوكس هدية' : (p.variants ? '' : (p.size || ''));
    el.appendChild(meta);

    if (p.variants) {
      const box = document.createElement('div');
      box.className = 'pcard-sizes';
      const sc = document.createElement('select');
      sc.setAttribute('aria-label', 'اختاري الحجم');
      p.variants.forEach((v, i) => {
        const o = document.createElement('option');
        o.value = i;
        o.textContent = v.out ? v.label + ' - غير متوفر'
          : (v.ask ? v.label + ' - السعر عند الطلب' : v.label + ' - ' + egp(v.sale) + ' جنيه');
        if (i === vi) o.selected = true;
        sc.appendChild(o);
      });
      sc.onchange = () => { sel[pid(p)] = Number(sc.value); renderGrid(); };
      box.appendChild(sc);
      el.appendChild(box);
    }

    const price = document.createElement('div');
    price.innerHTML = priceHtml(p, vi);
    el.appendChild(price);

    if (askOf(p, vi)) {
      const a = document.createElement('a');
      a.className = 'btn pcard-btn';
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = 'السعر عند الطلب';
      a.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(
        'أهلا، عايزة أعرف سعر كود ' + p.code + ' - ' + p.name + (sizeOf(p, vi) ? ' - ' + sizeOf(p, vi) : ''));
      el.appendChild(a);
      return el;
    }
    if (isOut(p, vi)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn pcard-btn';
      b.disabled = true;
      b.textContent = 'غير متوفر حاليًا';
      el.appendChild(b);
      return el;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn pcard-btn' + (inCart > 0 ? ' in' : '');
    btn.textContent = inCart > 0 ? 'في السلة (' + egp(inCart) + ') +' : 'أضف للسلة';
    btn.onclick = () => add(keyOf(p, vi));
    el.appendChild(btn);
    return el;
  }

  function fillRow(id, list) {
    const row = document.getElementById(id);
    const section = row.closest('section');
    if (!list.length) { if (section) section.hidden = true; return; }
    if (section) section.hidden = false;
    row.innerHTML = '';
    list.forEach(p => row.appendChild(card(p)));
  }

  /* ------------------------------------------------------------ sections */
  function renderPicked() {
    const list = FEATURED.map(id => PRODUCTS.find(p => pid(p) === id || p.code === id)).filter(Boolean);
    fillRow('pickedRow', list);
  }

  function renderNew() {
    const coded = PRODUCTS.filter(p => p.code && /^\d+$/.test(p.code));
    coded.sort((a, b) => Number(b.code) - Number(a.code));
    fillRow('newRow', coded.slice(0, NEW_COUNT));
  }

  function renderOffers() {
    const list = PRODUCTS
      .filter(p => !p.variants && wasOf(p, 0))
      .map(p => ({ p, pct: wasOf(p, 0).pct }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, OFFERS_COUNT)
      .map(x => x.p);
    fillRow('offersRow', list);
  }

  function renderBest() {
    const list = BEST_SELLERS.map(id => PRODUCTS.find(p => pid(p) === id || p.code === id)).filter(Boolean);
    fillRow('bestRow', list);
  }

  function renderCats() {
    const grid = document.getElementById('catGrid');
    grid.innerHTML = '';
    CATEGORIES.forEach(c => {
      const first = PRODUCTS.find(p => p.cat === c && p.img);
      const a = document.createElement('a');
      a.className = 'caticon';
      a.href = '#shop';
      a.setAttribute('aria-label', c);

      const th = document.createElement('span');
      th.className = 'caticon-th';
      if (first) {
        const im = document.createElement('img');
        im.src = first.img + vq();
        im.alt = '';
        im.width = 120; im.height = 120;
        im.loading = 'lazy'; im.decoding = 'async';
        th.appendChild(im);
      }
      const b = document.createElement('b');
      b.textContent = c;
      const n = document.createElement('span');
      n.className = 'caticon-n';
      n.textContent = egp(catCounts[c] || 0) + ' منتج';

      a.appendChild(th); a.appendChild(b); a.appendChild(n);
      a.onclick = e => {
        e.preventDefault();
        pickCategory(c);
      };
      grid.appendChild(a);
    });
  }

  function pickCategory(c) {
    cat = c;
    q = '';
    document.getElementById('search').value = '';
    renderChips();
    renderGrid();
    document.getElementById('shop').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderChips() {
    const el = document.getElementById('chips');
    el.innerHTML = '';
    [ALL].concat(CATEGORIES).forEach(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (cat === c ? ' on' : '');
      b.innerHTML = '<span></span><i></i>';
      b.querySelector('span').textContent = c;
      b.querySelector('i').textContent = egp(c === ALL ? PRODUCTS.length : (catCounts[c] || 0));
      b.onclick = () => { cat = c; renderChips(); renderGrid(); };
      el.appendChild(b);
    });
  }

  function filtered() {
    const query = q.trim().toLowerCase();
    return PRODUCTS.filter(p =>
      (cat === ALL || p.cat === cat) &&
      (query === '' ||
        p.name.toLowerCase().indexOf(query) !== -1 ||
        (p.ar || '').indexOf(query) !== -1 ||
        (p.code || '').indexOf(query) !== -1));
  }

  function renderGrid() {
    const list = filtered();
    const grid = document.getElementById('grid');
    const emptyBox = document.getElementById('emptyBox');
    const count = document.getElementById('shopCount');

    count.textContent = (cat === ALL && !q.trim())
      ? egp(PRODUCTS.length) + ' منتج · ' + egp(CATEGORIES.length) + ' قسم'
      : egp(list.length) + ' منتج' + (cat !== ALL ? ' في ' + cat : '') + (q.trim() ? ' لـ «' + q.trim() + '»' : '');

    if (!list.length) {
      grid.innerHTML = '';
      emptyBox.hidden = false;
      document.getElementById('emptyText').textContent = 'مفيش منتجات مطابقة لـ «' + q.trim() + '».';
      return;
    }
    emptyBox.hidden = true;
    grid.innerHTML = '';
    const CHUNK = 24;
    let i = 0;
    (function step() {
      const frag = document.createDocumentFragment();
      const end = Math.min(i + CHUNK, list.length);
      for (; i < end; i++) frag.appendChild(card(list[i]));
      grid.appendChild(frag);
      if (i < list.length) setTimeout(step, 0);
    })();
  }

  function renderIndex() {
    const ul = document.getElementById('indexList');
    ul.innerHTML = '';
    PRODUCTS.forEach(p => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#p=' + encodeURIComponent(pid(p));
      a.textContent = p.name + (p.code ? ' — كود ' + p.code : ' — بوكس');
      li.appendChild(a);
      ul.appendChild(li);
    });
    document.getElementById('idxCount').textContent = egp(PRODUCTS.length) + ' منتج';
  }

  /* ---------------------------------------------------------------- cart */
  function renderCartBar() {
    const n = cartCount();
    const t = cartTotal();
    const bar = document.getElementById('cartbar');
    const info = document.getElementById('cartInfo');
    document.getElementById('cartCount').textContent = egp(n);
    if (n === 0) {
      bar.hidden = true;
      info.textContent = '';
      return;
    }
    bar.hidden = false;
    info.innerHTML = 'السلة: <b>' + egp(n) + '</b> منتج · <b>' + egp(t) + '</b> جنيه + ' + egp(DELIVERY_FEE) + ' توصيل';
  }

  function renderCart() {
    const body = document.getElementById('cartBody');
    const n = cartCount();
    const t = cartTotal();
    body.innerHTML = '';

    if (n === 0) {
      body.innerHTML = '<p class="empty-cart">السلة فاضية لسه. ضيفي منتجات الأول وبعدين ارجعي هنا.</p>';
      return;
    }

    const lines = document.createElement('div');
    cartItems().forEach(item => {
      const row = document.createElement('div');
      row.className = 'line';
      row.innerHTML =
        '<div><span class="line-name"></span><span class="line-meta"></span></div>' +
        '<div class="qty"><button type="button" data-d="-1" aria-label="قللي الكمية">−</button><span><bdi>' + egp(item.qty) + '</bdi></span><button type="button" data-d="1" aria-label="زودي الكمية">+</button></div>' +
        '<span class="line-total"><bdi>' + egp(item.qty * item.price) + '</bdi> جنيه</span>';
      row.querySelector('.line-name').textContent = item.p.name;
      row.querySelector('.line-meta').textContent = item.p.nocode
        ? (item.size || '')
        : ('كود ' + item.p.code + (item.size ? ' · ' + item.size : ''));
      Array.prototype.forEach.call(row.querySelectorAll('.qty button'), b => {
        b.onclick = () => setQty(item.key, (cart[item.key] || 0) + Number(b.dataset.d));
      });
      lines.appendChild(row);
    });
    body.appendChild(lines);

    const totals = document.createElement('div');
    totals.className = 'totals';
    totals.innerHTML =
      '<div class="totrow"><span>المجموع</span><span><bdi>' + egp(t) + '</bdi> جنيه</span></div>' +
      '<div class="totrow"><span>توصيل لأقرب محطة مترو</span><span><bdi>' + egp(DELIVERY_FEE) + '</bdi> جنيه</span></div>' +
      '<div class="totrow grand"><span>الإجمالي</span><span><bdi>' + egp(t + DELIVERY_FEE) + '</bdi> جنيه</span></div>';
    body.appendChild(totals);

    const orderLines = cartItems().map(i =>
      (i.p.nocode ? '' : 'كود ' + i.p.code + ' - ') + i.p.name + (i.size ? ' (' + i.size + ')' : '') +
      ' × ' + i.qty + ' = ' + (i.qty * i.price) + ' جنيه');
    const text = 'طلب من بوتيك أسيل 🛍\n\n' + orderLines.join('\n') +
      '\n\nالمجموع: ' + t + ' جنيه\nتوصيل لأقرب محطة مترو: ' + DELIVERY_FEE + ' جنيه\nالإجمالي: ' + (t + DELIVERY_FEE) +
      ' جنيه\n\nالاسم:\nأقرب محطة مترو ليكي:';

    const actions = document.createElement('div');
    actions.className = 'cart-actions';

    const wa = document.createElement('a');
    wa.className = 'btn solid';
    wa.id = 'waOrder';
    wa.target = '_blank';
    wa.rel = 'noreferrer';
    wa.textContent = 'ابعتي الطلب على واتساب';
    wa.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
    wa.addEventListener('click', () => gc('order-whatsapp', orderLines.length + ' lines'));
    actions.appendChild(wa);

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'btn';
    clear.textContent = 'فضّي السلة';
    clear.onclick = () => { cart = {}; saveCart(); renderCart(); renderGrid(); renderCartBar(); };
    actions.appendChild(clear);

    body.appendChild(actions);

    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'هيتفتح واتساب ومعاه تفاصيل طلبك جاهزة. ابعتيها واكتبي اسمك وأقرب محطة مترو ليكي، وهنأكد عليكي.';
    body.appendChild(hint);
  }

  /* ------------------------------------------------------- product overlay */
  function renderPdp() {
    const p = pdpP;
    if (!p) return;
    const body = document.getElementById('pdpBody');
    const vi = p.variants ? (sel[pid(p)] || 0) : 0;
    const size = sizeOf(p, vi);
    body.innerHTML = '';

    const left = document.createElement('div');
    if (p.n) left.appendChild(buildGallery(p, true));
    body.appendChild(left);

    const right = document.createElement('div');

    const h = document.createElement('h1');
    h.className = 'pdp-name';
    h.textContent = p.name;
    right.appendChild(h);

    const codeEl = document.createElement('div');
    codeEl.className = 'pdp-code';
    codeEl.textContent = (p.code ? 'كود ' + p.code : 'بوكس هدية') + (p.cat ? ' · ' + p.cat : '');
    right.appendChild(codeEl);

    const pr = document.createElement('div');
    if (isOut(p, vi)) {
      pr.className = 'pdp-price ask';
      pr.textContent = 'غير متوفر حاليًا';
    } else if (askOf(p, vi)) {
      pr.className = 'pdp-price ask';
      pr.textContent = 'السعر عند الطلب';
    } else {
      const w = wasOf(p, vi);
      pr.className = 'pdp-price';
      pr.innerHTML = '<span><bdi>' + egp(priceOf(p, vi)) + '</bdi> جنيه</span>' +
        (w ? '<s><bdi>' + egp(w.was) + '</bdi></s><em>خصم ' + egp(w.pct) + '٪</em>' : '');
    }
    right.appendChild(pr);

    if (p.variants) {
      const l = document.createElement('div');
      l.className = 'pdp-label';
      l.textContent = 'اختاري الحجم';
      right.appendChild(l);
      const row = document.createElement('div');
      row.className = 'pdp-sizes';
      p.variants.forEach((v, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pdp-size' + (i === vi ? ' on' : '') + (v.out ? ' out' : '');
        b.textContent = v.label;
        b.onclick = () => { sel[pid(p)] = i; renderPdp(); renderGrid(); };
        row.appendChild(b);
      });
      right.appendChild(row);
    }

    if (p.desc) {
      const dp = document.createElement('p');
      dp.className = 'pdp-desc';
      p.desc.forEach((t, i) => {
        if (i) dp.appendChild(document.createElement('br'));
        dp.appendChild(document.createTextNode(t));
      });
      right.appendChild(dp);
    } else if (p.contents) {
      const l = document.createElement('div');
      l.className = 'pdp-label';
      l.textContent = 'محتويات البوكس';
      right.appendChild(l);
      const ul = document.createElement('ul');
      ul.className = 'pdp-desc';
      p.contents.forEach(c => {
        const li = document.createElement('li');
        li.textContent = c;
        ul.appendChild(li);
      });
      right.appendChild(ul);
    } else if (size) {
      const d = document.createElement('p');
      d.className = 'pdp-desc';
      d.textContent = 'الحجم: ' + size;
      right.appendChild(d);
    }

    const act = document.createElement('div');
    act.className = 'pdp-actions';
    if (askOf(p, vi)) {
      const a = document.createElement('a');
      a.className = 'btn';
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = 'اسألي عن السعر';
      a.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(
        'أهلا، عايزة أعرف سعر كود ' + p.code + ' - ' + p.name + (size ? ' - ' + size : ''));
      act.appendChild(a);
    } else if (isOut(p, vi)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.disabled = true;
      b.textContent = 'غير متوفر حاليًا';
      act.appendChild(b);
    } else {
      const n = cart[keyOf(p, vi)] || 0;
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn solid';
      addBtn.textContent = n > 0 ? 'أضيفي كمان (في السلة ' + egp(n) + ')' : 'أضف للسلة';
      addBtn.onclick = () => { add(keyOf(p, vi)); renderPdp(); };
      act.appendChild(addBtn);
      if (cartCount() > 0) {
        const view = document.createElement('button');
        view.type = 'button';
        view.className = 'btn';
        view.textContent = 'عرض السلة (' + egp(cartCount()) + ')';
        view.onclick = () => { renderCart(); document.getElementById('cartDlg').showModal(); };
        act.appendChild(view);
      }
    }
    right.appendChild(act);
    body.appendChild(right);
  }

  function openPdp(p, fromHash) {
    gc('view-product/' + pid(p), p.name);
    pdpP = p;
    const el = document.getElementById('pdp');
    const wasOpen = !el.hidden;
    renderPdp();
    el.hidden = false;
    el.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    if (!fromHash && !wasOpen) {
      try { history.pushState({ pdp: pid(p) }, '', '#p=' + encodeURIComponent(pid(p))); } catch (e) { /* ignore */ }
    }
  }

  function hidePdp() {
    document.getElementById('pdp').hidden = true;
    document.body.style.overflow = '';
    pdpP = null;
  }

  function closePdp() {
    if (location.hash.indexOf('#p=') === 0) history.back(); else hidePdp();
  }

  /* ------------------------------------------------------------- lightbox */
  function openLightbox(list, i) {
    lbList = list;
    lbIndex = i;
    const lb = document.getElementById('lb');
    lb.hidden = false;
    paintLightbox();
  }
  function paintLightbox() {
    document.getElementById('lbImg').src = lbList[lbIndex];
    document.getElementById('lbCount').textContent = (lbIndex + 1) + ' / ' + lbList.length;
  }
  function lbStep(d) {
    lbIndex = (lbIndex + d + lbList.length) % lbList.length;
    paintLightbox();
  }

  /* ------------------------------------------------------------ home extras */
  function maxOfferPct() {
    let best = 0;
    PRODUCTS.forEach(p => {
      const w = wasOf(p, 0);
      if (w && w.pct > best) best = w.pct;
    });
    return best;
  }

  function setupHome() {
    const pct = maxOfferPct();
    if (pct) {
      ['slMaxOff', 'promoMaxOff'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = egp(pct) + '٪';
      });
    }

    document.querySelectorAll('.promo[data-cat]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        pickCategory(el.getAttribute('data-cat'));
      });
    });

    const slider = document.getElementById('slider');
    const slides = Array.from(slider.querySelectorAll('.slide'));
    const dots = document.getElementById('slDots');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = 0;
    let timer = null;

    slides.forEach((_, k) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'sl-dot' + (k === 0 ? ' on' : '');
      d.setAttribute('aria-label', 'سلايد ' + (k + 1));
      d.addEventListener('click', () => go(k, true));
      dots.appendChild(d);
    });

    function go(n, manual) {
      at = (n + slides.length) % slides.length;
      slides.forEach((sl, k) => sl.classList.toggle('on', k === at));
      Array.from(dots.children).forEach((d, k) => d.classList.toggle('on', k === at));
      if (manual) restart();
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() {
      stop();
      if (reduce || slides.length < 2) return;
      timer = setInterval(() => go(at + 1), 6500);
    }

    document.getElementById('slNext').addEventListener('click', () => go(at + 1, true));
    document.getElementById('slPrev').addEventListener('click', () => go(at - 1, true));
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', restart);
    slider.addEventListener('focusin', stop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else restart(); });

    let x0 = null;
    slider.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; stop(); }, { passive: true });
    slider.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) go(at + (dx < 0 ? 1 : -1), true);
      else restart();
    }, { passive: true });

    restart();

    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          en.target.classList.add('rv-on');
          io.unobserve(en.target);
        });
      }, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
      document.querySelectorAll('main > section').forEach(sec => {
        sec.classList.add('rv');
        io.observe(sec);
      });
      /* safety net: anything already on screen must never stay hidden */
      setTimeout(() => {
        document.querySelectorAll('main > section.rv:not(.rv-on)').forEach(sec => {
          if (sec.getBoundingClientRect().top < window.innerHeight * 1.4) {
            sec.classList.add('rv-on');
            io.unobserve(sec);
          }
        });
      }, 2200);
    }
  }

  /* ----------------------------------------------------------------- boot */
  function boot() {
    fetch('data.json?v=' + Date.now())
      .then(r => r.json())
      .then(data => {
        IMGV = data.v || '';
        PRODUCTS = data.products || [];
        CATEGORIES = data.categories || [];
        PRODUCTS.forEach(p => { catCounts[p.cat] = (catCounts[p.cat] || 0) + 1; });

        renderPicked();
        renderNew();
        renderOffers();
        renderBest();
        renderCats();
        renderChips();
        renderGrid();
        renderIndex();
        renderCartBar();
        setupHome();

        if (location.hash.indexOf('#p=') === 0) {
          const id = decodeURIComponent(location.hash.slice(3));
          const p = PRODUCTS.find(x => pid(x) === id);
          if (p) openPdp(p, true);
        }
      })
      .catch(() => {
        document.getElementById('shopCount').textContent = 'مش قادرين نحمّل المنتجات دلوقتي. حدّثي الصفحة أو ابعتيلنا على واتساب.';
      });

    /* search */
    let searchTimer = null;
    document.getElementById('search').addEventListener('input', e => {
      const v = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        q = v;
        if (v.trim() && cat !== ALL) { cat = ALL; renderChips(); }
        renderGrid();
      }, 140);
    });

    const reset = () => {
      q = '';
      cat = ALL;
      document.getElementById('search').value = '';
      renderChips();
      renderGrid();
    };
    document.getElementById('resetBtn').onclick = reset;
    document.getElementById('emptyReset').onclick = reset;

    document.getElementById('btnSearch').onclick = () => {
      document.getElementById('shop').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => document.getElementById('search').focus(), 350);
    };

    /* cart dialog */
    const dlg = document.getElementById('cartDlg');
    const openCart = () => { renderCart(); dlg.showModal(); };
    document.getElementById('openCart').onclick = openCart;
    document.getElementById('openCart2').onclick = openCart;
    document.getElementById('closeCart').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

    /* product overlay */
    document.getElementById('pdpBack').onclick = closePdp;
    window.addEventListener('popstate', () => {
      if (location.hash.indexOf('#p=') === 0) {
        const p = PRODUCTS.find(x => pid(x) === decodeURIComponent(location.hash.slice(3)));
        if (p) openPdp(p, true);
      } else {
        hidePdp();
      }
    });
    window.addEventListener('hashchange', () => {
      if (location.hash.indexOf('#p=') === 0) {
        const p = PRODUCTS.find(x => pid(x) === decodeURIComponent(location.hash.slice(3)));
        if (p && p !== pdpP) openPdp(p, true);
      } else if (!document.getElementById('pdp').hidden) {
        hidePdp();
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!document.getElementById('lb').hidden) { document.getElementById('lb').hidden = true; return; }
      if (!document.getElementById('pdp').hidden) closePdp();
    });

    /* lightbox */
    document.getElementById('lbClose').onclick = () => { document.getElementById('lb').hidden = true; };
    document.getElementById('lbPrev').onclick = () => lbStep(-1);
    document.getElementById('lbNext').onclick = () => lbStep(1);
    document.getElementById('lb').addEventListener('click', e => {
      if (e.target.id === 'lb') document.getElementById('lb').hidden = true;
    });

    /* nav highlight */
    const links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
    const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window && targets.length) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      targets.forEach(t => io.observe(t));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
