'use strict';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const motionButton = document.querySelector('#motion-toggle');
const flowerVideo = document.querySelector('.flower-video');
let motionPaused = false;
let flowerVideoVisible = false;
let layersVisible = false;

function canMove() {
  return !motionPaused && !reducedMotion.matches;
}

function updateFlowerVideo() {
  if (!flowerVideoVisible || document.hidden || !canMove() || layersVisible) {
    flowerVideo.pause();
    flowerVideo.classList.remove('is-playing');
    return;
  }
  flowerVideo.play().catch(() => {});
}

flowerVideo.addEventListener('playing', () => {
  if (!flowerVideo.paused) flowerVideo.classList.add('is-playing');
});
flowerVideo.addEventListener('error', () => flowerVideo.classList.remove('is-playing'));
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    flowerVideoVisible = entry.isIntersecting;
    updateFlowerVideo();
  }).observe(flowerVideo);
}
document.addEventListener('visibilitychange', updateFlowerVideo);

const catTrack = document.querySelector('.cat-track');
const cat = catTrack.querySelector('.cat');
const catEmotion = cat.querySelector('.cat-emotion');
const reactions = [
  { name: 'Радость', icon: '', sprite: [9, 10, 11] },
  { name: 'Прыжок', icon: '✦', sprite: [6, 7, 8], hop: 8 },
  { name: 'Удивление', icon: '!', sprite: [1, 8, 1] }
];
let catVisible = false;
let catFrame = 0;
let catTime = null;
let runTime = 0;
let catPosition = 0;
let catDirection = 1;
let reaction = null;
let reactionTime = 0;
let lastReactionIndex = -1;

function catTrackWidth() {
  return Math.max(0, catTrack.clientWidth - cat.offsetWidth);
}

function updateCat() {
  const canAnimate = catVisible && !document.hidden && (canMove() || reaction);
  if (!canAnimate) {
    cancelAnimationFrame(catFrame);
    catFrame = 0;
    catTime = null;
    if (!reaction) cat.style.setProperty('--frame', 0);
    return;
  }
  if (!catFrame) catFrame = requestAnimationFrame(animateCat);
}

function animateCat(now) {
  catFrame = 0;
  const elapsed = catTime === null ? 0 : Math.min(40, now - catTime);
  catTime = now;
  let spriteFrame = 0;
  let hop = 0;

  if (reaction) {
    reactionTime += elapsed;
    if (reactionTime >= 900) {
      catEmotion.textContent = '';
      reaction = null;
    } else {
      const progress = reactionTime / 900;
      spriteFrame = reaction.sprite[Math.floor(progress * reaction.sprite.length)];
      if (canMove()) hop = -(reaction.hop || 0) * Math.sin(Math.PI * progress);
    }
  } else if (canMove() && !cat.matches(':focus-visible')) {
    const edge = catTrackWidth();
    runTime += elapsed;
    catPosition = Math.max(0, Math.min(edge, catPosition + catDirection * elapsed * .046));
    if (catPosition === edge) catDirection = -1;
    else if (catPosition === 0) catDirection = 1;
    spriteFrame = 2 + Math.floor(runTime / 165) % 4;
  }

  cat.style.setProperty('--frame', spriteFrame);
  cat.style.setProperty('--cat-x', catPosition + 'px');
  cat.style.setProperty('--cat-facing', catDirection);
  cat.style.setProperty('--cat-hop', hop + 'px');
  updateCat();
}

function pickCatReaction(previousIndex) {
  // Исключаем прошлую эмоцию, чтобы соседние реакции отличались.
  const choices = reactions.map((_, index) => index).filter((index) => index !== previousIndex);
  return choices[Math.floor(Math.random() * choices.length)];
}

