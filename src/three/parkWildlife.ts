import * as THREE from 'three';
import { parkAudio } from '../audio/parkAudio';
import {
  ParkWorldData,
  SeasonMode,
  ThrowableKind,
  TimeOfDayMode,
  ViennaTree,
  WeatherMode,
} from '../types/vienna';
import { DogActor, StrollingNpc } from './proceduralActors';

export type BirdSpecies = 'pigeon' | 'crow' | 'sparrow';

export interface SquirrelActor {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  tailGroup: THREE.Group;
  headGroup: THREE.Group;
  paws: THREE.Mesh[];
  state: 'foraging' | 'climbing' | 'perched' | 'descending' | 'flipped';
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetX: number;
  targetZ: number;
  targetTree: ViennaTree | null;
  climbAngle: number;
  climbMaxY: number;
  stateTimer: number;
  phase: number;
  spinTimer: number;
}

export interface BirdActor {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  headGroup: THREE.Group;
  species: BirdSpecies;
  state: 'pecking' | 'flying' | 'circling' | 'perched' | 'dizzy';
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  orbitRadius: number;
  orbitSpeed: number;
  orbitAngle: number;
  cruiseAlt: number;
  stateTimer: number;
  phase: number;
  dizzyTimer: number;
}

export interface ThrownProjectile {
  mesh: THREE.Group;
  kind: ThrowableKind | 'squirrel-acorn';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bouncesLeft: number;
  life: number;
  resolvedHit: boolean;
}

interface AmbientMote {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
}

interface ButterflyActor {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  homeX: number;
  homeZ: number;
  radius: number;
  speed: number;
  angle: number;
  baseY: number;
  phase: number;
  isBee: boolean;
}

export interface WildlifeCallbacks {
  onScoreOrBonus: (points: number, reason: string, bonusTreat?: boolean) => void;
  onToast: (msg: string, tone?: 'info' | 'good' | 'warn') => void;
  onBurst: (x: number, y: number, z: number, colorHex: number, count?: number) => void;
  onPlayerBoopedBySquirrel: () => void;
  onWildlifeBoop: () => void;
  onStrollerHit?: (strollerIdx: number, vx: number, vz: number, kind: ThrowableKind) => void;
  onCustomHitCheck?: (
    prevX: number,
    prevY: number,
    prevZ: number,
    nx: number,
    ny: number,
    nz: number,
    vx: number,
    vz: number,
    kind: ThrowableKind
  ) => boolean;
}

const _tmpVec = new THREE.Vector3();

/**
 * Composite 9-part articulated park squirrel (Red/Brown Eichhörnchen) with bushy curled tail.
 */
function buildSquirrelModel(furHex: number, castShadow: boolean): Omit<
  SquirrelActor,
  | 'state'
  | 'x'
  | 'y'
  | 'z'
  | 'yaw'
  | 'targetX'
  | 'targetZ'
  | 'targetTree'
  | 'climbAngle'
  | 'climbMaxY'
  | 'stateTimer'
  | 'phase'
  | 'spinTimer'
> {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.78 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });

  // Torso & pale chest
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 4, 8), furMat);
  torso.rotation.x = Math.PI / 2.2;
  torso.position.set(0, 0.16, 0);
  torso.castShadow = castShadow;
  bodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), bellyMat);
  belly.scale.set(0.85, 0.8, 1.2);
  belly.position.set(0, 0.12, 0.03);
  bodyGroup.add(belly);

  // Head + Snout + Tufted Ears + Dark Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.25, 0.16);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.088, 9, 8), furMat);
  skull.castShadow = castShadow;
  headGroup.add(skull);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 6), furMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.01, 0.085);
  headGroup.add(snout);

  for (const ex of [-0.045, 0.045]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.075, 5), furMat);
    ear.position.set(ex, 0.095, -0.01);
    headGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), darkMat);
    eye.position.set(ex * 1.15, 0.02, 0.065);
    headGroup.add(eye);
  }
  bodyGroup.add(headGroup);

  // Articulated Bushy Curled Tail (3 overlapping segments)
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.18, -0.14);

  const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 4, 8), furMat);
  tailBase.position.set(0, 0.09, -0.06);
  tailBase.rotation.x = -0.45;
  tailBase.castShadow = castShadow;
  tailGroup.add(tailBase);

  const tailPlume = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.18, 4, 8), furMat);
  tailPlume.position.set(0, 0.24, -0.09);
  tailPlume.rotation.x = 0.28;
  tailPlume.castShadow = castShadow;
  tailGroup.add(tailPlume);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 7, 7), furMat);
  tailTip.position.set(0, 0.34, -0.01);
  tailGroup.add(tailTip);

  bodyGroup.add(tailGroup);

  // 4 Tiny Paws
  const pawGeo = new THREE.SphereGeometry(0.032, 6, 5);
  const paws: THREE.Mesh[] = [];
  const pawOffsets: [number, number][] = [
    [-0.075, 0.11],
    [0.075, 0.11],
    [-0.085, -0.1],
    [0.085, -0.1],
  ];
  for (const [px, pz] of pawOffsets) {
    const paw = new THREE.Mesh(pawGeo, furMat);
    paw.position.set(px, 0.035, pz);
    bodyGroup.add(paw);
    paws.push(paw);
  }

  return { root, bodyGroup, tailGroup, headGroup, paws };
}

/**
 * Composite 7-part articulated Pigeon / Hooded Crow / Sparrow with hinged wings.
 */
function buildBirdModel(
  species: BirdSpecies,
  castShadow: boolean
): Omit<
  BirdActor,
  | 'state'
  | 'x'
  | 'y'
  | 'z'
  | 'yaw'
  | 'homeX'
  | 'homeZ'
  | 'targetX'
  | 'targetY'
  | 'targetZ'
  | 'orbitRadius'
  | 'orbitSpeed'
  | 'orbitAngle'
  | 'cruiseAlt'
  | 'stateTimer'
  | 'phase'
  | 'dizzyTimer'
