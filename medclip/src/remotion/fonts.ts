import { continueRender, delayRender, staticFile } from 'remotion';
import { FONTS } from './brand';

let started = false;
/** Load the bundled OFL fonts from the public dir (fonts/<file>) before the first frame renders. */
export function ensureFonts() {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('brand fonts');
  const faces = Object.values(FONTS).map(
    (f) => new FontFace(f.family, `url(${staticFile(`fonts/${f.file}`)})`, { weight: String(f.weight), style: f.style }),
  );
  Promise.all(faces.map((ff) => ff.load().then((loaded) => document.fonts.add(loaded))))
    .then(() => continueRender(handle))
    .catch((e) => { console.error('font load failed', e); continueRender(handle); });
}