cat.addEventListener('click', () => {
  lastReactionIndex = pickCatReaction(lastReactionIndex);
  reaction = reactions[lastReactionIndex];
  reactionTime = 0;
  document.querySelector('#footer-cat-result').textContent = 'Реакция: ' + reaction.name;
  catEmotion.textContent = reaction.icon;
  if (!canMove()) {
    reaction = null;
    cat.style.setProperty('--frame', reactions[lastReactionIndex].sprite[1]);
    cat.style.setProperty('--cat-hop', '0px');
    return;
  }
  updateCat();
});

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    catVisible = entry.isIntersecting;
    updateCat();
  }).observe(catTrack);
}
function constrainCat() {
  catPosition = Math.min(catPosition, catTrackWidth());
  cat.style.setProperty('--cat-x', catPosition + 'px');
}
if ('ResizeObserver' in window) new ResizeObserver(constrainCat).observe(catTrack);
else window.addEventListener('resize', constrainCat);
document.addEventListener('visibilitychange', updateCat);

const demoSprite = document.querySelector('.demo-cat .cat-sprite');
const demoEmotion = document.querySelector('.demo-cat .cat-emotion');
const catResult = document.querySelector('#cat-result');
let lastDemoReaction = -1;
let demoAnimation;

document.querySelector('#pet-demo').addEventListener('click', () => {
  demoAnimation?.cancel();
  lastDemoReaction = pickCatReaction(lastDemoReaction);
  const nextReaction = reactions[lastDemoReaction];
  const frames = nextReaction.sprite;
  demoEmotion.textContent = nextReaction.icon;
  catResult.textContent = 'Реакция: ' + nextReaction.name;
  if (!canMove() || typeof demoSprite.animate !== 'function') {
    demoSprite.style.setProperty('--frame', frames[1]);
    return;
  }
  demoSprite.style.removeProperty('--frame');
  const positions = frames.map((spriteFrame) => ({
    backgroundPosition: -64 * spriteFrame + 'px 0',
    easing: 'steps(1, end)'
  }));
  demoAnimation = demoSprite.animate([...positions, positions.at(-1)], { duration: 900 });
  demoAnimation.onfinish = () => { demoEmotion.textContent = ''; };
});

const briefForm = document.querySelector('#site-brief');
const briefText = document.querySelector('#brief-text');
const copyStatus = document.querySelector('#copy-status');

function updateBrief() {
  const answers = new FormData(briefForm);
  const sections = answers.getAll('section');
  briefText.value = [
    'Привет! Хочу обсудить создание сайта.',
    'Тип сайта: ' + answers.get('site-type') + '.',
    'Разделы: ' + (sections.join(', ') || 'пока не выбраны') + '.'
  ].join('\n');
  copyStatus.textContent = '';
}

briefForm.addEventListener('input', updateBrief);
briefForm.addEventListener('submit', (event) => event.preventDefault());
window.addEventListener('pageshow', updateBrief);
updateBrief();

document.querySelector('#copy-brief').addEventListener('click', async () => {
  const text = briefText.value;
  try {
    await navigator.clipboard.writeText(text);
    if (briefText.value === text) copyStatus.textContent = 'Текст скопирован.';
  } catch {
    if (briefText.value !== text) return;
    briefText.focus();
    briefText.select();
    // Выделение остаётся доступным, если браузер запрещает запись в буфер.
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      // Браузер может запретить и этот способ копирования.
    }
    copyStatus.textContent = copied ? 'Текст скопирован.' : 'Текст выделен. Скопируй его вручную.';
  }
});

const dot = document.querySelector('.pointer-dot');
const nativeFields = 'input, select, option, textarea, label, [contenteditable]';
let cursorFrame = 0;
let cursorTime = 0;
let cursorX = 0;
let cursorY = 0;
let pointerX = 0;
let pointerY = 0;

function positionDot() {
  dot.style.transform = 'translate3d(' + cursorX + 'px,' + cursorY + 'px,0)';
}

function hideDot() {
  cancelAnimationFrame(cursorFrame);
  cursorFrame = 0;
  cursorTime = 0;
  dot.classList.remove('active', 'over-control');
}

function followPointer(now) {
  const elapsed = cursorTime ? Math.min(now - cursorTime, 50) : 16;
  const fraction = 1 - Math.exp(-elapsed / 30);
  cursorTime = now;
  cursorX += (pointerX - cursorX) * fraction;
  cursorY += (pointerY - cursorY) * fraction;

  if (Math.hypot(pointerX - cursorX, pointerY - cursorY) > 0.3) {
    cursorFrame = requestAnimationFrame(followPointer);
  } else {
    cursorX = pointerX;
    cursorY = pointerY;
    cursorFrame = 0;
    cursorTime = 0;
  }
  positionDot();
}

