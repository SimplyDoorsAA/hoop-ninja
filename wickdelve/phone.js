/* A phone gives a page far less memory than a tablet or a computer, and closes the page when it asks for more.
   So on a phone (the short side of the screen under 500) the pictures are smaller, and the copy a picture was made from is let go once the graphics chip has it. Everything else looks and plays the same */
export const PHONE = typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 500 && typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
/* no picture on the chip is wider or higher than this on a phone (three.js shrinks it as it hands it over) */
export const MOST = 1024;
/* a decoded picture -> a small copy of it, no more than `most` wide, that empties itself once it is on the chip */
export function smaller(t, image, most) {
  const k = Math.min(1, most / Math.max(image.width, image.height)), c = document.createElement('canvas'); c.width = Math.round(image.width * k); c.height = Math.round(image.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height);
  t.image = c; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; return t;
}
/* A device short of memory may take the graphics chip away from the page. The world would stay blank, so once the page is being looked at the game opens itself afresh; it is saved as it is played.
   At most three times in ten minutes, so that a device that cannot manage it does not go round in circles */
export function spare(renderer) {
  if (PHONE) renderer.capabilities.maxTextureSize = MOST;
  const KEY = 'wickdelve_reopened'; let out = false;
  const again = () => { if (!out || document.hidden) return; let was = []; try { was = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(t => Date.now() - t < 600000); if (was.length > 2) return; sessionStorage.setItem(KEY, JSON.stringify([...was, Date.now()])); } catch { return; } location.reload(); };
  renderer.domElement.addEventListener('webglcontextlost', () => { out = true; setTimeout(again, 2500); });
  renderer.domElement.addEventListener('webglcontextrestored', () => again());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(again, 600); });
}
