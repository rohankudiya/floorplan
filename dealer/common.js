// Shared by the dealer app, the client page and the side-by-side demo. No server: the chosen flats travel inside the link,
// and pages open in the same browser stay in step through localStorage.
export const FLATS = [
  {id:'a', name:'Shivalaya Heights', area:'Chembur', near:'Chembur station 9 min paidal', bhk:2, cr:1.65, sqft:720, floor:'9 / 14', age:'4 saal purana', has:['Lift', 'Car parking', 'Power backup', '24x7 security']},
  {id:'b', name:'Gulmohar Society', area:'Kurla East', near:'Kurla station 12 min paidal', bhk:1, cr:.92, sqft:430, floor:'4 / 7', age:'11 saal purana', has:['Lift', 'Bike parking', '24 ghante paani', 'Society office']},
  {id:'c', name:'Sparsh Residency', area:'Ghatkopar East', near:'Metro station 7 min paidal', bhk:2, cr:1.9, sqft:780, floor:'12 / 18', age:'2 saal purana', has:['Lift', 'Car parking', 'Gym', 'Power backup']},
  {id:'d', name:'Lakeside Court', area:'Powai', near:'Powai lake 10 min paidal', bhk:3, cr:3.1, sqft:1150, floor:'17 / 24', age:'3 saal purana', has:['2 car parking', 'Gym', 'Swimming pool', 'Power backup']},
  {id:'e', name:'Amar Kunj', area:'Kurla West', near:'BKC 15 min gaadi se', bhk:2, cr:1.35, sqft:610, floor:'5 / 9', age:'8 saal purana', has:['Lift', 'Car parking', '24 ghante paani', 'CCTV']},
  {id:'f', name:'Orchid Terrace', area:'Vikhroli', near:'Vikhroli station 8 min paidal', bhk:2, cr:1.55, sqft:690, floor:'11 / 16', age:'5 saal purana', has:['Lift', 'Car parking', 'Kids play area', '24x7 security']},
  {id:'g', name:'Parijat Enclave', area:'Mulund West', near:'Mulund station 14 min paidal', bhk:3, cr:2.4, sqft:1020, floor:'15 / 21', age:'Naya, OC mila hua', has:['2 car parking', 'Gym', 'Garden', 'Power backup']},
  {id:'h', name:'Palm Nivas', area:'Chembur', near:'Monorail 6 min paidal', bhk:1, cr:1.08, sqft:460, floor:'3 / 8', age:'6 saal purana', has:['Lift', 'Bike parking', 'CCTV', '24 ghante paani']}
];
export const SHOTS = ['Living room', 'Bedroom', 'Kitchen', 'Building'];
export const pics = f => ['2', '3', '4', '1'].map(n => `img/${f.pic || f.id}${n}.webp`);
export const WHY = {budget:'Budget se zyada', area:'Location door hai', size:'Size chhota hai', floor:'Floor pasand nahi', other:'Kuch aur'};
export const SLOTS = ['Subah 11 baje', 'Dopahar 2 baje', 'Shaam 5 baje', 'Shaam 7 baje'];
export const money = c => c >= 1 ? `₹${+c.toFixed(2)} Cr` : `₹${Math.round(c * 100)} Lakh`;

export const $ = (s, r = document) => r.querySelector(s);
/** build an element; text is always set as text, never as HTML */
export function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) n[k] = v; else if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat(9).filter(x => x != null && x !== false)); return n;
}

