// ============================================================================
// 3D Photo Studio Light Stager (Mid-Fidelity Prototype)
// Simple HTML + CSS + JS with Three.js
// ============================================================================

// 1. FALLBACK DATA (used if opened directly via file:// where fetch is blocked)
const FALLBACK_DATA = {
  studioInfo: {
    title: "3D Studio Light Stager",
    subtitle: "Mid-fidelity lighting prototype"
  },
  inventory: [
    { id: "softbox-1", type: "softbox", name: "Softbox 1", role: "Key Light", defaultPos: { x: -2.4, y: 0, z: 2.4 }, defaultRotY: 2.35, defaultIntensity: 140, defaultTemp: 5500, defaultSpread: 40 },
    { id: "softbox-2", type: "softbox", name: "Softbox 2", role: "Fill Light", defaultPos: { x: 2.6, y: 0, z: 2.2 }, defaultRotY: -2.25, defaultIntensity: 75, defaultTemp: 5500, defaultSpread: 52 },
    { id: "softbox-3", type: "softbox", name: "Softbox 3", role: "Rim / Hair Light", defaultPos: { x: -1.8, y: 0, z: -2.2 }, defaultRotY: 0.68, defaultIntensity: 115, defaultTemp: 6200, defaultSpread: 32 },
    { id: "softbox-4", type: "softbox", name: "Softbox 4", role: "Backdrop / Accent", defaultPos: { x: 2.0, y: 0, z: -2.0 }, defaultRotY: -0.78, defaultIntensity: 90, defaultTemp: 3400, defaultSpread: 45 },
    { id: "mannequin", type: "mannequin", name: "Mannequin", role: "Subject", defaultPos: { x: 0, y: 0, z: 0 }, defaultRotY: 0 },
    { id: "camera", type: "camera", name: "Camera", role: "Capture Angle", defaultPos: { x: 0, y: 0, z: 3.5 }, defaultRotY: 3.1416, defaultFov: 45 }
  ],
  presets: [
    { id: "blank", name: "Blank Stage", description: "Empty studio floor.", items: {} },
    {
      id: "three-point",
      name: "3-Point Studio",
      description: "Classic Key, Fill, and Rim softboxes around the mannequin.",
      items: {
        mannequin: { x: 0, y: 0, z: 0, rotY: 0 },
        camera: { x: 0, y: 0, z: 3.5, rotY: 3.1416, fov: 45 },
        "softbox-1": { x: -2.3, y: 0.2, z: 2.2, aimAtSubject: true, on: true, intensity: 145, temp: 5500, spread: 38, tilt: -0.15 },
        "softbox-2": { x: 2.6, y: 0, z: 2.0, aimAtSubject: true, on: true, intensity: 65, temp: 5800, spread: 55, tilt: -0.1 },
        "softbox-3": { x: -1.6, y: 0.4, z: -2.2, aimAtSubject: true, on: true, intensity: 120, temp: 6500, spread: 32, tilt: -0.25 }
      }
    },
    {
      id: "rembrandt",
      name: "Dramatic Side Key",
      description: "Single strong warm key light from 45 degrees.",
      items: {
        mannequin: { x: 0, y: 0, z: 0, rotY: 0.2 },
        camera: { x: 0, y: 0, z: 3.4, rotY: 3.1416, fov: 38 },
        "softbox-1": { x: -2.2, y: 0.35, z: 1.6, aimAtSubject: true, on: true, intensity: 175, temp: 3400, spread: 30, tilt: -0.2 },
        "softbox-4": { x: 1.8, y: 0, z: -2.3, aimAtSubject: false, rotY: 0, on: true, intensity: 70, temp: 6800, spread: 48, tilt: -0.05 }
      }
    },
    {
      id: "high-key",
      name: "High-Key Even (4 Lights)",
      description: "All 4 softboxes active for bright coverage.",
      items: {
        mannequin: { x: 0, y: 0, z: 0, rotY: 0 },
        camera: { x: 0, y: 0, z: 3.6, rotY: 3.1416, fov: 45 },
        "softbox-1": { x: -2.4, y: 0.1, z: 2.3, aimAtSubject: true, on: true, intensity: 120, temp: 5500, spread: 55, tilt: -0.1 },
        "softbox-2": { x: 2.4, y: 0.1, z: 2.3, aimAtSubject: true, on: true, intensity: 120, temp: 5500, spread: 55, tilt: -0.1 },
        "softbox-3": { x: -1.8, y: 0.25, z: -1.9, aimAtSubject: true, on: true, intensity: 110, temp: 5600, spread: 50, tilt: -0.15 },
        "softbox-4": { x: 1.8, y: 0.25, z: -1.9, aimAtSubject: true, on: true, intensity: 110, temp: 5600, spread: 50, tilt: -0.15 }
      }
    }
  ],
  subjectTones: [
    { id: "clay", label: "Mid Clay", color: "#b8b4ac", roughness: 0.72 },
    { id: "plaster", label: "White Plaster", color: "#e4e4e0", roughness: 0.65 },
    { id: "charcoal", label: "Dark Matte", color: "#4b4b4e", roughness: 0.82 }
  ],
  tips: [
    "Move a softbox closer to the mannequin to increase brightness and shadow contrast.",
    "Use Softbox 1 as Key (strong) and Softbox 2 as Fill (softer) to sculpt 3D depth.",
    "Place a softbox behind the mannequin to create a bright rim edge against the backdrop.",
    "Switch to Camera View in the top bar to see what your placed camera captures."
  ]
};