window.addEventListener('pointermove', (event) => {
  const target = document.elementFromPoint(event.clientX, event.clientY);
  if (event.pointerType !== 'mouse' || event.buttons || !finePointer.matches || !canMove() ||
      !target || target.closest(nativeFields)) {
    hideDot();
    return;
  }

  const control = target.closest('a, button');
  if (!control && target.closest('h1, h2, h3, p, li, dd, dt, figcaption')) {
    hideDot();
    return;
  }

  pointerX = event.clientX;
  pointerY = event.clientY;
  if (!dot.classList.contains('active')) {
    cursorX = pointerX;
    cursorY = pointerY;
    positionDot();
    dot.classList.add('active');
  }
  dot.classList.toggle('over-control', Boolean(control));
  if (!cursorFrame) cursorFrame = requestAnimationFrame(followPointer);
});

let scrollFrame = 0;
let scrollTarget = 0;
let scrollTime = 0;

function stopWheelScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  scrollTime = 0;
}

function advanceWheelScroll(now) {
  const current = window.scrollY;
  const maxY = document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight;
  scrollTarget = Math.min(maxY, Math.max(0, scrollTarget));
  const difference = scrollTarget - current;
  if (Math.abs(difference) <= 1) {
    window.scrollTo({ top: scrollTarget, behavior: 'instant' });
    stopWheelScroll();
    return;
  }

  const elapsed = scrollTime ? Math.min(now - scrollTime, 50) : 16;
  scrollTime = now;
  const step = Math.abs(difference) * (1 - Math.exp(-elapsed / 72));
  window.scrollTo({ top: current + Math.sign(difference) * Math.max(step, 1), behavior: 'instant' });
  scrollFrame = requestAnimationFrame(advanceWheelScroll);
}

window.addEventListener('wheel', (event) => {
  hideDot();
  const field = event.target instanceof Element && event.target.closest(nativeFields);
  // Небольшие пиксельные импульсы тачпада уже сглаживает браузер.
  const nativeWheel = event.deltaMode === 0 && Math.abs(event.deltaY) < 40;
  if (!canMove() || !finePointer.matches || !event.cancelable || event.defaultPrevented ||
      event.ctrlKey || event.metaKey || event.shiftKey || field || nativeWheel ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
    stopWheelScroll();
    return;
  }

  const root = document.scrollingElement;
  const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? root.clientHeight : 1;
  const current = window.scrollY;
  const delta = event.deltaY * unit;
  const sameDirection = Math.sign(scrollTarget - current) === Math.sign(delta);
  const target = scrollFrame && sameDirection ? scrollTarget : current;
  scrollTarget = Math.min(root.scrollHeight - root.clientHeight, Math.max(0, target + delta));
  if (!scrollFrame && Math.abs(scrollTarget - current) < 1) return;
  event.preventDefault();
  if (!scrollFrame) scrollFrame = requestAnimationFrame(advanceWheelScroll);
}, { passive: false });

window.addEventListener('scroll', () => {
  hideDot();
  clearPanelTilt();
}, { passive: true });
window.addEventListener('pointerdown', () => {
  hideDot();
  stopWheelScroll();
}, { passive: true });
window.addEventListener('pointercancel', hideDot);
document.documentElement.addEventListener('pointerleave', hideDot);
window.addEventListener('blur', () => {
  hideDot();
  stopWheelScroll();
});
finePointer.addEventListener('change', () => {
  hideDot();
  stopWheelScroll();
});
document.addEventListener('keydown', () => {
  hideDot();
  stopWheelScroll();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hideDot();
    stopWheelScroll();
  }
});

