import * as THREE from 'three';

export interface RifleTextureSet {
  metalBump: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  polymerStippleBump: THREE.CanvasTexture;
  knurlBump: THREE.CanvasTexture;
  turretDialMap: THREE.CanvasTexture;
  workbenchMatMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

export function createRifleTextures(maxAnisotropy: number): RifleTextureSet {
  const anisotropy = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Directional brushed metal micro-grain (bump + roughness)
  const [metalCanvas, metalCtx] = makeCanvas(256, 256);
  metalCtx.fillStyle = '#808080';
  metalCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const base = 116 + Math.floor(Math.sin(y * 0.7) * 8 + (Math.random() - 0.5) * 28);
    metalCtx.fillStyle = `rgb(${base},${base},${base})`;
    metalCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 14 + Math.random() * 56;
    const shade = 100 + Math.floor(Math.random() * 55);
    metalCtx.fillStyle = `rgba(${shade},${shade},${shade},0.32)`;
    metalCtx.fillRect(x, y, len, 1);
  }
  const metalBump = new THREE.CanvasTexture(metalCanvas);
  metalBump.wrapS = THREE.RepeatWrapping;
  metalBump.wrapT = THREE.RepeatWrapping;
  metalBump.repeat.set(3, 3);
  metalBump.anisotropy = anisotropy;

  const metalRoughness = new THREE.CanvasTexture(metalCanvas);
  metalRoughness.wrapS = THREE.RepeatWrapping;
  metalRoughness.wrapT = THREE.RepeatWrapping;
  metalRoughness.repeat.set(2, 2);
  metalRoughness.anisotropy = anisotropy;

