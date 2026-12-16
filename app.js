// ==========================================================================
// SUMO PROTOTYPE APP
// State, money maths, the seven screens and their interactions.
// Look and feel lives in the CSS files; sample content lives in data.js.
// ==========================================================================
{
const D = window.SUMO_DATA;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + n.toFixed(2);
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const clone = o => JSON.parse(JSON.stringify(o));
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Icons ----------------------------------------------------------------
const svg = (d, w = 20, sw = 2.4) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: svg('<path d="M15 18l-6-6 6-6"/>'),
  chev: svg('<path d="M9 18l6-6-6-6"/>', 18),
  check: svg('<path d="M20 6L9 17l-5-5"/>', 16, 3),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 18),
  x: svg('<path d="M18 6L6 18M6 6l12 12"/>', 14, 2.6),
  share: svg('<path d="M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>'),
  upload: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>', 22, 2),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>', 18),
};
const logo = (cls = '') => `<span class="logo ${cls}" role="img" aria-label="Sumo">${window.SUMO_LOGO}</span>`;

// ---- State ----------------------------------------------------------------
let S;
function reset() {
  S = {
    bill: clone(D.bill), people: clone(D.people), handles: clone(D.handles),
    paid: clone(D.paid),   // confirmed by the organizer: id -> method
    said: {},              // friend tapped "I've paid": id -> method
    me: D.friend, message: null, nudges: {}, adding: false,
    scanning: false, lastPaid: null,
  };
}
reset();

const person = id => S.people.find(p => p.id === id);
const org = () => person(D.organizer);
const friends = () => S.people.filter(p => p.id !== D.organizer);
const subtotal = () => r2(S.bill.items.reduce((a, i) => a + i.price, 0));
const tip = () => r2(subtotal() * S.bill.tipPct / 100);
const total = () => r2(subtotal() + S.bill.tax + tip());
const itemsFor = id => r2(S.bill.items.reduce((a, i) => i.claims.includes(id) ? a + i.price / i.claims.length : a, 0));
const shareOf = id => { const st = subtotal(), it = itemsFor(id); return st ? r2(it + it * (S.bill.tax + tip()) / st) : 0; };
const owed = () => r2(friends().reduce((a, p) => a + shareOf(p.id), 0));
const back = () => r2(friends().filter(p => S.paid[p.id]).reduce((a, p) => a + shareOf(p.id), 0));
const link = () => `${D.domain}/b/${D.billCode}`;
const unpaid = () => friends().filter(p => !S.paid[p.id]);
const nextColor = () => { const used = S.people.map(p => p.color); for (let c = 1; c <= 8; c++) if (!used.includes(c)) return c; return (S.people.length % 8) + 1; };

// ---- Small builders -------------------------------------------------------
const o = (p, size = 'sm', cls = '', i = 0) => `<span class="o o-${size} ${cls}" style="--c:var(--person-${p.color});--i:${i}"></span>`;
function seesaw(people, raised = () => false, extra = () => '') {
  return `<div class="seesaw" aria-hidden="true"><div class="seesaw-os">${people.map((p, i) => o(p, 'md', (raised(p) ? 'is-up ' : '') + extra(p), i)).join('')}</div><span class="seesaw-bar"></span></div>`;
}
const top = (backTo, mid = logo(), right = '<span class="spacer"></span>') =>
  `<header class="topbar">${backTo ? `<button class="icon-btn" data-act="go" data-to="${backTo}" aria-label="Back">${I.back}</button>` : '<span class="spacer"></span>'}${mid}${right}</header>`;

// ---- Screens --------------------------------------------------------------
const STEPS = [
  { id: 'scan', t: 'Scan the Receipt', r: 'Organizer' },
  { id: 'review', t: 'Check the Items', r: 'Organizer' },
  { id: 'share', t: 'Add People and Share', r: 'Organizer' },
  { id: 'claim', t: 'Claim What You Had', r: 'Friend' },
  { id: 'pay', t: 'Pay Back', r: 'Friend' },
  { id: 'dashboard', t: 'Who Has Paid', r: 'Organizer' },
  { id: 'settled', t: 'Everyone Square', r: 'Everyone' },
];

