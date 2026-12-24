// GENERATE writes the same emails or page in several styles, kept in `options`. The one the user
// works on is also the document itself, so every other part of the app only ever sees one version.
// Used by the server and the browser.
//
// The designs of a landing page belong to the whole document: they hold slots instead of words, so
// each one works with every version of the copy.

const PARTS = ['output', 'layout'];
const parts = (from) => Object.fromEntries(PARTS.map((key) => [key, from[key]]));

// Puts the latest edits back into the version they belong to.
export function keepEdits(work) {
  const current = work.options.find(({ style }) => style === work.style);
  if (current) Object.assign(current, structuredClone(parts(work)));
}

// Switches to another version. Edits to the one before it are kept.
export function useVersion(work, style) {
  keepEdits(work);
  Object.assign(work, structuredClone(parts(work.options.find((option) => option.style === style))), { style });
}

// Adds finished designs. If one look failed, the one we already had stays.
export function addDesigns(work, designs) {
  work.previousDesigns = work.designs ?? work.previousDesigns ?? null;
  work.designs = { ...work.designs, ...designs };
}

// Swaps a freshly written part of the campaign in, and keeps the one before it.
export function replaceAds(campaign, part, ads) {
  campaign.previousAds = { ...campaign.previousAds, [part]: campaign.output[part] };
  campaign.output[part] = ads;
}
