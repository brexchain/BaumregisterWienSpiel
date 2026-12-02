import * as THREE from 'three';
import {
  FestivalEggItem,
  FestivalStageItem,
  FestivalStandItem,
  FestivalThemeId,
} from '../types/vienna';
import { buildParkCharacter, CharacterRig } from './proceduralActors';

function makeFestivalSignTex(
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex = '#111827'
): { tex: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  drawFestivalBannerCanvas(canvas, title, subtitle, accentHex, bgHex);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, canvas };
}

export function drawFestivalBannerCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex = '#111827'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 16);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(22, 22, canvas.width - 44, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 30), canvas.width / 2, 74);

  ctx.fillStyle = '#fde68a';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle.slice(0, 44), canvas.width / 2, 128);
}

/**
 * Architectural Viennese building signboard mounted flush on exterior building walls
 * so landmark names, street names, and house numbers are readable directly in 3D.
 */
export function buildBuildingFacadeSign(
  nameText: string,
  addressText: string,
  widthMeters = 9.5,
  isMuseum = false
): THREE.Group {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isMuseum ? '#1c1917' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(4, 4, 632, 184, 14);
    ctx.fill();

    ctx.strokeStyle = isMuseum ? '#f59e0b' : '#cbd5e1';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = isMuseum ? '#fef3c7' : '#ffffff';
    ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cleanTitle = nameText.length > 26 ? `${nameText.slice(0, 25)}…` : nameText;
    ctx.fillText(cleanTitle, 320, 74);

    ctx.fillStyle = isMuseum ? '#fbbf24' : '#93c5fd';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    const cleanAddr = addressText.length > 34 ? `${addressText.slice(0, 33)}…` : addressText;
    ctx.fillText(cleanAddr || 'Wien · Historic Building', 320, 134);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const boardW = THREE.MathUtils.clamp(widthMeters, 6.2, 14.5);
  const boardH = boardW * 0.3;

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.3, boardH + 0.25, 0.24),
    new THREE.MeshStandardMaterial({
      color: isMuseum ? 0x78350f : 0x334155,
      roughness: 0.45,
      metalness: 0.5,
    })
  );
  group.add(backing);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, boardH),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  face.position.z = 0.135;
  group.add(face);

  return group;
}

export interface FestivalEggRig {
  root: THREE.Group;
  orb: THREE.Mesh;
  halo: THREE.Mesh;
  item: FestivalEggItem;
}

/**
 * Discoverable Golden Straßenfest Easter Egg placed along a perimeter street edge.
 */
export function buildFestivalEasterEggModel(
  item: FestivalEggItem,
  castShadow: boolean
): FestivalEggRig {
  const root = new THREE.Group();
  root.position.set(item.x, 0, item.z);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.45, 14),
    new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.5, metalness: 0.3 })
  );
  base.position.y = 0.225;
  base.castShadow = castShadow;
  root.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.08, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.55,
      metalness: 0.75,
    })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.46;
  root.add(rim);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.85, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  root.add(halo);

  // Stylized Golden Festival Egg (octahedral gem + egg sphere)
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.8,
    })
  );
  orb.scale.set(1, 1.32, 1);
  orb.position.y = 1.35;
  orb.castShadow = castShadow;
  root.add(orb);

  // Festive colored ribbon band around egg
  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.47, 0.055, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  ribbon.rotation.x = Math.PI / 2;
  orb.add(ribbon);

  const { tex } = makeFestivalSignTex(
    'STRASSENFEST EGG',
    'Touch or Press E to Unlock!',
    '#facc15',
    '#1e1b4b'
  );
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 0.85),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.55, 0);
  root.add(sign);

  root.userData = { kind: 'festival-egg', item };
  return { root, orb, halo, item };
}

/**
 * Viennese street fest food/drink booth ("Standl") with striped awning & treats.
 */