const tabs = document.querySelector('.case-tabs');
const tabButtons = [...tabs.querySelectorAll('button')];
const tabLine = tabs.querySelector('.tab-line');
const chapters = tabButtons.map((button) => document.getElementById(button.dataset.panel));
const workMotion = document.querySelector('.work-motion');
const workHitArea = workMotion.querySelector('.work-hit-area');
const workPanel = workHitArea.querySelector('.work-panel');
const windowBar = workMotion.querySelector('.window-bar');
const layerButton = document.querySelector('#toggle-layers');
const layerPanel = document.querySelector('#layer-scene');
const canvasHost = layerPanel.querySelector('.scene-canvas');
const flatLayers = layerPanel.querySelector('.flat-layers');
const layerDetails = document.querySelector('.layer-details');
const layerStatus = document.querySelector('#layer-status');
const layerDescription = document.querySelector('#layer-description');
const layerButtons = [...layerDetails.querySelectorAll('[data-layer]')];
const designPreview = document.querySelector('#design-preview');
const designShot = designPreview.querySelector('.shot-wrap');
const designLink = document.querySelector('#open-design-image');
const designCaption = document.querySelector('#design-caption');
let activeTab = 0;
let motion;
let motionModule;
let sceneModule;
let scene;
let layerTransition;
let layerVersion = 0;
let selectedLayer = 0;
let layerState = 'closed';
let designFrame = 'after';

const descriptions = [
  'Цветы видны по краям. Тёмная маска приглушает их под заголовком.',
  'Полупрозрачное окно смягчает фон. Под текстом заливка плотнее, чем по краям.',
  'Заголовок и строки находятся на переднем плане. Подписи и кнопки остаются неподвижными.'
];

const frames = {
  before: ['case-before.webp', 1600, 550, 'Прежний первый экран. Дефис перенесён на отдельную строку.', 'До обновления · экран 1920 px'],
  after: ['case-after.webp', 1600, 550, 'Новый первый экран. Обе части слогана расположены в двух строках.', 'После обновления · экран 1920 px'],
  desktop: ['case-desktop.webp', 1440, 620, 'Первый экран на компьютере с меню в одну строку.', 'Компьютер · меню в одну строку, ширина экрана 1440 px'],
  phone: ['case-phone.webp', 375, 620, 'Первый экран на телефоне. Меню в две строки, содержимое окна в одну колонку.', 'Телефон · одна колонка, ширина экрана 375 px']
};

function loadMotion() {
  motionModule ??= import('./motion.js').catch(() => null);
  return motionModule;
}

function positionTab(withAnimation = false) {
  const button = tabButtons[activeTab];
  const sameRow = tabLine.dataset.row === String(button.offsetTop);
  const left = button.offsetLeft;
  const width = button.offsetWidth;
  tabLine.dataset.row = String(button.offsetTop);
  const oneRow = tabButtons.every((tab) => tab.offsetTop === button.offsetTop);
  tabs.classList.toggle('has-line', oneRow);
  tabLine.hidden = !oneRow;
  if (motion && canMove() && withAnimation && oneRow && sameRow) {
    motion.slideLine(tabLine, left, width);
  } else {
    motion?.stopLine();
    tabLine.style.left = left + 'px';
    tabLine.style.width = width + 'px';
  }
}

function selectTab(index, focus = false) {
  if (index !== 0 && layerState !== 'closed') resetLayers();
  activeTab = index;
  tabButtons.forEach((button, i) => {
    const active = i === index;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    chapters[i].hidden = !active;
  });
  if (focus) tabButtons[index].focus({ preventScroll: true });
  positionTab(focus);
  if (canMove() && focus) motion?.showChapter(chapters[index]);
}

tabs.setAttribute('role', 'tablist');
tabs.hidden = false;
tabButtons.forEach((button, index) => {
  const chapter = chapters[index];
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', chapter.id);
  chapter.setAttribute('role', 'tabpanel');
  chapter.setAttribute('aria-labelledby', button.id);
  chapter.tabIndex = 0;
  button.addEventListener('click', () => selectTab(index, true));
  button.addEventListener('keydown', (event) => {
    const last = tabButtons.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    selectTab(target, true);
  });
});
selectTab(0);
if ('ResizeObserver' in window) new ResizeObserver(() => positionTab()).observe(tabs);
document.fonts?.ready.then(() => positionTab());

