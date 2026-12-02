import * as THREE from 'three';
import { DogZone, ParkWorldData, SportSpot } from '../types/vienna';

export interface CharacterRig {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  dizzyStars?: THREE.Group;
  knockdownTimer?: number;
  knockbackVx?: number;
  knockbackVy?: number;
  knockbackVz?: number;
  spinVel?: number;
  baseX?: number;
  baseZ?: number;
  baseYaw?: number;
  axeGroup?: THREE.Group;
  torchGroup?: THREE.Group;
  paddleMesh?: THREE.Mesh;
  umbrellaGroup?: THREE.Group;
  phoneGroup?: THREE.Group;
  crownGroup?: THREE.Group;
  spectatorTimer?: number;
  dancing?: boolean;
  isChild?: boolean;
  isRogue?: boolean;
}

export type StrollerRole = 'stroller' | 'rogue' | 'child';

export interface StrollingNpc {
  rig: CharacterRig;
  role: StrollerRole;
  waypoints: Array<{ x: number; z: number }>;
  currentTargetIdx: number;
  speed: number;
  phase: number;
  pauseTimer: number;
  actionCooldown: number;
  gatherTarget?: { x: number; z: number; expiresAt: number } | null;
  dancing?: boolean;
  bustedTimer?: number;
  mobAttackTimer?: number;
}

export interface SportNpcCluster {
  spot: SportSpot;
  npcs: CharacterRig[];
  ball: THREE.Mesh;
  phase: number;
}

export interface DogActor {
  root: THREE.Group;
  legs: THREE.Group[];
  tail: THREE.Group;
  head: THREE.Group;
  zone: DogZone;
  x: number;
  z: number;
  patrolTargetX: number;
  patrolTargetZ: number;
  chasing: boolean;
  calmedUntil: number;
  phase: number;
  lastBarkTime: number;
}

/**
 * Builds an articulated 9-part procedural park character (bottom-center pivot at y=0).
 */