export function buildFestivalFoodStandModel(
  stand: FestivalStandItem,
  accentHex: number,
  yaw: number,
  castShadow: boolean
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(stand.x, 0, stand.z);
  root.rotation.y = yaw;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.86 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const awningMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.55 });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.75,
    roughness: 0.25,
  });

  // Timber counter + lower panels
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.75), woodMat);
  counter.position.set(0, 0.525, 0);
  counter.castShadow = castShadow;
  counter.receiveShadow = true;
  root.add(counter);

  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 1.95), whiteMat);
  tabletop.position.set(0, 1.08, 0.08);
  root.add(tabletop);

  // 4 Corner poles + striped awning roof
  for (const px of [-1.62, 1.62]) {
    for (const pz of [-0.82, 0.82]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.55, 6), woodMat);
      pole.position.set(px, 1.28, pz);
      pole.castShadow = castShadow;
      root.add(pole);
    }
  }

  for (let s = 0; s < 5; s++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.14, 2.25),
      s % 2 === 0 ? awningMat : whiteMat
    );
    strip.position.set(-1.4 + s * 0.7, 2.6, 0.06);
    strip.rotation.x = 0.16;
    strip.castShadow = castShadow;
    root.add(strip);
  }

  // Treats on counter: Punsch kettle, mugs, and golden snacks
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.36, 10), copperMat);
  kettle.position.set(-0.9, 1.3, 0.15);
  root.add(kettle);

  for (let m = 0; m < 4; m++) {
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.08, 0.18, 8),
      m % 2 === 0 ? awningMat : whiteMat
    );
    mug.position.set(-0.15 + m * 0.36, 1.22, 0.48);
    root.add(mug);
  }
  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.05, 10),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  );
  platter.position.set(0.85, 1.15, 0.05);
  root.add(platter);

  // Vendor NPC smiling behind counter
  const vendor = buildParkCharacter({
    jacketColor: accentHex,
    pantsColor: 0x1e293b,
    hatColor: 0xf8fafc,
    castShadow,
  });
  vendor.root.position.set(0, 0, -0.45);
  root.add(vendor.root);

  const accentHexCss = `#${accentHex.toString(16).padStart(6, '0')}`;
  const { tex } = makeFestivalSignTex(stand.name, stand.treatLabel, accentHexCss);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.0),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  signMesh.position.set(0, 3.15, 0.9);
  root.add(signMesh);

  root.userData = { kind: 'festival-stand', item: stand };
  return root;
}

export interface FestivalStageRig {
  root: THREE.Group;
  musicians: CharacterRig[];
  spotlights: THREE.Mesh[];
  bannerCanvas: HTMLCanvasElement;
  bannerTex: THREE.CanvasTexture;
  stageItem: FestivalStageItem;
}

const FESTIVAL_THEME_LABELS: Record<FestivalThemeId, { title: string; subtitle: string; hex: string }> = {
  reindorfgassenfest: {
    title: 'REINDORFGASSENFEST · MUSIKBÜHNE',
    subtitle: 'Wien 15 · Mozart · Beethoven · Bach Live!',
    hex: '#f59e0b',
  },
  schwendermarkt: {
    title: 'SCHWENDERMARKT FEST · BÜHNE',
    subtitle: 'Grätzel-Kulinarik & Klassik Open Air',
    hex: '#10b981',
  },
  mariahilfer: {
    title: 'MARIAHILFER GRÄTZELFEST',
    subtitle: 'Straße Frei! Wiener Klassik & Tanz',
    hex: '#ec4899',
  },
};

export function updateStageBannerTheme(rig: FestivalStageRig, theme: FestivalThemeId, trackLabel: string) {
  const info = FESTIVAL_THEME_LABELS[theme];
  drawFestivalBannerCanvas(
    rig.bannerCanvas,
    info.title,
    `Now Playing: ${trackLabel}`,
    info.hex,
    '#0f172a'
  );
  rig.bannerTex.needsUpdate = true;
}

/**
 * Grand open-air Straßenfest Musikbühne concert stage with classical ensemble & spotlights.
 */