// 2. APPLICATION STATE
let studioData = FALLBACK_DATA;
const placedItems = {}; // id -> item state + Three.js references
let selectedId = null;
let viewMode = "studio"; // "studio" | "camera"
let cameraMouseEnabled = true; // allow mouse drag/scroll to move camera in Camera View
let showCones = true;
let showGrid = true;
let worklightOn = false;
let currentToneId = "clay";

// Cached parsed .obj template groups (if loaded from 3D ASSETS/)
const loadedObjTemplates = {
  softbox: null,
  mannequin: null,
  camera: null
};

// Shared material for the mannequin so tone changes apply smoothly
const subjectMaterial = new THREE.MeshStandardMaterial({
  color: 0xb8b4ac,
  roughness: 0.72,
  metalness: 0.04
});

// 3. THREE.JS SCENE SETUP
const canvasContainer = document.getElementById("canvas-container");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x121214);

const orbitCamera = new THREE.PerspectiveCamera(
  48,
  canvasContainer.clientWidth / canvasContainer.clientHeight,
  0.1,
  100
);
orbitCamera.position.set(5.2, 4.2, 6.8);

const shotCamera = new THREE.PerspectiveCamera(
  45,
  canvasContainer.clientWidth / canvasContainer.clientHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(canvasContainer.clientWidth, canvasContainer.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
canvasContainer.appendChild(renderer.domElement);

const orbitControls = new THREE.OrbitControls(orbitCamera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.08;
orbitControls.target.set(0, 1.0, 0);
orbitControls.maxPolarAngle = Math.PI / 2 - 0.02;
orbitControls.minDistance = 2.2;
orbitControls.maxDistance = 16;

// Studio Ambient Light (low by default so softboxes shape the lighting)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.08);
scene.add(ambientLight);

// Subtle hemisphere fill so dark sides aren't pitch-black zero
const hemiLight = new THREE.HemisphereLight(0xdde4f0, 0x222225, 0.06);
scene.add(hemiLight);

// Studio Cyclorama (Floor curving smoothly into a back wall)
function buildStudioCyclorama() {
  const geo = new THREE.PlaneGeometry(16, 14, 1, 48);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    // Curve upward smoothly when z goes behind -2.2
    if (z < -2.2) {
      const dist = -2.2 - z;
      const curveRadius = 2.6;
      if (dist <= curveRadius * (Math.PI / 2)) {
        const angle = dist / curveRadius;
        pos.setZ(i, -2.2 - Math.sin(angle) * curveRadius);
        pos.setY(i, (1 - Math.cos(angle)) * curveRadius);
      } else {
        const extra = dist - curveRadius * (Math.PI / 2);
        pos.setZ(i, -2.2 - curveRadius);
        pos.setY(i, curveRadius + extra);
      }
    }
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x626266,
    roughness: 0.9,
    metalness: 0.03
  });

  const cyc = new THREE.Mesh(geo, mat);
  cyc.receiveShadow = true;
  scene.add(cyc);
}
buildStudioCyclorama();

// Floor Grid for spatial placement reference
const floorGrid = new THREE.GridHelper(12, 24, 0x4a4a50, 0x2c2c30);
floorGrid.position.y = 0.005;
scene.add(floorGrid);

// 4. HELPER FUNCTIONS FOR COLOR TEMPERATURE & 3D MODELS
function kelvinToColor(kelvin) {
  // Interpolate Warm (2800K) -> Neutral (5500K) -> Cool (7500K)
  const warm = new THREE.Color(0xffb46b);
  const neutral = new THREE.Color(0xfff9f2);
  const cool = new THREE.Color(0xc7e0ff);

  if (kelvin <= 5500) {
    const t = Math.max(0, Math.min(1, (kelvin - 2800) / (5500 - 2800)));
    return warm.clone().lerp(neutral, t);
  } else {
    const t = Math.max(0, Math.min(1, (kelvin - 5500) / (7500 - 5500)));
    return neutral.clone().lerp(cool, t);
  }
}

// Minimal temporary marker shown only during the brief moment .obj files are parsing
function createLoadingPlaceholder() {
  const group = new THREE.Group();
  const marker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x444448, roughness: 0.7 })
  );
  marker.position.y = 0.02;
  group.add(marker);
  return group;
}

// Create a visual mesh for an item using its loaded .obj template
function buildItemVisual(type) {
  if (loadedObjTemplates[type]) {
    const clone = loadedObjTemplates[type].clone();
    // Ensure Mannequin clones share the live subjectMaterial
    if (type === "mannequin") {
      clone.traverse((child) => {
        if (child.isMesh) {
          child.material = subjectMaterial;
        }
      });
    }
    return clone;
  }
  return createLoadingPlaceholder();
}

const OBJ_ASSETS = [
  { type: "mannequin", path: "3D ASSETS/Mannequinn.obj", scale: 0.95 },
  { type: "softbox", path: "3D ASSETS/Softbox.obj", scale: 1.08 },
  { type: "camera", path: "3D ASSETS/Camera.obj", scale: 0.85 }
];

// Normalize and style a parsed .obj model so it sits flush on the studio floor (y = 0)
function prepareObjModel(asset, obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const center = box.getCenter(new THREE.Vector3());

  const wrapper = new THREE.Group();
  obj.scale.setScalar(asset.scale);
  obj.position.set(
    -center.x * asset.scale,
    -box.min.y * asset.scale,
    -center.z * asset.scale
  );

  const rigMat = new THREE.MeshStandardMaterial({
    color: 0x2b2b30,
    roughness: 0.55,
    metalness: 0.25
  });

  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = asset.type === "mannequin" ? subjectMaterial : rigMat;
    }
  });

  wrapper.add(obj);

  // Add glowing diffuser face on the Softbox .obj so light output & color temp are visible
  if (asset.type === "softbox") {
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8f0,
      emissiveIntensity: 1.2,
      roughness: 0.35
    });
    const diffuser = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.48), diffuserMat);
    diffuser.position.set(0, 1.72, 0.51);
    diffuser.name = "diffuserPanel";
    wrapper.add(diffuser);
  }

  loadedObjTemplates[asset.type] = wrapper;
  upgradePlacedItemsOfType(asset.type);
}

