import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ───────────────────────── Voiceover script / chapters ───────────────────────── */
// Edit the text here (and in voiceover.txt) to match your own recording; times are in seconds.
const TOTAL = 92;
const SEGS = [
  { t0: 0,  t1: 6.5, title: 'A slab of steel',
    text: 'From the outside, a bank vault door looks like one enormous slab of steel.' },
  { t0: 6.5, t1: 13, title: 'Cutaway',
    text: 'But slice it open, and you’ll find the door isn’t really held shut by a lock. It’s held shut by bolts.' },
  { t0: 13, t1: 25, title: 'The bolt work',
    text: 'Turn the handwheel, and a crank drives heavy steel bolts out of every edge of the door, deep into sockets in the frame.' },
  { t0: 25, t1: 33, title: 'Under force',
    text: 'Now the door is locked into the wall itself. Push, pry or pound on it, and all that force just presses the bolts against solid steel.' },
  { t0: 33, t1: 40, title: 'The lock bolt',
    text: 'Of course, anyone could simply turn the wheel back. So a second mechanism blocks it: a lock bolt that drops into the path of the bolt work.' },
  { t0: 40, t1: 52, title: 'Locked: scrambled wheels',
    text: 'Inside the combination lock, a stack of wheels each has one notch. Spin the dial and the wheels scatter, so their rims push a fence into the lock bolt and hold it in place.' },
  { t0: 52, t1: 64, title: 'Unlocked: aligned gates',
    text: 'Dial the right combination, and the notches line up. The fence drops into the gap, letting go of the bolt, and the lock bolt can finally slide clear.' },
  { t0: 64, t1: 74, title: 'The time lock',
    text: 'Many vaults add a time lock: a clockwork movement that keeps a second bolt blocked until a set hour, no matter who knows the combination.' },
  { t0: 74, t1: 92, title: 'Open',
    text: 'Only when every lock has let go can the handwheel pull the bolts back, and the door swings open.' },
];

/* ───────────────────────── Helpers ───────────────────────── */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const ramp = (t, a, b) => sm((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const wrapPi = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

const H = 2.4;            // door half-size
const R_CRANK = 0.35;     // crank radius
const L_LINK = 1.25;      // link length
const BOLT_REACH = 1.2;   // rod start → bolt tip

/* ───────────────────────── Renderer / scene ───────────────────────── */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0d11);
scene.fog = new THREE.Fog(0x0a0d11, 18, 42);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.38;

const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);
const controls = new OrbitControls(camera, canvas);
controls.enabled = false;
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0x9fb4cc, 0x20180f, 0.5));
const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
key.position.set(4, 7, 9);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
key.shadow.bias = -0.0004;
scene.add(key);
const fill = new THREE.PointLight(0xffc88a, 6, 14, 2);
fill.position.set(0.5, 0.8, 3.2);
scene.add(fill);
const lockLight = new THREE.PointLight(0xaad0ff, 0, 6, 2);
lockLight.position.set(1.2, 1.0, 1.2);
scene.add(lockLight);

/* Clipping planes (world space). Door is closed whenever the cutaway is active. */
const planeWipe = new THREE.Plane(new THREE.Vector3(0.45, 0, -0.9).normalize(), 1.6); // peels the front plate
const planeCut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.3);                    // halves the rim + frame

