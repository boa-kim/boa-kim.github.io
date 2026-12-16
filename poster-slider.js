document.querySelectorAll('.egg-media:has(.poster-controls)').forEach(slider => {
  const track = slider.querySelector('.poster-track');
  const count = track.children.length;
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const counter = slider.querySelector('output span');
  if (counter) {
    const update = () => {
      const position = Math.max(1, Math.min(count, current() + 1));
      const label = String(position).padStart(2, '0');
      if (counter.textContent !== label) counter.textContent = label;
    };
    track.addEventListener('scroll', update, {passive: true});
    update();
  }
  function move(step) {
    const target = (current() + step + count) % count;
    track.scrollTo({left: target * track.clientWidth, behavior: 'instant'});
  }
  slider.querySelectorAll('button[data-step]').forEach(button => {
    button.addEventListener('click', () => move(Number(button.dataset.step)));
  });
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
});