// Fallback for file:// where browsers block fetch/XHR on .obj files:
// dynamically load 3D ASSETS/obj-bundle.js (plain <script>) and parse the .obj text.
let bundleLoadStarted = false;
function loadObjBundleFallback() {
  if (bundleLoadStarted) return;
  bundleLoadStarted = true;

  const statusEl = document.getElementById("model-status");
  statusEl.textContent = "Loading .OBJ models...";

  const script = document.createElement("script");
  script.src = "3D ASSETS/obj-bundle.js";
  script.onload = () => {
    if (!window.LOCAL_OBJ_MODELS || typeof THREE.OBJLoader !== "function") {
      statusEl.textContent = "Could not load .OBJ models";
      return;
    }
    const loader = new THREE.OBJLoader();
    let idx = 0;

    function parseNext() {
      if (idx >= OBJ_ASSETS.length) {
        statusEl.textContent = "3D .OBJ Models Ready";
        return;
      }
      const asset = OBJ_ASSETS[idx];
      idx++;
      statusEl.textContent = `Loading .OBJ (${idx}/${OBJ_ASSETS.length})...`;

      setTimeout(() => {
        if (!loadedObjTemplates[asset.type] && window.LOCAL_OBJ_MODELS[asset.type]) {
          const obj = loader.parse(window.LOCAL_OBJ_MODELS[asset.type]);
          prepareObjModel(asset, obj);
        }
        parseNext();
      }, 20);
    }

    parseNext();
  };
  script.onerror = () => {
    statusEl.textContent = "Failed to load 3D ASSETS";
  };
  document.head.appendChild(script);
}

// Load your .obj models from "3D ASSETS/"
function tryLoadObjAssets() {
  const statusEl = document.getElementById("model-status");
  if (typeof THREE.OBJLoader !== "function") {
    statusEl.textContent = "OBJLoader unavailable";
    return;
  }

  // When opened directly via file://, browsers block XHR/fetch for .obj files;
  // use the local obj-bundle.js script immediately so all 3 .obj models load cleanly.
  if (window.location.protocol === "file:") {
    loadObjBundleFallback();
    return;
  }

  const loader = new THREE.OBJLoader();
  let completed = 0;
  let successes = 0;

  OBJ_ASSETS.forEach((asset) => {
    loader.load(
      encodeURI(asset.path),
      (obj) => {
        prepareObjModel(asset, obj);
        successes++;
        completed++;
        if (completed === OBJ_ASSETS.length && successes === OBJ_ASSETS.length) {
          statusEl.textContent = "3D .OBJ Models Ready";
        }
      },
      undefined,
      () => {
        completed++;
        loadObjBundleFallback();
      }
    );
  });
}

function upgradePlacedItemsOfType(type) {
  Object.values(placedItems).forEach((item) => {
    if (item.type !== type) return;
    while (item.meshHolder.children.length > 0) {
      item.meshHolder.remove(item.meshHolder.children[0]);
    }
    item.meshHolder.add(buildItemVisual(type));
    if (type === "softbox") {
      syncSoftboxLight(item);
    }
  });
}