const SCREENS = {
  scan() {
    const b = S.bill;
    const lines = [
      ...b.items.map(i => [i.short || i.name, i.price]),
    ];
    let k = 0;
    const L = (a, v, cls = '') => `<div class="r-line ${cls}" style="--i:${k++}"><span>${esc(a)}</span><span>${v.toFixed(2)}</span></div>`;
    return { tone: 'dark', theme: 'camera', html: `
      <header class="topbar">
        <span><button class="link-btn" data-act="toast" data-msg="Cancel goes back to your bills in the real app">Cancel</button></span>
        <span class="cam-title">New Bill</span><span></span>
      </header>
      <div class="viewfinder ${S.scanning ? 'is-scanning' : ''}">
        <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
        <div class="receipt" aria-label="Sample receipt">
          <div class="r-head">${esc(b.place.toUpperCase())}</div>
          <div class="r-sub">${esc(b.date)} · ${esc(b.table)}</div>
          <div class="r-rule"></div>
          ${lines.map(([a, v]) => L(a, v)).join('')}
          <div class="r-rule"></div>
          ${L('Subtotal', subtotal())}${L('Tax', b.tax)}${L('Tip', tip())}${L('TOTAL', total(), 'r-total')}
        </div>
        <div class="scanline"></div>
      </div>
      <div class="cam-bottom ${S.scanning ? 'is-scanning-ui' : ''}">
        <p class="cam-hint" aria-live="polite">${S.scanning ? 'Reading items, tax and tip…' : 'Fit the whole receipt in the frame. Sumo reads the items, tax and tip.'}</p>
        <div class="cam-controls">
          <label class="link-btn" style="cursor:pointer">${I.upload} Upload<input type="file" accept="image/*" hidden data-change="upload"></label>
          <button class="shutter" data-act="shoot" aria-label="Take photo"><span></span></button>
          <button class="link-btn" data-act="go" data-to="review">Type It In</button>
        </div>
      </div>` };
  },

  review() {
    const items = S.bill.items;
    return { html: `
      ${top('scan')}
      <div class="body">
        <div class="stack">
          <span class="pill pill-brand">${I.check} Sumo Read ${items.length} Item${items.length === 1 ? '' : 's'}</span>
          <h1>${esc(S.bill.title)}</h1>
          <p class="sub">Tap anything that looks off.</p>
        </div>
        <div class="card list">
          ${items.map(i => `<button class="row" data-act="edit" data-id="${i.id}">
            <span class="grow" style="flex-direction:row;align-items:center">${esc(i.name)}${i.flag ? `<span class="pill pill-warn">${esc(i.flag)}</span>` : ''}</span>
            <span class="amt">${money(i.price)}</span></button>`).join('')}
        </div>
        <button class="link-btn add-btn" data-act="edit" data-id="">${I.plus} Add an Item</button>
        <div class="totals">
          <div><span>Subtotal</span><span class="money">${money(subtotal())}</span></div>
          <div><span>Tax</span><span class="money">${money(S.bill.tax)}</span></div>
          <div><span>Tip</span>
            <span class="seg" role="group" aria-label="Tip">${[15, 18, 20, 22].map(p => `<button data-act="tip" data-p="${p}" aria-pressed="${p === S.bill.tipPct}">${p}%</button>`).join('')}</span>
            <span class="money">${money(tip())}</span></div>
          <div class="grand"><span>Total</span><span class="big money">${money(total())}</span></div>
        </div>
      </div>
      <footer class="foot"><button class="btn btn-primary" data-act="go" data-to="share">Looks Right</button></footer>` };
  },

  share() {
    const msg = S.message ?? fill(D.copy.share, { org: org().name, title: S.bill.title, link: link() });
    return { html: `
      ${top('review', `<span class="topbar-title">${esc(S.bill.title)} · ${money(total())}</span>`)}
      <div class="body">
        <h1>Who Was There?</h1>
        ${seesaw(S.people)}
        <div class="chips">
          ${S.people.map(p => p.id === D.organizer
            ? `<span class="chip">${o(p)}${esc(p.name)} <span class="small">(you)</span></span>`
            : `<button class="chip" data-act="remove-person" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">${o(p)}${esc(p.name)}<span class="x">${I.x}</span></button>`).join('')}
          ${S.adding
            ? `<form class="chip chip-input" data-submit="add-person">${o({ color: nextColor() })}<input id="new-name" name="n" placeholder="Name" maxlength="20" autocomplete="off" enterkeyhint="done" aria-label="New person's name"></form>`
            : `<button class="chip chip-dashed" data-act="adding">${I.plus} Add Name</button>`}
        </div>
        <div class="card card-pad stack">
          <span class="label">Pay Me Back With</span>
          ${S.handles.map(h => `<div class="handle-row"><b>${esc(h.app)}</b>${h.handle
            ? `<span>${esc(h.handle)}</span>` : `<button class="link-btn" data-act="add-handle" data-app="${esc(h.app)}">Add</button>`}</div>`).join('')}
        </div>
        <div class="stack">
          <label class="label" for="msg">Your Message</label>
          <textarea id="msg" class="bubble" rows="4" data-input="message">${esc(msg)}</textarea>
        </div>
      </div>
      <footer class="foot"><button class="btn btn-primary" data-act="send-link">${I.share} Share to Group Chat</button></footer>` };
  },

  claim() {
    if (!person(S.me)) S.me = friends()[0]?.id;
    const me = person(S.me);
    if (!me) return { html: `${top('share')}<div class="body"><h1>Add a Friend First</h1><p class="sub">Go back and add who was there.</p></div>` };
    const row = i => {
      const mine = i.claims.includes(me.id), n = i.claims.length;
      const others = i.claims.filter(id => id !== me.id).map(person).filter(Boolean);
      let meta;
      if (mine && n === 2) meta = `Split with ${esc(others[0].name)} · ${money(i.price / 2)} each`;
      else if (mine && n > 2) meta = `Split ${n} ways · ${money(i.price / n)} each`;
      else if (!mine && others.length) meta = `<span class="who">${others.map(p => o(p, 'xs')).join('')} ${others.map(p => esc(p.name)).join(', ')}</span>`;
      else if (!mine) meta = 'Nobody yet';
      return `<button class="row claim-row" role="checkbox" aria-checked="${mine}" data-act="claim" data-id="${i.id}">
        <span class="box">${I.check}</span>
        <span class="grow"><span class="row-title">${esc(i.name)}</span>${meta ? `<span class="small">${meta}</span>` : ''}</span>
        <span class="amt">${money(i.price)}</span></button>`;
    };
    const mineCount = S.bill.items.filter(i => i.claims.includes(me.id)).length;
    return { html: `
      <header class="topbar center">${logo('logo-sm')}</header>
      <div class="body">
        <div class="stack">
          <h1>${esc(org().name)} Covered ${esc(S.bill.title)}</h1>
          <p class="sub">No app, no account. Just tap what you had.</p>
        </div>
        <div class="stack">
          <span class="label">Which One Are You?</span>
          <div class="chips">${friends().map(p => `<button class="chip" aria-pressed="${p.id === me.id}" data-act="me" data-id="${p.id}">${o(p)}${esc(p.name)}</button>`).join('')}</div>
        </div>
        <div class="stack">
          <span class="label">What Did You Have?</span>
          <div class="card claim-list">${S.bill.items.map(row).join('')}</div>
        </div>
      </div>
      <footer class="foot foot-bar">
        <div class="total"><span class="small">Your Share With Tax and Tip</span><span class="big">${money(shareOf(me.id))}</span></div>
        <button class="btn btn-primary btn-auto" data-act="go" data-to="pay" ${mineCount ? '' : 'disabled'}>Next</button>
      </footer>` };
  },

  pay() {
    const me = person(S.me) || friends()[0];
    if (!me) return SCREENS.claim();
    const amt = shareOf(me.id), items = itemsFor(me.id), done = S.said[me.id] || S.paid[me.id];
    const methods = S.handles.filter(h => h.handle);
    return { html: `
      ${top('claim', `<span class="topbar-title">${esc(S.bill.title)}</span>`)}
      <div class="body">
        <div class="hero-card">
          <div class="drop ${done ? 'landed' : ''}" aria-hidden="true">
            ${o(me, 'lg')}<span class="string"></span><span class="mini-bar"></span>
          </div>
          <div class="stack" style="align-items:center;gap:2px">
            <span class="hero-sub">${done ? `Nice one, ${esc(me.name)}. You're square.` : `${esc(me.name)}, you owe ${esc(org().name)}`}</span>
            <span class="hero-amt">${money(amt)}</span>
          </div>
          <div class="hero-lines">
            <div><span>Your Items</span><span class="money">${money(items)}</span></div>
            <div><span>Your Share of Tax and Tip</span><span class="money">${money(r2(amt - items))}</span></div>
          </div>
        </div>
        ${done ? `<div class="done-note">${esc(org().name)} gets a heads-up to confirm it.</div>` : `
        <div class="stack">
          <span class="label">Pay ${esc(org().name)} With</span>
          ${methods.map(h => `<button class="method" data-act="method" data-app="${esc(h.app)}"><span>${esc(h.app)}</span><span>${esc(h.handle)} ${I.chev}</span></button>`).join('')}
          <p class="small" style="text-align:center;padding:0 12px">Opens the app with ${money(amt)} and “${esc(S.bill.title)}” already filled in.</p>
        </div>`}
      </div>
      <footer class="foot">${done
        ? `<button class="btn btn-primary" data-act="go" data-to="dashboard">See ${esc(org().name)}'s Side</button>`
        : `<button class="btn btn-outline" data-act="i-paid">I've Paid ${esc(org().name)}</button>`}</footer>` };
  },

  dashboard() {
    const fr = friends(), paidN = fr.filter(p => S.paid[p.id]).length, ow = owed(), bk = back();
    const pct = ow ? Math.round(bk / ow * 100) : 0;
    const left = unpaid();
    const target = left[0];
    const rowFor = p => {
      const amt = shareOf(p.id);
      if (S.paid[p.id]) return `<div class="row">${o(p, 'sm')}<span class="grow"><span class="row-title">${esc(p.name)}</span><span class="small">${money(amt)} · paid by ${esc(S.paid[p.id])}</span></span><span class="paid-tag">${I.check} Paid</span></div>`;
      if (S.said[p.id]) return `<div class="row">${o(p, 'sm')}<span class="grow"><span class="row-title">${esc(p.name)}</span><span class="small">Says they paid ${money(amt)} by ${esc(S.said[p.id])}</span></span><button class="btn btn-primary btn-sm" data-act="confirm" data-id="${p.id}">Got It</button></div>`;
      const status = itemsFor(p.id) ? `Owes ${money(amt)} · opened it` : 'Hasn’t claimed yet';
      return `<div class="row">${o(p, 'sm')}<span class="grow"><span class="row-title">${esc(p.name)}</span><span class="small">${status}</span></span><button class="btn btn-outline btn-sm" data-act="confirm" data-id="${p.id}">Mark Paid</button></div>`;
    };
    let nudge = '';
    if (target && !S.said[target.id]) {
      const tpl = left.length === 1 ? D.copy.nudgeLast : D.copy.nudge;
      const text = S.nudges[target.id] ?? fill(tpl, { name: target.name, amount: money(shareOf(target.id)), org: org().name, title: S.bill.short || S.bill.title, link: link() });
      nudge = `<section class="nudge">
        <h2>Give ${esc(target.name)} a Friendly Nudge</h2>
        <textarea rows="4" data-input="nudge" data-id="${target.id}" aria-label="Nudge message">${esc(text)}</textarea>
        <button class="btn btn-primary" data-act="nudge" data-id="${target.id}">Send From My Phone</button>
        <p class="note">Sumo never texts anyone. It goes from your phone, in your words.</p>
      </section>`;
    }
    return { html: `
      ${top(null, logo('logo-sm'), `<button class="link-btn" data-act="toast" data-msg="All bills comes after version 1">All Bills</button>`).replace('<span class="spacer"></span>', '')}
      <div class="body">
        <h1>${esc(S.bill.title)}</h1>
        <div class="card card-pad stack" style="gap:var(--space-4)">
          ${seesaw(S.people, p => p.id !== D.organizer && !S.paid[p.id])}
          <div class="progress-row">
            <span class="big">${money(bk)} <small>of ${money(ow)} back</small></span>
            <span class="paid-count">${paidN} of ${fr.length} Paid</span>
          </div>
          <div class="meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Paid back"><i style="width:${pct}%"></i></div>
        </div>
        <div class="card list">${fr.map(rowFor).join('')}</div>
        ${nudge}
      </div>` };
  },

  settled() {
    const last = person(S.lastPaid) || person(D.friend) || friends()[0];
    const colors = ['var(--on-brand)', 'var(--accent)', 'var(--brand-deeper)', '#FFD84A', 'var(--person-3)', 'var(--person-4)'];
    const bits = Array.from({ length: 26 }, (_, i) => {
      const c = colors[i % colors.length], round = i % 3 === 0;
      return `<i style="--x:${(i * 37) % 100}%;--y:${(i * 53) % 90}%;--c:${c};--d:${3 + (i % 5) * 0.7}s;--delay:${-(i * 0.43) % 4}s;--spin:${(i % 2 ? 1 : -1) * (180 + i * 20)}deg;--w:${round ? 9 : 6}px;--h:${round ? 9 : 16}px;--r:${round ? '50%' : '2px'}"></i>`;
    }).join('');
    return { theme: 'brand', html: `
      <div class="confetti" aria-hidden="true">${bits}</div>
      <header class="topbar center">${logo('logo-on-brand')}</header>
      <div class="body">
        ${seesaw(S.people, () => false, p => p.id === last?.id ? 'last' : '')}
        <h1>Everyone Square.</h1>
        <p class="sub">${last ? `${esc(last.name)} just paid. ` : ''}${esc(org().name)} got back all ${money(owed())} for ${esc(S.bill.title)}.</p>
      </div>
      <footer class="foot">
        <button class="btn btn-ink" data-act="restart">Split Another Bill</button>
        <button class="link-btn" data-act="tell">Tell the Group</button>
      </footer>` };
  },
};

// ---- Rendering and routing -----------------------------------------------
const screenEl = $('#screen'), phone = $('#phone');
const current = () => { const h = location.hash.slice(1); return SCREENS[h] ? h : 'scan'; };
function go(name) { closeSheet(); if (current() === name) render(true); else location.hash = name; }
function render(animate = false) {
  const name = current();
  const keep = !animate && $('.body', screenEl)?.scrollTop;
  const s = SCREENS[name]();
  screenEl.className = `screen theme-${s.theme || 'light'}${animate ? ' enter' : ''}`;
  screenEl.innerHTML = s.html;
  phone.dataset.tone = s.tone || 'light';
  if (keep) $('.body', screenEl).scrollTop = keep;
  document.querySelectorAll('#steps a').forEach(a => a.dataset.id === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
addEventListener('hashchange', () => { document.body.classList.remove('menu-open'); render(true); });

$('#steps').innerHTML = STEPS.map((s, i) => `<a href="#${s.id}" data-id="${s.id}"><span class="n">${i + 1}</span><span class="t">${s.t}</span><span class="r">${s.r}</span></a>`).join('');
document.querySelectorAll('[data-logo]').forEach(el => el.innerHTML = window.SUMO_LOGO);

// ---- Sheet and toast -----------------------------------------------------
const overlay = $('#overlay');
function openSheet(html) {
  overlay.innerHTML = `<button class="scrim" data-act="close" aria-label="Close"></button><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  requestAnimationFrame(() => { overlay.classList.add('open'); $('.sheet input, .sheet .btn', overlay)?.focus({ preventScroll: true }); });
}
function closeSheet() { overlay.classList.remove('open'); setTimeout(() => { if (!overlay.classList.contains('open')) overlay.innerHTML = ''; }, 300); }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }

// ---- Actions --------------------------------------------------------------
function finishScan() {
  if (S.scanning) return;
  S.scanning = true; render();
  setTimeout(() => { S.scanning = false; go('review'); }, reduced ? 300 : 1900);
}
function editSheet(id) {
  const it = S.bill.items.find(i => i.id === id);
  openSheet(`<h2>${it ? 'Fix This Item' : 'Add an Item'}</h2>
    <form class="stack" style="gap:var(--space-4)" data-submit="save-item" data-id="${it ? it.id : ''}">
      ${it?.flag ? `<p class="small">Sumo wasn’t sure about this one. Check the name and price.</p>` : ''}
      <div class="field-row">
        <label class="field"><span class="label">Item</span><input name="name" value="${esc(it?.name || '')}" required maxlength="40"></label>
        <label class="field"><span class="label">Price</span><input name="price" inputmode="decimal" value="${it ? it.price.toFixed(2) : ''}" required pattern="[0-9]*[.,]?[0-9]{0,2}"></label>
      </div>
      <div class="actions">
        <button class="btn btn-primary" type="submit">${it ? 'Save' : 'Add Item'}</button>
        ${it ? `<button class="btn btn-ghost" type="button" data-act="delete-item" data-id="${it.id}">Remove Item</button>` : ''}
      </div>
    </form>`);
}
function payDetails(app) {
  const h = S.handles.find(x => x.app === app), me = person(S.me), amt = shareOf(me.id).toFixed(2), note = encodeURIComponent(S.bill.title);
  const handle = h.handle.replace(/^[@$]/, '');
  const url = { Venmo: `https://venmo.com/${handle}?txn=pay&amount=${amt}&note=${note}`, 'Cash App': `https://cash.app/$${handle}/${amt}`, PayPal: `https://paypal.me/${handle}/${amt}` }[app];
  openSheet(`<h2>Off to ${esc(app)}</h2>
    <p class="sub">In the real app this opens ${esc(app)} with everything filled in. Sumo never touches the money.</p>
    <div class="kv"><div><span>To</span><span>${esc(h.handle)}</span></div><div><span>Amount</span><span>$${amt}</span></div><div><span>Note</span><span>${esc(S.bill.title)}</span></div></div>
    <div class="deep-link">${esc(url)}</div>
    <div class="actions">
      <button class="btn btn-primary" data-act="i-paid" data-method="${esc(app)}">I Paid in ${esc(app)}</button>
      <button class="btn btn-ghost" data-act="close">Not Yet</button>
    </div>`);
}

const ACTIONS = {
  go: d => go(d.to),
  toast: d => toast(d.msg),
  close: () => closeSheet(),
  menu: () => document.body.classList.toggle('menu-open'),
  restart: () => { reset(); closeSheet(); document.body.classList.remove('menu-open'); go('scan'); },
  shoot: finishScan,
  edit: d => editSheet(d.id),
  'delete-item': d => { S.bill.items = S.bill.items.filter(i => i.id !== d.id); closeSheet(); render(); toast('Item removed'); },
  tip: d => { S.bill.tipPct = +d.p; render(); },
  adding: () => { S.adding = true; render(); $('#new-name')?.focus(); },
  'remove-person': d => {
    if (friends().length <= 1) return toast('Keep at least one friend on the bill');
    const p = person(d.id);
    S.people = S.people.filter(x => x.id !== d.id);
    S.bill.items.forEach(i => i.claims = i.claims.filter(c => c !== d.id));
    delete S.paid[d.id]; delete S.said[d.id];
    render(); toast(`${p.name} removed`);
  },
  'add-handle': d => openSheet(`<h2>Add ${esc(d.app)}</h2>
    <form class="stack" style="gap:var(--space-4)" data-submit="save-handle" data-app="${esc(d.app)}">
      <label class="field"><span class="label">Your ${esc(d.app)} Username</span><input name="h" placeholder="jeffw" required maxlength="30" autocomplete="off"></label>
      <button class="btn btn-primary" type="submit">Save</button></form>`),
  'send-link': async () => {
    const msg = $('#msg')?.value || '';
    const ok = await copy(msg);
    openSheet(`<h2>Link Ready</h2>
      <div class="link-box"><span>${esc(link())}</span>${I.copy}</div>
      <p class="sub">${ok ? 'Your message and link are copied. Paste them in the group chat.' : 'Copy your message and paste it in the group chat.'} Friends open it in their browser. No app, no sign-up.</p>
      <div class="actions">
        <button class="btn btn-primary" data-act="go" data-to="claim">See What Friends See</button>
        <button class="btn btn-ghost" data-act="copy-msg">Copy Again</button>
      </div>`);
  },
  'copy-msg': async () => toast(await copy($('#msg')?.value || '') ? 'Copied' : 'Copy didn’t work here'),
  me: d => { S.me = d.id; render(); },
  claim: d => {
    const it = S.bill.items.find(i => i.id === d.id);
    it.claims = it.claims.includes(S.me) ? it.claims.filter(c => c !== S.me) : [...it.claims, S.me];
    render();
  },
  method: d => payDetails(d.app),
  'i-paid': d => { S.said[S.me] = d.method || 'cash'; closeSheet(); render(); },
  confirm: d => {
    S.paid[d.id] = S.said[d.id] || 'cash or other'; delete S.said[d.id]; S.lastPaid = d.id;
    render();
    if (!unpaid().length) setTimeout(() => go('settled'), reduced ? 200 : 1100);
    else toast(`${person(d.id).name} is square`);
  },
  nudge: async d => {
    const text = $('.nudge textarea')?.value || '';
    const ok = await copy(text);
    toast(ok ? `Copied. Paste it into your chat with ${person(d.id).name}.` : 'Copy the message and send it from your phone');
  },
  tell: async () => toast(await copy(fill(D.copy.tell, { title: S.bill.title })) ? 'Copied. Paste it in the group chat.' : 'Copy didn’t work here'),
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  e.preventDefault();
  ACTIONS[el.dataset.act]?.(el.dataset, el);
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  if (f.dataset.submit === 'add-person') {
    const name = (v.n || '').trim();
    if (!name) { S.adding = false; return render(); }
    S.people.push({ id: 'p' + Date.now(), name, color: nextColor() });
    render(); $('#new-name')?.focus();
  }
  if (f.dataset.submit === 'save-item') {
    const price = parseFloat(String(v.price).replace(',', '.'));
    if (!v.name.trim() || !(price >= 0)) return toast('Add a name and a price');
    const it = S.bill.items.find(i => i.id === f.dataset.id);
    if (it) Object.assign(it, { name: v.name.trim(), short: v.name.trim(), price: r2(price), flag: null });
    else S.bill.items.push({ id: 'i' + Date.now(), name: v.name.trim(), price: r2(price), claims: [] });
    closeSheet(); render();
  }
  if (f.dataset.submit === 'save-handle') {
    const h = S.handles.find(x => x.app === f.dataset.app);
    const raw = v.h.trim().replace(/^[@$]/, '');
    h.handle = (f.dataset.app === 'Venmo' ? '@' : f.dataset.app === 'Cash App' ? '$' : 'paypal.me/') + raw;
    closeSheet(); render();
  }
});
document.addEventListener('input', e => {
  const t = e.target.dataset.input;
  if (t === 'message') S.message = e.target.value;
  if (t === 'nudge') S.nudges[e.target.dataset.id] = e.target.value;
});
document.addEventListener('change', e => { if (e.target.dataset.change === 'upload') finishScan(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeSheet(); if (S.adding) { S.adding = false; render(); } document.body.classList.remove('menu-open'); }
});

