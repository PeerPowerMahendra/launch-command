// Saves one piece of finished work (a campaign, a set of emails, a landing page)
// and keeps the version before it, so a new GENERATE never destroys edits.
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { AppError } from './errors.js';

export function createVersionStore(file) {
  let queue = Promise.resolve();

  async function read() {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }

  // One change at a time, and swap the file in at the end so a crash can't leave half of it.
  function update(change) {
    const result = queue.then(async () => {
      const record = change(await read());
      await fs.mkdir(path.dirname(file), { recursive: true });
      const temporary = `${file}.${randomUUID()}.tmp`;
      await fs.writeFile(temporary, JSON.stringify(record, null, 2));
      await fs.rename(temporary, file);
      return record;
    });
    queue = result.catch(() => {});
    return result;
  }

  return {
    read,
    update,
    replace: (next) => update((old) => ({ current: next, previous: old?.current ?? null })),
    edit: (next) =>
      update((old) => {
        // An old tab must not overwrite something generated since.
        if (old?.current?.id !== next.id) {
          throw new AppError(409, 'A newer version was made in another tab. Reload the page to see it.');
        }
        return { ...old, current: next };
      }),
    restore: () =>
      update((old) => {
        if (!old?.previous) throw new AppError(409, 'There is no previous version to bring back.');
        return { current: old.previous, previous: old.current };
      }),
  };
}
