{
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const { clamp, lerp, ease } = Scene, PAL = Motifs.PALETTES;
const money = n => `\u2066${n.toLocaleString('en-US')} ₪\u2069`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width:820px)'), stacked = matchMedia('(max-width:820px) and (max-aspect-ratio:1/1)'); // stacked: same query as the story in styles.css
const nameOf = p => lang === 'en' ? p.en.name : p.name, descOf = p => lang === 'en' ? p.en.desc : p.desc, comma = () => lang === 'en' ? ', ' : '، ';
const find = id => PRODUCTS.find(p => p.id === id);
let color = PAL[load('ghurza.color', '')] ? load('ghurza.color', '') : 'olive';
let size = 'M', view = 'home', product = null, focus = 'full', spin = -.35;
let cart = load('ghurza.cart.v1', []); 
const tidy = l => { if (l.design) { l.design = Design.clean(l.design); if (!l.design.length) delete l.design; } return l; };
const priceOf = l => find(l.id).price + (l.design ? CUSTOM.fee : 0);
const pieceName = id => { const c = CUSTOM.pieces.find(c => c.id === id); return lang === 'en' ? c.en : c.name; };
const lineName = l => l.design ? `${pieceName(l.id)} ${T('بتصميمك')}` : nameOf(find(l.id));
cart = Array.isArray(cart) ? cart.filter(l => l && find(l.id) && PAL[l.color] && l.qty > 0).map(tidy) : [];

const WA = String(CONFIG.whatsapp).replace(/\D/g, ''), waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
let scene = null;
try { scene = Scene.create($('#gl')); } catch (e) { console.error(e); }
Art.use(scene); const solid = p => p.art === 'thobe' || (p.art === 'tote' && !!scene); // pieces that turn in 3D
if (!scene) document.body.classList.add('flat'); // no WebGL: one still hero, no scroll story

/* ---------- pickers ---------- */
const drawPickers = () => $$('[data-colors]').forEach(box => {
  const spool = box.classList.contains('spools');
  box.innerHTML = Object.entries(PAL).map(([k, p]) => `<button role="radio" class="${spool ? 'spool' : 'dot'}" data-color="${k}" style="--c:${p.threads[1]}" aria-label="${T(p.name)}"><i></i>${spool ? `<span>${T(p.name)}</span>` : ''}</button>`).join('');
});
const sizeButtons = p => p.sizes.map(s => `<button role="radio" class="size" data-size="${s}">${s}</button>`).join('');
$('#pSizes').innerHTML = $('#sSizes').innerHTML = sizeButtons(PRODUCTS.find(p => p.sizes));
const mark = (sel, key, val) => $$(sel).forEach(b => { const on = b.dataset[key] === val; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
function setSize(s) { size = s; mark('[data-size]', 'size', s); }
function setColor(c, instant) {
  if (scene && c !== color && !instant) { Object.assign(scene.state, { from: color, to: c, wipe: calm.matches ? 1 : 0 }); wake(); }
  if (scene && instant) Object.assign(scene.state, { from: c, to: c, wipe: 1 });
  color = c; save('ghurza.color', c); mark('[data-color]', 'color', c);
  const p = PAL[c], r = document.documentElement.style;
  r.setProperty('--ui', p.ui); r.setProperty('--deep', p.deep); r.setProperty('--glow', p.glow);
  repaintSoon();
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-color]'), s = e.target.closest('[data-size]');
  if (c) setColor(c.dataset.color); if (s) setSize(s.dataset.size);
});
document.addEventListener('keydown', e => { // arrows inside radio groups
  const g = e.target.closest?.('[role=radiogroup]'), step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
  if (!g || !step) return; e.preventDefault(); const way = /Left|Right/.test(e.key) && lang === 'en' ? -step : step;
  const all = [...g.children], b = all[(all.indexOf(e.target.closest('[role=radio]')) + way + all.length) % all.length]; b.click(); b.focus();
});

/* ---------- pictures: painted when near the screen, one per frame ---------- */
const queue = new Set(); let painting = false, scrolledAt = 0;
const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 120 }) : f => setTimeout(f, 16);
const near = new IntersectionObserver(es => es.forEach(e => { e.target.near = e.isIntersecting; if (e.isIntersecting) ask(e.target); }), { rootMargin: '200px' });
function ask(c) { const want = c.dataset.fixed || color; if (c.done !== want) { queue.add(c); pump(); } }
function pump() {
  if (painting || !queue.size) return; painting = true;
  later(() => {
    const c = [...queue].find(c => c.near) || queue.values().next().value;
    if (!c.near && (performance.now() - scrolledAt < 250 || (view === 'home' && visible && scene?.state.wipe < 1))) { painting = false; return setTimeout(pump, 260); }
    queue.delete(c);
    if (c.isConnected) { const k = c.dataset.fixed || color; c.dataset.motif ? Art.motif(c, c.dataset.motif, k) : Art.paint(c, c.dataset.art, k, { focus: c.dataset.focus, rot: c.dataset.focus ? 0 : undefined, design: c.dataset.design && Design.sew(Design.clean(JSON.parse(c.dataset.design))) }); c.done = k; if (scene && /thobe|tote/.test(c.dataset.art) && view === 'home' && visible) scene.render(); }
    painting = false; pump();
  });
}
const repaintSoon = () => { if (!scene) Art.still($('#flatStar'), color); $$('canvas[data-art],canvas[data-motif]').forEach(c => (c.near || warm) && ask(c)); if (view === 'product') paintProduct(); if (view === 'project') paintLab(); if (view === 'studio') drawStudio(); if (view === 'checkout') Art.paint($('#coArt'), 'tote', color); };
let bornAt = 0, warm = false; // after the first screen is up, every picture is painted ahead of time
const watch = root => root.querySelectorAll('canvas[data-art],canvas[data-motif]').forEach(c => { near.observe(c); if (warm) ask(c); });
const pic = (p, w, h, c, d) => `<canvas width="${w}" height="${h}" data-art="${p.art}"${d ? ` data-design="${esc(JSON.stringify(d))}"${solid(p) ? ' data-focus="design"' : ''}` : ''}${c ? ` data-fixed="${c}"` : ''} aria-hidden="true"></canvas>`;

