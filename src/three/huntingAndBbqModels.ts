import * as THREE from 'three';
import { WildAnimalKind } from '../types/vienna';

export interface KioskWallSeg {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  nx: number;
  nz: number;
  minY: number;
  maxY: number;
}

export interface WildAnimalActor {
  id: string;
  kind: WildAnimalKind;
  label: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  legs: THREE.Group[];
  dizzyStars: THREE.Group;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  phase: number;
  speed: number;
  state: 'roam' | 'dizzy' | 'trapped' | 'respawning';
  stateTimer: number;
  vx: number;
  vz: number;
}

export interface SpringTrapActor {
  id: string;
  root: THREE.Group;
  jawLeft: THREE.Group;
  jawRight: THREE.Group;
  cageNet: THREE.Mesh;
  x: number;
  z: number;
  armed: boolean;
  sprungTimer: number;
  caughtLabel?: string;
}

export interface HuntingAndBbqRig {
  root: THREE.Group;
  gateX: number;
  gateZ: number;
  bbqX: number;
  bbqZ: number;
  rotisseriePivot: THREE.Group;
  emberMat: THREE.MeshStandardMaterial;
  flameCone: THREE.Mesh;
  smokePuffs: THREE.Mesh[];
  sizzleTimer: number;
}

function makeBannerTexture(title: string, subtitle: string, bg: string, border: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, c.width / 2, 84);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(subtitle, c.width / 2, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a Viennese Glass Park Kiosk / Greenhouse Pavilion inside the park so
 * window-shattering physics & sounds are super rewarding right along main paths!
 */
export function buildParkGlassKioskModel(
  x: number,
  z: number,
  castShadow: boolean
): { group: THREE.Group; walls: KioskWallSeg[] } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.userData = { kind: 'building-facade' };

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1b4332,
    roughness: 0.45,
    metalness: 0.45,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xe7dec8,
    roughness: 0.85,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x1e3a5f,
    emissiveIntensity: 0.28,
    roughness: 0.1,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });

  const w = 4.6;
  const d = 4.2;
  const h = 3.2;

  // Stone plinth & floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35), baseMat);
  plinth.position.y = 0.275;
  plinth.castShadow = castShadow;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Corner green wrought-iron pillars
  for (const cx of [-w / 2, w / 2]) {
    for (const cz of [-d / 2, d / 2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, 0.22), ironMat);
      col.position.set(cx, 0.55 + h / 2, cz);
      col.castShadow = castShadow;
      group.add(col);
    }
  }

  // Big bright glass window panes on all 4 sides
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, h - 0.35, 0.14), glassMat);
  frontGlass.position.set(0, 0.55 + h / 2, d / 2);
  group.add(frontGlass);

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, h - 0.35, 0.14), glassMat);
  backGlass.position.set(0, 0.55 + h / 2, -d / 2);
  group.add(backGlass);

  const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, h - 0.35, d - 0.3), glassMat);
  leftGlass.position.set(-w / 2, 0.55 + h / 2, 0);
  group.add(leftGlass);

  const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, h - 0.35, d - 0.3), glassMat);
  rightGlass.position.set(w / 2, 0.55 + h / 2, 0);
  group.add(rightGlass);

  // Window mullions for extra Gründerzeit glasshouse feel
  const mullionMat = ironMat;
  for (const mx of [-1.05, 1.05]) {
    const mFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, h - 0.3, 0.18), mullionMat);
    mFront.position.set(mx, 0.55 + h / 2, d / 2);
    group.add(mFront);
    const mBack = mFront.clone();
    mBack.position.z = -d / 2;
    group.add(mBack);
  }

  // Sloped Viennese green copper pyramid roof + finial
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.65, 4), ironMat);
  roof.position.y = 0.55 + h + 0.82;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = castShadow;
  group.add(roof);

  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    new THREE.MeshBasicMaterial({
      map: makeBannerTexture('GLAS-PAVILLON', 'THROW STONE OR PUNCH!', '#143326', '#60a5fa'),
    })
  );
  signMesh.position.set(0, 0.55 + h + 0.25, d / 2 + 0.18);
  group.add(signMesh);

  // Register 4 world-space breakable wall segments
  const hw = w / 2 + 0.15;
  const hd = d / 2 + 0.15;
  const walls: KioskWallSeg[] = [
    { x1: x - hw, z1: z + hd, x2: x + hw, z2: z + hd, nx: 0, nz: 1, minY: 0.4, maxY: 4.1 },
    { x1: x + hw, z1: z - hd, x2: x - hw, z2: z - hd, nx: 0, nz: -1, minY: 0.4, maxY: 4.1 },
    { x1: x - hw, z1: z - hd, x2: x - hw, z2: z + hd, nx: -1, nz: 0, minY: 0.4, maxY: 4.1 },
    { x1: x + hw, z1: z + hd, x2: x + hw, z2: z - hd, nx: 1, nz: 0, minY: 0.4, maxY: 4.1 },
  ];

  return { group, walls };
}

