(() => {
  const dot = document.querySelector('.pointer-dot');
  const enabled = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let x, y, targetX, targetY, frame;

  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    dot.hidden = true;
  }

  function follow() {
    x += (targetX - x) * 0.32;
    y += (targetY - y) * 0.32;
    const moving = Math.hypot(targetX - x, targetY - y) > 0.3;
    dot.style.transform = 'translate(' + (moving ? x : targetX) + 'px,' + (moving ? y : targetY) + 'px)';
    frame = moving ? requestAnimationFrame(follow) : 0;
  }

  document.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType !== 'mouse') return hide();
    targetX = event.clientX;
    targetY = event.clientY;
    if (dot.hidden) {
      x = targetX;
      y = targetY;
      dot.hidden = false;
    }
    if (!frame) follow();
  }, {passive: true});

  document.documentElement.addEventListener('pointerleave', hide);
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') hide();
  });
  window.addEventListener('blur', hide);
  enabled.addEventListener('change', hide);
})();