function setFrame(button, group) {
  const key = button.dataset.frame;
  const design = key === 'before' || key === 'after';
  const picture = document.querySelector(design ? '#design-image' : '#device-image');
  const caption = document.querySelector(design ? '#design-caption' : '#device-caption');
  const [file, width, height, alt, label] = frames[key];
  picture.width = width;
  picture.height = height;
  picture.alt = alt;
  picture.src = 'assets/' + file;
  caption.textContent = label;
  group.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)));
  if (design) {
    designFrame = key;
    if (layerState !== 'closed') resetLayers();
    designLink.href = picture.src;
    designLink.hidden = false;
    layerButton.hidden = key !== 'after';
  } else {
    document.querySelector('#device-preview').dataset.device = key;
  }
}

for (const group of document.querySelectorAll('.case-options[hidden]')) {
  const buttons = [...group.querySelectorAll('[data-frame]')];
  for (const button of buttons) button.addEventListener('click', () => setFrame(button, buttons));
  group.hidden = false;
}
for (const image of document.querySelectorAll('.shot-wrap img')) {
  const caption = image.closest('figure').querySelector('figcaption');
  image.addEventListener('error', () => {
    image.dataset.originalCaption = caption.textContent.replace(' · Снимок недоступен.', '');
    caption.textContent = image.dataset.originalCaption + ' · Снимок недоступен.';
    if (image.id === 'design-image') designLink.hidden = true;
  });
  image.addEventListener('load', () => {
    if (image.dataset.originalCaption === caption.textContent.replace(' · Снимок недоступен.', '')) {
      caption.textContent = image.dataset.originalCaption;
    }
    delete image.dataset.originalCaption;
    if (image.id === 'design-image' && layerState === 'closed') designLink.hidden = false;
  });
}

function clearPanelTilt() {
  workPanel.classList.remove('is-tilted');
}

workHitArea.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || !finePointer.matches || !canMove()) {
    clearPanelTilt();
    return;
  }

  // Координаты берём относительно обёртки, которая сохраняет размеры при наклоне.
  const bounds = workHitArea.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) {
    clearPanelTilt();
    return;
  }
  const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
  const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
  workPanel.style.setProperty('--tilt-x', (0.5 - y) * 11 + 'deg');
  workPanel.style.setProperty('--tilt-y', (x - 0.5) * 13 + 'deg');
  workPanel.style.setProperty('--glint-x', x * 100 + '%');
  workPanel.style.setProperty('--glint-y', y * 100 + '%');
  workPanel.classList.add('is-tilted');
});
workHitArea.addEventListener('pointerleave', clearPanelTilt);
workHitArea.addEventListener('pointercancel', clearPanelTilt);
finePointer.addEventListener('change', clearPanelTilt);
window.addEventListener('blur', clearPanelTilt);

function updateLayerChoice() {
  layerDescription.textContent = descriptions[selectedLayer];
  layerButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === selectedLayer)));
  flatLayers.querySelectorAll('.flat-layer').forEach((layer, index) => {
    layer.classList.toggle('is-selected', index === selectedLayer);
  });
  scene?.select(selectedLayer);
}

function releaseScene() {
  layerTransition?.cancel();
  layerTransition = null;
  scene?.dispose();
  scene = null;
  canvasHost.hidden = true;
  canvasHost.replaceChildren();
}

function resetLayers() {
  layerVersion++;
  releaseScene();
  layerState = 'closed';
  layersVisible = false;
  layerPanel.hidden = true;
  layerDetails.hidden = true;
  designShot.hidden = false;
  designLink.hidden = !document.querySelector('#design-image').naturalWidth;
  layerStatus.textContent = '';
  designCaption.textContent = frames[designFrame][4];
  layerButton.textContent = 'Разобрать на слои';
  layerButton.setAttribute('aria-expanded', 'false');
  updateFlowerVideo();
}

function showLayers() {
  designShot.hidden = true;
  designLink.hidden = true;
  layerPanel.hidden = false;
  layerDetails.hidden = false;
  layerButton.textContent = 'Собрать обратно';
  layerButton.setAttribute('aria-expanded', 'true');
  layerStatus.textContent = '';
  designCaption.textContent = 'Как устроено окно';
  updateLayerChoice();
}