/* ---------- collection ---------- */
let saved = load('ghurza.saved', []); saved = Array.isArray(saved) ? saved.filter(find) : [];
const heart = id => `<button class="heart" data-save="${id}" aria-pressed="${saved.includes(id)}" aria-label="${T('احفظ')} ${nameOf(find(id))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 3.8 12.3a5.2 5.2 0 0 1 7.4-7.3l.8.8.8-.8a5.2 5.2 0 0 1 7.4 7.3z"/></svg></button>`;
const card = p => `<article class="card"><a class="pic" href="#${p.id}" aria-label="${nameOf(p)}">${pic(p, 640, 800)}</a>${heart(p.id)}<div><h3><a href="#${p.id}">${nameOf(p)}</a></h3><span class="num">${money(p.price)}</span></div><button class="link" data-add="${p.id}">${T('أضف للسلة')}</button></article>`;
let filter = 'الكل', sort = '';
const SORTS = { '': 'المقترح', up: 'السعر: من الأقل', down: 'السعر: من الأعلى' };
function drawGrid() {
  $('#filters').innerHTML = ['الكل', ...new Set(PRODUCTS.map(p => p.type))].map(t => `<button data-filter="${t}" aria-pressed="${t === filter}">${T(t)}</button>`).join('');
  $('#sort').innerHTML = Object.entries(SORTS).map(([k, t]) => `<option value="${k}"${k === sort ? ' selected' : ''}>${T(t)}</option>`).join('');
  const list = PRODUCTS.filter(p => filter === 'الكل' || p.type === filter); if (sort) list.sort((a, b) => sort === 'up' ? a.price - b.price : b.price - a.price);
  $('#grid').innerHTML = list.map(card).join(''); watch($('#grid'));
}
$('#filters').onclick = e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.filter; drawGrid(); $(`[data-filter="${filter}"]`).focus(); } };
$('#sort').onchange = e => { sort = e.target.value; drawGrid(); };
const drawStatic = () => {
$('#motifGrid').innerHTML = MOTIFS.map(m => lang === 'en' ? { id: m.id, name: m.en[0], text: m.en[1] } : m).map(m => `<div><canvas width="460" height="460" data-motif="${m.id}" role="img" aria-label="${T('زخرفة')} ${m.name}"></canvas><h3>${m.name}</h3><p>${m.text}</p></div>`).join('');
$('#shipText').textContent = AREAS.map(a => `${T(a.name)} ${money(a.fee)}`).join(comma()) + '. ' + T('تغليف الهدية') + ' ' + money(GIFT) + '.';
$('#polShip').textContent = $('#shipText').textContent;
$('#heroPrice').textContent = money(PRODUCTS[0].price); watch($('#motifGrid'));
};

/* ---------- cart ---------- */
const total = () => cart.reduce((s, l) => s + priceOf(l) * l.qty, 0);
const lineText = l => [l.size, lang === 'en' ? `${T(PAL[l.color].name)} thread` : 'خيط ' + PAL[l.color].name].filter(Boolean).join(comma());
const line = (l, i, edit) => { const p = find(l.id); return `<div class="item">${pic(p, 152, 190, l.color, l.design)}<div><h3>${l.design ? `<button class="asname" data-open='${esc(JSON.stringify({ id: l.id, color: l.color, els: l.design }))}'>${esc(lineName(l))}</button>` : `<a href="#${p.id}">${nameOf(p)}</a>`}</h3><span class="small">${esc(lineText(l))}${edit ? '' : ` × ${l.qty}`}</span>${edit ? `<div class="qty"><button data-q="1" data-i="${i}" aria-label="${T('زِد واحدة')}">+</button><b>${l.qty}</b><button data-q="-1" data-i="${i}" aria-label="${T('أنقص واحدة')}">−</button><button class="link" data-q="0" data-i="${i}">${T('شيلها')}</button></div>` : ''}</div><span class="num">${money(priceOf(l) * l.qty)}</span></div>`; };
function drawCart() {
  save('ghurza.cart.v1', cart);
  const n = cart.reduce((s, l) => s + l.qty, 0);
  $('#cartCount').textContent = n; $('#cartBtn').setAttribute('aria-label', `${T('السلة، عدد القطع')} ${n}`);
  $('#cartItems').innerHTML = cart.length ? cart.map((l, i) => line(l, i, true)).join('') : `<p class="none">${T('سلتك فاضية. ابدأ بشنطة الزيتونة أو لفّ على المجموعة.')}</p>`;
  $('#cartTotal').textContent = money(total()); $('#cartGo').disabled = false; $('#cartGo').textContent = T(cart.length ? 'كمّل للدفع' : 'شوف المجموعة');
  watch($('#cartItems')); if (view === 'checkout') drawCheckout();
}
function addToCart(id, n = 1, design) {
  const same = JSON.stringify(design);
  const p = find(id), s = p.sizes ? size : '', l = cart.find(l => l.id === id && l.color === color && l.size === s && JSON.stringify(l.design) === same);
  l ? l.qty = Math.min(20, l.qty + n) : cart.push({ id, color, size: s, qty: n, ...(design ? { design: JSON.parse(same) } : {}) });
  drawCart(); const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); openCart();
}
const openCart = () => { if (!$('#cart').open) $('#cart').showModal(); };
$('#cartBtn').onclick = openCart; $('#cartClose').onclick = () => $('#cart').close();
$('#cart').onclick = e => {
  if (e.target.closest('h3 a')) $('#cart').close();
  if (e.target === $('#cart')) return $('#cart').close();
  const b = e.target.closest('[data-q]'); if (!b) return;
  const i = +b.dataset.i, q = +b.dataset.q; cart[i].qty = q ? Math.min(20, cart[i].qty + q) : 0; if (cart[i].qty < 1) cart.splice(i, 1); drawCart();
  ($(`#cartItems [data-q="${q}"][data-i="${i}"]`) || $('#cartClose')).focus();
};
$('#cartGo').onclick = () => { $('#cart').close(); location.hash = cart.length ? 'checkout' : 'collection'; };
document.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) addToCart(b.dataset.add); });
$('#heroAdd').onclick = () => addToCart('olive-bag'); $('#pAdd').onclick = () => addToCart(product.id, count);
let toastT; const toast = t => { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), 2600); };