export function buildParkCharacter(opts: {
  jacketColor: number;
  pantsColor: number;
  skinColor?: number;
  hatColor?: number;
  isPlayer?: boolean;
  isChild?: boolean;
  isRogue?: boolean;
  castShadow: boolean;
}): CharacterRig {
  const root = new THREE.Group();
  if (opts.isChild) {
    root.scale.setScalar(0.68);
  }
  const skinColor = opts.skinColor ?? 0xf1c27d;

  const jacketMat = new THREE.MeshStandardMaterial({
    color: opts.jacketColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: opts.pantsColor,
    roughness: 0.85,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x2b211a,
    roughness: 0.9,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.65,
    metalness: 0.0,
  });

  // Hip-pivoted legs
  const buildLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.76, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 4, 8), pantsMat);
    thigh.position.y = -0.34;
    thigh.castShadow = opts.castShadow;
    legPivot.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.25), bootMat);
    boot.position.set(0, -0.69, 0.04);
    boot.castShadow = opts.castShadow;
    legPivot.add(boot);

    root.add(legPivot);
    return legPivot;
  };

  const leftLeg = buildLeg(-0.12);
  const rightLeg = buildLeg(0.12);

  // Torso jacket
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.24), jacketMat);
  torso.position.y = 1.07;
  torso.castShadow = opts.castShadow;
  root.add(torso);

  // Player Botanical Backpack or School Backpack for child NPCs
  if (opts.isPlayer || opts.isChild) {
    const packMat = new THREE.MeshStandardMaterial({
      color: opts.isChild ? 0xf59e0b : 0x7c4a26,
      roughness: 0.8,
      metalness: 0.08,
    });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.16), packMat);
    pack.position.set(0, 1.07, -0.19);
    pack.castShadow = opts.castShadow;
    root.add(pack);
  }

  // Shoulder-pivoted arms
  const buildArm = (offsetX: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(offsetX, 1.31, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.4, 4, 8), jacketMat);
    sleeve.position.y = -0.25;
    sleeve.castShadow = opts.castShadow;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
    hand.position.y = -0.51;
    armPivot.add(hand);

    root.add(armPivot);
    return armPivot;
  };

  const leftArm = buildArm(-0.29);
  const rightArm = buildArm(0.29);

  // Head + Hat/Hair
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
  cranium.position.y = 0.08;
  cranium.castShadow = opts.castShadow;
  head.add(cranium);

  if (opts.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({
      color: opts.hatColor,
      roughness: 0.78,
      metalness: 0.05,
    });
    if (opts.isChild || opts.isRogue) {
      // Baseball cap / beanie look with front visor
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hatMat
      );
      dome.position.y = 0.11;
      head.add(dome);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.024, 0.14), hatMat);
      visor.position.set(0, 0.13, 0.14);
      head.add(visor);
    } else {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 12), hatMat);
      brim.position.y = 0.18;
      head.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.14, 12), hatMat);
      crown.position.y = 0.25;
      head.add(crown);
    }
  }

  // Subtle eyes (or shady sunglasses for rogue NPCs!)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  for (const ex of [-0.055, 0.055]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
    eye.position.set(ex, 0.09, 0.145);
    head.add(eye);
  }
  if (opts.isRogue) {
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.052, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x09090b })
    );
    shades.position.set(0, 0.092, 0.15);
    head.add(shades);
  }

  root.add(head);

  let axeGroup: THREE.Group | undefined;
  let torchGroup: THREE.Group | undefined;

  if (opts.isPlayer) {
    // Ranger Axe attached to right hand (hidden until chopping)
    axeGroup = new THREE.Group();
    axeGroup.position.set(0, -0.5, 0.08);
    axeGroup.rotation.x = Math.PI / 2;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.85 })
    );
    handle.position.y = 0.22;
    axeGroup.add(handle);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.85 })
    );
    blade.position.set(0, 0.48, 0.09);
    axeGroup.add(blade);
    axeGroup.visible = false;
    rightArm.add(axeGroup);

    // Torch attached to right hand (hidden until burning)
    torchGroup = new THREE.Group();
    torchGroup.position.set(0, -0.5, 0.08);
    torchGroup.rotation.x = Math.PI / 2.4;
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.02, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
    );
    stick.position.y = 0.2;
    torchGroup.add(stick);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.22, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    flame.position.y = 0.54;
    torchGroup.add(flame);
    torchGroup.visible = false;
    rightArm.add(torchGroup);
  }

  const dizzyStars = new THREE.Group();
  dizzyStars.position.set(0, 1.88, 0);
  dizzyStars.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let si = 0; si < 3; si++) {
    const ang = (si / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), starMat);
    star.position.set(Math.cos(ang) * 0.34, 0, Math.sin(ang) * 0.34);
    dizzyStars.add(star);
  }
  root.add(dizzyStars);

  let crownGroup: THREE.Group | undefined;
  let umbrellaGroup: THREE.Group | undefined;
  let phoneGroup: THREE.Group | undefined;

  if (opts.isPlayer) {
    crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.34, 0);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.85,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.075, 10), goldMat);
    crownGroup.add(band);
    for (let pt = 0; pt < 5; pt++) {
      const a = (pt / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 5), goldMat);
      spike.position.set(Math.cos(a) * 0.135, 0.075, Math.sin(a) * 0.135);
      crownGroup.add(spike);
    }
    crownGroup.visible = false;
    head.add(crownGroup);
  } else {
    // Rain umbrella canopy above NPC shoulder (hidden unless raining)
    const umbrellaPalettes = [0xef4444, 0x2563eb, 0xf59e0b, 0x10b981, 0xa855f7, 0x0f172a];
    const uHex = umbrellaPalettes[Math.abs(opts.jacketColor) % umbrellaPalettes.length];
    umbrellaGroup = new THREE.Group();
    umbrellaGroup.position.set(-0.22, 1.98, 0.06);
    const uCanopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: uHex, roughness: 0.45, side: THREE.DoubleSide })
    );
    umbrellaGroup.add(uCanopy);
    const uShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
    );
    uShaft.position.y = -0.42;
    umbrellaGroup.add(uShaft);
    umbrellaGroup.visible = false;
    root.add(umbrellaGroup);

    // Smartphone filming prop on right hand for crowd reactions
    phoneGroup = new THREE.Group();
    phoneGroup.position.set(0, -0.52, 0.08);
    const pBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
    );
    const pScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.065, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    pScreen.position.z = 0.011;
    phoneGroup.add(pBody, pScreen);
    phoneGroup.visible = false;
    rightArm.add(phoneGroup);
  }

  return {
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    dizzyStars,
    knockdownTimer: 0,
    knockbackVx: 0,
    knockbackVy: 0,
    knockbackVz: 0,
    spinVel: 0,
    axeGroup,
    torchGroup,
    crownGroup,
    umbrellaGroup,
    phoneGroup,
    spectatorTimer: 0,
    dancing: false,
    isChild: Boolean(opts.isChild),
    isRogue: Boolean(opts.isRogue),
  };
}