> {
  const root = new THREE.Group();
  const scale = species === 'crow' ? 1.28 : species === 'pigeon' ? 1.0 : 0.72;
  root.scale.setScalar(scale);

  const bodyHex =
    species === 'pigeon' ? 0x94a3b8 : species === 'crow' ? 0x334155 : 0x8b5a2b;
  const wingHex =
    species === 'pigeon' ? 0x64748b : species === 'crow' ? 0x0f172a : 0x5c3a21;
  const accentHex =
    species === 'pigeon' ? 0x10b981 : species === 'crow' ? 0x18181b : 0xfde68a;
  const beakHex = species === 'crow' ? 0x1e293b : 0xf59e0b;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.76 });
  const wingMat = new THREE.MeshStandardMaterial({ color: wingHex, roughness: 0.7 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.45,
    metalness: species === 'pigeon' ? 0.35 : 0.05,
  });
  const beakMat = new THREE.MeshStandardMaterial({ color: beakHex, roughness: 0.5 });

  // Plump oval body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.125, 9, 8), bodyMat);
  torso.scale.set(0.88, 0.85, 1.38);
  torso.position.set(0, 0.14, 0);
  torso.castShadow = castShadow;
  root.add(torso);

  // Iridescent pigeon neck ring / sparrow bib
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.024, 6, 10), accentMat);
  collar.position.set(0, 0.21, 0.11);
  collar.rotation.x = Math.PI / 2.4;
  root.add(collar);

  // Articulated Head + Beak + Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.24, 0.13);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 7), wingMat);
  headGroup.add(skull);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.075, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.005, 0.08);
  headGroup.add(beak);
  root.add(headGroup);

  // Tail Fan
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.18), wingMat);
  tail.position.set(0, 0.14, -0.2);
  tail.rotation.x = 0.22;
  root.add(tail);

  // Hinged Left & Right Wings
  const makeWing = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.09, 0.18, 0.02);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.16), wingMat);
    blade.position.set(side * 0.14, 0, -0.02);
    blade.castShadow = castShadow;
    pivot.add(blade);
    root.add(pivot);
    return pivot;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);

  // Tiny legs
  const legGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.08, 4);
  for (const lx of [-0.04, 0.04]) {
    const leg = new THREE.Mesh(legGeo, beakMat);
    leg.position.set(lx, 0.04, 0);
    root.add(leg);
  }

  return { root, leftWing, rightWing, headGroup, species };
}

/**
 * Multi-part 3D Throwables: Park Pebble, Sticky Pinecone, Spiky Chestnut, and Squeaky Rubber Duck!
 */
export function buildThrowableMesh(kind: ThrowableKind | 'squirrel-acorn'): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'duck') {
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.3,
      metalness: 0.05,
    });
    const billMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), yellowMat);
    body.scale.set(1, 0.82, 1.25);
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 9, 8), yellowMat);
    head.position.set(0, 0.14, 0.09);
    g.add(head);

    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.032, 0.075), billMat);
    bill.position.set(0, 0.125, 0.185);
    g.add(bill);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 6), yellowMat);
    tail.rotation.x = -Math.PI / 3;
    tail.position.set(0, 0.08, -0.15);
    g.add(tail);

    for (const ex of [-0.045, 0.045]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 5), eyeMat);
      eye.position.set(ex, 0.165, 0.165);
      g.add(eye);
    }
    return g;
  }

  if (kind === 'pinecone') {
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.82 });
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 7), coneMat);
    g.add(core);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), tipMat);
    crown.position.y = -0.05;
    g.add(crown);
    return g;
  }

  if (kind === 'chestnut' || kind === 'squirrel-acorn') {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8 });
    const nutMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.25 });
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), hullMat);
    g.add(shell);
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 7), nutMat);
    nut.position.set(0.04, 0.04, 0.04);
    g.add(nut);
    return g;
  }

  if (kind === 'snowball') {
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.25,
      roughness: 0.85,
    });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.145, 9, 8), snowMat);
    g.add(ball);
    return g;
  }

  // Classic skipped river pebble ('rock')
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), stoneMat);
  pebble.scale.set(1.15, 0.72, 1.0);
  g.add(pebble);
  return g;
}

export class ParkWildlifeSystem {
  public readonly group = new THREE.Group();
  public readonly pickTargets: THREE.Object3D[] = [];

  private squirrels: SquirrelActor[] = [];
  private birds: BirdActor[] = [];
  private butterflies: ButterflyActor[] = [];
  private projectiles: ThrownProjectile[] = [];
  private motes: AmbientMote[] = [];
  private trees: ViennaTree[] = [];
  private callbacks: WildlifeCallbacks;
  private nextChirpTime = 3.5;
  private season: SeasonMode = 'summer';
  private weather: WeatherMode = 'clear';
  private lastTimeMode: TimeOfDayMode = 'day';

  constructor(callbacks: WildlifeCallbacks) {
    this.callbacks = callbacks;
  }