/* ---------- product ---------- */
function paintProduct() {
  const c = $('#pCanvas'), d = Math.min(devicePixelRatio || 1, 2), th = solid(product);
  // other products are drawn in 4:5 and cropped by CSS
  const w = th ? Math.round(c.clientWidth * d) : 1120, h = th ? Math.round(c.clientHeight * d) : 1400;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  Art.paint(c, product.art, color, { plain: true, rot: spin, focus });
}
function showProduct(p) {
  product = p; focus = 'full'; spin = -.35; setCount(1); const th = solid(p);
  $('#pName').textContent = nameOf(p); $('#pDesc').textContent = descOf(p); $('#pHeart').innerHTML = heart(p.id); $('#pPrice').textContent = money(p.price);
  $('#pSizeRow').hidden = !p.sizes; $('#pTabs').hidden = th && !scene; $('#pSizeChart').hidden = !p.sizes;
  $('#pFacts').innerHTML = Object.entries(p.facts).map(([k, v], i) => `<dt>${T(k)}</dt><dd>${lang === 'en' ? p.en.facts[i] : v}</dd>`).join('');
  $('#pCanvas').className = th && scene ? 'spin' : ''; $('.viewer').classList.toggle('plain', th); $('#pCanvas').tabIndex = th && scene ? 0 : -1;
  $('#pCanvas').setAttribute('role', 'img'); $('#pCanvas').setAttribute('aria-label', nameOf(p) + (th && scene ? comma() + T('الأسهم تلفّه') : ''));
  $('#pTabs').innerHTML = (p.art === 'thobe' ? [['full', 'كامل'], ['chest', 'الصدر'], ['sleeve', 'الكم']] : [['full', 'القطعة'], ['close', 'عن قرب']]).map(([k, t]) => `<button data-focus="${k}" aria-pressed="${k === focus}">${T(t)}</button>`).join('');
  const i = PRODUCTS.indexOf(p), rest = [...PRODUCTS.slice(i + 1), ...PRODUCTS.slice(0, i)];
  $('#pMore').innerHTML = rest.sort((a, b) => (b.type === p.type) - (a.type === p.type)).slice(0, 3).map(card).join(''); watch($('#pMore'));
}
let count = 1; const setCount = n => { count = clamp(n, 1, 20); $('#pCount').textContent = count; };
$('#pMinus').onclick = () => setCount(count - 1); $('#pPlus').onclick = () => setCount(count + 1);
$('#pSizeChart').onclick = () => { $('#sizeTable').replaceChildren($('#care table').cloneNode(true)); $('#sizeBox').showModal(); };
$('#pTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; focus = b.dataset.focus; spin = focus === 'full' ? -.35 : 0; $$('#pTabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); paintProduct(); };
let dragging = false;
function dragger(el, on, fling) { // fling(v): speed in rad/s when let go, 0 when grabbed
  let x = null, v = 0, at = 0;
  el.addEventListener('pointerdown', e => { x = e.clientX; v = 0; at = e.timeStamp; dragging = true; fling(0); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (x === null) return; const d = (e.clientX - x) * .009, dt = Math.max(1, e.timeStamp - at) / 1000; v = lerp(v, d / dt, .35); at = e.timeStamp; x = e.clientX; on(d); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { if (x === null) return; x = null; dragging = false; fling(calm.matches || e.timeStamp - at > 80 ? 0 : clamp(v, -7, 7)); });
}
let paintReq = 0; const spinProduct = d => { if (!product || !solid(product) || !scene) return; spin += d; cancelAnimationFrame(paintReq); paintReq = requestAnimationFrame(paintProduct); };
let glideReq = 0;
dragger($('#pCanvas'), spinProduct, v => {
  cancelAnimationFrame(glideReq); let then = performance.now();
  const step = now => { const dt = Math.min(.05, (now - then) / 1000); then = now; if (Math.abs(v) < .02 || view !== 'product') return; spinProduct(v * dt); v *= Math.exp(-dt * 3.2); glideReq = requestAnimationFrame(step); };
  if (v) glideReq = requestAnimationFrame(step);
});
$('#pCanvas').onkeydown = e => { const d = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (d) { e.preventDefault(); spinProduct(d); } };

/* ---------- checkout ---------- */
const F = ['name', 'phone', 'area', 'address', 'note', 'gift'], field = k => $('#f-' + k);
const drawAreas = () => { const v = field('area').value; field('area').innerHTML = AREAS.map(a => `<option value="${a.id}">${T(a.name)}${comma()}${money(a.fee)}</option>`).join(''); if (v) field('area').value = v; }; drawAreas();
const draft = load('ghurza.draft', {}); F.forEach(k => { if (draft[k] !== undefined) k === 'gift' ? field(k).checked = draft[k] : field(k).value = draft[k]; });
if (!field('area').value) field('area').value = 'wb';
const values = () => Object.fromEntries(F.map(k => [k, k === 'gift' ? field(k).checked : field(k).value.trim()]));
const sums = v => { const a = AREAS.find(a => a.id === v.area), rows = [['القطع', total()], ['التوصيل', a.fee]]; if (v.gift) rows.push(['تغليف الهدية', GIFT]); return [...rows, ['المجموع', rows.reduce((s, r) => s + r[1], 0)]]; };
const sumHtml = rows => rows.map(([k, n]) => `<div><dt>${esc(T(k))}</dt><dd>${money(n)}</dd></div>`).join('');
function drawCheckout() {
  $('#form').hidden = !cart.length;
  $('#coItems').innerHTML = cart.length ? cart.map((l, i) => line(l, i)).join('') : `<p class="none">${T('سلتك فاضية، ما في إشي ندفع حقه بعد.')}</p>`; watch($('#coItems'));
  $('#coSum').innerHTML = sumHtml(sums(values()));
}
const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d+]/g, '');
const rules = { name: v => v.length < 3 && 'اكتب اسمك الكامل.', phone: v => !/^(\+|00)?\d{9,14}$/.test(digits(v)) && 'اكتب رقم جوال صحيح، من 9 أرقام على الأقل.', address: v => v.length < 5 && 'اكتب المدينة والشارع حتى نوصل لك.' };
const check = k => { const m = T(rules[k](field(k).value.trim()) || ''); $('#e-' + k).textContent = m; field(k).setAttribute('aria-invalid', !!m); field(k).setAttribute('aria-describedby', 'e-' + k); return !m; };
$('#form').addEventListener('input', e => { save('ghurza.draft', values()); $('#coSum').innerHTML = sumHtml(sums(values())); if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name); });
$('#form').addEventListener('submit', e => {
  e.preventDefault(); const bad = Object.keys(rules).filter(k => !check(k)); if (bad.length) return field(bad[0]).focus();
  const d = new Date(), v = values(), o = { no: 'G' + String(d.getTime()).slice(-6), t: d.getTime(), v, lines: cart, sums: sums(v) };
  orders.unshift(o); orders = orders.slice(0, 30); save('ghurza.orders', orders); lastOrder = o; cart = []; drawCart(); save('ghurza.draft', { ...v, note: '', gift: false }); field('note').value = ''; field('gift').checked = false; justOrdered = true; location.hash = 'order';
});
let orders = load('ghurza.orders', []); if (!Array.isArray(orders)) orders = [];
{ const old = load('ghurza.order', null); if (old?.no && !orders.some(o => o.no === old.no)) orders.push(old); } // saved by the first version
orders = orders.filter(o => o?.v && Array.isArray(o.lines)).map(o => ({ ...o, lines: o.lines.filter(l => find(l.id) && PAL[l.color]).map(tidy) }));
let lastOrder = orders[0] || null;
const when = o => o.t ? new Date(o.t).toLocaleString(lang === 'en' ? 'en-GB' : 'ar-u-nu-latn', { dateStyle: 'long', timeStyle: 'short' }) : o.at;
function drawOrder() {
  const o = lastOrder; $('#orCopy').hidden = !o; $('#orSend').hidden = !o || !WA; if (!o) { $('[data-view=order] h1').textContent = T('طلباتي'); $('#orLead').textContent = T('ما في طلب محفوظ على هذا الجهاز.'); $('#orBody').innerHTML = $('#orList').innerHTML = ''; return; }
  $('#orLead').textContent = `${T('شكرًا')} ${o.v.name}. ${T('طلبك رقم')} ${o.no} ${T('محفوظ على هذا الجهاز.')} ${T(WA ? 'أرسله لنا على واتساب حتى نبدأ فيه.' : 'المتجر تجريبي، فلن يصلك شيء ولن يتصل بك أحد.')}`;
  $('[data-view=order] h1').textContent = justOrdered ? T('وصلت آخر غرزة') : `${T('طلب')} ${o.no}`;
  $('#orList').innerHTML = orders.length > 1 ? `<h2>${T('طلبات محفوظة')}</h2>` + orders.map((x, i) => `<button data-order="${i}" aria-pressed="${x === o}"><b>${esc(x.no)}</b><span>${esc(when(x))}</span><span class="num">${money(x.sums.at(-1)[1])}</span></button>`).join('') : '';
  if (WA) $('#orSend').href = waLink(orderText(o));
  $('#orBody').innerHTML = o.lines.map((l, i) => line(l, i)).join('') + `<dl class="sum">${sumHtml(o.sums)}</dl><p>${esc(o.v.address)}${comma()}${esc(T(AREAS.find(a => a.id === o.v.area)?.name || ''))}<br><bdi dir="ltr">${esc(o.v.phone)}</bdi></p>`; watch($('#orBody'));
}
const orderText = o => [`${T('غُرزة')}${comma()}${T('طلب')} ${o.no}${comma()}${when(o)}`, ...o.lines.map(l => `${lineName(l)}${comma()}${lineText(l)} × ${l.qty}` + (l.design ? `\n  ${T('التصميم')}: ` + l.design.map(e => `${partName(e)} (${e.x + 22}, ${e.y + 22})${e.s === 2 ? ' ×2' : ''}`).join(comma()) : '')), ...o.sums.map(([k, n]) => `${T(k)}: ${n} ₪`), `${o.v.name}${comma()}${o.v.phone}`, `${T(AREAS.find(a => a.id === o.v.area)?.name || '')}${comma()}${o.v.address}`, o.v.note && `${T('ملاحظة')}: ${o.v.note}`].filter(Boolean).join('\n');
let justOrdered = false;
$('#orList').onclick = e => { const b = e.target.closest('[data-order]'); if (b) { justOrdered = false; lastOrder = orders[+b.dataset.order]; drawOrder(); scrollTo({ top: 0 }); } };
$('#orCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(orderText(lastOrder)); toast(T('انتسخ الملخّص')); } catch { toast(T('المتصفح منع النسخ')); }
};

