import { animate, createTimeline } from './vendor/anime-4.2.2.min.js';

let entrance;
let chapter;
let line;

export function stopWindow() {
  entrance?.revert();
  entrance = null;
}

export function showWindow(wrapper, compact) {
  stopWindow();
  entrance = createTimeline({ defaults: { ease: 'out(3)' } });
  entrance.add(wrapper, {
    y: [compact ? 8 : 20, 0],
    scale: [compact ? 1 : 0.985, 1],
    duration: compact ? 320 : 520
  }, 0);
  entrance.add(wrapper.querySelector('.case-intro'), {
    opacity: [0.72, 1],
    duration: compact ? 260 : 400
  }, 55);
}

export function showChapter(panel) {
  chapter?.revert();
  chapter = animate(panel, { opacity: [0.75, 1], duration: 150, ease: 'out(2)' });
}

export function stopLine() {
  line?.cancel();
  line = null;
}

export function slideLine(indicator, left, width) {
  stopLine();
  line = animate(indicator, {
    left: left + 'px',
    width: width + 'px',
    duration: 180,
    ease: 'out(3)'
  });
}

export function stop() {
  stopWindow();
  chapter?.revert();
  chapter = null;
  stopLine();
}

export function moveLayers(scene, target, complete) {
  const state = { position: scene.progress };
  return animate(state, {
    position: target,
    duration: matchMedia('(max-width: 700px)').matches ? 360 : target ? 640 : 420,
    ease: 'inOut(3)',
    onUpdate: () => scene.render(state.position),
    onComplete: complete
  });
}