  public populate(data: ParkWorldData, spawnX: number, spawnZ: number, castShadow: boolean) {
    this.clear();
    this.trees = data.trees;

    // 1. Spawn 14 Park Squirrels around climbable trees near spawn & pathways
    const climbableTrees = data.trees.filter((t) => t.heightMeters >= 4.5);
    const nearTrees = [...climbableTrees].sort(
      (a, b) => Math.hypot(a.x - spawnX, a.z - spawnZ) - Math.hypot(b.x - spawnX, b.z - spawnZ)
    );
    const sqCoats = [0xb45309, 0x9a3412, 0x78350f, 0xc2410c, 0x57534e];

    for (let i = 0; i < 14; i++) {
      const rig = buildSquirrelModel(sqCoats[i % sqCoats.length], castShadow);
      const anchorTree = nearTrees[(i * 3) % Math.max(1, Math.min(nearTrees.length, 65))];
      const ang = (i / 14) * Math.PI * 2;
      const sx = anchorTree ? anchorTree.x + Math.cos(ang) * 3.2 : spawnX + Math.cos(ang) * (12 + i * 2);
      const sz = anchorTree ? anchorTree.z + Math.sin(ang) * 3.2 : spawnZ + Math.sin(ang) * (12 + i * 2);

      // Half start foraging on ground, half actively climbing/perching up trees!
      const startClimb = Boolean(anchorTree) && i % 3 === 0;
      const actor: SquirrelActor = {
        ...rig,
        state: startClimb ? 'climbing' : 'foraging',
        x: sx,
        y: startClimb ? 1.2 : 0,
        z: sz,
        yaw: ang,
        targetX: sx + Math.cos(ang + 1) * 7,
        targetZ: sz + Math.sin(ang + 1) * 7,
        targetTree: anchorTree ?? null,
        climbAngle: ang,
        climbMaxY: anchorTree ? Math.min(anchorTree.heightMeters * 0.68, 9.5) : 4.5,
        stateTimer: 2 + (i % 4),
        phase: Math.random() * Math.PI * 2,
        spinTimer: 0,
      };
      actor.root.position.set(actor.x, actor.y, actor.z);
      actor.root.userData = { kind: 'wildlife-squirrel', actor };
      this.group.add(actor.root);
      this.pickTargets.push(actor.root);
      this.squirrels.push(actor);
    }

    // 2. Spawn 18 Wiener Stadttauben (Pigeons) gathered around plazas, fountains & benches
    const pigeonAnchors: Array<{ x: number; z: number }> = [
      { x: spawnX + 4.5, z: spawnZ + 3.0 },
      { x: spawnX - 6.0, z: spawnZ - 4.0 },
      ...data.fountains.slice(0, 3).map((f) => ({ x: f.x + 2.5, z: f.z + 2.5 })),
      ...data.sports.slice(0, 2).map((s) => ({ x: s.x + 5.5, z: s.z + 4.5 })),
    ];

    for (let i = 0; i < 18; i++) {
      const anchor = pigeonAnchors[i % pigeonAnchors.length];
      const ang = (i * 2.3) % (Math.PI * 2);
      const r = 1.2 + (i % 4) * 1.1;
      const bx = anchor.x + Math.cos(ang) * r;
      const bz = anchor.z + Math.sin(ang) * r;

      const rig = buildBirdModel('pigeon', castShadow);
      const bird: BirdActor = {
        ...rig,
        state: 'pecking',
        x: bx,
        y: 0,
        z: bz,
        yaw: ang,
        homeX: anchor.x,
        homeZ: anchor.z,
        targetX: bx + Math.cos(ang + 0.5) * 2.5,
        targetY: 0,
        targetZ: bz + Math.sin(ang + 0.5) * 2.5,
        orbitRadius: 16 + (i % 4) * 5,
        orbitSpeed: 0.45 + (i % 3) * 0.1,
        orbitAngle: ang,
        cruiseAlt: 7 + (i % 4) * 2,
        stateTimer: 1.5 + (i % 4),
        phase: Math.random() * Math.PI * 2,
        dizzyTimer: 0,
      };
      bird.root.position.set(bird.x, bird.y, bird.z);
      bird.root.userData = { kind: 'wildlife-bird', actor: bird };
      this.group.add(bird.root);
      this.pickTargets.push(bird.root);
      this.birds.push(bird);
    }

    // 3. Spawn 14 Songbirds & Vienna Hooded Crows (perched in canopy + soaring overhead)
    for (let i = 0; i < 14; i++) {
      const species: BirdSpecies = i % 3 === 0 ? 'crow' : 'sparrow';
      const rig = buildBirdModel(species, castShadow);
      const tree = nearTrees[(i * 5) % Math.max(1, nearTrees.length)];
      const isPercher = i % 2 === 0 && Boolean(tree);
      const bx = isPercher && tree ? tree.x + 1.1 : spawnX + Math.cos(i) * 24;
      const by = isPercher && tree ? Math.min(tree.heightMeters * 0.55, 6.2) : 11 + (i % 5) * 2.5;
      const bz = isPercher && tree ? tree.z + 0.9 : spawnZ + Math.sin(i) * 24;

      const bird: BirdActor = {
        ...rig,
        state: isPercher ? 'perched' : 'circling',
        x: bx,
        y: by,
        z: bz,
        yaw: (i / 14) * Math.PI * 2,
        homeX: spawnX + Math.cos(i * 1.4) * 30,
        homeZ: spawnZ + Math.sin(i * 1.4) * 30,
        targetX: bx,
        targetY: by,
        targetZ: bz,
        orbitRadius: 24 + (i % 5) * 11,
        orbitSpeed: (species === 'crow' ? 0.34 : 0.48) * (i % 2 === 0 ? 1 : -1),
        orbitAngle: (i / 14) * Math.PI * 2,
        cruiseAlt: 11 + (i % 5) * 2.5,
        stateTimer: 4 + (i % 5),
        phase: Math.random() * Math.PI * 2,
        dizzyTimer: 0,
      };
      bird.root.position.set(bird.x, bird.y, bird.z);
      bird.root.userData = { kind: 'wildlife-bird', actor: bird };
      this.group.add(bird.root);
      this.pickTargets.push(bird.root);
      this.birds.push(bird);
    }

    // 4. Ambient Drifting Tree Leaves & Evening Fireflies (42 pooled particles)
    const moteGeo = new THREE.PlaneGeometry(0.16, 0.1);
    const leafColors = [0x84cc16, 0xfacc15, 0xfbbf24, 0x4ade80];
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: leafColors[i % leafColors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      });
      const mesh = new THREE.Mesh(moteGeo, mat);
      const mx = spawnX + (Math.random() - 0.5) * 75;
      const my = 1.0 + Math.random() * 11;
      const mz = spawnZ + (Math.random() - 0.5) * 75;
      mesh.position.set(mx, my, mz);
      this.group.add(mesh);
      this.motes.push({
        mesh,
        x: mx,
        y: my,
        z: mz,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(0.35 + Math.random() * 0.45),
        vz: (Math.random() - 0.5) * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 5. Spawn 18 Animated Butterflies & Honeybees around fruit trees & sunny clearings
    const edibleTrees = data.trees.filter(
      (t) =>
        t.botanical.edibility === 'edible' ||
        t.botanical.accentKind === 'pink-blossoms' ||
        t.botanical.accentKind === 'cream-blossoms'
    );
    const wingColors = [0xfbbf24, 0xf472b6, 0x38bdf8, 0xfb923c, 0xe879f9, 0xfef08a];
    const wingGeo = new THREE.PlaneGeometry(0.16, 0.12);
    wingGeo.translate(0.08, 0, 0);
    const bodyGeo = new THREE.CapsuleGeometry(0.022, 0.09, 3, 5);
    bodyGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 18; i++) {
      const isBee = i % 3 === 0;
      const root = new THREE.Group();
      const bodyMat = new THREE.MeshBasicMaterial({ color: isBee ? 0xfacc15 : 0x1e293b });
      const wingMat = new THREE.MeshBasicMaterial({
        color: isBee ? 0xe0f2fe : wingColors[i % wingColors.length],
        side: THREE.DoubleSide,
        transparent: isBee,
        opacity: isBee ? 0.72 : 1,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      root.add(body);

      const leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.set(0.015, 0.01, 0);
      if (isBee) leftWing.scale.setScalar(0.65);
      root.add(leftWing);

      const rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.set(-0.015, 0.01, 0);
      rightWing.scale.set(isBee ? -0.65 : -1, isBee ? 0.65 : 1, 1);
      root.add(rightWing);

      const refTree =
        edibleTrees.length > 0 && i < 12
          ? edibleTrees[(i * 5) % edibleTrees.length]
          : null;
      const ang = (i / 18) * Math.PI * 2;
      const hx = refTree ? refTree.x : spawnX + Math.cos(ang) * (14 + (i % 5) * 9);
      const hz = refTree ? refTree.z : spawnZ + Math.sin(ang) * (14 + (i % 5) * 9);
      const baseY = 1.05 + (i % 4) * 0.42;

      root.position.set(hx, baseY, hz);
      this.group.add(root);

      this.butterflies.push({
        root,
        leftWing,
        rightWing,
        homeX: hx,
        homeZ: hz,
        radius: 1.8 + (i % 4) * 0.9,
        speed: isBee ? 1.9 : 1.05,
        angle: ang,
        baseY,
        phase: Math.random() * Math.PI * 2,
        isBee,
      });
    }
  }

  public setTimeOfDay(mode: TimeOfDayMode) {
    this.lastTimeMode = mode;
    this.refreshMotesAppearance();
  }

  public setSeasonAndWeather(season: SeasonMode, weather: WeatherMode) {
    this.season = season;
    this.weather = weather;
    this.refreshMotesAppearance();
  }

  private refreshMotesAppearance() {
    const mode = this.lastTimeMode;
    const fireflyColors = [0xfef08a, 0xfde047, 0xa3e635];
    const springColors = [0xfbcfe8, 0xf9a8d4, 0xfef3c7, 0xbef264];
    const summerColors = [0x84cc16, 0xfacc15, 0x4ade80, 0xbef264];
    const autumnColors = [0xf59e0b, 0xd97706, 0xdc2626, 0xea580c];
    const winterColors = [0xf8fafc, 0xe0f2fe, 0xf1f5f9];

    const isNightGlow = (mode === 'twilight' || mode === 'sunset') && this.season !== 'winter';
    const palette = isNightGlow
      ? fireflyColors
      : this.season === 'spring'
      ? springColors
      : this.season === 'autumn'
      ? autumnColors
      : this.season === 'winter'
      ? winterColors
      : summerColors;

    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      const mat = m.mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(palette[i % palette.length]);
      if (this.season === 'winter') {
        mat.opacity = 0.92;
        m.mesh.scale.setScalar(1.15);
        m.vy = -(0.85 + (i % 4) * 0.22);
      } else if (isNightGlow) {
        mat.opacity = mode === 'twilight' ? 0.95 : 0.82;
        m.mesh.scale.setScalar(mode === 'twilight' ? 1.3 : 1.1);
        m.vy = -(0.35 + (i % 4) * 0.12);
      } else {
        mat.opacity = 0.78;
        m.mesh.scale.setScalar(this.season === 'autumn' ? 1.25 : 1.0);
        m.vy = -(0.38 + (i % 4) * 0.14);
      }
    }
  }

  public throwProjectile(
    kind: ThrowableKind,
    originX: number,
    originY: number,
    originZ: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    dogs: DogActor[] = []
  ) {
    // Gentle aim magnetism toward any squirrel, bird, or dog within a ~23-degree forward cone
    const norm = _tmpVec.set(dirX, dirY, dirZ).normalize();
    let bestDx = norm.x;
    let bestDy = norm.y;
    let bestDz = norm.z;
    let bestScore = 0.91;

    const consider = (tx: number, ty: number, tz: number) => {
      const dx = tx - originX;
      const dy = ty - originY;
      const dz = tz - originZ;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1.3 || dist > 42) return;
      const dot = (dx * norm.x + dy * norm.y + dz * norm.z) / dist;
      if (dot > bestScore) {
        bestScore = dot;
        bestDx = dx / dist;
        bestDy = dy / dist + Math.min(0.28, dist * 0.011);
        bestDz = dz / dist;
      }
    };

    for (const s of this.squirrels) consider(s.x, s.y + 0.28, s.z);
    for (const b of this.birds) consider(b.x, b.y + 0.25, b.z);
    for (const d of dogs) consider(d.x, 0.55, d.z);

    const mesh = buildThrowableMesh(kind);
    mesh.position.set(originX, originY, originZ);
    this.group.add(mesh);

    const speed = kind === 'duck' ? 19.5 : 26;
    this.projectiles.push({
      mesh,
      kind,
      x: originX,
      y: originY,
      z: originZ,
      vx: bestDx * speed,
      vy: bestDy * speed + 3.0,
      vz: bestDz * speed,
      bouncesLeft: kind === 'duck' ? 3 : kind === 'chestnut' ? 2 : 1,
      life: 4.5,
      resolvedHit: false,
    });
    parkAudio.playThrow();
  }