/* ---------- contact, menu, case study ---------- */
$('#menuBtn').onclick = () => $('#menu').showModal(); $('#menuClose').onclick = () => $('#menu').close();
$('#menu').onclick = e => { if (e.target === $('#menu') || e.target.closest('a')) $('#menu').close(); };
$('#ctDirect').innerHTML = CONFIG.email ? `<a href="mailto:${esc(CONFIG.email)}"><bdi>${esc(CONFIG.email)}</bdi></a>` : ''; $('#ctDirect').hidden = !CONFIG.email;
const drawContact = () => {
  $('#ctGo').textContent = T(WA ? 'أرسل على واتساب' : 'انسخ الرسالة');
  $('#ctNote').textContent = T(WA ? 'يفتح واتساب والرسالة جاهزة، وأنت تضغط إرسال.' : 'هذا متجر تجريبي، فالرسالة لا تُرسل لأحد. الزر ينسخها فقط.');
  if (WA) $('#coNote').textContent = T('الدفع نقدًا عند الاستلام. بعد التأكيد ترسل الطلب لنا على واتساب.');
  if (CONFIG.author) $('#builtBy').textContent = `Built by ${CONFIG.author}. `;
  if (CONFIG.author) $('#author').innerHTML = `${T('تنفيذ')} ${/^https?:/.test(CONFIG.authorUrl) ? `<a href="${esc(CONFIG.authorUrl)}">${esc(CONFIG.author)}</a>` : `<bdi>${esc(CONFIG.author)}</bdi>`}`;
};
const note = load('ghurza.note', {}); for (const k of ['name', 'text']) $('#c-' + k).value = note[k] || '';
$('#ctForm').addEventListener('input', () => save('ghurza.note', { name: $('#c-name').value, text: $('#c-text').value }));
$('#ctForm').addEventListener('submit', async e => {
  e.preventDefault(); let bad = null;
  for (const [k, n, m] of [['name', 2, 'اكتب اسمك.'], ['text', 10, 'اكتب رسالتك، 10 حروف على الأقل.']]) { const f = $('#c-' + k), no = f.value.trim().length < n; $('#ce-' + k).textContent = no ? T(m) : ''; f.setAttribute('aria-invalid', no); f.setAttribute('aria-describedby', 'ce-' + k); if (no) bad ??= f; }
  if (bad) return bad.focus();
  const t = `${$('#c-topic').value}\n${$('#c-text').value.trim()}\n${$('#c-name').value.trim()}`;
  if (WA) { const a = document.createElement('a'); a.href = waLink(t); a.target = '_blank'; a.rel = 'noopener'; a.click(); return; }
  try { await navigator.clipboard.writeText(t); toast(T('انتسخت الرسالة')); } catch { toast(T('المتصفح منع النسخ')); }
});
$('#wipe').onclick = () => { try { Object.keys(localStorage).filter(k => k.startsWith('ghurza.')).forEach(k => localStorage.removeItem(k)); } catch {} cart = []; saved = []; els = []; past.length = 0; chosen = -1; drawStudio(); orders = []; lastOrder = null; drawGrid(); $('#form').reset(); $('#ctForm').reset(); drawCart(); toast(T('انمسحت بياناتك من هذا المتصفح')); };
function paintLab() {
  const c = $('#lab'), g = c.getContext('2d'), p = PAL[color], t = $('#labRange').value / 100, q = g.createRadialGradient(700, 260, 0, 700, 380, 820);
  q.addColorStop(0, p.glow); q.addColorStop(1, p.deep); g.fillStyle = q; g.fillRect(0, 0, 1400, 760);
  if (!scene) { $('.lab').hidden = true; return; }
  const k = ease(t); g.drawImage(scene.still(1400, 760, { morph: t, rot: lerp(-.9, -.35, k), cam: [0, lerp(1.7, .3, k), lerp(9.4, 9.2, k)], target: [0, lerp(.35, 0, k), 0], from: color, to: color, time: 0 }), 0, 0);
  $('#labCount').textContent = scene.count.toLocaleString('en-US');
}
let labReq = 0; $('#labRange').oninput = () => { cancelAnimationFrame(labReq); labReq = requestAnimationFrame(paintLab); };