function buildDizzyStarRig(yHeight: number): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(0, yHeight, 0);
  pivot.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    star.position.set(Math.cos(ang) * 0.4, Math.sin(i) * 0.05, Math.sin(ang) * 0.4);
    pivot.add(star);
  }
  return pivot;
}

/**
 * Builds articulated comical 3D wild animals for the forested Jagdgebiet:
 * Wildschwein (Boar), Reh (Roe Deer), Bambi (Spotted Fawn), and Wolf.
 */
export function buildWildAnimalModel(
  kind: WildAnimalKind,
  castShadow: boolean
): Omit<WildAnimalActor, 'id' | 'x' | 'z' | 'homeX' | 'homeZ' | 'targetX' | 'targetZ' | 'yaw' | 'phase' | 'speed' | 'state' | 'stateTimer' | 'vx' | 'vz'> {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const tailGroup = new THREE.Group();
  const legs: THREE.Group[] = [];

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });

  const addLeg = (lx: number, lz: number, legTopY: number, len: number, radius: number, mat: THREE.Material) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, legTopY, lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.75, len, 6), mat);
    leg.position.y = -len / 2;
    leg.castShadow = castShadow;
    pivot.add(leg);
    bodyGroup.add(pivot);
    legs.push(pivot);
  };

  let label = 'Wildschwein';
  let dizzyHeight = 1.15;

  if (kind === 'boar') {
    label = 'Wildschwein';
    dizzyHeight = 1.05;
    const furMat = new THREE.MeshStandardMaterial({ color: 0x3f2c22, roughness: 0.92 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0xe6a19c, roughness: 0.68 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });

    // Chubby round barrel body + dorsal bristle ridge
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), furMat);
    torso.scale.set(0.95, 0.85, 1.38);
    torso.position.set(0, 0.48, 0);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.72), furMat);
    mane.position.set(0, 0.82, 0.04);
    bodyGroup.add(mane);

    // Head + flat snout disc + curved tusks
    headGroup.position.set(0, 0.52, 0.56);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), furMat);
    skull.castShadow = castShadow;
    headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.22);
    headGroup.add(snout);

    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 6), tuskMat);
      tusk.position.set(side * 0.11, -0.05, 0.21);
      tusk.rotation.x = -Math.PI / 4;
      tusk.rotation.z = -side * 0.35;
      headGroup.add(tusk);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), furMat);
      ear.position.set(side * 0.15, 0.2, 0.02);
      ear.rotation.z = -side * 0.4;
      headGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
      eye.position.set(side * 0.14, 0.08, 0.17);
      headGroup.add(eye);
    }
    bodyGroup.add(headGroup);

    // Curly tail
    tailGroup.position.set(0, 0.56, -0.54);
    const curly = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 10), furMat);
    curly.position.set(0, 0.05, -0.04);
    tailGroup.add(curly);
    bodyGroup.add(tailGroup);

    addLeg(-0.2, 0.32, 0.36, 0.36, 0.06, furMat);
    addLeg(0.2, 0.32, 0.36, 0.36, 0.06, furMat);
    addLeg(-0.2, -0.32, 0.36, 0.36, 0.06, furMat);
    addLeg(0.2, -0.32, 0.36, 0.36, 0.06, furMat);
  } else if (kind === 'deer' || kind === 'bambi') {
    const isBambi = kind === 'bambi';
    label = isBambi ? 'Bambi (Rehkitz)' : 'Reh (Roe Deer)';
    dizzyHeight = isBambi ? 1.25 : 1.55;
    const s = isBambi ? 0.76 : 1.0;
    const coatColor = isBambi ? 0xd98a47 : 0xa16236;
    const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe7d3b0, roughness: 0.55 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22 * s, 0.62 * s, 6, 10), coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.74 * s, 0);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    // Bambi cute white spots!
    if (isBambi) {
      const spotOffsets: [number, number, number][] = [
        [0.18, 0.62, 0.1],
        [0.19, 0.58, -0.08],
        [0.16, 0.64, -0.22],
        [-0.18, 0.62, 0.1],
        [-0.19, 0.58, -0.08],
        [-0.16, 0.64, -0.22],
      ];
      for (const [sx, sy, sz] of spotOffsets) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), whiteMat);
        spot.position.set(sx, sy, sz);
        bodyGroup.add(spot);
      }
    }

    // White rump patch
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 8, 8), whiteMat);
    rump.position.set(0, 0.76 * s, -0.4 * s);
    bodyGroup.add(rump);

    // Neck + Head
    headGroup.position.set(0, 0.92 * s, 0.38 * s);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * s, 0.12 * s, 0.42 * s, 8), coatMat);
    neck.position.set(0, 0.12 * s, 0.04 * s);
    neck.rotation.x = 0.28;
    headGroup.add(neck);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15 * s, 10, 8), coatMat);
    skull.position.set(0, 0.34 * s, 0.14 * s);
    skull.castShadow = castShadow;
    headGroup.add(skull);

    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.09 * s, 0.16 * s), coatMat);
    muzzle.position.set(0, 0.3 * s, 0.28 * s);
    headGroup.add(muzzle);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.2 * s, 6), coatMat);
      ear.position.set(side * 0.13 * s, 0.48 * s, 0.08 * s);
      ear.rotation.z = -side * 0.55;
      headGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032 * (isBambi ? 1.15 : 1), 6, 6), eyeMat);
      eye.position.set(side * 0.1 * s, 0.37 * s, 0.24 * s);
      headGroup.add(eye);

      if (!isBambi) {
        const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.28, 6), antlerMat);
        antler.position.set(side * 0.08, 0.56, 0.11);
        antler.rotation.z = -side * 0.22;
        headGroup.add(antler);
      }
    }
    bodyGroup.add(headGroup);

    tailGroup.position.set(0, 0.82 * s, -0.45 * s);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.16 * s, 6), whiteMat);
    tailMesh.rotation.x = -0.6;
    tailGroup.add(tailMesh);
    bodyGroup.add(tailGroup);

    addLeg(-0.12 * s, 0.28 * s, 0.58 * s, 0.58 * s, 0.042 * s, coatMat);
    addLeg(0.12 * s, 0.28 * s, 0.58 * s, 0.58 * s, 0.042 * s, coatMat);
    addLeg(-0.12 * s, -0.28 * s, 0.58 * s, 0.58 * s, 0.042 * s, coatMat);
    addLeg(0.12 * s, -0.28 * s, 0.58 * s, 0.58 * s, 0.042 * s, coatMat);
  } else {
    // Wolf
    label = 'Forest Wolf';
    dizzyHeight = 1.25;
    const greyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
    const lightGreyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
    const amberEyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.68, 6, 10), greyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.58, 0);
    torso.castShadow = castShadow;
    bodyGroup.add(torso);

    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), lightGreyMat);
    ruff.position.set(0, 0.65, 0.28);
    bodyGroup.add(ruff);

    headGroup.position.set(0, 0.74, 0.46);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), greyMat);
    skull.castShadow = castShadow;
    headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), lightGreyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.02, 0.22);
    headGroup.add(snout);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), greyMat);
      ear.position.set(side * 0.11, 0.18, -0.02);
      headGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), amberEyeMat);
      eye.position.set(side * 0.09, 0.05, 0.15);
      headGroup.add(eye);
    }
    bodyGroup.add(headGroup);

    tailGroup.position.set(0, 0.62, -0.44);
    const bushyTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 4, 8), greyMat);
    bushyTail.position.set(0, -0.05, -0.18);
    bushyTail.rotation.x = Math.PI / 3;
    tailGroup.add(bushyTail);
    bodyGroup.add(tailGroup);

    addLeg(-0.14, 0.3, 0.45, 0.45, 0.048, greyMat);
    addLeg(0.14, 0.3, 0.45, 0.45, 0.048, greyMat);
    addLeg(-0.14, -0.3, 0.45, 0.45, 0.048, greyMat);
    addLeg(0.14, -0.3, 0.45, 0.45, 0.048, greyMat);
  }

  root.add(bodyGroup);
  const dizzyStars = buildDizzyStarRig(dizzyHeight);
  root.add(dizzyStars);

  return {
    kind,
    label,
    root,
    bodyGroup,
    headGroup,
    tailGroup,
    legs,
    dizzyStars,
  };
}

