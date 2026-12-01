/* ==========================================================================
   BEYOND THE ALARM — Photorealistic Three.js 3D Interior Visualization
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createOakTextures,
  createPlasterTextures,
  createBoucleTextures,
  createIvoryCottonTextures,
  createBluePinstripeTextures,
  createSheerCurtainTextures,
  createRugTextures,
  createLeafGoboTexture,
  createContactShadowTexture,
  createClockLedDisplay,
} from './textures.js';

const BED_POS = new THREE.Vector3(-0.35, 0.0, -0.95);
const LEFT_WALL_X = -1.95;

const CAMERA_PRESETS = {
  room: {
    pos: new THREE.Vector3(1.76, 1.32, 1.28),
    target: new THREE.Vector3(-0.26, 0.62, -0.92),
  },
  bed: {
    pos: new THREE.Vector3(0.42, 1.26, 1.34),
    target: new THREE.Vector3(-0.36, 0.56, -0.82),
  },
  clock: {
    pos: new THREE.Vector3(0.46, 0.80, -1.04),
    target: new THREE.Vector3(0.88, 0.58, -1.56),
  },
  window: {
    pos: new THREE.Vector3(0.65, 1.38, 0.18),
    target: new THREE.Vector3(-1.90, 1.44, -0.68),
  },
};

export function initRoom3D(canvas, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfd9df');

  // Restrained interior IBL so shadows stay deep and realistic (never chalky white)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.22;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 45);
  camera.position.copy(CAMERA_PRESETS.room.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CAMERA_PRESETS.room.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = true;
  controls.panSpeed = 0.5;
  controls.rotateSpeed = 0.68;
  controls.zoomSpeed = 0.82;
  controls.minDistance = 0.40;
  controls.maxDistance = 4.2;
  controls.minPolarAngle = 0.36;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minAzimuthAngle = -Math.PI * 0.42;
  controls.maxAzimuthAngle = Math.PI * 0.62;
  controls.update();

  // Procedural PBR Maps
  const oakTex = createOakTextures();
  const plasterTex = createPlasterTextures();
  const boucleTex = createBoucleTextures();
  const cottonTex = createIvoryCottonTextures();
  const stripeTex = createBluePinstripeTextures();
  const sheerTex = createSheerCurtainTextures();
  const rugTex = createRugTextures();
  const leafGoboTex = createLeafGoboTexture();
  const contactShadowTex = createContactShadowTexture();
  const clockLed = createClockLedDisplay();

  // Materials
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTex.map,
    bumpMap: plasterTex.bumpMap,
    bumpScale: 0.006,
    roughness: 0.94,
    metalness: 0.0,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: '#e8e2d7',
    roughness: 0.62,
    metalness: 0.0,
  });

  const oakMat = new THREE.MeshStandardMaterial({
    map: oakTex.map,
    bumpMap: oakTex.bumpMap,
    bumpScale: 0.01,
    roughnessMap: oakTex.roughnessMap,
    roughness: 0.66,
    metalness: 0.02,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#2d2a28', // Dark charcoal cylindrical feet matching reference bed
    roughness: 0.56,
    metalness: 0.08,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#b89b6c',
    roughness: 0.32,
    metalness: 0.85,
  });

  const lampShadeMat = new THREE.MeshPhysicalMaterial({
    color: '#ece4d6',
    roughness: 0.88,
    sheen: 0.4,
    sheenRoughness: 0.75,
    emissive: new THREE.Color('#ffbe6b'),
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  // Sheer translucent white curtains that softly pass sunlight
  const curtainMat = new THREE.MeshPhysicalMaterial({
    map: sheerTex.map,
    alphaMap: sheerTex.alphaMap,
    transparent: true,
    opacity: 0.86,
    roughness: 0.9,
    sheen: 0.8,
    sheenColor: new THREE.Color('#fffdf8'),
    sheenRoughness: 0.6,
    emissive: new THREE.Color('#ffe8c8'),
    emissiveIntensity: 0.06,
    side: THREE.DoubleSide,
    depthWrite: true,
  });

  // Sky-blue & white pinstripe cotton duvet material (matching reference bed photo)
  const duvetMat = new THREE.MeshPhysicalMaterial({
    map: stripeTex.map,
    bumpMap: stripeTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.88,
    sheen: 0.78,
    sheenColor: new THREE.Color('#dce8f7'),
    sheenRoughness: 0.65,
  });

  // -------------------------------------------------------------------------
  // Architectural Bedroom Shell & Double-Hung Window
  // -------------------------------------------------------------------------
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  // Oak Flooring
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.4), oakMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.35, 0, 0.35);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Woven Area Rug under Bed
  const rugMat = new THREE.MeshPhysicalMaterial({
    map: rugTex.map,
    bumpMap: rugTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.96,
    sheen: 0.45,
    sheenRoughness: 0.85,
  });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.010, 2.65), rugMat);
  rug.position.set(BED_POS.x + 0.08, 0.005, BED_POS.z + 0.16);
  rug.receiveShadow = true;
  roomGroup.add(rug);

  // Baked Ground Contact Shadow Decals (ambient occlusion grounding)
  const makeShadowDecal = (w, d, x, y, z, opacity = 0.65) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    roomGroup.add(m);
  };
  makeShadowDecal(2.15, 2.48, BED_POS.x, 0.011, BED_POS.z + 0.03, 0.72);
  makeShadowDecal(0.68, 0.58, 0.96, 0.011, -1.68, 0.62);

  // Ceiling & Walls
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.4), wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.35, 3.05, 0.35);
  roomGroup.add(ceiling);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.05), wallMat);
  backWall.position.set(0.35, 1.525, -2.18);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.05), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0.35, 1.525, 3.05);
  roomGroup.add(frontWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.05), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.95, 1.525, 0.35);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Left Wall (x = -1.95) with recessed Double-Hung Window opening:
  // Window opening spans z: [-1.62 .. +0.28] (width 1.90m), y: [0.64 .. 2.54] (height 1.90m)
  const addLeftSeg = (lenZ, hY, zCenter, yCenter) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, hY, lenZ), wallMat);
    seg.position.set(LEFT_WALL_X - 0.08, yCenter, zCenter);
    seg.castShadow = true;
    seg.receiveShadow = true;
    roomGroup.add(seg);
  };
  addLeftSeg(5.4, 0.64, 0.35, 0.32);     // Below sill
  addLeftSeg(5.4, 0.51, 0.35, 2.795);    // Above header
  addLeftSeg(0.56, 1.90, -1.90, 1.59);   // Corner strip (z: -2.18 .. -1.62)
  addLeftSeg(2.77, 1.90, 1.665, 1.59);   // South wall (z: 0.28 .. 3.05)

  // Architectural Baseboards & Subtle Wall Picture Rail
  const addTrim = (w, h, d, x, y, z, rotY = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    roomGroup.add(mesh);
  };
  addTrim(5.2, 0.12, 0.022, 0.35, 0.06, -2.17);
  addTrim(5.4, 0.12, 0.022, 2.94, 0.06, 0.35, Math.PI / 2);
  addTrim(5.4, 0.12, 0.022, LEFT_WALL_X + 0.011, 0.06, 0.35, Math.PI / 2);

  // Double-Hung Architectural Window Casing, Sill, Apron, Sash Rails & Glass
  const winGroup = new THREE.Group();
  roomGroup.add(winGroup);

  // Stepped Sill & Apron Molding
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 2.08), trimMat);
  sill.position.set(LEFT_WALL_X + 0.02, 0.64, -0.67);
  sill.castShadow = true;
  sill.receiveShadow = true;
  winGroup.add(sill);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.075, 1.98), trimMat);
  apron.position.set(LEFT_WALL_X + 0.015, 0.585, -0.67);
  winGroup.add(apron);

  // Outer Casing Trim (top & vertical sides)
  const topCasing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 2.08), trimMat);
  topCasing.position.set(LEFT_WALL_X + 0.015, 2.57, -0.67);
  winGroup.add(topCasing);

  [-1.66, 0.32].forEach((cz) => {
    const sideCasing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.96, 0.09), trimMat);
    sideCasing.position.set(LEFT_WALL_X + 0.015, 1.60, cz);
    winGroup.add(sideCasing);
  });

  // Inner Window Jamb & Double-Hung Sash Frame + Center Meeting Rail
  const sashMat = new THREE.MeshStandardMaterial({ color: '#c8c3ba', roughness: 0.45, metalness: 0.25 });
  const meetingRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.038, 1.88), sashMat);
  meetingRail.position.set(LEFT_WALL_X - 0.06, 1.59, -0.67);
  meetingRail.castShadow = true;
  winGroup.add(meetingRail);

  const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.88, 0.036), trimMat);
  centerMullion.position.set(LEFT_WALL_X - 0.06, 1.59, -0.67);
  centerMullion.castShadow = true;
  winGroup.add(centerMullion);

  // Subtle brass sash latch at meeting rail
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.045), brassMat);
  latch.position.set(LEFT_WALL_X - 0.035, 1.615, -0.67);
  winGroup.add(latch);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.14,
    roughness: 0.04,
    metalness: 0.0,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.88), glassMat);
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(LEFT_WALL_X - 0.065, 1.59, -0.67);
  winGroup.add(winGlass);

  // Brass Curtain Rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 2.38, 20), brassMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(LEFT_WALL_X + 0.11, 2.68, -0.67);
  rod.castShadow = true;
  winGroup.add(rod);

  // Subtle Hanging Woven Seagrass Planter in Corner (echoing 3rd reference)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(LEFT_WALL_X + 0.14, 1.98, -1.78);
  const basketMat = new THREE.MeshStandardMaterial({ color: '#cbb99e', roughness: 0.88 });
  const basketPot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.058, 0.13, 20), basketMat);
  basketPot.castShadow = true;
  basketGroup.add(basketPot);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#b4a288', roughness: 0.9 });
  [-0.06, 0.06].forEach((rz) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.56, 8), ropeMat);
    cord.position.set(0, 0.28, rz * 0.55);
    cord.rotation.x = rz * 1.4;
    basketGroup.add(cord);
  });
  roomGroup.add(basketGroup);

  // Minimalist Framed Print above Bed (restrained architectural balance)
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.84, 0.024), oakMat);
  artFrame.position.set(BED_POS.x, 1.76, -2.168);
  artFrame.castShadow = true;
  roomGroup.add(artFrame);

  const artMatte = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.94 });
  const artMatteMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.76), artMatte);
  artMatteMesh.position.set(BED_POS.x, 1.76, -2.155);
  roomGroup.add(artMatteMesh);

  const artCanvas = document.createElement('canvas');
  artCanvas.width = 256;
  artCanvas.height = 320;
  const aCtx = artCanvas.getContext('2d');
  const aGrad = aCtx.createLinearGradient(0, 0, 0, 320);
  aGrad.addColorStop(0, '#e3dbd0');
  aGrad.addColorStop(0.55, '#d6c6bb');
  aGrad.addColorStop(1, '#b8b3bc');
  aCtx.fillStyle = aGrad;
  aCtx.fillRect(0, 0, 256, 320);
  aCtx.fillStyle = '#f6f1e8';
  aCtx.beginPath();
  aCtx.arc(128, 125, 30, 0, Math.PI * 2);
  aCtx.fill();
  const artTex = new THREE.CanvasTexture(artCanvas);
  artTex.colorSpace = THREE.SRGBColorSpace;
  const artPrint = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.50),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.9 })
  );
  artPrint.position.set(BED_POS.x, 1.76, -2.153);
  roomGroup.add(artPrint);

  // -------------------------------------------------------------------------
  // Outdoor Sunlit Foliage Canopy, Sky & Weather Outside Window
  // -------------------------------------------------------------------------
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 512;
  const skyCtx = skyCanvas.getContext('2d');
  const skyTexture = new THREE.CanvasTexture(skyCanvas);
  skyTexture.colorSpace = THREE.SRGBColorSpace;

  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 15),
    new THREE.MeshBasicMaterial({ map: skyTexture })
  );
  skyPlane.rotation.y = Math.PI / 2;
  skyPlane.position.set(-12.5, 3.0, -0.5);
  scene.add(skyPlane);

  // Layered 3D Sunlit Tree Foliage Outside the Window (3rd reference backdrop!)
  const foliageGroup = new THREE.Group();
  const leafColors = ['#5b7341', '#6f894c', '#4d6336', '#849d5a'];
  const leafGeo = new THREE.DodecahedronGeometry(0.45, 1);
  const foliageMats = leafColors.map(
    (col) =>
      new THREE.MeshStandardMaterial({
        color: col,
        roughness: 0.85,
        emissive: new THREE.Color(col),
        emissiveIntensity: 0.14,
      })
  );
  const treeClusters = [
    [-3.4, 2.2, -1.6, 1.2], [-3.8, 1.4, -1.1, 1.0], [-3.6, 2.5, -0.5, 1.3],
    [-4.1, 1.8, 0.1, 1.1],  [-3.5, 1.0, -0.2, 0.9], [-4.4, 2.7, -1.2, 1.4],
    [-4.8, 1.5, -1.8, 1.3], [-4.5, 2.1, 0.7, 1.2],  [-3.9, 0.7, -1.4, 0.8],
    [-5.2, 2.3, -0.6, 1.5], [-3.2, 2.8, 0.2, 1.0],
  ];
  treeClusters.forEach(([tx, ty, tz, s], idx) => {
    const cluster = new THREE.Mesh(leafGeo, foliageMats[idx % foliageMats.length]);
    cluster.position.set(tx, ty, tz);
    cluster.scale.set(s * 0.9, s * 0.85, s * 1.15);
    cluster.rotation.set(idx * 0.6, idx * 0.9, idx * 0.4);
    foliageGroup.add(cluster);
  });
  scene.add(foliageGroup);

  // Rain & Snow 3D Particles
  const rainCount = 150;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const x = -2.35 - Math.random() * 1.8;
    const y = Math.random() * 3.2;
    const z = -1.9 + Math.random() * 2.6;
    rainPos[i * 6] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x;
    rainPos[i * 6 + 4] = y - 0.16;
    rainPos[i * 6 + 5] = z - 0.03;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: '#dce6f2', transparent: true, opacity: 0.55 })
  );
  rainLines.visible = false;
  scene.add(rainLines);

  const snowCount = 130;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = -2.35 - Math.random() * 2.0;
    snowPos[i * 3 + 1] = Math.random() * 3.2;
    snowPos[i * 3 + 2] = -1.9 + Math.random() * 2.6;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: '#ffffff', size: 0.032, transparent: true, opacity: 0.85 })
  );
  snowPoints.visible = false;
  scene.add(snowPoints);

  // -------------------------------------------------------------------------
  // Calibrated Cinematic Lighting Rig (No Blown-Out White!)
  // -------------------------------------------------------------------------
  // Primary Window Sunlight (Directional for crisp architecture/bedding shadows)
  const sunLight = new THREE.DirectionalLight('#fff0d4', 1.85);
  sunLight.position.set(-5.8, 3.15, 0.45);
  sunLight.target.position.set(-0.15, 0.42, -0.88);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1.2;
  sunLight.shadow.camera.far = 12;
  sunLight.shadow.camera.left = -2.6;
  sunLight.shadow.camera.right = 2.6;
  sunLight.shadow.camera.top = 2.4;
  sunLight.shadow.camera.bottom = -2.0;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.018;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Dappled Leaf-Gobo SpotLight streaming through the window onto curtains & duvet
  const leafGoboLight = new THREE.SpotLight('#fff3db', 9.5, 9.0, Math.PI * 0.34, 0.55, 1.4);
  leafGoboLight.position.set(-3.9, 2.35, -0.52);
  leafGoboLight.target.position.set(-0.22, 0.52, -0.85);
  leafGoboLight.map = leafGoboTex;
  leafGoboLight.castShadow = false;
  scene.add(leafGoboLight);
  scene.add(leafGoboLight.target);

  const hemiLight = new THREE.HemisphereLight('#d4dfe8', '#8c7760', 0.42);
  scene.add(hemiLight);

  // Soft window daylight bounce
  const windowBounceLight = new THREE.PointLight('#f5ecdc', 0.65, 5.5, 1.6);
  windowBounceLight.position.set(-1.55, 1.55, -0.65);
  scene.add(windowBounceLight);

  // Warm 2700K Bedside Lamp Pool
  const lampLight = new THREE.PointLight('#ffbe70', 0.0, 3.6, 1.8);
  lampLight.position.set(1.06, 0.89, -1.73);
  lampLight.castShadow = true;
  lampLight.shadow.bias = -0.001;
  scene.add(lampLight);

  // -------------------------------------------------------------------------
  // Interactive Model References & GLB Loading
  // -------------------------------------------------------------------------
  const interactiveMeshes = [];
  const stateRefs = {
    blanketRoot: null,
    blanketBasePos: BED_POS.clone(),
    pillowLeft: null,
    pillowRight: null,
    curtainLeft: null,
    curtainRight: null,
    lampGroup: null,
    clockGroup: null,
    clockButton: null,
    curtainTargetOpen: 1.0,
    curtainCurrentOpen: 1.0,
    lampTargetPower: 0.0,
    lampCurrentPower: 0.0,
    blanketPullTarget: 0.0,
    blanketPullCurrent: 0.0,
    snoozeLevel: 0,
    isRinging: false,
    pillowBounceLeft: 0,
    pillowBounceRight: 0,
    clockShakePhase: 0,
    weather: 'sunny',
    curtainsOpen: true,
    nightMode: false,
    cameraTween: null,
  };

  const loader = new GLTFLoader();

  // 1. Bed Frame & Mattress
  loader.load('assets/models/bed.glb', (gltf) => {
    const model = gltf.scene;
    model.position.copy(BED_POS);
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.name === 'BedFrame') {
        obj.material = new THREE.MeshPhysicalMaterial({
          map: boucleTex.map,
          bumpMap: boucleTex.bumpMap,
          bumpScale: 0.01,
          roughness: 0.94,
          sheen: 0.55,
          sheenColor: new THREE.Color('#f7f0e4'),
          sheenRoughness: 0.8,
        });
      } else if (obj.name === 'BedLegs') {
        obj.material = walnutMat;
      } else if (obj.name === 'Mattress') {
        // Crisp warm-white fitted mattress visible along headboard corner
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#f2efe8',
          map: cottonTex.map,
          bumpMap: cottonTex.bumpMap,
          bumpScale: 0.006,
          roughness: 0.88,
          sheen: 0.45,
          sheenRoughness: 0.8,
        });
      }
    });
    scene.add(model);
  });

  // 2. Soft Sky-Blue Striped Pillows (matching duvet fabric)
  loader.load('assets/models/pillows.glb', (gltf) => {
    const model = gltf.scene;
    model.position.copy(BED_POS);
    const pMat = new THREE.MeshPhysicalMaterial({
      map: stripeTex.map,
      bumpMap: stripeTex.bumpMap,
      bumpScale: 0.012,
      roughness: 0.88,
      sheen: 0.72,
      sheenColor: new THREE.Color('#dce8f7'),
      sheenRoughness: 0.68,
    });
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.material = pMat;
      obj.userData.interact = obj.name === 'PillowLeft' ? 'pillow-left' : 'pillow-right';
      interactiveMeshes.push(obj);
      if (obj.name === 'PillowLeft') stateRefs.pillowLeft = obj;
      if (obj.name === 'PillowRight') stateRefs.pillowRight = obj;
    });
    scene.add(model);
  });

  // 3. Separate Grounded Puffy Ivory Duvet Blanket
  loader.load('assets/models/blanket.glb', (gltf) => {
    const model = gltf.scene;
    model.position.copy(BED_POS);
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.material = duvetMat;
      obj.userData.interact = 'blanket';
      interactiveMeshes.push(obj);
    });
    stateRefs.blanketRoot = model;
    scene.add(model);
  });

  // 4. Oak Nightstand, Ceramic Lamp, Vase & Sheer Pleated Curtains
  loader.load('assets/models/furniture.glb', (gltf) => {
    const root = gltf.scene;
    const nsGroup = new THREE.Group();
    nsGroup.position.set(0.96, 0, -1.68);

    const lampGroup = new THREE.Group();
    lampGroup.position.set(1.06, 0.529, -1.73);

    const vaseGroup = new THREE.Group();
    vaseGroup.position.set(0.79, 0.529, -1.78);

    const meshes = [];
    root.traverse((obj) => {
      if (obj.isMesh) meshes.push(obj);
    });

    meshes.forEach((obj) => {
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (obj.name === 'NightstandBody') {
        obj.material = oakMat;
        nsGroup.add(obj);
      } else if (obj.name === 'NightstandHardware') {
        obj.material = brassMat;
        nsGroup.add(obj);
      } else if (obj.name === 'LampBase') {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#e5ddd0',
          roughness: 0.42,
          clearcoat: 0.25,
          clearcoatRoughness: 0.35,
        });
        obj.userData.interact = 'lamp';
        interactiveMeshes.push(obj);
        lampGroup.add(obj);
      } else if (obj.name === 'LampNeck') {
        obj.material = brassMat;
        obj.userData.interact = 'lamp';
        interactiveMeshes.push(obj);
        lampGroup.add(obj);
      } else if (obj.name === 'LampShade') {
        obj.material = lampShadeMat;
        obj.userData.interact = 'lamp';
        interactiveMeshes.push(obj);
        lampGroup.add(obj);
      } else if (obj.name === 'CeramicVase') {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#d8beb9',
          roughness: 0.48,
          clearcoat: 0.18,
        });
        vaseGroup.add(obj);
      } else if (obj.name === 'CurtainLeft') {
        obj.material = curtainMat;
        obj.rotation.y = Math.PI / 2;
        obj.position.set(LEFT_WALL_X + 0.13, 2.66, -1.24);
        obj.userData.interact = 'curtains';
        interactiveMeshes.push(obj);
        stateRefs.curtainLeft = obj;
        roomGroup.add(obj);
      } else if (obj.name === 'CurtainRight') {
        obj.material = curtainMat;
        obj.rotation.y = Math.PI / 2;
        obj.position.set(LEFT_WALL_X + 0.13, 2.66, -0.10);
        obj.userData.interact = 'curtains';
        interactiveMeshes.push(obj);
        stateRefs.curtainRight = obj;
        roomGroup.add(obj);
      }
    });

    stateRefs.lampGroup = lampGroup;
    scene.add(nsGroup);
    scene.add(lampGroup);
    scene.add(vaseGroup);
  });

  // 5. Catalog-Grade 3D Digital Alarm Clock + Live LED Screen + Contact Shadow
  loader.load('assets/models/alarm_clock.glb', (gltf) => {
    const model = gltf.scene;
    model.position.set(0.88, 0.529, -1.55);
    model.rotation.y = -0.36;

    const clockBodyMat = new THREE.MeshPhysicalMaterial({
      color: '#ebe4d6',
      roughness: 0.38,
      clearcoat: 0.18,
      clearcoatRoughness: 0.38,
    });

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (obj.name === 'ClockBody' || obj.name === 'ClockSnoozeButton') {
        obj.material = clockBodyMat;
        obj.userData.interact = obj.name === 'ClockSnoozeButton' ? 'clock-button' : 'clock';
        interactiveMeshes.push(obj);
        if (obj.name === 'ClockSnoozeButton') stateRefs.clockButton = obj;
      } else if (obj.name === 'ClockDisplayBack') {
        obj.material = new THREE.MeshStandardMaterial({ color: '#1b1a18', roughness: 0.5 });
        obj.userData.interact = 'clock';
        interactiveMeshes.push(obj);
      } else if (obj.name === 'ClockGlass') {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#191816',
          transparent: true,
          opacity: 0.24,
          roughness: 0.05,
          metalness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          reflectivity: 1.0,
        });
        obj.castShadow = false;
        obj.userData.interact = 'clock';
        interactiveMeshes.push(obj);
      } else if (obj.name === 'ClockBackPort') {
        obj.material = new THREE.MeshStandardMaterial({ color: '#78726a', roughness: 0.42, metalness: 0.4 });
      }
    });

    const ledPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.122, 0.058),
      new THREE.MeshBasicMaterial({ map: clockLed.texture })
    );
    ledPlane.position.set(0, 0.053, 0.0395);
    model.add(ledPlane);

    // Soft contact shadow decal right under clock feet on nightstand
    const clockShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.21, 0.12),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    clockShadow.rotation.x = -Math.PI / 2;
    clockShadow.position.set(0, 0.001, 0);
    model.add(clockShadow);

    stateRefs.clockGroup = model;
    scene.add(model);
  });

  winGlass.userData.interact = 'curtains';
  interactiveMeshes.push(winGlass);

  // -------------------------------------------------------------------------
  // Sky Backdrop & Foliage Lighting
  // -------------------------------------------------------------------------
  function drawSkyBackdrop(sunProgress, isNight, weather) {
    const ctx = skyCtx;
    const w = 512;
    const h = 512;
    const g = ctx.createLinearGradient(0, 0, 0, h);

    if (sunProgress !== null) {
      const t = sunProgress;
      const lerpC = (a, b, k) => a.map((v, idx) => Math.round(v + (b[idx] - v) * k));
      const rgb = (arr) => `rgb(${arr[0]}, ${arr[1]}, ${arr[2]})`;
      const navyT = [20, 26, 44];
      const navyB = [44, 50, 70];
      const blueT = [68, 94, 138];
      const blueB = [148, 168, 198];
      const pinkT = [174, 152, 186];
      const pinkB = [232, 192, 178];
      const goldT = [156, 192, 218];
      const goldB = [245, 224, 186];

      let cTop;
      let cBot;
      if (t < 0.33) {
        cTop = lerpC(navyT, blueT, t / 0.33);
        cBot = lerpC(navyB, blueB, t / 0.33);
      } else if (t < 0.66) {
        cTop = lerpC(blueT, pinkT, (t - 0.33) / 0.33);
        cBot = lerpC(blueB, pinkB, (t - 0.33) / 0.33);
      } else {
        cTop = lerpC(pinkT, goldT, (t - 0.66) / 0.34);
        cBot = lerpC(pinkB, goldB, (t - 0.66) / 0.34);
      }
      g.addColorStop(0, rgb(cTop));
      g.addColorStop(1, rgb(cBot));
    } else if (isNight) {
      g.addColorStop(0, '#141928');
      g.addColorStop(0.65, '#252b40');
      g.addColorStop(1, '#3d3e59');
    } else if (weather === 'rainy') {
      g.addColorStop(0, '#6e7b8d');
      g.addColorStop(1, '#b1b7c4');
    } else if (weather === 'cloudy') {
      g.addColorStop(0, '#9eb0c2');
      g.addColorStop(1, '#d8d5ce');
    } else if (weather === 'snowy') {
      g.addColorStop(0, '#afc2d2');
      g.addColorStop(1, '#e8e7e2');
    } else {
      g.addColorStop(0, '#9ec0d8');
      g.addColorStop(0.62, '#d5e3ec');
      g.addColorStop(1, '#f3e3ca');
    }

    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const starAlpha = sunProgress !== null ? Math.max(0, 1 - sunProgress * 2.2) : isNight ? 0.9 : 0;
    if (starAlpha > 0.05) {
      ctx.fillStyle = `rgba(255, 253, 248, ${starAlpha})`;
      for (let i = 0; i < 42; i++) {
        const sx = (i * 137) % w;
        const sy = (i * 89) % (h * 0.65);
        ctx.beginPath();
        ctx.arc(sx, sy, 1 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    skyTexture.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // Calibrated Lighting & Atmosphere Control (Morning, Sunset, Cloudy, Night)
  // -------------------------------------------------------------------------
  function applyAtmosphere({
    sunProgress = null,
    nightMode = false,
    weather = 'sunny',
    curtainsOpen = true,
    lampOn = false,
    personality = 'gentle_wake',
  }) {
    stateRefs.weather = weather;
    stateRefs.curtainsOpen = curtainsOpen;
    stateRefs.nightMode = nightMode;
    stateRefs.curtainTargetOpen = curtainsOpen ? 1.0 : 0.0;
    stateRefs.lampTargetPower = lampOn ? 1.0 : 0.0;

    rainLines.visible = weather === 'rainy';
    snowPoints.visible = weather === 'snowy';

    // Closed sheer curtains still softly transmit diffused sunlight (3rd ref feel!)
    const curtainFactor = curtainsOpen ? 1.0 : 0.42;
    const weatherSunScale =
      weather === 'sunny' ? 1.0 : weather === 'snowy' ? 0.58 : weather === 'cloudy' ? 0.42 : 0.28;

    let sunIntensity = 1.85;
    let goboIntensity = 9.5;
    let sunColor = new THREE.Color('#ffeed2');
    let sunPos = new THREE.Vector3(-5.8, 3.15, 0.45);
    let hemiIntensity = 0.44;
    let skyCol = new THREE.Color('#d8e2ea');
    let groundCol = new THREE.Color('#8c7760');
    let envInt = 0.22;
    let exposure = 0.86;
    let curtainGlow = 0.08;
    let foliageGlow = 0.16;

    if (sunProgress !== null) {
      const t = Math.max(0, Math.min(1, sunProgress));
      drawSkyBackdrop(t, nightMode, weather);
      const nightCol = new THREE.Color('#42517a');
      const blueCol = new THREE.Color('#8da9d4');
      const pinkCol = new THREE.Color('#eba99a'); // Warm peach-pink sunset/sunrise
      const goldCol = new THREE.Color('#ffe0ad');

      if (t < 0.33) {
        sunColor.copy(nightCol).lerp(blueCol, t / 0.33);
      } else if (t < 0.66) {
        sunColor.copy(blueCol).lerp(pinkCol, (t - 0.33) / 0.33);
      } else {
        sunColor.copy(pinkCol).lerp(goldCol, (t - 0.66) / 0.34);
      }

      const pBoost = personality === 'early_bird' || personality === 'no_excuses' ? 1.12 : 1.0;
      sunIntensity = (0.25 + Math.pow(t, 1.15) * 1.75) * curtainFactor * pBoost;
      goboIntensity = t * 9.5 * curtainFactor;
      sunPos.set(-6.0, 1.35 + t * 1.9, 0.25 + t * 0.3);
      hemiIntensity = 0.16 + t * 0.30;
      skyCol.copy(sunColor);
      envInt = 0.08 + t * 0.16;
      exposure = 0.62 + t * 0.25;
      curtainGlow = 0.02 + t * 0.09;
      foliageGlow = 0.03 + t * 0.14;
    } else if (nightMode) {
      drawSkyBackdrop(null, true, weather);
      sunColor.set('#5a6fa3');
      sunIntensity = 0.32 * curtainFactor;
      goboIntensity = 1.2 * curtainFactor;
      sunPos.set(-5.8, 3.6, 0.4);
      hemiIntensity = 0.15;
      skyCol.set('#343d59');
      groundCol.set('#1f1e29');
      envInt = 0.07;
      exposure = 0.60;
      curtainGlow = 0.01;
      foliageGlow = 0.02;
    } else {
      drawSkyBackdrop(null, false, weather);
      sunColor.set(weather === 'sunny' ? '#ffebd0' : weather === 'rainy' ? '#b8c4d4' : '#e6e2da');
      sunIntensity = 1.9 * weatherSunScale * curtainFactor;
      goboIntensity = (weather === 'sunny' ? 9.5 : 2.2) * curtainFactor;
      hemiIntensity = 0.44 * (0.65 + 0.35 * weatherSunScale);
      skyCol.set(weather === 'rainy' ? '#b4becb' : '#dae2ea');
      envInt = 0.22 * (0.65 + 0.35 * weatherSunScale);
      exposure = weather === 'sunny' ? 0.86 : 0.78;
      curtainGlow = (weather === 'sunny' ? 0.08 : 0.03) * (curtainsOpen ? 0.7 : 1.0);
      foliageGlow = weather === 'sunny' ? 0.16 : 0.06;
    }

    sunLight.color.copy(sunColor);
    sunLight.intensity = sunIntensity;
    sunLight.position.copy(sunPos);
    leafGoboLight.color.copy(sunColor);
    leafGoboLight.intensity = goboIntensity;
    hemiLight.color.copy(skyCol);
    hemiLight.groundColor.copy(groundCol);
    hemiLight.intensity = hemiIntensity;
    windowBounceLight.color.copy(sunColor);
    windowBounceLight.intensity = sunIntensity * 0.34;
    curtainMat.emissive.copy(sunColor);
    curtainMat.emissiveIntensity = curtainGlow;
    foliageMats.forEach((m) => {
      m.emissiveIntensity = foliageGlow;
    });
    scene.environmentIntensity = envInt;
    renderer.toneMappingExposure = exposure;
  }

  // -------------------------------------------------------------------------
  // Raycasting & Smooth 3D Blanket Pulling
  // -------------------------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let pointerDownPos = null;
  let draggingBlanket = false;
  let dragStartY = 0;

  function pickInteract(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  canvas.addEventListener('pointermove', (e) => {
    if (draggingBlanket) {
      const dy = Math.max(0, e.clientY - dragStartY);
      const progress = Math.min(1.0, dy / 155);
      stateRefs.blanketPullTarget = progress;
      if (callbacks.onBlanketDrag) callbacks.onBlanketDrag(progress);
      return;
    }

    const hit = pickInteract(e.clientX, e.clientY);
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    if (callbacks.onHoverObject) {
      callbacks.onHoverObject(hit ? hit.userData.interact : null);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    const hit = pickInteract(e.clientX, e.clientY);
    if (hit && hit.userData.interact === 'blanket' && stateRefs.isRinging) {
      draggingBlanket = true;
      dragStartY = e.clientY;
      controls.enabled = false;
      canvas.style.cursor = 'grabbing';
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  });

  function finishPointer(e) {
    if (draggingBlanket) {
      draggingBlanket = false;
      controls.enabled = true;
      canvas.style.cursor = 'grab';
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      if (stateRefs.blanketPullTarget >= 0.72) {
        stateRefs.blanketPullTarget = 1.0;
        if (callbacks.onBlanketDismiss) callbacks.onBlanketDismiss();
      } else {
        stateRefs.blanketPullTarget = 0.0;
        if (callbacks.onBlanketDrag) callbacks.onBlanketDrag(0);
      }
      pointerDownPos = null;
      return;
    }

    if (!pointerDownPos) return;
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (moved > 6) return;

    const hit = pickInteract(e.clientX, e.clientY);
    if (!hit) return;
    const type = hit.userData.interact;
    if (type === 'pillow-left') stateRefs.pillowBounceLeft = 1.0;
    if (type === 'pillow-right') stateRefs.pillowBounceRight = 1.0;
    if (type === 'clock-button' && stateRefs.clockButton) {
      stateRefs.clockButton.position.y = -0.004;
      window.setTimeout(() => {
        if (stateRefs.clockButton) stateRefs.clockButton.position.y = 0;
      }, 150);
    }
    if (callbacks.onObjectClick) callbacks.onObjectClick(type);
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  // -------------------------------------------------------------------------
  // Public Controls & Animation Loop
  // -------------------------------------------------------------------------
  function focusPreset(name) {
    const p = CAMERA_PRESETS[name] || CAMERA_PRESETS.room;
    stateRefs.cameraTween = {
      startPos: camera.position.clone(),
      endPos: p.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: p.target.clone(),
      t: 0,
    };
  }

  function setClockDisplay(digits, ampm, alarmOn, flashDim = false) {
    clockLed.draw(digits, ampm, alarmOn, flashDim);
  }

  function setBlanketState({ pull = 0, snoozeLevel = 0, ringing = false }) {
    stateRefs.blanketPullTarget = pull;
    stateRefs.snoozeLevel = snoozeLevel;
    stateRefs.isRinging = ringing;
  }

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (stateRefs.cameraTween) {
      const tw = stateRefs.cameraTween;
      tw.t = Math.min(1, tw.t + dt * 1.85);
      const ease = 1 - Math.pow(1 - tw.t, 3);
      camera.position.lerpVectors(tw.startPos, tw.endPos, ease);
      controls.target.lerpVectors(tw.startTarget, tw.endTarget, ease);
      if (tw.t >= 1) stateRefs.cameraTween = null;
    }

    controls.update();

    // Prevent clipping outside architectural room walls
    camera.position.x = Math.max(-1.62, Math.min(2.62, camera.position.x));
    camera.position.y = Math.max(0.42, Math.min(2.72, camera.position.y));
    camera.position.z = Math.max(-1.82, Math.min(2.72, camera.position.z));

    // Smooth sheer curtain draw (open: gathered neatly to left/right sides; closed: covers full window)
    stateRefs.curtainCurrentOpen += (stateRefs.curtainTargetOpen - stateRefs.curtainCurrentOpen) * Math.min(1, dt * 4.5);
    if (stateRefs.curtainLeft && stateRefs.curtainRight) {
      const open = stateRefs.curtainCurrentOpen;
      // When open (1.0), gathers to ~44% width on each side leaving sunlit center glass open!
      const sx = 1.02 - open * 0.54;
      stateRefs.curtainLeft.scale.x = sx;
      stateRefs.curtainRight.scale.x = sx;
      stateRefs.curtainLeft.position.z = -1.18 - open * 0.28;
      stateRefs.curtainRight.position.z = -0.16 + open * 0.28;
    }

    // Bedside lamp warm glow
    stateRefs.lampCurrentPower += (stateRefs.lampTargetPower - stateRefs.lampCurrentPower) * Math.min(1, dt * 6.5);
    lampLight.intensity = stateRefs.lampCurrentPower * 2.2;
    lampShadeMat.emissiveIntensity = stateRefs.lampCurrentPower * 0.65;

    // Grounded 3D Duvet Pull & Snooze Shift (strictly maintains clearance above mattress!)
    stateRefs.blanketPullCurrent += (stateRefs.blanketPullTarget - stateRefs.blanketPullCurrent) * Math.min(1, dt * 8.5);
    if (stateRefs.blanketRoot) {
      const pull = stateRefs.blanketPullCurrent;
      const snz = stateRefs.snoozeLevel;
      const base = stateRefs.blanketBasePos;
      stateRefs.blanketRoot.position.set(
        base.x + (snz > 0 ? Math.sin(snz * 1.4) * 0.032 : 0),
        base.y + pull * 0.014,
        base.z + pull * 0.68 + snz * 0.03
      );
      stateRefs.blanketRoot.scale.set(1, 1 - pull * 0.08, 1 - pull * 0.30);
      stateRefs.blanketRoot.rotation.y = snz > 0 ? (snz % 2 === 1 ? -0.04 : 0.045) * Math.min(1, snz * 0.45) : 0;
    }

    // Pillow soft compression bounce
    if (stateRefs.pillowLeft && stateRefs.pillowBounceLeft > 0) {
      stateRefs.pillowBounceLeft = Math.max(0, stateRefs.pillowBounceLeft - dt * 2.8);
      const s = 1 - Math.sin(stateRefs.pillowBounceLeft * Math.PI) * 0.1;
      stateRefs.pillowLeft.scale.set(1 + (1 - s) * 0.35, s, 1);
    }
    if (stateRefs.pillowRight && stateRefs.pillowBounceRight > 0) {
      stateRefs.pillowBounceRight = Math.max(0, stateRefs.pillowBounceRight - dt * 2.8);
      const s = 1 - Math.sin(stateRefs.pillowBounceRight * Math.PI) * 0.1;
      stateRefs.pillowRight.scale.set(1 + (1 - s) * 0.35, s, 1);
    }

    // Subtle alarm clock ring / 3rd snooze vibration
    if (stateRefs.clockGroup) {
      if (stateRefs.isRinging || stateRefs.snoozeLevel >= 3) {
        stateRefs.clockShakePhase += dt * (stateRefs.isRinging ? 28 : 16);
        stateRefs.clockGroup.rotation.z = Math.sin(stateRefs.clockShakePhase) * (stateRefs.isRinging ? 0.035 : 0.018);
      } else {
        stateRefs.clockGroup.rotation.z *= 0.85;
      }
    }

    // Outdoor weather particles
    if (rainLines.visible) {
      const attr = rainGeo.getAttribute('position');
      for (let i = 0; i < rainCount; i++) {
        let y0 = attr.array[i * 6 + 1] - dt * 4.8;
        if (y0 < 0.2) y0 = 3.1;
        attr.array[i * 6 + 1] = y0;
        attr.array[i * 6 + 4] = y0 - 0.16;
      }
      attr.needsUpdate = true;
    }
    if (snowPoints.visible) {
      const attr = snowGeo.getAttribute('position');
      for (let i = 0; i < snowCount; i++) {
        let y = attr.array[i * 3 + 1] - dt * 0.45;
        attr.array[i * 3 + 2] += Math.sin(now * 0.001 + i) * dt * 0.12;
        if (y < 0.2) y = 3.1;
        attr.array[i * 3 + 1] = y;
      }
      attr.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  return {
    applyAtmosphere,
    focusPreset,
    setClockDisplay,
    setBlanketState,
  };
}