// 5. PLACE, UPDATE, AND REMOVE ITEMS ON THE STAGE
function placeItem(def, overrides = {}) {
  if (placedItems[def.id]) {
    selectItem(def.id);
    return placedItems[def.id];
  }

  const group = new THREE.Group();
  group.userData.itemId = def.id;

  const meshHolder = new THREE.Group();
  meshHolder.add(buildItemVisual(def.type));
  group.add(meshHolder);

  // Subtle floor selection ring
  const ringGeo = new THREE.RingGeometry(0.38, 0.44, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x888888,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.012;
  group.add(ring);

  const item = {
    id: def.id,
    type: def.type,
    name: def.name,
    role: def.role,
    group,
    meshHolder,
    ring,
    x: overrides.x ?? def.defaultPos.x,
    y: overrides.y ?? def.defaultPos.y ?? 0,
    z: overrides.z ?? def.defaultPos.z,
    rotY: overrides.rotY ?? def.defaultRotY ?? 0,
    tilt: overrides.tilt ?? -0.14,
    on: overrides.on ?? true,
    intensity: overrides.intensity ?? def.defaultIntensity ?? 100,
    temp: overrides.temp ?? def.defaultTemp ?? 5500,
    spread: overrides.spread ?? def.defaultSpread ?? 40,
    fov: overrides.fov ?? def.defaultFov ?? 45
  };

  // Add real 3D SpotLight + visual light cone for softboxes
  if (def.type === "softbox") {
    const spotLight = new THREE.SpotLight(0xfff8f0, 2.0, 20, THREE.MathUtils.degToRad(40), 0.78, 1.45);
    spotLight.position.set(0, 1.78, 0.58);
    spotLight.castShadow = true;
    spotLight.shadow.mapSize.width = 1024;
    spotLight.shadow.mapSize.height = 1024;
    spotLight.shadow.bias = -0.0005;
    spotLight.shadow.camera.near = 0.4;
    spotLight.shadow.camera.far = 18;

    const target = new THREE.Object3D();
    target.position.set(0, 1.2, 4.58);
    group.add(spotLight);
    group.add(target);
    spotLight.target = target;

    // Translucent visual light cone
    const coneLen = 4.2;
    const coneGeo = new THREE.ConeGeometry(1, coneLen, 24, 1, true);
    // Shift cone so tip sits at origin and expands along +Z
    coneGeo.translate(0, -coneLen / 2, 0);
    coneGeo.rotateX(-Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfff8f0,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(spotLight.position);
    group.add(cone);

    item.spotLight = spotLight;
    item.target = target;
    item.cone = cone;
  }

  group.position.set(item.x, item.y, item.z);
  group.rotation.y = item.rotY;
  scene.add(group);
  placedItems[def.id] = item;

  if (overrides.aimAtSubject) {
    aimItemAtMannequin(item);
  }
  if (item.type === "softbox") {
    syncSoftboxLight(item);
  }

  renderInventoryList();
  updateLightMeter();
  return item;
}

function removeItem(id) {
  const item = placedItems[id];
  if (!item) return;

  scene.remove(item.group);
  delete placedItems[id];

  if (selectedId === id) {
    selectedId = null;
  }
  if (id === "camera" && viewMode === "camera") {
    setViewMode("studio");
  }

  renderInventoryList();
  updateInspector();
  updateLightMeter();
}

function selectItem(id) {
  selectedId = id;
  Object.values(placedItems).forEach((item) => {
    const isSel = item.id === selectedId;
    item.ring.material.color.setHex(isSel ? 0xffffff : 0x777777);
    item.ring.material.opacity = isSel ? 0.9 : 0.35;
  });
  renderInventoryList();
  updateInspector();
}

function aimItemAtMannequin(item) {
  const subj = placedItems["mannequin"];
  const tx = subj ? subj.x : 0;
  const tz = subj ? subj.z : 0;
  const dx = tx - item.x;
  const dz = tz - item.z;
  if (Math.abs(dx) > 0.001 || Math.abs(dz) > 0.001) {
    item.rotY = Math.atan2(dx, dz);
    item.group.rotation.y = item.rotY;
  }
}

function syncSoftboxLight(item) {
  if (!item || item.type !== "softbox") return;
  const color = kelvinToColor(item.temp);
  const activeIntensity = item.on ? (item.intensity / 100) * 2.4 : 0;

  item.spotLight.color.copy(color);
  item.spotLight.intensity = activeIntensity;
  item.spotLight.angle = THREE.MathUtils.degToRad(item.spread);

  // Aim target based on tilt angle (radians)
  const forwardDist = 4.0;
  item.target.position.set(0, 1.78 + Math.tan(item.tilt) * forwardDist, 0.58 + forwardDist);

  // Update visual light cone to match spread, tilt, color & power
  const coneRadius = Math.tan(THREE.MathUtils.degToRad(item.spread)) * 4.2;
  item.cone.scale.set(coneRadius, coneRadius, 1);
  item.cone.rotation.set(-item.tilt, 0, 0);
  item.cone.material.color.copy(color);
  item.cone.material.opacity = item.on ? Math.min(0.16, 0.03 + (item.intensity / 200) * 0.11) : 0;
  item.cone.visible = showCones && viewMode === "studio" && item.on && item.intensity > 0;

  // Glow the softbox diffuser face
  item.meshHolder.traverse((child) => {
    if (child.name === "diffuserPanel" && child.material) {
      child.material.emissive.copy(color);
      child.material.emissiveIntensity = item.on ? 0.25 + (item.intensity / 100) * 1.1 : 0.02;
    }
  });
}

// 6. VIEW MODES (STUDIO ORBIT VS CAMERA VIEW)
function setViewMode(mode) {
  if (mode === "camera" && !placedItems["camera"]) {
    const camDef = studioData.inventory.find((d) => d.id === "camera");
    if (camDef) {
      const camItem = placeItem(camDef);
      aimItemAtMannequin(camItem);
    }
  }

  viewMode = mode;
  const isCam = viewMode === "camera";

  document.getElementById("btn-studio-view").classList.toggle("active", !isCam);
  document.getElementById("btn-camera-view").classList.toggle("active", isCam);
  document.getElementById("camera-overlay").classList.toggle("hidden", !isCam);
  document.getElementById("cam-mouse-wrap").classList.toggle("hidden", !isCam);

  orbitControls.enabled = !isCam;
  floorGrid.visible = !isCam && showGrid;
  updateStageHint();

  Object.values(placedItems).forEach((item) => {
    item.ring.visible = !isCam;
    if (item.type === "camera") {
      // Hide camera's own mesh while looking through its lens
      item.meshHolder.visible = !isCam;
    }
    if (item.type === "softbox") {
      syncSoftboxLight(item);
    }
  });

  if (isCam) {
    updateShotCamera();
  }
}

function updateShotCamera() {
  const camItem = placedItems["camera"];
  if (!camItem) return;

  camItem.group.updateMatrixWorld(true);
  const lensWorld = new THREE.Vector3(0, 1.20, 0.56).applyMatrix4(camItem.group.matrixWorld);
  const lookDist = 4.0;
  const lookLocal = new THREE.Vector3(0, 1.20 + Math.tan(camItem.tilt) * lookDist, 0.56 + lookDist);
  const lookWorld = lookLocal.applyMatrix4(camItem.group.matrixWorld);

  shotCamera.position.copy(lensWorld);
  shotCamera.lookAt(lookWorld);
  shotCamera.fov = camItem.fov;
  shotCamera.aspect = canvasContainer.clientWidth / canvasContainer.clientHeight;
  shotCamera.updateProjectionMatrix();

  // Approximate 35mm focal length from vertical FOV
  const focalMm = Math.round(12 / Math.tan(THREE.MathUtils.degToRad(camItem.fov / 2)));
  document.getElementById("vf-lens").textContent = `${focalMm}mm`;
}

// 7. LEFT INVENTORY PANEL & DRAG-AND-DROP ONTO 3D STAGE
function renderInventoryList() {
  const container = document.getElementById("inventory-list");
  container.innerHTML = "";

  studioData.inventory.forEach((def) => {
    const placed = placedItems[def.id];
    const card = document.createElement("div");
    card.className = "inv-card" + (placed ? " placed" : "") + (selectedId === def.id ? " selected" : "");
    card.draggable = true;

    const shortTag = def.type === "softbox" ? "SB" : def.type === "mannequin" ? "MQ" : "CAM";
    const statusText = placed
      ? def.type === "softbox"
        ? placed.on
          ? `On • ${placed.intensity}%`
          : "Off"
        : "On Stage"
      : "Not Placed";

    card.innerHTML = `
      <div class="inv-thumb">${shortTag}</div>
      <div class="inv-info">
        <div class="inv-name">${def.name}</div>
        <div class="inv-role">${def.role}</div>
      </div>
      <div class="inv-actions">
        <span class="inv-status ${placed ? "on" : ""}">${statusText}</span>
        <button type="button" class="btn-small">${placed ? "Remove" : "Place"}</button>
      </div>
    `;

    // Drag from left panel to 3D floor
    card.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", def.id);
    });

    // Click card to place or select
    card.addEventListener("click", (e) => {
      if (e.target.tagName === "BUTTON") return;
      if (placed) {
        selectItem(def.id);
      } else {
        const item = placeItem(def);
        selectItem(item.id);
      }
    });

    // Place / Remove button
    card.querySelector("button").addEventListener("click", () => {
      if (placed) {
        removeItem(def.id);
      } else {
        const item = placeItem(def);
        selectItem(item.id);
      }
    });

    container.appendChild(card);
  });
}