export function buildFestivalStageModel(
  stageItem: FestivalStageItem,
  theme: FestivalThemeId,
  yaw: number,
  castShadow: boolean
): FestivalStageRig {
  const root = new THREE.Group();
  root.position.set(stageItem.x, 0, stageItem.z);
  root.rotation.y = yaw;

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.85 });
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.75,
    roughness: 0.3,
  });
  const speakerMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });

  // Elevated stage deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.8, 5.4), deckMat);
  deck.position.y = 0.4;
  deck.castShadow = castShadow;
  deck.receiveShadow = true;
  root.add(deck);

  // Stage front stairs
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 0.9), deckMat);
  step.position.set(0, 0.2, 3.15);
  root.add(step);

  // 4 Truss towers + roof canopy
  for (const px of [-4.05, 4.05]) {
    for (const pz of [-2.35, 2.35]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.8, 0.28), trussMat);
      col.position.set(px, 3.2, pz);
      col.castShadow = castShadow;
      root.add(col);
    }
  }
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.25, 5.8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  canopy.position.y = 5.65;
  canopy.castShadow = castShadow;
  root.add(canopy);

  // Left & Right PA Speaker Stacks
  for (const sx of [-4.9, 4.9]) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.0), speakerMat);
    stack.position.set(sx, 1.6, 1.2);
    stack.castShadow = castShadow;
    root.add(stack);
  }

  // Concert grand keyboard on center-left + 3 classical musicians
  const piano = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.1), speakerMat);
  piano.position.set(-1.5, 1.25, -0.4);
  root.add(piano);

  const musicians: CharacterRig[] = [];
  const stageColors = [0x0f172a, 0x312e81, 0x7f1d1d];
  const positions = [
    [-1.5, 0.8, -1.2],
    [0.2, 0.8, 0.4],
    [2.1, 0.8, -0.2],
  ];
  for (let i = 0; i < 3; i++) {
    const m = buildParkCharacter({
      jacketColor: stageColors[i],
      pantsColor: 0x09090b,
      castShadow,
    });
    m.root.position.set(positions[i][0], positions[i][1], positions[i][2]);
    root.add(m.root);
    musicians.push(m);
  }

  // Vibrant Stage Spotlights
  const spotColors = [0xfacc15, 0xf43f5e, 0x38bdf8, 0xa855f7];
  const spotlights: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshBasicMaterial({ color: spotColors[i] })
    );
    orb.position.set(-2.7 + i * 1.8, 5.35, 2.35);
    root.add(orb);
    spotlights.push(orb);
  }

  // Wide Concert Banner
  const info = FESTIVAL_THEME_LABELS[theme];
  const { tex: bannerTex, canvas: bannerCanvas } = makeFestivalSignTex(
    info.title,
    info.subtitle,
    info.hex,
    '#0f172a'
  );
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 1.45),
    new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide })
  );
  banner.position.set(0, 6.25, 2.55);
  root.add(banner);

  root.userData = { kind: 'festival-stage', item: stageItem };
  return { root, musicians, spotlights, bannerCanvas, bannerTex, stageItem };
}

/**
 * Festive overhead string lights & colored pennants across a street span.
 */
export function buildFestivalOverheadBunting(spanWidth = 13.0): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 });
  for (const px of [-spanWidth * 0.5, spanWidth * 0.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.9, 8), poleMat);
    pole.position.set(px, 2.45, 0);
    group.add(pole);
  }

  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, spanWidth, 6),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  wire.rotation.z = Math.PI / 2;
  wire.position.set(0, 4.75, 0);
  group.add(wire);

  const colors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x22c55e, 0xa855f7];
  const count = 11;
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) - 0.5;
    const bx = t * (spanWidth - 1.2);
    const sag = -Math.cos(t * Math.PI) * 0.45;
    const bulb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
    );
    bulb.position.set(bx, 4.55 + sag, 0);
    group.add(bulb);
  }

  return group;
}

export interface PoliceStationRig {
  root: THREE.Group;
  name: string;
  x: number;
  z: number;
  curbX: number;
  curbZ: number;
  globeMat: THREE.MeshBasicMaterial;
}

/**
 * Composite Viennese Polizeiinspektion station building with illuminated blue police globe & curb drop-off.
 */
export function buildPoliceStationModel(
  x: number,
  z: number,
  yaw: number,
  name: string,
  address: string,
  castShadow: boolean
): PoliceStationRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  root.rotation.y = yaw;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d3, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55, metalness: 0.15 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.25,
    roughness: 0.15,
    metalness: 0.7,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 });

  // Main building block + plinth + mansard hip roof
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.5, 6.4), roofMat);
  plinth.position.set(0, 0.25, 0);
  plinth.receiveShadow = true;
  root.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(8.0, 4.4, 5.8), stoneMat);
  body.position.set(0, 2.7, 0);
  body.castShadow = castShadow;
  body.receiveShadow = true;
  root.add(body);

  const fasciaBand = new THREE.Mesh(new THREE.BoxGeometry(8.18, 0.42, 5.96), trimMat);
  fasciaBand.position.set(0, 4.65, 0);
  root.add(fasciaBand);

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.4, 1.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 5.8, 0);
  roof.castShadow = castShadow;
  root.add(roof);

  // Entrance canopy + blue glass station doors + upper windows
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.5), trimMat);
  canopy.position.set(0, 3.0, 3.4);
  root.add(canopy);

  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.55, 0.14), glassMat);
  doorGlass.position.set(0, 1.5, 2.92);
  root.add(doorGlass);

  for (const wx of [-2.45, 2.45]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 0.14), glassMat);
    win.position.set(wx, 2.45, 2.92);
    root.add(win);
  }

  // Twin Austrian chrome security bollards on curb edge
  for (const bx of [-2.2, 2.2]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.95, 8), metalMat);
    bollard.position.set(bx, 0.48, 3.9);
    root.add(bollard);
  }

  // Classic illuminated Austrian POLIZEI lantern globe
  const globeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), globeMat);
  globe.position.set(2.05, 3.35, 3.35);
  root.add(globe);

  // Crisp exterior POLIZEIINSPEKTION fascia sign
  const { tex } = makeFestivalSignTex(name.toUpperCase(), address, '#38bdf8', '#0f172a');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.15),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 3.85, 2.98);
  root.add(sign);

  const curbX = x + Math.sin(yaw) * 6.8;
  const curbZ = z + Math.cos(yaw) * 6.8;

  return { root, name, x, z, curbX, curbZ, globeMat };
}

