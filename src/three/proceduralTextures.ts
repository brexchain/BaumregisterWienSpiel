import * as THREE from 'three';
import { LeafShape } from '../types/vienna';

export interface ProceduralTextureSet {
  meadowMap: THREE.CanvasTexture;
  parkGrassMap: THREE.CanvasTexture;
  grassBumpMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBumpMap: THREE.CanvasTexture;
  platanusBarkMap: THREE.CanvasTexture;
  birchBarkMap: THREE.CanvasTexture;
  pineBarkMap: THREE.CanvasTexture;
  beechBarkMap: THREE.CanvasTexture;
  foliageLeafMap: THREE.CanvasTexture;
  foliageLeafMaps: Record<LeafShape, THREE.CanvasTexture>;
  leafSprigMaps: Record<LeafShape, THREE.CanvasTexture>;
  gravelPathMap: THREE.CanvasTexture;
  gravelBumpMap: THREE.CanvasTexture;
  stoneWalkMap: THREE.CanvasTexture;
  asphaltRoadMap: THREE.CanvasTexture;
  facadeMap: THREE.CanvasTexture;
  courtAsphaltMap: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  fruitEdibleBadgeMap: THREE.CanvasTexture;
  fruitDangerBadgeMap: THREE.CanvasTexture;
  fruitConditionalBadgeMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Deterministic pseudo-random helper so textures stay crisp & consistent
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  const rand = mulberry32(481886);

  const finalizeColorTex = (
    canvas: HTMLCanvasElement,
    repeatX: number,
    repeatY: number
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    return tex;
  };

  // Linear-space data texture for bump/normal maps (never SRGBColorSpace)
  const finalizeDataTex = (
    canvas: HTMLCanvasElement,
    repeatX: number,
    repeatY: number
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    return tex;
  };