/* ───────────────────────── Materials ───────────────────────── */
const std = (color, metalness, roughness, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

const mat = {
  steel:   std(0x9aa3ad, 0.9, 0.32),
  steelDk: std(0x4b535c, 0.85, 0.45),
  panel:   std(0x858d97, 0.92, 0.28, { side: THREE.DoubleSide, clippingPlanes: [planeWipe] }),
  front:   std(0x5f6771, 0.9, 0.36, { side: THREE.DoubleSide, clippingPlanes: [planeWipe] }),
  rim:     std(0x6c747d, 0.88, 0.4,  { side: THREE.DoubleSide, clippingPlanes: [planeCut] }),
  wall:    std(0x3b4047, 0.35, 0.8, { side: THREE.DoubleSide, clippingPlanes: [planeCut] }),
  back:    std(0x2a3038, 0.85, 0.5),
  brass:   std(0xd7a33f, 0.95, 0.3),
  bolt:    std(0xc9ced4, 0.95, 0.22),
  rod:     std(0x76808a, 0.9, 0.35),
  lug:     std(0xe0742a, 0.7, 0.4),
  lockBolt:std(0xd9dde2, 0.95, 0.22),
  wheel1:  std(0xd7a33f, 0.95, 0.3),
  wheel2:  std(0xb8bec5, 0.95, 0.3),
  wheel3:  std(0xc2893a, 0.95, 0.3),
  fence:   std(0xff6a4a, 0.5, 0.4),
  plunger: std(0xd9dde2, 0.95, 0.22),
  clock:   std(0xf1ecdf, 0.1, 0.6),
  dark:    std(0x111418, 0.6, 0.6),
  socket:  std(0x353b42, 0.9, 0.4, { side: THREE.DoubleSide }),
  socketIn:std(0x050607, 0.2, 0.9),
  arrow:   std(0xff4a3d, 0.2, 0.5, { emissive: 0xff2a1a, emissiveIntensity: 0.7 }),
  floor:   std(0x14181d, 0.4, 0.55),
};
const glowGroups = {
  bolts: [mat.bolt, mat.rod],
  lockbolt: [mat.lockBolt],
  wheels: [mat.wheel1, mat.wheel2, mat.wheel3],
  fence: [mat.fence],
  timelock: [mat.plunger],
};
Object.values(glowGroups).flat().forEach((m) => m.emissive.setHex(0xffa030));

/* ───────────────────────── Geometry helpers ───────────────────────── */
function add(geo, m, parent, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylX = (r, len, open = false) => new THREE.CylinderGeometry(r, r, len, 40, 1, open).rotateZ(Math.PI / 2);
const cylZ = (r, len, seg = 48) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

/* ───────────────────────── Environment: floor, frame ───────────────────────── */
const floor = add(new THREE.PlaneGeometry(80, 80), mat.floor, scene, 0, -5.01, 0, false);
floor.rotation.x = -Math.PI / 2;
const grid = new THREE.GridHelper(80, 80, 0x2a323b, 0x1b2128);
grid.position.y = -5.0;
scene.add(grid);

const wallT = 2.4; // wall thickness (z)
const G = 0.05;    // gap between door and frame
[
  [-(H + G) - 2.275, 0, 4.55, 10],       // left
  [ (H + G) + 2.275, 0, 4.55, 10],       // right
].forEach(([x, y, w, h]) => add(box(w, h, wallT), mat.wall, scene, x, y, 0, false));
add(box(2 * (H + G), 2.55, wallT), mat.wall, scene, 0, H + G + 1.275, 0, false);  // top
add(box(2 * (H + G), 2.55, wallT), mat.wall, scene, 0, -(H + G) - 1.275, 0, false); // bottom

// Frame sockets (the pockets the bolts slide into), one per door edge — never clipped.
for (let i = 0; i < 4; i++) {
  const arm = new THREE.Group();
  arm.rotation.z = (i * Math.PI) / 2;
  scene.add(arm);
  add(cylX(0.25, 0.7, true), mat.socket, arm, 2.8, 0, 0);
  const cap = add(new THREE.CircleGeometry(0.245, 32), mat.socketIn, arm, 3.15, 0, 0, false);
  cap.rotation.y = -Math.PI / 2;
  const ring = add(new THREE.TorusGeometry(0.25, 0.035, 12, 40), mat.steel, arm, 2.455, 0, 0, false);
  ring.rotation.y = Math.PI / 2;
}

/* ───────────────────────── Door ───────────────────────── */
const hinge = new THREE.Group();
hinge.position.set(-H, 0, 0);
scene.add(hinge);
const door = new THREE.Group();
door.position.set(H, 0, 0);
hinge.add(door);

// shell
add(box(2 * H, 2 * H, 0.1), mat.back, door, 0, 0, -0.45);                       // back plate
add(box(2 * H, 2 * H, 0.1), mat.front, door, 0, 0, 0.45, false);                 // front plate (peels away)
add(box(2 * H - 0.6, 2 * H - 0.6, 0.03), mat.panel, door, 0, 0, 0.515, false);   // raised panel
for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  const rv = add(cylZ(0.11, 0.06), mat.panel, door, sx * (H - 0.28), sy * (H - 0.28), 0.55, false);
  rv.rotation.x = Math.PI / 2;
}
add(box(2 * H, 0.12, 1), mat.rim, door, 0, H - 0.06, 0, false);
add(box(2 * H, 0.12, 1), mat.rim, door, 0, -H + 0.06, 0, false);
add(box(0.12, 2 * H - 0.24, 1), mat.rim, door, -H + 0.06, 0, 0, false);
add(box(0.12, 2 * H - 0.24, 1), mat.rim, door, H - 0.06, 0, 0, false);

// back-plate grid texture (technical look)
{
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#242a31'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#2f3740'; g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = std(0xffffff, 0.6, 0.6, { map: tex });
  add(new THREE.PlaneGeometry(2 * H - 0.3, 2 * H - 0.3), m, door, 0, 0, -0.395, false);
}

// hinge barrels (static)
for (const y of [-1.7, 0, 1.7]) add(cylZ(0.14, 0.9, 24).rotateX(Math.PI / 2), mat.steelDk, scene, -H - 0.06, y, 0.1).rotation.x = 0;

/* ── Crank, links, bolts ── */
const crank = new THREE.Group(); // rotating disc
crank.position.z = -0.14;
door.add(crank);
add(cylZ(0.56, 0.08), mat.steelDk, crank);
add(cylZ(0.2, 0.2), mat.steel, crank, 0, 0, 0.1);
for (let i = 0; i < 4; i++) {
  const a = (i * Math.PI) / 2;
  add(cylZ(0.07, 0.1), mat.brass, crank, R_CRANK * Math.cos(a), R_CRANK * Math.sin(a), 0.07);
  const arm = add(box(0.38, 0.1, 0.07), mat.steel, crank, 0.38 * Math.cos(a) * 0.5, 0.38 * Math.sin(a) * 0.5, 0.04);
  arm.rotation.z = a;
}
const nib = add(new THREE.ConeGeometry(0.08, 0.22, 3), mat.lug, crank, 0.48, 0, 0.06);
nib.rotation.z = -Math.PI / 2;

const arms = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  g.rotation.z = (i * Math.PI) / 2;
  door.add(g);
  const rod = add(box(1, 0.1, 0.08), mat.rod, g, 0, 0, -0.01);
  const head = add(cylX(0.17, 0.9), mat.bolt, g, 0, 0, -0.01);
  const link = add(box(L_LINK, 0.08, 0.05), mat.steel, g, 0, 0, 0.06);
  const pinA = add(cylZ(0.055, 0.2), mat.brass, g, 0, 0, 0.0);
  const pinB = add(cylZ(0.055, 0.2), mat.brass, g, 0, 0, 0.0);
  // fixed guide sleeve near the rim
  add(cylX(0.23, 0.3, true), mat.steelDk, g, 2.2, 0, -0.01).material = mat.socket;
  let lug = null;
  if (i === 0 || i === 1) lug = add(box(0.2, 0.56, 0.1), mat.lug, g, 0, 0, -0.01);
  arms.push({ g, rod, head, link, pinA, pinB, lug });
}

