// Designs a landing page around finished copy, in two visual styles. The app's own plain layout is the third.
//
// Claude writes a slot such as {{hero.headline}} where each piece of copy goes, and our code puts the
// words in. So the design can't change the copy, and later edits appear without paying again.
// Three picture slots work the same way: a drawing by Claude, until the user adds a photo of their own.
const RULES = `How to place the copy:
- Never type the copy itself. Write its slot, such as {{hero.headline}}, and our code puts the words in. Use every slot in the list, in the order given.
- Slots marked "paragraphs" turn into one or more <p> elements, so put each inside a <div>. The others are a single line of text for a heading, button, list item or paragraph.
- Our code turns **double asterisks** into <strong> and each [ADD: ...] gap into <mark>. Style both, and make <mark> easy to spot.
- Every main button is a link with href="{{link}}" and has the same style. Put {{hero.ctaButton}} on the first screen and in the offer, and repeat it where it helps.
- The page's brand name is {{productName}}. Inside an SVG, use only that slot.

How to use pictures:
- This page is led by pictures. Draw a large, finished illustration for the first screen, and one for the problem, the solution and each benefit. Each must show what its section says, such as a person, a place, the product or the result, not just a small icon or an abstract shape.
- Draw with inline SVG: several layers, considered colours, light and shadow. Draw people with simple, well-proportioned shapes.
- Three pictures can later be swapped for the marketer's own photos: {{photo.product}} (the product), {{photo.people}} (someone using it or enjoying the result) and {{photo.detail}} (a close-up). Use each slot once, alone inside a box that sets its own size and hides what spills over. Put {{photo.product}} on the first screen.
- Return the drawing for each of those three in "drawings", as one SVG that fills its box: use a viewBox, width and height of 100% and preserveAspectRatio="xMidYMid slice". A photo will be cropped to the same box.
- Draw everything else in the HTML. If drawings share shapes, define them in one hidden SVG at the top of the HTML, never inside "drawings".
- Never leave an empty box or a note asking for a photo.

Rules for the design:
- Return the CSS, and the HTML that goes inside <body>. No scripts, no outside files, fonts or images.
- Never add claims, badges, ratings, logos, customers or countdowns that are not in the copy. A drawing of the product may repeat words from the copy, but must not invent names, numbers, results or screens.
- It must work from 360 pixels wide to a large screen, with readable contrast, visible keyboard focus, one h1 and real headings.`;

// `copy` is the version of the copy each look is first shown with.
export const DESIGN_STYLES = [
  {
    id: 'sell',
    name: 'Bright and illustrated',
    about: 'Cheerful drawings in every section, with the button always close.',
    copy: 'doubts',
    role: 'a conversion-focused web designer and illustrator',
    task: `Design a landing page for the copy below, in a bright, friendly, illustrated style.
Use a light background, a few cheerful colours that suit the product, generous rounded shapes, and cards of different sizes that fit together like tiles. Let the drawings tell one small story from the problem to the result, with the same person or place in more than one of them.
Make the first screen carry the headline, the supporting line, the button and the main picture, all visible without scrolling on a laptop. Lead the eye to the button. Give each section one job and one clear focal point, alternate the layouts so the page does not feel repetitive, place the offer where the decision happens, and repeat the button after each major argument.

${RULES}`,
  },
  {
    id: 'brand',
    name: 'Bold and immersive',
    about: 'Edge-to-edge pictures, deep colour, huge words and one strong idea.',
    copy: 'edited',
    role: 'an art director at a studio known for distinctive product launches',
    task: `Design a landing page for the copy below, in a bold, immersive style.
First decide privately what this product should feel like to this buyer, and take the colours, type, shapes and one memorable visual idea from the product's own world. Commit to that idea from the first screen to the last. Use deep or saturated colour, pictures that run to the edges of the screen, and very large type. Do not use cards.
Avoid the look of a generic template: centred text on white, three identical columns, purple gradients, decorative icons. Keep the message and the button obvious at a glance, because the page still has to sell.

${RULES}`,
  },
];
