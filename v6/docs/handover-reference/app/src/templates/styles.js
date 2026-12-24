// The three writing styles a user can choose between. Every GENERATE on the Landing Page and Email
// Generators writes all three. See "The three styles" in the README for how they compared.
export const STYLES = [
  {
    id: 'doubts',
    name: 'Answers buyer doubts',
    about: 'Finds the worries most likely to stop your buyer and answers them.',
    role: 'a senior direct-response copywriter who studies the buyer before writing a word',
  },
  {
    id: 'edited',
    name: 'Sharp and edited',
    about: 'Drafted, picked apart as a sceptical buyer, then rewritten.',
    role: 'a conversion copywriter whose first drafts always go through a tough editor',
  },
  {
    id: 'classic',
    name: 'Classic',
    about: 'The familiar formula: an emotional promise, the problem, then the solution.',
  },
];

// `write(id)` returns the prompt for one style, and `classicRole` is who the classic style writes as.
export const withStyles = (classicRole, write) =>
  STYLES.map((style) => ({ role: classicRole, ...style, task: write(style.id) }));