/* ── Handwheel + dial (never clipped — they float in front when the plate peels away) ── */
const wheelG = new THREE.Group();
wheelG.position.set(0, 0, 0);
door.add(wheelG);
add(cylZ(0.095, 1.05, 24), mat.steel, wheelG, 0, 0, 0.3);                  // shaft
const wRim = add(new THREE.TorusGeometry(0.95, 0.075, 16, 64), mat.brass, wheelG, 0, 0, 0.88);
add(cylZ(0.27, 0.22), mat.brass, wheelG, 0, 0, 0.86);
for (let i = 0; i < 6; i++) {
  const a = (i * Math.PI) / 3;
  const sp = add(box(0.95, 0.085, 0.085), mat.brass, wheelG, Math.cos(a) * 0.475, Math.sin(a) * 0.475, 0.88);
  sp.rotation.z = a;
  add(new THREE.SphereGeometry(0.11, 20, 14), mat.brass, wheelG, Math.cos(a) * 1.03, Math.sin(a) * 1.03, 0.88);
}

const ghost = (m) => { const c = m.clone(); c.transparent = true; return c; };
const dialMat = { dark: ghost(mat.dark), brass: ghost(mat.brass), tick: ghost(mat.clock), steel: ghost(mat.steel), lug: ghost(mat.lug) };
const LOCK = { x: 1.0, y: 0.8 }; // spindle position of the combination lock
const dialG = new THREE.Group();
dialG.position.set(LOCK.x, LOCK.y, 0.56);
door.add(dialG);
add(cylZ(0.3, 0.1, 64), dialMat.dark, dialG, 0, 0, 0.0);
add(cylZ(0.12, 0.14, 32), dialMat.brass, dialG, 0, 0, 0.05);
for (let i = 0; i < 20; i++) {
  const a = (i / 20) * Math.PI * 2;
  const t = add(box(i % 5 === 0 ? 0.022 : 0.012, i % 5 === 0 ? 0.08 : 0.05, 0.012), dialMat.tick, dialG, Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.056, false);
  t.rotation.z = a - Math.PI / 2;
}
add(cylZ(0.045, 0.9, 16), dialMat.steel, door, LOCK.x, LOCK.y, 0.12);                // spindle
const idx = add(new THREE.ConeGeometry(0.05, 0.1, 3), dialMat.lug, door, LOCK.x, LOCK.y + 0.35, 0.62, false);
idx.rotation.z = Math.PI;

