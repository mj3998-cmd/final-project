/* ==========================================================================
   BEYOND THE ALARM — Photorealistic PBR Textures, Leaf Gobo & AO Maps
   ========================================================================== */

import * as THREE from 'three';

function makeCanvas(w = 512, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createOakTextures() {
  const size = 1024;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const roughC = makeCanvas(size);

  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  cCtx.fillStyle = '#bc9c76';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#929292';
  rCtx.fillRect(0, 0, size, size);

  const plankCols = 8;
  const plankW = size / plankCols;

  for (let col = 0; col < plankCols; col++) {
    const x0 = col * plankW;
    const stagger = (col * 347) % size;
    const segH = size / 2;

    for (let row = -1; row <= 2; row++) {
      const y0 = row * segH + stagger;
      const shift = ((col * 19 + row * 37) % 22) - 11;
      const r = 186 + shift;
      const g = 154 + Math.round(shift * 0.8);
      const b = 118 + Math.round(shift * 0.65);

      cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      cCtx.fillRect(x0, y0, plankW, segH);

      const roughVal = 136 + ((col * 13 + row * 17) % 28);
      rCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      rCtx.fillRect(x0, y0, plankW, segH);

      for (let f = 0; f < 95; f++) {
        const fx = x0 + ((f * 27 + col * 11) % (plankW - 4)) + 2;
        const alpha = 0.045 + (f % 6) * 0.014;
        const dark = f % 3 === 0;
        cCtx.strokeStyle = dark ? `rgba(102, 72, 44, ${alpha})` : `rgba(228, 204, 172, ${alpha * 0.65})`;
        cCtx.lineWidth = 1 + (f % 2);
        cCtx.beginPath();
        cCtx.moveTo(fx, y0);
        cCtx.bezierCurveTo(
          fx + Math.sin(f * 0.9) * 5,
          y0 + segH * 0.35,
          fx - Math.cos(f * 0.7) * 5,
          y0 + segH * 0.7,
          fx + ((f % 5) - 2),
          y0 + segH
        );
        cCtx.stroke();

        bCtx.strokeStyle = dark ? 'rgba(92, 92, 92, 0.28)' : 'rgba(154, 154, 154, 0.2)';
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(fx, y0);
        bCtx.lineTo(fx, y0 + segH);
        bCtx.stroke();
      }

      cCtx.fillStyle = 'rgba(72, 52, 34, 0.45)';
      cCtx.fillRect(x0, y0, plankW, 2);
      bCtx.fillStyle = '#222222';
      bCtx.fillRect(x0, y0, plankW, 3);
      rCtx.fillStyle = '#ebebeb';
      rCtx.fillRect(x0, y0, plankW, 3);
    }

    cCtx.fillStyle = 'rgba(72, 52, 34, 0.4)';
    cCtx.fillRect(x0, 0, 2, size);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(x0, 0, 3, size);
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 3.2, repeatY: 3.2 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 3.2, repeatY: 3.2 }),
    roughnessMap: finalizeTexture(roughC, { srgb: false, repeatX: 3.2, repeatY: 3.2 }),
  };
}

export function createPlasterTextures() {
  const size = 512;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  // Rich muted warm ivory-greige plaster (prevents blown-out white walls)
  cCtx.fillStyle = '#dfd8cc';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 700; i++) {
    const x = (i * 101) % size;
    const y = (i * 179) % size;
    const r = 10 + (i % 32);
    const warm = i % 2 === 0;
    cCtx.fillStyle = warm ? 'rgba(208, 198, 182, 0.10)' : 'rgba(242, 236, 224, 0.10)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = warm ? 'rgba(114, 114, 114, 0.16)' : 'rgba(144, 144, 144, 0.16)';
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

  cCtx.fillStyle = '#dfd5c5';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const n = Math.sin(x * 0.39 + y * 0.21) * Math.cos(y * 0.41 - x * 0.27);
      const shade = Math.round(n * 12);
      cCtx.fillStyle = `rgb(${222 + shade}, ${212 + shade}, ${196 + shade})`;
      cCtx.fillRect(x, y, 3, 3);
      const bv = Math.round(128 + n * 52);
      bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 4, repeatY: 4 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 4, repeatY: 4 }),
  };
}

export function createIvoryCottonTextures() {
  const size = 512;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  // Natural warm off-white cotton bedding
  cCtx.fillStyle = '#ece8df';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    cCtx.fillStyle = y % 4 === 0 ? 'rgba(255, 252, 244, 0.05)' : 'rgba(130, 118, 102, 0.04)';
    cCtx.fillRect(0, y, size, 1);
    bCtx.fillStyle = y % 4 === 0 ? '#909090' : '#707070';
    bCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    bCtx.fillStyle = x % 4 === 0 ? 'rgba(155, 155, 155, 0.32)' : 'rgba(100, 100, 100, 0.32)';
    bCtx.fillRect(x, 0, 1, size);
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 4, repeatY: 4 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 5, repeatY: 5 }),
  };
}

/**
 * Sky-blue / periwinkle cotton with crisp white double-pinstripes
 * matching the uploaded reference bed & pillows.
 */
