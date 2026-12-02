import * as THREE from 'three';

export interface FiakerHorseRig {
  group: THREE.Group;
  neckHead: THREE.Group;
  tail: THREE.Mesh;
  legs: THREE.Mesh[];
}

export interface FiakerRig {
  root: THREE.Group;
  wheels: THREE.Group[];
  horses: FiakerHorseRig[];
}

export interface PoliceHelicopterRig {
  root: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  spotlightCone: THREE.Mesh;
  redBeaconMat: THREE.MeshBasicMaterial;
  blueBeaconMat: THREE.MeshBasicMaterial;
}

export interface CompanionDogRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tail: THREE.Mesh;
  legs: THREE.Mesh[];
}

export interface OpenAirKinoRig {
  root: THREE.Group;
  screenCanvas: HTMLCanvasElement;
  screenTex: THREE.CanvasTexture;
  fairyBulbMats: THREE.MeshStandardMaterial[];
  beamMat: THREE.MeshBasicMaterial;
}

export interface WinterIceRinkRig {
  root: THREE.Group;
  skaters: Array<{
    group: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    angle: number;
    rx: number;
    rz: number;
    speed: number;
  }>;
  targets: Array<{
    id: string;
    group: THREE.Group;
    x: number;
    z: number;
    hitTimer: number;
  }>;
}

export interface ParkKioskStandRig {
  root: THREE.Group;
  emberMat: THREE.MeshStandardMaterial;
  flameCone: THREE.Mesh;
}