/* ── Combination lock case ── */
const lockG = new THREE.Group();
door.add(lockG);
add(box(1.33, 1.1, 0.06), mat.back, lockG, 1.385, 1.0, -0.33);
add(box(0.04, 1.1, 0.5), mat.steelDk, lockG, 0.72, 1.0, -0.1);
add(box(0.04, 1.1, 0.5), mat.steelDk, lockG, 2.05, 1.0, -0.1);
add(box(1.33, 0.04, 0.5), mat.steelDk, lockG, 1.385, 1.55, -0.1);

const wheels = [];
const WR = 0.2, WZ = [-0.12, -0.04, 0.04], WMAT = [mat.wheel1, mat.wheel2, mat.wheel3];
for (let k = 0; k < 3; k++) {
  const s = new THREE.Shape();
  const dl = 0.2;
  s.absarc(0, 0, WR, dl, Math.PI * 2 - dl, false);
  s.lineTo(WR - 0.07, -WR * Math.sin(dl));
  s.lineTo(WR - 0.07, WR * Math.sin(dl));
  s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.045, 0, Math.PI * 2, true); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 40 });
  const w = new THREE.Group();
  w.position.set(LOCK.x, LOCK.y, WZ[k]);
  const m = add(geo, WMAT[k], w);
  // a little index dot so rotation is readable
  add(cylZ(0.016, 0.06, 12), mat.dark, w, 0.12 * Math.cos(1), 0.12 * Math.sin(1), 0.025, false);
  lockG.add(w);
  wheels.push(w);
}
add(cylZ(0.05, 0.4, 16), mat.steel, lockG, LOCK.x, LOCK.y, -0.04);

// fence: rides on the wheel rims, with a rod ending in a tooth that engages the lock bolt notch
const fenceG = new THREE.Group();
lockG.add(fenceG);
add(box(0.06, 0.07, 0.26), mat.fence, fenceG, 0, 0, -0.04);            // block that rides on the rims
add(box(0.51, 0.05, 0.05), mat.fence, fenceG, 0.255, 0, -0.04);        // rod
const FENCE_REST = LOCK.x + WR + 0.03, FENCE_DROP = FENCE_REST - 0.07;

// lock bolt (with notch in its left face)
const lockBolt = new THREE.Group();
lockG.add(lockBolt);
const BOLT_X = 1.78;
add(box(0.2, 0.62, 0.26), mat.lockBolt, lockBolt, 0, 0.31, -0.04);                 // below notch (tip at y=0 local)
add(box(0.12, 0.16, 0.26), mat.lockBolt, lockBolt, 0.04, 0.70, -0.04);             // notch web
add(box(0.2, 0.30, 0.26), mat.lockBolt, lockBolt, 0, 0.93, -0.04);                 // above notch
const LB_EXT = 0.1, LB_RET = 0.45; // tip height in door space
lockBolt.position.x = BOLT_X;

