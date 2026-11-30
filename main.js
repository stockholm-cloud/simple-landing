'use strict';

const hero = document.querySelector('.hero');
const panel = document.querySelector('.work-motion');
const statement = document.querySelector('.service-statement');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let words = [];
let frame = 0;

function renderMotion() {
  frame = 0;
  if (reducedMotion.matches) return;

  const viewport = window.innerHeight;
  const heroBounds = hero.getBoundingClientRect();
  const heroProgress = Math.max(0, Math.min(1, -heroBounds.top / heroBounds.height));
  panel.style.setProperty('--panel-y', `${-90 * heroProgress}px`);

  const textBounds = statement.getBoundingClientRect();
  const textProgress = (viewport * 0.94 - textBounds.top) / (viewport * 0.52);
  words.forEach((word, index) => {
    const progress = Math.max(0, Math.min(1, textProgress * words.length - index));
    word.style.setProperty('--word-reveal', Math.round(progress * 100) + '%');
  });
}

function scheduleMotion() {
  if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(renderMotion);
}

function configureMotion() {
  const text = statement.textContent.trim();
  if (reducedMotion.matches) {
    cancelAnimationFrame(frame);
    frame = 0;
    words = [];
    statement.textContent = text;
    panel.style.removeProperty('--panel-y');
    return;
  }

  // Пробелы остаются текстовыми узлами, чтобы фраза читалась целиком.
  words = text.split(/\s+/).map((textWord) => {
    const word = document.createElement('span');
    word.className = 'service-word';
    word.textContent = textWord;
    return word;
  });
  statement.replaceChildren(...words.flatMap((word, index) => index ? [' ', word] : [word]));
  scheduleMotion();
}

window.addEventListener('scroll', scheduleMotion, { passive: true });
window.addEventListener('resize', scheduleMotion);
reducedMotion.addEventListener('change', configureMotion);
configureMotion();

const flowerVideo = document.querySelector('.flower-video');
let flowerVideoVisible = false;

function updateFlowerVideo() {
  if (!flowerVideoVisible || document.hidden || reducedMotion.matches) {
    flowerVideo.pause();
    return;
  }
  // Если браузер блокирует автозапуск, первый кадр остаётся фоном.
  flowerVideo.play().catch(() => {});
}

const flowerObserver = new IntersectionObserver(([entry]) => {
  flowerVideoVisible = entry.isIntersecting;
  updateFlowerVideo();
});
flowerObserver.observe(flowerVideo);
reducedMotion.addEventListener('change', updateFlowerVideo);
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
  const canAnimate = catVisible && !document.hidden && (!reducedMotion.matches || reaction);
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
      if (!reducedMotion.matches) hop = -(reaction.hop || 0) * Math.sin(Math.PI * progress);
    }
  } else if (!reducedMotion.matches && !cat.matches(':focus-visible')) {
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
  catEmotion.textContent = reaction.icon;
  updateCat();
});

const catObserver = new IntersectionObserver(([entry]) => {
  catVisible = entry.isIntersecting;
  updateCat();
});
catObserver.observe(catTrack);
new ResizeObserver(() => {
  catPosition = Math.min(catPosition, catTrackWidth());
  cat.style.setProperty('--cat-x', catPosition + 'px');
}).observe(catTrack);
document.addEventListener('visibilitychange', updateCat);
reducedMotion.addEventListener('change', updateCat);

const demoSprite = document.querySelector('.demo-cat .cat-sprite');
const demoEmotion = document.querySelector('.demo-cat .cat-emotion');
const catResult = document.querySelector('#cat-result');
let lastDemoReaction = -1;
let demoAnimation;

document.querySelector('#pet-demo').addEventListener('click', () => {
  demoAnimation?.cancel();
  lastDemoReaction = pickCatReaction(lastDemoReaction);
  const nextReaction = reactions[lastDemoReaction];
  const frames = reducedMotion.matches
    ? [nextReaction.sprite[1]]
    : nextReaction.sprite;

  // Сдвигаем ленту на ширину кадра, без промежуточных позиций.
  const positions = frames.map((spriteFrame) => ({
    backgroundPosition: -64 * spriteFrame + 'px 0',
    easing: 'steps(1, end)'
  }));
  demoEmotion.textContent = nextReaction.icon;
  catResult.textContent = 'Реакция: ' + nextReaction.name;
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

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const dot = document.querySelector('.pointer-dot');

panel.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;

  // Измеряем неподвижную рамку, чтобы наклон не менял координаты указателя.
  const bounds = panel.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  panel.style.setProperty('--tilt-x', (0.5 - y) * 11 + 'deg');
  panel.style.setProperty('--tilt-y', (x - 0.5) * 13 + 'deg');
  panel.style.setProperty('--glint-x', x * 100 + '%');
  panel.style.setProperty('--glint-y', y * 100 + '%');
});

function resetPanelTilt() {
  for (const property of ['--tilt-x', '--tilt-y', '--glint-x', '--glint-y']) {
    panel.style.removeProperty(property);
  }
}

panel.addEventListener('pointerleave', resetPanelTilt);
finePointer.addEventListener('change', resetPanelTilt);
reducedMotion.addEventListener('change', resetPanelTilt);

let dotRequest = 0;
let targetX = 0;
let targetY = 0;
let dotX = 0;
let dotY = 0;
let dotTime = null;

function animateDot(now) {
  const elapsed = dotTime === null ? 16 : Math.min(50, now - dotTime);
  dotTime = now;
  const follow = 1 - Math.exp(-elapsed / 61);
  dotX += (targetX - dotX) * follow;
  dotY += (targetY - dotY) * follow;
  const moving = Math.hypot(targetX - dotX, targetY - dotY) > 0.2;
  dot.style.transform = 'translate3d(' + dotX + 'px,' + dotY + 'px,0)';
  dotRequest = moving ? requestAnimationFrame(animateDot) : 0;
  if (!moving) dotTime = null;
}

function hideDot() {
  dot.classList.remove('active');
  cancelAnimationFrame(dotRequest);
  dotRequest = 0;
  dotTime = null;
}

window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;
  targetX = event.clientX;
  targetY = event.clientY;
  if (!dot.classList.contains('active')) {
    dotX = targetX;
    dotY = targetY;
    dot.style.transform = 'translate3d(' + dotX + 'px,' + dotY + 'px,0)';
    dot.classList.add('active');
  }
  if (!dotRequest) dotRequest = requestAnimationFrame(animateDot);
});
document.documentElement.addEventListener('pointerleave', hideDot);
window.addEventListener('blur', hideDot);
finePointer.addEventListener('change', hideDot);
reducedMotion.addEventListener('change', hideDot);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideDot();
});
