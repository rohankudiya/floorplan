/**
 * Buyer insights for the explorer site.
 *
 * Paste this whole file into Extensions > Apps Script of a new, empty Google Sheet,
 * change KEY below to a secret of your own, then Deploy > New deployment > Web app,
 * with "Execute as: Me" and "Who has access: Anyone". Copy the web app URL into
 * "analytics" in config.json. Full steps are in README.md.
 *
 * The site sends one row per event to the "Events" tab and one row per booking to
 * the "Leads" tab. The dashboard page reads totals back with the key.
 */
const KEY = 'change-this-key';

const EVENTS_HEAD = ['Time', 'Session', 'Event', 'Key', 'Value', 'Device', 'Source'];
const LEADS_HEAD = ['Time', 'Name', 'Mobile', 'Interested in', 'Preferred day', 'Source', 'Session'];

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(head);
    sh.setFrozenRows(1);
  }
  return sh;
}

function clean_(v, n) {
  return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').slice(0, n || 120);
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return ContentService.createTextOutput('bad'); }
  const ok = ['visit', 'tab', 'floor_card', 'floor_enter', 'plan_open', 'room_360', 'view_floor', 'drone_360', 'night_mode', 'book_open', 'lead', 'whatsapp'];
  if (ok.indexOf(d.ev) < 0) return ContentService.createTextOutput('ignored');
  const t = new Date();
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    sheet_('Events', EVENTS_HEAD).appendRow([t, clean_(d.sid, 16), d.ev, clean_(d.k), clean_(d.v), clean_(d.dev, 10), clean_(d.src, 60)]);
    if (d.ev === 'lead') {
      // A leading apostrophe keeps Sheets from treating names or numbers as formulas.
      sheet_('Leads', LEADS_HEAD).appendRow([t, "'" + clean_(d.name, 80), "'" + clean_(d.phone, 20), "'" + clean_(d.k, 60), "'" + clean_(d.date, 20), "'" + clean_(d.src, 60), clean_(d.sid, 16)]);
    }
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.key !== KEY) return json_({error: 'Wrong key'});
  const days = Math.max(1, Math.min(365, Number(p.days) || 30));
  const since = Date.now() - days * 864e5;
  const tz = Session.getScriptTimeZone();
  const day = t => Utilities.formatDate(t, tz, 'yyyy-MM-dd');
  const rows = sh => sh.getDataRange().getValues().slice(1).filter(r => r[0] instanceof Date && r[0].getTime() >= since);
  const ev = rows(sheet_('Events', EVENTS_HEAD));
  const leads = rows(sheet_('Leads', LEADS_HEAD));

  const add = (o, k) => { if (k !== '' && k != null) o[k] = (o[k] || 0) + 1; };
  const out = {days: days, byDay: {}, floors: {}, rooms: {}, views: {}, drones: {}, tabs: {}, dev: {}, src: {}, plans: 0, night: 0};
  const visits = {}, steps = {};
  ev.forEach(r => {
    const sid = String(r[1]), name = String(r[2]), k = String(r[3]), d = day(r[0]);
    (steps[sid] = steps[sid] || {})[name] = 1;
    if (name === 'visit') {
      if (!visits[sid]) { visits[sid] = 1; (out.byDay[d] = out.byDay[d] || {v: 0, l: 0}).v++; add(out.dev, String(r[5])); add(out.src, String(r[6])); }
    } else if (name === 'floor_card' || name === 'floor_enter') { if (name === 'floor_card') add(out.floors, k); }
    else if (name === 'room_360') add(out.rooms, k);
    else if (name === 'view_floor') add(out.views, k);
    else if (name === 'drone_360') add(out.drones, k);
    else if (name === 'tab') add(out.tabs, k);
    else if (name === 'plan_open') out.plans++;
    else if (name === 'night_mode') out.night++;
  });
  leads.forEach(r => { const d = day(r[0]); (out.byDay[d] = out.byDay[d] || {v: 0, l: 0}).l++; });
  const sids = Object.keys(steps);
  const has = (s, list) => list.some(n => steps[s][n]);
  out.visits = Object.keys(visits).length;
  out.leads = leads.length;
  out.funnel = [
    ['Visited', out.visits],
    ['Looked at a floor', sids.filter(s => has(s, ['floor_card', 'floor_enter'])).length],
    ['Opened a 360° room', sids.filter(s => has(s, ['room_360'])).length],
    ['Opened booking', sids.filter(s => has(s, ['book_open'])).length],
    ['Sent an enquiry', sids.filter(s => has(s, ['lead'])).length]
  ];
  out.recent = leads.slice(-50).reverse().map(r => ({t: Utilities.formatDate(r[0], tz, 'd MMM, h:mm a'), name: String(r[1]), phone: String(r[2]), unit: String(r[3]), date: String(r[4]), src: String(r[5])}));
  return json_(out);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