function makeBoardTexture(
  title: string,
  lines: string[],
  bgHex: string,
  borderHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = accentHex;
    ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 56);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillText(line, 256, 112 + idx * 44);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildFiakerCarriageModel(castShadow: boolean): FiakerRig {
  const root = new THREE.Group();
  root.userData = { kind: 'fiaker', item: { id: 'fiaker-main', name: 'Wiener Fiaker · Two-Horse Landau', x: 0, z: 0 } };

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.25 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.85 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  // Undercarriage frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 2.35), bodyMat);
  chassis.position.set(0, 0.58, -0.55);
  chassis.castShadow = castShadow;
  root.add(chassis);

  // Main carriage tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.72, 1.85), trimMat);
  tub.position.set(0, 0.96, -0.68);
  tub.castShadow = castShadow;
  root.add(tub);

  // Glossy black side molding & brass crest
  const molding = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.88), bodyMat);
  molding.position.set(0, 1.28, -0.68);
  root.add(molding);

  // Tufted passenger seat + open folded Landau canopy behind
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.24, 0.62), leatherMat);
  seat.position.set(0, 1.12, -1.05);
  const foldedHood = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.38, 10, 1, false, 0, Math.PI), bodyMat);
  foldedHood.rotation.z = Math.PI / 2;
  foldedHood.rotation.y = Math.PI / 2;
  foldedHood.position.set(0, 1.48, -1.48);
  root.add(seat, foldedHood);

  // Coachman raised front box & driver with classic black Melone hat
  const driverBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.54, 0.62), bodyMat);
  driverBox.position.set(0, 1.18, 0.42);
  const driverTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.52, 8), bodyMat);
  driverTorso.position.set(0, 1.68, 0.4);
  const driverHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.75 })
  );
  driverHead.position.set(0, 2.04, 0.4);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12), bodyMat);
  hatBrim.position.set(0, 2.15, 0.4);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 10), bodyMat);
  hatCrown.position.set(0, 2.24, 0.4);
  root.add(driverBox, driverTorso, driverHead, hatBrim, hatCrown);

  // Brass coach lanterns
  for (const sx of [-0.74, 0.74]) {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), brassMat);
    lantern.position.set(sx, 1.56, 0.34);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.3 })
    );
    bulb.position.set(sx, 1.56, 0.36);
    root.add(lantern, bulb);
  }

  // 4 Spoked rotating wheels (smaller front, tall rear)
  const wheels: THREE.Group[] = [];
  const wheelDefs = [
    { x: -0.78, y: 0.42, z: 0.32, r: 0.42 },
    { x: 0.78, y: 0.42, z: 0.32, r: 0.42 },
    { x: -0.8, y: 0.56, z: -1.25, r: 0.56 },
    { x: 0.8, y: 0.56, z: -1.25, r: 0.56 },
  ];
  for (const wd of wheelDefs) {
    const wg = new THREE.Group();
    wg.position.set(wd.x, wd.y, wd.z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(wd.r, 0.045, 8, 16), bodyMat);
    rim.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), brassMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(rim, hub);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, wd.r * 1.9, 6), woodMat);
      spoke.rotation.x = (s * Math.PI) / 4;
      wg.add(spoke);
    }
    wg.castShadow = castShadow;
    root.add(wg);
    wheels.push(wg);
  }

  // Twin harness shafts extending forward
  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.35, 6), woodMat);
  centerPole.rotation.x = Math.PI / 2;
  centerPole.position.set(0, 0.78, 1.65);
  root.add(centerPole);

  // Two Fiaker Horses (bay brown + chestnut-bay)
  const horses: FiakerHorseRig[] = [];
  const horseConfigs = [
    { x: -0.56, coat: 0x7c2d12, mane: 0x1c1917 },
    { x: 0.56, coat: 0x451a03, mane: 0x09090b },
  ];
  for (const hc of horseConfigs) {
    const hg = new THREE.Group();
    hg.position.set(hc.x, 0, 2.15);
    const hMat = new THREE.MeshStandardMaterial({ color: hc.coat, roughness: 0.78 });
    const mMat = new THREE.MeshStandardMaterial({ color: hc.mane, roughness: 0.9 });

    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 1.18), hMat);
    barrel.position.set(0, 0.95, 0);
    barrel.castShadow = castShadow;
    hg.add(barrel);

    const neckHead = new THREE.Group();
    neckHead.position.set(0, 1.12, 0.46);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.28), hMat);
    neck.rotation.x = 0.42;
    neck.position.set(0, 0.24, 0.14);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.44), hMat);
    head.rotation.x = 0.28;
    head.position.set(0, 0.48, 0.34);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.1), mMat);
    mane.rotation.x = 0.42;
    mane.position.set(0, 0.3, 0.04);
    neckHead.add(neck, head, mane);
    hg.add(neckHead);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.56, 6), mMat);
    tail.position.set(0, 0.88, -0.62);
    tail.rotation.x = -0.35;
    hg.add(tail);

    const legs: THREE.Mesh[] = [];
    const legPos = [
      [-0.15, 0.4, 0.42],
      [0.15, 0.4, 0.42],
      [-0.15, 0.4, -0.42],
      [0.15, 0.4, -0.42],
    ];
    const legGeo = new THREE.CylinderGeometry(0.06, 0.045, 0.76, 6);
    for (const [lx, ly, lz] of legPos) {
      const leg = new THREE.Mesh(legGeo, hMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = castShadow;
      hg.add(leg);
      legs.push(leg);
    }

    root.add(hg);
    horses.push({ group: hg, neckHead, tail, legs });
  }

  return { root, wheels, horses };
}

