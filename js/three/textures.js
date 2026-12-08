/* ==========================================================================
   SHIN NOHARA'S ALARM — High-Detail Textures (Action Kamen Clock, Beds, Art)
   ========================================================================== */

import * as THREE from 'three';

function makeCanvas(w = 512, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, wrap = THREE.RepeatWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createOakTextures() {
  const size = 1024;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#c8a678';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const plankCols = 8;
  const plankW = size / plankCols;
  for (let col = 0; col < plankCols; col++) {
    const x0 = col * plankW;
    const stagger = (col * 347) % size;
    const segH = size / 2;
    for (let row = -1; row <= 2; row++) {
      const y0 = row * segH + stagger;
      const shift = ((col * 19 + row * 37) % 18) - 9;
      cCtx.fillStyle = `rgb(${198 + shift}, ${165 + Math.round(shift * 0.8)}, ${120 + Math.round(shift * 0.6)})`;
      cCtx.fillRect(x0, y0, plankW, segH);

      for (let f = 0; f < 75; f++) {
        const fx = x0 + ((f * 27 + col * 11) % (plankW - 4)) + 2;
        const dark = f % 3 === 0;
        cCtx.strokeStyle = dark ? 'rgba(110, 78, 44, 0.08)' : 'rgba(235, 212, 178, 0.06)';
        cCtx.lineWidth = 1 + (f % 2);
        cCtx.beginPath();
        cCtx.moveTo(fx, y0);
        cCtx.lineTo(fx + ((f % 3) - 1) * 2, y0 + segH);
        cCtx.stroke();

        bCtx.strokeStyle = dark ? 'rgba(95, 95, 95, 0.25)' : 'rgba(150, 150, 150, 0.18)';
        bCtx.beginPath();
        bCtx.moveTo(fx, y0);
        bCtx.lineTo(fx, y0 + segH);
        bCtx.stroke();
      }
      cCtx.fillStyle = 'rgba(84, 58, 34, 0.35)';
      cCtx.fillRect(x0, y0, plankW, 2);
      bCtx.fillStyle = '#242424';
      bCtx.fillRect(x0, y0, plankW, 3);
    }
    cCtx.fillStyle = 'rgba(84, 58, 34, 0.32)';
    cCtx.fillRect(x0, 0, 2, size);
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 3.2, repeatY: 3.2 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 3.2, repeatY: 3.2 }),
  };
}

export function createPlasterTextures() {
  const size = 512;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#f4f4f0';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 600; i++) {
    const x = (i * 101) % size;
    const y = (i * 179) % size;
    const r = 10 + (i % 28);
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(232, 232, 226, 0.12)' : 'rgba(255, 255, 255, 0.12)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(118, 118, 118, 0.14)' : 'rgba(140, 140, 140, 0.14)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 3, repeatY: 2 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 3, repeatY: 2 }),
  };
}

export function createBoucleTextures() {
  const size = 512;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#eadec8';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const n = Math.sin(x * 0.39 + y * 0.21) * Math.cos(y * 0.41 - x * 0.27);
      const shade = Math.round(n * 10);
      cCtx.fillStyle = `rgb(${232 + shade}, ${220 + shade}, ${198 + shade})`;
      cCtx.fillRect(x, y, 3, 3);
      const bv = Math.round(128 + n * 48);
      bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 4, repeatY: 4 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 4, repeatY: 4 }),
  };
}

export function createCottonBumpTexture() {
  const size = 512;
  const bumpC = makeCanvas(size);
  const bCtx = bumpC.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    bCtx.fillStyle = y % 4 === 0 ? '#909090' : '#707070';
    bCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    bCtx.fillStyle = x % 4 === 0 ? 'rgba(155,155,155,0.32)' : 'rgba(100,100,100,0.32)';
    bCtx.fillRect(x, 0, 1, size);
  }
  return finalizeTexture(bumpC, { srgb: false, repeatX: 6, repeatY: 6 });
}