/**
 * Builds a kid-friendly cartoon spring-cage trap with bait apple + "FALLE" marker.
 */
export function buildSpringTrapModel(castShadow: boolean): Omit<SpringTrapActor, 'id' | 'x' | 'z' | 'armed' | 'sprungTimer'> {
  const root = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.8 });
  const redBaitMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });

  // Wooden base ring
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.7, 0.08, 12), woodMat);
  base.position.y = 0.04;
  base.receiveShadow = true;
  root.add(base);

  // Shiny red bait apple in center
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), redBaitMat);
  apple.position.set(0, 0.18, 0);
  apple.castShadow = castShadow;
  root.add(apple);

  // Spring hoop jaws (open flat on ground, snap up to 90deg when triggered!)
  const jawLeft = new THREE.Group();
  jawLeft.position.set(-0.52, 0.09, 0);
  const hoopL = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 6, 16, Math.PI), steelMat);
  hoopL.rotation.z = -Math.PI / 2;
  jawLeft.add(hoopL);
  root.add(jawLeft);

  const jawRight = new THREE.Group();
  jawRight.position.set(0.52, 0.09, 0);
  const hoopR = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 6, 16, Math.PI), steelMat);
  hoopR.rotation.z = Math.PI / 2;
  jawRight.add(hoopR);
  root.add(jawRight);

  // Pop-up cartoon wireframe cage that appears when triggered!
  const cageNet = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, wireframe: true })
  );
  cageNet.position.y = 0.08;
  cageNet.visible = false;
  root.add(cageNet);

  // Small visible flag so player & kids can spot traps on grass
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6), woodMat);
  pole.position.set(0.62, 0.42, -0.5);
  root.add(pole);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.2, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  flag.position.set(0.78, 0.76, -0.5);
  root.add(flag);

  return { root, jawLeft, jawRight, cageNet };
}