export function buildPoliceHelicopterModel(): PoliceHelicopterRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.32, metalness: 0.45 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.55 });
  const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.85,
  });

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 3.0), silverMat);
  cabin.position.y = 0.2;
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 8), glassMat);
  canopy.scale.set(0.92, 0.78, 1.35);
  canopy.position.set(0, 0.28, 0.85);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.24, 2.8), redStripeMat);
  stripe.position.y = 0.06;
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 2.8, 8), bodyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 0.32, -2.5);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.55), bodyMat);
  tailFin.position.set(0, 0.65, -3.75);
  root.add(cabin, canopy, stripe, tailBoom, tailFin);

  for (const sx of [-0.62, 0.62]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6), silverMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -0.58, 0.15);
    const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), silverMat);
    strutF.position.set(sx, -0.32, 0.8);
    const strutR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), silverMat);
    strutR.position.set(sx, -0.32, -0.5);
    root.add(skid, strutF, strutR);
  }

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.05, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 0.22), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 6.8), bladeMat);
  mainRotor.add(b1, b2);
  root.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.14, 0.68, -3.82);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 0.1), bladeMat);
  tailRotor.add(tb);
  root.add(tailRotor);

  const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const blueBeaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const redLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), redBeaconMat);
  redLight.position.set(0, -0.4, -0.5);
  const blueLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), blueBeaconMat);
  blueLight.position.set(0, 0.85, -0.8);
  root.add(redLight, blueLight);

  const spotGeo = new THREE.ConeGeometry(7.2, 26, 16, 1, true);
  const spotMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const spotlightCone = new THREE.Mesh(spotGeo, spotMat);
  spotlightCone.position.set(0, -13.2, 0.8);
  root.add(spotlightCone);

  return { root, mainRotor, tailRotor, spotlightCone, redBeaconMat, blueBeaconMat };
}

export function buildPoliceK9DogModel(castShadow: boolean): CompanionDogRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.82 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.72), coatMat);
  body.position.y = 0.4;
  body.castShadow = castShadow;
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.44), saddleMat);
  saddle.position.set(0, 0.46, -0.04);
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.18, 0.26), vestMat);
  vest.position.set(0, 0.42, 0.14);
  bodyGroup.add(body, saddle, vest);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0.36);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.26), coatMat);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.18), saddleMat);
  muzzle.position.set(0, -0.04, 0.18);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), saddleMat);
  earL.position.set(-0.08, 0.15, -0.02);
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), saddleMat);
  earR.position.set(0.08, 0.15, -0.02);
  headGroup.add(skull, muzzle, earL, earR);
  bodyGroup.add(headGroup);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), saddleMat);
  tail.position.set(0, 0.52, -0.38);
  tail.rotation.x = -0.55;
  bodyGroup.add(tail);

  const legs: THREE.Mesh[] = [];
  const legGeo = new THREE.BoxGeometry(0.09, 0.28, 0.09);
  const legPts = [
    [-0.12, 0.14, 0.24],
    [0.12, 0.14, 0.24],
    [-0.12, 0.14, -0.24],
    [0.12, 0.14, -0.24],
  ];
  for (const [lx, ly, lz] of legPts) {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = castShadow;
    bodyGroup.add(leg);
    legs.push(leg);
  }
  root.add(bodyGroup);
  return { root, bodyGroup, headGroup, tail, legs };
}

export function buildLoyalDackelModel(castShadow: boolean): CompanionDogRig {
  const root = new THREE.Group();
  root.userData = {
    kind: 'dackel',
    item: { id: 'stray-dackel', name: 'Sisi the Friendly Dackel', x: 0, z: 0 },
  };
  const bodyGroup = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
  const tagMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.8 });

  // Long cute Dachshund sausage torso + chest
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.68), coatMat);
  body.position.y = 0.24;
  body.castShadow = castShadow;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.23, 0.08), collarMat);
  collar.position.set(0, 0.25, 0.28);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), tagMat);
  bell.position.set(0, 0.14, 0.32);
  bodyGroup.add(body, collar, bell);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.36, 0.36);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.19, 0.22), coatMat);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.18), coatMat);
  snout.position.set(0, -0.03, 0.16);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), earMat);
  nose.position.set(0, -0.01, 0.25);
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.11), earMat);
  earL.position.set(-0.11, -0.02, -0.01);
  earL.rotation.z = 0.16;
  const earR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.11), earMat);
  earR.position.set(0.11, -0.02, -0.01);
  earR.rotation.z = -0.16;
  headGroup.add(skull, snout, nose, earL, earR);
  bodyGroup.add(headGroup);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.24, 6), coatMat);
  tail.position.set(0, 0.36, -0.36);
  tail.rotation.x = -0.65;
  bodyGroup.add(tail);

  const legs: THREE.Mesh[] = [];
  const legGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.15, 6);
  const legPts = [
    [-0.09, 0.075, 0.22],
    [0.09, 0.075, 0.22],
    [-0.09, 0.075, -0.22],
    [0.09, 0.075, -0.22],
  ];
  for (const [lx, ly, lz] of legPts) {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = castShadow;
    bodyGroup.add(leg);
    legs.push(leg);
  }
  root.add(bodyGroup);
  return { root, bodyGroup, headGroup, tail, legs };
}

