import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEmailSchedule, scheduleWarnings } from '../src/schedule.js';

const dates = (launch, promotionStart) =>
  buildEmailSchedule({ launch, promotionStart }).map(({ id, date }) => `${id} ${date}`);

test('promotion before launch adds teaser emails, then Day 1, 3 and 7 from launch', () => {
  assert.deepEqual(dates('2027-03-15', '2027-03-01'), [
    'teaser 2027-03-01',
    'preview 2027-03-08',
    'announcement 2027-03-15',
    'deep-dive 2027-03-17',
    'urgency 2027-03-21',
  ]);
});

test('a short gap has a teaser but no preview', () => {
  assert.deepEqual(dates('2027-03-04', '2027-03-01').slice(0, 2), ['teaser 2027-03-01', 'announcement 2027-03-04']);
});

test('same-day promotion and launch gives the three emails from the spec', () => {
  assert.deepEqual(dates('2027-03-01', '2027-03-01'), [
    'announcement 2027-03-01',
    'deep-dive 2027-03-03',
    'urgency 2027-03-07',
  ]);
});

test('promotion after launch counts from the promotion date and warns', () => {
  assert.equal(dates('2027-03-01', '2027-03-10')[0], 'announcement 2027-03-10');
  const warnings = scheduleWarnings({ launch: '2027-03-01', promotionStart: '2027-03-10' }, '2027-01-01');
  assert.equal(warnings.length, 1);
});

test('dates cross month, year and leap day correctly', () => {
  assert.equal(dates('2027-12-30', '2027-12-30')[2], 'urgency 2028-01-05');
  assert.equal(dates('2028-02-27', '2028-02-27')[1], 'deep-dive 2028-02-29');
});
