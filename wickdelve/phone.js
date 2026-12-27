/* A phone gives a page far less memory than a tablet or a computer, and closes the page when it asks for more.
   So on a phone (the short side of the screen under 500) the pictures are smaller, and the copy a picture was made from is let go once the graphics chip has it. Everything else looks and plays the same */
export const PHONE = typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 500 && typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
/* no picture on the chip is wider or higher than this on a phone (three.js shrinks it as it hands it over) */
export const MOST = 1024;
let gone = false;
/* a decoded picture -> a small copy of it, no more than `most` wide, that empties itself once it is on the chip */
export function smaller(t, image, most) {
  const k = Math.min(1, most / Math.max(image.width, image.height)), c = document.createElement('canvas'); c.width = Math.round(image.width * k); c.height = Math.round(image.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height);
  t.image = c; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; gone = true; }; return t;
}
/* when the phone has taken the chip away from the page and gives it back, the emptied pictures are fetched again by opening the page afresh (the game is saved as it is played) */
export function spare(renderer) {
  if (!PHONE) return; renderer.capabilities.maxTextureSize = MOST; renderer.domElement.addEventListener('webglcontextrestored', () => { if (gone) location.reload(); });
}