export function buildHidingHedgeModel(name: string, x: number, z: number, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });

  // C-shaped dense laurel alcove so the player can step right inside to break police line of sight
  const walls = [
    { x: 0, z: -1.75, w: 4.0, d: 1.0 },
    { x: -1.8, z: 0, w: 1.0, d: 3.4 },
    { x: 1.8, z: 0, w: 1.0, d: 3.4 },
  ];
  for (const seg of walls) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 1.85, seg.d), hedgeMat);
    m.position.set(seg.x, 0.92, seg.z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    g.add(m);
  }
  for (let i = 0; i < 6; i++) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), leafMat);
    tuft.position.set(-1.6 + (i % 3) * 1.6, 1.92, -1.6 + Math.floor(i / 3) * 1.4);
    g.add(tuft);
  }

  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 })
  );
  signPost.position.set(-1.95, 0.8, 1.8);
  const boardTex = makeBoardTexture('HIDEOUT COVER', [name, 'Step Inside to Cool Heat'], '#064e3b', '#34d399', '#6ee7b7');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.56, 0.08),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.5 })
  );
  board.position.set(-1.95, 1.68, 1.8);
  g.add(signPost, board);
  return g;
}

export function buildParkKioskStandModel(castShadow: boolean): ParkKioskStandRig {
  const root = new THREE.Group();
  root.userData = {
    kind: 'kiosk',
    item: { id: 'player-kiosk', name: 'Maroni & Holunder Park Stand', x: 0, z: 0 },
  };

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const awningRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.75 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 1.35), woodMat);
  counter.position.y = 0.525;
  counter.castShadow = castShadow;
  counter.receiveShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.1, 1.5), creamMat);
  counterTop.position.y = 1.08;
  root.add(counter, counterTop);

  for (const sx of [-1.25, 1.25]) {
    for (const sz of [-0.55, 0.55]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.55, 6), woodMat);
      pole.position.set(sx, 1.82, sz);
      root.add(pole);
    }
  }

  for (let i = 0; i < 5; i++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.16, 1.85),
      i % 2 === 0 ? awningRedMat : creamMat
    );
    strip.position.set(-1.24 + i * 0.62, 2.58, 0);
    strip.rotation.x = 0.16;
    strip.castShadow = castShadow;
    root.add(strip);
  }

  // Chestnut roaster drum & glowing embers
  const roaster = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 12), brassMat);
  roaster.position.set(-0.78, 1.38, 0);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.4,
  });
  const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 8), emberMat);
  flameCone.position.set(-0.78, 1.72, 0);
  root.add(roaster, flameCone);

  // Lemonade glass jar dispenser
  const jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.15,
      transparent: true,
      opacity: 0.85,
    })
  );
  jar.position.set(0.78, 1.36, 0.1);
  root.add(jar);

  const menuTex = makeBoardTexture(
    'PARK STAND · BUFFET',
    ['Heiße Maroni €5 · Holunder €4', 'Wald-Grill Teller €9'],
    '#1f2937',
    '#f59e0b',
    '#fde047'
  );
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.62, 0.08),
    new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.5 })
  );
  menuBoard.position.set(0, 2.25, 0.68);
  root.add(menuBoard);

  return { root, emberMat, flameCone };
}

