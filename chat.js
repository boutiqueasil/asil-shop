/* Boutique Asil — chat widget */
(function () {
  var ENDPOINT = 'https://asil-chat.boutiqueasil.workers.dev/chat';
  var started = false, busy = false, history = [];
  var css = ''
  + '.asil-fab{position:fixed;right:16px;bottom:calc(82px + var(--asil-lift, 0px));width:50px;height:50px;border-radius:50%;border:0;cursor:pointer;'
  + 'background:linear-gradient(135deg,#e0567a,#b8408f);box-shadow:0 6px 18px rgba(0,0,0,.22);z-index:2147483000;'
  + 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1;transition:transform .15s}'
  + '.asil-fab:active{transform:scale(.94)}'
  + '.asil-fab svg{width:20px;height:20px;fill:#fff;display:block}'
  + '.asil-fab .asil-ai{font:800 9px/1 Tajawal,system-ui,sans-serif;letter-spacing:.8px;color:#fff}'
  + '@media(max-width:640px){.asil-fab{bottom:calc(162px + var(--asil-lift, 0px))}}'
  + '@media(max-width:520px){.asil-fab{width:46px;height:46px;bottom:calc(158px + var(--asil-lift, 0px))}}'
  + '@media(max-width:520px){.asil-fab svg{width:18px;height:18px}}'
  + '@media(max-width:520px){.asil-fab .asil-ai{font-size:8.5px}}'
  + '.asil-panel{position:fixed;right:16px;bottom:calc(146px + var(--asil-lift, 0px));width:340px;max-width:calc(100vw - 24px);height:460px;max-height:70vh;'
  + 'background:#fff;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);z-index:2147483001;display:none;'
  + 'flex-direction:column;overflow:hidden;direction:rtl;font-family:inherit}'
  + '.asil-panel.open{display:flex}'
  + '.asil-head{background:linear-gradient(135deg,#e0567a,#b8408f);color:#fff;padding:12px 14px;display:flex;'
  + 'align-items:center;justify-content:space-between;font-weight:700;font-size:15px}'
  + '.asil-x{background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 4px}'
  + '.asil-body{flex:1;overflow-y:auto;padding:12px;background:#faf7f9;display:flex;flex-direction:column;gap:8px}'
  + '.asil-msg{max-width:86%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word}'
  + '.asil-bot{background:#fff;color:#222;align-self:flex-start;border:1px solid #eee}'
  + '.asil-me{background:#b8408f;color:#fff;align-self:flex-end}'
  + '.asil-msg a{color:#b8408f}'
  + '.asil-foot{display:flex;gap:8px;padding:10px;border-top:1px solid #eee;background:#fff}'
  + '.asil-in{flex:1;border:1px solid #ddd;border-radius:20px;padding:9px 12px;font-size:14px;font-family:inherit;outline:none}'
  + '.asil-send{border:0;border-radius:20px;background:#b8408f;color:#fff;padding:0 16px;font-size:14px;cursor:pointer;font-family:inherit}'
  + '.asil-send[disabled]{opacity:.5}'
  + '@media(max-width:420px){.asil-panel{right:12px;left:12px;width:auto;bottom:calc(218px + var(--asil-lift, 0px));height:62vh}}';

(function () {
  var ENDPOINT = 'https://asil-chat.boutiqueasil.workers.dev/chat';
  var started = false, busy = false, history = [];
  var css = ''
  + '.asil-fab{position:fixed;right:16px;bottom:158px;width:52px;height:52px;border-radius:50%;border:0;cursor:pointer;'
  + 'background:linear-gradient(135deg,#e0567a,#b8408f);box-shadow:0 6px 18px rgba(0,0,0,.22);z-index:2147483000;'
  + 'display:flex;align-items:center;justify-content:center;transition:transform .15s}'
  + '.asil-fab:active{transform:scale(.94)}'
  + '.asil-fab svg{width:28px;height:28px;fill:#fff}'
  + '.asil-panel{position:fixed;right:16px;bottom:222px;width:340px;max-width:calc(100vw - 24px);height:460px;max-height:70vh;'
  + 'background:#fff;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);z-index:2147483001;display:none;'
  + 'flex-direction:column;overflow:hidden;direction:rtl;font-family:inherit}'
  + '.asil-panel.open{display:flex}'
  + '.asil-head{background:linear-gradient(135deg,#e0567a,#b8408f);color:#fff;padding:12px 14px;display:flex;'
  + 'align-items:center;justify-content:space-between;font-weight:700;font-size:15px}'
  + '.asil-x{background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 4px}'
  + '.asil-body{flex:1;overflow-y:auto;padding:12px;background:#faf7f9;display:flex;flex-direction:column;gap:8px}'
  + '.asil-msg{max-width:86%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word}'
  + '.asil-bot{background:#fff;color:#222;align-self:flex-start;border:1px solid #eee}'
  + '.asil-me{background:#b8408f;color:#fff;align-self:flex-end}'
  + '.asil-msg a{color:#b8408f}'
  + '.asil-foot{display:flex;gap:8px;padding:10px;border-top:1px solid #eee;background:#fff}'
  + '.asil-in{flex:1;border:1px solid #ddd;border-radius:20px;padding:9px 12px;font-size:14px;font-family:inherit;outline:none}'
  + '.asil-send{border:0;border-radius:20px;background:#b8408f;color:#fff;padding:0 16px;font-size:14px;cursor:pointer;font-family:inherit}'
  + '.asil-send[disabled]{opacity:.5}'
  + '@media(max-width:420px){.asil-panel{right:12px;left:12px;width:auto;bottom:216px;height:62vh}}';

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }
  function linkify(node) {
    var parts = node.textContent.split(/(https?:\/\/[^\s]+)/g);
    node.textContent = '';
    parts.forEach(function (p) {
      if (/^https?:\/\//.test(p)) {
        var a = document.createElement('a');
        a.href = p; a.textContent = p; a.target = '_blank'; a.rel = 'noopener';
        node.appendChild(a);
      } else if (p) node.appendChild(document.createTextNode(p));
    });
  }
  function build() {
    if (started) return;
    started = true;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    var fab = el('button', 'asil-fab');
    fab.setAttribute('aria-label', 'اسألي بوتيك أسيل');
    fab.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3C6.9 3 3 6.4 3 10.6c0 2.4 1.3 4.5 3.4 5.9-.2 1-.8 2.1-1.7 3 1.9-.2 3.4-.9 4.5-1.6.9.2 1.8.3 2.8.3 5.1 0 9-3.4 9-7.6S17.1 3 12 3z"/></svg>';

    var panel = el('div', 'asil-panel');
    var head = el('div', 'asil-head');
    head.appendChild(el('span', '', 'بوتيك أسيل'));
    var x = el('button', 'asil-x', '×');
    x.setAttribute('aria-label', 'إغلاق');
    head.appendChild(x);
    var body = el('div', 'asil-body');
    var foot = el('div', 'asil-foot');
    var input = el('input', 'asil-in');
    input.setAttribute('placeholder', 'اكتبي سؤالك…');
    input.setAttribute('maxlength', '300');
    var send = el('button', 'asil-send', 'إرسال');
    foot.appendChild(input); foot.appendChild(send);
    panel.appendChild(head); panel.appendChild(body); panel.appendChild(foot);
    document.body.appendChild(fab); document.body.appendChild(panel);

    function add(role, text) {
      var m = el('div', 'asil-msg ' + (role === 'user' ? 'asil-me' : 'asil-bot'), text);
      if (role !== 'user') linkify(m);
      body.appendChild(m);
      body.scrollTop = body.scrollHeight;
      return m;
    }
    function open() {
      panel.classList.add('open');
      if (!body.dataset.hello) {
        body.dataset.hello = '1';
        add('assistant', 'أهلاً بيكي في بوتيك أسيل 💗\n\nاسأليني عن أي منتج أو سعر أو التوصيل.');
      }
      input.focus();
    }
    fab.addEventListener('click', function () { panel.classList.contains('open') ? panel.classList.remove('open') : open(); });
    x.addEventListener('click', function () { panel.classList.remove('open'); });

    function submit() {
      var text = (input.value || '').trim();
      if (!text || busy) return;
      input.value = '';
      add('user', text);
      history.push({ role: 'user', content: text });
      if (history.length > 10) history = history.slice(-10);
      busy = true; send.disabled = true;
      var thinking = add('assistant', '…');
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history })
      }).then(function (r) { return r.json(); }).then(function (d) {
        thinking.remove();
        var reply = (d && d.reply) ? d.reply : 'هنرد عليك 🙏';
        add('assistant', reply);
        history.push({ role: 'assistant', content: reply });
        if (history.length > 10) history = history.slice(-10);
      }).catch(function () {
        thinking.remove();
        add('assistant', 'معلش، حصلت مشكلة في الاتصال 🙏\n\nجربي تاني بعد شوية.');
      }).then(function () { busy = false; send.disabled = false; input.focus(); });
    }
    send.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
