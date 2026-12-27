// The drawings behind "Photos by me": one small SVG file per album, each drawing a <symbol> in it.
// The page's script puts a file into the page when the reader comes near its album.
const read = import.meta.glob<string>('../assets/places/*.svg', { query: '?raw', import: 'default', eager: true });
// A file of its own always, however small, so a place nobody scrolls to costs nothing.
const urls = import.meta.glob<string>('../assets/places/*.svg', { query: '?url&no-inline', import: 'default', eager: true });

const fileOf = (album: string) => {
  const file = `../assets/places/${album}.svg`;
  if (!read[file]) throw new Error(`No drawings for ${album}: ${file} is missing`);
  return file;
};

/** Where an album's drawings are. */
export const drawingsOf = (album: string) => urls[fileOf(album)];

/** One of an album's drawings: its name in the page, and how wide it is for its height. */
export function drawing(album: string, pic: string) {
  const id = `${album}.${pic}`;
  const [, w, h] = read[fileOf(album)].match(new RegExp(`<symbol id="${id}" viewBox="0 0 (\\S+) (\\S+)"`)) ?? [];
  if (!w) throw new Error(`No drawing called ${id} in ${fileOf(album)}`);
  return { id, shape: (Number(w) / Number(h)).toFixed(4) };
}