export function drawOpenAirKinoFrame(canvas: HTMLCanvasElement, frameIdx: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const scenes = [
    {
      sky: '#0f172a',
      accent: '#fbbf24',
      title: 'WIEN SOMMERNACHTSKINO',
      subtitle: 'Act I · Moonlit Waltz at Riesenrad',
      shape: 'ferris',
    },
    {
      sky: '#1e1b4b',
      accent: '#fb7185',
      title: 'STADTPARK SILENT FILM',
      subtitle: 'Act II · Strauss Violin on the Danube',
      shape: 'note',
    },
    {
      sky: '#14532d',
      accent: '#a7f3d0',
      title: 'BOTANIC ARCHIVE REEL',
      subtitle: 'Act III · Ancient Linden & Chestnut Trees',
      shape: 'tree',
    },
  ];
  const sc = scenes[frameIdx % scenes.length];
  ctx.fillStyle = sc.sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle film grain & vignette border
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = sc.accent;
  ctx.beginPath();
  if (sc.shape === 'ferris') {
    ctx.arc(w / 2, h * 0.45, 58, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = sc.accent;
    ctx.stroke();
  } else if (sc.shape === 'note') {
    ctx.arc(w / 2 - 18, h * 0.48, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w / 2 - 4, h * 0.25, 10, 72);
    ctx.fillRect(w / 2 - 4, h * 0.25, 42, 12);
  } else {
    ctx.arc(w / 2, h * 0.42, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(w / 2 - 10, h * 0.48, 20, 46);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sc.title, w / 2, h - 54);
  ctx.fillStyle = sc.accent;
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(sc.subtitle, w / 2, h - 24);
}

export function buildOpenAirKinoAndHeurigerModel(
  x: number,
  z: number,
  castShadow: boolean
): OpenAirKinoRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });

  // Screen posts & frame
  for (const sx of [-3.9, 3.9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.8, 8), woodMat);
    post.position.set(sx, 2.4, -2.5);
    post.castShadow = castShadow;
    root.add(post);
  }
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 256;
  drawOpenAirKinoFrame(screenCanvas, 0);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const screenMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 3.8, 0.22),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 0.72,
      roughness: 0.35,
    })
  );
  screenMesh.position.set(0, 2.85, -2.5);
  root.add(screenMesh);

  // Projector booth & light beam
  const booth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.9), woodMat);
  booth.position.set(0, 0.675, 5.2);
  root.add(booth);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7.6, 12, 1, true), beamMat);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0, 2.1, 1.5);
  root.add(beam);

  // 3 Heuriger timber wine-garden tables + warm string light poles
  const fairyBulbMats: THREE.MeshStandardMaterial[] = [];
  const tableOffsets = [-3.4, 0, 3.4];
  for (const tx of tableOffsets) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.85), oakMat);
    tbl.position.set(tx, 0.75, 2.1);
    tbl.castShadow = castShadow;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.7), woodMat);
    leg1.position.set(tx - 0.8, 0.375, 2.1);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.7), woodMat);
    leg2.position.set(tx + 0.8, 0.375, 2.1);
    const benchF = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.36), oakMat);
    benchF.position.set(tx, 0.44, 2.85);
    const benchB = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.36), oakMat);
    benchB.position.set(tx, 0.44, 1.35);
    const carafe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xa3e635, transparent: true, opacity: 0.78 })
    );
    carafe.position.set(tx + 0.25, 0.92, 2.1);
    root.add(tbl, leg1, leg2, benchF, benchB, carafe);
  }

  for (let i = 0; i < 7; i++) {
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bMat);
    bulb.position.set(-3.6 + i * 1.2, 3.55 - Math.sin((i / 6) * Math.PI) * 0.42, 1.6);
    root.add(bulb);
    fairyBulbMats.push(bMat);
  }

  return { root, screenCanvas, screenTex, fairyBulbMats, beamMat };
}

