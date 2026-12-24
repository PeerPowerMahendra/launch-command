// The user's own photos, used by the previews on every page and by the finished landing page.
import { el } from '/ui.js';

const LONGEST_SIDE = 1600;
const TYPES = 'image/jpeg,image/png,image/webp';

// Pictures of the made-up sunscreen in the examples. They are never shown for the user's own product.
export const SAMPLE_PICTURES = { hook: '/img/hook.jpg', story: '/img/story.jpg', offer: '/img/offer.jpg', wide: '/img/wide.jpg' };

// Makes a photo small enough to live inside the page. Turning it into WebP keeps see-through backgrounds.
export async function shrink(file) {
  let picture;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error('That file could not be read as a photo. Use a JPG, PNG or WebP file.');
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = el('canvas', { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) });
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.toDataURL('image/webp', 0.85);
}

export const photoInput = (label, choose) => {
  const input = el('input', { type: 'file', accept: TYPES, 'aria-label': label, onchange: () => input.files[0] && choose(input.files[0]) });
  return input;
};

// A picture, or a calm empty frame when there is none yet.
export const picture = (src, alt = '') =>
  src ? el('img', { src, alt }) : el('span', { class: 'no-photo' }, 'Your product photo');

// A light background colour that suits a photo: its average colour, mixed with white.
export async function tintOf(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = el('canvas', { width: 1, height: 1 });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 1, 1);
  context.drawImage(image, 0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `rgb(${[red, green, blue].map((part) => Math.round(part * 0.4 + 255 * 0.6)).join(' ')})`;
}
