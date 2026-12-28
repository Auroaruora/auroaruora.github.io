const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Night and morning. Follows the system until the visitor picks the other one.
const time = document.getElementById('time');
const dark = matchMedia('(prefers-color-scheme: dark)');
const system = () => (dark.matches ? 'night' : 'morning');
const show = value => {
  root.dataset.time = value;
  time.title = value === 'night' ? 'Switch to morning' : 'Switch to night';
  time.setAttribute('aria-label', time.title);
};
show(root.dataset.time);
time.onclick = () => {
  const next = root.dataset.time === 'night' ? 'morning' : 'night';
  show(next);
  try {
    if (next === system()) localStorage.removeItem('time');
    else localStorage.setItem('time', next);
  } catch {}
};
dark.addEventListener('change', () => {
  let saved;
  try { saved = localStorage.getItem('time'); } catch {}
  if (!saved) show(system());
});

// Play the hill only while it is on screen
const hill = document.getElementById('hill');
if (calm) hill.controls = true;
else new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) hill.play().catch(() => {});
  else hill.pause();
}).observe(hill);

// Copy buttons
document.querySelectorAll('[data-copy]').forEach(button => {
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'Copied!';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.previousElementSibling);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = 'Selected';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 1600);
  };
});

// A small chair made of points
const canvas = document.getElementById('chair');
const pen = canvas.getContext('2d');
const boxes = [
  [0, 0, 0, .46, .04, .44],
  [0, .25, -.23, .46, .44, .035],
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [x * .2, -.23, z * .19, .04, .42, .04]),
];
const area = ([, , , w, h, d]) => 2 * (w * h + h * d + w * d);
const total = boxes.reduce((sum, box) => sum + area(box), 0);
const points = boxes.flatMap(box => Array.from({ length: Math.round(2600 * area(box) / total) }, () => {
  const [x, y, z, w, h, d] = box;
  const p = [Math.random() - .5, Math.random() - .5, Math.random() - .5];
  const faces = [h * d, w * d, w * h];
  let pick = Math.random() * (faces[0] + faces[1] + faces[2]), axis = 0;
  while (axis < 2 && pick > faces[axis]) pick -= faces[axis++];
  p[axis] = Math.random() < .5 ? -.5 : .5;
  return [x + p[0] * w, y + p[1] * h, z + p[2] * d];
}));
let turn = .6, dragging = null, visible = false, last = 0;
function drawChair() {
  const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, w, h);
  pen.fillStyle = getComputedStyle(root).getPropertyValue('--dot');
  const s = Math.sin(turn), c = Math.cos(turn), size = h * .84;
  for (const [x, y, z] of points) {
    const rx = x * c + z * s, rz = z * c - x * s;
    const ty = y * .94 - rz * .34, depth = rz * .94 + y * .34, k = 1.9 / (1.9 - depth);
    pen.globalAlpha = Math.max(.25, Math.min(1, .65 + depth));
    pen.fillRect(w / 2 + rx * size * k, h * .52 - ty * size * k, 1.9 * k, 1.9 * k);
  }
}
function frame(now) {
  if (!visible) return;
  if (dragging === null && !calm) turn += Math.min(now - last, 50) * .0005;
  last = now;
  drawChair();
  requestAnimationFrame(frame);
}
new IntersectionObserver(([entry]) => {
  const was = visible;
  visible = entry.isIntersecting;
  if (visible && !was) { last = performance.now(); requestAnimationFrame(frame); }
}).observe(canvas);
canvas.onpointerdown = event => { dragging = event.clientX; canvas.setPointerCapture(event.pointerId); };
canvas.onpointermove = event => { if (dragging !== null) { turn += (event.clientX - dragging) * .01; dragging = event.clientX; } };
canvas.onpointerup = canvas.onpointercancel = () => { dragging = null; };
