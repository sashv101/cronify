const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCronFields, cronString, matchesField, computeNextRuns } = require('../cron-lib.js');

test('daily at a specific time', () => {
  const fields = buildCronFields({
    hourMode: 'at', hour: 10, minMode: 'at', min: 30,
    repeat: 'day'
  });
  assert.equal(cronString(fields), '30 10 * * *');
});

test('every 15 minutes', () => {
  const fields = buildCronFields({
    hourMode: 'every', minMode: 'every', minN: 15,
    repeat: 'day'
  });
  assert.equal(cronString(fields), '*/15 * * * *');
});

test('weekdays at 9am', () => {
  const fields = buildCronFields({
    hourMode: 'at', hour: 9, minMode: 'at', min: 0,
    repeat: 'weekdays'
  });
  assert.equal(cronString(fields), '0 9 * * 1-5');
});

test('custom days sorted regardless of click order', () => {
  const fields = buildCronFields({
    hourMode: 'at', hour: 8, minMode: 'at', min: 0,
    repeat: 'custom', customDays: [5, 1, 3]
  });
  assert.equal(fields.dow, '1,3,5');
});

test('monthly on the 1st', () => {
  const fields = buildCronFields({
    hourMode: 'at', hour: 0, minMode: 'at', min: 0,
    repeat: 'monthly', dom: 1
  });
  assert.equal(cronString(fields), '0 0 1 * *');
});

test('once on a specific date', () => {
  const fields = buildCronFields({
    hourMode: 'at', hour: 14, minMode: 'at', min: 0,
    repeat: 'once', onceDate: '2026-08-15'
  });
  assert.equal(cronString(fields), '0 14 15 8 *');
});

test('matchesField handles wildcards, lists, ranges, and steps', () => {
  assert.equal(matchesField('*', 42), true);
  assert.equal(matchesField('1,3,5', 3), true);
  assert.equal(matchesField('1,3,5', 4), false);
  assert.equal(matchesField('1-5', 3), true);
  assert.equal(matchesField('1-5', 6), false);
  assert.equal(matchesField('*/15', 30), true);
  assert.equal(matchesField('*/15', 31), false);
  assert.equal(matchesField('7', 7), true);
});

test('computeNextRuns finds the next daily occurrence', () => {
  const fields = { min: '30', hour: '10', dom: '*', mon: '*', dow: '*' };
  const from = new Date('2026-07-16T09:00:00'); // before 10:30 today
  const runs = computeNextRuns(fields, 3, from, 'day', '', 10, 30);
  assert.equal(runs.length, 3);
  assert.equal(runs[0].getDate(), 16); // fires later today
  assert.equal(runs[0].getHours(), 10);
  assert.equal(runs[0].getMinutes(), 30);
  assert.equal(runs[1].getDate(), 17); // then next day
});

test('computeNextRuns rolls to tomorrow if today\'s time already passed', () => {
  const fields = { min: '30', hour: '10', dom: '*', mon: '*', dow: '*' };
  const from = new Date('2026-07-16T11:00:00'); // after 10:30 today
  const runs = computeNextRuns(fields, 1, from, 'day', '', 10, 30);
  assert.equal(runs[0].getDate(), 17);
});

test('computeNextRuns for "once" returns exactly one run', () => {
  const fields = { min: '0', hour: '14', dom: '15', mon: '8', dow: '*' };
  const from = new Date('2026-07-16T09:00:00');
  const runs = computeNextRuns(fields, 5, from, 'once', '2026-08-15', 14, 0);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].getMonth(), 7); // August = index 7
  assert.equal(runs[0].getDate(), 15);
});

test('computeNextRuns for "once" returns nothing if the date already passed', () => {
  const fields = { min: '0', hour: '14', dom: '1', mon: '1', dow: '*' };
  const from = new Date('2026-07-16T09:00:00');
  const runs = computeNextRuns(fields, 5, from, 'once', '2026-01-01', 14, 0);
  assert.equal(runs.length, 0);
});

test('weekly custom days only match selected weekdays', () => {
  // 2026-07-16 is a Thursday
  const fields = buildCronFields({
    hourMode: 'at', hour: 8, minMode: 'at', min: 0,
    repeat: 'custom', customDays: [2] // Tuesday only
  });
  const from = new Date('2026-07-16T00:00:00');
  const runs = computeNextRuns(fields, 1, from, 'custom', '', 8, 0);
  assert.equal(runs[0].getDay(), 2);
});
