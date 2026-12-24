// Works out email dates from the two dates in the brief.
// Plain code does this, not the AI, so the same dates always give the same plan.
//
// The rules:
//   - No email goes out before the Promotion Starting Date.
//   - Day 1 / Day 3 / Day 7 (from the spec) count from the launch date, or from
//     the promotion date if promotion starts after launch.
//   - If promotion starts before launch, teaser emails fill that gap.

const DAY_MS = 24 * 60 * 60 * 1000;
const PREVIEW_MIN_GAP_DAYS = 6;

// Dates are handled in UTC so a time zone can't move an email by a day.
const toMs = (date) => Date.parse(`${date}T00:00:00Z`);
const addDays = (date, days) => new Date(toMs(date) + days * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (from, to) => Math.round((toMs(to) - toMs(from)) / DAY_MS);

export function buildEmailSchedule({ launch, promotionStart }) {
  const gap = daysBetween(promotionStart, launch);
  const dayOne = gap >= 0 ? launch : promotionStart;
  const emails = [];

  if (gap > 0) {
    emails.push({
      id: 'teaser',
      name: 'Teaser',
      date: promotionStart,
      purpose: 'Introduce the problem and say when the product launches. It is not on sale yet.',
    });
  }
  if (gap >= PREVIEW_MIN_GAP_DAYS) {
    emails.push({
      id: 'preview',
      name: 'Preview',
      date: addDays(promotionStart, Math.floor(gap / 2)),
      purpose: 'Show how the product works before launch. It is not on sale yet.',
    });
  }
  emails.push(
    {
      id: 'announcement',
      name: 'Day 1: Announcement',
      date: dayOne,
      purpose:
        gap >= 0
          ? 'Announce that the product is available today.'
          : 'Open the promotion. The product is already on sale, so do not call it new today.',
    },
    {
      id: 'deep-dive',
      name: 'Day 3: Benefit deep-dive',
      date: addDays(dayOne, 2),
      purpose: 'Explain the main benefit and how the product delivers it.',
    },
    {
      id: 'urgency',
      name: 'Day 7: Last reminder',
      date: addDays(dayOne, 6),
      purpose: 'Remind people to act. Mention a deadline only if the brief gives a real one.',
    },
  );
  return emails;
}

export function scheduleWarnings({ launch, promotionStart }, today = localToday()) {
  const warnings = [];
  if (daysBetween(promotionStart, launch) < 0) {
    warnings.push('Promotion starts after the product launches. Check that this is what you want.');
  }
  if (daysBetween(today, promotionStart) < 0) {
    warnings.push('The Promotion Starting Date is in the past, so some email dates may be too.');
  }
  return warnings;
}

function localToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
