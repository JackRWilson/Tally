/* Tally core: date helpers, repeating tasks and time parsing shared by the
   PC page (app.js) and the phone page (mobile.js). No page code here. */
(() => {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
  const dayDiff = (a, b) => { // whole days from a to b, DST-safe
    const [ay, am, ad] = a.split('-').map(Number), [by, bm, bd] = b.split('-').map(Number);
    return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
  };
  const todayKey = () => dateKey(new Date());
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /** '14:30' -> '2:30p', '09:00' -> '9a' */
  const fmtTime = (t) => {
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}${m ? ':' + pad(m) : ''}${h < 12 ? 'a' : 'p'}`;
  };

  // ---------- Repeating tasks ----------
  function occursOn(rule, k) {
    if (k < rule.start) return false;
    if (rule.end && k > rule.end) return false;
    if (rule.skip && rule.skip[k]) return false;
    switch (rule.freq) {
      case 'daily': return true;
      case 'weekly': return (rule.days || []).includes(parseKey(k).getDay());
      case 'interval': return dayDiff(rule.start, k) % Math.max(1, rule.every || 1) === 0;
      case 'monthly': return parseKey(k).getDate() === parseKey(rule.start).getDate();
      default: return false;
    }
  }
  /** Items shown on a day: repeating tasks first, then one-off tasks. */
  function itemsFor(state, k) {
    const items = [];
    for (const r of state.recurring) {
      if (occursOn(r, k)) items.push({ kind: 'rec', id: r.id, text: r.text, tag: r.tag, time: r.time, notes: r.notes, done: !!(r.done && r.done[k]), rule: r });
    }
    for (const t of state.tasks[k] || []) items.push({ kind: 'task', id: t.id, text: t.text, tag: t.tag, time: t.time, notes: t.notes, done: !!t.done });
    return items;
  }

  // ---------- Time auto-detect ----------
  // "Dentist 1pm" → text "Dentist", time 13:00. Forgiving about how the time is
  // written: "1pm", "1 PM", "1:30 p.m.", "1;30pm", "1.30 .p.m.", "at 3pm", "@3pm",
  // "noon", "midnight", "14:00". A plain "3:30" without am/pm is read as the usual
  // daytime hour (7–11 morning, 12–6 afternoon). Only the first time is taken, and
  // only when the task doesn't have one yet.
  const END = String.raw`(?=$|[\s),.!?;:\-–—])`;
  const START = String.raw`(^|[\s(,\-–—])(?:(?:at|@)\s*)?`;
  const MER = String.raw`\s*\.?\s*([ap])\s*\.?\s*m\b\.?`;
  // "2-4pm", "2pm-4pm", "10:30 to 11:30am": the start time counts, the whole range goes.
  const TIME_RANGE = new RegExp(`${START}(\\d{1,2})(?:\\s*[:;.]\\s*(\\d{2}))?(?:${MER})?\\s*(?:-|–|—|to)\\s*(\\d{1,2})(?:\\s*[:;.]\\s*\\d{2})?${MER}${END}`, 'i');
  const TIME_MERIDIEM = new RegExp(`${START}(\\d{1,2})(?:\\s*[:;.]\\s*(\\d{2}))?\\s*\\.?\\s*([ap])\\s*\\.?\\s*m\\b\\.?${END}`, 'i');
  // "7:30" or "7:30-9" (a range without am/pm: the start counts, the whole range goes).
  const TIME_COLON = new RegExp(`${START}(\\d{1,2})\\s*[:;]\\s*(\\d{2})(?:\\s*(?:-|–|—|to)\\s*\\d{1,2}(?:\\s*[:;]\\s*\\d{2})?)?${END}`);
  const TIME_WORD = new RegExp(`${START}(noon|midnight)${END}`, 'i');
  function parseTime(text) {
    let m, h, min = 0;
    if ((m = TIME_RANGE.exec(text))) {
      h = Number(m[2]); min = m[3] ? Number(m[3]) : 0;
      const end = Number(m[5]);
      if (h < 1 || h > 12 || end < 1 || end > 12 || min > 59) return null;
      // Without its own am/pm the start shares the end's, unless that would put it
      // after the end ("11-1pm" starts at 11am).
      // "10-12pm" runs morning to noon: a range ending at 12 starts in the morning.
      const pm = m[4] ? m[4].toLowerCase() === 'p'
        : end === 12 ? h === 12
          : (m[6].toLowerCase() === 'p') !== (h > end && h !== 12);
      h = (h % 12) + (pm ? 12 : 0);
    } else if ((m = TIME_MERIDIEM.exec(text))) {
      h = Number(m[2]); min = m[3] ? Number(m[3]) : 0;
      if (h < 1 || h > 12 || min > 59) return null;
      const pm = m[4].toLowerCase() === 'p';
      h = (h % 12) + (pm ? 12 : 0);
    } else if ((m = TIME_COLON.exec(text))) {
      h = Number(m[2]); min = Number(m[3]);
      if (h > 23 || min > 59) return null;
      // 24-hour times (14:00, 08:30) are taken as written; 1:00–6:59 means afternoon.
      if (!m[2].startsWith('0') && h >= 1 && h <= 6) h += 12;
    } else if ((m = TIME_WORD.exec(text))) {
      h = m[2].toLowerCase() === 'noon' ? 12 : 0;
    } else return null;
    const rest = (text.slice(0, m.index) + m[1] + ' ' + text.slice(m.index + m[0].length))
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s,\-–—:@]+|[\s,\-–—:@]+$/g, '')
      .replace(/\s+(?:at|@)$/i, '');
    if (!rest) return null; // just "1pm" on its own: leave it alone
    return { text: rest, time: `${pad(h)}:${pad(min)}` };
  }
  /** "call mom" → "Call mom", "(call mom)" → "(Call mom)"; leaves "iPhone" alone. */
  const capitalize = (text) => text.replace(/^([^\p{L}\p{N}]*)(\p{Ll})(?!\p{Lu})/u, (m, lead, c) => lead + c.toUpperCase());
  /** Tidy what was typed: pull out a time (if on and none set yet), then capitalize (if on). */
  function withAutoTime(settings, text, time) {
    let out = { text, time: time || null };
    if (!time && settings.autoTime !== false) out = parseTime(text) || out;
    if (settings.autoCap !== false) out.text = capitalize(out.text);
    return out;
  }

  window.TallyCore = { pad, dateKey, parseKey, addDays, dayDiff, todayKey, uid, fmtTime, occursOn, itemsFor, parseTime, capitalize, withAutoTime };
})();