// Stage drop handling
const stageWrapper = document.getElementById("stage-wrapper");
const dropHint = document.getElementById("drop-hint");
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const raycaster = new THREE.Raycaster();

stageWrapper.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropHint.classList.remove("hidden");
});

stageWrapper.addEventListener("dragleave", () => {
  dropHint.classList.add("hidden");
});

stageWrapper.addEventListener("drop", (e) => {
  e.preventDefault();
  dropHint.classList.add("hidden");

  const id = e.dataTransfer.getData("text/plain");
  const def = studioData.inventory.find((d) => d.id === id);
  if (!def) return;

  const hit = getFloorPointFromClientXY(e.clientX, e.clientY);
  const x = hit ? THREE.MathUtils.clamp(hit.x, -5, 5) : def.defaultPos.x;
  const z = hit ? THREE.MathUtils.clamp(hit.z, -4.2, 4.5) : def.defaultPos.z;

  if (placedItems[id]) {
    placedItems[id].x = x;
    placedItems[id].z = z;
    placedItems[id].group.position.set(x, placedItems[id].y, z);
    selectItem(id);
  } else {
    const item = placeItem(def, { x, z });
    if (item.type === "softbox" || item.type === "camera") {
      aimItemAtMannequin(item);
    }
    selectItem(item.id);
  }
  updateInspector();
  updateLightMeter();
});

function updateStageHint() {
  const hintEl = document.getElementById("stage-hint");
  if (viewMode === "studio") {
    hintEl.textContent =
      "Click item to select • Drag item on floor to move • Drag empty space to orbit • Scroll to zoom";
  } else if (cameraMouseEnabled) {
    hintEl.textContent =
      "Camera View: Left-drag to aim • Right-drag or Shift+drag to move • Scroll to dolly";
  } else {
    hintEl.textContent =
      "Camera View (Mouse Move off): Use Properties sliders on the right or enable Mouse Move Cam";
  }
}

// 8. DIRECT 3D SELECTION, FLOOR DRAGGING & CAMERA VIEW MOUSE MOVE
let draggingId = null;
let camMouseDrag = null; // { mode: "aim" | "move", lastX, lastY }
const dragOffset = new THREE.Vector3();
let pointerDownPos = { x: 0, y: 0 };