/* ── Time lock ── */
const tlG = new THREE.Group();
door.add(tlG);
add(box(1.3, 0.9, 0.06), mat.back, tlG, -1.5, 1.75, -0.33);
add(box(0.04, 0.9, 0.5), mat.steelDk, tlG, -2.15, 1.75, -0.1);
add(box(1.3, 0.04, 0.5), mat.steelDk, tlG, -1.5, 2.2, -0.1);
add(box(1.3, 0.04, 0.5), mat.steelDk, tlG, -1.5, 1.3, -0.1);
const clockPos = new THREE.Vector3(-1.85, 1.9, 0.1);
add(cylZ(0.27, 0.05, 48), mat.clock, tlG, clockPos.x, clockPos.y, clockPos.z);
add(new THREE.TorusGeometry(0.27, 0.025, 10, 48), mat.brass, tlG, clockPos.x, clockPos.y, clockPos.z + 0.03);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const t = add(box(0.014, i % 3 === 0 ? 0.06 : 0.035, 0.01), mat.dark, tlG, clockPos.x + Math.cos(a) * 0.21, clockPos.y + Math.sin(a) * 0.21, clockPos.z + 0.03, false);
  t.rotation.z = a - Math.PI / 2;
}
const handHr = new THREE.Group(); handHr.position.copy(clockPos).add(new THREE.Vector3(0, 0, 0.04)); tlG.add(handHr);
add(box(0.026, 0.15, 0.012), mat.dark, handHr, 0, 0.075, 0, false);
const handMin = new THREE.Group(); handMin.position.copy(clockPos).add(new THREE.Vector3(0, 0, 0.05)); tlG.add(handMin);
add(box(0.016, 0.22, 0.012), mat.lug, handMin, 0, 0.11, 0, false);
add(cylZ(0.02, 0.03, 12), mat.dark, tlG, clockPos.x, clockPos.y, clockPos.z + 0.055, false);
const plunger = add(box(0.8, 0.14, 0.14), mat.plunger, tlG, 0, 1.8, -0.1);
const PL_CLEAR = -0.8, PL_BLOCK = -0.1; // tip x

/* ── Push arrows (chapter 4) ── */
const arrows = new THREE.Group();
scene.add(arrows);
for (const [x, y] of [[-1.3, 1.1], [1.3, 1.1], [-1.3, -1.1], [1.3, -1.1]]) {
  const a = new THREE.Group();
  a.position.set(x, y, 0);
  const shaft = add(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 16).rotateX(Math.PI / 2), mat.arrow, a, 0, 0, 0.4, false);
  const head = add(new THREE.ConeGeometry(0.2, 0.36, 20).rotateX(-Math.PI / 2), mat.arrow, a, 0, 0, -0.18, false);
  arrows.add(a);
}
arrows.visible = false;

/* ───────────────────────── Labels ───────────────────────── */
const labelHost = document.getElementById('labels');
const LABELS = [
  { text: 'Handwheel',           root: door, p: [0, 0.97, 0.95], t0: 13.5, t1: 21 },
  { text: 'Crank & links',       root: door, p: [0.42, -0.38, 0.1], t0: 15, t1: 22.5 },
  { text: 'Steel bolt',          root: door, p: [1.9, 0.2, 0.05], t0: 17, t1: 27 },
  { text: 'Socket in the frame', root: scene, p: [2.95, -0.28, 0.1], t0: 20.5, t1: 29 },
  { text: 'Lock bolt',           root: door, p: [1.78, 1.5, 0.1], t0: 35, t1: 42 },
  { text: 'Notched wheels',      root: door, p: [0.9, 0.58, 0.1], t0: 42, t1: 56 },
  { text: 'Fence',               root: door, p: [1.3, 0.98, 0.1], t0: 44, t1: 62 },
  { text: 'Notch',               root: door, p: [1.76, 0.5, 0.1], t0: 47, t1: 51 },
  { text: 'Time lock',           root: door, p: [-1.5, 2.28, 0.1], t0: 65, t1: 74 },
  { text: 'Blocked bolt',        root: door, p: [0, 2.12, 0.2], t0: 66, t1: 72 },
].map((d) => {
  const el = document.createElement('div');
  el.className = 'label'; el.textContent = d.text; labelHost.appendChild(el);
  return { ...d, el, v: new THREE.Vector3(...d.p) };
});
const _v = new THREE.Vector3();