export function createShinTrianglesTextures() {
  const size = 1024;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#1e54ba';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 58; i++) {
    const x = 95 + ((i * 197 + 43) % (size - 190));
    const y = 145 + ((i * 263 + 29) % (size - 240));
    const r = 24 + (i % 4) * 5;
    const ang = (i * 1.15) % (Math.PI * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = '#f5dc3b';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.92, r * 0.68);
    ctx.lineTo(-r * 0.85, r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = '#9be0eb';
  ctx.fillRect(0, 0, size, 118);
  ctx.fillRect(0, size - 84, size, 84);
  ctx.fillRect(0, 0, 74, size);
  ctx.fillRect(size - 74, 0, 74, size);

  const pC = makeCanvas(512);
  const pCtx = pC.getContext('2d');
  pCtx.fillStyle = '#1e54ba';
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24; i++) {
    const x = 36 + ((i * 131 + 19) % 440);
    const y = 36 + ((i * 179 + 31) % 440);
    const r = 18 + (i % 3) * 4;
    pCtx.save();
    pCtx.translate(x, y);
    pCtx.rotate(i * 1.3);
    pCtx.fillStyle = '#f5dc3b';
    pCtx.beginPath();
    pCtx.moveTo(0, -r);
    pCtx.lineTo(r * 0.9, r * 0.65);
    pCtx.lineTo(-r * 0.85, r * 0.55);
    pCtx.closePath();
    pCtx.fill();
    pCtx.restore();
  }

  return {
    duvetMap: finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
    pillowMap: finalizeTexture(pC, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
  };
}

export function createCowPrintTextures() {
  const size = 1024;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, size, size);

  const spots = [
    [220, 240, 88, 52, 0.3], [460, 210, 72, 46, -0.4], [740, 260, 94, 58, 0.2],
    [320, 410, 102, 64, -0.2], [610, 390, 82, 50, 0.5], [820, 460, 68, 44, -0.5],
    [210, 590, 80, 48, 0.6], [490, 560, 110, 62, 0.1], [760, 620, 90, 54, -0.3],
    [300, 770, 96, 56, -0.4], [580, 790, 84, 52, 0.35], [810, 800, 70, 42, 0.2],
    [400, 310, 44, 30, 0.8], [680, 510, 52, 34, -0.7], [430, 680, 46, 28, 0.4],
  ];

  const drawSpot = (targetCtx, x, y, rx, ry, rot) => {
    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.rotate(rot);
    targetCtx.fillStyle = '#1b1b1c';
    targetCtx.beginPath();
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const wob = 0.82 + 0.24 * Math.sin(a * 3.0 + x * 0.05) + 0.14 * Math.cos(a * 5.0 + y * 0.04);
      const px = Math.cos(ang) * rx * wob;
      const py = Math.sin(ang) * ry * wob;
      if (a === 0) targetCtx.moveTo(px, py);
      else targetCtx.lineTo(px, py);
    }
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.restore();
  };

  spots.forEach((s) => drawSpot(ctx, ...s));

  ctx.fillStyle = '#e29833';
  ctx.fillRect(0, 0, size, 118);
  ctx.fillRect(0, size - 84, size, 84);
  ctx.fillRect(0, 0, 74, size);
  ctx.fillRect(size - 74, 0, 74, size);

  const pC = makeCanvas(512);
  const pCtx = pC.getContext('2d');
  pCtx.fillStyle = '#e29833';
  pCtx.fillRect(0, 0, 512, 512);
  pCtx.fillStyle = '#f4f2ec';
  pCtx.fillRect(46, 46, 420, 420);
  [
    [150, 170, 54, 34, 0.3], [320, 160, 48, 30, -0.4],
    [230, 290, 62, 38, 0.2], [350, 340, 44, 28, -0.2], [140, 350, 42, 26, 0.5],
  ].forEach((s) => drawSpot(pCtx, ...s));

  return {
    duvetMap: finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
    pillowMap: finalizeTexture(pC, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
  };
}