function normalizeAngleRad(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function getNDC(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  return new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
}

function getFloorPointFromClientXY(clientX, clientY) {
  const ndc = getNDC(clientX, clientY);
  const activeCam = viewMode === "camera" ? shotCamera : orbitCamera;
  raycaster.setFromCamera(ndc, activeCam);
  const hit = new THREE.Vector3();
  return raycaster.ray.intersectPlane(floorPlane, hit) ? hit : null;
}

function getHitItemId(clientX, clientY) {
  const ndc = getNDC(clientX, clientY);
  const activeCam = viewMode === "camera" ? shotCamera : orbitCamera;
  raycaster.setFromCamera(ndc, activeCam);

  const targets = Object.values(placedItems).map((item) => item.meshHolder);
  const intersects = raycaster.intersectObjects(targets, true);
  if (intersects.length === 0) return null;

  let obj = intersects[0].object;
  while (obj && !obj.userData.itemId) {
    obj = obj.parent;
  }
  return obj ? obj.userData.itemId : null;
}

renderer.domElement.addEventListener("contextmenu", (e) => {
  if (viewMode === "camera" && cameraMouseEnabled) {
    e.preventDefault();
  }
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  if (viewMode === "camera") {
    if (!cameraMouseEnabled || !placedItems["camera"]) return;
    if (e.button !== 0 && e.button !== 2) return;
    selectItem("camera");
    camMouseDrag = {
      mode: e.button === 2 || e.shiftKey ? "move" : "aim",
      lastX: e.clientX,
      lastY: e.clientY
    };
    renderer.domElement.style.cursor = camMouseDrag.mode === "move" ? "move" : "grabbing";
    return;
  }

  if (e.button !== 0) return;
  pointerDownPos = { x: e.clientX, y: e.clientY };

  const hitId = getHitItemId(e.clientX, e.clientY);
  if (hitId) {
    selectItem(hitId);
    draggingId = hitId;
    orbitControls.enabled = false;

    const floorHit = getFloorPointFromClientXY(e.clientX, e.clientY);
    if (floorHit) {
      dragOffset.set(placedItems[hitId].x - floorHit.x, 0, placedItems[hitId].z - floorHit.z);
    }
    renderer.domElement.style.cursor = "grabbing";
  }
});

window.addEventListener("pointermove", (e) => {
  if (camMouseDrag && viewMode === "camera") {
    const camItem = placedItems["camera"];
    if (!camItem) return;

    const dx = e.clientX - camMouseDrag.lastX;
    const dy = e.clientY - camMouseDrag.lastY;
    camMouseDrag.lastX = e.clientX;
    camMouseDrag.lastY = e.clientY;

    if (camMouseDrag.mode === "aim") {
      camItem.rotY = normalizeAngleRad(camItem.rotY - dx * 0.005);
      camItem.tilt = THREE.MathUtils.clamp(
        camItem.tilt - dy * 0.004,
        THREE.MathUtils.degToRad(-45),
        THREE.MathUtils.degToRad(30)
      );
      camItem.group.rotation.y = camItem.rotY;
    } else {
      const fwdX = Math.sin(camItem.rotY);
      const fwdZ = Math.cos(camItem.rotY);
      const rightX = -Math.cos(camItem.rotY);
      const rightZ = Math.sin(camItem.rotY);

      camItem.x = THREE.MathUtils.clamp(camItem.x + (rightX * dx - fwdX * dy) * 0.012, -5, 5);
      camItem.z = THREE.MathUtils.clamp(camItem.z + (rightZ * dx - fwdZ * dy) * 0.012, -4.2, 4.5);
      camItem.group.position.set(camItem.x, camItem.y, camItem.z);
    }

    updateShotCamera();
    updateInspectorValuesOnly();
    return;
  }

  if (!draggingId) return;
  const item = placedItems[draggingId];
  if (!item) return;

  const floorHit = getFloorPointFromClientXY(e.clientX, e.clientY);
  if (!floorHit) return;

  item.x = THREE.MathUtils.clamp(floorHit.x + dragOffset.x, -5, 5);
  item.z = THREE.MathUtils.clamp(floorHit.z + dragOffset.z, -4.2, 4.5);
  item.group.position.set(item.x, item.y, item.z);

  updateInspectorValuesOnly();
  updateLightMeter();
});

window.addEventListener("pointerup", (e) => {
  if (camMouseDrag) {
    camMouseDrag = null;
    renderer.domElement.style.cursor = "default";
    return;
  }

  if (draggingId) {
    draggingId = null;
    orbitControls.enabled = viewMode === "studio";
    renderer.domElement.style.cursor = "default";
    return;
  }

  // Deselect if user clicked cleanly on empty space (not an orbit drag)
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist < 4 && e.target === renderer.domElement && viewMode === "studio") {
    const hitId = getHitItemId(e.clientX, e.clientY);
    if (!hitId && selectedId) {
      selectItem(null);
    }
  }
});

renderer.domElement.addEventListener(
  "wheel",
  (e) => {
    if (viewMode !== "camera" || !cameraMouseEnabled) return;
    const camItem = placedItems["camera"];
    if (!camItem) return;

    e.preventDefault();
    const step = -Math.sign(e.deltaY) * 0.22;
    const fwdX = Math.sin(camItem.rotY);
    const fwdZ = Math.cos(camItem.rotY);

    camItem.x = THREE.MathUtils.clamp(camItem.x + fwdX * step, -5, 5);
    camItem.z = THREE.MathUtils.clamp(camItem.z + fwdZ * step, -4.2, 4.5);
    camItem.group.position.set(camItem.x, camItem.y, camItem.z);

    updateShotCamera();
    updateInspectorValuesOnly();
  },
  { passive: false }
);

// 9. RIGHT INSPECTOR & LIGHT READOUT
const elEmpty = document.getElementById("inspector-empty");
const elBody = document.getElementById("inspector-body");
const elSubtitle = document.getElementById("selected-subtitle");

function updateInspector() {
  const item = selectedId ? placedItems[selectedId] : null;
  if (!item) {
    elEmpty.classList.remove("hidden");
    elBody.classList.add("hidden");
    elSubtitle.textContent = "Select a placed item to adjust.";
    return;
  }

  elEmpty.classList.add("hidden");
  elBody.classList.remove("hidden");
  elSubtitle.textContent = `${item.name} • ${item.role}`;
  document.getElementById("inspector-name").textContent = item.name;

  // Toggle sections based on item type
  const isSoftbox = item.type === "softbox";
  const isMannequin = item.type === "mannequin";
  const isCamera = item.type === "camera";

  document.getElementById("row-y").classList.toggle("hidden", isMannequin);
  document.getElementById("row-tilt").classList.toggle("hidden", isMannequin);
  document.getElementById("btn-aim-subject").classList.toggle("hidden", isMannequin);

  document.getElementById("softbox-controls").classList.toggle("hidden", !isSoftbox);
  document.getElementById("mannequin-controls").classList.toggle("hidden", !isMannequin);
  document.getElementById("camera-controls").classList.toggle("hidden", !isCamera);

  updateInspectorValuesOnly();
}

