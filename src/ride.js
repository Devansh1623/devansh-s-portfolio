// Turns page scroll into a position along the line: 0 is Tokyo, 5 is Miyajima.
const NAMES = [
  ['東京', 'TOKYO'], ['富士山', 'MT FUJI'], ['京都', 'KYOTO'],
  ['嵐山', 'ARASHIYAMA'], ['奈良', 'NARA'], ['宮島', 'MIYAJIMA'],
];
const HOLD = 0.12;
const smooth = (t) => t * t * (3 - 2 * t);

export function createRide({ onStop }) {
  const sections = [...document.querySelectorAll('main section')];
  const links = [...document.querySelectorAll('nav a[href^="#"]:not(.brand), .route a')];
  const board = document.querySelector('#board');
  let pos = -HOLD;
  let stop = -1;

  function read() {
    const max = document.documentElement.scrollHeight - innerHeight;
    let i = 0;
    sections.forEach((s, n) => { if (s.offsetTop <= scrollY + 2) i = n; });
    const top = sections[i].offsetTop;
    const last = i === sections.length - 1;
    const length = Math.max(1, (last ? max : sections[i + 1].offsetTop) - top);
    const y = Math.min(length, Math.max(0, scrollY - top));
    if (last) pos = i - HOLD + 2 * HOLD * (y / length);
    else {
      // drift slowly while a section is read, then run to the next station
      const run = Math.min(innerHeight * 0.7, length * 0.6);
      const read = length - run;
      pos = y < read ? i - HOLD + 2 * HOLD * (y / read) : i + HOLD + (1 - 2 * HOLD) * smooth((y - read) / run);
    }
    const near = Math.max(0, Math.min(NAMES.length - 1, Math.round(pos)));
    if (near !== stop) {
      if (stop >= 0) onStop();
      stop = near;
      const [ja, en] = NAMES[stop];
      board.querySelector('[lang]').textContent = ja;
      board.querySelector('b').textContent = en;
      for (const link of links) {
        if (link.hash === '#' + sections[stop].id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    }
  }
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  read();
  return { position: () => pos };
}