/**
 * Builds the chasing Vienna Park Ranger ("Parkwacht") with hi-vis stripe, peaked cap, and whistle!
 */
export function buildParkRangerActor(castShadow: boolean): CharacterRig {
  const rig = buildParkCharacter({
    jacketColor: 0x064e3b,
    pantsColor: 0x0f172a,
    hatColor: 0x065f46,
    castShadow,
  });
  const hiVisMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
  const vestBand = new THREE.Mesh(new THREE.BoxGeometry(0.455, 0.12, 0.255), hiVisMat);
  vestBand.position.y = 1.02;
  rig.root.add(vestBand);

  const badge = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
  );
  badge.position.set(0.11, 1.18, 0.125);
  rig.root.add(badge);

  const whistle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.025, 0.07, 6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  whistle.rotation.x = Math.PI / 2;
  whistle.position.set(0, 0.01, 0.18);
  rig.head.add(whistle);
  return rig;
}

/**
 * Builds a patrolling Wiener Polizei officer with dark-navy & Austrian crimson trim, silver badge, and STOP paddle!
 */
export function buildPoliceOfficerActor(castShadow: boolean): CharacterRig {
  const rig = buildParkCharacter({
    jacketColor: 0x102a43,
    pantsColor: 0x0b192c,
    hatColor: 0x102a43,
    castShadow,
  });
  // Crimson Austrian police collar & cap band + silver reflective belt
  const redTrimMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const hiVisMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const blueReflectMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.045, 12), redTrimMat);
  capBand.position.y = 0.215;
  rig.head.add(capBand);

  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.455, 0.09, 0.255), redTrimMat);
  chestStripe.position.y = 1.14;
  rig.root.add(chestStripe);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.455, 0.07, 0.255), blueReflectMat);
  belt.position.y = 0.94;
  rig.root.add(belt);

  const badge = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.048, 0),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })
  );
  badge.position.set(-0.11, 1.24, 0.13);
  rig.root.add(badge);

  // Classic red/white Austrian Polizei HALT stop paddle attached to right hand
  const paddle = new THREE.Group();
  paddle.position.set(0, -0.5, 0.09);
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5 })
  );
  rod.position.y = 0.14;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 14), redTrimMat);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 0.34;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 14), hiVisMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.34;
  paddle.add(rod, disc, ring);
  paddle.rotation.x = Math.PI / 2.6;
  rig.rightArm.add(paddle);

  return rig;
}

/**
 * Composite Vienna Park Props: Kickable Trash Bin (orange Vienna MA 48 accent + lid) & Park Soccer Ball.
 */
export function buildInteractivePropModel(
  kind: 'trashcan' | 'ball',
  castShadow: boolean
): { root: THREE.Group; lidGroup?: THREE.Group } {
  const root = new THREE.Group();
  if (kind === 'trashcan') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.78, 10), bodyMat);
    body.position.y = 0.39;
    body.castShadow = castShadow;
    root.add(body);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.282, 0.16, 10), stripeMat);
    band.position.y = 0.62;
    root.add(band);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.79, 0);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.14, 10), stripeMat);
    lid.position.y = 0.06;
    lid.castShadow = castShadow;
    lidGroup.add(lid);
    root.add(lidGroup);
    return { root, lidGroup };
  }

  // Park Ball
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), ballMat);
  sphere.castShadow = castShadow;
  root.add(sphere);
  const patch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.245, 0), patchMat);
  patch.scale.setScalar(0.99);
  patch.rotation.set(0.4, 0.7, 0);
  root.add(patch);
  return { root };
}