function updateInspectorValuesOnly() {
  const item = selectedId ? placedItems[selectedId] : null;
  if (!item) return;

  document.getElementById("ctrl-x").value = item.x.toFixed(1);
  document.getElementById("val-x").textContent = `${item.x.toFixed(1)}m`;

  document.getElementById("ctrl-z").value = item.z.toFixed(1);
  document.getElementById("val-z").textContent = `${item.z.toFixed(1)}m`;

  document.getElementById("ctrl-y").value = item.y.toFixed(2);
  document.getElementById("val-y").textContent = `${item.y.toFixed(2)}m`;

  const deg = Math.round(THREE.MathUtils.radToDeg(item.rotY));
  document.getElementById("ctrl-rot").value = deg;
  document.getElementById("val-rot").textContent = `${deg}°`;

  const tiltDeg = Math.round(THREE.MathUtils.radToDeg(item.tilt));
  document.getElementById("ctrl-tilt").value = tiltDeg;
  document.getElementById("val-tilt").textContent = `${tiltDeg}°`;

  if (item.type === "softbox") {
    document.getElementById("ctrl-power").checked = item.on;
    document.getElementById("val-power").textContent = item.on ? "ON" : "OFF";
    document.getElementById("ctrl-intensity").value = item.intensity;
    document.getElementById("val-intensity").textContent = `${item.intensity}%`;
    document.getElementById("ctrl-temp").value = item.temp;
    document.getElementById("val-temp").textContent = `${item.temp}K`;
    document.getElementById("ctrl-spread").value = item.spread;
    document.getElementById("val-spread").textContent = `${item.spread}°`;
  } else if (item.type === "camera") {
    document.getElementById("ctrl-fov").value = item.fov;
    document.getElementById("val-fov").textContent = `${item.fov}°`;
  }
}

function updateLightMeter() {
  const softboxes = Object.values(placedItems).filter((i) => i.type === "softbox");
  const active = softboxes.filter((i) => i.on && i.intensity > 0);
  const subject = placedItems["mannequin"];

  let html = `<div>Active Softboxes: <strong>${active.length} / 4</strong></div>`;
  if (active.length > 0) {
    const totalPower = active.reduce((sum, s) => sum + s.intensity, 0);
    const maxPower = Math.max(...active.map((s) => s.intensity));
    const minPower = Math.min(...active.map((s) => s.intensity));
    const ratio = active.length > 1 && minPower > 0 ? (maxPower / minPower).toFixed(1) + ":1" : "Single Key";

    html += `<div>Total Output: <strong>${totalPower}%</strong> • Ratio: <strong>${ratio}</strong></div>`;

    if (subject) {
      const closest = active.reduce((best, s) => {
        const d = Math.hypot(s.x - subject.x, s.z - subject.z);
        return d < best.dist ? { name: s.name, dist: d } : best;
      }, { name: "", dist: Infinity });
      html += `<div>Closest Key: <strong>${closest.name}</strong> (${closest.dist.toFixed(1)}m)</div>`;
    }
  } else {
    html += `<div class="muted">Turn on or place a softbox to illuminate the stage.</div>`;
  }

  document.getElementById("meter-readout").innerHTML = html;
}

// Wire Inspector Sliders & Buttons
document.getElementById("ctrl-x").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item) return;
  item.x = parseFloat(e.target.value);
  item.group.position.x = item.x;
  updateInspectorValuesOnly();
  updateLightMeter();
  if (viewMode === "camera") updateShotCamera();
});

document.getElementById("ctrl-z").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item) return;
  item.z = parseFloat(e.target.value);
  item.group.position.z = item.z;
  updateInspectorValuesOnly();
  updateLightMeter();
  if (viewMode === "camera") updateShotCamera();
});

document.getElementById("ctrl-y").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item) return;
  item.y = parseFloat(e.target.value);
  item.group.position.y = item.y;
  updateInspectorValuesOnly();
  if (viewMode === "camera") updateShotCamera();
});

document.getElementById("ctrl-rot").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item) return;
  item.rotY = THREE.MathUtils.degToRad(parseFloat(e.target.value));
  item.group.rotation.y = item.rotY;
  updateInspectorValuesOnly();
  if (viewMode === "camera") updateShotCamera();
});

document.getElementById("ctrl-tilt").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item) return;
  item.tilt = THREE.MathUtils.degToRad(parseFloat(e.target.value));
  if (item.type === "softbox") syncSoftboxLight(item);
  if (viewMode === "camera") updateShotCamera();
  updateInspectorValuesOnly();
});

document.getElementById("btn-aim-subject").addEventListener("click", () => {
  const item = placedItems[selectedId];
  if (!item) return;
  aimItemAtMannequin(item);
  updateInspectorValuesOnly();
  if (viewMode === "camera") updateShotCamera();
});

document.getElementById("btn-remove-selected").addEventListener("click", () => {
  if (selectedId) removeItem(selectedId);
});

document.getElementById("ctrl-power").addEventListener("change", (e) => {
  const item = placedItems[selectedId];
  if (!item || item.type !== "softbox") return;
  item.on = e.target.checked;
  syncSoftboxLight(item);
  renderInventoryList();
  updateInspectorValuesOnly();
  updateLightMeter();
});

