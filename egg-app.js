const showcase = document.querySelector('.egg-app-showcase');
const pages = [...showcase.querySelectorAll('.egg-phone-page')];
const dots = [...showcase.querySelectorAll('.egg-app-dot')];
const playback = showcase.querySelector('.egg-app-playback');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;
let paused = reducedMotion.matches;
let onScreen = false;
let timer;

function schedule() {
  clearTimeout(timer);
  if (onScreen && !paused && !document.hidden) {
    timer = setTimeout(() => show((active + 1) % pages.length), 3500);
  }
}

function show(index) {
  active = index;
  pages.forEach((page, i) => {
    const selected = i === index;
    page.dataset.active = String(selected);
    page.setAttribute('aria-hidden', String(!selected));
    dots[i].setAttribute('aria-pressed', String(selected));
  });
  schedule();
}

function setPaused(value) {
  paused = value;
  playback.dataset.paused = String(value);
  playback.setAttribute('aria-label', value ? 'Play screen transitions' : 'Pause screen transitions');
  schedule();
}

dots.forEach((dot, index) => {
  dot.addEventListener('click', () => {
    setPaused(true);
    show(index);
  });
});
playback.addEventListener('click', () => setPaused(!paused));
document.addEventListener('visibilitychange', schedule);
reducedMotion.addEventListener('change', event => setPaused(event.matches));
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  schedule();
}, {threshold: 0.25}).observe(showcase);
setPaused(paused);
showcase.querySelector('.egg-app-controls').hidden = false;