/**
 * Builds an articulated 8-part 3D dog for Hundezonen.
 */
export function buildDogModel(coatColor: number, castShadow: boolean): DogActor {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.82,
    metalness: 0.02,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.45,
    metalness: 0.2,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });

  // Body torso
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.48, 4, 10), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.44, 0);
  body.castShadow = castShadow;
  root.add(body);

  // Collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 6, 12), collarMat);
  collar.position.set(0, 0.53, 0.26);
  collar.rotation.x = Math.PI / 3;
  root.add(collar);

  // Head + Snout + Ears
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0.34);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), coatMat);
  skull.castShadow = castShadow;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.16), coatMat);
  snout.position.set(0, -0.03, 0.14);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), darkMat);
  nose.position.set(0, -0.01, 0.22);
  head.add(nose);

  for (const ex of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), darkMat);
    ear.position.set(ex, 0.14, -0.02);
    head.add(ear);
  }
  root.add(head);

  // Wagging tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.5, -0.32);
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.28, 6), coatMat);
  tailMesh.position.set(0, 0.1, -0.08);
  tailMesh.rotation.x = -Math.PI / 3;
  tail.add(tailMesh);
  root.add(tail);

  // 4 Legs
  const legs: THREE.Group[] = [];
  const legPositions: [number, number][] = [
    [-0.11, 0.22],
    [0.11, 0.22],
    [-0.11, -0.22],
    [0.11, -0.22],
  ];
  for (const [lx, lz] of legPositions) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.36, lz);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.36, 6), coatMat);
    legMesh.position.y = -0.18;
    legMesh.castShadow = castShadow;
    legPivot.add(legMesh);
    root.add(legPivot);
    legs.push(legPivot);
  }

  // Return partial DogActor; caller fills zone/position
  return {
    root,
    legs,
    tail,
    head,
    zone: null as any,
    x: 0,
    z: 0,
    patrolTargetX: 0,
    patrolTargetZ: 0,
    chasing: false,
    calmedUntil: 0,
    phase: Math.random() * Math.PI * 2,
    lastBarkTime: 0,
  };
}

/**
 * Spawns strolling park visitors, sport-playing NPCs at real courts, and patrolling Hundezone dogs.
 */
