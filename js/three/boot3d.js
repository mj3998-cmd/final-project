/* ==========================================================================
   SHIN NOHARA'S ALARM — 3D WebGL Bootstrap & Global Bridge
   ========================================================================== */

import { initRoom3D } from './roomScene.js';

// Blanket intentionally has NO hover/touch instructional label
const HOVER_LABELS = {
  clock: 'Action Kamen Clock · Click to set alarm',
  'clock-button': 'Snooze / Quick Toggle Button',
  lamp: 'Bedside Lamp · Click to toggle',
  window: 'Window · Click for weather & sound',
  drawer: 'Upper Drawer · Click to open',
  'drawer-note': 'Morning Note · Click to read',
  'drawer-journal': 'Shin’s Journal · Click to write & save notes',
  'lower-drawer': 'Lower Drawer · Click to open',
  'lower-drawer-item': 'Personal Treasures · Click to inspect',
  'wall-art': 'Wall Painting · Click for a surprise',
  door: 'Bedroom Door · Click to open or close',
  toybox: 'Toy Box (장난감 상자) · Click to open!',
  toy: 'Scattered Toy · Click or drag back into Toy Box!',
  shiro: 'Shiro · Double-click to call out / tuck back to sleep',
  underbed: 'Shiro · Double-click to call out / tuck back to sleep',
  'pillow-left': 'Pillow · Drag or click to adjust',
  'pillow-right': 'Pillow · Drag or click to adjust',
};

function boot() {
  const canvas = document.getElementById('bedroom-canvas');
  if (!canvas) return;

  const hoverPill = document.getElementById('hover-hint-pill');
  const room3d = initRoom3D(canvas, {
    onHoverObject: (type) => {
      if (!hoverPill) return;
      if (type && HOVER_LABELS[type]) {
        hoverPill.textContent = HOVER_LABELS[type];
        hoverPill.classList.add('is-visible');
      } else {
        hoverPill.classList.remove('is-visible');
      }
    },
    onObjectClick: (type) => {
      if (window.BTA && window.BTA.on3DObjectClick) {
        window.BTA.on3DObjectClick(type);
      }
    },
    onBlanketDrag: () => {
      // Keep blanket free of any hover/touch hint tooltip
      if (hoverPill) hoverPill.classList.remove('is-visible');
    },
    onBlanketDismiss: () => {
      if (hoverPill) hoverPill.classList.remove('is-visible');
      if (window.BTA && window.BTA.Blanket) {
        window.BTA.Blanket.animateDismiss();
      }
    },
    onShiroAction: (action) => {
      if (window.BTA && window.BTA.onShiroAction) {
        window.BTA.onShiroAction(action);
      }
    },
    onDoorToggle: (open) => {
      if (window.BTA && window.BTA.Audio) window.BTA.Audio.playDoorCreak(open);
    },
    onFootstep: (heavy) => {
      if (window.BTA && window.BTA.Audio) window.BTA.Audio.playFootstep(heavy);
    },
    onClap: () => {
      if (window.BTA && window.BTA.Audio) window.BTA.Audio.playClap();
    },
    onFireBreath: () => {
      if (window.BTA && window.BTA.Audio) window.BTA.Audio.playFireBreath();
    },
    onMomStateChange: (mode) => {
      if (window.BTA && window.BTA.onMomStateChange) {
        window.BTA.onMomStateChange(mode);
      }
    },
    onToyBoxSpill: (count) => {
      if (window.BTA && window.BTA.onToyBoxSpill) {
        window.BTA.onToyBoxSpill(count);
      }
    },
    onToyBounce: () => {
      if (window.BTA && window.BTA.Audio) window.BTA.Audio.playToyBounce();
    },
    onToyPickup: () => {
      if (window.BTA && window.BTA.Audio) window.BTA.Audio.playToyPickup();
    },
    onToyReturned: (remaining) => {
      if (window.BTA && window.BTA.onToyReturned) {
        window.BTA.onToyReturned(remaining);
      }
    },
    onAllToysCleaned: () => {
      if (window.BTA && window.BTA.onAllToysCleaned) {
        window.BTA.onAllToysCleaned();
      }
    },
  });

  window.BTA = window.BTA || {};
  window.BTA.Room3D = room3d;

  if (window.BTA.onRoom3DReady) {
    window.BTA.onRoom3DReady();
  } else if (window.BTA.sync3DFromState) {
    window.BTA.sync3DFromState();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