export function buildWinterIceRinkAndFortModel(
  x: number,
  z: number,
  castShadow: boolean
): WinterIceRinkRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  // Frozen ice surface
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.12,
    metalness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const rinkMesh = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.12, 32), iceMat);
  rinkMesh.scale.set(1.25, 1, 0.88);
  rinkMesh.position.y = 0.05;
  rinkMesh.receiveShadow = true;
  root.add(rinkMesh);

  // Snow berm border
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.42, 8, 32), snowMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.25, 0.88, 0.7);
  rim.position.y = 0.16;
  root.add(rim);

  // 2 Sculpted Snow-Brick Forts beside the rink (click/interact starts Snowball Duel!)
  for (const fx of [-11.5, 11.5]) {
    const fort = new THREE.Group();
    fort.position.set(fx, 0, 0);
    fort.userData = {
      kind: 'snow-fort',
      item: { id: 'winter-snow-fort', name: 'Winter Snowball Fort', x, z },
    };
    const wallMain = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 3.8), snowMat);
    wallMain.position.y = 0.575;
    wallMain.castShadow = castShadow;
    fort.add(wallMain);
    for (let bi = 0; bi < 3; bi++) {
      const sb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), snowMat);
      sb.position.set(fx > 0 ? -0.45 : 0.45, 0.2, -0.7 + bi * 0.7);
      fort.add(sb);
    }
    root.add(fort);
  }

  // 3 Pop-up Snowman Targets around the fort perimeter for the Snowball Duel
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
  const targetOffsets = [
    { id: 'snow-target-0', dx: -11.4, dz: -3.2 },
    { id: 'snow-target-1', dx: 11.4, dz: -3.2 },
    { id: 'snow-target-2', dx: 0, dz: -9.8 },
  ];
  const targets: WinterIceRinkRig['targets'] = [];
  for (const tOff of targetOffsets) {
    const tg = new THREE.Group();
    tg.position.set(tOff.dx, 0, tOff.dz);
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), snowMat);
    bot.position.y = 0.44;
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), snowMat);
    mid.position.y = 1.04;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), snowMat);
    head.position.y = 1.5;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 6), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.5, 0.26);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 10), hatMat);
    bucket.position.y = 1.78;
    tg.add(bot, mid, head, nose, bucket);
    tg.castShadow = castShadow;
    root.add(tg);
    targets.push({
      id: tOff.id,
      group: tg,
      x: x + tOff.dx,
      z: z + tOff.dz,
      hitTimer: 0,
    });
  }

  // 3 Gliding Ice Skater NPCs
  const skaters: WinterIceRinkRig['skaters'] = [];
  const coatColors = [0xe11d48, 0x0284c7, 0xf59e0b];
  for (let i = 0; i < 3; i++) {
    const sg = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: coatColors[i], roughness: 0.72 })
    );
    torso.position.y = 0.88;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.75 })
    );
    head.position.y = 1.3;
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.04, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.15;
    const legGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.5, 6);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.08, 0.35, 0);
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.08, 0.35, 0);
    sg.add(torso, head, scarf, leftLeg, rightLeg);
    root.add(sg);
    skaters.push({
      group: sg,
      leftLeg,
      rightLeg,
      angle: (i / 3) * Math.PI * 2,
      rx: 5.5 + (i % 2) * 2.2,
      rz: 3.6 + (i % 2) * 1.4,
      speed: 0.55 + i * 0.12,
    });
  }

  return { root, skaters, targets };
}

export function buildLostBrassCogPickup(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.userData = {
    kind: 'quest-cog',
    item: { id: 'quest-brass-cog', name: 'Stolen Museum Brass Cog', x, z },
  };

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.88,
  });

  const cogGroup = new THREE.Group();
  cogGroup.position.y = 1.15;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16), brassMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12), brassMat);
  hub.rotation.x = Math.PI / 2;
  cogGroup.add(ring, hub);
  for (let t = 0; t < 8; t++) {
    const a = (t / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.14), brassMat);
    tooth.position.set(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0);
    tooth.rotation.z = a;
    cogGroup.add(tooth);
  }
  g.add(cogGroup);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.85, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.08;
  g.add(halo);

  return g;
}