/* ---------- design your own ---------- */
const PARTS = [...MOTIFS, { id: 'tree', name: 'شجرة الزيتون', en: ['Olive tree'] }];
const START = [{ k: 'star', x: 0, y: -10, s: 1, c: 0 }, { k: 'text', x: 0, y: 11, s: 1, c: 4, t: 'سلمى' }];
const READY = [
  { name: 'نجمة وسروات', els: [{ k: 'star', x: 0, y: 0, s: 1 }, { k: 'cypress', x: -15, y: 0, s: 1 }, { k: 'cypress', x: 15, y: 0, s: 1 }] },
  { name: 'أربع نجوم', els: [[-11, -11], [11, -11], [-11, 11], [11, 11]].map(([x, y]) => ({ k: 'star', x, y, s: 1 })) },
  { name: 'حجاب كبير', els: [{ k: 'diamond', x: 0, y: 0, s: 2 }] },
  { name: 'شجرة زيتون', els: [{ k: 'tree', x: 0, y: 0, s: 1 }] },
  { name: 'أغصان', els: [-16, -5, 6, 17].map((x, i) => ({ k: 'branch', x: x - 1, y: i % 2 ? 6 : -6, s: 1 })) },
];
const kept = load('ghurza.design', {}) || {};
let piece = CUSTOM.pieces.some(c => c.id === kept.piece) ? kept.piece : 'olive-bag', els = Array.isArray(kept.els) ? Design.clean(kept.els) : Design.clean(START), chosen = -1, sewn = Design.sew(els), wholeDress = false, playing = 0, paintedAt = 0, studioReq = 0;
const past = [], partName = e => e.k === 'text' ? `«${e.t}»` : (m => lang === 'en' ? m.en[0] : m.name)(PARTS.find(m => m.id === e.k));
const remember = () => { past.push(JSON.stringify(els)); if (past.length > 60) past.shift(); };
function change(f) { remember(); f(); els = Design.clean(els); drawStudio(); }
function addPart(e) {
  if (els.length >= Design.MAX) return toast(T('وصلت الحد، 16 قطعة في التصميم'));
  // the spot that covers the least of what is already there, starting from the middle
  const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  let x = 0, y = 0, least = Infinity;
  for (const [X, Y] of [...(e.k === 'text' ? [[0, 11]] : []), [0, 0], [0, -11], [0, 11], [-13, 0], [13, 0], [-13, -11], [13, -11], [-13, 11], [13, 11]]) {
    const b = Design.box({ s: 1, ...e, x: X, y: Y }); if (b.x < -21 || b.x + b.w > 22 || b.y < -21 || b.y + b.h > 22) continue;
    const n = els.reduce((t, o) => t + over(b, Design.box(o)), 0); if (n < least) { least = n; x = X; y = Y; }
  }
  change(() => { els.push({ s: 1, c: 0, ...e, x, y }); chosen = els.length - 1; });
}
function paintPiece(limit) {
  const p = find(piece), c = $('#sView'), th = solid(p), d = Math.min(devicePixelRatio || 1, 2), w = th ? Math.round(c.clientWidth * d) : 880, h = th ? Math.round(c.clientHeight * d) : 1100;
  if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  Art.paint(c, p.art, color, { design: sewn, limit, focus: th ? (wholeDress && p.art === 'thobe' ? 'full' : 'design') : 'full', rot: wholeDress && p.art === 'thobe' ? -.25 : 0 }); paintedAt = performance.now();
}
// the grid follows the finger at once; the picture beside it a few times a second
function drawBoard() {
  sewn = Design.sew(els); Art.board($('#sBoard'), sewn, color, els[chosen] && Design.box(els[chosen]));
  cancelAnimationFrame(studioReq); const go = () => { if (view !== 'studio') return; if (performance.now() - paintedAt < 110) studioReq = requestAnimationFrame(go); else paintPiece(); }; studioReq = requestAnimationFrame(go);
}
function drawStudio() {
  cancelAnimationFrame(playing); if (chosen >= els.length) chosen = -1; save('ghurza.design', { piece, els });
  const e = els[chosen], p = find(piece);
  $('#sPieces').innerHTML = CUSTOM.pieces.map(c => `<button role="radio" data-piece="${c.id}" aria-checked="${c.id === piece}" tabindex="${c.id === piece ? 0 : -1}">${pieceName(c.id)}</button>`).join('');
  $('#sParts').innerHTML = els.length ? els.map((x, i) => `<button data-part="${i}" aria-pressed="${i === chosen}">${esc(partName(x))}</button>`).join('') : `<span class="small">${T('الشبكة فاضية. اختر زخرفة أو اكتب اسمًا.')}</span>`;
  $('#sTools').hidden = !e;
  if (e) $('#sInk').innerHTML = [[0, 'ألوان الزخرفة'], [1, 'اللون الأساسي'], [3, 'اللون الثاني'], [4, 'لون الإضاءة']].map(([k, t]) => `<button role="radio" class="dot" data-ink="${k}" aria-checked="${e.c === k}" tabindex="${e.c === k ? 0 : -1}" aria-label="${T(t)}" style="--c:${k ? PAL[color].threads[k] : `conic-gradient(${[1, 3, 4].map((n, i) => `${PAL[color].threads[n]} ${i * 33.4}% ${i * 33.4 + 33.4}%`)})`}"><i></i></button>`).join('');
  $('#sBig').textContent = T(e?.s === 2 ? 'صغّرها' : 'كبّرها'); $('#sUndo').disabled = !past.length; $('#sClear').disabled = !els.length; $('#sAdd').disabled = $('#sPlay').disabled = !els.length;
  $('#sSizeRow').hidden = !p.sizes; $('#sLook').hidden = p.art !== 'thobe' || !scene; $('#sLook').textContent = T(wholeDress ? 'قرّب على الصدر' : 'شوف الثوب كامل');
  $('#sReady').innerHTML = READY.map((r, i) => `<button class="link" data-ready="${i}">${T(r.name)}</button>`).join('');
  drawBoard(); $('#sPrice').textContent = money(p.price + CUSTOM.fee); $('#sCount').textContent = `${sewn.count.toLocaleString('en-US')} ${T('غرزة بتصميمك')}`;
}
$('#sMotifs').innerHTML = PARTS.map(m => `<button data-new="${m.id}"><canvas width="184" height="184" data-motif="${m.id}" aria-hidden="true"></canvas><span></span></button>`).join('');
const nameMotifs = () => $$('#sMotifs span').forEach((s, i) => { s.textContent = lang === 'en' ? PARTS[i].en[0] : PARTS[i].name; });
const addName = t => { t = t.trim().replace(/\s+/g, ' ').slice(0, 14); if (!t) return false; addPart({ k: 'text', t, c: 4 }); return true; };
$('#sNameForm').onsubmit = e => { e.preventDefault(); if (addName($('#sName').value)) $('#sName').value = ''; else $('#sName').focus(); };
$('[data-view=studio]').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, refocus = s => $(s)?.focus();
  if (d.new) addPart({ k: d.new });
  else if (d.piece) { piece = d.piece; drawStudio(); refocus(`[data-piece="${piece}"]`); }
  else if (d.part) { chosen = +d.part === chosen ? -1 : +d.part; drawStudio(); refocus(`[data-part="${d.part}"]`); }
  else if (d.ink) { change(() => { els[chosen].c = +d.ink; }); refocus(`[data-ink="${d.ink}"]`); }
  else if (d.ready) change(() => { els = READY[d.ready].els.map(x => ({ c: 0, ...x })); chosen = -1; });
});
$('#sBig').onclick = () => change(() => { els[chosen].s = els[chosen].s === 2 ? 1 : 2; });
$('#sDrop').onclick = () => { change(() => { els.splice(chosen, 1); chosen = -1; }); $('#sBoard').focus(); };
$('#sFour').onclick = () => {
  if (els.length + 3 > Design.MAX) return toast(T('وصلت الحد، 16 قطعة في التصميم'));
  change(() => { const e = els[chosen], b = Design.box(e), x = Math.abs(e.x) > 4 ? Math.abs(e.x) : Math.min(13, 21 - (b.w >> 1)), y = Math.abs(e.y) > 4 ? Math.abs(e.y) : Math.min(12, 21 - (b.h >> 1)); els.splice(chosen, 1, ...[[-x, -y], [x, -y], [-x, y], [x, y]].map(([x, y]) => ({ ...e, x, y }))); });
};
$('#sUndo').onclick = () => { if (past.length) { els = JSON.parse(past.pop()); chosen = -1; drawStudio(); } };
$('#sClear').onclick = () => change(() => { els = []; chosen = -1; });
$('#sLook').onclick = () => { wholeDress = !wholeDress; drawStudio(); };
$('#sAdd').onclick = () => addToCart(piece, 1, els);
$('#sPlay').onclick = () => { // sews the design stitch by stitch
  cancelAnimationFrame(playing); cancelAnimationFrame(studioReq); if (calm.matches) return paintPiece();
  const t0 = performance.now(), time = clamp(sewn.n * 7, 1800, 6000), step = now => { const t = clamp((now - t0) / time); paintPiece(Math.round(sewn.n * t)); if (t < 1 && view === 'studio') playing = requestAnimationFrame(step); };
  if (small.matches) $('.sviewer').scrollIntoView({ block: 'start' }); playing = requestAnimationFrame(step);
};
{ // move parts with the finger, the mouse or the arrow keys
  const b = $('#sBoard'); let hold = null;
  const cell = e => { const r = b.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * Design.N) - Design.H, Math.floor((e.clientY - r.top) / r.height * Design.N) - Design.H]; };
  b.addEventListener('pointerdown', e => {
    const [x, y] = cell(e); let i = els.length - 1; for (; i >= 0; i--) { const q = Design.box(els[i]); if (x >= q.x - 1 && x <= q.x + q.w && y >= q.y - 1 && y <= q.y + q.h) break; }
    chosen = i; if (i >= 0) { hold = { x: x - els[i].x, y: y - els[i].y, was: JSON.stringify(els) }; b.setPointerCapture(e.pointerId); } drawStudio();
  });
  b.addEventListener('touchmove', e => { if (hold) e.preventDefault(); }, { passive: false }); // empty grid still scrolls the page
  b.addEventListener('pointermove', e => {
    if (!hold || !els[chosen]) return; let [x, y] = cell(e); x = clamp(x - hold.x, -21, 21); y = clamp(y - hold.y, -21, 21); if (Math.abs(x) < 2) x = 0; if (Math.abs(y) < 2) y = 0; // snaps to the middle lines
    if (x !== els[chosen].x || y !== els[chosen].y) { els[chosen].x = x; els[chosen].y = y; drawBoard(); }
  });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { if (hold && hold.was !== JSON.stringify(els)) past.push(hold.was); if (hold) { hold = null; drawStudio(); } });
  b.addEventListener('keydown', e => {
    const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); return $('#sUndo').click(); }
    if (!els[chosen]) return; if (m) { e.preventDefault(); change(() => { els[chosen].x += m[0]; els[chosen].y += m[1]; }); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); $('#sDrop').click(); }
  });
}
document.addEventListener('click', e => { // a designed piece in the cart or an order opens here again
  const b = e.target.closest('[data-open]'); if (!b) return; const o = JSON.parse(b.dataset.open);
  remember(); piece = o.id; els = Design.clean(o.els); chosen = -1; setColor(o.color, true); $('#cart').open && $('#cart').close(); if (view === 'studio') drawStudio(); else location.hash = 'studio';
});
// teaser on the home page
const teaser = () => { const c = $('#tView'), t = $('#tName').value.trim().slice(0, 14) || (lang === 'en' ? 'Salma' : 'سلمى'); c.dataset.design = JSON.stringify([{ k: 'text', t, x: 0, y: 10, s: 1, c: 4 }, ...[[-10, -11], [10, -11]].map(([x, y]) => ({ k: 'star', x, y, s: 1, c: 0 }))]); c.done = 0; if (c.near || warm) ask(c); };
let teaseT; $('#tName').oninput = () => { clearTimeout(teaseT); teaseT = setTimeout(teaser, 140); };
$('#tForm').onsubmit = e => { e.preventDefault(); const t = $('#tName').value.trim(); if (t) { remember(); teaser(); els = Design.clean(JSON.parse($('#tView').dataset.design)); piece = 'four-stars'; chosen = -1; } location.hash = 'studio'; };