/* ───────────────────────── Camera keyframes ───────────────────────── */
const CAM = [
  // t,  position,            target
  [0,    [-6.5, 1.4, 10],     [0, 0, 0]],
  [6.5,  [2.6, 0.9, 8.6],     [0, 0, 0]],
  [11,   [2.4, 1.3, 8.0],     [0, 0, 0]],
  [14,   [1.4, 0.9, 4.3],     [0, 0, 0.3]],
  [17,   [4.7, 0.7, 5.6],     [2.2, 0, 0]],
  [22,   [5.6, 2.0, 5.0],     [2.7, 0, 0]],
  [25,   [1.5, 1.0, 9.0],     [0, 0, 0]],
  [29.5, [-2.2, 1.0, 9.5],    [0, 0, 0]],
  [33,   [3.2, 1.6, 5.6],     [1.6, 0.7, 0]],
  [40,   [2.0, 1.5, 3.0],     [1.3, 0.85, 0]],
  [47,   [1.45, 1.15, 2.1],   [1.25, 0.82, 0]],
  [58,   [1.55, 1.2, 2.2],    [1.3, 0.85, 0]],
  [64,   [-0.2, 2.2, 5.2],    [-0.4, 1.7, 0]],
  [73,   [-0.6, 2.2, 4.8],    [-0.4, 1.8, 0]],
  [76,   [0.5, 0.6, 9.3],     [0, 0, 0]],
  [82,   [2.5, 1.0, 9.5],     [0, 0, 0]],
  [86,   [4.6, 1.2, 10.5],    [0.4, 0, 0]],
  [92,   [6.5, 1.8, 11.5],    [0.8, 0, 0]],
];
const ease = (x) => x * x * (3 - 2 * x);
function camAt(t, outPos, outTgt) {
  let i = 0;
  while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
  const [ta, pa, ga] = CAM[i], [tb, pb, gb] = CAM[i + 1];
  const k = ease(clamp((t - ta) / (tb - ta)));
  outPos.set(lerp(pa[0], pb[0], k), lerp(pa[1], pb[1], k), lerp(pa[2], pb[2], k));
  outTgt.set(lerp(ga[0], gb[0], k), lerp(ga[1], gb[1], k), lerp(ga[2], gb[2], k));
}
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();

/* ───────────────────────── The whole animation as a pure function of time ───────────────────────── */
const SCATTER = { n: [2, 1, 3], f: [2.2, 4.1, 5.3] };         // extra whole turns + fractional offset when scrambled
const ALIGN_WIN = [[52, 54.5], [54.5, 57], [57, 59.5]];
const S = {}; // last computed state (used by the UI)