export function populateParkActors(
  data: ParkWorldData,
  castShadow: boolean
): {
  group: THREE.Group;
  strollers: StrollingNpc[];
  sportClusters: SportNpcCluster[];
  dogs: DogActor[];
} {
  const group = new THREE.Group();
  const strollers: StrollingNpc[] = [];
  const sportClusters: SportNpcCluster[] = [];
  const dogs: DogActor[] = [];

  const jacketPalette = [0x2563eb, 0xd97706, 0xdb2777, 0x0d9488, 0x7c3aed, 0xe11d48, 0x475569];
  const pantsPalette = [0x1e293b, 0x334155, 0x3f2e21, 0x1e3a5f];

  // 1. Strolling Park Visitors (18 walkers routed along real mapped gravel footpaths)
  const walkwayNodes: Array<{ x: number; z: number }> = [];
  const walkwayCandidates = data.walkways.filter(
    (w) => /gehweg|radweg|fußgänger/i.test(w.layer)
  );
  for (const w of walkwayCandidates) {
    const rings = [w.ringLocal, ...(w.holesLocal ?? [])];
    for (const r of rings) {
      for (let k = 0; k < r.length; k += Math.max(4, Math.floor(r.length / 18))) {
        const pt = r[k];
        if (Math.hypot(pt.x, pt.z) < data.radiusMeters * 0.72) {
          walkwayNodes.push({ x: pt.x, z: pt.z });
        }
      }
    }
  }

  const anchorPoints =
    data.trees.length > 20
      ? data.trees.filter((_, idx) => idx % Math.max(1, Math.floor(data.trees.length / 32)) === 0)
      : [];

  const totalStrollers = 30;
  const childJacketPalette = [0xf59e0b, 0xec4899, 0x06b6d4, 0x84cc16, 0xef4444, 0xa855f7];
  const childCapPalette = [0xfacc15, 0xf43f5e, 0x38bdf8, 0x22c55e];

  for (let i = 0; i < totalStrollers; i++) {
    // Mix of regular strollers (17), stone-throwing / Hundezone-invading rogues (5), and playful kids (8)
    const role: StrollerRole = i < 5 ? 'rogue' : i < 13 ? 'child' : 'stroller';
    const rig = buildParkCharacter({
      jacketColor:
        role === 'rogue'
          ? 0x27272a
          : role === 'child'
          ? childJacketPalette[i % childJacketPalette.length]
          : jacketPalette[i % jacketPalette.length],
      pantsColor: role === 'rogue' ? 0x18181b : pantsPalette[i % pantsPalette.length],
      hatColor:
        role === 'rogue'
          ? 0x3f3f46
          : role === 'child'
          ? childCapPalette[i % childCapPalette.length]
          : i % 3 === 0
          ? 0xf5f5f4
          : undefined,
      isChild: role === 'child',
      isRogue: role === 'rogue',
      castShadow,
    });

    const waypoints: Array<{ x: number; z: number }> = [];
    if (role === 'rogue' && data.dogZones.length > 0 && i % 2 === 0) {
      // Some rogues deliberately stroll straight across nearby Hundezone enclosures!
      const dz = data.dogZones[i % data.dogZones.length];
      waypoints.push({ x: dz.centroid.x + 14, z: dz.centroid.z + 10 });
      waypoints.push({ x: dz.centroid.x, z: dz.centroid.z });
      waypoints.push({ x: dz.centroid.x - 14, z: dz.centroid.z - 8 });
      waypoints.push({ x: dz.centroid.x + 2, z: dz.centroid.z + 14 });
    } else if (walkwayNodes.length >= 6) {
      const start = walkwayNodes[(i * 7) % walkwayNodes.length];
      waypoints.push({ x: start.x, z: start.z });
      // Chain nearby walkway points so walkers follow paths naturally instead of cutting straight across lawns
      let prev = start;
      for (let w = 0; w < 3; w++) {
        let bestPt = walkwayNodes[(i * 7 + w + 1) % walkwayNodes.length];
        let bestScore = Infinity;
        for (let k = 0; k < walkwayNodes.length; k++) {
          const cand = walkwayNodes[k];
          if (waypoints.some((p) => Math.hypot(p.x - cand.x, p.z - cand.z) < 6)) continue;
          const d = Math.hypot(cand.x - prev.x, cand.z - prev.z);
          if (d >= 12 && d <= 65 && d < bestScore) {
            bestScore = d;
            bestPt = cand;
          }
        }
        waypoints.push({ x: bestPt.x, z: bestPt.z });
        prev = bestPt;
      }
    } else {
      for (let w = 0; w < 4; w++) {
        if (anchorPoints.length > 4) {
          const pt = anchorPoints[(i * 3 + w * 7) % anchorPoints.length];
          waypoints.push({ x: pt.x + 2.5, z: pt.z + 2.5 });
        } else {
          const ang = (i / totalStrollers) * Math.PI * 2 + w * 0.7;
          const r = 22 + (i % 5) * 16;
          waypoints.push({ x: Math.cos(ang) * r, z: Math.sin(ang) * r });
        }
      }
    }

    rig.root.position.set(waypoints[0].x, 0, waypoints[0].z);
    rig.root.userData = { kind: 'park-npc', strollerIndex: i };
    group.add(rig.root);

    strollers.push({
      rig,
      role,
      waypoints,
      currentTargetIdx: 1,
      speed:
        role === 'child'
          ? 2.8 + (i % 3) * 0.45
          : role === 'rogue'
          ? 2.35 + (i % 2) * 0.35
          : 1.85 + (i % 4) * 0.32,
      phase: Math.random() * Math.PI * 2,
      pauseTimer: 0,
      actionCooldown: 4 + (i % 5) * 2.2,
      gatherTarget: null,
      dancing: false,
      bustedTimer: 0,
    });
  }

  // 2. Sport-Playing NPCs at real Vienna sport spots
  for (let i = 0; i < data.sports.length; i++) {
    const spot = data.sports[i];
    const clusterNpcs: CharacterRig[] = [];

    const npcA = buildParkCharacter({
      jacketColor: i % 2 === 0 ? 0xe11d48 : 0x0284c7,
      pantsColor: 0x1e293b,
      castShadow,
    });
    const npcB = buildParkCharacter({
      jacketColor: i % 2 === 0 ? 0xf59e0b : 0x16a34a,
      pantsColor: 0x0f172a,
      castShadow,
    });

    let ballColor = 0xffffff;
    let ballRadius = 0.14;

    if (spot.primaryActivity === 'tabletennis') {
      npcA.root.position.set(spot.x - 1.85, 0, spot.z);
      npcA.root.rotation.y = Math.PI / 2;
      npcB.root.position.set(spot.x + 1.85, 0, spot.z);
      npcB.root.rotation.y = -Math.PI / 2;
      ballRadius = 0.045;
      ballColor = 0xfef08a;
    } else if (spot.primaryActivity === 'basketball') {
      npcA.root.position.set(spot.x - 1.2, 0, spot.z + 0.6);
      npcA.root.rotation.y = Math.PI;
      npcB.root.position.set(spot.x + 1.4, 0, spot.z - 1.2);
      npcB.root.rotation.y = 0;
      ballRadius = 0.15;
      ballColor = 0xea580c;
    } else if (spot.primaryActivity === 'football') {
      npcA.root.position.set(spot.x, 0, spot.z - 3.2);
      npcA.root.rotation.y = 0;
      npcB.root.position.set(spot.x + 0.4, 0, spot.z + 1.4);
      npcB.root.rotation.y = Math.PI;
      ballRadius = 0.14;
      ballColor = 0xf8fafc;
    } else {
      npcA.root.position.set(spot.x - 2.1, 0, spot.z + 0.8);
      npcA.root.rotation.y = Math.PI / 2;
      npcB.root.position.set(spot.x + 2.1, 0, spot.z - 0.8);
      npcB.root.rotation.y = -Math.PI / 2;
      ballRadius = 0.13;
      ballColor = 0xfacc15;
    }

    npcA.baseX = npcA.root.position.x;
    npcA.baseZ = npcA.root.position.z;
    npcA.baseYaw = npcA.root.rotation.y;
    npcA.root.userData = { kind: 'sport-npc', spotId: spot.id, npcIdx: 0 };

    npcB.baseX = npcB.root.position.x;
    npcB.baseZ = npcB.root.position.z;
    npcB.baseYaw = npcB.root.rotation.y;
    npcB.root.userData = { kind: 'sport-npc', spotId: spot.id, npcIdx: 1 };

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(ballRadius, 12, 10),
      new THREE.MeshStandardMaterial({ color: ballColor, roughness: 0.45, metalness: 0.05 })
    );
    ball.position.set(spot.x, 1.0, spot.z);
    ball.castShadow = castShadow;

    group.add(npcA.root, npcB.root, ball);
    clusterNpcs.push(npcA, npcB);

    sportClusters.push({
      spot,
      npcs: clusterNpcs,
      ball,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // 3. Dogs patrolling inside every official Hundezone
  const dogCoats = [0xc2854c, 0x3b2f2f, 0xe2c799, 0x8d5524, 0x52525b];
  for (let zIdx = 0; zIdx < data.dogZones.length; zIdx++) {
    const zone = data.dogZones[zIdx];
    // 3 dogs per Hundezone!
    for (let d = 0; d < 3; d++) {
      const dog = buildDogModel(dogCoats[(zIdx + d) % dogCoats.length], castShadow);
      dog.zone = zone;
      const angle = (d / 3) * Math.PI * 2;
      dog.x = zone.centroid.x + Math.cos(angle) * 3.5;
      dog.z = zone.centroid.z + Math.sin(angle) * 3.5;
      dog.patrolTargetX = zone.centroid.x;
      dog.patrolTargetZ = zone.centroid.z;
      dog.root.position.set(dog.x, 0, dog.z);
      group.add(dog.root);
      dogs.push(dog);
    }
  }

  return { group, strollers, sportClusters, dogs };
}

export function animateCharacterLimbs(
  rig: CharacterRig,
  walkSpeed: number,
  phase: number,
  swingOrOpts: number | { dancing?: boolean; cheerJump?: boolean } = 0,
  kickActionTimer = 0
) {
  const swingActionTimer = typeof swingOrOpts === 'number' ? swingOrOpts : 0;
  const optDancing = typeof swingOrOpts === 'object' ? Boolean(swingOrOpts.dancing) : false;
  const optCheerJump = typeof swingOrOpts === 'object' ? Boolean(swingOrOpts.cheerJump) : false;
  const moving = walkSpeed > 0.25;
  const stride = moving ? Math.min(0.85, walkSpeed * 0.14) : 0.04;

  if (kickActionTimer > 0) {
    // Dramatic martial-arts high boot kick!
    const kickSwing = Math.sin(Math.min(1, kickActionTimer / 0.34) * Math.PI);
    rig.rightLeg.rotation.x = -1.75 * kickSwing;
    rig.leftLeg.rotation.x = 0.28 * kickSwing;
    rig.leftArm.rotation.x = -1.1 * kickSwing;
    rig.rightArm.rotation.x = 0.65 * kickSwing;
    return;
  }

  if (rig.dancing || optDancing) {
    // Festive Viennese street dancing: cheerful bounce, side sway, and dual arm celebration!
    rig.root.position.y = Math.abs(Math.sin(phase * 1.4)) * (rig.isChild ? 0.22 : 0.14);
    rig.root.rotation.z = Math.sin(phase * 0.7) * 0.1;
    rig.leftArm.rotation.x = -2.15 + Math.sin(phase * 1.6) * 0.55;
    rig.rightArm.rotation.x = -2.15 - Math.sin(phase * 1.6) * 0.55;
    rig.leftLeg.rotation.x = Math.sin(phase * 1.4) * 0.28;
    rig.rightLeg.rotation.x = -Math.sin(phase * 1.4) * 0.28;
    return;
  }
  if (rig.root.position.y > 0.01 && (!rig.knockdownTimer || rig.knockdownTimer <= 0)) {
    rig.root.position.y = 0;
    rig.root.rotation.z = 0;
  }

  if (optCheerJump || (rig.spectatorTimer && rig.spectatorTimer > 0)) {
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    if (rig.isChild || optCheerJump) {
      // Excited jumping cheer for small child NPCs gathering around drama
      rig.root.position.y = Math.abs(Math.sin(phase * 2.0)) * 0.2;
      rig.rightArm.rotation.x = -2.55 + Math.sin(phase * 3.1) * 0.45;
      rig.leftArm.rotation.x = -2.55 - Math.sin(phase * 3.1) * 0.45;
    } else {
      rig.rightArm.rotation.x = -2.15 + Math.sin(phase * 2.2) * 0.14;
      rig.leftArm.rotation.x = -1.6 + Math.sin(phase * 3.1) * 0.45;
      if (rig.phoneGroup) rig.phoneGroup.visible = true;
    }
    return;
  }
  if (rig.phoneGroup && rig.phoneGroup.visible) {
    rig.phoneGroup.visible = false;
  }

  rig.leftLeg.rotation.x = Math.sin(phase) * stride;
  rig.rightLeg.rotation.x = -Math.sin(phase) * stride;

  if (swingActionTimer > 0) {
    // Chopping / Torch / Hit swing on right arm
    rig.rightArm.rotation.x = -1.6 + Math.sin(swingActionTimer * 18) * 1.1;
    rig.leftArm.rotation.x = 0.35;
  } else {
    rig.leftArm.rotation.x = -Math.sin(phase) * stride * 0.85;
    rig.rightArm.rotation.x = Math.sin(phase) * stride * 0.85;
  }
}

export function triggerNpcKnockdown(
  rig: CharacterRig,
  dirX: number,
  dirZ: number,
  duration = 4.2,
  power = 1.0
) {
  const len = Math.hypot(dirX, dirZ) || 1;
  rig.knockdownTimer = duration;
  rig.knockbackVx = (dirX / len) * 7.8 * power;
  rig.knockbackVy = 4.2 * power;
  rig.knockbackVz = (dirZ / len) * 7.8 * power;
  rig.spinVel = (Math.random() > 0.5 ? 1 : -1) * 7.5 * power;
  if (rig.dizzyStars) rig.dizzyStars.visible = true;
}

export function tickNpcKnockdown(
  rig: CharacterRig,
  delta: number,
  elapsed: number,
  snapBackHome = false
): boolean {
  if (!rig.knockdownTimer || rig.knockdownTimer <= 0) {
    if (rig.dizzyStars && rig.dizzyStars.visible) {
      rig.dizzyStars.visible = false;
    }
    return false;
  }

  rig.knockdownTimer = Math.max(0, rig.knockdownTimer - delta);
  const t = rig.knockdownTimer;

  // Apply knockback slide + comic upward launch & bounce
  rig.root.position.x += (rig.knockbackVx ?? 0) * delta;
  rig.root.position.z += (rig.knockbackVz ?? 0) * delta;
  rig.knockbackVx = (rig.knockbackVx ?? 0) * Math.max(0, 1 - delta * 2.8);
  rig.knockbackVz = (rig.knockbackVz ?? 0) * Math.max(0, 1 - delta * 2.8);

  if (t > 0.65) {
    rig.knockbackVy = (rig.knockbackVy ?? 0) - 16.5 * delta;
    let ny = rig.root.position.y + (rig.knockbackVy ?? 0) * delta;
    if (ny <= 0.22) {
      ny = 0.22;
      if ((rig.knockbackVy ?? 0) < -2.2) {
        rig.knockbackVy = -(rig.knockbackVy ?? 0) * 0.42;
      } else {
        rig.knockbackVy = 0;
      }
    }
    rig.root.position.y = ny;

    // Spin & flop comedically flat with exaggerated dizzy stars
    rig.root.rotation.y += (rig.spinVel ?? 0) * delta;
    rig.spinVel = (rig.spinVel ?? 0) * Math.max(0, 1 - delta * 2.6);

    const fallEase = Math.min(1, (4.2 - t) * 5.2);
    rig.root.rotation.x = -Math.PI * 0.49 * fallEase;
    rig.root.rotation.z = Math.sin(elapsed * 11) * 0.19;
    rig.leftArm.rotation.x = -1.45 + Math.sin(elapsed * 18) * 0.85;
    rig.rightArm.rotation.x = -1.45 - Math.sin(elapsed * 18) * 0.85;
    rig.leftLeg.rotation.x = Math.sin(elapsed * 16) * 0.62;
    rig.rightLeg.rotation.x = -Math.sin(elapsed * 16) * 0.62;
  } else {
    // Scrambling groggily back to feet
    const standRatio = t / 0.65;
    rig.root.rotation.x = -Math.PI * 0.49 * standRatio;
    rig.root.rotation.z = 0;
    rig.root.position.y = 0.22 * standRatio;
  }

  if (rig.dizzyStars) {
    rig.dizzyStars.visible = true;
    rig.dizzyStars.rotation.y = elapsed * 7.2;
    rig.dizzyStars.rotation.x = -rig.root.rotation.x;
    rig.dizzyStars.scale.setScalar(1.22 + Math.sin(elapsed * 9) * 0.14);
  }

  if (rig.knockdownTimer <= 0) {
    rig.root.rotation.x = 0;
    rig.root.rotation.z = 0;
    rig.root.position.y = 0;
    rig.knockbackVy = 0;
    rig.spinVel = 0;
    if (snapBackHome && rig.baseX !== undefined && rig.baseZ !== undefined) {
      rig.root.position.x = rig.baseX;
      rig.root.position.z = rig.baseZ;
      if (rig.baseYaw !== undefined) rig.root.rotation.y = rig.baseYaw;
    }
    if (rig.dizzyStars) {
      rig.dizzyStars.visible = false;
      rig.dizzyStars.scale.setScalar(1);
    }
  }
  return true;
}

export function isPointInDogZone(px: number, pz: number, zone: DogZone): boolean {
  for (const ring of zone.polygonLocal) {
    if (ring.length < 3) continue;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i].x;
      const zi = ring[i].z;
      const xj = ring[j].x;
      const zj = ring[j].z;
      const intersect =
        zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}