export function createBluePinstripeTextures() {
  const size = 1024;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#83a1c7';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle cotton weft variation
  for (let x = 0; x < size; x += 4) {
    cCtx.fillStyle = x % 8 === 0 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(54, 76, 108, 0.04)';
    cCtx.fillRect(x, 0, 2, size);
  }

  // Crisp white pinstripe pairs running lengthwise (u-axis)
  const spacing = 44;
  for (let x = 0; x < size; x += spacing) {
    cCtx.fillStyle = 'rgba(248, 247, 243, 0.92)';
    cCtx.fillRect(x + 8, 0, 3, size);
    cCtx.fillStyle = 'rgba(248, 247, 243, 0.72)';
    cCtx.fillRect(x + 14, 0, 1.8, size);
  }

  // Fine twill weave micro-bump
  for (let y = 0; y < size; y += 2) {
    bCtx.fillStyle = y % 4 === 0 ? '#929292' : '#707070';
    bCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    bCtx.fillStyle = x % 4 === 0 ? 'rgba(156, 156, 156, 0.3)' : 'rgba(98, 98, 98, 0.3)';
    bCtx.fillRect(x, 0, 1, size);
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 2.4, repeatY: 2.4 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 4.0, repeatY: 4.0 }),
  };
}

export function createSheerCurtainTextures() {
  const size = 512;
  const colorC = makeCanvas(size);
  const alphaC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const aCtx = alphaC.getContext('2d');

  cCtx.fillStyle = '#ece8e1';
  cCtx.fillRect(0, 0, size, size);
  aCtx.fillStyle = '#c8c8c8'; // ~78% opacity sheer linen
  aCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 3) {
    cCtx.fillStyle = x % 6 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(195, 188, 178, 0.1)';
    cCtx.fillRect(x, 0, 1, size);
    aCtx.fillStyle = x % 6 === 0 ? '#dadada' : '#b2b2b2';
    aCtx.fillRect(x, 0, 1, size);
  }
  for (let y = 0; y < size; y += 4) {
    aCtx.fillStyle = 'rgba(215, 215, 215, 0.3)';
    aCtx.fillRect(0, y, size, 1);
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 3, repeatY: 4 }),
    alphaMap: finalizeTexture(alphaC, { srgb: false, repeatX: 3, repeatY: 4 }),
  };
}

export function createRugTextures() {
  const size = 512;
  const colorC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  cCtx.fillStyle = '#d8cebd';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 6) {
    for (let x = 0; x < size; x += 10) {
      const alt = ((x / 10 + y / 6) % 2) === 0;
      cCtx.fillStyle = alt ? '#ded5c5' : '#d0c4b1';
      cCtx.fillRect(x, y, 8, 4);
      bCtx.fillStyle = alt ? '#9c9c9c' : '#666666';
      bCtx.fillRect(x, y, 8, 4);
    }
  }

  return {
    map: finalizeTexture(colorC, { srgb: true, repeatX: 6, repeatY: 8 }),
    bumpMap: finalizeTexture(bumpC, { srgb: false, repeatX: 6, repeatY: 8 }),
  };
}

/**
 * Dappled tree-canopy sunlight projection texture (for SpotLight gobo),
 * recreating the soft organic leaf light patches on curtains & bedding.
 */
export function createLeafGoboTexture() {
  const size = 512;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');

  // Dark leaf canopy mask with soft sunlit gaps
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, size, size);

  // Soft sunlit openings between leaves
  for (let i = 0; i < 110; i++) {
    const x = ((i * 139) % (size - 60)) + 30;
    const y = ((i * 211) % (size - 60)) + 30;
    const rx = 16 + (i % 26);
    const ry = 10 + ((i * 7) % 18);
    const ang = (i * 0.73) % Math.PI;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(255, 250, 236, 0.92)');
    grad.addColorStop(0.55, 'rgba(235, 228, 210, 0.45)');
    grad.addColorStop(1, 'rgba(120, 120, 120, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Leaf silhouette occluders for realistic light-and-shadow contrast
  for (let i = 0; i < 85; i++) {
    const x = (i * 167) % size;
    const y = (i * 113) % size;
    const r = 12 + (i % 16);
    ctx.fillStyle = 'rgba(46, 46, 46, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.48, i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  g.addColorStop(0, 'rgba(28, 22, 16, 0.48)');
  g.addColorStop(0.55, 'rgba(28, 22, 16, 0.22)');
  g.addColorStop(1, 'rgba(28, 22, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createClockLedDisplay() {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  function draw(digits = '7:30', ampm = 'AM', alarmOn = false, flashDim = false) {
    ctx.fillStyle = '#1e1d1b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const grad = ctx.createRadialGradient(256, 128, 30, 256, 128, 270);
    grad.addColorStop(0, 'rgba(54, 52, 49, 0.35)');
    grad.addColorStop(1, 'rgba(18, 17, 16, 0.65)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const alpha = flashDim ? 0.26 : 0.94;
    ctx.fillStyle = `rgba(244, 236, 220, ${alpha})`;
    ctx.shadowColor = `rgba(255, 242, 210, ${flashDim ? 0.08 : 0.42})`;
    ctx.shadowBlur = 10;

    if (ampm) {
      ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ampm, 44, 134);
    }

    ctx.font = '600 100px "Plus Jakarta Sans", ui-monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digits, 266, 132);

    const bellAlpha = alarmOn ? alpha : 0.16;
    ctx.fillStyle = `rgba(244, 236, 220, ${bellAlpha})`;
    ctx.shadowBlur = alarmOn ? 8 : 0;
    ctx.beginPath();
    ctx.arc(444, 126, 12, Math.PI, 0);
    ctx.lineTo(461, 143);
    ctx.lineTo(427, 143);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(444, 147, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    texture.needsUpdate = true;
  }

  draw();
  return { texture, draw };
}
