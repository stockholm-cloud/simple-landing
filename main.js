const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const hero = document.querySelector('.hero');
const track = document.querySelector('.cat-track');
const cat = track.querySelector('.cat');
const dot = document.querySelector('.pointer-dot');

let heroVisible = false;
let catVisible = false;
let catRequest = 0;
let lastTime = null;
let position = 0;
let direction = 1;
let travelTime = 0;
let reactionTime = 0;

const sceneryObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.target === hero) heroVisible = entry.isIntersecting;
    else catVisible = entry.isIntersecting;
  }
  updateVisibility();
});
sceneryObserver.observe(hero);
sceneryObserver.observe(track);

function updateVisibility() {
  hero.classList.toggle('is-visible', heroVisible && !document.hidden && !reducedMotion.matches);
  if (document.hidden || !catVisible) {
    cancelAnimationFrame(catRequest);
    catRequest = 0;
    lastTime = null;
    return;
  }
  if (!catRequest && (!reducedMotion.matches || reactionTime > 0)) {
    catRequest = requestAnimationFrame(animateCat);
  }
}

function animateCat(now) {
  catRequest = 0;
  const elapsed = lastTime === null ? 0 : Math.min(40, now - lastTime);
  lastTime = now;
  const maxPosition = Math.max(0, track.clientWidth - cat.offsetWidth);
  position = Math.min(position, maxPosition);
  let frame = 0;
  let hop = 0;

  if (reactionTime > 0) {
    frame = reducedMotion.matches ? 10 : 9 + Math.min(2, Math.floor((1050 - reactionTime) / 350));
    reactionTime = Math.max(0, reactionTime - elapsed);
  } else if (!reducedMotion.matches && !cat.matches(':focus-visible')) {
    travelTime += elapsed;
    const cycle = travelTime % 8700;
    if (cycle < 6700) {
      position += direction * elapsed * 0.056;
      if (position >= maxPosition || position <= 0) {
        position = Math.min(maxPosition, Math.max(0, position));
        direction = position === 0 ? 1 : -1;
      }
      frame = 2 + Math.floor(travelTime / 105) % 4;
    } else if (cycle < 7250) {
      const jump = (cycle - 6700) / 550;
      frame = 6 + Math.min(2, Math.floor(jump * 3));
      hop = -10 * Math.sin(Math.PI * jump);
    } else {
      frame = Math.floor(travelTime / 450) % 2;
    }
  }

  cat.style.setProperty('--frame', frame);
  cat.style.setProperty('--cat-x', position + 'px');
  cat.style.setProperty('--facing', direction);
  cat.style.setProperty('--hop', hop + 'px');
  if (reducedMotion.matches && reactionTime === 0) {
    cat.style.setProperty('--frame', 0);
    lastTime = null;
  }
  updateVisibility();
}

cat.addEventListener('click', () => {
  reactionTime = 1050;
  updateVisibility();
});
new ResizeObserver(() => {
  position = Math.min(position, Math.max(0, track.clientWidth - cat.offsetWidth));
  cat.style.setProperty('--cat-x', position + 'px');
}).observe(track);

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
  dot.style.transform = 'translate3d(' + (dotX - 3.5) + 'px,' + (dotY - 3.5) + 'px,0)';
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
    dot.style.transform = 'translate3d(' + (dotX - 3.5) + 'px,' + (dotY - 3.5) + 'px,0)';
    dot.classList.add('active');
  }
  if (!dotRequest) dotRequest = requestAnimationFrame(animateDot);
});
document.documentElement.addEventListener('pointerleave', hideDot);
window.addEventListener('blur', hideDot);
finePointer.addEventListener('change', hideDot);
reducedMotion.addEventListener('change', () => {
  hideDot();
  if (reducedMotion.matches && reactionTime === 0) cat.style.setProperty('--frame', 0);
  updateVisibility();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideDot();
  updateVisibility();
});
