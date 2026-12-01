/* ==========================================================================
   BEYOND THE ALARM — 3D WebGL Bootstrap & Global BTA Bridge
   ========================================================================== */

import { initRoom3D } from './roomScene.js';

const HOVER_LABELS = {
  clock: 'Alarm Clock · Click to configure alarm',
  'clock-button': 'Clock Top Button · Quick toggle / Snooze',
  lamp: 'Bedside Lamp · Click to toggle warm light',
  curtains: 'Linen Curtains · Click to open or close',
  'pillow-left': 'Plaid Pillow · Click for a cozy note',
  'pillow-right': 'Plaid Pillow · Click for a cozy note',
  blanket: 'Striped Duvet · Drag downward when ringing',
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
      // Optional future drag progress hook
    },
    onBlanketDismiss: () => {
      if (window.BTA && window.BTA.Blanket) {
        window.BTA.Blanket.animateDismiss();
      }
    },
  });

  window.BTA = window.BTA || {};
  window.BTA.Room3D = room3d;

  // Bind camera preset pills
  document.querySelectorAll('[data-cam-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cam-preset]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      room3d.focusPreset(btn.dataset.camPreset);
    });
  });

  // Sync current state once 3D scene is ready
  if (window.BTA.sync3DFromState) {
    window.BTA.sync3DFromState();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

