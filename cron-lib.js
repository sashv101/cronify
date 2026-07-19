/**
 * cron-lib.js
 * Pure scheduling logic for Cronify — no DOM dependencies, so it can be
 * unit tested with plain Node and reused by the browser UI unchanged.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CronLib = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  function pad(n) { return n.toString().padStart(2, '0'); }

  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  }

  /**
   * Build the five cron fields from the builder's state shape.
   * state = {
   *   hourMode: 'every'|'at', hour: 0-23,
   *   minMode: 'every'|'at', min: 0-59, minN: 1-59,
   *   repeat: 'day'|'weekdays'|'weekends'|'monday'|'custom'|'monthly'|'once',
   *   customDays: [0-6...], dom: 1-31, onceDate: 'YYYY-MM-DD'|''
   * }
   */
  function buildCronFields(state) {
    let min, hour, dom = '*', mon = '*', dow = '*';

    if (state.repeat === 'once' && state.onceDate) {
      const d = new Date(state.onceDate + 'T00:00:00');
      min = String(state.min);
      hour = String(state.hour);
      dom = String(d.getDate());
      mon = String(d.getMonth() + 1);
      dow = '*';
      return { min, hour, dom, mon, dow };
    }

    min = state.minMode === 'every'
      ? (state.minN <= 1 ? '*' : `*/${state.minN}`)
      : String(state.min);
    hour = state.hourMode === 'every' ? '*' : String(state.hour);

    switch (state.repeat) {
      case 'day': dow = '*'; break;
      case 'weekdays': dow = '1-5'; break;
      case 'weekends': dow = '0,6'; break;
      case 'monday': dow = '1'; break;
      case 'custom':
        dow = state.customDays && state.customDays.length
          ? [...state.customDays].sort().join(',')
          : '*';
        break;
      case 'monthly': dom = String(state.dom); dow = '*'; break;
      default: break;
    }
    return { min, hour, dom, mon, dow };
  }

  function cronString(fields) {
    return `${fields.min} ${fields.hour} ${fields.dom} ${fields.mon} ${fields.dow}`;
  }

  /** Does a single cron field (e.g. "*\/15", "1-5", "1,3,5", "*", "7") match a value? */
  function matchesField(fieldVal, actual) {
    if (fieldVal === '*') return true;
    if (fieldVal.includes(',')) return fieldVal.split(',').map(Number).includes(actual);
    if (fieldVal.includes('-')) {
      const [a, b] = fieldVal.split('-').map(Number);
      return actual >= a && actual <= b;
    }
    if (fieldVal.startsWith('*/')) {
      const n = parseInt(fieldVal.slice(2), 10);
      return actual % n === 0;
    }
    return parseInt(fieldVal, 10) === actual;
  }

  /**
   * Brute-force minute-by-minute simulator, capped at ~1 year for safety.
   * fromDate defaults to "now"; pass a fixed date in tests for determinism.
   */
  function computeNextRuns(fields, count, fromDate, repeatType, onceDate, hour, min) {
    const results = [];

    if (repeatType === 'once') {
      if (onceDate) {
        const d = new Date(onceDate + 'T00:00:00');
        d.setHours(hour, min, 0, 0);
        if (d > fromDate) results.push(d);
      }
      return results;
    }

    let t = new Date(fromDate);
    t.setSeconds(0, 0);
    t.setMinutes(t.getMinutes() + 1);
    let guard = 0;
    const maxGuard = 60 * 24 * 370; // ~1 year of minutes

    while (results.length < count && guard < maxGuard) {
      const m = t.getMinutes(), h = t.getHours(), dom = t.getDate(),
            mo = t.getMonth() + 1, dw = t.getDay();
      if (
        matchesField(fields.min, m) &&
        matchesField(fields.hour, h) &&
        matchesField(fields.dom, dom) &&
        matchesField(fields.mon, mo) &&
        matchesField(fields.dow, dw)
      ) {
        results.push(new Date(t));
      }
      t.setMinutes(t.getMinutes() + 1);
      guard++;
    }
    return results;
  }

  return { pad, ordinal, buildCronFields, cronString, matchesField, computeNextRuns };
});