// ---- Tweak panel: edits tokens live --------------------------------------
const TWEAKS = [
  { v: '--brand', l: 'Logo Green', t: 'color' },
  { v: '--brand-deep', l: 'Buttons and Links', t: 'color' },
  { v: '--accent', l: 'Nudge Accent', t: 'color' },
  { v: '--ground', l: 'Background', t: 'color' },
  { v: '--ink', l: 'Text and Bar', t: 'color' },
  { v: '--font-display', l: 'Headings', t: 'select', o: ['"MG12", "Nunito", ui-rounded, system-ui, sans-serif', '"Nunito", ui-rounded, system-ui, sans-serif', '"Fredoka", system-ui, sans-serif', '"Baloo 2", system-ui, sans-serif', '"Outfit", system-ui, sans-serif', '"DM Sans", system-ui, sans-serif', '"Inter", system-ui, sans-serif'] },
  { v: '--font-body', l: 'Body Text', t: 'select', o: ['"Inter", system-ui, -apple-system, sans-serif', '"MG12", "Inter", system-ui, sans-serif', '"DM Sans", system-ui, sans-serif', '"Nunito", system-ui, sans-serif', '"Outfit", system-ui, sans-serif'] },
  { v: '--weight-display', l: 'Heading Weight', t: 'range', min: 400, max: 1000, step: 100 },
  { v: '--radius-scale', l: 'Roundness', t: 'range', min: 0.2, max: 1.8, step: 0.1 },
];
const KEY = 'sumo-proto-tokens-v1';
const root = document.documentElement;
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { saved = {}; }
const defaults = Object.fromEntries(TWEAKS.map(t => [t.v, getComputedStyle(root).getPropertyValue(t.v).trim()]));
const fontName = f => f.split(',')[0].replace(/"/g, '').replace('MG12', 'Mg¹²');
function applyTweaks() { TWEAKS.forEach(t => saved[t.v] ? root.style.setProperty(t.v, saved[t.v]) : root.style.removeProperty(t.v)); }
function drawTweaks() {
  $('#tw-controls').innerHTML = TWEAKS.map(t => {
    const val = saved[t.v] || defaults[t.v], id = 'tw' + t.v;
    const ctl = t.t === 'color' ? `<input type="color" id="${id}" data-tw="${t.v}" value="${esc(val.toUpperCase().length === 7 ? val : '#000000')}">`
      : t.t === 'select' ? `<select id="${id}" data-tw="${t.v}">${[...new Set([val, ...t.o])].map(f => `<option value="${esc(f)}" ${f === val ? 'selected' : ''}>${esc(fontName(f))}</option>`).join('')}</select>`
      : `<input type="range" id="${id}" data-tw="${t.v}" min="${t.min}" max="${t.max}" step="${t.step}" value="${esc(val)}">`;
    return `<label class="tw" for="${id}"><span>${t.l}</span>${ctl}</label>`;
  }).join('');
}
document.addEventListener('input', e => {
  const v = e.target.dataset.tw; if (!v) return;
  saved[v] = e.target.value; applyTweaks();
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
});
const cssOut = () => `:root {\n${Object.entries(saved).filter(([k, v]) => v && v !== defaults[k]).map(([k, v]) => `  ${k}: ${v};`).join('\n') || '  /* no changes yet */'}\n}`;
ACTIONS['tw-copy'] = async () => { const out = $('#tw-out'); out.hidden = false; out.value = cssOut(); out.select(); toast(await copy(out.value) ? 'Copied. Paste over the matching lines in tokens.css.' : 'Select the text below and copy it'); };
ACTIONS['tw-reset'] = () => { saved = {}; try { localStorage.removeItem(KEY); } catch {} applyTweaks(); drawTweaks(); $('#tw-out').hidden = true; };
applyTweaks(); drawTweaks();

render(true);
}