function apply(t) {
  /* door */
  const openAng = 1.35 * ramp(t, 84, 91);
  hinge.rotation.y = -openAng;

  /* cutaway */
  const cut = clamp(ramp(t, 7, 11) - ramp(t, 80.5, 83.5));
  // world-space planes only make sense while the door is shut; disable them while it swings
  planeWipe.constant = cut < 0.0005 ? 1e3 : 1.6 - 2.4 * cut;
  planeCut.constant = cut < 0.0005 ? 1e3 : 1.3 - 1.3 * cut;

  /* bolt work: crank angle θ (π = retracted, 0 = extended) */
  const theta = Math.PI - Math.PI * ramp(t, 14.5, 22) + Math.PI * ramp(t, 76, 82);
  wheelG.rotation.z = theta;
  crank.rotation.z = theta;
  const s = R_CRANK * Math.cos(theta) + Math.sqrt(L_LINK ** 2 - (R_CRANK * Math.sin(theta)) ** 2);
  const Py = R_CRANK * Math.sin(theta), Px = R_CRANK * Math.cos(theta);
  for (const a of arms) {
    const tip = s + BOLT_REACH;
    a.rod.scale.x = BOLT_REACH; a.rod.position.x = s + BOLT_REACH / 2;
    a.head.position.x = tip - 0.45;
    a.pinB.position.set(s, 0, 0);
    a.pinA.position.set(Px, Py, 0);
    a.link.position.set((s + Px) / 2, Py / 2, 0.06);
    a.link.rotation.z = Math.atan2(-Py, s - Px);
    if (a.lug) a.lug.position.x = s + 0.4;
  }
  S.boltExt = (s - (L_LINK - R_CRANK)) / (2 * R_CRANK); // 0 retracted → 1 extended

  /* pushing on the door (chapter 4) */
  const push = ramp(t, 25, 26) * (1 - ramp(t, 32, 33));
  arrows.visible = push > 0.01;
  arrows.children.forEach((a, i) => {
    a.position.z = 1.15 + 0.35 * (1 - Math.abs(Math.sin(t * 4 + i * 0.7))) * 1 + (1 - push) * 1.5;
    a.scale.setScalar(0.9 + 0.1 * Math.sin(t * 8 + i));
  });
  hinge.position.x = -H + push * Math.sin(t * 55) * 0.006;

  /* lock bolt, wheels, fence */
  const e = clamp(ramp(t, 34.5, 37.5) - ramp(t, 59.5, 62.5));
  lockBolt.position.y = lerp(LB_RET, LB_EXT, e);
  const scat = ramp(t, 41, 47);
  wheels.forEach((w, k) => {
    const phi = Math.PI * 2 * SCATTER.n[k] * scat + SCATTER.f[k] * (scat - ramp(t, ALIGN_WIN[k][0], ALIGN_WIN[k][1]));
    w.rotation.z = phi;
    S['phi' + k] = phi;
  });
  const maxDelta = Math.max(...[0, 1, 2].map((k) => Math.abs(wrapPi(S['phi' + k]))));
  const drop = 1 - sm((maxDelta - 0.1) / 0.35);       // 1 = gates aligned, fence has dropped
  const fx = lerp(FENCE_REST, FENCE_DROP, drop);
  fenceG.position.set(fx, LOCK.y, 0);
  S.drop = drop;
  S.lockE = e;

  const dialSpin = -19 * ramp(t, 41, 47) + 14 * ramp(t, 52, 59.5);
  dialG.rotation.z = dialSpin;

  /* time lock */
  const arm = clamp(ramp(t, 38, 40) - ramp(t, 72, 73.5));
  plunger.position.x = lerp(PL_CLEAR, PL_BLOCK, arm) - 0.4;
  S.timeArm = arm;
  const hr = ramp(t, 64, 72);
  handHr.rotation.z = -(2 * Math.PI) * (11 / 12 + hr / 12);
  handMin.rotation.z = -(2 * Math.PI) * (hr * 8 + 0.33);

  /* the dial fades out while we look at the wheels behind it */
  const dialA = 1 - 0.92 * (ramp(t, 38, 41) - ramp(t, 62, 65));
  Object.values(dialMat).forEach((m) => { m.opacity = dialA; m.depthWrite = dialA > 0.99; });

  /* focus glow per chapter */
  const pulse = 0.35 + 0.25 * Math.sin(t * 5);
  const focus = {
    bolts: (t > 15 && t < 31) ? pulse : (t > 75 && t < 83 ? pulse : 0),
    lockbolt: (t > 34 && t < 41) ? pulse : 0,
    wheels: (t > 42 && t < 62) ? pulse * 0.8 : 0,
    fence: (t > 44 && t < 62) ? pulse * 1.0 : 0,
    timelock: (t > 65 && t < 74) ? pulse : 0,
  };
  for (const [g, list] of Object.entries(glowGroups)) list.forEach((m) => (m.emissiveIntensity = focus[g]));
  mat.arrow.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 9);
  lockLight.intensity = 4 * ramp(t, 36, 42) * (1 - ramp(t, 62, 65));

  /* camera */
  if (!controls.enabled) {
    camAt(t, camPos, camTgt);
    camera.position.copy(camPos);
    camera.lookAt(camTgt);
    controls.target.copy(camTgt);
  }
  fill.position.set(camera.position.x * 0.25, camera.position.y * 0.5 + 0.4, 3.2);
}

/* ───────────────────────── UI ───────────────────────── */
const $ = (id) => document.getElementById(id);
const ui = {
  play: $('play'), restart: $('restart'), scrub: $('scrub'), time: $('time'), speed: $('speed'),
  voice: $('voice'), free: $('free'), cap: $('capText'), chNum: $('chNum'), chTitle: $('chTitle'),
  start: $('start'), go: $('go'),
  sBolts: $('sBolts'), sLock: $('sLock'), sFence: $('sFence'), sTime: $('sTime'),
};
SEGS.forEach((sg) => { const i = document.createElement('i'); i.style.left = (sg.t0 / TOTAL) * 100 + '%'; $('ticks').appendChild(i); });

let tNow = 0, playing = false, lastSeg = -1, last = performance.now();
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const setStat = (el, txt, cls) => { el.textContent = txt; el.className = 'v ' + cls; };

/* Voiceover via the browser's speech synthesis, one utterance per chapter. */
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let voice = null;
function pickVoice() {
  if (!synth) return;
  const vs = synth.getVoices().filter((v) => /^en/i.test(v.lang));
  voice = vs.find((v) => /natural|neural|google uk english male|daniel|aaron|guy|david/i.test(v.name)) || vs[0] || null;
}
synth && (synth.onvoiceschanged = pickVoice, pickVoice());
function speak(i) {
  if (!synth || !ui.voice.checked || !playing) return;
  synth.cancel();
  const sg = SEGS[i];
  const u = new SpeechSynthesisUtterance(sg.text);
  if (voice) u.voice = voice;
  const words = sg.text.split(/\s+/).length;
  u.rate = clamp(words / 2.55 / (sg.t1 - sg.t0 - 0.4), 0.85, 1.25); // ~2.55 words/s at rate 1
  u.pitch = 0.92;
  synth.speak(u);
}

