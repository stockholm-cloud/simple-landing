import * as THREE from './vendor/three.module.min.js';

const width = 6.1;
const height = 3.42;
const ink = '#faf2f5';
const trim = '#f3d9e3';

function drawTexture(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const context = canvas.getContext('2d');
  paint(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, context };
}

function roundedRect(context, x, y, w, h, radius) {
  context.beginPath();
  context.roundRect(x, y, w, h, radius);
}

function drawFlowers(context, image) {
  const glaze = context.createLinearGradient(0, 0, 960, 540);
  glaze.addColorStop(0, '#604657');
  glaze.addColorStop(1, '#221f28');
  roundedRect(context, 1, 1, 958, 538, 28);
  context.save();
  context.clip();
  context.fillStyle = glaze;
  context.fillRect(0, 0, 960, 540);
  if (image?.naturalWidth) context.drawImage(image, 0, 0, 960, 540);
  context.restore();
}

function drawWindow(context) {
  roundedRect(context, 1, 1, 958, 538, 28);
  context.save();
  context.clip();
  const surface = context.createLinearGradient(0, 0, 950, 510);
  surface.addColorStop(0, '#624a5acb');
  surface.addColorStop(1, '#2b242edb');
  context.fillStyle = surface;
  context.fillRect(0, 0, 960, 540);
  context.fillStyle = '#302633d4';
  context.fillRect(0, 0, 960, 71);
  for (const [index, color] of ['#ff6b60', '#efbd54', '#60c477'].entries()) {
    context.beginPath();
    context.arc(38 + index * 29, 36, 8, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }
  context.font = '600 23px system-ui';
  context.textAlign = 'center';
  context.fillStyle = ink;
  context.fillText('Работы', 480, 45);
  context.restore();
}

function drawCopy(context) {
  roundedRect(context, 60, 135, 840, 322, 20);
  context.fillStyle = '#2b222da6';
  context.fill();
  context.fillStyle = ink;
  context.font = '600 60px system-ui';
  context.fillText('Как я сделал', 110, 228);
  context.fillText('этот сайт', 110, 300);
  context.fillStyle = '#f3d9e3a8';
  context.fillRect(111, 350, 560, 5);
  context.fillRect(111, 378, 430, 5);
}

export function createLayerScene(host, onLoss) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 40);
  camera.position.z = 12;
  const stack = new THREE.Group();
  scene.add(stack);

  const textures = [
    drawTexture((context) => drawFlowers(context)),
    drawTexture(drawWindow),
    drawTexture(drawCopy)
  ];
  const geometry = new THREE.PlaneGeometry(width, height);
  const corners = [
    [-width / 2, -height / 2], [width / 2, -height / 2],
    [width / 2, height / 2], [-width / 2, height / 2]
  ];
  const edgeGeometry = new THREE.BufferGeometry().setFromPoints(corners.map(([x, y]) => new THREE.Vector3(x, y, 0.005)));
  const layers = textures.map(({ texture }, index) => {
    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
    const pane = new THREE.Mesh(geometry, material);
    pane.renderOrder = index * 2;
    const edge = new THREE.LineLoop(edgeGeometry, new THREE.LineBasicMaterial({
      color: trim, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false
    }));
    edge.renderOrder = index * 2 + 1;
    group.add(pane, edge);
    stack.add(group);
    return { group, pane, edge };
  });

  let progress = 0;
  let disposed = false;
  function render(value = progress) {
    if (disposed) return;
    progress = value;
    const compact = host.clientWidth < 420;
    stack.rotation.y = progress * (compact ? 0.3 : 0.43);
    stack.rotation.x = progress * 0.12;
    layers.forEach(({ group }, index) => {
      const offset = index - 1;
      group.position.set(offset * progress * 1.88, -offset * progress * 0.73, index * 0.02 + offset * progress * 1.12);
    });
    if (!document.hidden && host.clientWidth) renderer.render(scene, camera);
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h || disposed) return;
    const aspect = w / h;
    const halfHeight = Math.max(2.85, 5.75 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 420 ? 1 : 1.5));
    renderer.setSize(w, h, false);
    render();
  }

  const sizeObserver = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  if (sizeObserver) sizeObserver.observe(host);
  else window.addEventListener('resize', resize);
  const redraw = () => render();
  document.addEventListener('visibilitychange', redraw);
  const handleLoss = (event) => {
    event.preventDefault();
    onLoss();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleLoss);

  const flowers = new Image();
  flowers.onload = () => {
    if (disposed) return;
    const { texture, context } = textures[0];
    drawFlowers(context, flowers);
    texture.needsUpdate = true;
    render();
  };
  flowers.src = new URL('./assets/flower-poster.webp', import.meta.url).href;
  resize();

  return {
    get progress() { return progress; },
    render,
    select(index) {
      layers.forEach(({ edge }, i) => { edge.material.opacity = i === index ? 1 : 0.25; });
      render();
    },
    dispose() {
      disposed = true;
      flowers.onload = null;
      sizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', redraw);
      renderer.domElement.removeEventListener('webglcontextlost', handleLoss);
      for (const { texture } of textures) texture.dispose();
      for (const { pane, edge } of layers) {
        pane.material.dispose();
        edge.material.dispose();
      }
      geometry.dispose();
      edgeGeometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}

