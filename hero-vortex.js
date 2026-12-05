(() => {
  const track = document.querySelector('.vortex-track');
  const header = document.querySelector('.wrap > header');
  const work = document.getElementById('work');
  function updateWorkTransition() {
    if (!work) return;
    const workTop = work.getBoundingClientRect().top;
    header.classList.toggle('over-work', workTop <= header.offsetHeight);
    const opacity = 1 - smooth(0, 100, window.scrollY);
    document.body.style.setProperty('--hero-divider-opacity', opacity);
  }
  window.addEventListener('scroll', updateWorkTransition, {passive: true});
  window.addEventListener('resize', updateWorkTransition);
  window.addEventListener('pageshow', updateWorkTransition);
  updateWorkTransition();
  const stage = track.querySelector('.typehero');
  const title = stage.querySelector('h1');
  const words = [...title.children].slice(0, 2);
  const signoff = title.querySelector('em');
  const canvas = stage.querySelector('.vortex-art');
  const context = canvas.getContext('2d');
  if (!context) return;
  const texture = new Image();
  const photoNames = canvas.dataset.photos.split(' ');
  const photos = new Map();
  const tileWidth = 256, tileHeight = 176;
  const aspect = tileWidth / tileHeight;
  const email = stage.querySelector('.hero-email');
  const intro = stage.querySelector('.herobase p');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let pixelRatio = 1;
  let width, height, range, headerHeight, splitScale, wordOffsets, gapColor;
  let path = [];
  let frame = 0;
  let lastProgress, displayedProgress, previousTime;

  function smooth(start, end, value) {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function measurePath() {
    const bounds = stage.getBoundingClientRect();
    const mail = email.getBoundingClientRect();
    const copy = intro.getBoundingClientRect();
    const stacked = copy.left < mail.right && copy.bottom <= mail.top;
    const gap = stacked ? (mail.top - copy.bottom - 8) * aspect : copy.left - mail.right - 16;
    const thumbWidth = Math.min(100, Math.max(60, width * .08), Math.max(24, gap));
    const thumbHeight = thumbWidth / aspect;
    const entryCenterX = stacked ? width / 2 : (mail.right + copy.left) / 2 - bounds.left;
    const entryCenterY = (stacked ? (copy.bottom + mail.top) / 2 :
      (Math.max(mail.top, copy.top) + Math.min(mail.bottom, copy.bottom)) / 2) - bounds.top;
    const peakBand = Math.min(width * .275, height * .30);
    const depthScale = width * .50;
    const samples = [];
    // Wind the strip once around an upright, elliptical helix. Continue the same
    // curve past the top edge so the final photo leaves along the same tangent.
    const samplesPerTurn = 768;
    for (let i = 0; i <= samplesPerTurn * 1.5; i++) {
      const t = i / samplesPerTurn;
      const angle = t * Math.PI * 2;
      const front = (1 - Math.cos(angle)) / 2;
      const sweep = Math.sin(angle);
      const axis = entryCenterX + (width / 2 - entryCenterX) * smooth(0, .62, t);
      const x = axis + width * (.355 + .045 * front) * sweep;
      const y = entryCenterY * (1 - t) + height * (.13 * front + .043 * sweep);
      const depth = .10 + .80 * front;
      const band = thumbHeight + (peakBand - thumbHeight) * front * front * (3 - 2 * front);
      const previous = samples.at(-1);
      const travel = previous ? Math.hypot(x - previous.x, y - previous.y,
        (depth - previous.depth) * depthScale) : 0;
      const distance = previous ? previous.distance + travel / ((band + previous.band) * .5 * aspect) : 0;
      samples.push({x, y, depth, band, distance});
      if (t >= 1 && y + band / 2 < -2) break;
    }
    // Bank a continuous width vector around the tangent. Both edges follow the
    // turn, including the narrow side-on view where the strip rolls away.
    for (let i = 0; i < samples.length; i++) {
      const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, dz = (b.depth - a.depth) * depthScale;
      const run = Math.hypot(dx, dz), arc = Math.hypot(run, dy);
      const p = samples[i];
      const roll = .10 + .32 * p.depth;
      p.bx = p.band * (-dx * dy / (arc * run) * Math.cos(roll) - dz / run * Math.sin(roll));
      p.by = p.band * run / arc * Math.cos(roll);
    }
    return samples;
  }

  function requestPhoto(index) {
    if (photos.has(index)) return photos.get(index);
    const photo = {image: new Image()};
    photos.set(index, photo);
    photo.image.decoding = 'async';
    photo.image.onload = () => {
      const w = photo.image.naturalWidth, h = photo.image.naturalHeight;
      photo.w = Math.min(w, h * aspect);
      photo.h = photo.w / aspect;
      photo.x = (w - photo.w) / 2;
      photo.y = (h - photo.h) / 2;
      lastProgress = undefined;
      schedule();
    };
    photo.image.src = '/assets/' + photoNames[index] + '.webp';
    return photo;
  }

  function pointAt(distance) {
    let low = 0, high = path.length - 1;
    while (high - low > 1) {
      const mid = (high + low) >> 1;
      if (path[mid].distance <= distance) low = mid;
      else high = mid;
    }
    const a = path[low], b = path[high];
    const t = (distance - a.distance) / (b.distance - a.distance);
    return {
      x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
      depth: a.depth + (b.depth - a.depth) * t,
      band: a.band + (b.band - a.band) * t,
      bx: a.bx + (b.bx - a.bx) * t, by: a.by + (b.by - a.by) * t
    };
  }

  function paintRibbon(progress) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const opacity = smooth(.006, .07, progress);
    canvas.style.opacity = opacity;
    if (!opacity || !texture.naturalWidth) return;

    const atlasCount = photoNames.length;
    const length = path[path.length - 1].distance;
    // Let the tail lift from the bottom as the leading images reach the upper arc.
    const count = Math.min(atlasCount, Math.max(2, Math.round(length * .90)));
    // Keep moving until the trailing edge of the last photo clears the canvas.
    const head = progress * (count + length);
    const atlasIndex = tile => Math.round(tile * (atlasCount - 1) / Math.max(1, count - 1));
    const slices = [];
    const nextTile = Math.min(count - 1, Math.ceil(head));
    requestPhoto(atlasIndex(nextTile));
    const gapWidth = Math.min(10, Math.max(6, width * .008));
    function halfGapAt(edge) {
      const p = pointAt(Math.max(0, Math.min(length, edge)));
      return gapWidth / (2 * p.band * aspect);
    }
    function addBand(start, end, crop) {
      const near = Math.max(0, start), far = Math.min(length, end);
      if (far <= near) return;
      const steps = Math.ceil((far - near) * 64);
      let a = pointAt(near);
      for (let i = 0; i < steps; i++) {
        const d0 = near + (far - near) * i / steps;
        const d1 = near + (far - near) * (i + 1) / steps;
        const b = pointAt(d1);
        const forward = (b.x - a.x) * (a.by + b.by) >= (b.y - a.y) * (a.bx + b.bx);
        const u = (forward ? d0 - start : end - d1) / (end - start);
        slices.push({a, b, crop, forward, sourceX: crop && crop.x + u * crop.w,
          sourceWidth: crop && (d1 - d0) / (end - start) * crop.w, entrance: smooth(0, .75, (d0 + d1) / 2),
          depth: (a.depth + b.depth) / 2});
        a = b;
      }
    }
    for (let tile = Math.max(0, Math.floor(head - length)); tile < Math.min(count, Math.ceil(head)); tile++) {
      const end = head - tile, start = end - 1;
      const imageStart = tile === count - 1 ? start : start + halfGapAt(start);
      const imageEnd = tile === 0 ? end : end - halfGapAt(end);
      const atlasTile = atlasIndex(tile);
      const original = requestPhoto(atlasTile);
      const crop = original.w ? original : {image: texture, x: atlasTile * tileWidth, y: 0, w: tileWidth, h: tileHeight};
      // Both photos contribute half the gutter, on the same curved surface.
      addBand(start, imageStart, null);
      addBand(imageStart, imageEnd, crop);
      addBand(imageEnd, end, null);
    }
    slices.sort((a, b) => a.depth - b.depth);
    for (const slice of slices) {
      // A printed face reads left to right on both the outward and return sweeps.
      const a = slice.forward ? slice.a : slice.b, b = slice.forward ? slice.b : slice.a;
      const dx = b.x - a.x, dy = b.y - a.y;
      const bx = (a.bx + b.bx) / 2, by = (a.by + b.by) / 2;
      const projectedWidth = (dx * by - dy * bx) / Math.hypot(bx, by);
      if (projectedWidth < .001) continue;
      context.setTransform(dx * pixelRatio, dy * pixelRatio, bx * pixelRatio, by * pixelRatio,
        (a.x - bx / 2) * pixelRatio, (a.y - by / 2) * pixelRatio);
      const bleed = Math.min(.35, .55 / (pixelRatio * projectedWidth));
      context.globalAlpha = slice.entrance;
      if (slice.crop) {
        context.drawImage(slice.crop.image, slice.sourceX, slice.crop.y, slice.sourceWidth, slice.crop.h,
          -bleed, 0, 1 + 2 * bleed, 1);
        context.fillStyle = 'rgba(5, 5, 5,' + .14 * (1 - slice.depth) + ')';
      } else {
        context.fillStyle = gapColor;
      }
      context.fillRect(-bleed, 0, 1 + 2 * bleed, 1);
    }
    context.globalAlpha = 1;
  }

  function draw(time) {
    frame = 0;
    if (!motion.matches || !range) return;
    const target = Math.max(0, Math.min(1, (headerHeight - track.getBoundingClientRect().top) / range));
    const elapsed = previousTime === undefined ? 16.7 : Math.min(time - previousTime, 40);
    previousTime = time;
    if (displayedProgress === undefined) displayedProgress = target;
    // Light damping keeps wheel steps from jolting the folds. Stop at the exact scroll position.
    displayedProgress += (target - displayedProgress) * -Math.expm1(-elapsed / 55);
    if (Math.abs(target - displayedProgress) < .00008) displayedProgress = target;
    const progress = displayedProgress;
    if (progress !== target) schedule();
    else previousTime = undefined;
    if (progress === lastProgress) return;
    lastProgress = progress;

    const split = smooth(0, .16, progress) * (1 - smooth(.84, 1, progress));
    stage.classList.toggle('words-separated', split > .075);
    const scale = 1 - split * (1 - splitScale);
    words.forEach((word, index) => {
      const offset = wordOffsets[index];
      word.style.transform = 'translate(' + offset.x * split + 'px,' + offset.y * split + 'px) scale(' + scale + ')';
    });
    signoff.style.opacity = 1 - smooth(0, .75, split);
    stage.style.setProperty('--intro-opacity', 1 - smooth(0, .85, split));

    paintRibbon(progress);
  }

  function schedule() {
    if (motion.matches && !frame) frame = requestAnimationFrame(draw);
  }

  function measureSplitWords() {
    const masthead = parseFloat(getComputedStyle(stage).getPropertyValue('--masthead'));
    const centerY = masthead + (height - masthead) * .49;
    const inset = Math.max(8, Math.min(48, width * .035));
    const gap = Math.max(9, Math.min(22, width * .018));
    splitScale = Math.min(.52, width * .145 / Math.max(...words.map(word => word.offsetWidth)));
    const halfHeight = splitScale * Math.max(...words.map(word => word.offsetHeight)) / 2 + gap;
    let left = width, right = 0;
    for (const p of path) {
      if (Math.abs(p.y - centerY) > halfHeight + Math.abs(p.by) / 2) continue;
      left = Math.min(left, p.x - Math.abs(p.bx) / 2);
      right = Math.max(right, p.x + Math.abs(p.bx) / 2);
    }
    // Both words use the same type size and stay in the clear space beside the coil.
    splitScale = Math.min(splitScale, (left - inset - gap) / words[0].offsetWidth,
      (width - right - inset - gap) / words[1].offsetWidth);
    wordOffsets = words.map((word, index) => {
      const halfWidth = word.offsetWidth * splitScale / 2;
      const centerX = index === 0 ? inset + halfWidth : width - inset - halfWidth;
      return {
        x: centerX - title.offsetLeft - word.offsetLeft - word.offsetWidth / 2,
        y: centerY - title.offsetTop - word.offsetTop - word.offsetHeight / 2
      };
    });
  }

  function measure() {
    const enabled = motion.matches && !(texture.src && texture.complete && !texture.naturalWidth);
    track.classList.toggle('has-motion', enabled);
    updateWorkTransition();
    displayedProgress = previousTime = undefined;
    lastProgress = undefined;
    if (!enabled) {
      range = 0;
      stage.classList.remove('words-separated');
      words.forEach(word => word.style.removeProperty('transform'));
      signoff.style.removeProperty('opacity');
      stage.style.removeProperty('--intro-opacity');
      return;
    }
    if (!texture.src) texture.src = canvas.dataset.texture;
    width = stage.clientWidth;
    height = stage.clientHeight;
    gapColor = getComputedStyle(track).backgroundColor;
    path = measurePath();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, Math.sqrt(12000000 / (width * height))));
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.imageSmoothingQuality = 'high';
    headerHeight = parseFloat(getComputedStyle(stage).top);
    range = track.offsetHeight - stage.offsetHeight;
    measureSplitWords();
    schedule();
  }

  texture.addEventListener('load', measure);
  texture.addEventListener('error', measure);
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  motion.addEventListener('change', measure);
  measure();
  document.fonts.ready.then(measure);
})();
