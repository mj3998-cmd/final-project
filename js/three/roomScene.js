/* ==========================================================================
   SHIN NOHARA'S ALARM — 3D Shin-chan Bedroom:
   Door, Toy Box + Physics Cleanup, Shin & Misae Chase/Clap/Fire, Shiro Follow
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createOakTextures,
  createPlasterTextures,
  createBoucleTextures,
  createCottonBumpTexture,
  createShinTrianglesTextures,
  createCowPrintTextures,
  createActionMaskClockDial,
  createDoubleFishArtTexture,
  createWallArtSurpriseTexture,
  createDrawerNoteTexture,
  createJournalCoverTexture,
  createToyBoxTexture,
  createToyTextures,
  createContactShadowTexture,
} from './textures.js';

const BED_POS = new THREE.Vector3(-0.38, 0.0, -0.96);
const LEFT_WALL_X = -1.95;
const RIGHT_WALL_X = 2.95;
const BACK_WALL_Z = -2.18;
const FRONT_WALL_Z = 3.05;
const DOOR_POS = new THREE.Vector3(RIGHT_WALL_X + 0.05, 0.0, -1.48);
const TOYBOX_POS = new THREE.Vector3(1.42, 0.0, 0.42);
const TOYBOX_ROT_Y = -0.56;
const SHIRO_HOME_POS = new THREE.Vector3(-0.88, 0.0, -0.22);

const CAMERA_PRESETS = {
  room: {
    pos: new THREE.Vector3(0.55, 1.46, 2.05),
    target: new THREE.Vector3(0.40, 0.68, -1.10),
  },
  clock: {
    pos: new THREE.Vector3(0.54, 0.80, -0.82),
    target: new THREE.Vector3(0.84, 0.67, -1.52),
  },
  window: {
    pos: new THREE.Vector3(0.42, 1.38, -0.18),
    target: new THREE.Vector3(-1.90, 1.42, -0.68),
  },
  drawer: {
    pos: new THREE.Vector3(0.96, 0.68, -0.74),
    target: new THREE.Vector3(0.98, 0.43, -1.50),
  },
  lowerdrawer: {
    pos: new THREE.Vector3(0.96, 0.48, -0.74),
    target: new THREE.Vector3(0.98, 0.26, -1.50),
  },
  underbed: {
    pos: new THREE.Vector3(-1.46, 0.34, 0.58),
    target: new THREE.Vector3(-0.88, 0.12, -0.18),
  },
  wallart: {
    pos: new THREE.Vector3(-0.38, 1.72, -0.55),
    target: new THREE.Vector3(-0.38, 1.78, -2.15),
  },
  toybox: {
    pos: new THREE.Vector3(0.68, 0.92, 1.38),
    target: new THREE.Vector3(1.42, 0.20, 0.42),
  },
};

// Floor collision helpers so walking characters & Shiro avoid solid furniture
function clampToBedroomFloor(x, z, radius = 0.18, avoidToyBox = false) {
  let cx = Math.max(LEFT_WALL_X + 0.14 + radius, Math.min(RIGHT_WALL_X - 0.14 - radius, x));
  let cz = Math.max(BACK_WALL_Z + 0.16 + radius, Math.min(FRONT_WALL_Z - 0.25 - radius, z));

  // Push gently out of nightstand footprint (x: 0.65..1.31, z: -1.91..-1.40)
  const nsMinX = 0.65 - radius;
  const nsMaxX = 1.31 + radius;
  const nsMinZ = -1.92 - radius;
  const nsMaxZ = -1.39 + radius;
  if (cx > nsMinX && cx < nsMaxX && cz > nsMinZ && cz < nsMaxZ) {
    const dl = Math.abs(cx - nsMinX);
    const dr = Math.abs(nsMaxX - cx);
    const df = Math.abs(nsMaxZ - cz);
    const m = Math.min(dl, dr, df);
    if (m === df) cz = nsMaxZ;
    else if (m === dl) cx = nsMinX;
    else cx = nsMaxX;
  }

  // Push gently out of bed footprint when characters are awake on floor (x: -1.30..0.54, z: -2.06..0.16)
  const bMinX = -1.30 - radius;
  const bMaxX = 0.54 + radius;
  const bMinZ = -2.06 - radius;
  const bMaxZ = 0.16 + radius;
  if (cx > bMinX && cx < bMaxX && cz > bMinZ && cz < bMaxZ) {
    const dl = Math.abs(cx - bMinX);
    const dr = Math.abs(bMaxX - cx);
    const df = Math.abs(bMaxZ - cz);
    const m = Math.min(dl, dr, df);
    if (m === df) cz = bMaxZ;
    else if (m === dr) cx = bMaxX;
    else cx = bMinX;
  }

  if (avoidToyBox) {
    const tMinX = TOYBOX_POS.x - 0.28 - radius;
    const tMaxX = TOYBOX_POS.x + 0.28 + radius;
    const tMinZ = TOYBOX_POS.z - 0.24 - radius;
    const tMaxZ = TOYBOX_POS.z + 0.24 + radius;
    if (cx > tMinX && cx < tMaxX && cz > tMinZ && cz < tMaxZ) {
      const dl = Math.abs(cx - tMinX);
      const dr = Math.abs(tMaxX - cx);
      const df = Math.abs(tMaxZ - cz);
      const db = Math.abs(cz - tMinZ);
      const m = Math.min(dl, dr, df, db);
      if (m === dl) cx = tMinX;
      else if (m === dr) cx = tMaxX;
      else if (m === df) cz = tMaxZ;
      else cz = tMinZ;
    }
  }

  return { x: cx, z: cz };
}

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
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cce0ec');

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.30;

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.05, 45);
  camera.position.copy(CAMERA_PRESETS.room.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CAMERA_PRESETS.room.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = true;
  controls.panSpeed = 0.48;
  controls.rotateSpeed = 0.68;
  controls.zoomSpeed = 0.85;
  controls.minDistance = 0.36;
  controls.maxDistance = 4.25;
  controls.minPolarAngle = 0.34;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minAzimuthAngle = -Math.PI * 0.48;
  controls.maxAzimuthAngle = Math.PI * 0.65;
  controls.update();

  // Textures
  const oakTex = createOakTextures();
  const plasterTex = createPlasterTextures();
  const boucleTex = createBoucleTextures();
  const cottonBump = createCottonBumpTexture();
  const shinTriTex = createShinTrianglesTextures();
  const cowTex = createCowPrintTextures();
  const clockDialTex = createActionMaskClockDial();
  const fishArtTex = createDoubleFishArtTexture();
  const wallSurpriseTex = createWallArtSurpriseTexture();
  const drawerNoteTex = createDrawerNoteTexture();
  const journalCoverTex = createJournalCoverTexture();
  const toyBoxTex = createToyBoxTexture();
  const toyTextures = createToyTextures();
  const contactShadowTex = createContactShadowTexture();

  // Materials
  const wallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a9d69a'),
    map: plasterTex.map,
    bumpMap: plasterTex.bumpMap,
    bumpScale: 0.004,
    roughness: 0.92,
  });
  const hallWallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eee6d8'),
    map: plasterTex.map,
    roughness: 0.90,
  });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#c99b5b', roughness: 0.68 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: '#d7b074', roughness: 0.62 });
  const doorPanelMat = new THREE.MeshStandardMaterial({ color: '#c99e60', roughness: 0.66 });
  const ceilingWoodMat = new THREE.MeshStandardMaterial({ color: '#dfb874', roughness: 0.72 });
  const oakMat = new THREE.MeshStandardMaterial({
    map: oakTex.map,
    bumpMap: oakTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.64,
    metalness: 0.02,
  });
  const walnutMat = new THREE.MeshStandardMaterial({ color: '#2d2a28', roughness: 0.56 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#c4a36d', roughness: 0.30, metalness: 0.85 });

  // Soft 3D curtains with pleated sheen & zero harsh/strange shadows
  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b9423e'),
    bumpMap: cottonBump,
    bumpScale: 0.006,
    roughness: 0.84,
    sheen: 0.55,
    sheenColor: new THREE.Color('#ffd8d4'),
    sheenRoughness: 0.70,
    side: THREE.DoubleSide,
  });

  const lampShadeMat = new THREE.MeshPhysicalMaterial({
    color: '#f2eadc',
    roughness: 0.86,
    sheen: 0.4,
    emissive: new THREE.Color('#ffbe6b'),
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  const duvetMat = new THREE.MeshPhysicalMaterial({
    map: shinTriTex.duvetMap,
    bumpMap: cottonBump,
    bumpScale: 0.012,
    roughness: 0.86,
    sheen: 0.65,
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: 0.7,
  });

  const pillowMat = new THREE.MeshPhysicalMaterial({
    map: shinTriTex.pillowMap,
    bumpMap: cottonBump,
    bumpScale: 0.010,
    roughness: 0.86,
    sheen: 0.65,
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: 0.7,
  });

  // -------------------------------------------------------------------------
  // Architectural Bedroom Shell (Zero floor/lawn/curtain overlap!)
  // -------------------------------------------------------------------------
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  // Strictly bounded interior floor: x in [-1.95..2.95], z in [-2.18..3.05]
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 5.25), oakMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.50, 0, 0.435);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const makeShadowDecal = (w, d, x, y, z, opacity = 0.55) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    roomGroup.add(m);
  };
  makeShadowDecal(2.15, 2.48, BED_POS.x, 0.004, BED_POS.z + 0.03, 0.62);
  makeShadowDecal(0.76, 0.60, 0.98, 0.004, -1.66, 0.56);
  makeShadowDecal(0.72, 0.56, TOYBOX_POS.x, 0.004, TOYBOX_POS.z, 0.44);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 5.25), ceilingWoodMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0.50, 3.05, 0.435);
  roomGroup.add(ceiling);

  // Full uninterrupted Back Wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 3.05), wallMat);
  backWall.position.set(0.50, 1.525, BACK_WALL_Z);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 3.05), wallMat);
  frontWall.rotation.y = Math.PI;
  frontWall.position.set(0.50, 1.525, FRONT_WALL_Z);
  roomGroup.add(frontWall);

  // Right Wall (Opposite Window Wall) segmented cleanly around Doorway (z: -1.92 .. -1.04, y: 0.0 .. 2.08)
  const addRightWallSeg = (lenZ, hY, zCenter, yCenter) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.12, hY, lenZ), wallMat);
    seg.position.set(RIGHT_WALL_X + 0.06, yCenter, zCenter);
    seg.receiveShadow = true;
    roomGroup.add(seg);
  };
  addRightWallSeg(0.26, 3.05, -2.05, 1.525);   // z: -2.18 .. -1.92
  addRightWallSeg(4.09, 3.05, 1.005, 1.525);   // z: -1.04 .. +3.05
  addRightWallSeg(0.88, 0.97, -1.48, 2.565);   // above door y: 2.08 .. 3.05

  // Hallway Alcove directly outside the Right-Wall Bedroom Door (x: 3.07 .. 4.45, z: -2.35 .. -0.60)
  const hallGroup = new THREE.Group();
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.85), oakMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(RIGHT_WALL_X + 0.78, 0.0, -1.48);
  hallFloor.receiveShadow = true;
  const hallFarWall = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.6), hallWallMat);
  hallFarWall.rotation.y = -Math.PI / 2;
  hallFarWall.position.set(RIGHT_WALL_X + 1.48, 1.3, -1.48);
  const hallBackWall = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), hallWallMat);
  hallBackWall.position.set(RIGHT_WALL_X + 0.78, 1.3, -2.36);
  const hallFrontWall = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), hallWallMat);
  hallFrontWall.rotation.y = Math.PI;
  hallFrontWall.position.set(RIGHT_WALL_X + 0.78, 1.3, -0.60);
  const hallLight = new THREE.PointLight('#ffe8c4', 0.95, 3.8, 1.4);
  hallLight.position.set(RIGHT_WALL_X + 0.72, 2.15, -1.48);
  hallGroup.add(hallFloor, hallFarWall, hallBackWall, hallFrontWall, hallLight);
  scene.add(hallGroup);

  const addLeftWallSeg = (lenZ, hY, zCenter, yCenter) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.14, hY, lenZ), wallMat);
    seg.position.set(LEFT_WALL_X - 0.07, yCenter, zCenter);
    seg.receiveShadow = true;
    roomGroup.add(seg);
  };
  addLeftWallSeg(5.25, 0.42, 0.435, 0.21);
  addLeftWallSeg(5.25, 0.53, 0.435, 2.785);
  addLeftWallSeg(0.52, 2.10, -1.92, 1.47);
  addLeftWallSeg(2.69, 2.10, 1.705, 1.47);

  const addWoodTrim = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), timberMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    roomGroup.add(m);
  };
  addWoodTrim(0.08, 3.05, 0.08, LEFT_WALL_X + 0.02, 1.525, BACK_WALL_Z + 0.04);
  addWoodTrim(0.08, 3.05, 0.08, RIGHT_WALL_X - 0.04, 1.525, BACK_WALL_Z + 0.04);
  addWoodTrim(0.07, 3.05, 0.03, 0.45, 1.525, BACK_WALL_Z + 0.015);
  addWoodTrim(4.92, 0.09, 0.04, 0.50, 2.66, BACK_WALL_Z + 0.02);
  addWoodTrim(4.92, 0.11, 0.025, 0.50, 0.055, BACK_WALL_Z + 0.012);
  // Right wall cornice + split baseboards around doorway (z: -1.92 .. -1.04)
  addWoodTrim(0.04, 0.09, 5.23, RIGHT_WALL_X - 0.02, 2.66, 0.435);
  addWoodTrim(0.025, 0.11, 0.26, RIGHT_WALL_X - 0.013, 0.055, -2.05);
  addWoodTrim(0.025, 0.11, 4.09, RIGHT_WALL_X - 0.013, 0.055, 1.005);
  // Left wall upper cornice & flush indoor baseboard
  addWoodTrim(0.04, 0.09, 5.23, LEFT_WALL_X + 0.02, 2.66, 0.435);
  addWoodTrim(0.025, 0.11, 5.23, LEFT_WALL_X + 0.013, 0.055, 0.435);

  // Interactive Wall Art above Bed
  const wallArtGroup = new THREE.Group();
  wallArtGroup.position.set(BED_POS.x, 1.78, BACK_WALL_Z + 0.015);
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.028), timberMat);
  artFrame.castShadow = true;
  wallArtGroup.add(artFrame);
  const artMatte = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.40),
    new THREE.MeshStandardMaterial({ color: '#faf8f2', roughness: 0.9 })
  );
  artMatte.position.set(0, 0, 0.015);
  wallArtGroup.add(artMatte);
  const artPrintMat = new THREE.MeshStandardMaterial({ map: fishArtTex, roughness: 0.85 });
  const artPrint = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.32), artPrintMat);
  artPrint.position.set(0, 0, 0.017);
  wallArtGroup.add(artPrint);
  roomGroup.add(wallArtGroup);

  // Window Assembly (no shadow casting so zero streaky curtain/frame artifacts)
  const winGroup = new THREE.Group();
  roomGroup.add(winGroup);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.038, 2.12), timberMat);
  sill.position.set(LEFT_WALL_X + 0.02, 0.42, -0.65);
  sill.receiveShadow = true;
  winGroup.add(sill);

  const winHeader = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 2.08), timberMat);
  winHeader.position.set(LEFT_WALL_X - 0.02, 2.52, -0.65);
  winGroup.add(winHeader);

  const sashMat = new THREE.MeshStandardMaterial({ color: '#c8cdd2', roughness: 0.38, metalness: 0.45 });
  const centerSash = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.08, 0.04), sashMat);
  centerSash.position.set(LEFT_WALL_X - 0.05, 1.47, -0.65);
  winGroup.add(centerSash);

  const transRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 2.02), sashMat);
  transRail.position.set(LEFT_WALL_X - 0.05, 2.12, -0.65);
  winGroup.add(transRail);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    reflectivity: 0.92,
    clearcoat: 1.0,
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 2.08), glassMat);
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(LEFT_WALL_X - 0.06, 1.47, -0.65);
  winGroup.add(winGlass);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 2.42, 20), brassMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(LEFT_WALL_X + 0.11, 2.68, -0.65);
  winGroup.add(rod);

  // -------------------------------------------------------------------------
  // Outdoor Sun/Moon Sky & Clean Backyard (Placed strictly OUTSIDE x < -2.20!)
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

  // Strictly ends at x = -6.70 + 4.50 = -2.20 (outside LEFT_WALL_X - 0.14 = -2.09) at y = -0.04
  const gardenLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 14.0),
    new THREE.MeshStandardMaterial({ color: '#8ab468', roughness: 0.92 })
  );
  gardenLawn.rotation.x = -Math.PI / 2;
  gardenLawn.position.set(-6.70, -0.04, -0.5);
  scene.add(gardenLawn);

  const fence = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.95, 10),
    new THREE.MeshStandardMaterial({ color: '#d4ae6a', roughness: 0.88 })
  );
  fence.position.set(-6.2, 0.44, -0.5);
  scene.add(fence);

  const sunOrbMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' });
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), sunOrbMat);
  sunOrb.position.set(-9.5, 2.6, -0.8);
  scene.add(sunOrb);

  const moonOrbMat = new THREE.MeshBasicMaterial({ color: '#f7f2df' });
  const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), moonOrbMat);
  moonOrb.position.set(-9.5, 3.2, -0.5);
  moonOrb.visible = false;
  scene.add(moonOrb);

  const birdsGroup = new THREE.Group();
  const birdMat = new THREE.MeshBasicMaterial({ color: '#3b434c', side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.045), birdMat);
    lw.position.set(0, 0, -0.07);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.045), birdMat);
    rw.position.set(0, 0, 0.07);
    b.add(lw, rw);
    b.position.set(-5.2 - i * 0.45, 2.2 + i * 0.16, -2.5 - i * 0.35);
    birds.push({ group: b, lw, rw, phase: i * 1.3 });
    birdsGroup.add(b);
  }
  birdsGroup.visible = false;
  scene.add(birdsGroup);

  const owlGroup = new THREE.Group();
  const owlMat = new THREE.MeshBasicMaterial({ color: '#2b2d3b', side: THREE.DoubleSide });
  const owlBody = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), owlMat);
  owlBody.scale.set(0.8, 1.3, 0.9);
  const owlLw = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.11), owlMat);
  owlLw.position.set(0, 0.02, -0.14);
  const owlRw = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.11), owlMat);
  owlRw.position.set(0, 0.02, 0.14);
  owlGroup.add(owlBody, owlLw, owlRw);
  owlGroup.visible = false;
  scene.add(owlGroup);

  // Rain & Snow Particles
  const rainCount = 150;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const x = -2.3 - Math.random() * 1.8;
    const y = Math.random() * 3.2;
    const z = -1.9 + Math.random() * 2.6;
    rainPos[i * 6] = x; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x; rainPos[i * 6 + 4] = y - 0.16; rainPos[i * 6 + 5] = z - 0.03;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: '#dce8f5', transparent: true, opacity: 0.65 })
  );
  rainLines.visible = false;
  scene.add(rainLines);

  const snowCount = 135;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = -2.3 - Math.random() * 2.0;
    snowPos[i * 3 + 1] = Math.random() * 3.2;
    snowPos[i * 3 + 2] = -1.9 + Math.random() * 2.6;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: '#ffffff', size: 0.035, transparent: true, opacity: 0.9 })
  );
  snowPoints.visible = false;
  scene.add(snowPoints);

  // -------------------------------------------------------------------------
  // Lighting Rig (Clean soft shadows, zero harsh curtain shadow)
  // -------------------------------------------------------------------------
  const sunLight = new THREE.DirectionalLight('#fff1d8', 1.9);
  sunLight.position.set(-5.6, 3.2, 0.55);
  sunLight.target.position.set(0.1, 0.45, -1.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 12;
  sunLight.shadow.camera.left = -2.8;
  sunLight.shadow.camera.right = 2.8;
  sunLight.shadow.camera.top = 2.6;
  sunLight.shadow.camera.bottom = -2.2;
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#e4edf4', '#9e886e', 0.56);
  scene.add(hemiLight);

  const windowBounceLight = new THREE.PointLight('#fff4e4', 0.78, 6.4, 1.5);
  windowBounceLight.position.set(-1.5, 1.55, -0.65);
  scene.add(windowBounceLight);

  const clockSpot = new THREE.SpotLight('#fff7e8', 1.55, 2.3, Math.PI * 0.24, 0.65, 1.5);
  clockSpot.position.set(0.65, 1.35, -0.95);
  clockSpot.target.position.set(0.84, 0.65, -1.52);
  scene.add(clockSpot);
  scene.add(clockSpot.target);

  const underBedLight = new THREE.PointLight('#fff0d6', 0.0, 1.8, 1.8);
  underBedLight.position.set(-1.05, 0.22, -0.05);
  scene.add(underBedLight);

  const lampLight = new THREE.PointLight('#ffc375', 0.0, 3.6, 1.8);
  lampLight.position.set(1.16, 0.88, -1.74);
  scene.add(lampLight);

  const momDramaLight = new THREE.PointLight('#ff5624', 0.0, 5.8, 1.4);
  momDramaLight.position.set(0.95, 1.35, -0.5);
  scene.add(momDramaLight);

  // -------------------------------------------------------------------------
  // Particles: Shiro Hearts, Celebration Sparkles, & Cartoon Fire-Breath Clouds
  // -------------------------------------------------------------------------
  const heartParticles = [];
  const heartGeo = new THREE.SphereGeometry(0.017, 10, 10);
  const heartMat = new THREE.MeshBasicMaterial({ color: '#ff6f8d', transparent: true, opacity: 0.92 });
  function spawnShiroHearts(count = 7) {
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const l = new THREE.Mesh(heartGeo, heartMat.clone());
      l.position.set(-0.012, 0.005, 0);
      const r = new THREE.Mesh(heartGeo, heartMat.clone());
      r.position.set(0.012, 0.005, 0);
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.034, 4), heartMat.clone());
      b.rotation.x = Math.PI;
      b.position.set(0, -0.012, 0);
      g.add(l, r, b);
      const sx = stateRefs.shiroGroup ? stateRefs.shiroGroup.position.x : SHIRO_HOME_POS.x;
      const sz = stateRefs.shiroGroup ? stateRefs.shiroGroup.position.z : SHIRO_HOME_POS.z;
      g.position.set(sx + (Math.random() - 0.5) * 0.22, 0.20 + Math.random() * 0.08, sz + (Math.random() - 0.5) * 0.22);
      scene.add(g);
      heartParticles.push({ mesh: g, life: 0, maxLife: 1.5 + Math.random() * 0.5, vy: 0.24 + Math.random() * 0.12 });
    }
  }

  const sparkleParticles = [];
  const sparkleGeo = new THREE.OctahedronGeometry(0.026, 0);
  function spawnWakeCelebrationSparkles(cx = BED_POS.x, cz = BED_POS.z, count = 30) {
    const colors = ['#ffd86b', '#fff5b8', '#ff9bb3', '#9be0eb'];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        sparkleGeo,
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.95 })
      );
      m.position.set(
        cx + (Math.random() - 0.5) * 1.4,
        0.48 + Math.random() * 0.55,
        cz + (Math.random() - 0.5) * 1.2
      );
      scene.add(m);
      sparkleParticles.push({
        mesh: m,
        life: 0,
        maxLife: 1.8 + Math.random() * 0.9,
        vy: 0.34 + Math.random() * 0.28,
        spin: 3 + Math.random() * 4,
      });
    }
  }

  // Cartoon Fire-Breath puffs emitted cleanly forward from Misae's facing direction
  const fireParticles = [];
  const firePuffGeo = new THREE.IcosahedronGeometry(0.068, 1);
  function spawnCartoonFireBurst(origin, forwardDir) {
    const fireCols = ['#ff3e1a', '#ff8019', '#ffe040'];
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: fireCols[i % fireCols.length],
        transparent: true,
        opacity: 0.94,
      });
      const m = new THREE.Mesh(firePuffGeo, mat);
      m.position.copy(origin);
      scene.add(m);
      const speed = 1.45 + Math.random() * 0.55;
      fireParticles.push({
        mesh: m,
        vx: forwardDir.x * speed + (Math.random() - 0.5) * 0.45,
        vy: 0.08 + (Math.random() - 0.4) * 0.36,
        vz: forwardDir.z * speed + (Math.random() - 0.5) * 0.45,
        life: 0,
        maxLife: 0.58 + Math.random() * 0.22,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Interactive State & GLB Loading
  // -------------------------------------------------------------------------
  const interactiveMeshes = [];
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const toyDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16);
  const tmpPlaneHit = new THREE.Vector3();

  const stateRefs = {
    blanketRoot: null,
    blanketBasePos: BED_POS.clone(),
    pillowLeft: null,
    pillowRight: null,
    pillowLeftOffset: new THREE.Vector3(),
    pillowRightOffset: new THREE.Vector3(),
    pillowLeftTargetOffset: new THREE.Vector3(),
    pillowRightTargetOffset: new THREE.Vector3(),
    curtainLeft: null,
    curtainRight: null,
    upperDrawerGroup: null,
    upperDrawerTarget: 0.0,
    upperDrawerCurrent: 0.0,
    lowerDrawerGroup: null,
    lowerDrawerTarget: 0.0,
    lowerDrawerCurrent: 0.0,
    clockGroup: null,
    clockButton: null,
    hourHand: null,
    minHand: null,
    secHand: null,

    // Door
    doorPivot: null,
    doorTargetOpen: 0.0,
    doorCurrentOpen: 0.0,

    // Shiro interactive cursor follow
    shiroGroup: null,
    shiroHead: null,
    shiroTail: null,
    shiroState: 'sleeping', // 'sleeping' | 'emerging' | 'follow' | 'returning'
    shiroEmergeTimer: 0.0,
    shiroWagTimer: 0.0,
    shiroTargetPos: SHIRO_HOME_POS.clone(),
    shiroLastStepTime: 0,

    // Misae + Shin exclusive choreographed state machine
    misaeGroup: null,
    misaeRig: null,
    misaeMode: 'hidden', // 'hidden' | 'alarm_enter' | 'alarm_chase' | 'celebrate_move' | 'celebrate_clap' | 'mess_enter' | 'mess_scold' | 'mess_happy' | 'leave_walk' | 'leave_exit'
    misaeModeTimer: 0.0,
    misaeAfterWalk: null,
    misaeWalkDoorHandled: false,
    misaeFireCooldown: 0.0,
    misaeStepCooldown: 0.0,
    misaeClapCooldown: 0.0,

    shinGroup: null,
    shinRig: null,
    shinMode: 'hidden', // 'hidden' | 'alarm_run' | 'celebrate_move' | 'celebrate_clap' | 'return_bed'
    shinPhase: 0.0,
    shinStepCooldown: 0.0,

    // Toy Box & 6 scatterable toys
    toyBoxGroup: null,
    toyBoxTipAnim: 0.0,
    toys: [], // { name, mesh, homePos, homeRotY, state: 'in_box'|'airborne'|'spilled'|'returning', vel, bounceCount, bounceTimer }
    toysSpilled: false,
    draggingToy: null,

    // Room & UI sync
    curtainTargetOpen: 1.0,
    curtainCurrentOpen: 1.0,
    lampTargetPower: 0.0,
    lampCurrentPower: 0.0,
    blanketPullTarget: 0.0,
    blanketPullCurrent: 0.0,
    blanketShiftXTarget: 0.0,
    blanketShiftXCurrent: 0.0,
    snoozeLevel: 0,
    isRinging: false,
    isSnoozed: false,
    clockShakePhase: 0,
    wallArtSwing: 0,
    wallArtSurprise: false,
    cameraTween: null,
    curDesign: 'triangles',
    curBlanketColor: 'original',
    isDaytime: true,
    nextBirdTimer: 4.5,
    birdActive: false,
    birdProgress: 0,
    nextOwlTimer: 6.0,
    owlActive: false,
    owlProgress: 0,
  };

  function setDoorOpen(open, playSound = true) {
    const target = open ? 1.0 : 0.0;
    if (Math.abs(stateRefs.doorTargetOpen - target) > 0.05 && playSound && callbacks.onDoorToggle) {
      callbacks.onDoorToggle(open);
    }
    stateRefs.doorTargetOpen = target;
  }

  function setMisaeMood(mood) {
    const rig = stateRefs.misaeRig;
    if (!rig) return;
    const happy = mood === 'happy';
    if (rig.browsAngry) rig.browsAngry.visible = !happy;
    if (rig.browsHappy) rig.browsHappy.visible = happy;
    if (rig.mouthOpen) rig.mouthOpen.visible = !happy;
    if (rig.mouthSmile) rig.mouthSmile.visible = happy;
  }

  function mountPivotedLimb(meshList, pivotPos, parent) {
    const piv = new THREE.Group();
    piv.position.copy(pivotPos);
    meshList.forEach((m) => {
      m.position.sub(pivotPos);
      piv.add(m);
    });
    parent.add(piv);
    return piv;
  }

  const loader = new GLTFLoader();

  // 1. Bed Frame, Legs & Mattress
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
          bumpScale: 0.009,
          roughness: 0.92,
          sheen: 0.45,
          sheenColor: new THREE.Color('#fff9ee'),
        });
      } else if (obj.name === 'BedLegs') {
        obj.material = walnutMat;
      } else if (obj.name === 'Mattress') {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#f3f1eb',
          bumpMap: cottonBump,
          bumpScale: 0.005,
          roughness: 0.88,
        });
      }
    });
    scene.add(model);

    const underBedHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.28, 0.72),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
    );
    underBedHit.position.set(-0.88, 0.14, -0.22);
    underBedHit.userData.interact = 'underbed';
    interactiveMeshes.push(underBedHit);
    scene.add(underBedHit);
  });

  // 2. Pillows
  loader.load('assets/models/pillows.glb', (gltf) => {
    const model = gltf.scene;
    model.position.copy(BED_POS);
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.material = pillowMat;
      obj.userData.interact = obj.name === 'PillowLeft' ? 'pillow-left' : 'pillow-right';
      interactiveMeshes.push(obj);
      if (obj.name === 'PillowLeft') stateRefs.pillowLeft = obj;
      if (obj.name === 'PillowRight') stateRefs.pillowRight = obj;
    });
    scene.add(model);
  });

  // 3. Separate Non-Overlapping Duvet Blanket (Untouched design/material!)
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

  // 4. Nightstand (Upper Drawer with Morning Note + Shin's Journal, Lower Drawer, Lamp, Shadowless Curtains)
  loader.load('assets/models/furniture.glb', (gltf) => {
    const root = gltf.scene;
    const nsGroup = new THREE.Group();
    nsGroup.position.set(0.98, 0, -1.66);

    const upperDrawerGroup = new THREE.Group();
    const lowerDrawerGroup = new THREE.Group();
    nsGroup.add(upperDrawerGroup, lowerDrawerGroup);
    stateRefs.upperDrawerGroup = upperDrawerGroup;
    stateRefs.lowerDrawerGroup = lowerDrawerGroup;

    const lampGroup = new THREE.Group();
    lampGroup.position.set(1.16, 0.54, -1.74);

    const meshes = [];
    root.traverse((obj) => { if (obj.isMesh) meshes.push(obj); });

    meshes.forEach((obj) => {
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (obj.name === 'NightstandBody') {
        obj.material = oakMat;
        nsGroup.add(obj);
      } else if (obj.name === 'NightstandDrawer') {
        obj.material = oakMat;
        obj.userData.interact = 'drawer';
        interactiveMeshes.push(obj);
        upperDrawerGroup.add(obj);
      } else if (obj.name === 'DrawerKnob') {
        obj.material = brassMat;
        obj.userData.interact = 'drawer';
        interactiveMeshes.push(obj);
        upperDrawerGroup.add(obj);
      } else if (obj.name === 'DrawerNote') {
        obj.material = new THREE.MeshStandardMaterial({ map: drawerNoteTex, roughness: 0.85 });
        obj.userData.interact = 'drawer-note';
        interactiveMeshes.push(obj);
        upperDrawerGroup.add(obj);
      } else if (obj.name === 'DrawerJournal') {
        obj.material = new THREE.MeshStandardMaterial({ map: journalCoverTex, roughness: 0.72 });
        obj.userData.interact = 'drawer-journal';
        interactiveMeshes.push(obj);
        upperDrawerGroup.add(obj);
      } else if (obj.name === 'NightstandLowerDrawer') {
        obj.material = oakMat;
        obj.userData.interact = 'lower-drawer';
        interactiveMeshes.push(obj);
        lowerDrawerGroup.add(obj);
      } else if (obj.name === 'LowerDrawerKnob') {
        obj.material = brassMat;
        obj.userData.interact = 'lower-drawer';
        interactiveMeshes.push(obj);
        lowerDrawerGroup.add(obj);
      } else if (obj.name === 'LowerDrawerCloth') {
        obj.material = new THREE.MeshPhysicalMaterial({ color: '#7da8d6', roughness: 0.88, sheen: 0.5 });
        obj.userData.interact = 'lower-drawer-item';
        interactiveMeshes.push(obj);
        lowerDrawerGroup.add(obj);
      } else if (obj.name === 'LowerDrawerComic') {
        obj.material = new THREE.MeshStandardMaterial({ color: '#d64c42', roughness: 0.65 });
        obj.userData.interact = 'lower-drawer-item';
        interactiveMeshes.push(obj);
        lowerDrawerGroup.add(obj);
      } else if (obj.name === 'LowerDrawerToy') {
        obj.material = new THREE.MeshStandardMaterial({ color: '#f2cf44', roughness: 0.42 });
        obj.userData.interact = 'lower-drawer-item';
        interactiveMeshes.push(obj);
        lowerDrawerGroup.add(obj);
      } else if (obj.name === 'LampBase') {
        obj.material = new THREE.MeshPhysicalMaterial({ color: '#ece3d5', roughness: 0.42, clearcoat: 0.25 });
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
      } else if (obj.name === 'CurtainLeft') {
        obj.material = curtainMat;
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.rotation.y = Math.PI / 2;
        obj.position.set(LEFT_WALL_X + 0.13, 2.68, -1.22);
        obj.userData.interact = 'window';
        interactiveMeshes.push(obj);
        stateRefs.curtainLeft = obj;
        roomGroup.add(obj);
      } else if (obj.name === 'CurtainRight') {
        obj.material = curtainMat;
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.rotation.y = Math.PI / 2;
        obj.position.set(LEFT_WALL_X + 0.13, 2.68, -0.08);
        obj.userData.interact = 'window';
        interactiveMeshes.push(obj);
        stateRefs.curtainRight = obj;
        roomGroup.add(obj);
      }
    });

    scene.add(nsGroup);
    scene.add(lampGroup);
  });

  // 5. Action Kamen Hero 3D Alarm Clock (EXACT design preserved!)
  loader.load('assets/models/alarm_clock.glb', (gltf) => {
    const model = gltf.scene;
    model.position.set(0.84, 0.541, -1.52);
    model.scale.setScalar(1.42);
    model.rotation.y = -0.32;

    const blueMat = new THREE.MeshPhysicalMaterial({ color: '#247fd6', roughness: 0.30, clearcoat: 0.35 });
    const orangeMat = new THREE.MeshPhysicalMaterial({ color: '#f09436', roughness: 0.32, clearcoat: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 0.42 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.42 });

    const dialCenter = new THREE.Vector3(0, 0.098, 0.025);
    const pivotCenter = new THREE.Vector3(0, 0.098, 0.0285);

    const dialMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.208, 0.144),
      new THREE.MeshStandardMaterial({ map: clockDialTex, roughness: 0.60 })
    );
    dialMesh.position.copy(dialCenter);
    dialMesh.userData.interact = 'clock';
    interactiveMeshes.push(dialMesh);
    model.add(dialMesh);

    const handHourPivot = new THREE.Group();
    const handMinPivot = new THREE.Group();
    const handSecPivot = new THREE.Group();
    [handHourPivot, handMinPivot, handSecPivot].forEach((p) => {
      p.position.copy(pivotCenter);
      model.add(p);
    });
    stateRefs.hourHand = handHourPivot;
    stateRefs.minHand = handMinPivot;
    stateRefs.secHand = handSecPivot;

    const toMove = [];
    model.traverse((obj) => {
      if (!obj.isMesh || obj === dialMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (obj.name === 'ClockBody') {
        obj.material = blueMat;
        obj.userData.interact = 'clock';
        interactiveMeshes.push(obj);
      } else if (obj.name === 'ClockBezel') {
        obj.material = whiteMat;
        obj.userData.interact = 'clock';
        interactiveMeshes.push(obj);
      } else if (obj.name === 'ClockGlass') {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.16,
          roughness: 0.04,
          clearcoat: 1.0,
          reflectivity: 0.98,
        });
        obj.castShadow = false;
        obj.userData.interact = 'clock';
        interactiveMeshes.push(obj);
      } else if (obj.name === 'ClockSnoozeButton') {
        obj.material = orangeMat;
        obj.userData.interact = 'clock-button';
        interactiveMeshes.push(obj);
        stateRefs.clockButton = obj;
      } else if (obj.name === 'ClockHandHour') {
        obj.material = orangeMat;
        toMove.push([obj, handHourPivot]);
      } else if (obj.name === 'ClockHandMinute') {
        obj.material = orangeMat;
        toMove.push([obj, handMinPivot]);
      } else if (obj.name === 'ClockHandSecond') {
        obj.material = darkMat;
        toMove.push([obj, handSecPivot]);
      } else if (obj.name === 'ClockHandPin') {
        obj.material = darkMat;
        obj.position.copy(pivotCenter);
        obj.rotation.x = Math.PI / 2;
      }
    });

    toMove.forEach(([mesh, parent]) => parent.add(mesh));

    const cShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.14),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.55, depthWrite: false })
    );
    cShadow.rotation.x = -Math.PI / 2;
    cShadow.position.set(0, 0.001, 0);
    model.add(cShadow);

    stateRefs.clockGroup = model;
    scene.add(model);
  });

  // 6. Shiro (시로) — Double-click emerge & follow cursor / double-click again sleep!
  loader.load('assets/models/shiro.glb', (gltf) => {
    const model = gltf.scene;
    model.position.copy(SHIRO_HOME_POS);
    model.rotation.y = 0.56;
    model.scale.setScalar(1.05);

    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: '#fbf9f5',
      roughness: 0.85,
      sheen: 0.55,
      sheenColor: new THREE.Color('#ffffff'),
    });
    const collarMat = new THREE.MeshStandardMaterial({ color: '#58a8d8', roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#242220', roughness: 0.4 });

    const headGroup = new THREE.Group();
    const tailGroup = new THREE.Group();
    model.add(headGroup, tailGroup);

    const moveToHead = [];
    const moveToTail = [];
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.interact = 'shiro';
      interactiveMeshes.push(obj);

      if (obj.name === 'ShiroBody') obj.material = whiteMat;
      else if (obj.name === 'ShiroCollar') obj.material = collarMat;
      else if (obj.name === 'ShiroHead') { obj.material = whiteMat; moveToHead.push(obj); }
      else if (obj.name === 'ShiroFeatures') { obj.material = darkMat; moveToHead.push(obj); }
      else if (obj.name === 'ShiroTail') { obj.material = whiteMat; moveToTail.push(obj); }
    });

    moveToHead.forEach((m) => headGroup.add(m));
    moveToTail.forEach((m) => tailGroup.add(m));
    stateRefs.shiroGroup = model;
    stateRefs.shiroHead = headGroup;
    stateRefs.shiroTail = tailGroup;
    scene.add(model);
  });

  // 7. Misae Nohara (Restored Classic Rounded-Box/Lathe Design + Angry/Happy Facial Swaps)
  loader.load('assets/models/misae.glb', (gltf) => {
    const model = gltf.scene;
    model.position.set(DOOR_POS.x + 0.72, 0.0, DOOR_POS.z);
    model.visible = false;

    const mats = {
      slippers: new THREE.MeshStandardMaterial({ color: '#9eb6b5', roughness: 0.72 }),
      pants: new THREE.MeshStandardMaterial({ color: '#a2d2f0', roughness: 0.76 }),
      pink: new THREE.MeshStandardMaterial({ color: '#f28bb2', roughness: 0.78 }),
      skin: new THREE.MeshStandardMaterial({ color: '#f6d2b6', roughness: 0.72 }),
      hair: new THREE.MeshStandardMaterial({ color: '#5c3c2a', roughness: 0.76 }),
      dark: new THREE.MeshStandardMaterial({ color: '#222020', roughness: 0.45 }),
      mouth: new THREE.MeshStandardMaterial({ color: '#c43e3b', roughness: 0.55 }),
    };

    const byName = {};
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      byName[obj.name] = obj;
      if (obj.name === 'MisaeSlipperLeft' || obj.name === 'MisaeSlipperRight') obj.material = mats.slippers;
      else if (obj.name === 'MisaePants' || obj.name === 'MisaeLegLeft' || obj.name === 'MisaeLegRight') obj.material = mats.pants;
      else if (obj.name === 'MisaeSweater' || obj.name === 'MisaeArmLeft' || obj.name === 'MisaeArmRight') obj.material = mats.pink;
      else if (obj.name === 'MisaeSkin' || obj.name === 'MisaeHandLeft' || obj.name === 'MisaeHandRight') obj.material = mats.skin;
      else if (obj.name === 'MisaeHair') obj.material = mats.hair;
      else if (obj.name === 'MisaeFaceDark' || obj.name === 'MisaeBrowsAngry' || obj.name === 'MisaeBrowsHappy') obj.material = mats.dark;
      else if (obj.name === 'MisaeMouth' || obj.name === 'MisaeMouthSmile') obj.material = mats.mouth;
    });

    const legL = mountPivotedLimb([byName.MisaeLegLeft, byName.MisaeSlipperLeft].filter(Boolean), new THREE.Vector3(-0.082, 0.72, 0), model);
    const legR = mountPivotedLimb([byName.MisaeLegRight, byName.MisaeSlipperRight].filter(Boolean), new THREE.Vector3(0.082, 0.72, 0), model);
    const armL = mountPivotedLimb([byName.MisaeArmLeft, byName.MisaeHandLeft].filter(Boolean), new THREE.Vector3(-0.175, 1.10, 0), model);
    const armR = mountPivotedLimb([byName.MisaeArmRight, byName.MisaeHandRight].filter(Boolean), new THREE.Vector3(0.175, 1.10, 0), model);
    const head = mountPivotedLimb(
      [
        byName.MisaeSkin, byName.MisaeHair, byName.MisaeFaceDark,
        byName.MisaeBrowsAngry, byName.MisaeBrowsHappy, byName.MisaeMouth, byName.MisaeMouthSmile,
      ].filter(Boolean),
      new THREE.Vector3(0, 1.18, 0),
      model
    );

    stateRefs.misaeGroup = model;
    stateRefs.misaeRig = {
      legL, legR, armL, armR, head,
      browsAngry: byName.MisaeBrowsAngry,
      browsHappy: byName.MisaeBrowsHappy,
      mouthOpen: byName.MisaeMouth,
      mouthSmile: byName.MisaeMouthSmile,
    };
    setMisaeMood('angry');
    scene.add(model);
  });

  // 8. Shin Nohara (Restored Classic 3D Design)
  loader.load('assets/models/shin.glb', (gltf) => {
    const model = gltf.scene;
    model.position.set(0.15, 0.0, 0.42);
    model.visible = false;

    const mats = {
      shirt: new THREE.MeshStandardMaterial({ color: '#e03c32', roughness: 0.76 }),
      shorts: new THREE.MeshStandardMaterial({ color: '#f4df3d', roughness: 0.76 }),
      skin: new THREE.MeshStandardMaterial({ color: '#f6d2b6', roughness: 0.72 }),
      white: new THREE.MeshStandardMaterial({ color: '#f8f8f5', roughness: 0.7 }),
      shoe: new THREE.MeshStandardMaterial({ color: '#e8a832', roughness: 0.62 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1b1a1c', roughness: 0.45 }),
      mouth: new THREE.MeshStandardMaterial({ color: '#c43e3b', roughness: 0.55 }),
    };

    const byName = {};
    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      byName[obj.name] = obj;
      if (obj.name === 'ShinTorso' || obj.name === 'ShinArmLeft' || obj.name === 'ShinArmRight') obj.material = mats.shirt;
      else if (obj.name === 'ShinShorts') obj.material = mats.shorts;
      else if (obj.name === 'ShinSockLeft' || obj.name === 'ShinSockRight' || obj.name === 'ShinEyeWhites') obj.material = mats.white;
      else if (obj.name === 'ShinShoeLeft' || obj.name === 'ShinShoeRight') obj.material = mats.shoe;
      else if (obj.name === 'ShinHair' || obj.name === 'ShinFaceDark') obj.material = mats.dark;
      else if (obj.name === 'ShinMouth') obj.material = mats.mouth;
      else obj.material = mats.skin;
    });

    const legL = mountPivotedLimb([byName.ShinLegLeft, byName.ShinSockLeft, byName.ShinShoeLeft].filter(Boolean), new THREE.Vector3(-0.062, 0.30, 0), model);
    const legR = mountPivotedLimb([byName.ShinLegRight, byName.ShinSockRight, byName.ShinShoeRight].filter(Boolean), new THREE.Vector3(0.062, 0.30, 0), model);
    const armL = mountPivotedLimb([byName.ShinArmLeft, byName.ShinHandLeft].filter(Boolean), new THREE.Vector3(-0.145, 0.52, 0), model);
    const armR = mountPivotedLimb([byName.ShinArmRight, byName.ShinHandRight].filter(Boolean), new THREE.Vector3(0.145, 0.52, 0), model);
    const head = mountPivotedLimb(
      [byName.ShinHead, byName.ShinHair, byName.ShinFaceDark, byName.ShinEyeWhites, byName.ShinMouth].filter(Boolean),
      new THREE.Vector3(0, 0.58, 0),
      model
    );

    stateRefs.shinGroup = model;
    stateRefs.shinRig = { legL, legR, armL, armR, head };
    scene.add(model);
  });

  // 9. Bedroom Door (Relocated on Right Wall opposite window wall, swinging cleanly into hallway!)
  loader.load('assets/models/door.glb', (gltf) => {
    const root = gltf.scene;
    const doorGroup = new THREE.Group();
    doorGroup.position.copy(DOOR_POS);
    doorGroup.rotation.y = -Math.PI / 2;

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.44, 0.0, 0.0);
    doorGroup.add(doorPivot);
    stateRefs.doorPivot = doorPivot;

    const meshes = [];
    root.traverse((obj) => { if (obj.isMesh) meshes.push(obj); });
    meshes.forEach((obj) => {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.name === 'DoorFrame') {
        obj.material = timberMat;
        doorGroup.add(obj);
      } else {
        if (obj.name === 'DoorLeaf') obj.material = doorWoodMat;
        else if (obj.name === 'DoorPanels') obj.material = doorPanelMat;
        else if (obj.name === 'DoorHandle') obj.material = brassMat;
        obj.position.x += 0.44;
        obj.userData.interact = 'door';
        interactiveMeshes.push(obj);
        doorPivot.add(obj);
      }
    });

    scene.add(doorGroup);
  });

  // 10. Shin-chan's Toy Box ("장난감 상자") & 6 Scatterable Toys
  const TOY_CONFIGS = [
    { name: 'ToyPanda', texKey: 'panda', home: new THREE.Vector3(0.14, 0.25, -0.04), rotY: -0.2 },
    { name: 'ToyFrog', texKey: 'frog', home: new THREE.Vector3(-0.08, 0.24, 0.10), rotY: 0.2 },
    { name: 'ToyDice', texKey: 'dice', home: new THREE.Vector3(0.06, 0.23, 0.05), rotY: 0.45 },
    { name: 'ToyBeachBall', texKey: 'ball', home: new THREE.Vector3(-0.15, 0.24, -0.05), rotY: 0.0 },
    { name: 'ToyCatBot', texKey: 'catbot', home: new THREE.Vector3(-0.01, 0.27, -0.09), rotY: -0.1 },
    { name: 'ToyRocket', texKey: 'rocket', home: new THREE.Vector3(0.12, 0.21, 0.09), rotY: 0.3 },
  ];

  loader.load('assets/models/toybox.glb', (gltf) => {
    const root = gltf.scene;
    const tbGroup = new THREE.Group();
    tbGroup.position.copy(TOYBOX_POS);
    tbGroup.rotation.y = TOYBOX_ROT_Y;
    stateRefs.toyBoxGroup = tbGroup;

    const yellowBoxMat = new THREE.MeshStandardMaterial({ color: '#f4b838', roughness: 0.72 });
    const paintedBoxMat = new THREE.MeshStandardMaterial({ map: toyBoxTex, roughness: 0.74 });

    const meshes = [];
    root.traverse((obj) => { if (obj.isMesh) meshes.push(obj); });
    meshes.forEach((obj) => {
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (obj.name === 'ToyBoxBody') {
        obj.material = yellowBoxMat;
        obj.userData.interact = 'toybox';
        interactiveMeshes.push(obj);
        tbGroup.add(obj);
      } else if (obj.name === 'ToyBoxFront') {
        obj.material = paintedBoxMat;
        obj.userData.interact = 'toybox';
        interactiveMeshes.push(obj);
        tbGroup.add(obj);
      } else {
        const cfg = TOY_CONFIGS.find((c) => c.name === obj.name);
        if (cfg) {
          obj.material = new THREE.MeshStandardMaterial({
            map: toyTextures[cfg.texKey],
            roughness: 0.56,
          });
          // Store world home transform outside toyBoxGroup so toys sit inside the box and spill freely!
          const localHome = cfg.home.clone();
          const worldHome = localHome.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), TOYBOX_ROT_Y).add(TOYBOX_POS);
          obj.position.copy(worldHome);
          obj.rotation.y = TOYBOX_ROT_Y + cfg.rotY;
          const toyRecord = {
            name: cfg.name,
            mesh: obj,
            homePos: worldHome,
            homeRotY: TOYBOX_ROT_Y + cfg.rotY,
            state: 'in_box',
            vel: new THREE.Vector3(),
            rotVel: new THREE.Vector3(),
            targetReturnStart: null,
            returnT: 0,
            bounceCount: 0,
          };
          obj.userData.interact = 'toy';
          obj.userData.toyRecord = toyRecord;
          interactiveMeshes.push(obj);
          stateRefs.toys.push(toyRecord);
          scene.add(obj);
        }
      }
    });

    scene.add(tbGroup);
  });

  // Register window & wall art raycast hitboxes
  winGlass.userData.interact = 'window';
  interactiveMeshes.push(winGlass);
  [artFrame, artMatte, artPrint].forEach((m) => {
    m.userData.interact = 'wall-art';
    interactiveMeshes.push(m);
  });

  // -------------------------------------------------------------------------
  // Sky, Sun/Moon Positioning & Time-of-Day Lighting
  // -------------------------------------------------------------------------
  function drawSkyBackdrop(timePhase, weather, sunProgress) {
    const ctx = skyCtx;
    const w = 512;
    const h = 512;
    const g = ctx.createLinearGradient(0, 0, 0, h);

    if (sunProgress !== null) {
      const t = sunProgress;
      const lerpC = (a, b, k) => a.map((v, idx) => Math.round(v + (b[idx] - v) * k));
      const rgb = (arr) => `rgb(${arr[0]}, ${arr[1]}, ${arr[2]})`;
      const navyT = [20, 26, 44], navyB = [44, 50, 70];
      const blueT = [72, 104, 152], blueB = [156, 180, 212];
      const pinkT = [180, 158, 192], pinkB = [238, 198, 178];
      const goldT = [132, 192, 232], goldB = [248, 236, 200];
      let cT, cB;
      if (t < 0.33) { cT = lerpC(navyT, blueT, t / 0.33); cB = lerpC(navyB, blueB, t / 0.33); }
      else if (t < 0.66) { cT = lerpC(blueT, pinkT, (t - 0.33) / 0.33); cB = lerpC(blueB, pinkB, (t - 0.33) / 0.33); }
      else { cT = lerpC(pinkT, goldT, (t - 0.66) / 0.34); cB = lerpC(pinkB, goldB, (t - 0.66) / 0.34); }
      g.addColorStop(0, rgb(cT));
      g.addColorStop(1, rgb(cB));
    } else if (timePhase === 'night') {
      g.addColorStop(0, '#141a2b');
      g.addColorStop(0.65, '#252e46');
      g.addColorStop(1, '#3e425e');
    } else if (weather === 'rainy') {
      g.addColorStop(0, '#728296');
      g.addColorStop(1, '#b6beca');
    } else if (weather === 'cloudy') {
      g.addColorStop(0, '#9fb2c6');
      g.addColorStop(1, '#dce0e4');
    } else if (weather === 'snowy') {
      g.addColorStop(0, '#b2c6d8');
      g.addColorStop(1, '#eef0f2');
    } else if (timePhase === 'early_morning') {
      g.addColorStop(0, '#6a89ba');
      g.addColorStop(1, '#cfd9eb');
    } else if (timePhase === 'evening') {
      g.addColorStop(0, '#7d7ca6');
      g.addColorStop(0.6, '#d99e86');
      g.addColorStop(1, '#f4c794');
    } else {
      g.addColorStop(0, '#85b8de');
      g.addColorStop(0.62, '#cfe6f4');
      g.addColorStop(1, '#f4ebd4');
    }

    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const starAlpha = sunProgress !== null ? Math.max(0, 1 - sunProgress * 2.2) : timePhase === 'night' ? 0.92 : 0;
    if (starAlpha > 0.05) {
      ctx.fillStyle = `rgba(255, 253, 248, ${starAlpha})`;
      for (let i = 0; i < 42; i++) {
        ctx.beginPath();
        ctx.arc((i * 137) % w, (i * 89) % (h * 0.65), 1 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    skyTexture.needsUpdate = true;
  }

  function applyAtmosphere({
    sunProgress = null,
    timePhase = 'morning',
    weather = 'sunny',
    curtainsOpen = true,
    lampOn = false,
  }) {
    rainLines.visible = weather === 'rainy';
    snowPoints.visible = weather === 'snowy';
    stateRefs.curtainTargetOpen = curtainsOpen ? 1.0 : 0.0;
    stateRefs.lampTargetPower = lampOn ? 1.0 : 0.0;

    const effectiveNight = sunProgress !== null ? sunProgress < 0.45 : timePhase === 'night';
    stateRefs.isDaytime = !effectiveNight;

    if (effectiveNight) {
      sunOrb.visible = false;
      moonOrb.visible = true;
      moonOrb.position.set(-9.5, 2.75, -0.45);
    } else {
      moonOrb.visible = false;
      sunOrb.visible = weather !== 'rainy';
      if (sunProgress !== null) {
        sunOrb.position.set(-9.5, 1.3 + sunProgress * 1.8, -0.75);
        sunOrbMat.color.set(sunProgress < 0.7 ? '#ffc296' : '#fff3c4');
      } else if (timePhase === 'early_morning') {
        sunOrb.position.set(-9.5, 1.45, -0.8);
        sunOrbMat.color.set('#ffe2b8');
      } else if (timePhase === 'afternoon') {
        sunOrb.position.set(-9.5, 3.2, -0.5);
        sunOrbMat.color.set('#fff9df');
      } else if (timePhase === 'evening') {
        sunOrb.position.set(-9.5, 1.5, -0.4);
        sunOrbMat.color.set('#ff9e74');
      } else {
        sunOrb.position.set(-9.5, 2.45, -0.7);
        sunOrbMat.color.set('#fff3c4');
      }
    }

    drawSkyBackdrop(timePhase, weather, sunProgress);

    const curtainFactor = curtainsOpen ? 1.0 : 0.45;
    const weatherScale =
      weather === 'sunny' ? 1.0 : weather === 'snowy' ? 0.66 : weather === 'cloudy' ? 0.52 : 0.36;

    let sunInt = 1.95;
    let sunCol = new THREE.Color('#fff1d8');
    let sunPos = new THREE.Vector3(-5.6, 3.2, 0.55);
    let hemiInt = 0.56;
    let skyCol = new THREE.Color('#e4edf4');
    let envInt = 0.30;
    let exposure = 0.94;
    let clockSpotInt = 1.55;

    if (sunProgress !== null) {
      const t = Math.max(0, Math.min(1, sunProgress));
      const nightC = new THREE.Color('#4d6091');
      const pinkC = new THREE.Color('#eba992');
      const goldC = new THREE.Color('#ffe8bc');
      sunCol = t < 0.55 ? nightC.clone().lerp(pinkC, t / 0.55) : pinkC.clone().lerp(goldC, (t - 0.55) / 0.45);
      sunInt = (0.3 + Math.pow(t, 1.1) * 1.75) * curtainFactor;
      hemiInt = 0.24 + t * 0.34;
      envInt = 0.12 + t * 0.20;
      exposure = 0.66 + t * 0.28;
    } else if (timePhase === 'night') {
      sunCol.set('#647ab3');
      sunInt = 0.36 * curtainFactor;
      hemiInt = 0.24;
      skyCol.set('#3d4666');
      envInt = 0.12;
      exposure = 0.70;
      clockSpotInt = 1.75;
    } else if (timePhase === 'early_morning') {
      sunCol.set('#bfd4f2');
      sunInt = 1.25 * weatherScale * curtainFactor;
      hemiInt = 0.46;
      exposure = 0.86;
    } else if (timePhase === 'evening') {
      sunCol.set('#f6b785');
      sunPos.set(-6.0, 2.1, 0.8);
      sunInt = 1.65 * weatherScale * curtainFactor;
      hemiInt = 0.48;
      exposure = 0.90;
    } else if (timePhase === 'afternoon') {
      sunCol.set('#fff9ef');
      sunPos.set(-5.2, 4.2, 0.35);
      sunInt = 2.05 * weatherScale * curtainFactor;
      hemiInt = 0.60;
      exposure = 0.96;
    } else {
      sunCol.set(weather === 'rainy' ? '#c2cfde' : '#ffeed2');
      sunInt = 1.95 * weatherScale * curtainFactor;
      hemiInt = 0.56 * (0.7 + 0.3 * weatherScale);
      exposure = weather === 'sunny' ? 0.94 : 0.86;
    }

    sunLight.color.copy(sunCol);
    sunLight.intensity = sunInt;
    sunLight.position.copy(sunPos);
    hemiLight.color.copy(skyCol);
    hemiLight.intensity = hemiInt;
    windowBounceLight.color.copy(sunCol);
    windowBounceLight.intensity = sunInt * 0.38;
    clockSpot.intensity = clockSpotInt;
    scene.environmentIntensity = envInt;
    renderer.toneMappingExposure = exposure;
  }

  function applyCustomization({ bedDesign, wallpaperColor, blanketColor, curtainColor }) {
    if (wallpaperColor) wallMat.color.set(wallpaperColor);
    if (curtainColor) {
      curtainMat.color.set(curtainColor);
      curtainMat.needsUpdate = true;
    }

    const design = bedDesign || stateRefs.curDesign;
    const bColor = blanketColor || stateRefs.curBlanketColor;
    stateRefs.curDesign = design;
    stateRefs.curBlanketColor = bColor;

    const baseSet = design === 'cow' ? cowTex : shinTriTex;
    pillowMat.map = baseSet.pillowMap;
    pillowMat.needsUpdate = true;

    if (!bColor || bColor === 'original') {
      duvetMat.map = baseSet.duvetMap;
      duvetMat.color.set('#ffffff');
    } else {
      duvetMat.map = null;
      duvetMat.color.set(bColor);
    }
    duvetMat.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // Toy Box & Character Sequence Public Controllers (Single Conflict-Free Machine)
  // -------------------------------------------------------------------------
  function countSpilledToys() {
    return stateRefs.toys.filter((t) => t.state === 'spilled' || t.state === 'airborne').length;
  }

  function spillToyBox() {
    if (stateRefs.toys.length === 0) return;
    if (stateRefs.toysSpilled) return;

    stateRefs.toysSpilled = true;
    stateRefs.toyBoxTipAnim = 1.0;

    // Scatter targets fanned cleanly across open front floor around Toy Box
    const targets = [
      new THREE.Vector3(0.68, 0.0, 0.65),
      new THREE.Vector3(1.06, 0.0, 0.96),
      new THREE.Vector3(1.52, 0.0, 1.04),
      new THREE.Vector3(1.94, 0.0, 0.80),
      new THREE.Vector3(0.88, 0.0, 0.28),
      new THREE.Vector3(1.88, 0.0, 0.16),
    ];

    stateRefs.toys.forEach((toy, idx) => {
      toy.state = 'airborne';
      toy.bounceCount = 0;
      const dest = targets[idx % targets.length];
      const flightT = 0.72 + idx * 0.05;
      toy.vel.set(
        (dest.x - toy.mesh.position.x) / flightT,
        2.35 + (idx % 3) * 0.42,
        (dest.z - toy.mesh.position.z) / flightT
      );
      toy.rotVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
    });

    if (callbacks.onToyBoxSpill) callbacks.onToyBoxSpill(stateRefs.toys.length);

    // Misae comes in through the door if she isn't already busy in an alarm sequence
    window.setTimeout(() => {
      if (stateRefs.toysSpilled && stateRefs.misaeMode === 'hidden') {
        startMessScoldSequence();
      }
    }, 520);
  }

  function returnToyToBox(toyRecord) {
    if (!toyRecord || toyRecord.state === 'in_box' || toyRecord.state === 'returning') return;
    toyRecord.state = 'returning';
    toyRecord.targetReturnStart = toyRecord.mesh.position.clone();
    toyRecord.returnT = 0;
    if (callbacks.onToyReturned) callbacks.onToyReturned(countSpilledToys());

    // Check right away whether any spilled/airborne toys remain!
    if (countSpilledToys() === 0) {
      stateRefs.toysSpilled = false;
      if (callbacks.onAllToysCleaned) callbacks.onAllToysCleaned();
      if (stateRefs.misaeMode === 'mess_scold' || stateRefs.misaeMode === 'mess_enter') {
        stateRefs.misaeMode = 'mess_happy';
        stateRefs.misaeModeTimer = 0;
        setMisaeMood('happy');
        momDramaLight.intensity = 0;
        spawnWakeCelebrationSparkles(stateRefs.misaeGroup.position.x, stateRefs.misaeGroup.position.z, 16);
      }
    }
  }

  function startAlarmSequence() {
    if (!stateRefs.misaeGroup || !stateRefs.shinGroup) return;
    // Do not overlap with another Misae entry — override cleanly!
    stateRefs.shinGroup.visible = true;
    stateRefs.shinGroup.position.set(-0.08, 0.0, 0.35);
    stateRefs.shinMode = 'alarm_run';
    stateRefs.shinPhase = 0.0;

    if (stateRefs.misaeMode === 'hidden' || stateRefs.misaeMode === 'leave_exit') {
      stateRefs.misaeGroup.visible = true;
      stateRefs.misaeGroup.position.set(DOOR_POS.x + 0.74, 0.0, DOOR_POS.z);
      stateRefs.misaeGroup.rotation.y = -Math.PI * 0.5;
      setMisaeMood('angry');
      setDoorOpen(true);
      stateRefs.misaeMode = 'alarm_enter';
      stateRefs.misaeModeTimer = 0;
      stateRefs.misaeWalkDoorHandled = false;
      if (callbacks.onMomStateChange) callbacks.onMomStateChange('alarm_enter');
    } else {
      setMisaeMood('angry');
      stateRefs.misaeMode = 'alarm_chase';
      stateRefs.misaeModeTimer = 0;
      if (callbacks.onMomStateChange) callbacks.onMomStateChange('alarm_chase');
    }
  }

  function pauseForSnooze() {
    if (stateRefs.shinMode === 'alarm_run') {
      stateRefs.shinMode = 'return_bed';
      stateRefs.shinPhase = 0;
    }
    if (stateRefs.misaeMode === 'alarm_enter' || stateRefs.misaeMode === 'alarm_chase') {
      if (stateRefs.toysSpilled) {
        stateRefs.misaeMode = 'mess_scold';
        stateRefs.misaeModeTimer = 0;
      } else {
        startMisaeLeaving();
      }
    }
  }

  function startMessScoldSequence() {
    if (!stateRefs.misaeGroup) return;
    if (stateRefs.misaeMode !== 'hidden' && stateRefs.misaeMode !== 'leave_exit') return;
    stateRefs.misaeGroup.visible = true;
    stateRefs.misaeGroup.position.set(DOOR_POS.x + 0.74, 0.0, DOOR_POS.z);
    stateRefs.misaeGroup.rotation.y = -Math.PI * 0.5;
    setMisaeMood('angry');
    setDoorOpen(true);
    stateRefs.misaeMode = 'mess_enter';
    stateRefs.misaeModeTimer = 0;
    stateRefs.misaeWalkDoorHandled = false;
    stateRefs.misaeFireCooldown = 0.6;
    if (callbacks.onMomStateChange) callbacks.onMomStateChange('mess_enter');
  }

  function startMisaeLeaving() {
    if (!stateRefs.misaeGroup || stateRefs.misaeMode === 'hidden') return;
    momDramaLight.intensity = 0;
    stateRefs.misaeMode = 'leave_walk';
    stateRefs.misaeModeTimer = 0;
    stateRefs.misaeWalkDoorHandled = false;
    if (callbacks.onMomStateChange) callbacks.onMomStateChange('leave_walk');
  }

  function triggerWakeCelebration() {
    spawnWakeCelebrationSparkles(0.0, 0.72, 32);
    if (stateRefs.shiroGroup) {
      stateRefs.shiroState = 'follow';
      stateRefs.shiroWagTimer = 6.0;
      spawnShiroHearts(6);
    }

    if (stateRefs.misaeGroup && stateRefs.shinGroup && stateRefs.misaeMode !== 'hidden') {
      stateRefs.shinGroup.visible = true;
      stateRefs.misaeGroup.visible = true;
      setMisaeMood('happy');
      momDramaLight.intensity = 0;
      stateRefs.misaeMode = 'celebrate_move';
      stateRefs.misaeModeTimer = 0;
      stateRefs.shinMode = 'celebrate_move';
      if (callbacks.onMomStateChange) callbacks.onMomStateChange('celebrate');
    } else if (stateRefs.shinGroup && stateRefs.shinGroup.visible) {
      stateRefs.shinMode = 'return_bed';
    }
  }

  function triggerShiroDoubleClick() {
    if (!stateRefs.shiroGroup) return;
    if (stateRefs.shiroState === 'sleeping' || stateRefs.shiroState === 'returning') {
      stateRefs.shiroState = 'emerging';
      stateRefs.shiroEmergeTimer = 0;
      stateRefs.shiroWagTimer = 999;
      stateRefs.shiroTargetPos.set(-1.12, 0.0, 0.34);
      spawnShiroHearts(8);
      if (callbacks.onShiroAction) callbacks.onShiroAction('emerge');
    } else {
      stateRefs.shiroState = 'returning';
      stateRefs.shiroWagTimer = 1.6;
      stateRefs.shiroTargetPos.copy(SHIRO_HOME_POS);
      if (callbacks.onShiroAction) callbacks.onShiroAction('sleep');
    }
  }

  // -------------------------------------------------------------------------
  // Raycasting: Blankets, Pillows, Toys Drag/Drop & Double-Click Shiro
  // -------------------------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let pointerDownPos = null;
  let draggingBlanket = false;
  let draggingPillow = null;
  let draggingToy = null;
  let dragStartX = 0;
  let dragStartY = 0;

  function pickInteract(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  function projectToPlane(clientX, clientY, plane) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    return raycaster.ray.intersectPlane(plane, tmpPlaneHit);
  }

  function canDismissAlarmViaBlanket() {
    return stateRefs.isRinging || stateRefs.isSnoozed;
  }

  canvas.addEventListener('dblclick', (e) => {
    const hit = pickInteract(e.clientX, e.clientY);
    if (!hit) return;
    const type = hit.userData.interact;
    if (type === 'shiro' || type === 'underbed') {
      e.preventDefault();
      e.stopPropagation();
      pointerDownPos = null;
      triggerShiroDoubleClick();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (draggingToy) {
      if (projectToPlane(e.clientX, e.clientY, toyDragPlane)) {
        const clamped = clampToBedroomFloor(tmpPlaneHit.x, tmpPlaneHit.z, 0.10);
        draggingToy.mesh.position.set(clamped.x, 0.18, clamped.z);
        if (Math.hypot(clamped.x - TOYBOX_POS.x, clamped.z - TOYBOX_POS.z) < 0.42) {
          const placed = draggingToy;
          draggingToy = null;
          controls.enabled = true;
          canvas.style.cursor = 'grab';
          returnToyToBox(placed);
        }
      }
      return;
    }

    if (draggingBlanket) {
      const dy = e.clientY - dragStartY;
      const dx = e.clientX - dragStartX;
      if (canDismissAlarmViaBlanket()) {
        const progress = Math.max(0, Math.min(1.0, dy / 150));
        stateRefs.blanketPullTarget = progress;
        if (callbacks.onBlanketDrag) callbacks.onBlanketDrag(progress, true);
      } else {
        stateRefs.blanketPullTarget = Math.max(-0.08, Math.min(0.32, dy / 220));
        stateRefs.blanketShiftXTarget = Math.max(-0.08, Math.min(0.08, dx / 450));
      }
      return;
    }

    if (draggingPillow) {
      const dy = Math.max(-0.04, Math.min(0.06, (e.clientY - dragStartY) / 1400));
      const dx = Math.max(-0.06, Math.min(0.06, (e.clientX - dragStartX) / 1400));
      const targetVec = draggingPillow === 'pillow-left' ? stateRefs.pillowLeftTargetOffset : stateRefs.pillowRightTargetOffset;
      targetVec.set(dx, 0, dy);
      return;
    }

    // Update Shiro cursor-follow target on floor whenever he is awake & following!
    if (stateRefs.shiroState === 'follow' && projectToPlane(e.clientX, e.clientY, floorPlane)) {
      const clamped = clampToBedroomFloor(tmpPlaneHit.x, tmpPlaneHit.z, 0.14, true);
      stateRefs.shiroTargetPos.set(clamped.x, 0.0, clamped.z);
    }

    const hit = pickInteract(e.clientX, e.clientY);
    const type = hit ? hit.userData.interact : null;
    if (type === 'toy' && hit.userData.toyRecord?.state === 'in_box') {
      canvas.style.cursor = 'pointer';
      if (callbacks.onHoverObject) callbacks.onHoverObject('toybox');
    } else {
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      if (callbacks.onHoverObject) callbacks.onHoverObject(type);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    const hit = pickInteract(e.clientX, e.clientY);
    if (!hit) return;
    const type = hit.userData.interact;

    if (type === 'toy' && hit.userData.toyRecord && (hit.userData.toyRecord.state === 'spilled' || hit.userData.toyRecord.state === 'airborne')) {
      draggingToy = hit.userData.toyRecord;
      draggingToy.state = 'dragging';
      draggingToy.mesh.position.y = 0.18;
      controls.enabled = false;
      canvas.style.cursor = 'grabbing';
      if (callbacks.onToyPickup) callbacks.onToyPickup();
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    } else if (type === 'blanket') {
      draggingBlanket = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      controls.enabled = false;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    } else if (type === 'pillow-left' || type === 'pillow-right') {
      draggingPillow = type;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      controls.enabled = false;
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
  });

  function finishPointer(e) {
    if (draggingToy) {
      const t = draggingToy;
      draggingToy = null;
      controls.enabled = true;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
      const moved = pointerDownPos ? Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) : 0;
      pointerDownPos = null;
      const distBox = Math.hypot(t.mesh.position.x - TOYBOX_POS.x, t.mesh.position.z - TOYBOX_POS.z);
      if (moved <= 8 || distBox < 0.72) {
        returnToyToBox(t);
      } else {
        t.state = 'spilled';
        t.mesh.position.y = 0.02;
      }
      return;
    }

    if (draggingBlanket) {
      draggingBlanket = false;
      controls.enabled = true;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch {}

      if (canDismissAlarmViaBlanket()) {
        if (stateRefs.blanketPullTarget >= 0.78) {
          stateRefs.blanketPullTarget = 1.0;
          if (callbacks.onBlanketDismiss) callbacks.onBlanketDismiss();
        } else {
          stateRefs.blanketPullTarget = 0.0;
          if (callbacks.onBlanketDrag) callbacks.onBlanketDrag(0, true);
        }
      } else {
        stateRefs.blanketPullTarget = 0.0;
        stateRefs.blanketShiftXTarget = 0.0;
      }
      pointerDownPos = null;
      return;
    }

    if (draggingPillow) {
      const pType = draggingPillow;
      draggingPillow = null;
      controls.enabled = true;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
      stateRefs.pillowLeftTargetOffset.set(0, 0, 0);
      stateRefs.pillowRightTargetOffset.set(0, 0, 0);

      const moved = pointerDownPos ? Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) : 0;
      pointerDownPos = null;
      if (moved <= 6 && callbacks.onObjectClick) {
        callbacks.onObjectClick(pType);
      }
      return;
    }

    if (!pointerDownPos) return;
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (moved > 6) return;

    const hit = pickInteract(e.clientX, e.clientY);
    if (!hit) return;
    const type = hit.userData.interact;
    if (type === 'blanket' && canDismissAlarmViaBlanket()) return;
    if (type === 'shiro' || type === 'underbed') {
      // Single-click just wags/barks softly (double-click handles emerge & sleep without accidental triggers!)
      stateRefs.shiroWagTimer = 1.8;
      if (callbacks.onShiroAction) callbacks.onShiroAction('pet');
      return;
    }
    if (type === 'toybox' || (type === 'toy' && hit.userData.toyRecord?.state === 'in_box')) {
      spillToyBox();
      return;
    }
    if (type === 'door') {
      setDoorOpen(stateRefs.doorTargetOpen < 0.5);
      return;
    }

    if (type === 'clock-button' && stateRefs.clockButton) {
      stateRefs.clockButton.position.y = -0.005;
      window.setTimeout(() => {
        if (stateRefs.clockButton) stateRefs.clockButton.position.y = 0;
      }, 150);
    }
    if (callbacks.onObjectClick) callbacks.onObjectClick(type);
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  // -------------------------------------------------------------------------
  // Public Scene Animation Controls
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

  function setDrawerOpen(open) {
    stateRefs.upperDrawerTarget = open ? 1.0 : 0.0;
  }

  function setLowerDrawerOpen(open) {
    stateRefs.lowerDrawerTarget = open ? 1.0 : 0.0;
  }

  function triggerWallArtSurprise(show = true) {
    stateRefs.wallArtSurprise = show;
    stateRefs.wallArtSwing = show ? 1.0 : 0.0;
    artPrintMat.map = show ? wallSurpriseTex : fishArtTex;
    artPrintMat.needsUpdate = true;
  }

  function updateClockHands(dateObj) {
    if (!stateRefs.hourHand || !stateRefs.minHand || !stateRefs.secHand) return;
    const s = dateObj.getSeconds();
    const m = dateObj.getMinutes() + s / 60;
    const h = (dateObj.getHours() % 12) + m / 60;
    stateRefs.hourHand.rotation.z = -(h / 12) * Math.PI * 2;
    stateRefs.minHand.rotation.z = -(m / 60) * Math.PI * 2;
    stateRefs.secHand.rotation.z = -(s / 60) * Math.PI * 2;
  }

  function setBlanketState({ pull = 0, snoozeLevel = 0, ringing = false, snoozed = false }) {
    stateRefs.blanketPullTarget = pull;
    stateRefs.snoozeLevel = snoozeLevel;
    stateRefs.isRinging = ringing;
    stateRefs.isSnoozed = snoozed;
  }

  // -------------------------------------------------------------------------
  // Main Animation Loop
  // -------------------------------------------------------------------------
  let lastTime = performance.now();

  function moveTowards(obj, tx, tz, speed, dt) {
    const dx = tx - obj.position.x;
    const dz = tz - obj.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.025) {
      const targetRot = Math.atan2(dx, dz);
      let diff = targetRot - obj.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      obj.rotation.y += diff * Math.min(1, dt * 10);
      const step = Math.min(dist, speed * dt);
      obj.position.x += (dx / dist) * step;
      obj.position.z += (dz / dist) * step;
    }
    return dist;
  }

  function animateWalkLimbs(rig, phase, amplitude = 0.65, clapMix = 0) {
    if (!rig) return;
    if (clapMix > 0.01) {
      // Cheerful side-to-side clapping!
      const clapSwing = 0.15 + Math.abs(Math.sin(phase * 1.4)) * 0.42;
      rig.legL.rotation.x *= 0.8;
      rig.legR.rotation.x *= 0.8;
      rig.armL.rotation.x = -1.15;
      rig.armR.rotation.x = -1.15;
      rig.armL.rotation.z = clapSwing;
      rig.armR.rotation.z = -clapSwing;
      rig.armL.rotation.y = -0.35;
      rig.armR.rotation.y = 0.35;
      rig.head.rotation.z = Math.sin(phase * 0.7) * 0.14;
      rig.head.rotation.x = Math.sin(phase * 1.4) * 0.08;
    } else {
      const s = Math.sin(phase);
      rig.legL.rotation.x = s * amplitude;
      rig.legR.rotation.x = -s * amplitude;
      rig.armL.rotation.x = -s * amplitude * 1.05;
      rig.armR.rotation.x = s * amplitude * 1.05;
      rig.armL.rotation.z = 0.12;
      rig.armR.rotation.z = -0.12;
      rig.armL.rotation.y = 0;
      rig.armR.rotation.y = 0;
      rig.head.rotation.z = Math.sin(phase * 0.5) * 0.06;
    }
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (stateRefs.cameraTween) {
      const tw = stateRefs.cameraTween;
      tw.t = Math.min(1, tw.t + dt * 1.8);
      const ease = 1 - Math.pow(1 - tw.t, 3);
      camera.position.lerpVectors(tw.startPos, tw.endPos, ease);
      controls.target.lerpVectors(tw.startTarget, tw.endTarget, ease);
      if (tw.t >= 1) stateRefs.cameraTween = null;
    }

    controls.update();
    camera.position.x = Math.max(-1.62, Math.min(2.65, camera.position.x));
    camera.position.y = Math.max(0.22, Math.min(2.72, camera.position.y));
    camera.position.z = Math.max(-1.82, Math.min(2.78, camera.position.z));

    // Door smooth hinge swing (+Y swings cleanly outward into hallway!)
    stateRefs.doorCurrentOpen += (stateRefs.doorTargetOpen - stateRefs.doorCurrentOpen) * Math.min(1, dt * 5.2);
    if (stateRefs.doorPivot) {
      stateRefs.doorPivot.rotation.y = stateRefs.doorCurrentOpen * 1.38;
    }

    // Curtains
    stateRefs.curtainCurrentOpen += (stateRefs.curtainTargetOpen - stateRefs.curtainCurrentOpen) * Math.min(1, dt * 4.5);
    if (stateRefs.curtainLeft && stateRefs.curtainRight) {
      const open = stateRefs.curtainCurrentOpen;
      const sx = 1.02 - open * 0.56;
      stateRefs.curtainLeft.scale.x = sx;
      stateRefs.curtainRight.scale.x = sx;
      stateRefs.curtainLeft.position.z = -1.16 - open * 0.30;
      stateRefs.curtainRight.position.z = -0.14 + open * 0.30;
    }

    // Independent Upper & Lower Drawers
    stateRefs.upperDrawerCurrent += (stateRefs.upperDrawerTarget - stateRefs.upperDrawerCurrent) * Math.min(1, dt * 6.5);
    if (stateRefs.upperDrawerGroup) stateRefs.upperDrawerGroup.position.z = stateRefs.upperDrawerCurrent * 0.21;

    stateRefs.lowerDrawerCurrent += (stateRefs.lowerDrawerTarget - stateRefs.lowerDrawerCurrent) * Math.min(1, dt * 6.5);
    if (stateRefs.lowerDrawerGroup) stateRefs.lowerDrawerGroup.position.z = stateRefs.lowerDrawerCurrent * 0.22;

    // Toy Box Tipping Animation & Toy Scatter/Bounce/Return Physics
    if (stateRefs.toyBoxTipAnim > 0) {
      stateRefs.toyBoxTipAnim = Math.max(0, stateRefs.toyBoxTipAnim - dt * 1.4);
      if (stateRefs.toyBoxGroup) {
        const w = Math.sin(stateRefs.toyBoxTipAnim * Math.PI);
        stateRefs.toyBoxGroup.rotation.z = w * 0.36;
        stateRefs.toyBoxGroup.rotation.x = w * 0.20;
      }
    } else if (stateRefs.toyBoxGroup) {
      stateRefs.toyBoxGroup.rotation.z *= 0.85;
      stateRefs.toyBoxGroup.rotation.x *= 0.85;
    }

    stateRefs.toys.forEach((toy) => {
      if (toy.state === 'airborne') {
        toy.vel.y -= 9.8 * dt;
        toy.mesh.position.addScaledVector(toy.vel, dt);
        toy.mesh.rotation.x += toy.rotVel.x * dt;
        toy.mesh.rotation.y += toy.rotVel.y * dt;
        toy.mesh.rotation.z += toy.rotVel.z * dt;
        const clamped = clampToBedroomFloor(toy.mesh.position.x, toy.mesh.position.z, 0.08);
        toy.mesh.position.x = clamped.x;
        toy.mesh.position.z = clamped.z;
        if (toy.mesh.position.y <= 0.02) {
          toy.mesh.position.y = 0.02;
          toy.bounceCount += 1;
          if (toy.bounceCount <= 2) {
            toy.vel.y = Math.abs(toy.vel.y) * 0.42;
            toy.vel.x *= 0.48;
            toy.vel.z *= 0.48;
            if (callbacks.onToyBounce) callbacks.onToyBounce();
          } else {
            toy.state = 'spilled';
            toy.vel.set(0, 0, 0);
            toy.mesh.rotation.x *= 0.2;
            toy.mesh.rotation.z *= 0.2;
          }
        }
      } else if (toy.state === 'returning' && toy.targetReturnStart) {
        toy.returnT = Math.min(1, toy.returnT + dt * 2.4);
        const ease = 1 - Math.pow(1 - toy.returnT, 3);
        toy.mesh.position.lerpVectors(toy.targetReturnStart, toy.homePos, ease);
        toy.mesh.position.y += Math.sin(toy.returnT * Math.PI) * 0.34;
        toy.mesh.rotation.x *= 0.82;
        toy.mesh.rotation.z *= 0.82;
        toy.mesh.rotation.y += (toy.homeRotY - toy.mesh.rotation.y) * 0.2;
        if (toy.returnT >= 1) {
          toy.state = 'in_box';
          toy.mesh.position.copy(toy.homePos);
          toy.mesh.rotation.set(0, toy.homeRotY, 0);
        }
      }
    });

    // Shiro Animations (Sleeping under bed <-> Double-click emerge & cursor follow!)
    if (stateRefs.shiroGroup) {
      const shiro = stateRefs.shiroGroup;
      if (stateRefs.shiroState === 'emerging') {
        stateRefs.shiroEmergeTimer += dt;
        const d = moveTowards(shiro, stateRefs.shiroTargetPos.x, stateRefs.shiroTargetPos.z, 1.55, dt);
        shiro.position.y = Math.abs(Math.sin(now * 0.018)) * 0.045;
        underBedLight.intensity += (0.8 - underBedLight.intensity) * Math.min(1, dt * 4);
        if (d < 0.08 || stateRefs.shiroEmergeTimer > 0.75) {
          stateRefs.shiroState = 'follow';
        }
      } else if (stateRefs.shiroState === 'follow') {
        underBedLight.intensity += (0.0 - underBedLight.intensity) * Math.min(1, dt * 4);
        const dx = stateRefs.shiroTargetPos.x - shiro.position.x;
        const dz = stateRefs.shiroTargetPos.z - shiro.position.z;
        const dist = Math.hypot(dx, dz);
        const lookAng = Math.atan2(dx, dz);
        let diff = lookAng - shiro.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        shiro.rotation.y += diff * Math.min(1, dt * 8.5);
        if (dist > 0.16) {
          const step = Math.min(dist - 0.14, 1.45 * dt);
          shiro.position.x += (dx / dist) * step;
          shiro.position.z += (dz / dist) * step;
          shiro.position.y = Math.abs(Math.sin(now * 0.017)) * 0.028;
          if (now - stateRefs.shiroLastStepTime > 260 && callbacks.onShiroAction) {
            stateRefs.shiroLastStepTime = now;
            callbacks.onShiroAction('step');
          }
        } else {
          shiro.position.y = Math.abs(Math.sin(now * 0.005)) * 0.008;
        }
        if (stateRefs.shiroHead) {
          stateRefs.shiroHead.rotation.y = Math.max(-0.45, Math.min(0.45, diff * 0.6));
          stateRefs.shiroHead.rotation.x = -0.08;
        }
      } else if (stateRefs.shiroState === 'returning') {
        const d = moveTowards(shiro, SHIRO_HOME_POS.x, SHIRO_HOME_POS.z, 1.35, dt);
        shiro.position.y = Math.abs(Math.sin(now * 0.014)) * 0.022;
        underBedLight.intensity += (0.9 - underBedLight.intensity) * Math.min(1, dt * 4);
        if (d < 0.06) {
          stateRefs.shiroState = 'sleeping';
          shiro.position.copy(SHIRO_HOME_POS);
        }
      } else {
        // Resting cozily under bed
        shiro.position.lerp(SHIRO_HOME_POS, Math.min(1, dt * 5));
        shiro.rotation.y += (0.56 - shiro.rotation.y) * Math.min(1, dt * 4);
        underBedLight.intensity += (0.0 - underBedLight.intensity) * Math.min(1, dt * 4);
        if (stateRefs.shiroHead) {
          stateRefs.shiroHead.rotation.y *= 0.85;
          stateRefs.shiroHead.rotation.x = 0.06;
        }
      }

      if (stateRefs.shiroWagTimer > 0 || stateRefs.shiroState === 'follow') {
        if (stateRefs.shiroWagTimer < 900) stateRefs.shiroWagTimer = Math.max(0, stateRefs.shiroWagTimer - dt);
        if (stateRefs.shiroTail) stateRefs.shiroTail.rotation.y = Math.sin(now * 0.024) * 0.55;
        if (stateRefs.shiroHead && stateRefs.shiroState !== 'follow') {
          stateRefs.shiroHead.rotation.z = Math.sin(now * 0.010) * 0.14;
        }
      } else {
        if (stateRefs.shiroTail) stateRefs.shiroTail.rotation.y *= 0.85;
        if (stateRefs.shiroHead) stateRefs.shiroHead.rotation.z *= 0.85;
      }
    }

    // -----------------------------------------------------------------------
    // Shin Nohara & Misae Nohara Synchronized Animation Machine
    // -----------------------------------------------------------------------
    if (stateRefs.shinGroup && stateRefs.shinGroup.visible) {
      const shin = stateRefs.shinGroup;
      stateRefs.shinPhase += dt * 11.5;

      if (stateRefs.shinMode === 'alarm_run') {
        // Energetic panic figure-8 loop in front of the bed!
        const loopT = now * 0.0024;
        const tx = 0.10 + Math.sin(loopT) * 1.15;
        const tz = 0.78 + Math.sin(loopT * 2.0) * 0.42;
        const clamped = clampToBedroomFloor(tx, tz, 0.22, true);
        moveTowards(shin, clamped.x, clamped.z, 2.35, dt);
        shin.position.y = Math.abs(Math.sin(stateRefs.shinPhase)) * 0.05;
        animateWalkLimbs(stateRefs.shinRig, stateRefs.shinPhase, 0.78, 0);
        stateRefs.shinStepCooldown -= dt;
        if (stateRefs.shinStepCooldown <= 0) {
          stateRefs.shinStepCooldown = 0.24;
          if (callbacks.onFootstep) callbacks.onFootstep(false);
        }
      } else if (stateRefs.shinMode === 'celebrate_move') {
        const d = moveTowards(shin, -0.22, 0.78, 2.0, dt);
        shin.position.y = Math.abs(Math.sin(stateRefs.shinPhase)) * 0.03;
        animateWalkLimbs(stateRefs.shinRig, stateRefs.shinPhase, 0.55, 0);
        if (d < 0.06) {
          shin.rotation.y = 0.28;
          stateRefs.shinMode = 'celebrate_clap';
        }
      } else if (stateRefs.shinMode === 'celebrate_clap') {
        shin.rotation.y += (0.28 - shin.rotation.y) * Math.min(1, dt * 8);
        shin.position.y = Math.abs(Math.sin(now * 0.011)) * 0.045;
        animateWalkLimbs(stateRefs.shinRig, now * 0.014, 0, 1);
      } else if (stateRefs.shinMode === 'return_bed') {
        const d = moveTowards(shin, -0.05, 0.28, 1.8, dt);
        shin.position.y = Math.abs(Math.sin(stateRefs.shinPhase)) * 0.04;
        animateWalkLimbs(stateRefs.shinRig, stateRefs.shinPhase, 0.5, 0);
        if (d < 0.08) {
          shin.visible = false;
          stateRefs.shinMode = 'hidden';
        }
      }
    }

    if (stateRefs.misaeGroup && stateRefs.misaeMode !== 'hidden') {
      const misae = stateRefs.misaeGroup;
      stateRefs.misaeModeTimer += dt;
      const stridePhase = now * 0.013;

      if (stateRefs.misaeMode === 'alarm_enter') {
        const d = moveTowards(misae, 1.98, -1.25, 1.95, dt);
        misae.position.y = Math.abs(Math.sin(stridePhase)) * 0.035;
        animateWalkLimbs(stateRefs.misaeRig, stridePhase, 0.65, 0);
        stateRefs.misaeStepCooldown -= dt;
        if (stateRefs.misaeStepCooldown <= 0) {
          stateRefs.misaeStepCooldown = 0.28;
          if (callbacks.onFootstep) callbacks.onFootstep(true);
        }
        if (misae.position.x < RIGHT_WALL_X - 0.35 && !stateRefs.misaeWalkDoorHandled) {
          stateRefs.misaeWalkDoorHandled = true;
          setDoorOpen(false); // Right-wall door swings shut naturally behind her!
        }
        if (d < 0.14 || stateRefs.misaeModeTimer > 1.8) {
          stateRefs.misaeMode = 'alarm_chase';
          stateRefs.misaeModeTimer = 0;
          if (callbacks.onMomStateChange) callbacks.onMomStateChange('alarm_chase');
        }
      } else if (stateRefs.misaeMode === 'alarm_chase') {
        // Chaotic energetic pursuit lagging slightly behind Shin!
        const lagT = now * 0.0024 - 0.55;
        const tx = 0.10 + Math.sin(lagT) * 1.15;
        const tz = 0.78 + Math.sin(lagT * 2.0) * 0.42;
        const clamped = clampToBedroomFloor(tx, tz, 0.25, true);
        moveTowards(misae, clamped.x, clamped.z, 2.25, dt);
        misae.position.y = Math.abs(Math.sin(stridePhase)) * 0.04;
        animateWalkLimbs(stateRefs.misaeRig, stridePhase, 0.75, 0);
        // Comedic angry arm shaking
        if (stateRefs.misaeRig) {
          stateRefs.misaeRig.armR.rotation.x = -1.6 + Math.sin(now * 0.025) * 0.45;
        }
        momDramaLight.intensity = 1.6 + Math.sin(now * 0.02) * 0.6;
        momDramaLight.position.set(misae.position.x, 1.35, misae.position.z);
        stateRefs.misaeStepCooldown -= dt;
        if (stateRefs.misaeStepCooldown <= 0) {
          stateRefs.misaeStepCooldown = 0.26;
          if (callbacks.onFootstep) callbacks.onFootstep(true);
        }
      } else if (stateRefs.misaeMode === 'celebrate_move') {
        const d = moveTowards(misae, 0.26, 0.78, 2.1, dt);
        misae.position.y = Math.abs(Math.sin(stridePhase)) * 0.03;
        animateWalkLimbs(stateRefs.misaeRig, stridePhase, 0.55, 0);
        if (d < 0.08 || stateRefs.misaeModeTimer > 1.8) {
          misae.rotation.y = -0.28;
          stateRefs.misaeMode = 'celebrate_clap';
          stateRefs.misaeModeTimer = 0;
          stateRefs.misaeClapCooldown = 0.0;
        }
      } else if (stateRefs.misaeMode === 'celebrate_clap') {
        misae.rotation.y += (-0.28 - misae.rotation.y) * Math.min(1, dt * 8);
        misae.position.y = Math.abs(Math.sin(now * 0.011)) * 0.035;
        animateWalkLimbs(stateRefs.misaeRig, now * 0.014, 0, 1);
        stateRefs.misaeClapCooldown -= dt;
        if (stateRefs.misaeClapCooldown <= 0) {
          stateRefs.misaeClapCooldown = 0.34;
          if (callbacks.onClap) callbacks.onClap();
        }
        if (stateRefs.misaeModeTimer > 3.0) {
          if (stateRefs.shinGroup && stateRefs.shinGroup.visible) stateRefs.shinMode = 'return_bed';
          if (stateRefs.toysSpilled) {
            setMisaeMood('angry');
            stateRefs.misaeMode = 'mess_scold';
            stateRefs.misaeModeTimer = 0;
          } else {
            startMisaeLeaving();
          }
        }
      } else if (stateRefs.misaeMode === 'mess_enter') {
        const d = moveTowards(misae, 1.86, -0.35, 1.95, dt);
        misae.position.y = Math.abs(Math.sin(stridePhase)) * 0.035;
        animateWalkLimbs(stateRefs.misaeRig, stridePhase, 0.65, 0);
        stateRefs.misaeStepCooldown -= dt;
        if (stateRefs.misaeStepCooldown <= 0) {
          stateRefs.misaeStepCooldown = 0.28;
          if (callbacks.onFootstep) callbacks.onFootstep(true);
        }
        if (misae.position.x < RIGHT_WALL_X - 0.35 && !stateRefs.misaeWalkDoorHandled) {
          stateRefs.misaeWalkDoorHandled = true;
          setDoorOpen(false);
        }
        if (d < 0.14 || stateRefs.misaeModeTimer > 2.0) {
          stateRefs.misaeMode = 'mess_scold';
          stateRefs.misaeModeTimer = 0;
          stateRefs.misaeFireCooldown = 0.1;
          if (callbacks.onMomStateChange) callbacks.onMomStateChange('mess_scold');
        }
      } else if (stateRefs.misaeMode === 'mess_scold') {
        // Face spilled toys & shake fist angrily + breathe cartoon fire bursts!
        const dx = TOYBOX_POS.x - misae.position.x;
        const dz = TOYBOX_POS.z + 0.18 - misae.position.z;
        const aimAngle = Math.atan2(dx, dz);
        misae.rotation.y += (aimAngle - misae.rotation.y) * Math.min(1, dt * 8);
        misae.position.y = Math.abs(Math.sin(now * 0.015)) * 0.025;
        if (stateRefs.misaeRig) {
          stateRefs.misaeRig.legL.rotation.x *= 0.8;
          stateRefs.misaeRig.legR.rotation.x *= 0.8;
          stateRefs.misaeRig.armL.rotation.x = -0.65;
          stateRefs.misaeRig.armL.rotation.z = 0.35;
          stateRefs.misaeRig.armR.rotation.x = -1.75 + Math.sin(now * 0.022) * 0.42;
          stateRefs.misaeRig.head.rotation.z = Math.sin(now * 0.025) * 0.09;
        }
        momDramaLight.position.set(misae.position.x + Math.sin(misae.rotation.y) * 0.35, 1.32, misae.position.z + Math.cos(misae.rotation.y) * 0.35);
        momDramaLight.intensity = 2.6 + Math.sin(now * 0.03) * 1.0;

        stateRefs.misaeFireCooldown -= dt;
        if (stateRefs.misaeFireCooldown <= 0) {
          stateRefs.misaeFireCooldown = 0.14;
          const dir = new THREE.Vector3(Math.sin(misae.rotation.y), 0, Math.cos(misae.rotation.y));
          const mouthPos = new THREE.Vector3(misae.position.x, 1.28, misae.position.z).addScaledVector(dir, 0.16);
          spawnCartoonFireBurst(mouthPos, dir);
          if (Math.random() < 0.25 && callbacks.onFireBreath) callbacks.onFireBreath();
        }
      } else if (stateRefs.misaeMode === 'mess_happy') {
        misae.position.y = Math.abs(Math.sin(now * 0.010)) * 0.03;
        animateWalkLimbs(stateRefs.misaeRig, now * 0.012, 0, 1);
        if (stateRefs.misaeModeTimer > 1.2) {
          startMisaeLeaving();
        }
      } else if (stateRefs.misaeMode === 'leave_walk') {
        const d = moveTowards(misae, RIGHT_WALL_X - 0.48, DOOR_POS.z, 1.85, dt);
        misae.position.y = Math.abs(Math.sin(stridePhase)) * 0.032;
        animateWalkLimbs(stateRefs.misaeRig, stridePhase, 0.58, 0);
        stateRefs.misaeStepCooldown -= dt;
        if (stateRefs.misaeStepCooldown <= 0) {
          stateRefs.misaeStepCooldown = 0.30;
          if (callbacks.onFootstep) callbacks.onFootstep(true);
        }
        if (d < 0.72 && !stateRefs.misaeWalkDoorHandled) {
          stateRefs.misaeWalkDoorHandled = true;
          setDoorOpen(true); // Opens right-wall bedroom door to exit!
        }
        if (d < 0.10 || stateRefs.misaeModeTimer > 2.8) {
          stateRefs.misaeMode = 'leave_exit';
          stateRefs.misaeModeTimer = 0;
        }
      } else if (stateRefs.misaeMode === 'leave_exit') {
        const d = moveTowards(misae, RIGHT_WALL_X + 0.85, DOOR_POS.z, 1.75, dt);
        misae.position.y = Math.abs(Math.sin(stridePhase)) * 0.028;
        animateWalkLimbs(stateRefs.misaeRig, stridePhase, 0.52, 0);
        if (d < 0.12 || stateRefs.misaeModeTimer > 1.4) {
          setDoorOpen(false); // Right-wall door swings closed naturally behind her!
          misae.visible = false;
          stateRefs.misaeMode = 'hidden';
          momDramaLight.intensity = 0;
          if (callbacks.onMomStateChange) callbacks.onMomStateChange('hidden');
        }
      }
    }

    // Floating Hearts, Sparkles & Cartoon Fire Puffs
    for (let i = heartParticles.length - 1; i >= 0; i--) {
      const h = heartParticles[i];
      h.life += dt;
      h.mesh.position.y += h.vy * dt;
      h.mesh.rotation.y += dt * 1.8;
      const alpha = Math.max(0, 1 - h.life / h.maxLife);
      h.mesh.traverse((c) => { if (c.material) c.material.opacity = alpha; });
      if (h.life >= h.maxLife) {
        scene.remove(h.mesh);
        heartParticles.splice(i, 1);
      }
    }

    for (let i = sparkleParticles.length - 1; i >= 0; i--) {
      const s = sparkleParticles[i];
      s.life += dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.rotation.y += s.spin * dt;
      s.mesh.rotation.x += s.spin * 0.5 * dt;
      s.mesh.material.opacity = Math.max(0, 1 - s.life / s.maxLife);
      if (s.life >= s.maxLife) {
        scene.remove(s.mesh);
        sparkleParticles.splice(i, 1);
      }
    }

    for (let i = fireParticles.length - 1; i >= 0; i--) {
      const f = fireParticles[i];
      f.life += dt;
      f.mesh.position.x += f.vx * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      const sc = 0.8 + (f.life / f.maxLife) * 2.1;
      f.mesh.scale.setScalar(sc);
      f.mesh.material.opacity = Math.max(0, 1 - f.life / f.maxLife);
      if (f.life >= f.maxLife) {
        scene.remove(f.mesh);
        fireParticles.splice(i, 1);
      }
    }

    // Wall Art Playful Swing
    if (stateRefs.wallArtSwing > 0) {
      stateRefs.wallArtSwing = Math.max(0, stateRefs.wallArtSwing - dt * 0.8);
      wallArtGroup.rotation.z = Math.sin(stateRefs.wallArtSwing * Math.PI * 3) * 0.08 * stateRefs.wallArtSwing;
    } else {
      wallArtGroup.rotation.z *= 0.85;
    }

    // Lamp Glow
    stateRefs.lampCurrentPower += (stateRefs.lampTargetPower - stateRefs.lampCurrentPower) * Math.min(1, dt * 6.5);
    lampLight.intensity = stateRefs.lampCurrentPower * 2.1;
    lampShadeMat.emissiveIntensity = stateRefs.lampCurrentPower * 0.65;

    // Blanket & Pillow Interactive Spring Motion
    stateRefs.blanketPullCurrent += (stateRefs.blanketPullTarget - stateRefs.blanketPullCurrent) * Math.min(1, dt * 8.5);
    stateRefs.blanketShiftXCurrent += (stateRefs.blanketShiftXTarget - stateRefs.blanketShiftXCurrent) * Math.min(1, dt * 8.5);
    if (stateRefs.blanketRoot) {
      const pull = stateRefs.blanketPullCurrent;
      const snz = stateRefs.snoozeLevel;
      const base = stateRefs.blanketBasePos;
      stateRefs.blanketRoot.position.set(
        base.x + stateRefs.blanketShiftXCurrent + (snz > 0 ? Math.sin(snz * 1.4) * 0.032 : 0),
        base.y + Math.max(0, pull) * 0.015,
        base.z + pull * 0.72 + snz * 0.03
      );
      stateRefs.blanketRoot.scale.set(1, 1 - Math.max(0, pull) * 0.08, 1 - Math.max(0, pull) * 0.30);
      stateRefs.blanketRoot.rotation.y = snz > 0 ? (snz % 2 === 1 ? -0.04 : 0.045) * Math.min(1, snz * 0.45) : stateRefs.blanketShiftXCurrent * 0.4;
    }

    stateRefs.pillowLeftOffset.lerp(stateRefs.pillowLeftTargetOffset, Math.min(1, dt * 10));
    stateRefs.pillowRightOffset.lerp(stateRefs.pillowRightTargetOffset, Math.min(1, dt * 10));
    if (stateRefs.pillowLeft) {
      stateRefs.pillowLeft.position.copy(stateRefs.pillowLeftOffset);
      stateRefs.pillowLeft.rotation.x = stateRefs.pillowLeftOffset.z * 2.2;
      stateRefs.pillowLeft.rotation.z = -stateRefs.pillowLeftOffset.x * 2.2;
    }
    if (stateRefs.pillowRight) {
      stateRefs.pillowRight.position.copy(stateRefs.pillowRightOffset);
      stateRefs.pillowRight.rotation.x = stateRefs.pillowRightOffset.z * 2.2;
      stateRefs.pillowRight.rotation.z = -stateRefs.pillowRightOffset.x * 2.2;
    }

    // Clock Ring Shake
    if (stateRefs.clockGroup) {
      if (stateRefs.isRinging || stateRefs.snoozeLevel >= 3) {
        stateRefs.clockShakePhase += dt * (stateRefs.isRinging ? 30 : 16);
        stateRefs.clockGroup.rotation.z = Math.sin(stateRefs.clockShakePhase) * (stateRefs.isRinging ? 0.04 : 0.018);
      } else {
        stateRefs.clockGroup.rotation.z *= 0.85;
      }
    }

    // Occasional Daytime Birds & Nighttime Owl outside window
    if (stateRefs.isDaytime) {
      owlGroup.visible = false;
      stateRefs.owlActive = false;
      if (!stateRefs.birdActive) {
        stateRefs.nextBirdTimer -= dt;
        if (stateRefs.nextBirdTimer <= 0) {
          stateRefs.birdActive = true;
          stateRefs.birdProgress = 0;
          birdsGroup.visible = true;
        }
      } else {
        stateRefs.birdProgress += dt * 0.22;
        birds.forEach((b, idx) => {
          b.group.position.z = -2.4 + stateRefs.birdProgress * 3.8 - idx * 0.35;
          b.group.position.y = 2.0 + idx * 0.14 + Math.sin(now * 0.004 + idx) * 0.08;
          const flap = Math.sin(now * 0.018 + b.phase) * 0.55;
          b.lw.rotation.x = flap;
          b.rw.rotation.x = -flap;
        });
        if (stateRefs.birdProgress >= 1.15) {
          stateRefs.birdActive = false;
          birdsGroup.visible = false;
          stateRefs.nextBirdTimer = 10 + Math.random() * 12;
        }
      }
    } else {
      birdsGroup.visible = false;
      stateRefs.birdActive = false;
      if (!stateRefs.owlActive) {
        stateRefs.nextOwlTimer -= dt;
        if (stateRefs.nextOwlTimer <= 0) {
          stateRefs.owlActive = true;
          stateRefs.owlProgress = 0;
          owlGroup.visible = true;
        }
      } else {
        stateRefs.owlProgress += dt * 0.16;
        owlGroup.position.set(-4.8, 2.25 + Math.sin(stateRefs.owlProgress * Math.PI) * 0.2, 1.4 - stateRefs.owlProgress * 3.8);
        const flap = Math.sin(now * 0.009) * 0.38;
        owlLw.rotation.x = flap;
        owlRw.rotation.x = -flap;
        if (stateRefs.owlProgress >= 1.1) {
          stateRefs.owlActive = false;
          owlGroup.visible = false;
          stateRefs.nextOwlTimer = 14 + Math.random() * 12;
        }
      }
    }

    // Weather particles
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
    applyCustomization,
    focusPreset,
    setDrawerOpen,
    setLowerDrawerOpen,
    setDoorOpen,
    triggerShiroDoubleClick,
    triggerWallArtSurprise,
    startAlarmSequence,
    pauseForSnooze,
    triggerWakeCelebration,
    spillToyBox,
    updateClockHands,
    setBlanketState,
  };
}