/* ---------- saved, search, language ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-save]'), act = e.target.closest('[data-act]')?.dataset.act;
  if (b) {
    const id = b.dataset.save; saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; save('ghurza.saved', saved);
    $$(`[data-save="${id}"]`).forEach(x => x.setAttribute('aria-pressed', saved.includes(id))); if (view === 'saved') drawSaved();
  }
  if (act === 'search') { $('#menu').open && $('#menu').close(); $('#search').showModal(); $('#q').value = ''; drawSearch(); $('#q').focus(); }
  if (act === 'lang') setLang(lang === 'ar' ? 'en' : 'ar');
  const box = e.target.closest('[data-close]')?.closest('dialog') || (e.target.matches?.('#search,#sizeBox') ? e.target : null); if (box) box.close();
});
function drawSaved() { $('#savedGrid').innerHTML = saved.length ? saved.map(id => card(find(id))).join('') : `<p class="none">${T('لسا ما حفظت شيء. اضغط القلب على أي قطعة وبتلاقيها هون.')}</p>`; watch($('#savedGrid')); }
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const KIN = { هدايا: 'هدية gift present', شنط: 'شنطة حقيبة bag purse', أثواب: 'ثوب فستان dress thobe', بيت: 'ديكور home decor', 'شالات وأحزمة': 'شال حزام shawl scarf belt' }; // other words people type
const words = new Map(PRODUCTS.map(p => [p, plain([p.name, p.desc, p.type, ...Object.values(p.facts), p.en.name, p.en.desc, EN[p.type], KIN[p.type], ...p.en.facts].join(' '))]));
function drawSearch() {
  const q = plain($('#q').value).split(/\s+/).filter(Boolean).map(w => w.replace(/^ال(?=..)/, ''));
  const score = p => q.reduce((s, w) => s + (plain(p.name + ' ' + p.en.name).includes(w) ? 2 : 0), 0), hits = PRODUCTS.filter(p => q.every(w => words.get(p).includes(w))).sort((a, b) => score(b) - score(a)).slice(0, q.length ? 8 : 4);
  $('#hits').innerHTML = hits.length ? hits.map(p => `<a class="item" href="#${p.id}">${pic(p, 152, 190)}<div><h3>${nameOf(p)}</h3><span class="small">${T(p.type)}</span></div><span class="num">${money(p.price)}</span></a>`).join('') : `<p class="none">${T('ما لقينا شيء بهالاسم. جرّب «نجمة» أو «شنطة».')}</p>`; watch($('#hits'));
}
$('#q').oninput = drawSearch; $('#searchForm').onsubmit = e => { e.preventDefault(); $('#hits a')?.click(); };
$('#hits').onclick = e => { if (e.target.closest('a')) $('#search').close(); };
function setLang(l) {
  lang = l; save('ghurza.lang', l); translatePage(); drawPickers(); setColor(color, true); drawStatic(); drawGrid(); drawAreas(); drawContact(); drawCart(); nameMotifs(); teaser(); if (view === 'studio') drawStudio();
  $$('[data-act=lang]').forEach(b => { b.textContent = l === 'ar' ? 'English' : 'العربية'; b.lang = l === 'ar' ? 'en' : 'ar'; });
  $$('.err').forEach(e => { e.textContent = ''; }); $$('[aria-invalid=true]').forEach(e => e.setAttribute('aria-invalid', false));
  if (view === 'product' && product) { showProduct(product); paintProduct(); } if (view === 'order') drawOrder(); if (view === 'saved') drawSaved(); titleOf(); fit();
}
const titleOf = () => { const n = view === 'product' ? nameOf(product) : VIEWS[view] && T(VIEWS[view]); document.title = (n ? n + ' | ' : '') + T('غُرزة للتطريز'); };

/* ---------- views ---------- */
const VIEWS = { studio: 'صمّم قطعتك', checkout: 'الدفع', order: 'طلباتي', saved: 'المحفوظات', about: 'قصتنا', contact: 'احكي معنا', policies: 'التوصيل والإرجاع والخصوصية', project: 'كيف انبنى الموقع' };
let homeY = 0;
function route(first) {
  const h = location.hash.slice(1), p = find(h), next = p ? 'product' : VIEWS[h] ? h : 'home', was = view;
  if (was === 'home' && next !== 'home') homeY = lastY;
  view = next; $('#cart').open && $('#cart').close(); $('#menu').open && $('#menu').close();
  if ($('#search').open) $('#search').close();
  $$('[data-view]').forEach(m => { m.hidden = m.dataset.view !== view; });
  if (h !== 'order') justOrdered = false; if (view === 'saved') drawSaved(); if (view === 'studio') drawStudio();
  if (p) showProduct(p); titleOf(); if (view === 'checkout') { drawCheckout(); Art.paint($('#coArt'), 'tote', color); } if (view === 'order') drawOrder(); if (view === 'project') paintLab();
  if (view === 'home') { const el = h && h !== 'home' && document.getElementById(h); const jump = y => scrollTo({ top: y, behavior: 'instant' });
    if (el) el.scrollIntoView({ behavior: was === 'home' && !first ? 'auto' : 'instant' }); else if (h === 'home' && was === 'home' && !first) scrollTo({ top: 0 }); else jump(h === 'home' || first ? 0 : homeY); }
  else scrollTo({ top: 0, behavior: 'instant' });
  if (was !== view) shown = -1; // arrive in place, no replay of the story
  document.documentElement.classList.toggle('glide', view === 'home');
  if (p) paintProduct(); onScroll(); wake();
  if (!first && view !== 'home') { const t = $(`[data-view=${view}] h1`); t.tabIndex = -1; t.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => route());

/* ---------- the scroll story ---------- */
// p: progress, cam/target: camera, w: scene width that must stay visible, sx/sy: screen shift, r: turn
const KEYS = [
  { p: 0,   cam: [0, 1.75, 11.2],   target: [0, .2, 0],      w: 5.2, sx: .42, sy: 0,    r: -.4 },
  { p: .08, cam: [0, 1.6, 10],      target: [0, .32, 0],     w: 5.0, sx: .4,  sy: 0,    r: -.3 },
  { p: .25, cam: [.2, 1.7, 4.1],    target: [.1, 1.25, 1.0], w: .6,  sx: .3,  sy: 0,    r: .15 },
  { p: .37, cam: [.35, 1.6, 3.5],   target: [.15, 1.2, 1.0], w: .6,  sx: .26, sy: 0,    r: .4 },
  { p: .53, cam: [.4, .9, 6.6],     target: [0, .4, 0],      w: 2,   sx: .12, sy: 0,    r: 1.4 },
  { p: .7,  cam: [0, .6, 6.6],      target: [0, 0, 0],       w: 3,   sx: .38, sy: .02,  r: 2.6 },
  { p: .84, cam: [0, .5, 8.4],      target: [0, .03, 0],     w: 3.4, sx: .42, sy: -.02, r: 5.9 },
  { p: .94, cam: [0, .4, 8.8],      target: [0, .05, 0],     w: 3.4, sx: .42, sy: -.03, r: 5.95 },
  { p: 1,   cam: [0, .4, 8.8],      target: [0, .05, 0],     w: 3.4, sx: .42, sy: -.03, r: 5.95 },
];
// One continuous curve per value through all the keys (monotone cubic): the camera
// passes through each key without braking, and never overshoots it.
const curve = f => {
  const x = KEYS.map(k => k.p), y = KEYS.map(f), n = x.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 0; i < n; i++) {
    if (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0) { m.push(0); continue; }
    const a = x[i] - x[i - 1], b = x[i + 1] - x[i], u = 2 * b + a, v = b + 2 * a; m.push((u + v) / (u / d[i - 1] + v / d[i]));
  }
  return p => {
    let i = 0; while (i < n - 2 && p > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = clamp((p - x[i]) / h), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
};
const PATH = { cam: [0, 1, 2].map(j => curve(k => k.cam[j])), target: [0, 1, 2].map(j => curve(k => k.target[j])), w: curve(k => k.w), sx: curve(k => k.sx), sy: curve(k => k.sy), r: curve(k => k.r) };
/* end of path */
const acts = $$('.stage [data-from]').map(el => ({ el, a: +el.dataset.from, b: +el.dataset.to })), title = $('.stage h1'), stage = $('.stage');
let prog = 0, shown = -1, soft = 0, dragV = 0, quality = 1, slow = 0, quick = 0, lastY = 0, dragRot = 0, mouse = [0, 0], raf = 0, prev = 0, visible = true;
function onScroll() {
  if (scrollY !== lastY) scrolledAt = performance.now();
  lastY = scrollY; const s = $('#story'), room = s.offsetHeight - innerHeight;
  if (view === 'home') { prog = scene ? clamp(scrollY / room) : 0; visible = scrollY < s.offsetHeight; }
  const past = view !== 'home' || scrollY > s.offsetHeight - 80;
  $('#top').classList.toggle('on-dark', view === 'home' && prog < .9); $('#top').classList.toggle('solid', past && !(view === 'product' && !small.matches && solid(product)));
  wake();
}
function fit3d() {
  const d = Math.min(devicePixelRatio || 1, small.matches ? 1.75 : 2) * quality, W = stage.clientWidth, H = stage.clientHeight;
  if (scene && W) { const k = Math.min(1, Math.sqrt(2.1e6 / (W * H * d * d))); scene.resize(Math.round(W * d * k), Math.round(H * d * k)); }
}
function fit() {
  fit3d();
  if (view === 'product') paintProduct(); if (view === 'studio') paintPiece(); onScroll();
}
function pose(p) {
  const st = scene.state, cam = PATH.cam.map(f => f(p)), target = PATH.target.map(f => f(p)), asp = stage.clientWidth / stage.clientHeight, dist = Math.hypot(...cam.map((v, j) => v - target[j]));
  const phone = stacked.matches, wide = 2 * dist * Math.tan(st.fov * Math.PI / 360) * asp, k = Math.max(1, PATH.w(p) / (wide * (phone ? 1.12 : .72)));
  const shop = ease((p - .86) / .08), tree = 1 - ease(p / .2), bag = ease((p - .6) / .24), head = 76 / Math.max(300, stage.clientHeight), far = phone ? lerp(k, Math.max(k, 1.9), shop) : lerp(lerp(k, Math.max(k, 11.2 / wide), tree), Math.max(k, 7.4 / wide, .86 / (.97 - head)), bag); // beside the text the bag gets just under half the width, and stays below the header
  st.cam = cam.map((v, j) => target[j] + (v - target[j]) * far); st.target = target;
  st.shift = phone ? [0, lerp(.04 * tree + .2 * ease((p - .55) / .15), .43, shop)] : [PATH.sx(p) * (lang === 'en' ? 1 : -1), PATH.sy(p) - Math.max(0, head - .1) * 1.5 * bag];
  st.morph = clamp((p - .36) / .36); st.rot = PATH.r(p) + dragRot * shop;
  st.day = shop; const s = clamp((p - .4) / .42); st.strand = s > 0 && s < 1 ? [clamp(s * 1.9 - .9), clamp(s * 1.7)] : [0, 0];
}
function frame(now) {
  raf = 0; const dt = clamp((now - prev) / 1000 || .016, 0, .25); prev = now;
  if (view !== 'home') return;
  const was = shown; if (shown < 0 || calm.matches) shown = soft = prog;
  else { // filtered twice, so wheel notches ease in as well as out
    const k = 1 - Math.exp(-dt * 13); soft = lerp(soft, prog, k); shown = lerp(shown, soft, k);
    if (Math.abs(shown - prog) + Math.abs(soft - prog) < 1e-4) shown = soft = prog;
  }
  if (was !== shown) {
    for (const { el, a, b } of acts) { const o = Math.min(ease((shown - a) / .035), 1 - ease((shown - b) / .035)); el.style.opacity = o; el.style.visibility = o > .02 ? 'visible' : 'hidden'; }
    const o = 1 - ease((shown - .05) / .1); title.style.opacity = o; title.style.transform = `translateX(${(lang === 'en' ? -1 : 1) * shown * 300}px)`; $('.sun').style.opacity = o; $('.stage').style.setProperty('--veil', Math.min(1 - o, 1 - ease((shown - .68) / .1)).toFixed(2));
    $('.day').style.opacity = ease((shown - .86) / .08); $('#drag').classList.toggle('live', shown > .92);
  }
  if (!scene) return; const st = scene.state;
  const lk = [clamp(mouse[0] * .45, -.5, .5), clamp(mouse[1] * .22, -.2, .25)]; st.look = st.look.map((v, i) => lerp(v, lk[i], 1 - Math.exp(-dt * 4)));
  const wiping = st.wipe < 1; if (wiping) st.wipe = Math.min(1, st.wipe + dt / 1.1);
  if (!calm.matches) st.time += dt; st.grow = calm.matches || shown > .1 ? 1 : Math.min(1, (bornAt ||= performance.now(), performance.now() - bornAt) / 2600); // the tree is stitched from the ground up, once
  if (Math.abs(dragV) > 1e-3) { if (!dragging) dragRot += dragV * dt; dragV *= Math.exp(-dt * 3.2); wake(); }
  if (visible) { pose(shown); scene.render(); tune(dt); }
  if ((visible && !calm.matches && !document.hidden) || wiping || shown !== prog) wake();
}
// lower the 3D resolution if the device keeps missing frames, raise it again when there is room
function tune(dt) {
  if (dt > .2 || dt < .001) return;
  if (dt > .024) { slow++; quick = 0; } else { quick++; slow = Math.max(0, slow - .5); }
  const q = slow > 20 ? Math.max(.5, quality * .82) : quick > 600 ? Math.min(1, quality * 1.12) : quality;
  if (slow > 20 || quick > 600) slow = quick = 0;
  if (q !== quality) { quality = q; fit3d(); }
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => { prev = performance.now(); wake(); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm.matches) mouse = [e.clientX / innerWidth * 2 - (lang === 'en' ? 1.4 : .6), e.clientY / innerHeight * 2 - 1]; }, { passive: true });
dragger($('#drag'), d => { dragRot += d; wake(); }, v => { dragV = v; wake(); });

history.scrollRestoration = 'manual'; if (scene && !calm.matches) scene.state.grow = 0;
translatePage(); setLang(lang); setSize(size); watch($('[data-view=about]')); watch($('#sMotifs')); near.observe($('#tView')); drawCart(); fit(); route(true);
setTimeout(() => document.body.classList.add('ready'), 300);
setTimeout(() => { warm = true; repaintSoon(); }, 700);
Promise.all(['سلمى', 'Salma'].map(t => document.fonts?.load('500 20px "Readex Pro"', t))).catch(() => {}).then(() => { Design.forget(); teaser(); if (view === 'studio') drawStudio(); drawCart(); });
document.fonts?.ready.then(() => { $$('canvas[data-art=tote]').forEach(c => { c.done = 0; if (c.near) ask(c); }); if (view === 'checkout') Art.paint($('#coArt'), 'tote', color); });
}