document.getElementById("ctrl-intensity").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item || item.type !== "softbox") return;
  item.intensity = parseInt(e.target.value, 10);
  syncSoftboxLight(item);
  renderInventoryList();
  updateInspectorValuesOnly();
  updateLightMeter();
});

document.getElementById("ctrl-temp").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item || item.type !== "softbox") return;
  item.temp = parseInt(e.target.value, 10);
  syncSoftboxLight(item);
  updateInspectorValuesOnly();
});

document.querySelectorAll("[data-temp]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = placedItems[selectedId];
    if (!item || item.type !== "softbox") return;
    item.temp = parseInt(btn.dataset.temp, 10);
    syncSoftboxLight(item);
    updateInspectorValuesOnly();
  });
});

document.getElementById("ctrl-spread").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item || item.type !== "softbox") return;
  item.spread = parseInt(e.target.value, 10);
  syncSoftboxLight(item);
  updateInspectorValuesOnly();
});

document.getElementById("ctrl-fov").addEventListener("input", (e) => {
  const item = placedItems[selectedId];
  if (!item || item.type !== "camera") return;
  item.fov = parseInt(e.target.value, 10);
  updateInspectorValuesOnly();
  if (viewMode === "camera") updateShotCamera();
});

document.getElementById("btn-preview-cam").addEventListener("click", () => {
  setViewMode("camera");
});

// 10. TOP BAR CONTROLS & PRESETS
document.getElementById("btn-studio-view").addEventListener("click", () => setViewMode("studio"));
document.getElementById("btn-camera-view").addEventListener("click", () => setViewMode("camera"));

document.getElementById("toggle-cam-mouse").addEventListener("change", (e) => {
  cameraMouseEnabled = e.target.checked;
  updateStageHint();
});

document.getElementById("toggle-cones").addEventListener("change", (e) => {
  showCones = e.target.checked;
  Object.values(placedItems).forEach((item) => {
    if (item.type === "softbox") syncSoftboxLight(item);
  });
});

document.getElementById("toggle-grid").addEventListener("change", (e) => {
  showGrid = e.target.checked;
  floorGrid.visible = showGrid && viewMode === "studio";
});

document.getElementById("toggle-worklight").addEventListener("change", (e) => {
  worklightOn = e.target.checked;
  ambientLight.intensity = worklightOn ? 0.45 : 0.08;
  hemiLight.intensity = worklightOn ? 0.22 : 0.06;
});

document.getElementById("btn-reset").addEventListener("click", () => {
  applyPreset("blank");
  document.getElementById("preset-select").value = "blank";
});

document.getElementById("preset-select").addEventListener("change", (e) => {
  if (e.target.value) applyPreset(e.target.value);
});

function clearStage() {
  Object.keys(placedItems).forEach((id) => {
    scene.remove(placedItems[id].group);
    delete placedItems[id];
  });
  selectedId = null;
}

function applyPreset(presetId) {
  const preset = studioData.presets.find((p) => p.id === presetId);
  if (!preset) return;

  if (viewMode === "camera") setViewMode("studio");
  clearStage();

  // Place mannequin first so lights can aim at it accurately
  const entries = Object.entries(preset.items).sort(([a]) => (a === "mannequin" ? -1 : 1));
  entries.forEach(([id, cfg]) => {
    const def = studioData.inventory.find((d) => d.id === id);
    if (def) placeItem(def, cfg);
  });

  if (placedItems["mannequin"]) {
    selectItem("mannequin");
  } else {
    renderInventoryList();
    updateInspector();
  }
  updateLightMeter();
}

function populateFromJSON() {
  // Preset dropdown
  const select = document.getElementById("preset-select");
  select.innerHTML = "";
  studioData.presets.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    select.appendChild(opt);
  });

  // Tips list
  const tipsList = document.getElementById("tips-list");
  tipsList.innerHTML = "";
  studioData.tips.forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    tipsList.appendChild(li);
  });

  // Subject tones
  const toneBox = document.getElementById("tone-buttons");
  toneBox.innerHTML = "";
  studioData.subjectTones.forEach((tone) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-chip" + (tone.id === currentToneId ? " active" : "");
    btn.textContent = tone.label;
    btn.addEventListener("click", () => {
      currentToneId = tone.id;
      subjectMaterial.color.set(tone.color);
      subjectMaterial.roughness = tone.roughness;
      toneBox.querySelectorAll(".btn-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
    toneBox.appendChild(btn);
  });
}

// 11. BOOTSTRAP & RENDER LOOP
async function init() {
  try {
    const res = await fetch("studio-data.json");
    if (res.ok) {
      studioData = await res.json();
    }
  } catch (_) {
    // Use FALLBACK_DATA if opened via file://
  }

  populateFromJSON();
  renderInventoryList();
  updateStageHint();

  // Start with Classic 3-Point Studio preset so the light reaction is immediately clear
  document.getElementById("preset-select").value = "three-point";
  applyPreset("three-point");

  // Try upgrading placeholders to .obj files from 3D ASSETS/
  tryLoadObjAssets();
}

window.addEventListener("resize", () => {
  const w = canvasContainer.clientWidth;
  const h = canvasContainer.clientHeight;
  orbitCamera.aspect = w / h;
  orbitCamera.updateProjectionMatrix();
  shotCamera.aspect = w / h;
  shotCamera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

function animate() {
  requestAnimationFrame(animate);
  if (viewMode === "studio") {
    orbitControls.update();
    renderer.render(scene, orbitCamera);
  } else {
    updateShotCamera();
    renderer.render(scene, shotCamera);
  }
}

init();
animate();
