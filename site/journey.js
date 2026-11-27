(() => {
  const story = document.querySelector('.rail-story');
  if (!story) return;
  const stage = story.querySelector('.film-stage');
  let video = stage.querySelector('video');
  let standby = video.cloneNode(false);
  video.after(standby);
  video.dataset.active = '';
  let selected = 0;
  function clipUrl(index) {
    const format = portrait.matches ? 'vertical' : 'wide';
    return 'assets/terminal/' + format + '-' + chapters[index].dataset.clip + '.mp4?v=' + (portrait.matches ? 'portrait2' : 'light');
  }
  function prepareNext() {
    if (reduced.matches || current < 0 || document.hidden) return;
    const next = (current + 1) % chapters.length;
    const url = clipUrl(next);
    if (standby.getAttribute('src') !== url) {
      standby.preload = 'auto';
      standby.src = url;
      standby.load();
    }
  }
  const chapters = [...stage.querySelectorAll('.film-chapter')];
  const stops = stage.querySelector('.film-stops');
  const mast = document.querySelector('.mast');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const image = stage.querySelector('picture img');
  const source = stage.querySelector('picture source');
  let current = -1;
  let playingScene = '';
  let scheduled = false;
  function selectScene(index) {
    selected = index;
    update();
  }
  const buttons = chapters.map((chapter, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.number = String(index + 1).padStart(2, '0');
    button.textContent = chapter.dataset.label;
    button.setAttribute('aria-label', 'Этап ' + (index + 1) + '. ' + chapter.dataset.label);
    button.onclick = () => selectScene(index);
    stops.append(button);
    return button;
  });
  function update() {
    scheduled = false;
    const rect = story.getBoundingClientRect();
    if (rect.bottom <= mast.offsetHeight || rect.top >= innerHeight || document.hidden) {
      video.pause();
      return;
    }
    const index = selected;
    if (current !== index) {
      chapters.forEach((chapter, i) => {
        chapter.hidden = i !== index;
        if (i === index) buttons[i].setAttribute('aria-current', 'step');
        else buttons[i].removeAttribute('aria-current');
      });
      if (!reduced.matches && current >= 0) chapters[index].animate?.([{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180});
      nextButton.textContent = index === chapters.length - 1 ? "К началу ↻" : "Дальше →";
      current = index;
      story.dataset.stage = String(index + 1);
    }
    const clip = chapters[index].dataset.clip;
    const base = 'assets/terminal/';
    const key = (portrait.matches ? 'vertical-' : 'wide-') + clip;
    const mode = key + (reduced.matches ? '-still' : '');
    if (mode !== playingScene) {
      playingScene = mode;
      video.classList.remove('playing');
      source.srcset = base + 'vertical-' + clip + '.webp?v=portrait2';
      image.src = base + 'wide-' + clip + '.webp';
      if (reduced.matches) {
        for (const player of [video, standby]) {
          player.removeAttribute('src');
          player.load();
        }
        return;
      }
      const url = clipUrl(index);
      video.pause();
      if (standby.getAttribute('src') === url) {
        delete video.dataset.active;
        [video, standby] = [standby, video];
        video.dataset.active = '';
      }
      if (video.getAttribute('src') !== url) video.src = url;
      else if (video.currentTime > 0) video.currentTime = 0;
      video.muted = true;
      video.play().catch(() => {});
    } else if (!reduced.matches && video.paused && !video.ended && !video.error) {
      video.play().catch(() => {});
    }
  }
  function queue() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }
  function resize() {
    story.style.setProperty('--mast', mast.offsetHeight + 'px');
    queue();
  }
  for (const player of [video, standby]) {
    player.addEventListener('playing', () => {
      if (player !== video) return;
      player.classList.add('playing');
      prepareNext();
    });
    player.addEventListener('error', () => player.classList.remove('playing'));
  }
  const nextButton = stage.querySelector('.film-next');
  const advance = () => selectScene((selected + 1) % chapters.length);
  nextButton.onclick = advance;
  stage.addEventListener('click', event => {
    if (event.target.closest('a, button, nav') || window.getSelection()?.toString()) return;
    advance();
  });
  story.classList.add('ready');
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', resize);
  portrait.addEventListener('change', queue);
  reduced.addEventListener('change', () => {
    playingScene = '';
    if (reduced.matches) {
      for (const player of [video, standby]) {
        player.pause();
        player.classList.remove('playing');
        player.removeAttribute('src');
        player.load();
      }
    }
    update();
  });
  document.addEventListener('visibilitychange', queue);
  resize();
  update();
})();