export interface PolicePatrolCarRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  blueLightMat: THREE.MeshBasicMaterial;
  redLightMat: THREE.MeshBasicMaterial;
  headLightMat: THREE.MeshBasicMaterial;
}

/**
 * Detailed 10+ part composite Austrian Wiener Polizei Patrol Car ("Polizeiauto 133") with flashing lightbar & spinning wheels.
 */
export function buildPolicePatrolCarModel(castShadow: boolean): PolicePatrolCarRig {
  const root = new THREE.Group();

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.55,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    roughness: 0.35,
    metalness: 0.35,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.42,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.12,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });

  // Lower silver body + crimson Austrian police stripe
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 4.35), silverMat);
  chassis.position.set(0, 0.58, 0);
  chassis.castShadow = castShadow;
  chassis.receiveShadow = true;
  root.add(chassis);

  const hoodNavy = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.35), navyMat);
  hoodNavy.position.set(0, 0.95, 1.38);
  root.add(hoodNavy);

  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 4.18), crimsonMat);
  sideStripe.position.set(0, 0.56, 0);
  root.add(sideStripe);

  // Upper cabin + sloped windshields
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 2.25), navyMat);
  cabin.position.set(0, 1.24, -0.15);
  cabin.castShadow = castShadow;
  root.add(cabin);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.52, 0.14), glassMat);
  frontGlass.position.set(0, 1.2, 0.96);
  frontGlass.rotation.x = -0.34;
  root.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.48, 0.14), glassMat);
  rearGlass.position.set(0, 1.2, -1.26);
  rearGlass.rotation.x = 0.34;
  root.add(rearGlass);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.44, 1.92), glassMat);
  sideWindows.position.set(0, 1.24, -0.15);
  root.add(sideWindows);

  // Bumpers + glowing headlights + taillights
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.24, 0.22), navyMat);
  frontBumper.position.set(0, 0.34, 2.18);
  root.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.24, 0.22), navyMat);
  rearBumper.position.set(0, 0.34, -2.18);
  root.add(rearBumper);

  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  for (const hx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headLightMat);
    hl.position.set(hx, 0.62, 2.18);
    root.add(hl);
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.16, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tl.position.set(hx, 0.64, -2.18);
    root.add(tl);
  }

  // Crisp POLIZEI door livery plates
  const { tex: doorTex } = makeFestivalSignTex('POLIZEI', 'NOTRUF 133 · WIEN', '#ef4444', '#172554');
  for (const sx of [-0.985, 0.985]) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.44),
      new THREE.MeshBasicMaterial({ map: doorTex, side: THREE.DoubleSide })
    );
    plate.position.set(sx, 0.72, -0.05);
    plate.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(plate);
  }

  // Roof lightbar with alternating flashing BLUE & RED beacon domes
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.34), silverMat);
  barBase.position.set(0, 1.59, -0.05);
  root.add(barBase);

  const blueLightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const redLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), blueLightMat);
  blueBeacon.position.set(-0.34, 1.69, -0.05);
  root.add(blueBeacon);

  const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), redLightMat);
  redBeacon.position.set(0.34, 1.69, -0.05);
  root.add(redBeacon);

  // 4 Wheels with hubcaps
  const wheels: THREE.Mesh[] = [];
  const wheelCoords: Array<[number, number]> = [
    [-0.92, 1.32],
    [0.92, 1.32],
    [-0.92, -1.32],
    [0.92, -1.32],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.36, wz);
    wheel.castShadow = castShadow;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10), rimMat);
    wheel.add(hub);
    root.add(wheel);
    wheels.push(wheel);
  }

  return { root, wheels, blueLightMat, redLightMat, headLightMat };
}

