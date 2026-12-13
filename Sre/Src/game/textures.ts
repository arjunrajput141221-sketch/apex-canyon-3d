import * as THREE from 'three';
import { TimeOfDay, TrackTheme } from './types';

export interface ProceduralTextureSet {
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  parkGrassAlbedo: THREE.CanvasTexture;
  cityFacadeAlbedo: THREE.CanvasTexture;
  cityFacadeEmissive: THREE.CanvasTexture;
  carbonAlbedo: THREE.CanvasTexture;
  barrierAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  radialLightPool: THREE.CanvasTexture;
  boostPadAlbedo: THREE.CanvasTexture;
  skyDomeTexture: THREE.CanvasTexture;
  updateSkyGradient: (topHex: number, horizonHex: number, timeOfDay?: TimeOfDay) => void;
  updateGroundTheme: (theme: TrackTheme) => void;
  updateRoadWeather: (rainy: boolean) => void;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(maxAnisotropy, 16));

  // 1. 4-Lane City Expressway Asphalt (Albedo + Dynamic Dry/Wet Roughness)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  const asphaltAlbedo = new THREE.CanvasTexture(roadCanvas);
  asphaltAlbedo.colorSpace = THREE.SRGBColorSpace;
  asphaltAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  asphaltAlbedo.wrapT = THREE.RepeatWrapping;
  asphaltAlbedo.repeat.set(1, 14);
  asphaltAlbedo.anisotropy = aniso;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rgCtx = roughCanvas.getContext('2d')!;
  const asphaltRoughness = new THREE.CanvasTexture(roughCanvas);
  asphaltRoughness.wrapS = THREE.RepeatWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;
  asphaltRoughness.repeat.set(2, 18);
  asphaltRoughness.anisotropy = aniso;

  let currentRainState: boolean | null = null;
  const updateRoadWeather = (rainy: boolean) => {
    if (currentRainState === rainy) return;
    currentRainState = rainy;

    // Albedo tarmac base (darker slick asphalt when wet)
    rCtx.fillStyle = rainy ? '#131720' : '#20252f';
    rCtx.fillRect(0, 0, 512, 512);

    // Subtle tire wear tracks & wet sheen tracks
    const laneCenters = [88, 192, 320, 424];
    laneCenters.forEach((cx) => {
      const grad = rCtx.createLinearGradient(cx - 34, 0, cx + 34, 0);
      grad.addColorStop(0, 'rgba(8, 10, 14, 0)');
      grad.addColorStop(0.28, rainy ? 'rgba(6, 9, 15, 0.52)' : 'rgba(12, 14, 18, 0.36)');
      grad.addColorStop(0.5, rainy ? 'rgba(38, 48, 68, 0.24)' : 'rgba(18, 20, 26, 0.14)');
      grad.addColorStop(0.72, rainy ? 'rgba(6, 9, 15, 0.52)' : 'rgba(12, 14, 18, 0.36)');
      grad.addColorStop(1, 'rgba(8, 10, 14, 0)');
      rCtx.fillStyle = grad;
      rCtx.fillRect(cx - 36, 0, 72, 512);
    });

    // Asphalt aggregate grain
    for (let i = 0; i < 5500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = (rainy ? 18 : 28) + Math.floor(Math.random() * 28);
      rCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      rCtx.fillRect(x, y, 2, 2);
    }

    // Concrete shoulders & drainage gutter lines
    rCtx.fillStyle = rainy ? '#334155' : '#475569';
    rCtx.fillRect(0, 0, 20, 512);
    rCtx.fillRect(492, 0, 20, 512);
    rCtx.fillStyle = rainy ? '#1e293b' : '#334155';
    rCtx.fillRect(19, 0, 4, 512);
    rCtx.fillRect(489, 0, 4, 512);

    // Crisp solid white edge lines
    rCtx.fillStyle = '#f8fafc';
    rCtx.fillRect(25, 0, 8, 512);
    rCtx.fillRect(479, 0, 8, 512);

    // Center double amber median line
    rCtx.fillStyle = '#f59e0b';
    rCtx.fillRect(247, 0, 6, 512);
    rCtx.fillRect(259, 0, 6, 512);

    // Dashed white lane dividers + reflective cat's-eye highway studs
    for (let y = 16; y < 512; y += 128) {
      rCtx.fillStyle = '#e2e8f0';
      rCtx.fillRect(138, y, 6, 68);
      rCtx.fillRect(368, y, 6, 68);

      // Reflective cat's-eye studs
      rCtx.fillStyle = '#fef08a';
      rCtx.fillRect(139, y + 92, 4, 6);
      rCtx.fillRect(369, y + 92, 4, 6);
      rCtx.fillStyle = '#f87171';
      rCtx.fillRect(253, y + 40, 6, 6);
    }

    asphaltAlbedo.needsUpdate = true;

    // Roughness map: dry high-grip matte vs wet mirror-like puddle streaks
    rgCtx.fillStyle = rainy ? '#4a4a4a' : '#c6c6c6';
    rgCtx.fillRect(0, 0, 256, 256);

    if (rainy) {
      // Wet specular puddle streaks (near-zero roughness for sharp mirror reflections)
      for (let i = 0; i < 42; i++) {
        const px = Math.random() * 256;
        const py = Math.random() * 256;
        const rx = 8 + Math.random() * 22;
        const ry = 24 + Math.random() * 64;
        const pGrad = rgCtx.createRadialGradient(px, py, 2, px, py, ry);
        pGrad.addColorStop(0, 'rgba(18, 18, 18, 0.92)');
        pGrad.addColorStop(0.65, 'rgba(36, 36, 36, 0.55)');
        pGrad.addColorStop(1, 'rgba(74, 74, 74, 0)');
        rgCtx.fillStyle = pGrad;
        rgCtx.beginPath();
        rgCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        rgCtx.fill();
      }
      for (let i = 0; i < 1600; i++) {
        const v = 35 + Math.floor(Math.random() * 55);
        rgCtx.fillStyle = `rgb(${v},${v},${v})`;
        rgCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
      }
    } else {
      for (let i = 0; i < 2800; i++) {
        const v = 155 + Math.floor(Math.random() * 80);
        rgCtx.fillStyle = `rgb(${v},${v},${v})`;
        rgCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
    }
    asphaltRoughness.needsUpdate = true;
  };
  updateRoadWeather(false);

  // 2. Dynamic Ground Texture (Park Grass / Coastal Ocean / Desert Sand / Neon Grid)
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 256;
  grassCanvas.height = 256;
  const gCtx = grassCanvas.getContext('2d')!;
  const parkGrassAlbedo = new THREE.CanvasTexture(grassCanvas);
  parkGrassAlbedo.colorSpace = THREE.SRGBColorSpace;
  parkGrassAlbedo.wrapS = THREE.RepeatWrapping;
  parkGrassAlbedo.wrapT = THREE.RepeatWrapping;
  parkGrassAlbedo.repeat.set(20, 32);
  parkGrassAlbedo.anisotropy = aniso;

  const updateGroundTheme = (theme: TrackTheme) => {
    if (theme === 'coastal') {
      gCtx.fillStyle = '#0c526a';
      gCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 14) {
        gCtx.fillStyle = y % 28 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(8, 47, 73, 0.38)';
        gCtx.fillRect(0, y, 256, 6);
      }
      for (let i = 0; i < 1200; i++) {
        gCtx.fillStyle = 'rgba(186, 230, 253, 0.18)';
        gCtx.fillRect(Math.random() * 256, Math.random() * 256, 12, 2);
      }
    } else if (theme === 'desert') {
      gCtx.fillStyle = '#a45b35';
      gCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 10) {
        gCtx.fillStyle = y % 20 === 0 ? 'rgba(217, 138, 86, 0.32)' : 'rgba(115, 56, 28, 0.3)';
        gCtx.fillRect(0, y, 256, 5);
      }
      for (let i = 0; i < 2000; i++) {
        gCtx.fillStyle = Math.random() > 0.5 ? 'rgba(245, 180, 120, 0.22)' : 'rgba(92, 42, 20, 0.22)';
        gCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
    } else if (theme === 'neonGrid') {
      gCtx.fillStyle = '#060a14';
      gCtx.fillRect(0, 0, 256, 256);
      gCtx.strokeStyle = 'rgba(34, 211, 238, 0.52)';
      gCtx.lineWidth = 3;
      for (let x = 0; x <= 256; x += 64) {
        gCtx.beginPath();
        gCtx.moveTo(x, 0);
        gCtx.lineTo(x, 256);
        gCtx.stroke();
      }
      for (let y = 0; y <= 256; y += 64) {
        gCtx.beginPath();
        gCtx.moveTo(0, y);
        gCtx.lineTo(256, y);
        gCtx.stroke();
      }
    } else {
      gCtx.fillStyle = '#295424';
      gCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) {
        gCtx.fillStyle = y % 32 === 0 ? 'rgba(63, 118, 46, 0.4)' : 'rgba(28, 62, 24, 0.35)';
        gCtx.fillRect(0, y, 256, 8);
      }
      for (let i = 0; i < 2200; i++) {
        gCtx.fillStyle = Math.random() > 0.5 ? 'rgba(90, 150, 62, 0.28)' : 'rgba(22, 48, 20, 0.28)';
        gCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
    }
    parkGrassAlbedo.needsUpdate = true;
  };
  updateGroundTheme('city');

  // 3. Detailed City Skyscraper Architectural Curtain-Wall Facade (Albedo + Emissive)
  const facadeCanvas = document.createElement('canvas');
  facadeCanvas.width = 256;
  facadeCanvas.height = 512;
  const fCtx = facadeCanvas.getContext('2d')!;
  fCtx.fillStyle = '#242c3c';
  fCtx.fillRect(0, 0, 256, 512);

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const eCtx = emCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  // Subtle vertical structural pilasters
  for (let col = 0; col < 256; col += 64) {
    fCtx.fillStyle = '#181e2a';
    fCtx.fillRect(col, 0, 6, 512);
  }

  for (let row = 10; row < 502; row += 18) {
    // Floor slab band
    fCtx.fillStyle = '#19202e';
    fCtx.fillRect(0, row + 12, 256, 6);

    // Mechanical penthouse/sky-lobby glowing accent bands
    const isAccentBand = row === 10 || row === 226;
    for (let col = 10; col < 246; col += 20) {
      const litRoll = Math.random();
      const winColor = isAccentBand
        ? '#7dd3fc'
        : litRoll > 0.74
          ? '#fde68a'
          : litRoll > 0.44
            ? '#bae6fd'
            : '#334155';
      fCtx.fillStyle = winColor;
      fCtx.fillRect(col, row, 14, 10);

      // Subtle window pane reflection diagonal sheen
      fCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      fCtx.fillRect(col + 1, row + 1, 5, 8);

      if (isAccentBand || litRoll > 0.44) {
        eCtx.fillStyle = isAccentBand
          ? '#38bdf8'
          : litRoll > 0.74
            ? '#fbbf24'
            : '#7dd3fc';
        eCtx.fillRect(col, row, 14, 10);
      }
    }
  }

  const cityFacadeAlbedo = new THREE.CanvasTexture(facadeCanvas);
  cityFacadeAlbedo.colorSpace = THREE.SRGBColorSpace;
  cityFacadeAlbedo.wrapS = THREE.RepeatWrapping;
  cityFacadeAlbedo.wrapT = THREE.RepeatWrapping;
  cityFacadeAlbedo.anisotropy = aniso;

  const cityFacadeEmissive = new THREE.CanvasTexture(emCanvas);
  cityFacadeEmissive.colorSpace = THREE.SRGBColorSpace;
  cityFacadeEmissive.wrapS = THREE.RepeatWrapping;
  cityFacadeEmissive.wrapT = THREE.RepeatWrapping;
  cityFacadeEmissive.anisotropy = aniso;

  // 4. Carbon Fiber Weave
  const carbonCanvas = document.createElement('canvas');
  carbonCanvas.width = 64;
  carbonCanvas.height = 64;
  const cCtx = carbonCanvas.getContext('2d')!;
  cCtx.fillStyle = '#14171f';
  cCtx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      cCtx.fillStyle = (x + y) % 16 === 0 ? '#232836' : '#191d27';
      cCtx.fillRect(x, y, 4, 4);
      cCtx.fillRect(x + 4, y + 4, 4, 4);
    }
  }
  const carbonAlbedo = new THREE.CanvasTexture(carbonCanvas);
  carbonAlbedo.colorSpace = THREE.SRGBColorSpace;
  carbonAlbedo.wrapS = THREE.RepeatWrapping;
  carbonAlbedo.wrapT = THREE.RepeatWrapping;
  carbonAlbedo.repeat.set(6, 6);
  carbonAlbedo.anisotropy = aniso;

  // 5. Hazard Barrier Stripes
  const barCanvas = document.createElement('canvas');
  barCanvas.width = 256;
  barCanvas.height = 64;
  const bCtx = barCanvas.getContext('2d')!;
  bCtx.fillStyle = '#f59e0b';
  bCtx.fillRect(0, 0, 256, 64);
  bCtx.fillStyle = '#14161c';
  for (let x = -64; x < 320; x += 48) {
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x + 24, 0);
    bCtx.lineTo(x + 56, 64);
    bCtx.lineTo(x + 32, 64);
    bCtx.closePath();
    bCtx.fill();
  }
  const barrierAlbedo = new THREE.CanvasTexture(barCanvas);
  barrierAlbedo.colorSpace = THREE.SRGBColorSpace;
  barrierAlbedo.anisotropy = aniso;

  // 6. Contact Shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sCtx = shCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 12, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 7. Streetlamp Ground Light Pool Halo
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = 128;
  poolCanvas.height = 128;
  const lpCtx = poolCanvas.getContext('2d')!;
  const lpGrad = lpCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  lpGrad.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
  lpGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.28)');
  lpGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  lpCtx.fillStyle = lpGrad;
  lpCtx.fillRect(0, 0, 128, 128);
  const radialLightPool = new THREE.CanvasTexture(poolCanvas);
  radialLightPool.colorSpace = THREE.SRGBColorSpace;

  // 8. Boost Pad Chevron Texture
  const padCanvas = document.createElement('canvas');
  padCanvas.width = 128;
  padCanvas.height = 256;
  const pCtx = padCanvas.getContext('2d')!;
  pCtx.fillStyle = '#091522';
  pCtx.fillRect(0, 0, 128, 256);
  pCtx.strokeStyle = '#38bdf8';
  pCtx.lineWidth = 10;
  for (let y = 40; y <= 220; y += 60) {
    pCtx.beginPath();
    pCtx.moveTo(20, y + 26);
    pCtx.lineTo(64, y);
    pCtx.lineTo(108, y + 26);
    pCtx.stroke();
  }
  const boostPadAlbedo = new THREE.CanvasTexture(padCanvas);
  boostPadAlbedo.colorSpace = THREE.SRGBColorSpace;
  boostPadAlbedo.anisotropy = aniso;

  // 9. Atmospheric Sky Dome Canvas (Sunrise / Sunset / Day / Night + Stars & Clouds)
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 256;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d')!;
  const skyDomeTexture = new THREE.CanvasTexture(skyCanvas);
  skyDomeTexture.colorSpace = THREE.SRGBColorSpace;

  const updateSkyGradient = (
    topHex: number,
    horizonHex: number,
    timeOfDay: TimeOfDay = 'day'
  ) => {
    const top = new THREE.Color(topHex);
    const hor = new THREE.Color(horizonHex);
    const mid = top.clone().lerp(hor, 0.54);
    const low = hor.clone().multiplyScalar(0.5);

    const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, `#${top.getHexString()}`);
    grad.addColorStop(0.36, `#${mid.getHexString()}`);
    grad.addColorStop(0.62, `#${hor.getHexString()}`);
    grad.addColorStop(1.0, `#${low.getHexString()}`);
    skyCtx.fillStyle = grad;
    skyCtx.fillRect(0, 0, 256, 256);

    // Horizon solar/dusk atmospheric bloom
    if (timeOfDay === 'sunrise' || timeOfDay === 'sunset') {
      const bloomColor = timeOfDay === 'sunrise' ? 'rgba(254, 240, 138, 0.45)' : 'rgba(251, 146, 60, 0.42)';
      const rGrad = skyCtx.createRadialGradient(128, 152, 6, 128, 152, 92);
      rGrad.addColorStop(0, bloomColor);
      rGrad.addColorStop(0.5, 'rgba(253, 186, 116, 0.16)');
      rGrad.addColorStop(1, 'rgba(253, 186, 116, 0)');
      skyCtx.fillStyle = rGrad;
      skyCtx.fillRect(0, 56, 256, 175);
    }

    // Crisp pinpoint stars in night upper sky
    if (timeOfDay === 'night') {
      for (let i = 0; i < 110; i++) {
        const sx = (Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453)) * 256;
        const sy = ((Math.sin(i * 78.233) * 19341.123 - Math.floor(Math.sin(i * 78.233) * 19341.123)) * 105);
        const alpha = 0.35 + (i % 5) * 0.14;
        skyCtx.fillStyle = i % 7 === 0 ? `rgba(186, 230, 253, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
        skyCtx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
      }
    }

    // Soft atmospheric cloud wisps
    const cloudAlpha = timeOfDay === 'night' ? 0.08 : 0.18;
    skyCtx.fillStyle = timeOfDay === 'sunset'
      ? `rgba(254, 215, 170, ${cloudAlpha})`
      : timeOfDay === 'sunrise'
        ? `rgba(254, 249, 195, ${cloudAlpha})`
        : `rgba(255, 255, 255, ${cloudAlpha})`;
    for (let i = 0; i < 10; i++) {
      const cx = (i * 53 + 20) % 256;
      const cy = 62 + ((i * 19) % 52);
      skyCtx.beginPath();
      skyCtx.ellipse(cx, cy, 28 + (i % 3) * 14, 4 + (i % 2) * 2, 0, 0, Math.PI * 2);
      skyCtx.fill();
    }

    skyDomeTexture.needsUpdate = true;
  };

  updateSkyGradient(0x1d4ed8, 0x93c5fd, 'day');

  return {
    asphaltAlbedo,
    asphaltRoughness,
    parkGrassAlbedo,
    cityFacadeAlbedo,
    cityFacadeEmissive,
    carbonAlbedo,
    barrierAlbedo,
    contactShadow,
    radialLightPool,
    boostPadAlbedo,
    skyDomeTexture,
    updateSkyGradient,
    updateGroundTheme,
    updateRoadWeather,
    dispose: () => {
      asphaltAlbedo.dispose();
      asphaltRoughness.dispose();
      parkGrassAlbedo.dispose();
      cityFacadeAlbedo.dispose();
      cityFacadeEmissive.dispose();
      carbonAlbedo.dispose();
      barrierAlbedo.dispose();
      contactShadow.dispose();
      radialLightPool.dispose();
      boostPadAlbedo.dispose();
      skyDomeTexture.dispose();
    },
  };
}
