(() => {
  const timeline = gsap.timeline({paused: true});
  const cards = [...document.querySelectorAll('.clip')];
  cards.forEach((card, i) => {
    const start = Number(card.dataset.start);
    const end = start + Number(card.dataset.duration);
    const paper = card.querySelector('.ticket');
    timeline.set(paper, {opacity: 0}, 0);
    timeline.set(paper, {opacity: 1}, start);
    if (i > 0) {
      timeline.fromTo(paper, {xPercent: -9, rotation: -.9}, {xPercent: 0, rotation: 0, duration: .32, ease: 'power3.out'}, start);
      timeline.fromTo(card.querySelector('strong'), {yPercent: 32}, {yPercent: 0, duration: .29, ease: 'power2.out'}, start);
    }
    timeline.fromTo(card.querySelector('.stub svg'), {scale: .8}, {scale: 1, duration: .32, ease: 'back.out(1.7)'}, start);
    timeline.fromTo(card.querySelectorAll('.passed'), {scale: .6}, {scale: 1, stagger: .035, duration: .22}, start);
    timeline.set(paper, {opacity: 0}, end);
  });
  window.__timelines = {dispatch: timeline};
  timeline.time(.001);
  // The site and HyperFrames seek the same paused composition.
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'tm-ticket-time') return;
    timeline.time(Math.min(19.999, Math.max(.001, event.data.time)));
  });
  if (parent !== window) parent.postMessage({type: 'tm-ticket-ready'}, '*');
})();
