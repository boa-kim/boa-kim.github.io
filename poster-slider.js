document.querySelectorAll('.egg-media:has(.poster-controls)').forEach(slider => {
  const track = slider.querySelector('.poster-track');
  const count = track.children.length;
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  function fitCurrentSlide() {
    if (!track.clientWidth) return;
    const slide = track.children[Math.min(count - 1, Math.max(0, current()))];
    const photo = slide.querySelector('img');
    track.style.aspectRatio = photo.getAttribute('width') + ' / ' + photo.getAttribute('height');
  }
  if (slider.closest('#poster-design')) {
    track.addEventListener('scroll', fitCurrentSlide, {passive:true});
    new ResizeObserver(fitCurrentSlide).observe(track);
    fitCurrentSlide();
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