/**
 * High-Detail 1024x768 Action Kamen Clock Face matching reference image:
 * - Accurate hero silhouette, white triangular shoulder armor, green chest armor,
 *   red crest, blue mask with yellow wing/horn crest & yellow visor eyes,
 *   diagonal 10:30 salute arm, red gloves & red boots with white cuff trim,
 *   plus bold 12/3/6/9 numerals and angled outer tick bars.
 */
export function createActionMaskClockDial() {
  const w = 1024;
  const h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Crisp bright white dial face with subtle ambient edge vignette
  ctx.fillStyle = '#f8f8f5';
  ctx.fillRect(0, 0, w, h);
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, 160, w * 0.5, h * 0.5, 560);
  vig.addColorStop(0, 'rgba(255,255,255,0)');
  vig.addColorStop(1, 'rgba(215,215,210,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Action Kamen centered & tall between 12 and 6!
  ctx.save();
  ctx.translate(w * 0.50, h * 0.52);

  // 1. Dynamic Hero Legs (Azure Blue Suit) & Red Boots with White Wing Trim
  // Left leg (angled slightly left toward 7 o'clock)
  ctx.fillStyle = '#247ad2';
  ctx.beginPath();
  ctx.moveTo(-42, 65);
  ctx.lineTo(-4, 65);
  ctx.lineTo(-22, 185);
  ctx.lineTo(-64, 185);
  ctx.closePath();
  ctx.fill();

  // Right leg (angled slightly right toward 5 o'clock)
  ctx.beginPath();
  ctx.moveTo(4, 65);
  ctx.lineTo(42, 65);
  ctx.lineTo(66, 185);
  ctx.lineTo(24, 185);
  ctx.closePath();
  ctx.fill();

  // Red boots
  ctx.fillStyle = '#d9372c';
  ctx.beginPath();
  ctx.moveTo(-64, 180);
  ctx.lineTo(-22, 180);
  ctx.lineTo(-28, 255);
  ctx.lineTo(-82, 265);
  ctx.lineTo(-80, 242);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(24, 180);
  ctx.lineTo(66, 180);
  ctx.lineTo(84, 248);
  ctx.lineTo(84, 265);
  ctx.lineTo(28, 255);
  ctx.closePath();
  ctx.fill();

  // White boot cuff stripes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-64, 176, 44, 10);
  ctx.fillRect(22, 176, 46, 10);

  // 2. Blue Pelvis & Yellow Belt
  ctx.fillStyle = '#247ad2';
  ctx.beginPath();
  ctx.moveTo(-46, 36);
  ctx.lineTo(46, 36);
  ctx.lineTo(42, 74);
  ctx.lineTo(-42, 74);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f2bf30';
  ctx.fillRect(-48, 22, 96, 18);
  ctx.fillStyle = '#d9372c';
  ctx.fillRect(-14, 22, 28, 18);

  // 3. Raised Right Arm (pointing up-left toward 10:30) + Left Arm at hip
  // Left arm (blue sleeve + red glove)
  ctx.strokeStyle = '#247ad2';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, -58);
  ctx.lineTo(-148, -148);
  ctx.stroke();
  ctx.fillStyle = '#d9372c';
  ctx.beginPath();
  ctx.arc(-154, -154, 17, 0, Math.PI * 2);
  ctx.fill();

  // Right arm (downward toward hip)
  ctx.strokeStyle = '#247ad2';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(46, -54);
  ctx.lineTo(68, 20);
  ctx.stroke();
  ctx.fillStyle = '#d9372c';
  ctx.beginPath();
  ctx.arc(70, 26, 15, 0, Math.PI * 2);
  ctx.fill();

  // 4. Green Torso Armor + Red Action Crest + White Triangular Shoulder Armor Pads!
  ctx.fillStyle = '#29a85a';
  ctx.beginPath();
  ctx.moveTo(-54, -78);
  ctx.lineTo(54, -78);
  ctx.lineTo(44, 24);
  ctx.lineTo(-44, 24);
  ctx.closePath();
  ctx.fill();

  // Crisp White Triangular Shoulder Fins (distinctive Action Kamen silhouette!)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#247ad2';
  ctx.lineWidth = 4;
  // Left shoulder wing
  ctx.beginPath();
  ctx.moveTo(-40, -76);
  ctx.lineTo(-76, -102);
  ctx.lineTo(-68, -54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right shoulder wing
  ctx.beginPath();
  ctx.moveTo(40, -76);
  ctx.lineTo(76, -102);
  ctx.lineTo(68, -54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Red Action emblem on left chest
  ctx.fillStyle = '#de4336';
  ctx.beginPath();
  ctx.arc(16, -34, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', 16, -33);

  // 5. Iconic Action Kamen Mask / Head
  // Peach neck & lower jaw
  ctx.fillStyle = '#f5cfb2';
  ctx.fillRect(-16, -98, 32, 24);
  ctx.beginPath();
  ctx.arc(0, -118, 28, 0, Math.PI);
  ctx.fill();

  // Blue helmet dome
  ctx.fillStyle = '#247ad2';
  ctx.beginPath();
  ctx.arc(0, -134, 42, 0, Math.PI * 2);
  ctx.fill();

  // Side helmet fins (sky-blue/white accent) & top yellow/red V-crest
  ctx.fillStyle = '#f4c73b';
  ctx.beginPath();
  ctx.moveTo(0, -158);
  ctx.lineTo(-34, -196);
  ctx.lineTo(-10, -172);
  ctx.lineTo(0, -192);
  ctx.lineTo(10, -172);
  ctx.lineTo(34, -196);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#de4336';
  ctx.beginPath();
  ctx.moveTo(0, -152);
  ctx.lineTo(-10, -168);
  ctx.lineTo(10, -168);
  ctx.closePath();
  ctx.fill();

  // Dark visor band & bright yellow angular eyes
  ctx.fillStyle = '#1b2026';
  ctx.beginPath();
  ctx.roundRect(-34, -148, 68, 22, 5);
  ctx.fill();

  ctx.fillStyle = '#f9e348';
  ctx.beginPath();
  ctx.moveTo(-28, -143);
  ctx.lineTo(-6, -139);
  ctx.lineTo(-10, -130);
  ctx.lineTo(-26, -132);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(28, -143);
  ctx.lineTo(6, -139);
  ctx.lineTo(10, -130);
  ctx.lineTo(26, -132);
  ctx.closePath();
  ctx.fill();

  // Determined chin & confident smile line
  ctx.fillStyle = '#f5cfb2';
  ctx.beginPath();
  ctx.arc(0, -118, 24, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#6c4936';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, -108);
  ctx.quadraticCurveTo(0, -103, 12, -109);
  ctx.stroke();

  ctx.restore();

  // 6. Bold 12, 3, 6, 9 Numerals & 8 Radial Tick Bars
  ctx.fillStyle = '#2d3136';
  ctx.font = '800 84px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('12', w * 0.5, 82);
  ctx.fillText('3', w - 82, h * 0.5);
  ctx.fillText('6', w * 0.5, h - 82);
  ctx.fillText('9', 82, h * 0.5);

  for (let hr = 0; hr < 12; hr++) {
    if (hr % 3 === 0) continue;
    const ang = (hr / 12) * Math.PI * 2 - Math.PI / 2;
    const r1 = 270;
    const r2 = 315;
    ctx.strokeStyle = '#363a40';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + Math.cos(ang) * r1 * 1.18, h * 0.5 + Math.sin(ang) * r1 * 0.88);
    ctx.lineTo(w * 0.5 + Math.cos(ang) * r2 * 1.18, h * 0.5 + Math.sin(ang) * r2 * 0.88);
    ctx.stroke();
  }

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createDoubleFishArtTexture() {
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f64c8';
  ctx.fillRect(0, 0, 512, 320);

  const drawFish = (cy, dir) => {
    ctx.save();
    ctx.translate(256, cy);
    ctx.scale(dir, 1);
    ctx.fillStyle = '#f7e13c';
    ctx.beginPath();
    ctx.ellipse(-18, 0, 108, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(82, 0);
    ctx.lineTo(136, -34);
    ctx.lineTo(136, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawFish(105, -1);
  drawFish(215, 1);
  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

/**
 * Playful surprise artwork revealed when clicking the wall picture above the bed
 */
export function createWallArtSurpriseTexture() {
  const c = makeCanvas(512, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fdf6e4';
  ctx.fillRect(0, 0, 512, 320);

  // Playful crayon-style Action Kamen star + Shiro sketch!
  ctx.strokeStyle = '#257fd4';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 284);

  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 58 : 26;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = 138 + Math.cos(a) * r;
    const y = 152 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2e2a26';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ACTION', 228, 134);
  ctx.fillStyle = '#d9372c';
  ctx.fillText('BEAM!!', 228, 178);
  ctx.fillStyle = '#58a8d8';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('— Shin & Shiro secret doodle —', 120, 258);

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createDrawerNoteTexture() {
  const c = makeCanvas(256, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fdf8ec';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = 'rgba(130, 165, 200, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 56; y < 290; y += 34) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(234, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#3b342d';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Morning Note', 28, 42);
  ctx.font = '400 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Drink warm water,', 28, 106);
  ctx.fillText('open the curtains,', 28, 140);
  ctx.fillText('pet Shiro!', 28, 174);
  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createJournalCoverTexture() {
  const c = makeCanvas(256, 320);
  const ctx = c.getContext('2d');
  // Warm sky-cream lined notebook cover with Action star sticker
  ctx.fillStyle = '#f8df9c';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#e03c32';
  ctx.fillRect(0, 0, 24, 320);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#3b342d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(44, 56, 182, 86, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2b2520';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("Shin's", 135, 92);
  ctx.fillText('Journal', 135, 122);

  // Cute doodle star & Shiro paw print
  ctx.fillStyle = '#247fd6';
  ctx.beginPath();
  ctx.arc(135, 210, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7e13c';
  ctx.font = '800 26px sans-serif';
  ctx.fillText('★', 135, 219);
  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createToyBoxTexture() {
  const c = makeCanvas(512, 384);
  const ctx = c.getContext('2d');
  // Golden yellow box matching anime reference photo
  ctx.fillStyle = '#f4b838';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle wood/cardboard grain outline border
  ctx.strokeStyle = '#d4901e';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 376);

  // Turquoise geometric circle & diamonds from Shin-chan's Toy Box
  const teal = '#5cc4ca';
  ctx.fillStyle = teal;
  ctx.strokeStyle = '#3c8f96';
  ctx.lineWidth = 4;

  // Big turquoise circle behind "장난감 상자"
  ctx.beginPath();
  ctx.arc(286, 178, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left & bottom rotated diamonds
  const drawDiamond = (cx, cy, r) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  drawDiamond(95, 210, 64);
  drawDiamond(418, 86, 46);
  drawDiamond(355, 326, 42);
  drawDiamond(180, 320, 34);

  // Corner triangles
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(84, 0);
  ctx.lineTo(0, 84);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(512, 384);
  ctx.lineTo(426, 384);
  ctx.lineTo(512, 298);
  ctx.closePath();
  ctx.fill();

  // Handwritten black marker "장난감 상자" label across front!
  ctx.save();
  ctx.translate(258, 194);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#1b1918';
  ctx.font = '800 56px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('장난감 상자', 0, 0);
  ctx.restore();

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createToyTextures() {
  const makeToyTex = (drawFn) => {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    drawFn(ctx, 256);
    return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  };

  return {
    panda: makeToyTex((ctx, s) => {
      ctx.fillStyle = '#f8f7f3';
      ctx.fillRect(0, 0, s, s);
      // Panda dark patches & face
      ctx.fillStyle = '#232225';
      ctx.beginPath();
      ctx.ellipse(92, 108, 26, 32, -0.3, 0, Math.PI * 2);
      ctx.ellipse(164, 108, 26, 32, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(96, 106, 9, 0, Math.PI * 2);
      ctx.arc(160, 106, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#232225';
      ctx.beginPath();
      ctx.arc(128, 134, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(0, 180, s, 76);
    }),
    frog: makeToyTex((ctx, s) => {
      ctx.fillStyle = '#53b856';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#b4eb9a';
      ctx.beginPath();
      ctx.ellipse(128, 186, 74, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(92, 74, 24, 0, Math.PI * 2);
      ctx.arc(164, 74, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1d1b';
      ctx.beginPath();
      ctx.arc(92, 74, 11, 0, Math.PI * 2);
      ctx.arc(164, 74, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f5922';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(128, 128, 40, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }),
    dice: makeToyTex((ctx, s) => {
      ctx.fillStyle = '#f8f7f2';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#d4d0c5';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, s - 10, s - 10);
      ctx.fillStyle = '#202226';
      [[72, 72], [184, 72], [128, 128], [72, 184], [184, 184]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
      });
    }),
    ball: makeToyTex((ctx, s) => {
      const bands = ['#e04138', '#f5f2ea', '#f4c73b', '#2680d9'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect((s / 4) * i, 0, s / 4, s);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, s, 26);
      ctx.fillRect(0, s - 26, s, 26);
    }),
    catbot: makeToyTex((ctx, s) => {
      ctx.fillStyle = '#6ec2e8';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#24272c';
      ctx.beginPath();
      ctx.arc(92, 112, 15, 0, Math.PI * 2);
      ctx.arc(164, 112, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e04138';
      ctx.beginPath();
      ctx.arc(128, 134, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#24272c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(48, 134); ctx.lineTo(88, 138);
      ctx.moveTo(48, 156); ctx.lineTo(88, 152);
      ctx.moveTo(208, 134); ctx.lineTo(168, 138);
      ctx.moveTo(208, 156); ctx.lineTo(168, 152);
      ctx.stroke();
    }),
    rocket: makeToyTex((ctx, s) => {
      ctx.fillStyle = '#ef7627';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#f5da3d';
      ctx.fillRect(0, 96, s, 44);
      ctx.fillStyle = '#d9372c';
      ctx.fillRect(0, 0, s, 48);
    }),
  };
}

export function createShinFaceTexture() {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f6d2b6';
  ctx.fillRect(0, 0, s, s);

  // Rosy warm cheek blush ovals
  const blush = (bx, by, rx, ry) => {
    const g = ctx.createRadialGradient(bx, by, 6, bx, by, rx);
    g.addColorStop(0, 'rgba(242, 118, 108, 0.52)');
    g.addColorStop(1, 'rgba(242, 118, 108, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  blush(150, 294, 52, 34);
  blush(368, 298, 56, 36);

  // Subtle curved anime eyelid crease arcs
  ctx.strokeStyle = '#6f4c3a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(178, 232, 46, Math.PI * 1.12, Math.PI * 1.86);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(334, 232, 46, Math.PI * 1.14, Math.PI * 1.88);
  ctx.stroke();

  // Signature thick black caterpillar eyebrows
  ctx.strokeStyle = '#181719';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(116, 174);
  ctx.quadraticCurveTo(174, 134, 224, 166);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(286, 164);
  ctx.quadraticCurveTo(338, 132, 396, 174);
  ctx.stroke();

  // Sparkling big round dark eyes with anime white pupil glints
  const drawShinEye = (ex, ey) => {
    ctx.fillStyle = '#141316';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 36, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 6, ey - 7, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - 11, ey + 11, 6.5, 0, Math.PI * 2);
    ctx.fill();
  };
  drawShinEye(178, 240);
  drawShinEye(332, 240);

  // Expressive playful open oval mouth slightly right-of-center
  ctx.fillStyle = '#9c3a3a';
  ctx.strokeStyle = '#2d1c19';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(274, 354, 30, 38, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createMisaeFaceTextures() {
  const build = (mood) => {
    const s = 512;
    const c = makeCanvas(s, s);
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#f6d2b6';
    ctx.fillRect(0, 0, s, s);

    if (mood === 'happy') {
      const blush = (bx, by) => {
        const g = ctx.createRadialGradient(bx, by, 4, bx, by, 44);
        g.addColorStop(0, 'rgba(242, 128, 128, 0.45)');
        g.addColorStop(1, 'rgba(242, 128, 128, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(bx, by, 44, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      blush(148, 286);
      blush(364, 286);
    }

    // Large dark Misae anime eyes + crisp white iris highlight + lower lash ring
    const drawEye = (ex, ey, angry) => {
      ctx.fillStyle = '#18161a';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 33, angry ? 35 : 37, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 3, ey - 3, 12, 0, Math.PI * 2);
      ctx.fill();
      if (angry) {
        ctx.fillStyle = '#f6d2b6';
        ctx.beginPath();
        ctx.moveTo(ex - 42, ey - 42);
        ctx.lineTo(ex + 42, ey - 18);
        ctx.lineTo(ex + 42, ey - 46);
        ctx.closePath();
        if (ex < 256) {
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(ex + 42, ey - 42);
          ctx.lineTo(ex - 42, ey - 18);
          ctx.lineTo(ex - 42, ey - 46);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#3c2922';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ex, ey - 4, 42, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    };
    drawEye(184, 232, mood === 'angry');
    drawEye(328, 232, mood === 'angry');

    // Eyebrows
    ctx.strokeStyle = '#3b261d';
    ctx.lineCap = 'round';
    if (mood === 'angry') {
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(132, 154);
      ctx.lineTo(222, 190);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(380, 154);
      ctx.lineTo(290, 190);
      ctx.stroke();
      // Angry scowl furrow lines
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(246, 178); ctx.lineTo(246, 200);
      ctx.moveTo(266, 178); ctx.lineTo(266, 200);
      ctx.stroke();
    } else {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(184, 196, 46, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(328, 196, 46, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    }

    // Minimalist anime nose hint
    ctx.strokeStyle = '#9a684e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(254, 282);
    ctx.lineTo(262, 296);
    ctx.lineTo(252, 300);
    ctx.stroke();

    // Expressive Mouth (wide shouting vs cute open V-smile matching figurine!)
    ctx.fillStyle = '#c43e3b';
    ctx.strokeStyle = '#4f241f';
    ctx.lineWidth = 4;
    if (mood === 'angry') {
      ctx.beginPath();
      ctx.ellipse(256, 356, 42, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f28080';
      ctx.beginPath();
      ctx.ellipse(256, 378, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(230, 344);
      ctx.lineTo(282, 344);
      ctx.quadraticCurveTo(256, 392, 230, 344);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
  };

  return {
    angry: build('angry'),
    happy: build('happy'),
  };
}

export function createMisaeSweaterTexture() {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f28bb2';
  ctx.fillRect(0, 0, s, s);

  // Clean front V-neck reveal matching Misae figurine sweater!
  ctx.fillStyle = '#f6d2b6';
  ctx.beginPath();
  ctx.moveTo(204, 0);
  ctx.lineTo(308, 0);
  ctx.lineTo(256, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d46c94';
  ctx.lineWidth = 10;
  ctx.stroke();

  return finalizeTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

export function createContactShadowTexture() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  g.addColorStop(0, 'rgba(28, 22, 16, 0.42)');
  g.addColorStop(0.55, 'rgba(28, 22, 16, 0.18)');
  g.addColorStop(1, 'rgba(28, 22, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