  // Helper for toroidal seamless drawing so zero tile edges ever appear
  const fillWrapped = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    size: number
  ) => {
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const dx = x + ox;
        const dy = y + oy;
        if (dx + w >= 0 && dx <= size && dy + h >= 0 && dy <= size) {
          ctx.fillRect(dx, dy, w, h);
        }
      }
    }
  };

  // 1. Outer meadow / urban ground texture (seamless toroidal)
  const [meadowCanvas, mCtx] = makeCanvas(512, 512);
  mCtx.fillStyle = '#577a42';
  mCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 2.5;
    const shade = rand();
    mCtx.fillStyle =
      shade < 0.34
        ? 'rgba(68, 102, 48, 0.22)'
        : shade < 0.68
        ? 'rgba(104, 138, 76, 0.2)'
        : 'rgba(126, 148, 88, 0.14)';
    fillWrapped(mCtx, x, y, r, r * 1.4, 512);
  }
  const meadowMap = finalizeColorTex(meadowCanvas, 90, 90);

  // 2. Lush park lawn texture & grass bump relief
  const [parkCanvas, pCtx] = makeCanvas(512, 512);
  const [grassBumpCanvas, gbCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = '#4e7e3e';
  pCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const h = 2 + rand() * 4.2;
    const s = rand();
    pCtx.fillStyle =
      s > 0.62
        ? 'rgba(104, 158, 72, 0.25)'
        : s > 0.28
        ? 'rgba(54, 96, 44, 0.22)'
        : 'rgba(142, 174, 88, 0.15)';
    fillWrapped(pCtx, x, y, 1.5, h, 512);

    const gVal = Math.floor(90 + s * 150);
    gbCtx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    fillWrapped(gbCtx, x, y, 1.4, h, 512);
  }
  // Tiny scattered meadow clover/daisy flecks
  for (let i = 0; i < 200; i++) {
    pCtx.fillStyle = rand() > 0.35 ? 'rgba(248, 250, 232, 0.42)' : 'rgba(250, 224, 110, 0.42)';
    fillWrapped(pCtx, rand() * 512, rand() * 512, 2.2, 2.2, 512);
  }
  const parkGrassMap = finalizeColorTex(parkCanvas, 0.11, 0.11);
  const grassBumpMap = finalizeDataTex(grassBumpCanvas, 0.11, 0.11);

  // 3. Standard furrowed oak/maple/linden bark + deep height bump map
  const [barkCanvas, bCtx] = makeCanvas(256, 256);
  const [barkBumpCanvas, bbCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#5a4738';
  bCtx.fillRect(0, 0, 256, 256);
  bbCtx.fillStyle = '#888888';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 640; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 1.5 + rand() * 4.8;
    const h = 18 + rand() * 56;
    const dark = rand() > 0.45;
    bCtx.fillStyle = dark ? 'rgba(34, 24, 17, 0.54)' : 'rgba(132, 112, 92, 0.36)';
    fillWrapped(bCtx, x, y, w, h, 256);

    bbCtx.fillStyle = dark ? 'rgba(25, 25, 25, 0.65)' : 'rgba(235, 235, 235, 0.45)';
    fillWrapped(bbCtx, x, y, w, h, 256);
  }
  const barkMap = finalizeColorTex(barkCanvas, 1, 2);
  const barkBumpMap = finalizeDataTex(barkBumpCanvas, 1, 2);

  // 4. Platanus (London Plane) mottled camo exfoliating bark
  const [platCanvas, plCtx] = makeCanvas(256, 256);
  plCtx.fillStyle = '#b9ad8c';
  plCtx.fillRect(0, 0, 256, 256);
  const platPatches = ['#d8d0b8', '#8d805f', '#6b6147', '#9c9574', '#c9c2a8'];
  for (let i = 0; i < 190; i++) {
    plCtx.fillStyle = platPatches[Math.floor(rand() * platPatches.length)];
    plCtx.beginPath();
    const cx = rand() * 256;
    const cy = rand() * 256;
    const rx = 10 + rand() * 26;
    const ry = 14 + rand() * 34;
    plCtx.ellipse(cx, cy, rx, ry, (rand() - 0.5) * 0.8, 0, Math.PI * 2);
    plCtx.fill();
  }
  const platanusBarkMap = finalizeColorTex(platCanvas, 1, 2);

  // 5. Betula (Silver Birch) paper-white bark with dark horizontal lenticels
  const [birchCanvas, biCtx] = makeCanvas(256, 256);
  biCtx.fillStyle = '#ebe8df';
  biCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const y = rand() * 256;
    const x = rand() * 256;
    const w = 8 + rand() * 36;
    const h = 1 + rand() * 3.2;
    biCtx.fillStyle = rand() > 0.25 ? 'rgba(34, 34, 38, 0.72)' : 'rgba(155, 148, 134, 0.55)';
    biCtx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 24; i++) {
    biCtx.fillStyle = 'rgba(28, 28, 32, 0.85)';
    biCtx.beginPath();
    biCtx.moveTo(rand() * 256, rand() * 256);
    biCtx.lineTo(rand() * 256 + 18, rand() * 256 + 5);
    biCtx.lineTo(rand() * 256 - 10, rand() * 256 + 12);
    biCtx.fill();
  }
  const birchBarkMap = finalizeColorTex(birchCanvas, 1, 2.5);

  // 6. Pinus (Pine) warm reddish-sienna scaly plate bark
  const [pineCanvas, piCtx] = makeCanvas(256, 256);
  piCtx.fillStyle = '#6c3f28';
  piCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 8 + rand() * 20;
    const h = 14 + rand() * 32;
    piCtx.fillStyle =
      rand() > 0.45 ? 'rgba(154, 88, 52, 0.58)' : 'rgba(46, 24, 16, 0.52)';
    piCtx.fillRect(x, y, w, h);
  }
  const pineBarkMap = finalizeColorTex(pineCanvas, 1, 2.5);

  // 7. Fagus / Carpinus smooth silver-gray bark
  const [beechCanvas, beCtx] = makeCanvas(256, 256);
  beCtx.fillStyle = '#8b8e89';
  beCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    beCtx.fillStyle = rand() > 0.5 ? 'rgba(164, 168, 162, 0.35)' : 'rgba(92, 95, 90, 0.32)';
    beCtx.fillRect(rand() * 256, rand() * 256, 16 + rand() * 44, 2 + rand() * 3);
  }
  const beechBarkMap = finalizeColorTex(beechCanvas, 1, 2);

  // 8. Species-distinct leaf canopy & alpha-cutout 3D sprig textures (multiplies cleanly with instanceColor)
  const drawSingleLeafShape = (
    ctx: CanvasRenderingContext2D,
    shape: LeafShape,
    x: number,
    y: number,
    size: number,
    rot: number,
    fill: string,
    veinColor?: string
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();

    if (shape === 'oak') {
      // Deeply lobed oak leaf
      ctx.moveTo(0, size * 0.6);
      ctx.bezierCurveTo(-size * 0.25, size * 0.45, -size * 0.44, size * 0.26, -size * 0.24, size * 0.14);
      ctx.bezierCurveTo(-size * 0.52, size * 0.05, -size * 0.5, -size * 0.2, -size * 0.24, -size * 0.24);
      ctx.bezierCurveTo(-size * 0.4, -size * 0.44, -size * 0.18, -size * 0.65, 0, -size * 0.62);
      ctx.bezierCurveTo(size * 0.18, -size * 0.65, size * 0.4, -size * 0.44, size * 0.24, -size * 0.24);
      ctx.bezierCurveTo(size * 0.5, -size * 0.2, size * 0.52, size * 0.05, size * 0.24, size * 0.14);
      ctx.bezierCurveTo(size * 0.44, size * 0.26, size * 0.25, size * 0.45, 0, size * 0.6);
    } else if (shape === 'maple') {
      // 5-pointed star maple silhouette
      const pts: [number, number][] = [
        [0, -0.66],
        [0.14, -0.26],
        [0.58, -0.34],
        [0.3, -0.02],
        [0.62, 0.28],
        [0.18, 0.24],
        [0.08, 0.54],
        [0, 0.34],
        [-0.08, 0.54],
        [-0.18, 0.24],
        [-0.62, 0.28],
        [-0.3, -0.02],
        [-0.58, -0.34],
        [-0.14, -0.26],
      ];
      ctx.moveTo(pts[0][0] * size, pts[0][1] * size);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * size, pts[i][1] * size);
      ctx.closePath();
    } else if (shape === 'heart') {
      // Linden / Hazel heart leaf
      ctx.moveTo(0, -size * 0.62);
      ctx.bezierCurveTo(size * 0.58, -size * 0.25, size * 0.56, size * 0.45, 0, size * 0.52);
      ctx.bezierCurveTo(-size * 0.56, size * 0.45, -size * 0.58, -size * 0.25, 0, -size * 0.62);
    } else if (shape === 'ginkgo') {
      // Two-lobed maidenhair fan
      ctx.moveTo(0, size * 0.52);
      ctx.lineTo(-size * 0.58, -size * 0.26);
      ctx.quadraticCurveTo(-size * 0.28, -size * 0.58, -size * 0.03, -size * 0.34);
      ctx.lineTo(0, -size * 0.22);
      ctx.lineTo(size * 0.03, -size * 0.34);
      ctx.quadraticCurveTo(size * 0.28, -size * 0.58, size * 0.58, -size * 0.26);
      ctx.closePath();
    } else if (shape === 'willow') {
      // Slender lance ribbon
      ctx.ellipse(0, 0, size * 0.16, size * 0.66, 0, 0, Math.PI * 2);
    } else if (shape === 'compound') {
      // Cluster of 3 narrow pinnate leaflets
      for (const [lx, ly, r, sc] of [
        [0, -0.26, 0, 0.52],
        [-0.26, 0.06, -0.7, 0.46],
        [0.26, 0.06, 0.7, 0.46],
      ] as Array<[number, number, number, number]>) {
        ctx.save();
        ctx.translate(lx * size, ly * size);
        ctx.rotate(r);
        ctx.beginPath();
        ctx.ellipse(0, 0, size * sc * 0.34, size * sc * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    } else if (shape === 'needle') {
      // Conifer radiating needle fan
      for (let k = -3; k <= 3; k++) {
        ctx.save();
        ctx.rotate(k * 0.22);
        ctx.fillRect(-size * 0.04, -size * 0.62, size * 0.08, size * 0.85);
        ctx.restore();
      }
      ctx.restore();
      return;
    } else {
      // Crisp serrated orchard leaf (apple/pear/cherry/plum/apricot)
      ctx.moveTo(0, -size * 0.6);
      ctx.quadraticCurveTo(size * 0.44, -size * 0.16, size * 0.32, size * 0.38);
      ctx.quadraticCurveTo(0, size * 0.55, 0, size * 0.55);
      ctx.quadraticCurveTo(0, size * 0.55, -size * 0.32, size * 0.38);
      ctx.quadraticCurveTo(-size * 0.44, -size * 0.16, 0, -size * 0.6);
    }
    ctx.fill();

    if (veinColor) {
      ctx.strokeStyle = veinColor;
      ctx.lineWidth = Math.max(1.2, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.55);
      ctx.lineTo(0, -size * 0.45);
      ctx.moveTo(0, size * 0.15);
      ctx.lineTo(-size * 0.22, -size * 0.06);
      ctx.moveTo(0, size * 0.15);
      ctx.lineTo(size * 0.22, -size * 0.06);
      ctx.stroke();
    }
    ctx.restore();
  };

  const makeCanopyPatternTex = (shape: LeafShape): THREE.CanvasTexture => {
    const [c, lc] = makeCanvas(256, 256);
    lc.fillStyle = '#8b9485';
    lc.fillRect(0, 0, 256, 256);
    const count = shape === 'needle' ? 880 : 620;
    for (let i = 0; i < count; i++) {
      const cx = rand() * 256;
      const cy = rand() * 256;
      const sz = shape === 'maple' || shape === 'oak' ? 7 + rand() * 9 : 5 + rand() * 7;
      const rot = rand() * Math.PI * 2;
      const lum = Math.floor(118 + rand() * 136);
      const fill = `rgb(${lum}, ${Math.min(255, lum + 12)}, ${Math.max(82, lum - 8)})`;
      drawSingleLeafShape(lc, shape, cx, cy, sz, rot, fill);
    }
    for (let i = 0; i < 240; i++) {
      lc.fillStyle = 'rgba(26, 36, 24, 0.38)';
      lc.beginPath();
      lc.arc(rand() * 256, rand() * 256, 2 + rand() * 4.5, 0, Math.PI * 2);
      lc.fill();
    }
    return finalizeColorTex(c, 1.5, 1.5);
  };

  const makeLeafSprigTex = (shape: LeafShape): THREE.CanvasTexture => {
    const [c, sc] = makeCanvas(256, 256);
    sc.clearRect(0, 0, 256, 256);

    // Central woody twig
    sc.strokeStyle = '#5c4028';
    sc.lineWidth = 8;
    sc.lineCap = 'round';
    sc.beginPath();
    sc.moveTo(128, 246);
    sc.quadraticCurveTo(124, 155, 128, 56);
    sc.stroke();

    const sprigItems: Array<[number, number, number, number]> =
      shape === 'compound'
        ? [
            [128, 62, 54, 0],
            [74, 112, 48, -0.95],
            [182, 112, 48, 0.95],
            [68, 174, 52, -1.05],
            [188, 174, 52, 1.05],
          ]
        : [
            [128, 64, 54, 0],
            [76, 126, 48, -0.78],
            [180, 126, 48, 0.78],
            [86, 188, 44, -0.92],
            [170, 188, 44, 0.92],
          ];

    for (let i = 0; i < sprigItems.length; i++) {
      const [lx, ly, lsz, rot] = sprigItems[i];
      const shade = 205 + ((i * 19) % 45);
      drawSingleLeafShape(
        sc,
        shape,
        lx,
        ly,
        lsz,
        rot,
        `rgb(${Math.max(150, shade - 18)}, ${Math.min(255, shade + 10)}, ${Math.max(140, shade - 25)})`,
        'rgba(240, 255, 225, 0.45)'
      );
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  };

  const leafShapes: LeafShape[] = [
    'oak',
    'maple',
    'heart',
    'orchard',
    'compound',
    'ginkgo',
    'willow',
    'needle',
  ];
  const foliageLeafMaps = {} as Record<LeafShape, THREE.CanvasTexture>;
  const leafSprigMaps = {} as Record<LeafShape, THREE.CanvasTexture>;
  for (const ls of leafShapes) {
    foliageLeafMaps[ls] = makeCanopyPatternTex(ls);
    leafSprigMaps[ls] = makeLeafSprigTex(ls);
  }
  const foliageLeafMap = foliageLeafMaps.orchard;

  // 9. Warm Viennese Schotter gravel park path + pebble bump relief
  const [gravelCanvas, gCtx] = makeCanvas(256, 256);
  const [gravelBumpCanvas, grbCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#cdc0a7';
  gCtx.fillRect(0, 0, 256, 256);
  grbCtx.fillStyle = '#808080';
  grbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1 + rand() * 2.4;
    const r = rand();
    gCtx.fillStyle =
      r < 0.35
        ? 'rgba(164, 149, 124, 0.5)'
        : r < 0.72
        ? 'rgba(228, 218, 198, 0.5)'
        : 'rgba(124, 112, 92, 0.38)';
    fillWrapped(gCtx, x, y, s, s, 256);

    const bShade = Math.floor(80 + r * 160);
    grbCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    fillWrapped(grbCtx, x, y, s, s, 256);
  }
  const gravelPathMap = finalizeColorTex(gravelCanvas, 0.22, 0.22);
  const gravelBumpMap = finalizeDataTex(gravelBumpCanvas, 0.22, 0.22);

  // 10. Smooth Viennese sidewalk asphalt/stone
  const [stoneCanvas, stCtx] = makeCanvas(256, 256);
  stCtx.fillStyle = '#aeb2ac';
  stCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    stCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(52,58,54,0.09)';
    fillWrapped(stCtx, rand() * 256, rand() * 256, 2, 2, 256);
  }
  const stoneWalkMap = finalizeColorTex(stoneCanvas, 0.2, 0.2);

  // 10b. Viennese perimeter street asphalt (dark mineral aggregate)
  const [roadCanvas, rdCtx] = makeCanvas(256, 256);
  rdCtx.fillStyle = '#363b40';
  rdCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const shade = rand();
    rdCtx.fillStyle =
      shade > 0.65
        ? 'rgba(130, 138, 146, 0.14)'
        : shade > 0.3
        ? 'rgba(22, 26, 30, 0.18)'
        : 'rgba(84, 92, 98, 0.12)';
    fillWrapped(rdCtx, rand() * 256, rand() * 256, 2, 2, 256);
  }
  const asphaltRoadMap = finalizeColorTex(roadCanvas, 0.18, 0.18);

  // 11. Viennese Gründerzeit building plaster + crisp classical window grid & belt courses
  const [facadeCanvas, fCtx] = makeCanvas(256, 256);
  fCtx.fillStyle = '#ebe3d3';
  fCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    fCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(130,115,92,0.1)';
    fCtx.fillRect(rand() * 256, rand() * 256, 3, 2);
  }
  // Horizontal Gründerzeit stone belt moldings
  for (let row = 0; row < 4; row++) {
    fCtx.fillStyle = '#d3c5ad';
    fCtx.fillRect(0, row * 64, 256, 6);
    fCtx.fillStyle = 'rgba(255,255,255,0.35)';
    fCtx.fillRect(0, row * 64 + 6, 256, 2);
  }
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = col * 64 + 16;
      const wy = row * 64 + 15;
      // Decorative pediment / lintel
      fCtx.fillStyle = '#f8f4ea';
      fCtx.fillRect(wx - 5, wy - 6, 38, 5);
      // Recessed window casing
      fCtx.fillStyle = '#f4efe2';
      fCtx.fillRect(wx - 3, wy - 1, 34, 39);
      // Dark reflective glass pane
      fCtx.fillStyle = '#334150';
      fCtx.fillRect(wx, wy, 28, 34);
      // Subtle upper sky reflection gradient
      fCtx.fillStyle = 'rgba(148, 184, 214, 0.22)';
      fCtx.fillRect(wx + 2, wy + 2, 24, 13);
      // Classical Viennese cross mullion
      fCtx.fillStyle = '#dcd9cf';
      fCtx.fillRect(wx + 13, wy, 2, 34);
      fCtx.fillRect(wx, wy + 13, 28, 2);
      // Stone sill
      fCtx.fillStyle = '#c8baa0';
      fCtx.fillRect(wx - 4, wy + 35, 36, 4);
    }
  }
  const facadeMap = finalizeColorTex(facadeCanvas, 0.12, 0.08);

  // 12. Sport court asphalt texture
  const [courtCanvas, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#38434a';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    cCtx.fillStyle =
      rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    cCtx.fillRect(x, y, 2, 2);
  }
  const courtAsphaltMap = finalizeColorTex(courtCanvas, 1, 1);

  // 13. Seamless animated water normal map for river ripples & sun sparkle
  const [waterCanvas, wCtx] = makeCanvas(256, 256);
  const wImg = wCtx.createImageData(256, 256);
  const wData = wImg.data;
  for (let py = 0; py < 256; py++) {
    for (let px = 0; px < 256; px++) {
      const u = (px / 256) * Math.PI * 2;
      const v = (py / 256) * Math.PI * 2;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.4 +
        Math.cos(u * 7 - v * 5) * 0.25 +
        Math.sin(u * 11 + v * 3) * 0.15;
      const dy =
        Math.sin(v * 5 + u * 2) * 0.4 +
        Math.cos(v * 8 - u * 4) * 0.25 +
        Math.cos(v * 10 + u * 6) * 0.15;
      const len = Math.hypot(dx, dy, 1.8) || 1;
      const idx = (py * 256 + px) * 4;
      wData[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      wData[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      wData[idx + 2] = Math.round(((1.8 / len) * 0.5 + 0.5) * 255);
      wData[idx + 3] = 255;
    }
  }
  wCtx.putImageData(wImg, 0, 0);
  const waterNormalMap = finalizeDataTex(waterCanvas, 6, 2);

  // 14. Soft radial contact shadow
  const [shadowCanvas, sCtx] = makeCanvas(128, 128);
  const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 18, 12, 0.58)');
  grad.addColorStop(0.5, 'rgba(10, 18, 12, 0.26)');
  grad.addColorStop(1, 'rgba(10, 18, 12, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  // 15. Fruit Safety Badges mounted directly on 3D fruits (Edible / Danger / Conditional)
  const makeBadgeTex = (drawFn: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    drawFn(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = aniso;
    return tex;
  };

  // Edible green checkmark circle badge
  const fruitEdibleBadgeMap = makeBadgeTex((ctx) => {
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.fillStyle = '#052e16';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(64, 64, 48, 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Bold crisp checkmark
    ctx.beginPath();
    ctx.moveTo(39, 66);
    ctx.lineTo(56, 84);
    ctx.lineTo(90, 44);
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });

  // Poisonous red danger triangle sign
  const fruitDangerBadgeMap = makeBadgeTex((ctx) => {
    const drawTri = (pad: number) => {
      ctx.beginPath();
      ctx.moveTo(64, 10 + pad);
      ctx.lineTo(118 - pad, 110 - pad * 0.6);
      ctx.lineTo(10 + pad, 110 - pad * 0.6);
      ctx.closePath();
    };
    drawTri(0);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#280505';
    ctx.stroke();

    drawTri(4);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Exclamation danger icon
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(57, 41, 14, 34, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(64, 91, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Conditional amber caution diamond sign
  const fruitConditionalBadgeMap = makeBadgeTex((ctx) => {
    ctx.beginPath();
    ctx.moveTo(64, 8);
    ctx.lineTo(120, 64);
    ctx.lineTo(64, 120);
    ctx.lineTo(8, 64);
    ctx.closePath();
    ctx.fillStyle = '#451a03';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(64, 15);
    ctx.lineTo(113, 64);
    ctx.lineTo(64, 113);
    ctx.lineTo(15, 64);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.roundRect(58, 36, 12, 32, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(64, 84, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  return {
    meadowMap,
    parkGrassMap,
    grassBumpMap,
    barkMap,
    barkBumpMap,
    platanusBarkMap,
    birchBarkMap,
    pineBarkMap,
    beechBarkMap,
    foliageLeafMap,
    foliageLeafMaps,
    leafSprigMaps,
    gravelPathMap,
    gravelBumpMap,
    stoneWalkMap,
    asphaltRoadMap,
    facadeMap,
    courtAsphaltMap,
    waterNormalMap,
    contactShadowMap,
    fruitEdibleBadgeMap,
    fruitDangerBadgeMap,
    fruitConditionalBadgeMap,
    dispose: () => {
      meadowMap.dispose();
      parkGrassMap.dispose();
      grassBumpMap.dispose();
      barkMap.dispose();
      barkBumpMap.dispose();
      platanusBarkMap.dispose();
      birchBarkMap.dispose();
      pineBarkMap.dispose();
      beechBarkMap.dispose();
      Object.values(foliageLeafMaps).forEach((t) => t.dispose());
      Object.values(leafSprigMaps).forEach((t) => t.dispose());
      gravelPathMap.dispose();
      gravelBumpMap.dispose();
      stoneWalkMap.dispose();
      asphaltRoadMap.dispose();
      facadeMap.dispose();
      courtAsphaltMap.dispose();
      waterNormalMap.dispose();
      contactShadowMap.dispose();
      fruitEdibleBadgeMap.dispose();
      fruitDangerBadgeMap.dispose();
      fruitConditionalBadgeMap.dispose();
    },
  };
}
