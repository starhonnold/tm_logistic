(() => {
  'use strict';
  const scriptBase = new URL('./assets/showcase/', document.currentScript.src);
  const data = [
    {label: 'Крытый вагон', description: 'Для грузов, которым нужна защита от осадков в пути.', image: 'covered.webp'},
    {label: 'ИВ-термос', description: 'Изотермический вагон для перевозки скоропортящихся грузов.', image: 'insulated.webp'}
  ];
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const turnIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M6.6 8.8c1.6-.9 3.5-1.4 5.5-1.4 4.9 0 8.5 2 8.5 4.6s-3.6 4.6-8.5 4.6c-4.9 0-8.5-2-8.5-4.6"/><path d="M6.6 4.9v4.5h4.6"/></svg>';
  let engine;
  function loadEngine() {
    if (!engine) engine = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('wagon-engine.js', scriptBase).href;
      script.onload = () => resolve(window.TMWagonEngine);
      script.onerror = reject;
      document.head.append(script);
    });
    return engine;
  }

  document.querySelectorAll('[data-wagon-showcase]').forEach((host, index) => {
    if (host.dataset.ready) return;
    host.dataset.ready = 'true';
    host.classList.add('tm-wagon-showcase');
    const name = 'tm-wagon-type-' + index;
    host.innerHTML =
      '<div class="tm-wagon-top"><fieldset class="tm-wagon-switch"><legend>Тип вагона</legend>' +
      data.map((item, i) => '<label><input type="radio" name="' + name + '" value="' + i + '"' + (i ? '' : ' checked') + '><span>' + item.label + '</span></label>').join('') +
      '</fieldset></div>' +
      '<div class="tm-wagon-stage"><img class="tm-wagon-poster" alt="Объёмная иллюстрация крытого грузового вагона" loading="lazy"><canvas hidden aria-hidden="true"></canvas></div>' +
      '<div class="tm-wagon-bottom"><p class="tm-wagon-copy" aria-live="polite"></p><div class="tm-wagon-nav" hidden>' +
      '<button type="button" class="tm-wagon-turn" data-dir="-1" aria-label="Повернуть вагон влево">' + turnIcon + '</button>' +
      '<button type="button" class="tm-wagon-turn tm-wagon-turn-right" data-dir="1" aria-label="Повернуть вагон вправо">' + turnIcon + '</button></div></div>';
    const stage = host.querySelector('.tm-wagon-stage');
    const nav = host.querySelector('.tm-wagon-nav');
    const poster = stage.querySelector('img');
    const canvas = stage.querySelector('canvas');
    const copy = host.querySelector('.tm-wagon-copy');
    let mode = 0;
    let yaw = 0.47;
    let pitch = 0.295;
    let view;
    let frame = 0;
    let activePointer = null;
    let visible = false;
    let inViewport;
    function updateDescription() {
      poster.src = new URL(data[mode].image, scriptBase).href;
      poster.alt = 'Объёмная иллюстрация модели «' + data[mode].label + '»';
      copy.textContent = data[mode].description;
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; }
    function repaint() {
      if (view) view.paint({yaw, pitch, mode});
    }
    function orbit(to, duration = 700) {
      stop();
      if (media.matches || !visible) { yaw = to; repaint(); return; }
      const from = yaw;
      const start = performance.now();
      function animate(now) {
        const p = Math.min(1, (now - start) / duration);
        yaw = from + (to - from) * (1 - Math.pow(1 - p, 3));
        repaint();
        if (p < 1 && visible && !document.hidden) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }
    function usePoster() {
      stop();
      view?.dispose();
      view = undefined;
      canvas.hidden = true;
      poster.hidden = false;
      nav.hidden = true;
      stage.classList.remove('tm-wagon-interactive');
    }
    async function activate() {
      if (host.dataset.loading) return;
      host.dataset.loading = 'true';
      try {
        const library = await loadEngine();
        canvas.hidden = false;
        view = library.createWagonView(canvas);
        repaint();
        poster.hidden = true;
        nav.hidden = false;
        stage.classList.add('tm-wagon-interactive');
        if (!media.matches && visible) {
          yaw = 0.95;
          orbit(0.47, 1700);
        }
      } catch { usePoster(); }
    }
    host.addEventListener('change', event => {
      if (event.target.name !== name) return;
      mode = Number(event.target.value);
      updateDescription();
      if (view) {
        const target = mode ? 0.72 : 0.47;
        // Take the shortest turn even after several full rotations.
        const TAU = Math.PI * 2;
        orbit(yaw + ((target - yaw + Math.PI) % TAU + TAU) % TAU - Math.PI);
        repaint();
      }
    });
    host.querySelectorAll('.tm-wagon-turn').forEach(button => {
      button.addEventListener('click', () => orbit(yaw + Number(button.dataset.dir) * Math.PI / 4));
    });
    stage.addEventListener('pointerdown', event => {
      if (!view || activePointer || event.button !== 0) return;
      stop();
      activePointer = {id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch};
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', event => {
      if (activePointer?.id !== event.pointerId) return;
      yaw = activePointer.yaw + (activePointer.x - event.clientX) * 0.009;
      pitch = Math.max(0.13, Math.min(0.73, activePointer.pitch + (event.clientY - activePointer.y) * 0.003));
      repaint();
    });
    stage.addEventListener('lostpointercapture', () => { activePointer = null; });
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); usePoster(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    media.addEventListener('change', () => { stop(); repaint(); });
    new ResizeObserver(repaint).observe(stage);
    updateDescription();
    if ('IntersectionObserver' in window) {
      inViewport = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) activate(); else stop();
      });
      inViewport.observe(host);
    } else { visible = true; activate(); }
  });
})();
