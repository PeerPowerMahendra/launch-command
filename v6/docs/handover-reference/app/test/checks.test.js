import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkClaims,
  checkGoogleAds,
  checkMetaAds,
  checkRiskyClaims,
  checkUnsupportedFigures,
  googleLength,
} from '../src/checks.js';

const google = (headlines, descriptions = ['One', 'Two']) => checkGoogleAds({ headlines, descriptions });

test('Google headlines pass at 30 characters and fail at 31', () => {
  assert.deepEqual(google(['a'.repeat(30), 'b', 'c']), []);
  assert.match(google(['a'.repeat(31), 'b', 'c'])[0].message, /31 characters\. The limit is 30/);
});

test('Google descriptions pass at 90 characters and fail at 91', () => {
  assert.deepEqual(google(['a', 'b', 'c'], ['a'.repeat(90), 'b']), []);
  assert.equal(google(['a', 'b', 'c'], ['a'.repeat(91), 'b'])[0].level, 'error');
});

test('Google needs at least 3 headlines and rejects empty ones', () => {
  assert.equal(google(['a', 'b']).length, 1);
  assert.equal(google(['a', 'b', ' ']).length, 1);
});

test('Chinese, Japanese and Korean characters count as two', () => {
  assert.equal(googleLength('日本語'), 6);
  assert.equal(googleLength('한국 é£'), 7);
});

test('repeated Google lines are an error', () => {
  assert.match(google(['Same', 'same ', 'c'])[0].message, /headline 2 repeats/);
});

test('Meta counts the opening line, not the whole text', () => {
  const ad = (primaryText) => ({ hook: { primaryText, headline: 'b'.repeat(40) } });
  assert.deepEqual(checkMetaAds(ad(`${'a'.repeat(125)}\n\n${'c'.repeat(300)}`)), []);
  assert.equal(checkMetaAds(ad('a'.repeat(126)))[0].field, 'metaAds.hook.primaryText');
});

test('claims of popularity, authority or scarcity need support in the brief', () => {
  const flagged = (text, source = '') => checkRiskyClaims({ body: text }, source).length;
  assert.equal(flagged('Our best-selling gel is selling fast'), 2);
  assert.equal(flagged('Dermatologist-tested'), 1);
  assert.equal(flagged('The #1 choice'), 1);
  assert.equal(flagged('Dermatologist-tested', 'Proof: dermatologist-tested in 2026'), 0);
  assert.equal(flagged('A clear gel for humid days'), 0);
});

test('placeholders are listed, and notes to the marketer are not checked as copy', () => {
  assert.equal(checkClaims({ ad: 'See [ADD: test report]', weakSpots: ['Not clinically proven'] }, '')[0].level, 'todo');
  assert.equal(checkClaims({ ad: '', weakSpots: ['Not clinically proven'] }, '').length, 0);
});

test('figures missing from the brief are flagged', () => {
  const flagged = (text, source = '') => checkUnsupportedFigures({ body: text }, source).length;
  assert.equal(flagged('Save 10 hours a week'), 1);
  assert.equal(flagged('Join 5,000+ happy customers'), 1);
  assert.equal(flagged('Trusted by 5,000 climbers'), 1);
  assert.equal(flagged('Launching 15 March 2027'), 0);
  assert.equal(flagged('Cuts costs by 40%'), 1);
  assert.equal(flagged('Only $19.99'), 1);
  assert.equal(flagged('Only $19.99', 'Price: $19.99'), 0);
  assert.equal(flagged('Day 3 of your launch'), 0);
  assert.equal(flagged('7 days only', 'Valid for seven days'), 0);
  assert.equal(flagged('8 days only', 'Valid for seven days'), 1);
  assert.equal(flagged('Send on Day 1 and Day 7'), 0);
});
