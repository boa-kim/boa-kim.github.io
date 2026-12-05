const preview = document.querySelector('.website-preview');
const tabs = [...preview.querySelectorAll('.web-tab input')];
const screens = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const playback = preview.querySelector('.web-playback');
const original = preview.querySelector('.web-original');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

let current = 0;
let paused = motionPreference.matches;
let completed = false;
let visible = false;
let frame = 0;
let lastTick = null;
let hold = 1500;
let position = 0;

function setPaused(value, ended = false) {
  paused = value;
  completed = ended;
  playback.dataset.paused = String(value);
  const screen = screens[current];
  const atEnd = screen.scrollTop >= screen.scrollHeight - screen.clientHeight - 2;
  playback.setAttribute('aria-label', !value ? 'Pause scrolling' : atEnd ? 'Replay scrolling' : 'Play scrolling');
  schedule();
}

function schedule() {
  cancelAnimationFrame(frame);
  lastTick = null;
  if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
}

function tick(time) {
  const elapsed = lastTick === null ? 0 : Math.min(time - lastTick, 100);
  lastTick = time;
  const screen = screens[current];
  const distance = screen.scrollHeight - screen.clientHeight;
  if (hold > 0) {
    hold -= elapsed;
  } else if (distance > 0) {
    position = Math.min(distance, position + elapsed * screen.clientHeight / 5500);
    screen.scrollTop = position;
    if (position >= distance) {
      setPaused(true, true);
      return;
    }
  }
  frame = requestAnimationFrame(tick);
}

function syncPage() {
  current = tabs.findIndex(tab => tab.checked);
  const screen = screens[current];
  screen.scrollTop = 0;
  position = 0;
  hold = 1500;
  original.href = tabs[current].dataset.liveUrl;
  setPaused(paused && !completed);
}

tabs.forEach((tab, i) => {
  const screen = screens[i];
  tab.addEventListener('change', syncPage);
  tab.addEventListener('keydown', event => {
    if (event.key !== 'Home' && event.key !== 'End' && event.key !== 'Enter') return;
    event.preventDefault();
    const next = event.key === 'Enter' ? tab : event.key === 'Home' ? tabs[0] : tabs[tabs.length - 1];
    next.focus();
    next.click();
  });
  screen.addEventListener('wheel', () => setPaused(true), {passive: true});
  screen.addEventListener('touchstart', () => setPaused(true), {passive: true});
  screen.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) setPaused(true);
  });
});
playback.addEventListener('click', () => {
  if (paused) {
    const screen = screens[current];
    if (screen.scrollTop >= screen.scrollHeight - screen.clientHeight - 2) screen.scrollTop = 0;
    position = screen.scrollTop;
    hold = 0;
  }
  setPaused(!paused);
});
document.addEventListener('visibilitychange', schedule);
motionPreference.addEventListener('change', event => setPaused(event.matches));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  schedule();
}).observe(preview);
syncPage();
window.addEventListener('pageshow', () => {
  if (!tabs[current].checked) syncPage();
});
playback.hidden = false;