  // 2. Stippled tactical polymer micro-texture
  const [polyCanvas, polyCtx] = makeCanvas(256, 256);
  polyCtx.fillStyle = '#7c7c7c';
  polyCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const jitterX = (Math.random() - 0.5) * 1.6;
      const jitterY = (Math.random() - 0.5) * 1.6;
      const v = 95 + Math.floor(Math.random() * 85);
      polyCtx.fillStyle = `rgb(${v},${v},${v})`;
      polyCtx.beginPath();
      polyCtx.arc(x + 2 + jitterX, y + 2 + jitterY, 1.3, 0, Math.PI * 2);
      polyCtx.fill();
    }
  }
  const polymerStippleBump = new THREE.CanvasTexture(polyCanvas);
  polymerStippleBump.wrapS = THREE.RepeatWrapping;
  polymerStippleBump.wrapT = THREE.RepeatWrapping;
  polymerStippleBump.repeat.set(4, 4);
  polymerStippleBump.anisotropy = anisotropy;

  // 3. Crosshatch diamond knurling for suppressor collar & scope turrets
  const [knurlCanvas, knurlCtx] = makeCanvas(128, 128);
  knurlCtx.fillStyle = '#5a5a5a';
  knurlCtx.fillRect(0, 0, 128, 128);
  knurlCtx.strokeStyle = '#d4d4d4';
  knurlCtx.lineWidth = 1.8;
  for (let i = -128; i < 256; i += 8) {
    knurlCtx.beginPath();
    knurlCtx.moveTo(i, 0);
    knurlCtx.lineTo(i + 128, 128);
    knurlCtx.stroke();

    knurlCtx.beginPath();
    knurlCtx.moveTo(i + 128, 0);
    knurlCtx.lineTo(i, 128);
    knurlCtx.stroke();
  }
  const knurlBump = new THREE.CanvasTexture(knurlCanvas);
  knurlBump.wrapS = THREE.RepeatWrapping;
  knurlBump.wrapT = THREE.RepeatWrapping;
  knurlBump.repeat.set(6, 2);
  knurlBump.anisotropy = anisotropy;

  // 4. Scope turret graduated MRAD markings
  const [dialCanvas, dialCtx] = makeCanvas(512, 128);
  dialCtx.fillStyle = '#181a1f';
  dialCtx.fillRect(0, 0, 512, 128);
  dialCtx.strokeStyle = '#d6dce5';
  dialCtx.fillStyle = '#e6ebf2';
  dialCtx.font = '600 18px "IBM Plex Mono", monospace';
  dialCtx.textAlign = 'center';
  for (let i = 0; i < 40; i++) {
    const x = (i / 40) * 512;
    const isMajor = i % 5 === 0;
    dialCtx.lineWidth = isMajor ? 2.2 : 1.2;
    dialCtx.beginPath();
    dialCtx.moveTo(x, 82);
    dialCtx.lineTo(x, isMajor ? 52 : 66);
    dialCtx.stroke();
    if (isMajor) {
      dialCtx.fillText(String(i / 5), x, 40);
    }
  }
  const turretDialMap = new THREE.CanvasTexture(dialCanvas);
  turretDialMap.colorSpace = THREE.SRGBColorSpace;
  turretDialMap.wrapS = THREE.RepeatWrapping;
  turretDialMap.wrapT = THREE.ClampToEdgeWrapping;
  turretDialMap.anisotropy = anisotropy;

  // 5. Armorer's gunsmithing workbench mat (technical slate rubber mat)
  const [matCanvas, matCtx] = makeCanvas(1024, 512);
  matCtx.fillStyle = '#16191e';
  matCtx.fillRect(0, 0, 1024, 512);

  // Subtle rubber surface grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 512;
    const shade = 20 + Math.floor(Math.random() * 12);
    matCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    matCtx.fillRect(x, y, 2, 2);
  }

  // Outer perimeter border frame
  matCtx.strokeStyle = 'rgba(212, 140, 46, 0.34)';
  matCtx.lineWidth = 3;
  matCtx.strokeRect(24, 24, 976, 464);

  matCtx.strokeStyle = 'rgba(205, 214, 226, 0.14)';
  matCtx.lineWidth = 1;
  matCtx.strokeRect(34, 34, 956, 444);

  // Precision armorer grid lines
  matCtx.strokeStyle = 'rgba(205, 214, 226, 0.06)';
  matCtx.lineWidth = 1;
  for (let x = 64; x < 980; x += 32) {
    matCtx.beginPath();
    matCtx.moveTo(x, 34);
    matCtx.lineTo(x, 478);
    matCtx.stroke();
  }
  for (let y = 64; y < 478; y += 32) {
    matCtx.beginPath();
    matCtx.moveTo(34, y);
    matCtx.lineTo(990, y);
    matCtx.stroke();
  }

  // Centerline & magnetic parts tray outlines
  matCtx.strokeStyle = 'rgba(212, 140, 46, 0.22)';
  matCtx.setLineDash([8, 6]);
  matCtx.beginPath();
  matCtx.moveTo(60, 256);
  matCtx.lineTo(964, 256);
  matCtx.stroke();
  matCtx.setLineDash([]);

  // Small hardware organizer trays drawn on mat corners
  matCtx.strokeStyle = 'rgba(205, 214, 226, 0.18)';
  matCtx.lineWidth = 1.5;
  matCtx.strokeRect(52, 48, 176, 74);
  matCtx.strokeRect(796, 48, 176, 74);

  // Metric calibration ruler along bottom edge
  matCtx.fillStyle = 'rgba(220, 227, 236, 0.35)';
  matCtx.strokeStyle = 'rgba(220, 227, 236, 0.26)';
  matCtx.font = '500 11px "IBM Plex Mono", monospace';
  for (let x = 96; x <= 928; x += 16) {
    const isCm = (x - 96) % 64 === 0;
    matCtx.beginPath();
    matCtx.moveTo(x, 466);
    matCtx.lineTo(x, isCm ? 450 : 458);
    matCtx.stroke();
    if (isCm) {
      const mm = ((x - 96) / 64) * 50;
      matCtx.fillText(`${mm}`, x - 6, 444);
    }
  }

  // Technical spec legend on mat
  matCtx.fillStyle = 'rgba(220, 227, 236, 0.32)';
  matCtx.font = '600 13px "IBM Plex Mono", monospace';
  matCtx.fillText('MK-18 MOD 1  ·  5.56 × 45 MM NATO  ·  ARMORER BENCH MAT', 56, 456);

  const workbenchMatMap = new THREE.CanvasTexture(matCanvas);
  workbenchMatMap.colorSpace = THREE.SRGBColorSpace;
  workbenchMatMap.anisotropy = anisotropy;

  // 6. Soft radial contact shadow map
  const [shadowCanvas, shadowCtx] = makeCanvas(256, 256);
  const grad = shadowCtx.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  shadowCtx.fillStyle = grad;
  shadowCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  return {
    metalBump,
    metalRoughness,
    polymerStippleBump,
    knurlBump,
    turretDialMap,
    workbenchMatMap,
    contactShadowMap,
    dispose: () => {
      metalBump.dispose();
      metalRoughness.dispose();
      polymerStippleBump.dispose();
      knurlBump.dispose();
      turretDialMap.dispose();
      workbenchMatMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
