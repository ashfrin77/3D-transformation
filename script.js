/* ════════════════════════════════════════════
   3D TRANSFORM LAB — MAIN SCRIPT
   Uses Three.js r128 + OrbitControls
   ════════════════════════════════════════════ */

/* ──────────────────────────────────────────────
   1. SCENE SETUP
   Creates the Three.js renderer, scene, camera,
   lights, and attaches it to the DOM.
────────────────────────────────────────────── */

const container = document.getElementById('three-canvas');

// Renderer — the WebGL drawing surface
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Scene — the world that holds all objects
const scene = new THREE.Scene();

// Camera — perspective view with 60° field of view
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
camera.position.set(4, 3, 5);
camera.lookAt(0, 0, 0);

// ── Orbit Controls (drag to rotate, scroll to zoom) ──
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;     // smooth inertia
controls.dampingFactor = 0.06;
controls.minDistance = 1.5;
controls.maxDistance = 20;


/* ──────────────────────────────────────────────
   2. LIGHTING
────────────────────────────────────────────── */

// Ambient: soft fill light from all directions
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

// Directional: main key light (casts shadows)
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(6, 10, 8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

// Rim light: subtle back-light for depth
const rimLight = new THREE.DirectionalLight(0x7b6ef6, 0.3);
rimLight.position.set(-5, -3, -5);
scene.add(rimLight);

// Point light: accent glow from below
const pointLight = new THREE.PointLight(0x5ea8ff, 0.5, 15);
pointLight.position.set(-3, -4, 2);
scene.add(pointLight);


/* ──────────────────────────────────────────────
   3. GRID & COORDINATE AXES
────────────────────────────────────────────── */

// Grid helper: flat reference plane
const gridHelper = new THREE.GridHelper(10, 20, 0x2a2a3a, 0x1e1e2a);
gridHelper.position.y = -1.5;
scene.add(gridHelper);

// Axes helper: X (red), Y (green), Z (blue) arrows
const axesHelper = new THREE.AxesHelper(3);
scene.add(axesHelper);

// Axis labels (X, Y, Z) as canvas sprites
function makeAxisLabel(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = 'bold 42px Syne, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.4, 0.4, 0.4);
  return sprite;
}

const labelX = makeAxisLabel('X', '#f06060');
labelX.position.set(3.3, 0, 0);
scene.add(labelX);

const labelY = makeAxisLabel('Y', '#4ed88a');
labelY.position.set(0, 3.3, 0);
scene.add(labelY);

const labelZ = makeAxisLabel('Z', '#5ea8ff');
labelZ.position.set(0, 0, 3.3);
scene.add(labelZ);

// Group all axis visuals for easy toggle
const axisGroup = new THREE.Group();
axisGroup.add(axesHelper);
axisGroup.add(labelX); axisGroup.add(labelY); axisGroup.add(labelZ);
scene.add(axisGroup);


/* ──────────────────────────────────────────────
   4. 3D OBJECTS
   Three selectable meshes. Only one is visible
   at a time. Wireframe overlay for that "lab" look.
────────────────────────────────────────────── */

// Shared material: metallic surface with slight transparency
const mainMat = new THREE.MeshStandardMaterial({
  color: 0x7b6ef6,
  metalness: 0.3,
  roughness: 0.4,
  transparent: true,
  opacity: 0.9,
});

// Wireframe overlay material
const wireMat = new THREE.MeshBasicMaterial({
  color: 0xaaaaff,
  wireframe: true,
  transparent: true,
  opacity: 0.15,
});

// ── Cube ──
const cubeGeo  = new THREE.BoxGeometry(1.8, 1.8, 1.8);
const cubeMesh = new THREE.Mesh(cubeGeo, mainMat);
const cubeWire = new THREE.Mesh(cubeGeo, wireMat);

// ── Sphere ──
const sphereGeo  = new THREE.SphereGeometry(1.1, 40, 40);
const sphereMesh = new THREE.Mesh(sphereGeo, mainMat.clone());
const sphereWire = new THREE.Mesh(sphereGeo, wireMat.clone());

// ── Pyramid (cone with 4 sides) ──
const pyramidGeo  = new THREE.ConeGeometry(1.2, 2.2, 4);
const pyramidMesh = new THREE.Mesh(pyramidGeo, mainMat.clone());
const pyramidWire = new THREE.Mesh(pyramidGeo, wireMat.clone());

// Each shape + its wireframe packed in a group
const shapes = {
  cube:    createShapeGroup(cubeMesh,    cubeWire),
  sphere:  createShapeGroup(sphereMesh,  sphereWire),
  pyramid: createShapeGroup(pyramidMesh, pyramidWire),
};

function createShapeGroup(mesh, wire) {
  const group = new THREE.Group();
  mesh.castShadow = true;
  group.add(mesh);
  group.add(wire);
  group.visible = false;
  scene.add(group);
  return group;
}

// ── Shadow receiver (floor) ──
const floorGeo = new THREE.PlaneGeometry(20, 20);
const floorMat = new THREE.ShadowMaterial({ opacity: 0.12 });
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.5;
floor.receiveShadow = true;
scene.add(floor);

// Active shape reference
let activeShape = 'cube';
shapes[activeShape].visible = true;

function getActiveGroup() { return shapes[activeShape]; }


/* ──────────────────────────────────────────────
   5. TRANSFORM STATE
   Single source of truth for all transform values
────────────────────────────────────────────── */

const transforms = {
  translate: { x: 0,   y: 0,   z: 0   },
  rotate:    { x: 0,   y: 0,   z: 0   }, // degrees, converted to radians
  scale:     { x: 1.0, y: 1.0, z: 1.0 },
};

// Default snapshot for Reset
const DEFAULTS = JSON.parse(JSON.stringify(transforms));

// Apply the current transform state to the active mesh group
function applyTransforms() {
  const grp = getActiveGroup();
  const t = transforms;

  grp.position.set(t.translate.x, t.translate.y, t.translate.z);
  grp.rotation.set(
    THREE.MathUtils.degToRad(t.rotate.x),
    THREE.MathUtils.degToRad(t.rotate.y),
    THREE.MathUtils.degToRad(t.rotate.z)
  );
  grp.scale.set(t.scale.x, t.scale.y, t.scale.z);

  updateMatrixDisplay();
}


/* ──────────────────────────────────────────────
   6. UI BINDINGS
   Connects every slider/input to the transform state
────────────────────────────────────────────── */

// Mapping: [sliderId, numInputId, transformCategory, axis]
const bindings = [
  ['tx', 'tx-val', 'translate', 'x'],
  ['ty', 'ty-val', 'translate', 'y'],
  ['tz', 'tz-val', 'translate', 'z'],
  ['rx', 'rx-val', 'rotate',    'x'],
  ['ry', 'ry-val', 'rotate',    'y'],
  ['rz', 'rz-val', 'rotate',    'z'],
  ['sx', 'sx-val', 'scale',     'x'],
  ['sy', 'sy-val', 'scale',     'y'],
  ['sz', 'sz-val', 'scale',     'z'],
];

bindings.forEach(([sliderId, inputId, category, axis]) => {
  const slider = document.getElementById(sliderId);
  const numIn  = document.getElementById(inputId);

  // Slider → state → number input
  slider.addEventListener('input', () => {
    const val = parseFloat(slider.value);
    transforms[category][axis] = val;
    numIn.value = val.toFixed(category === 'scale' ? 2 : 1);
    applyTransforms();
  });

  // Number input → state → slider
  numIn.addEventListener('input', () => {
    let val = parseFloat(numIn.value);
    if (isNaN(val)) return;
    // Clamp to slider range
    val = Math.min(parseFloat(slider.max), Math.max(parseFloat(slider.min), val));
    transforms[category][axis] = val;
    slider.value = val;
    applyTransforms();
  });
});


/* ──────────────────────────────────────────────
   7. OBJECT SELECTOR
────────────────────────────────────────────── */

document.querySelectorAll('.obj-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const newShape = btn.dataset.shape;
    if (newShape === activeShape) return;

    // Transfer transforms to new shape
    const oldGrp = getActiveGroup();
    oldGrp.visible = false;

    activeShape = newShape;
    const newGrp = getActiveGroup();
    // Copy position/rotation/scale from old group
    newGrp.position.copy(oldGrp.position);
    newGrp.rotation.copy(oldGrp.rotation);
    newGrp.scale.copy(oldGrp.scale);
    newGrp.visible = true;

    document.querySelectorAll('.obj-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});


/* ──────────────────────────────────────────────
   8. TOGGLE BUTTONS
────────────────────────────────────────────── */

// ── Auto-rotate ──
let autoRotate = false;
const toggleAnimBtn = document.getElementById('toggleAnimate');
toggleAnimBtn.addEventListener('click', () => {
  autoRotate = !autoRotate;
  toggleAnimBtn.classList.toggle('active', autoRotate);
});

// ── Show/Hide Axes ──
let showAxes = true;
const toggleAxesBtn = document.getElementById('toggleAxes');
toggleAxesBtn.classList.add('active');
toggleAxesBtn.addEventListener('click', () => {
  showAxes = !showAxes;
  axisGroup.visible = showAxes;
  gridHelper.visible = showAxes;
  toggleAxesBtn.classList.toggle('active', showAxes);
});

// ── Dark/Light Theme ──
const themeBtn = document.getElementById('toggleTheme');
themeBtn.addEventListener('click', () => {
  const body = document.body;
  const isDark = body.dataset.theme === 'dark';
  body.dataset.theme = isDark ? 'light' : 'dark';

  // Adjust scene background and grid colors
  if (isDark) {
    scene.background = new THREE.Color(0xf0eff5);
    gridHelper.material[0].color.set(0xc8c5e0);
    gridHelper.material[1].color.set(0xdad8f0);
  } else {
    scene.background = null; // transparent → CSS bg
    gridHelper.material[0].color.set(0x2a2a3a);
    gridHelper.material[1].color.set(0x1e1e2a);
  }
});

// ── Reset ──
document.getElementById('resetBtn').addEventListener('click', () => {
  // Reset state
  Object.assign(transforms.translate, DEFAULTS.translate);
  Object.assign(transforms.rotate,    DEFAULTS.rotate);
  Object.assign(transforms.scale,     DEFAULTS.scale);

  // Reset UI controls
  bindings.forEach(([sliderId, inputId, category, axis]) => {
    const val = transforms[category][axis];
    document.getElementById(sliderId).value = val;
    document.getElementById(inputId).value  = val.toFixed(
      category === 'scale' ? 2 : 1
    );
  });

  // Reset auto-rotate
  autoRotate = false;
  toggleAnimBtn.classList.remove('active');

  applyTransforms();
});


/* ──────────────────────────────────────────────
   9. TRANSFORMATION MATRIX DISPLAY
   Shows the live 4×4 world matrix as a 4×4 grid
────────────────────────────────────────────── */

const matrixEl = document.getElementById('matrix-display');

// Build 16 cells once
const cells = [];
for (let i = 0; i < 16; i++) {
  const cell = document.createElement('div');
  cell.className = 'matrix-cell';
  // Diagonal: indices 0,5,10,15
  if (i % 5 === 0) cell.classList.add('diagonal');
  matrixEl.appendChild(cell);
  cells.push(cell);
}

// Identity matrix values for comparison
const identityVals = [
  1,0,0,0,
  0,1,0,0,
  0,0,1,0,
  0,0,0,1
];

function updateMatrixDisplay() {
  const grp = getActiveGroup();
  grp.updateMatrixWorld(true);
  const m = grp.matrixWorld.elements; // column-major array of 16 floats

  cells.forEach((cell, i) => {
    // Convert column-major to row-major index for display
    const col = i % 4;
    const row = Math.floor(i / 4);
    const val = m[col * 4 + row];
    const rounded = parseFloat(val.toFixed(2));
    cell.textContent = rounded;

    // Highlight cells that differ from identity
    const changed = Math.abs(rounded - identityVals[i]) > 0.01;
    cell.classList.toggle('changed', changed && !cell.classList.contains('diagonal'));
  });
}

// Initial matrix render
updateMatrixDisplay();


/* ──────────────────────────────────────────────
   10. RESIZE HANDLER
   Keeps canvas + camera aspect ratio correct
────────────────────────────────────────────── */

function onResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

const resizeObserver = new ResizeObserver(onResize);
resizeObserver.observe(container);
onResize(); // run once at start


/* ──────────────────────────────────────────────
   11. ANIMATION LOOP
   Runs every frame — updates controls and renders
────────────────────────────────────────────── */

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  controls.update(); // required when damping is enabled

  // Auto-rotate: slowly spin the active object on Y axis
  if (autoRotate) {
    const delta = clock.getDelta();
    const grp = getActiveGroup();
    grp.rotation.y += delta * 0.8; // ~46 deg/sec

    // Sync the rotation back to UI
    const degY = THREE.MathUtils.radToDeg(grp.rotation.y) % 360;
    transforms.rotate.y = parseFloat(degY.toFixed(1));

    const rySlider = document.getElementById('ry');
    const ryVal    = document.getElementById('ry-val');
    // Keep slider in [-180, 180] range
    const clamped = ((degY + 180) % 360 + 360) % 360 - 180;
    rySlider.value = clamped;
    ryVal.value    = clamped.toFixed(1);

    updateMatrixDisplay();
  }

  renderer.render(scene, camera);
}

animate();

/* ──────────────────────────────────────────────
   12. KEYBOARD SHORTCUTS
   T / R / S = focus first slider of each group
────────────────────────────────────────────── */

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; // don't fire in inputs
  const keyMap = {
    't': 'tx', 'T': 'tx',
    'r': 'rx', 'R': 'rx',
    's': 'sx', 'S': 'sx',
  };
  const target = keyMap[e.key];
  if (target) document.getElementById(target).focus();
});