/**
 * Builds the Forest Hunting Grove Archway ("JAGDGEBIET") + Sizzling Park BBQ Grill Station ("WALD-GRILLPLATZ").
 */
export function buildHuntingGateAndBbqModel(
  gateX: number,
  gateZ: number,
  bbqX: number,
  bbqZ: number,
  castShadow: boolean
): HuntingAndBbqRig {
  const root = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  const sausageMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.55 });
  const mustardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const ketchupMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

  // 1. Woodland Jagdgebiet Gate Archway
  const gateGroup = new THREE.Group();
  gateGroup.position.set(gateX, 0, gateZ);
  for (const gx of [-1.75, 1.75]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.3, 8), logMat);
    post.position.set(gx, 1.65, 0);
    post.castShadow = castShadow;
    gateGroup.add(post);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.1, 8), logMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 3.25, 0);
  gateGroup.add(beam);

  const gateSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.0, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeBannerTexture('JAGDGEBIET', 'TRAP (R) OR STONE (G)!', '#2e1d10', '#f59e0b'),
    })
  );
  gateSign.position.set(0, 2.7, 0.1);
  gateGroup.add(gateSign);
  root.add(gateGroup);

  // 2. Comical Sizzling Wald-Grillplatz BBQ Station
  const bbqGroup = new THREE.Group();
  bbqGroup.position.set(bbqX, 0, bbqZ);
  bbqGroup.userData = {
    kind: 'bbq',
    item: { id: 'wald-bbq', name: 'Wald-Grillplatz BBQ', x: bbqX, z: bbqZ },
  };

  // Stone hearth base & kettle
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.85, 12), ironMat);
  hearth.position.y = 0.425;
  hearth.castShadow = castShadow;
  bbqGroup.add(hearth);

  // Glowing ember bed
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.4,
    roughness: 0.6,
  });
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 12), emberMat);
  embers.position.y = 0.86;
  bbqGroup.add(embers);

  // Cartoon animated central flame cone
  const flameCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.65, 8),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  flameCone.position.y = 1.15;
  bbqGroup.add(flameCone);

  // Rotisserie forks & spinning spit loaded with hilarious oversized Grillwürstel & Drumsticks!
  for (const fx of [-1.05, 1.05]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.55, 6), ironMat);
    fork.position.set(fx, 0.8, 0);
    bbqGroup.add(fork);
  }
  const rotisseriePivot = new THREE.Group();
  rotisseriePivot.position.set(0, 1.48, 0);

  const spitRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.35, 8), ironMat);
  spitRod.rotation.z = Math.PI / 2;
  rotisseriePivot.add(spitRod);

  // 3 juicy giant Bratwürste & 2 roast drumsticks spinning on the spit
  for (const sx of [-0.62, 0, 0.62]) {
    const wurst = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 8), sausageMat);
    wurst.position.set(sx, 0.04, 0);
    wurst.rotation.x = Math.PI / 2;
    wurst.castShadow = castShadow;
    rotisseriePivot.add(wurst);
  }
  bbqGroup.add(rotisseriePivot);

  // Puffy white smoke rings floating upward
  const smokePuffs: THREE.Mesh[] = [];
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.55,
  });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.04, 8, 6), smokeMat);
    puff.position.set((i % 2 === 0 ? -0.15 : 0.15), 1.85 + i * 0.45, 0);
    bbqGroup.add(puff);
    smokePuffs.push(puff);
  }

  // Side condiment table with giant Ketchup & Mustard squeeze bottles!
  const sideTable = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.8), logMat);
  sideTable.position.set(1.9, 0.36, 0.2);
  sideTable.castShadow = castShadow;
  bbqGroup.add(sideTable);

  const ketchup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.36, 8), ketchupMat);
  ketchup.position.set(1.65, 0.9, 0.2);
  bbqGroup.add(ketchup);

  const mustard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.36, 8), mustardMat);
  mustard.position.set(2.1, 0.9, 0.2);
  bbqGroup.add(mustard);

  const bbqSignPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), logMat);
  bbqSignPost.position.set(-1.6, 1.1, -0.4);
  bbqGroup.add(bbqSignPost);

  const bbqSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.75, 0.1),
    new THREE.MeshBasicMaterial({
      map: makeBannerTexture('WALD-BBQ', 'GRILL CATCH (E)', '#451a03', '#fb923c'),
    })
  );
  bbqSign.position.set(-1.6, 2.1, -0.34);
  bbqGroup.add(bbqSign);

  root.add(bbqGroup);

  return {
    root,
    gateX,
    gateZ,
    bbqX,
    bbqZ,
    rotisseriePivot,
    emberMat,
    flameCone,
    smokePuffs,
    sizzleTimer: 0,
  };
}