  public punchNearbyCritters(
    px: number,
    pz: number,
    fx: number,
    fz: number,
    power = 1
  ): boolean {
    let hitAny = false;
    const reach = power > 1.2 ? 3.5 : 2.9;
    for (const sq of this.squirrels) {
      const dx = sq.x - px;
      const dz = sq.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < reach && sq.y < 2.2) {
        const dot = dist < 0.3 ? 1 : (dx * fx + dz * fz) / dist;
        if (dot > 0.08) {
          this.triggerSquirrelHit(sq, 'rock', px, pz);
          if (power > 1.2) {
            sq.spinTimer = 1.65;
            sq.x += (fx || 0) * 1.4;
            sq.z += (fz || 0) * 1.4;
          }
          hitAny = true;
        }
      }
    }
    for (const bird of this.birds) {
      const dx = bird.x - px;
      const dz = bird.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < reach + 0.15 && bird.y < 2.4) {
        const dot = dist < 0.3 ? 1 : (dx * fx + dz * fz) / dist;
        if (dot > 0.08) {
          this.triggerBirdHit(bird, 'rock');
          hitAny = true;
        }
      }
    }
    return hitAny;
  }

  public throwProjectileAtWorldPoint(
    kind: ThrowableKind,
    originX: number,
    originY: number,
    originZ: number,
    tx: number,
    ty: number,
    tz: number
  ) {
    const dx = tx - originX;
    const dy = ty - originY;
    const dz = tz - originZ;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));
    const speed = kind === 'duck' ? 20 : 25;
    const flightTime = dist / speed;
    const vy = dy / flightTime + 0.5 * 18 * flightTime;

    const mesh = buildThrowableMesh(kind);
    mesh.position.set(originX, originY, originZ);
    this.group.add(mesh);

    this.projectiles.push({
      mesh,
      kind,
      x: originX,
      y: originY,
      z: originZ,
      vx: dx / flightTime,
      vy,
      vz: dz / flightTime,
      bouncesLeft: kind === 'duck' ? 3 : 1,
      life: 4.5,
      resolvedHit: false,
    });
    parkAudio.playThrow();
  }

  public feedWildlife(px: number, pz: number) {
    let attracted = 0;
    for (const b of this.birds) {
      if (Math.hypot(b.x - px, b.z - pz) < 34) {
        const ang = Math.random() * Math.PI * 2;
        const r = 1.6 + Math.random() * 2.8;
        b.targetX = px + Math.cos(ang) * r;
        b.targetZ = pz + Math.sin(ang) * r;
        b.targetY = 0;
        b.state = b.y > 0.4 ? 'flying' : 'pecking';
        b.stateTimer = 7.0;
        attracted++;
      }
    }
    for (const s of this.squirrels) {
      if (Math.hypot(s.x - px, s.z - pz) < 30) {
        const ang = Math.random() * Math.PI * 2;
        s.targetX = px + Math.cos(ang) * 3.0;
        s.targetZ = pz + Math.sin(ang) * 3.0;
        s.state = s.y > 0.5 ? 'descending' : 'foraging';
        s.stateTimer = 6.5;
        attracted++;
      }
    }
    parkAudio.playBirdChirp();
    this.callbacks.onBurst(px, 0.5, pz, 0xfef08a, 14);
    this.callbacks.onScoreOrBonus(
      attracted > 0 ? 25 : 10,
      attracted > 0
        ? `Shared crumbs with ${attracted} park critters!`
        : 'Scattered birdseed on the park path!'
    );
  }

  private findNearestClimbTree(x: number, z: number): ViennaTree | null {
    let best: ViennaTree | null = null;
    let bestD = 38;
    for (let i = 0; i < this.trees.length; i++) {
      const t = this.trees[i];
      if (t.heightMeters < 4.5) continue;
      const d = Math.hypot(t.x - x, t.z - z);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  private triggerSquirrelHit(sq: SquirrelActor, kind: ThrowableKind, px: number, pz: number) {
    sq.state = 'flipped';
    sq.spinTimer = 1.1;
    parkAudio.playSquirrelChatter();
    this.callbacks.onBurst(sq.x, sq.y + 0.35, sq.z, 0xfbbf24, 14);
    this.callbacks.onWildlifeBoop();

    // Funny reaction: 35% chance an angry squirrel throws a mini chestnut right back at the player!
    if (Math.random() < 0.38) {
      const dx = px - sq.x;
      const dy = 1.3 - (sq.y + 0.3);
      const dz = pz - sq.z;
      const dist = Math.max(1, Math.hypot(dx, dy, dz));
      const spd = 16;
      const acornMesh = buildThrowableMesh('squirrel-acorn');
      acornMesh.position.set(sq.x, sq.y + 0.4, sq.z);
      this.group.add(acornMesh);
      this.projectiles.push({
        mesh: acornMesh,
        kind: 'squirrel-acorn',
        x: sq.x,
        y: sq.y + 0.4,
        z: sq.z,
        vx: (dx / dist) * spd,
        vy: (dy / dist) * spd + 3.5,
        vz: (dz / dist) * spd,
        bouncesLeft: 1,
        life: 3.0,
        resolvedHit: false,
      });
      this.callbacks.onScoreOrBonus(35, 'Cheeky Squirrel flung an acorn back at you!');
    } else if (kind === 'pinecone' || kind === 'duck') {
      this.callbacks.onScoreOrBonus(
        50,
        kind === 'duck'
          ? 'Squirrel panicked at the Squeaky Duck & dropped a Treat!'
          : 'Sticky Pinecone trickshot! Squirrel dropped a Treat!',
        true
      );
    } else {
      this.callbacks.onScoreOrBonus(
        40,
        'Booped a scrambling Eichhörnchen straight up a tree!'
      );
    }
  }

  private triggerBirdHit(bird: BirdActor, kind: ThrowableKind) {
    bird.state = 'dizzy';
    bird.dizzyTimer = 1.4;
    if (bird.species === 'crow') parkAudio.playCrowCaw();
    else parkAudio.playPigeonFlutter();

    this.callbacks.onBurst(
      bird.x,
      bird.y + 0.25,
      bird.z,
      bird.species === 'crow' ? 0x334155 : 0xf1f5f9,
      16
    );
    this.callbacks.onWildlifeBoop();

    // Startle nearby pigeons into synchronized flock scatter!
    this.startleNearbyPigeons(bird.x, bird.z, 12);

    const msg =
      bird.species === 'crow'
        ? 'Vienna Hooded Crow dropped a Shiny Foil Coin!'
        : kind === 'duck'
        ? 'Pigeon startled by Flying Rubber Duck! Pretzel crumb bonus!'
        : 'Feather burst! Pigeons scattered in formation!';
    this.callbacks.onScoreOrBonus(40, msg);
  }

  private startleNearbyPigeons(cx: number, cz: number, radius: number) {
    let any = false;
    for (const b of this.birds) {
      if (b.state !== 'pecking') continue;
      if (Math.hypot(b.x - cx, b.z - cz) < radius) {
        const awayAng = Math.atan2(b.z - cz, b.x - cx) + (Math.random() - 0.5) * 0.9;
        const flyDist = 14 + Math.random() * 16;
        b.state = 'flying';
        b.targetX = b.homeX + Math.cos(awayAng) * flyDist;
        b.targetY = 6.5 + Math.random() * 5.0;
        b.targetZ = b.homeZ + Math.sin(awayAng) * flyDist;
        b.stateTimer = 4.5 + Math.random() * 3;
        any = true;
      }
    }
    if (any) parkAudio.playPigeonFlutter();
  }

  public update(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    dogs: DogActor[],
    strollers: StrollingNpc[],
    timeOfDay: TimeOfDayMode,
    onWallHit?: (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      kind: ThrowableKind
    ) => { x: number; y: number; z: number; nx: number; nz: number } | null
  ) {
    const px = playerPos.x;
    const pz = playerPos.z;

    // Gentle ambient park birdsong cadence
    if (elapsed > this.nextChirpTime) {
      this.nextChirpTime = elapsed + 6 + Math.random() * 6;
      for (const b of this.birds) {
        if (Math.hypot(b.x - px, b.z - pz) < 28) {
          if (b.species === 'crow' && Math.random() < 0.35) parkAudio.playCrowCaw();
          else parkAudio.playBirdChirp();
          break;
        }
      }
    }

    // 1. Update Squirrels (foraging on grass/paths, climbing UP & DOWN real tree trunks!)
    for (let i = 0; i < this.squirrels.length; i++) {
      const s = this.squirrels[i];
      s.stateTimer -= delta;

      if (s.state === 'flipped') {
        s.spinTimer -= delta;
        s.y = Math.max(0, Math.sin(Math.max(0, s.spinTimer) * Math.PI) * 1.6);
        s.bodyGroup.rotation.x += delta * 18;
        if (s.spinTimer <= 0) {
          s.bodyGroup.rotation.set(0, 0, 0);
          const tree = this.findNearestClimbTree(s.x, s.z);
          if (tree) {
            s.targetTree = tree;
            s.state = 'climbing';
            s.climbMaxY = Math.min(tree.heightMeters * 0.72, 10.5);
            s.stateTimer = 5.5;
          } else {
            s.state = 'foraging';
            s.y = 0;
            s.stateTimer = 3.0;
          }
        }
      } else if (s.state === 'foraging') {
        s.bodyGroup.rotation.x = 0;
        const distPlayer = Math.hypot(s.x - px, s.z - pz);
        if (distPlayer < 4.5 && !s.targetTree) {
          s.targetTree = this.findNearestClimbTree(s.x, s.z);
        }
        if (distPlayer < 4.5 && s.targetTree) {
          s.targetX = s.targetTree.x + Math.cos(s.climbAngle) * (s.targetTree.trunkRadiusMeters + 0.16);
          s.targetZ = s.targetTree.z + Math.sin(s.climbAngle) * (s.targetTree.trunkRadiusMeters + 0.16);
        }

        const dx = s.targetX - s.x;
        const dz = s.targetZ - s.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.55) {
          if (s.targetTree && Math.hypot(s.targetTree.x - s.x, s.targetTree.z - s.z) < s.targetTree.trunkRadiusMeters + 0.9) {
            s.state = 'climbing';
            s.climbMaxY = Math.min(s.targetTree.heightMeters * 0.68, 9.5);
            s.stateTimer = 6.0;
          } else if (s.stateTimer <= 0) {
            const nextTree = this.findNearestClimbTree(s.x, s.z);
            if (nextTree && Math.random() < 0.55) {
              s.targetTree = nextTree;
              s.climbAngle = Math.random() * Math.PI * 2;
              const r = nextTree.trunkRadiusMeters + 0.16;
              s.targetX = nextTree.x + Math.cos(s.climbAngle) * r;
              s.targetZ = nextTree.z + Math.sin(s.climbAngle) * r;
            } else {
              s.targetTree = null;
              const ang = Math.random() * Math.PI * 2;
              s.targetX = s.x + Math.cos(ang) * (5 + Math.random() * 8);
              s.targetZ = s.z + Math.sin(ang) * (5 + Math.random() * 8);
            }
            s.stateTimer = 3.5 + Math.random() * 3.0;
          }
          s.y = 0;
        } else {
          const spd = distPlayer < 6 ? 7.2 : 3.8;
          s.x += (dx / dist) * spd * delta;
          s.z += (dz / dist) * spd * delta;
          s.yaw = Math.atan2(dx, dz);
          s.phase += delta * spd * 3.8;
          s.y = Math.abs(Math.sin(s.phase)) * 0.22;
        }
      } else if (s.state === 'climbing' && s.targetTree) {
        const tree = s.targetTree;
        const r = Math.max(0.24, tree.trunkRadiusMeters + 0.15);
        s.climbAngle += delta * 1.15; // spiral gracefully around bark as it climbs!
        s.x = tree.x + Math.cos(s.climbAngle) * r;
        s.z = tree.z + Math.sin(s.climbAngle) * r;
        s.y = Math.min(s.climbMaxY, s.y + delta * 3.1);
        s.yaw = Math.atan2(tree.x - s.x, tree.z - s.z);
        s.bodyGroup.rotation.x = -Math.PI / 2.15; // nose pointed straight up trunk!
        s.phase += delta * 14;

        if (s.y >= s.climbMaxY - 0.05) {
          s.state = 'perched';
          s.bodyGroup.rotation.x = 0;
          s.stateTimer = 2.8 + Math.random() * 4.0;
        }
      } else if (s.state === 'perched') {
        s.bodyGroup.rotation.x = 0;
        s.headGroup.rotation.y = Math.sin(elapsed * 4 + i) * 0.35;
        if (s.stateTimer <= 0) {
          s.state = s.targetTree ? 'descending' : 'foraging';
        }
      } else if (s.state === 'descending' && s.targetTree) {
        const tree = s.targetTree;
        const r = Math.max(0.24, tree.trunkRadiusMeters + 0.15);
        s.climbAngle -= delta * 0.9;
        s.x = tree.x + Math.cos(s.climbAngle) * r;
        s.z = tree.z + Math.sin(s.climbAngle) * r;
        s.y = Math.max(0, s.y - delta * 2.8);
        s.yaw = Math.atan2(s.x - tree.x, s.z - tree.z);
        s.bodyGroup.rotation.x = Math.PI / 2.25; // nose down!
        s.phase += delta * 12;

        if (s.y <= 0.02) {
          s.y = 0;
          s.bodyGroup.rotation.x = 0;
          s.state = 'foraging';
          s.targetTree = null;
          const outAng = Math.random() * Math.PI * 2;
          s.targetX = s.x + Math.cos(outAng) * 9;
          s.targetZ = s.z + Math.sin(outAng) * 9;
          s.stateTimer = 4.0;
        }
      }

      // Squirrel bushy tail swish & tiny paw scramble
      s.tailGroup.rotation.x = Math.sin(elapsed * 6 + i) * 0.22;
      s.tailGroup.rotation.z = Math.cos(elapsed * 4.5 + i) * 0.14;
      s.root.position.set(s.x, s.y, s.z);
      s.root.rotation.y = s.yaw;
    }

    // 2. Update Pigeons, Songbirds & Hooded Crows
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      b.stateTimer -= delta;

      if (b.state === 'dizzy') {
        b.dizzyTimer -= delta;
        b.y += delta * 5.2;
        b.x += Math.cos(elapsed * 8 + i) * delta * 3.5;
        b.z += Math.sin(elapsed * 8 + i) * delta * 3.5;
        b.root.rotation.z += delta * 12;
        const flap = Math.sin(elapsed * 28 + i) * 0.9;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
        if (b.dizzyTimer <= 0) {
          b.root.rotation.z = 0;
          b.state = 'circling';
          b.stateTimer = 5.5;
        }
      } else if (b.state === 'pecking') {
        // Startle into flight if player runs close!
        if (Math.hypot(b.x - px, b.z - pz) < 4.2) {
          this.startleNearbyPigeons(px, pz, 8.5);
        }
        const dx = b.targetX - b.x;
        const dz = b.targetZ - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25 || b.stateTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          b.targetX = b.homeX + Math.cos(ang) * (1.2 + Math.random() * 4.5);
          b.targetZ = b.homeZ + Math.sin(ang) * (1.2 + Math.random() * 4.5);
          b.stateTimer = 1.6 + Math.random() * 2.4;
        } else {
          b.x += (dx / dist) * 1.45 * delta;
          b.z += (dz / dist) * 1.45 * delta;
          b.yaw = Math.atan2(dx, dz);
        }
        b.y = 0;
        b.headGroup.rotation.x = Math.max(0, Math.sin(elapsed * 9 + i)) * 0.55; // classic pigeon peck!
        b.leftWing.rotation.z = 0.28;
        b.rightWing.rotation.z = -0.28;
      } else if (b.state === 'flying') {
        const dx = b.targetX - b.x;
        const dy = b.targetY - b.y;
        const dz = b.targetZ - b.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 1.1 || b.stateTimer <= 0) {
          if (b.targetY <= 0.3) {
            b.y = 0;
            b.state = 'pecking';
            b.stateTimer = 3.0;
          } else {
            b.state = 'circling';
            b.stateTimer = 3.5 + Math.random() * 3.5;
          }
        } else {
          const spd = 8.2;
          b.x += (dx / dist) * spd * delta;
          b.y += (dy / dist) * spd * delta;
          b.z += (dz / dist) * spd * delta;
          b.yaw = Math.atan2(dx, dz);
        }
        const flap = Math.sin(elapsed * 24 + i) * 0.85;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      } else if (b.state === 'circling') {
        b.orbitAngle += b.orbitSpeed * delta;
        const nx = b.homeX + Math.cos(b.orbitAngle) * b.orbitRadius;
        const nz = b.homeZ + Math.sin(b.orbitAngle) * b.orbitRadius;
        const ny = b.cruiseAlt + Math.sin(elapsed * 1.4 + i) * 1.1;
        b.yaw = Math.atan2(nx - b.x, nz - b.z);
        b.x = nx;
        b.y = ny;
        b.z = nz;
        const flap = Math.sin(elapsed * 14 + i) * 0.58;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;

        if (b.species === 'pigeon' && b.stateTimer <= 0) {
          b.state = 'flying';
          b.targetX = b.homeX + (Math.random() - 0.5) * 4;
          b.targetY = 0;
          b.targetZ = b.homeZ + (Math.random() - 0.5) * 4;
          b.stateTimer = 5.0;
        }
      } else if (b.state === 'perched') {
        b.headGroup.rotation.y = Math.sin(elapsed * 3.2 + i) * 0.55;
        b.leftWing.rotation.z = 0.25;
        b.rightWing.rotation.z = -0.25;
        if (b.stateTimer <= 0) {
          b.state = 'circling';
          b.stateTimer = 6 + Math.random() * 5;
        }
      }

      b.root.position.set(b.x, b.y, b.z);
      b.root.rotation.y = b.yaw;
    }

    const pointToSegDistSq = (
      qx: number,
      qy: number,
      qz: number,
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number
    ) => {
      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const lenSq = abx * abx + aby * aby + abz * abz;
      let t = lenSq > 1e-6 ? ((qx - ax) * abx + (qy - ay) * aby + (qz - az) * abz) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + abx * t - qx;
      const cy = ay + aby * t - qy;
      const cz = az + abz * t - qz;
      return cx * cx + cy * cy + cz * cz;
    };

    // 3. Update Ballistic Throwables & Swept Collisions (Windows, Squirrels, Birds, Dogs, NPCs)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= delta;
      const prevX = p.x;
      const prevY = p.y;
      const prevZ = p.z;
      p.vy -= 18 * delta;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.z += p.vz * delta;

      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += delta * 10;
      p.mesh.rotation.z += delta * 7;

      // Building window / facade impact check (swept ray/segment)
      if (!p.resolvedHit && p.kind !== 'squirrel-acorn' && onWallHit) {
        const wallImpact = onWallHit(prevX, prevY, prevZ, p.x, p.y, p.z, p.kind);
        if (wallImpact) {
          p.resolvedHit = true;
          p.x = wallImpact.x + wallImpact.nx * 0.2;
          p.y = wallImpact.y;
          p.z = wallImpact.z + wallImpact.nz * 0.2;
          const dot = p.vx * wallImpact.nx + p.vz * wallImpact.nz;
          p.vx = (p.vx - 2 * dot * wallImpact.nx) * 0.42;
          p.vz = (p.vz - 2 * dot * wallImpact.nz) * 0.42;
          p.vy = Math.max(1.5, p.vy * 0.4);
          p.mesh.position.set(p.x, p.y, p.z);
          continue;
        }
      }

      // Ground bounce or snowball splat
      if (p.y <= 0.14) {
        p.y = 0.14;
        if (p.kind === 'snowball') {
          parkAudio.playSnowSplat();
          this.callbacks.onBurst(p.x, 0.18, p.z, 0xe0f2fe, 12);
          this.startleNearbyPigeons(p.x, p.z, 5.5);
          this.group.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (p.bouncesLeft > 0) {
          p.bouncesLeft -= 1;
          p.vy = p.kind === 'duck' ? 6.2 : 3.8;
          p.vx *= 0.58;
          p.vz *= 0.58;
          if (p.kind === 'duck') parkAudio.playDuckSqueak();
          else parkAudio.playPlonk();

          // Startle ground pigeons near landing impact!
          this.startleNearbyPigeons(p.x, p.z, 6.5);
        } else {
          this.group.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Check Squirrel / Bird / Dog / NPC swept hit if active
      if (!p.resolvedHit) {
        if (p.kind === 'squirrel-acorn') {
          if (pointToSegDistSq(px, 1.15, pz, prevX, prevY, prevZ, p.x, p.y, p.z) < 1.25) {
            p.resolvedHit = true;
            this.callbacks.onBurst(p.x, p.y, p.z, 0xfbbf24, 10);
            this.callbacks.onPlayerBoopedBySquirrel();
            this.group.remove(p.mesh);
            this.projectiles.splice(i, 1);
            continue;
          }
        } else {
          let hit = false;
          // Hit Squirrel?
          for (const sq of this.squirrels) {
            if (pointToSegDistSq(sq.x, sq.y + 0.3, sq.z, prevX, prevY, prevZ, p.x, p.y, p.z) < 1.15) {
              p.resolvedHit = true;
              this.triggerSquirrelHit(sq, p.kind, px, pz);
              hit = true;
              break;
            }
          }
          // Hit Pigeon / Bird?
          if (!hit) {
            for (const bird of this.birds) {
              if (pointToSegDistSq(bird.x, bird.y + 0.25, bird.z, prevX, prevY, prevZ, p.x, p.y, p.z) < 1.15) {
                p.resolvedHit = true;
                this.triggerBirdHit(bird, p.kind);
                hit = true;
                break;
              }
            }
          }
          // Hit Hundezone Dog?
          if (!hit) {
            for (const dog of dogs) {
              if (pointToSegDistSq(dog.x, 0.52, dog.z, prevX, prevY, prevZ, p.x, p.y, p.z) < 1.45) {
                p.resolvedHit = true;
                dog.calmedUntil = performance.now() + 7500;
                dog.chasing = false;
                // Knockback impulse away from throw
                const kLen = Math.hypot(p.vx, p.vz) || 1;
                dog.x += (p.vx / kLen) * 1.45;
                dog.z += (p.vz / kLen) * 1.45;
                dog.root.position.set(dog.x, 0.25, dog.z);
                if (p.kind === 'duck') parkAudio.playDuckSqueak();
                else parkAudio.playDogYelp();
                this.callbacks.onBurst(dog.x, 0.7, dog.z, 0xfacc15, 14);
                this.callbacks.onWildlifeBoop();
                this.callbacks.onScoreOrBonus(
                  35,
                  p.kind === 'duck'
                    ? 'Guard dog fell for your Squeaky Rubber Duck! Calmed 7.5s'
                    : 'Yelp! Bonked a Hundezone dog with your stone — bolted away!'
                );
                hit = true;
                break;
              }
            }
          }
          // Hit Strolling Park Visitor -> Slapstick Knockdown!
          if (!hit) {
            for (let si = 0; si < strollers.length; si++) {
              const npc = strollers[si];
              const nx = npc.rig.root.position.x;
              const nz = npc.rig.root.position.z;
              if (pointToSegDistSq(nx, 1.0, nz, prevX, prevY, prevZ, p.x, p.y, p.z) < 1.35) {
                p.resolvedHit = true;
                if (this.callbacks.onStrollerHit) {
                  this.callbacks.onStrollerHit(si, p.vx, p.vz, p.kind);
                } else {
                  npc.pauseTimer = 2.0;
                  if (p.kind === 'duck') parkAudio.playDuckSqueak();
                  else parkAudio.playPlonk();
                  this.callbacks.onBurst(p.x, p.y, p.z, 0x38bdf8, 8);
                }
                hit = true;
                break;
              }
            }
          }
          // Hit Wild Game or Sport NPCs via custom callback
          if (!hit && this.callbacks.onCustomHitCheck) {
            if (
              this.callbacks.onCustomHitCheck(
                prevX,
                prevY,
                prevZ,
                p.x,
                p.y,
                p.z,
                p.vx,
                p.vz,
                p.kind
              )
            ) {
              p.resolvedHit = true;
              hit = true;
            }
          }
          if (hit) {
            p.vx *= -0.35;
            p.vy = 3.2;
            p.vz *= -0.35;
          }
        }
      }

      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 4. Ambient Drifting Tree Leaves & Twilight Fireflies around player
    const isFireflyMode = timeOfDay === 'twilight' || timeOfDay === 'sunset';
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      if (isFireflyMode) {
        m.x += Math.sin(elapsed * 1.4 + m.phase) * delta * 0.7;
        m.y += Math.cos(elapsed * 1.8 + m.phase) * delta * 0.45;
        m.z += Math.cos(elapsed * 1.3 + m.phase) * delta * 0.7;
      } else {
        m.x += (m.vx + Math.sin(elapsed * 1.2 + m.phase) * 0.5) * delta;
        m.y += m.vy * delta;
        m.z += (m.vz + Math.cos(elapsed * 1.1 + m.phase) * 0.5) * delta;
        m.mesh.rotation.x += delta * 2.2;
        m.mesh.rotation.y += delta * 1.7;
      }

      if (m.y < 0.15 || Math.hypot(m.x - px, m.z - pz) > 48) {
        m.x = px + (Math.random() - 0.5) * 65;
        m.z = pz + (Math.random() - 0.5) * 65;
        m.y = isFireflyMode ? 0.9 + Math.random() * 3.8 : 6.0 + Math.random() * 6.5;
      }
      m.mesh.position.set(m.x, m.y, m.z);
    }

    // 5. Update Fluttering Butterflies & Honeybees around edible fruit trees & clearings
    const showPollinators =
      timeOfDay !== 'twilight' && this.season !== 'winter' && this.weather !== 'rain';
    for (let i = 0; i < this.butterflies.length; i++) {
      const bf = this.butterflies[i];
      bf.root.visible = showPollinators;
      if (!showPollinators) continue;
      bf.angle += bf.speed * delta;
      const nx = bf.homeX + Math.cos(bf.angle) * bf.radius + Math.sin(elapsed * 2.1 + bf.phase) * 0.45;
      const nz = bf.homeZ + Math.sin(bf.angle * 1.15) * bf.radius + Math.cos(elapsed * 1.9 + bf.phase) * 0.45;
      const ny = bf.baseY + Math.sin(elapsed * 3.4 + bf.phase) * 0.35;
      bf.root.rotation.y = Math.atan2(nx - bf.root.position.x, nz - bf.root.position.z);
      bf.root.position.set(nx, ny, nz);
      const flap = Math.sin(elapsed * (bf.isBee ? 42 : 16) + bf.phase) * 0.85;
      bf.leftWing.rotation.z = flap;
      bf.rightWing.rotation.z = -flap;
    }
  }

  public clear() {
    while (this.group.children.length > 0) {
      const child = this.group.children[0];
      this.group.remove(child);
      child.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    this.pickTargets.length = 0;
    this.squirrels = [];
    this.birds = [];
    this.butterflies = [];
    this.projectiles = [];
    this.motes = [];
    this.trees = [];
  }
}