/* ---------- link: a small JSON record in the part after #, which browsers do not send to the server */
const enc = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch (e) { return null; } };
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n) : '';
const digits = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 10 ? '91' + d : d.length >= 11 && d.length <= 14 ? d.replace(/^0(?=\d{10}$)/, '91') : ''; };
export const phone = digits;
const num = (v, a, b) => { v = Number(v); return v >= a && v <= b ? v : null; };
/** a flat the dealer typed in; anything odd in a link is dropped */
function cleanFlat(x) {
  if (!x || !/^x[a-z0-9]{1,12}$/.test(x.id) || !/^[a-h]$/.test(x.pic)) return null;
  const bhk = num(x.bhk, 1, 6), cr = num(x.cr, .05, 500), sqft = num(x.sqft, 100, 20000), name = str(x.name, 40), area = str(x.area, 30);
  return bhk && cr && sqft && name && area ? {id:x.id, pic:x.pic, name, area, bhk, cr, sqft, floor:str(x.floor, 12), near:'', age:'', has:[], own:true} : null;
}
/** short readable link, #Neha/abce/<id>/<dealer>/<number>; flats the dealer typed in need the longer form */
export function shareUrl(c, p, all) {
  const own = c.flats.map(i => all.find(f => f.id === i)).filter(f => f && f.own).map(({id, pic, name, area, bhk, cr, sqft, floor}) => ({id, pic, name, area, bhk, cr, sqft, floor}));
  const word = t => encodeURIComponent(t.replace(/-/g, '\u2010').replace(/ /g, '-')).replace(/[!'()*]/g, x => '%' + x.charCodeAt(0).toString(16)), h = own.length ? enc({v:1, i:c.id, c:c.name, d:p.name, w:p.wa, f:c.flats, x:own}) : [word(c.name), c.flats.join(''), c.id, word(p.name), p.wa].join('/').replace(/\/$/, '');
  return new URL('c.html#' + h, location.href).href;
}
export function readShare(hash) {
  const h = hash.replace(/^#/, ''); let o;
  if (h.includes('/')) { const q = h.split('/'), word = t => { try { return decodeURIComponent(t || '').replace(/-/g, ' ').replace(/\u2010/g, '-'); } catch (e) { return ''; } }; o = {v:1, c:word(q[0]), f:[...(q[1] || '')], i:q[2], d:word(q[3]), w:q[4]}; } else o = dec(h);
  if (!o || o.v !== 1 || !/^[a-z0-9]{3,16}$/.test(o.i) || !Array.isArray(o.f)) return null;
  const own = (Array.isArray(o.x) ? o.x : []).slice(0, 20).map(cleanFlat).filter(Boolean), all = [...FLATS, ...own], flats = [...new Set(o.f)].slice(0, 30).map(i => all.find(f => f.id === i)).filter(Boolean);
  return flats.length ? {id:o.i, name:str(o.c, 30) || 'Aap', dealer:str(o.d, 40) || 'Dealer', wa:digits(o.w), flats} : null;
}
export const replyUrl = (id, ans) => new URL('dealer.html#' + enc({v:1, k:'r', i:id, a:ans}), location.href).href;
export function readReply(hash) {
  const o = dec(hash.replace(/^#/, '')); if (!o || o.v !== 1 || o.k !== 'r' || !/^[a-z0-9]{3,16}$/.test(o.i) || !o.a || typeof o.a !== 'object') return null;
  return {id:o.i, ans:cleanAns(o.a)};
}
function cleanAns(a) {
  const out = {}; for (const k of Object.keys(a).slice(0, 30)) { const x = a[k]; if (!/^([a-h]|x[a-z0-9]{1,12})$/.test(k) || !x) continue; if (x.v === 'no') out[k] = {v:'no', why:WHY[x.why] ? x.why : 'other', note:str(x.note, 120)}; else if (x.v === 'yes') out[k] = {v:'yes', day:/^\d{4}-\d\d-\d\d$/.test(x.day) ? x.day : '', slot:SLOTS.includes(x.slot) ? x.slot : ''}; }
  return out;
}

/* ---------- store */
const KEY = 'dealer-demo-1';
export const blank = () => ({profile:{name:'Aangan Realty', wa:''}, own:[], clients:[], log:[], seen:0});
let mem = null;
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.profile && Array.isArray(s.clients) && Array.isArray(s.log)) return s; } catch (e) { /* storage blocked: keep it in memory */ } return mem || blank(); }
const bc = 'BroadcastChannel' in self ? new BroadcastChannel(KEY) : null;
const subs = [];
export function save(s) { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* full or blocked */ } bc && bc.postMessage({t:'store'}); }
export const send = m => bc && bc.postMessage(m);
export const listen = f => subs.push(f);
if (bc) bc.onmessage = e => subs.forEach(f => f(e.data || {}));
else addEventListener('storage', e => { if (e.key === KEY) subs.forEach(f => f({t:'store'})); });
export function addLog(s, c, t, flat, extra) { s.log.unshift({at:Date.now(), c:c.id, t, flat:flat || '', ...extra}); s.log.length = Math.min(s.log.length, 200); }
export function applyAns(s, c, ans) {
  for (const k in ans) { if (!c.flats.includes(k)) continue; const a = ans[k], b = c.ans[k]; if (b && JSON.stringify({...b, ok:undefined}) === JSON.stringify({...a, ok:undefined})) continue; c.ans[k] = a; addLog(s, c, a.v === 'no' ? 'no' : a.day ? 'visit' : 'yes', k, {why:a.why, note:a.note, day:a.day, slot:a.slot}); }
  for (const k in c.ans) if (!(k in ans)) delete c.ans[k];
}

/* ---------- small helpers */
export const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'abhi' : m < 60 ? `${m} min pehle` : m < 1440 ? `${Math.floor(m / 60)} ghante pehle` : `${Math.floor(m / 1440)} din pehle`; };
const DAY = ['Ravivaar', 'Somvaar', 'Mangalvaar', 'Budhvaar', 'Guruvaar', 'Shukravaar', 'Shanivaar'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dayName(s) { const d = new Date(s + 'T00:00:00'), a = Math.round((d - new Date(new Date().toDateString())) / 864e5); return (a === 0 ? 'Aaj' : a === 1 ? 'Kal' : DAY[d.getDay()]) + `, ${d.getDate()} ${MON[d.getMonth()]}`; }
export const waLink = (to, text) => `https://wa.me/${to || ''}?text=${encodeURIComponent(text)}`;
let last = null;
export function sheet(title, ...body) {
  closeSheet(); last = document.activeElement;
  const box = el('div', {class:'sheet', role:'dialog', 'aria-modal':'true', 'aria-label':title, tabindex:'-1'}, el('div', {class:'sh'}, el('h2', null, title), el('button', {class:'x', type:'button', 'aria-label':'Band karo', onclick:closeSheet}, '✕')), ...body);
  const w = el('div', {class:'veil', onclick:e => { if (e.target === w) closeSheet(); }}, box); document.body.append(w); box.focus({preventScroll:true}); return box;
}
export function closeSheet() { const v = $('.veil'); if (v) { v.remove(); if (last && last.isConnected) last.focus({preventScroll:true}); } }
addEventListener('keydown', e => {
  const b = $('.sheet'); if (!b) return; if (e.key === 'Escape') { e.stopPropagation(); return closeSheet(); }
  if (e.key === 'Tab') { const f = [...b.querySelectorAll('button,input,select,textarea,a[href]')].filter(x => !x.disabled && x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1], c = document.activeElement; if (e.shiftKey && (c === a || c === b)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && c === z) { e.preventDefault(); a.focus(); } }
}, true);
let tt; export function toast(m) { let t = $('.toast'); if (!t) { t = el('div', {class:'toast', role:'status'}); document.body.append(t); } t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
export const framed = self !== top;