function showFlatLayers() {
  layerVersion++;
  releaseScene();
  layerState = 'open';
  flatLayers.hidden = false;
  showLayers();
}

function transitionLayers(open) {
  layerTransition?.cancel();
  const target = open ? 1 : 0;
  layerState = open ? 'open' : 'closing';
  layerButton.textContent = open ? 'Собрать обратно' : 'Разобрать на слои';
  const complete = () => {
    layerTransition = null;
    if (!open) resetLayers();
  };
  if (motion && canMove()) {
    layerTransition = motion.moveLayers(scene, target, complete);
  } else {
    scene.render(target);
    complete();
  }
}

async function openLayers() {
  const version = ++layerVersion;
  layerState = 'loading';
  layersVisible = true;
  updateFlowerVideo();
  selectedLayer = 0;
  if (!canMove() || !window.WebGL2RenderingContext || designPreview.clientWidth < 220) {
    showFlatLayers();
    return;
  }
  layerStatus.textContent = 'Готовлю схему…';
  layerButton.textContent = 'Отменить';
  try {
    sceneModule ??= import('./case-layers.js');
    const [factory, animation] = await Promise.all([sceneModule, loadMotion()]);
    if (version !== layerVersion) return;
    motion ??= animation;
    showLayers();
    flatLayers.hidden = true;
    canvasHost.hidden = false;
    scene = factory.createLayerScene(canvasHost, () => {
      if (version === layerVersion) showFlatLayers();
    });
    updateLayerChoice();
    transitionLayers(true);
  } catch {
    if (version === layerVersion) showFlatLayers();
  }
}

layerButton.hidden = designFrame !== 'after';
layerButton.addEventListener('click', () => {
  if (layerState === 'closed') openLayers();
  else if (layerState === 'closing') transitionLayers(true);
  else if (scene) transitionLayers(false);
  else resetLayers();
});
layerButtons.forEach((button, index) => button.addEventListener('click', () => {
  selectedLayer = index;
  updateLayerChoice();
}));

let windowObserver;
let introSeen = false;
function observeEntrance() {
  if (introSeen || !motion || !canMove() || !('IntersectionObserver' in window)) return;
  const alreadyVisible = windowBar.getBoundingClientRect().top < innerHeight;
  const late = performance.now() > 900 || window.scrollY > 24;
  if ((alreadyVisible && late) || location.hash === '#work') {
    introSeen = true;
    return;
  }
  windowObserver?.disconnect();
  windowObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    introSeen = true;
    windowObserver.disconnect();
    if (canMove() && !workMotion.contains(document.activeElement) && location.hash !== '#work') {
      motion.showWindow(workMotion, matchMedia('(max-width: 700px)').matches);
    }
  });
  windowObserver.observe(windowBar);
}

workMotion.addEventListener('focusin', () => motion?.stopWindow());
document.querySelector('a[href="#work"]').addEventListener('click', () => {
  introSeen = true;
  windowObserver?.disconnect();
  motion?.stopWindow();
});

function applyMotionPreference() {
  document.documentElement.classList.toggle('motion-paused', !canMove());
  motionButton.hidden = reducedMotion.matches;
  motionButton.textContent = motionPaused ? 'Включить анимацию' : 'Остановить анимацию';
  if (!canMove()) {
    if (layerState === 'closing') resetLayers();
    else if (layerState !== 'closed') showFlatLayers();
    windowObserver?.disconnect();
    motion?.stop();
    positionTab();
    hideDot();
    stopWheelScroll();
    clearPanelTilt();
    demoAnimation?.cancel();
    reaction = null;
    catEmotion.textContent = '';
    cat.style.removeProperty('--cat-hop');
  } else {
    loadMotion().then((module) => {
      motion ??= module;
      observeEntrance();
    });
  }
  updateCat();
  updateFlowerVideo();
}
motionButton.addEventListener('click', () => {
  motionPaused = !motionPaused;
  applyMotionPreference();
});
reducedMotion.addEventListener('change', applyMotionPreference);
applyMotionPreference();

