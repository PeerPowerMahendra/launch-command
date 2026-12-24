// The user's own photos for the landing page. They are saved next to the brief, used on every page
// that is generated, and never sent to Claude.
import { AppError } from './errors.js';
import { createVersionStore } from './versions.js';
import { PHOTO_SPOTS } from '../public/landing-html.js';

const MAX_LENGTH = 4_000_000;

export function createPhotoStore(file) {
  const store = createVersionStore(file);
  const read = async () => (await store.read()) ?? {};
  return {
    read,
    async save(spot, image) {
      if (!PHOTO_SPOTS.some(({ id }) => id === spot)) throw new AppError(404, 'There is no such place for a photo.');
      // Only real picture data. SVG is left out because it can hold code.
      const usable = image === '' || (typeof image === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(image));
      if (!usable) throw new AppError(400, 'That photo could not be read. Use a JPG, PNG or WebP file.');
      if (image.length > MAX_LENGTH) throw new AppError(400, 'That photo is too large.');
      return store.update((photos) => {
        const { [spot]: old, ...others } = photos ?? {};
        return image ? { ...others, [spot]: image } : others;
      });
    },
  };
}