function refresh() {
  apply(tNow);
  ui.scrub.value = (tNow / TOTAL) * 1000;
  ui.time.textContent = `${fmt(tNow)} / ${fmt(TOTAL)}`;
  const si = SEGS.findIndex((sg) => tNow >= sg.t0 && tNow < sg.t1);
  const idx = si < 0 ? SEGS.length - 1 : si;
  if (idx !== lastSeg) {
    lastSeg = idx;
    ui.cap.textContent = SEGS[idx].text;
    ui.chNum.textContent = `Chapter ${idx + 1} of ${SEGS.length}`;
    ui.chTitle.textContent = SEGS[idx].title;
    speak(idx);
  }
  // status panel
  const b = S.boltExt;
  b > 0.97 ? setStat(ui.sBolts, 'EXTENDED', 'bad') : b < 0.03 ? setStat(ui.sBolts, 'RETRACTED', 'ok') : setStat(ui.sBolts, 'MOVING', 'mid');
  S.lockE > 0.97 ? setStat(ui.sLock, 'THROWN', 'bad') : S.lockE < 0.03 ? setStat(ui.sLock, 'RETRACTED', 'ok') : setStat(ui.sLock, 'MOVING', 'mid');
  S.drop > 0.9 ? setStat(ui.sFence, 'IN GATE', 'ok') : S.drop < 0.1 ? setStat(ui.sFence, 'ON RIMS', 'bad') : setStat(ui.sFence, 'MOVING', 'mid');
  S.timeArm > 0.97 ? setStat(ui.sTime, 'HOLDING', 'bad') : S.timeArm < 0.03 ? setStat(ui.sTime, 'RELEASED', 'ok') : setStat(ui.sTime, 'MOVING', 'mid');
}

function seek(t) { tNow = clamp(t, 0, TOTAL); lastSeg = -1; if (synth) synth.cancel(); refresh(); }
function setPlaying(p) {
  playing = p; ui.play.textContent = p ? '❚❚' : '▶';
  if (!p && synth) synth.cancel();
  if (p) { if (tNow >= TOTAL - 0.01) seek(0); lastSeg = -1; refresh(); }
  last = performance.now();
}
ui.play.onclick = () => setPlaying(!playing);
ui.restart.onclick = () => { seek(0); setPlaying(true); };
ui.go.onclick = () => { ui.start.classList.add('hide'); seek(0); setPlaying(true); };
ui.scrub.oninput = () => { seek((ui.scrub.value / 1000) * TOTAL); };
ui.voice.onchange = () => { if (!ui.voice.checked && synth) synth.cancel(); else { lastSeg = -1; refresh(); } };
ui.free.onchange = () => {
  controls.enabled = ui.free.checked;
  if (controls.enabled) controls.target.copy(camTgt);
};
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); ui.start.classList.add('hide'); setPlaying(!playing); } });

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1 ? 55 : 38;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    tNow += dt * parseFloat(ui.speed.value);
    if (tNow >= TOTAL) { tNow = TOTAL; setPlaying(false); }
    refresh();
  }
  if (controls.enabled) controls.update();
  // labels
  for (const L of LABELS) {
    const on = tNow >= L.t0 && tNow <= L.t1;
    if (!on) { L.el.style.opacity = 0; continue; }
    _v.copy(L.v);
    L.root.localToWorld(_v);
    _v.project(camera);
    L.el.style.opacity = _v.z < 1 ? 1 : 0;
    L.el.style.left = ((_v.x * 0.5 + 0.5) * innerWidth) + 'px';
    L.el.style.top = ((-_v.y * 0.5 + 0.5) * innerHeight) + 'px';
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* Query params: ?t=30 jumps to a time (paused); ?autoplay skips the start card. Also exposed for scripting. */
const qp = new URLSearchParams(location.search);
window.__seek = seek;
seek(qp.has('t') ? parseFloat(qp.get('t')) : 0);
if (qp.has('t') || qp.has('autoplay')) ui.start.classList.add('hide');
if (qp.has('autoplay')) { ui.voice.checked = false; setPlaying(true); }
requestAnimationFrame(frame);
