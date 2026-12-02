import * as THREE from 'three';
import { EDIBILITY_META, HEIGHT_TIERS } from '../data/botanicalKnowledge';
import {
  BarkStyle,
  BotanicalAccentKind,
  CanopyStyle,
  FruitVisualKind,
  LeafShape,
  SeasonMode,
  TreeColorMode,
  ViennaTree,
} from '../types/vienna';
import { ProceduralTextureSet } from './proceduralTextures';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

interface TreeRecord {
  tree: ViennaTree;
  trunkMesh: THREE.InstancedMesh;
  trunkIdx: number;
  branchMesh: THREE.InstancedMesh | null;
  branchIndices: number[];
  foliageMesh: THREE.InstancedMesh;
  foliageIndices: number[];
  sprigMesh: THREE.InstancedMesh | null;
  sprigIndices: number[];
  accentMesh: THREE.InstancedMesh | null;
  accentIndices: number[];
  ringIdx: number | null;
  bandIdx: number | null;
}

const BARK_TINTS: Record<BarkStyle, number> = {
  standard: 0x6f5844,
  platanus: 0xd6cfb8,
  birch: 0xf4f1ea,
  pine: 0x9c5a38,
  beech: 0xa2a6a0,
};

const ACCENT_COLORS: Record<Exclude<BotanicalAccentKind, 'none'>, number> = {
  'red-berries': 0xef4444,
  'purple-berries': 0x7e22ce,
  'white-candles': 0xfefce8,
  'pink-blossoms': 0xf9a8d4,
  'cream-blossoms': 0xfef3c7,
  'violet-blossoms': 0xa78bfa,
  'golden-pods': 0xf59e0b,
  hazelnuts: 0xd97706,
  cherries: 0xe11d48,
  apples: 0xdc2626,
  pears: 0xa3e635,
  apricots: 0xf97316,
  walnuts: 0x65a30d,
  'chestnut-burrs': 0x84cc16,
  plums: 0x6d28d9,
  'horse-chestnuts': 0x92400e,
};

function makeSculptedPearGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, -0.24),
    new THREE.Vector2(0.14, -0.20),
    new THREE.Vector2(0.21, -0.09),
    new THREE.Vector2(0.18, 0.04),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.06, 0.22),
    new THREE.Vector2(0.012, 0.26),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

function makeOrganicCrownGeo(radius: number, detail: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n =
      Math.sin(vx * 3.7 + seed) * 0.11 +
      Math.cos(vy * 4.3 + seed * 1.7) * 0.09 +
      Math.sin(vz * 3.9 + seed * 2.3) * 0.11;
    const scale = 1 + n;
    pos.setXYZ(i, vx * scale, vy * (0.94 + n * 0.6), vz * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeScallopedConeGeo(): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(1, 1, 10, 2);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    if (vy < 0.85) {
      const ang = Math.atan2(vz, vx);
      const flare = 1 + Math.sin(ang * 5) * 0.12;
      pos.setXYZ(i, vx * flare, vy, vz * flare);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeWeepingCurtainGeo(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.18, 0.42, 1, 8, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const ripple = 1 + Math.sin(ang * 4) * 0.16;
    pos.setX(i, vx * ripple);
    pos.setZ(i, vz * ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

export class RealisticTreeSystem {
  public readonly group = new THREE.Group();
  public readonly pickMeshes: THREE.InstancedMesh[] = [];

  private recordsById = new Map<string, TreeRecord>();
  private meshToTrees = new Map<THREE.InstancedMesh, ViennaTree[]>();
  private edibilityRingInst: THREE.InstancedMesh | null = null;
  private trunkBandInst: THREE.InstancedMesh | null = null;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private season: SeasonMode = 'summer';
  private lastColorMode: TreeColorMode = 'natural';
  private lastFilterMode = 'all';

  constructor(
    trees: ViennaTree[],
    textures: ProceduralTextureSet,
    castShadow: boolean
  ) {
    // Shared base geometries
    const trunkGeo = new THREE.CylinderGeometry(0.58, 1.22, 1, 9);
    trunkGeo.translate(0, 0.5, 0);
    const branchGeo = new THREE.CylinderGeometry(0.24, 0.52, 1, 6);
    branchGeo.translate(0, 0.5, 0);

    const broadClusterGeo = makeOrganicCrownGeo(1, 2, 1.9);
    const pineUmbrellaGeo = makeOrganicCrownGeo(1, 2, 4.3);
    const spruceConeGeo = makeScallopedConeGeo();
    const columnarGeo = makeOrganicCrownGeo(0.75, 2, 7.1);
    const weepingCurtainGeo = makeWeepingCurtainGeo();
    const ginkgoFanGeo = new THREE.CylinderGeometry(0.95, 0.48, 0.52, 9);

    const berryGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const fruitOrbGeo = new THREE.SphereGeometry(0.27, 10, 8);
    const plumOrbGeo = new THREE.SphereGeometry(0.23, 9, 8);
    plumOrbGeo.scale(0.84, 1.32, 0.84);
    const pearFruitGeo = makeSculptedPearGeo();
    const candleGeo = new THREE.ConeGeometry(0.14, 0.5, 6);
    candleGeo.translate(0, 0.25, 0);
    const blossomGeo = makeOrganicCrownGeo(0.28, 1, 3.1);
    const sprigCardGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const rootFlareGeo = new THREE.CylinderGeometry(0.88, 1.88, 0.72, 7);
    rootFlareGeo.translate(0, 0.34, 0);
    const shadowPlaneGeo = new THREE.PlaneGeometry(2.3, 2.3);
    shadowPlaneGeo.rotateX(-Math.PI / 2);

    this.geometries.push(
      trunkGeo,
      branchGeo,
      broadClusterGeo,
      pineUmbrellaGeo,
      spruceConeGeo,
      columnarGeo,
      weepingCurtainGeo,
      ginkgoFanGeo,
      berryGeo,
      fruitOrbGeo,
      plumOrbGeo,
      pearFruitGeo,
      candleGeo,
      blossomGeo,
      sprigCardGeo,
      rootFlareGeo,
      shadowPlaneGeo
    );

    const barkMapFor: Record<BarkStyle, THREE.CanvasTexture> = {
      standard: textures.barkMap,
      platanus: textures.platanusBarkMap,
      birch: textures.birchBarkMap,
      pine: textures.pineBarkMap,
      beech: textures.beechBarkMap,
    };

    // Soft ground contact shadow under every tree trunk & crown
    if (trees.length > 0) {
      const shadowMat = new THREE.MeshBasicMaterial({
        map: textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.68,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      this.materials.push(shadowMat);
      const shadowInst = new THREE.InstancedMesh(shadowPlaneGeo, shadowMat, trees.length);
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        const s = Math.max(1.2, t.crownDiameterMeters * 0.44);
        _dummy.position.set(t.x, 0.04, t.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(s, 1, s);
        _dummy.updateMatrix();
        shadowInst.setMatrixAt(i, _dummy.matrix);
      }
      shadowInst.instanceMatrix.needsUpdate = true;
      shadowInst.computeBoundingSphere();
      this.group.add(shadowInst);
    }

    // Flared root collar on mature trees (height >= 13m) for grounded silhouettes
    const rootTrees = trees.filter((t) => t.heightMeters >= 13);
    if (rootTrees.length > 0) {
      const rootMat = new THREE.MeshStandardMaterial({
        map: textures.barkMap,
        bumpMap: textures.barkBumpMap,
        bumpScale: 0.08,
        color: 0x5d4a3a,
        roughness: 0.94,
      });
      this.materials.push(rootMat);
      const rootInst = new THREE.InstancedMesh(rootFlareGeo, rootMat, rootTrees.length);
      rootInst.castShadow = castShadow;
      rootInst.receiveShadow = true;
      for (let i = 0; i < rootTrees.length; i++) {
        const t = rootTrees[i];
        _dummy.position.set(t.x, 0, t.z);
        _dummy.rotation.set(0, (t.baumId || i) * 1.1, 0);
        _dummy.scale.set(t.trunkRadiusMeters * 1.08, Math.min(1.6, t.heightMeters * 0.045), t.trunkRadiusMeters * 1.08);
        _dummy.updateMatrix();
        rootInst.setMatrixAt(i, _dummy.matrix);
      }
      rootInst.instanceMatrix.needsUpdate = true;
      rootInst.computeBoundingSphere();
      this.group.add(rootInst);
    }

    // Foliage materials per botanical LeafShape (distinct oak, maple, orchard, compound, heart, ginkgo, willow, needle)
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
    const foliageMatForLeaf = new Map<LeafShape, THREE.MeshStandardMaterial>();
    const sprigMatForLeaf = new Map<LeafShape, THREE.MeshStandardMaterial>();
    for (const ls of leafShapes) {
      const fMat = new THREE.MeshStandardMaterial({
        map: textures.foliageLeafMaps[ls],
        color: 0xffffff,
        roughness: ls === 'orchard' ? 0.74 : 0.85,
        metalness: 0.0,
      });
      const sMat = new THREE.MeshStandardMaterial({
        map: textures.leafSprigMaps[ls],
        color: 0xffffff,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.0,
      });
      foliageMatForLeaf.set(ls, fMat);
      sprigMatForLeaf.set(ls, sMat);
      this.materials.push(fMat, sMat);
    }

    // Group trees by BarkStyle, CanopyStyle+LeafShape, and BotanicalAccentKind
    const barkStyles: BarkStyle[] = ['standard', 'platanus', 'birch', 'pine', 'beech'];
    const canopyStyles: CanopyStyle[] = [
      'broad',
      'pine',
      'spruce',
      'columnar',
      'weeping',
      'ginkgo',
    ];
    const accentKinds: Exclude<BotanicalAccentKind, 'none'>[] = [
      'red-berries',
      'purple-berries',
      'white-candles',
      'pink-blossoms',
      'cream-blossoms',
      'violet-blossoms',
      'golden-pods',
      'hazelnuts',
      'cherries',
      'apples',
      'pears',
      'apricots',
      'walnuts',
      'chestnut-burrs',
      'plums',
      'horse-chestnuts',
    ];

    const trunkBatches = new Map<
      BarkStyle,
      {
        trunkMesh: THREE.InstancedMesh;
        branchMesh: THREE.InstancedMesh | null;
        trunkLookup: ViennaTree[];
        branchLookup: ViennaTree[];
        trees: ViennaTree[];
      }
    >();

    for (const bs of barkStyles) {
      const list = trees.filter((t) => t.botanical.barkStyle === bs);
      if (list.length === 0) continue;

      const mat = new THREE.MeshStandardMaterial({
        map: barkMapFor[bs],
        bumpMap: bs === 'standard' || bs === 'pine' ? textures.barkBumpMap : undefined,
        bumpScale: bs === 'pine' ? 0.09 : 0.07,
        color: BARK_TINTS[bs],
        roughness: bs === 'beech' ? 0.78 : 0.92,
        metalness: 0.0,
      });
      this.materials.push(mat);

      const trunkMesh = new THREE.InstancedMesh(trunkGeo, mat, list.length);
      trunkMesh.castShadow = castShadow;
      trunkMesh.receiveShadow = true;

      const branchCount = list.length * 3;
      const branchMesh = new THREE.InstancedMesh(branchGeo, mat, branchCount);
      branchMesh.castShadow = castShadow;

      trunkBatches.set(bs, {
        trunkMesh,
        branchMesh,
        trunkLookup: new Array(list.length),
        branchLookup: new Array(branchCount),
        trees: list,
      });
    }

    const clustersPerCanopy: Record<CanopyStyle, number> = {
      broad: 4,
      pine: 3,
      spruce: 3,
      columnar: 3,
      weeping: 5,
      ginkgo: 3,
    };

    const geoForCanopy: Record<CanopyStyle, THREE.BufferGeometry> = {
      broad: broadClusterGeo,
      pine: pineUmbrellaGeo,
      spruce: spruceConeGeo,
      columnar: columnarGeo,
      weeping: weepingCurtainGeo,
      ginkgo: ginkgoFanGeo,
    };

    const foliageBatches = new Map<
      string,
      {
        mesh: THREE.InstancedMesh;
        lookup: ViennaTree[];
        cursor: number;
      }
    >();

    for (const cs of canopyStyles) {
      for (const ls of leafShapes) {
        const list = trees.filter(
          (t) => t.botanical.canopyStyle === cs && t.botanical.leafShape === ls
        );
        if (list.length === 0) continue;
        const total = list.length * clustersPerCanopy[cs];
        const mat = foliageMatForLeaf.get(ls)!;
        const mesh = new THREE.InstancedMesh(geoForCanopy[cs], mat, total);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        foliageBatches.set(`${cs}:${ls}`, {
          mesh,
          lookup: new Array(total),
          cursor: 0,
        });
      }
    }

    // Outward 3D Botanical Leaf Sprigs (4 cards per tree on outer eye-level rim so leaves are immediately recognizable!)
    const sprigsPerTree = 4;
    const sprigBatches = new Map<
      LeafShape,
      {
        mesh: THREE.InstancedMesh;
        lookup: ViennaTree[];
        cursor: number;
      }
    >();
    for (const ls of leafShapes) {
      const list = trees.filter((t) => t.botanical.leafShape === ls);
      if (list.length === 0) continue;
      const total = list.length * sprigsPerTree;
      const mat = sprigMatForLeaf.get(ls)!;
      const mesh = new THREE.InstancedMesh(sprigCardGeo, mat, total);
      sprigBatches.set(ls, {
        mesh,
        lookup: new Array(total),
        cursor: 0,
      });
    }

    const accentCountPerTree = 8;
    const accentBatches = new Map<
      Exclude<BotanicalAccentKind, 'none'>,
      {
        mesh: THREE.InstancedMesh;
        lookup: ViennaTree[];
        cursor: number;
      }
    >();

    for (const ak of accentKinds) {
      const list = trees.filter((t) => t.botanical.accentKind === ak);
      if (list.length === 0) continue;
      const total = list.length * accentCountPerTree;
      const geo =
        ak === 'red-berries' || ak === 'purple-berries' || ak === 'cherries' || ak === 'hazelnuts'
          ? berryGeo
          : ak === 'apples' || ak === 'apricots' || ak === 'walnuts' || ak === 'chestnut-burrs'
          ? fruitOrbGeo
          : ak === 'plums'
          ? plumOrbGeo
          : ak === 'pears'
          ? pearFruitGeo
          : ak === 'white-candles'
          ? candleGeo
          : blossomGeo;
      const isGlossyFruit =
        ak === 'apples' ||
        ak === 'pears' ||
        ak === 'cherries' ||
        ak === 'plums' ||
        ak === 'apricots';
      const mat = new THREE.MeshStandardMaterial({
        color: ACCENT_COLORS[ak],
        emissive: isGlossyFruit ? ACCENT_COLORS[ak] : 0x000000,
        emissiveIntensity: isGlossyFruit ? 0.14 : 0,
        roughness: isGlossyFruit ? 0.25 : 0.55,
        metalness: isGlossyFruit ? 0.06 : 0.02,
      });
      this.materials.push(mat);
      const mesh = new THREE.InstancedMesh(geo, mat, total);
      accentBatches.set(ak, {
        mesh,
        lookup: new Array(total),
        cursor: 0,
      });
    }

    // Track cursor per bark batch
    const barkTrunkCursor = new Map<BarkStyle, number>();
    const barkBranchCursor = new Map<BarkStyle, number>();
    for (const bs of barkStyles) {
      barkTrunkCursor.set(bs, 0);
      barkBranchCursor.set(bs, 0);
    }

    // Populate all instances deterministically per tree
    for (let ti = 0; ti < trees.length; ti++) {
      const t = trees[ti];
      const h = t.heightMeters;
      const cs = t.botanical.canopyStyle;
      const bs = t.botanical.barkStyle;
      const seed = (t.baumId || ti + 1) * 1.618;

      const crownR = Math.max(1.45, t.crownDiameterMeters * 0.5);
      const trunkRatio =
        cs === 'pine' ? 0.64 : cs === 'spruce' ? 0.24 : cs === 'columnar' ? 0.26 : 0.43;
      const trunkH = Math.max(1.5, h * trunkRatio);
      const crownH = Math.max(2.0, h - trunkH * 0.78);

      // 1. Trunk
      const bBatch = trunkBatches.get(bs)!;
      const tIdx = barkTrunkCursor.get(bs)!;
      barkTrunkCursor.set(bs, tIdx + 1);

      const leanX = cs === 'pine' ? Math.sin(seed) * 0.05 : Math.sin(seed) * 0.025;
      const leanZ = cs === 'pine' ? Math.cos(seed) * 0.05 : Math.cos(seed) * 0.025;
      _dummy.position.set(t.x, 0, t.z);
      _dummy.rotation.set(leanX, seed % (Math.PI * 2), leanZ);
      _dummy.scale.set(t.trunkRadiusMeters, trunkH, t.trunkRadiusMeters);
      _dummy.updateMatrix();
      bBatch.trunkMesh.setMatrixAt(tIdx, _dummy.matrix);
      bBatch.trunkLookup[tIdx] = t;

      // 2. Visible primary Y-fork scaffold branches (3 per tree)
      const branchIndices: number[] = [];
      if (bBatch.branchMesh) {
        let brCursor = barkBranchCursor.get(bs)!;
        const forkBaseY = trunkH * (cs === 'pine' ? 0.88 : 0.78);
        const showBranches = cs !== 'spruce' && h > 3.2;

        for (let b = 0; b < 3; b++) {
          const idx = brCursor++;
          branchIndices.push(idx);
          bBatch.branchLookup[idx] = t;

          if (!showBranches) {
            bBatch.branchMesh.setMatrixAt(idx, _zeroMat);
            continue;
          }

          const ang = seed + (b * Math.PI * 2) / 3 + (b % 2) * 0.25;
          const spreadAngle = cs === 'columnar' ? 0.22 : cs === 'pine' ? 0.78 : 0.58;
          const bLen = Math.max(1.1, crownR * (cs === 'pine' ? 0.78 : 0.68));
          const bRad = Math.max(0.06, t.trunkRadiusMeters * 0.42);

          _dir
            .set(Math.cos(ang) * Math.sin(spreadAngle), Math.cos(spreadAngle), Math.sin(ang) * Math.sin(spreadAngle))
            .normalize();
          _quat.setFromUnitVectors(_up, _dir);

          _dummy.position.set(t.x, forkBaseY + (b % 2) * 0.25, t.z);
          _dummy.quaternion.copy(_quat);
          _dummy.scale.set(bRad, bLen, bRad);
          _dummy.updateMatrix();
          bBatch.branchMesh.setMatrixAt(idx, _dummy.matrix);
        }
        barkBranchCursor.set(bs, brCursor);
      }

      // 3. Canopy Clusters
      const fBatch = foliageBatches.get(`${cs}:${t.botanical.leafShape}`)!;
      const foliageIndices: number[] = [];
      const accentCenters: Array<{ x: number; y: number; z: number; rx: number; ry: number }> = [];

      if (cs === 'broad') {
        const lowerY = trunkH + crownH * 0.24;
        const lobes: Array<[number, number, number, number, number]> = [
          [0, lowerY + crownH * 0.26, 0, crownR * 0.76, crownH * 0.36],
          [Math.cos(seed) * crownR * 0.34, lowerY + crownH * 0.06, Math.sin(seed) * crownR * 0.34, crownR * 0.62, crownH * 0.30],
          [Math.cos(seed + 2.2) * crownR * 0.36, lowerY + crownH * 0.11, Math.sin(seed + 2.2) * crownR * 0.36, crownR * 0.58, crownH * 0.28],
          [Math.cos(seed + 4.3) * crownR * 0.30, lowerY + crownH * 0.34, Math.sin(seed + 4.3) * crownR * 0.30, crownR * 0.52, crownH * 0.28],
        ];
        for (let l = 0; l < lobes.length; l++) {
          const [ox, cy, oz, sx, sy] = lobes[l];
          const idx = fBatch.cursor++;
          foliageIndices.push(idx);
          fBatch.lookup[idx] = t;
          _dummy.position.set(t.x + ox, cy, t.z + oz);
          _dummy.rotation.set(0.08 * l, (seed + l * 1.4) % (Math.PI * 2), 0.05 * l);
          _dummy.scale.set(sx, sy, sx * 0.94);
          _dummy.updateMatrix();
          fBatch.mesh.setMatrixAt(idx, _dummy.matrix);
          accentCenters.push({ x: t.x + ox, y: cy, z: t.z + oz, rx: sx, ry: sy });
        }
      } else if (cs === 'pine') {
        // Tall bare trunk + flat-topped Mediterranean/Scots pine umbrella
        const topY = trunkH + crownH * 0.28;
        const pads: Array<[number, number, number, number, number]> = [
          [0, topY + crownH * 0.12, 0, crownR * 0.92, Math.max(0.9, crownH * 0.28)],
          [Math.cos(seed) * crownR * 0.36, topY - crownH * 0.02, Math.sin(seed) * crownR * 0.36, crownR * 0.66, Math.max(0.75, crownH * 0.24)],
          [Math.cos(seed + 2.8) * crownR * 0.34, topY + crownH * 0.04, Math.sin(seed + 2.8) * crownR * 0.34, crownR * 0.62, Math.max(0.75, crownH * 0.23)],
        ];
        for (let l = 0; l < pads.length; l++) {
          const [ox, cy, oz, sx, sy] = pads[l];
          const idx = fBatch.cursor++;
          foliageIndices.push(idx);
          fBatch.lookup[idx] = t;
          _dummy.position.set(t.x + ox, cy, t.z + oz);
          _dummy.rotation.set(0, (seed + l) % (Math.PI * 2), 0);
          _dummy.scale.set(sx, sy, sx * 0.95);
          _dummy.updateMatrix();
          fBatch.mesh.setMatrixAt(idx, _dummy.matrix);
        }
      } else if (cs === 'spruce') {
        // 3 overlapping scalloped evergreen tiers
        const startY = trunkH * 0.65;
        const tiers: Array<[number, number, number]> = [
          [startY, crownR * 0.95, h * 0.46],
          [startY + h * 0.24, crownR * 0.74, h * 0.42],
          [startY + h * 0.48, crownR * 0.50, h * 0.38],
        ];
        for (let l = 0; l < tiers.length; l++) {
          const [cy, sx, sy] = tiers[l];
          const idx = fBatch.cursor++;
          foliageIndices.push(idx);
          fBatch.lookup[idx] = t;
          _dummy.position.set(t.x, cy, t.z);
          _dummy.rotation.set(0, (seed + l * 0.9) % (Math.PI * 2), 0);
          _dummy.scale.set(sx, sy, sx);
          _dummy.updateMatrix();
          fBatch.mesh.setMatrixAt(idx, _dummy.matrix);
          accentCenters.push({ x: t.x, y: cy + sy * 0.35, z: t.z, rx: sx * 0.55, ry: sy * 0.28 });
        }
      } else if (cs === 'columnar') {
        const baseY = trunkH * 0.85;
        const segs: Array<[number, number, number]> = [
          [baseY + crownH * 0.22, crownR * 0.52, crownH * 0.38],
          [baseY + crownH * 0.52, crownR * 0.46, crownH * 0.36],
          [baseY + crownH * 0.80, crownR * 0.34, crownH * 0.28],
        ];
        for (let l = 0; l < segs.length; l++) {
          const [cy, sx, sy] = segs[l];
          const idx = fBatch.cursor++;
          foliageIndices.push(idx);
          fBatch.lookup[idx] = t;
          _dummy.position.set(t.x, cy, t.z);
          _dummy.rotation.set(0, seed + l, 0);
          _dummy.scale.set(sx, sy, sx);
          _dummy.updateMatrix();
          fBatch.mesh.setMatrixAt(idx, _dummy.matrix);
        }
      } else if (cs === 'weeping') {
        // 1 crown dome + 4 hanging weeping curtains
        const domeY = trunkH + crownH * 0.34;
        const domeIdx = fBatch.cursor++;
        foliageIndices.push(domeIdx);
        fBatch.lookup[domeIdx] = t;
        _dummy.position.set(t.x, domeY, t.z);
        _dummy.rotation.set(0, seed, 0);
        _dummy.scale.set(crownR * 1.4, crownH * 0.55, crownR * 1.4);
        _dummy.updateMatrix();
        fBatch.mesh.setMatrixAt(domeIdx, _dummy.matrix);

        const drapeH = Math.max(2.2, crownH * 0.72);
        const drapeY = domeY - drapeH * 0.34;
        for (let c = 0; c < 4; c++) {
          const ang = seed + (c * Math.PI) / 2;
          const rOff = crownR * 0.52;
          const idx = fBatch.cursor++;
          foliageIndices.push(idx);
          fBatch.lookup[idx] = t;
          _dummy.position.set(t.x + Math.cos(ang) * rOff, drapeY, t.z + Math.sin(ang) * rOff);
          _dummy.rotation.set(0, ang, 0);
          _dummy.scale.set(crownR * 0.92, drapeH, crownR * 0.92);
          _dummy.updateMatrix();
          fBatch.mesh.setMatrixAt(idx, _dummy.matrix);
        }
      } else if (cs === 'ginkgo') {
        // Layered architectural fan tiers
        const baseY = trunkH + crownH * 0.14;
        const fans: Array<[number, number, number, number, number]> = [
          [0, baseY + crownH * 0.15, 0, crownR * 0.85, crownH * 0.38],
          [Math.cos(seed) * crownR * 0.25, baseY + crownH * 0.42, Math.sin(seed) * crownR * 0.25, crownR * 0.72, crownH * 0.36],
          [-Math.cos(seed) * crownR * 0.18, baseY + crownH * 0.68, -Math.sin(seed) * crownR * 0.18, crownR * 0.55, crownH * 0.34],
        ];
        for (let l = 0; l < fans.length; l++) {
          const [ox, cy, oz, sx, sy] = fans[l];
          const idx = fBatch.cursor++;
          foliageIndices.push(idx);
          fBatch.lookup[idx] = t;
          _dummy.position.set(t.x + ox, cy, t.z + oz);
          _dummy.rotation.set(0.06, seed + l * 1.1, -0.05);
          _dummy.scale.set(sx, sy, sx * 0.88);
          _dummy.updateMatrix();
          fBatch.mesh.setMatrixAt(idx, _dummy.matrix);
        }
      }

      // 3b. Outward 3D Botanical Leaf Sprigs around eye-level/lower outer rim
      const sBatch = sprigBatches.get(t.botanical.leafShape) ?? null;
      const sprigIndices: number[] = [];
      if (sBatch) {
        const sprigBaseY = Math.min(3.4, Math.max(1.75, trunkH * 0.78));
        const sprigReach = Math.max(1.1, crownR * 0.78);
        const sprigScale = Math.max(0.9, Math.min(1.85, crownR * 0.34));
        for (let sp = 0; sp < sprigsPerTree; sp++) {
          const idx = sBatch.cursor++;
          sprigIndices.push(idx);
          sBatch.lookup[idx] = t;
          const ang = seed + (sp * Math.PI * 2) / sprigsPerTree + 0.35;
          _dummy.position.set(
            t.x + Math.cos(ang) * sprigReach,
            sprigBaseY + (sp % 2) * 0.55,
            t.z + Math.sin(ang) * sprigReach
          );
          _dummy.rotation.set(0.18 * (sp % 2 === 0 ? 1 : -1), ang + Math.PI * 0.5, 0.14);
          _dummy.scale.setScalar(sprigScale);
          _dummy.updateMatrix();
          sBatch.mesh.setMatrixAt(idx, _dummy.matrix);
        }
      }

      // 4. Botanical Accent Clusters (visible fruits, nuts, berries, chestnut candles, blossoms)
      let accentMesh: THREE.InstancedMesh | null = null;
      const accentIndices: number[] = [];
      if (t.botanical.accentKind !== 'none') {
        const aBatch = accentBatches.get(t.botanical.accentKind);
        if (aBatch) {
          accentMesh = aBatch.mesh;
          const isCandle = t.botanical.accentKind === 'white-candles';
          const isFruitOrBerry =
            t.botanical.accentKind === 'red-berries' ||
            t.botanical.accentKind === 'purple-berries' ||
            t.botanical.accentKind === 'cherries' ||
            t.botanical.accentKind === 'apples' ||
            t.botanical.accentKind === 'pears' ||
            t.botanical.accentKind === 'plums' ||
            t.botanical.accentKind === 'apricots' ||
            t.botanical.accentKind === 'hazelnuts' ||
            t.botanical.accentKind === 'walnuts' ||
            t.botanical.accentKind === 'chestnut-burrs';
          const centerY = trunkH + crownH * 0.32;

          for (let a = 0; a < accentCountPerTree; a++) {
            const idx = aBatch.cursor++;
            accentIndices.push(idx);
            aBatch.lookup[idx] = t;

            const ang = seed + (a * Math.PI * 2) / accentCountPerTree;
            const ref =
              accentCenters.length > 0
                ? accentCenters[a % accentCenters.length]
                : { x: t.x, y: centerY, z: t.z, rx: crownR * 0.76, ry: crownH * 0.34 };

            const px = ref.x + Math.cos(ang) * ref.rx * (isFruitOrBerry ? 0.92 : 0.8);
            const pz = ref.z + Math.sin(ang) * ref.rx * (isFruitOrBerry ? 0.92 : 0.8);
            const rawPy = isCandle
              ? ref.y + ref.ry * 0.72
              : isFruitOrBerry
              ? Math.max(1.75, ref.y - ref.ry * (0.28 + (a % 3) * 0.2))
              : ref.y + ((a % 3) - 1) * ref.ry * 0.35;

            _dummy.position.set(px, rawPy, pz);
            _dummy.rotation.set(0, ang, isCandle ? 0.08 : 0);
            const aScale = isFruitOrBerry
              ? Math.max(1.08, Math.min(2.15, crownR * 0.42))
              : isCandle
              ? Math.max(0.95, Math.min(2.1, crownR * 0.36))
              : Math.max(0.95, Math.min(2.4, crownR * 0.42));
            _dummy.scale.setScalar(aScale);
            _dummy.updateMatrix();
            aBatch.mesh.setMatrixAt(idx, _dummy.matrix);
          }
        }
      }

      this.recordsById.set(t.id, {
        tree: t,
        trunkMesh: bBatch.trunkMesh,
        trunkIdx: tIdx,
        branchMesh: bBatch.branchMesh,
        branchIndices,
        foliageMesh: fBatch.mesh,
        foliageIndices,
        sprigMesh: sBatch ? sBatch.mesh : null,
        sprigIndices,
        accentMesh,
        accentIndices,
        ringIdx: null,
        bandIdx: null,
      });
    }

    // Finalize & mount trunk/branch batches
    for (const batch of trunkBatches.values()) {
      batch.trunkMesh.instanceMatrix.needsUpdate = true;
      batch.trunkMesh.computeBoundingSphere();
      this.group.add(batch.trunkMesh);
      this.pickMeshes.push(batch.trunkMesh);
      this.meshToTrees.set(batch.trunkMesh, batch.trunkLookup);

      if (batch.branchMesh) {
        batch.branchMesh.instanceMatrix.needsUpdate = true;
        batch.branchMesh.computeBoundingSphere();
        this.group.add(batch.branchMesh);
        this.pickMeshes.push(batch.branchMesh);
        this.meshToTrees.set(batch.branchMesh, batch.branchLookup);
      }
    }

    // Finalize & mount foliage batches
    for (const batch of foliageBatches.values()) {
      batch.mesh.instanceMatrix.needsUpdate = true;
      batch.mesh.computeBoundingSphere();
      this.group.add(batch.mesh);
      this.pickMeshes.push(batch.mesh);
      this.meshToTrees.set(batch.mesh, batch.lookup);
    }

    // Finalize & mount 3D leaf sprig cards
    for (const batch of sprigBatches.values()) {
      batch.mesh.instanceMatrix.needsUpdate = true;
      batch.mesh.computeBoundingSphere();
      this.group.add(batch.mesh);
      this.pickMeshes.push(batch.mesh);
      this.meshToTrees.set(batch.mesh, batch.lookup);
    }

    // Finalize & mount accent batches
    for (const batch of accentBatches.values()) {
      batch.mesh.instanceMatrix.needsUpdate = true;
      batch.mesh.computeBoundingSphere();
      this.group.add(batch.mesh);
      this.pickMeshes.push(batch.mesh);
      this.meshToTrees.set(batch.mesh, batch.lookup);
    }

    // Edibility / Toxicity ground indicator rings & colored bark trunk bands
    const markedTrees = trees.filter((t) => t.botanical.edibility !== 'non-edible');
    if (markedTrees.length > 0) {
      const ringGeo = new THREE.RingGeometry(0.95, 1.28, 20);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

      const bandGeo = new THREE.CylinderGeometry(1.06, 1.1, 0.24, 12, 1, true);
      const bandMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.5,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });

      this.geometries.push(ringGeo, bandGeo);
      this.materials.push(ringMat, bandMat);

      this.edibilityRingInst = new THREE.InstancedMesh(ringGeo, ringMat, markedTrees.length);
      this.trunkBandInst = new THREE.InstancedMesh(bandGeo, bandMat, markedTrees.length);
      for (let i = 0; i < markedTrees.length; i++) {
        const t = markedTrees[i];
        _dummy.position.set(t.x, 0.065, t.z);
        _dummy.rotation.set(0, 0, 0);
        const rScale = Math.max(1.0, t.trunkRadiusMeters * 2.8);
        _dummy.scale.set(rScale, 1, rScale);
        _dummy.updateMatrix();
        this.edibilityRingInst.setMatrixAt(i, _dummy.matrix);
        _color.set(EDIBILITY_META[t.botanical.edibility].color);
        this.edibilityRingInst.setColorAt(i, _color);

        const bandY = Math.min(1.42, Math.max(0.75, t.heightMeters * 0.16));
        _dummy.position.set(t.x, bandY, t.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(t.trunkRadiusMeters, 1, t.trunkRadiusMeters);
        _dummy.updateMatrix();
        this.trunkBandInst.setMatrixAt(i, _dummy.matrix);
        this.trunkBandInst.setColorAt(i, _color);

        const rec = this.recordsById.get(t.id);
        if (rec) {
          rec.ringIdx = i;
          rec.bandIdx = i;
        }
      }
      this.edibilityRingInst.instanceMatrix.needsUpdate = true;
      if (this.edibilityRingInst.instanceColor) {
        this.edibilityRingInst.instanceColor.needsUpdate = true;
      }
      this.edibilityRingInst.computeBoundingSphere();

      this.trunkBandInst.instanceMatrix.needsUpdate = true;
      if (this.trunkBandInst.instanceColor) {
        this.trunkBandInst.instanceColor.needsUpdate = true;
      }
      this.trunkBandInst.computeBoundingSphere();

      this.group.add(this.edibilityRingInst, this.trunkBandInst);
    }
  }

  public getTreeFromHit(hit: THREE.Intersection): ViennaTree | null {
    if (hit.instanceId === undefined) return null;
    const lookup = this.meshToTrees.get(hit.object as THREE.InstancedMesh);
    if (!lookup) return null;
    return lookup[hit.instanceId] ?? null;
  }

  public removeTree(tree: ViennaTree) {
    const rec = this.recordsById.get(tree.id);
    if (!rec) return;

    // Leave short chopped/charred stump
    _dummy.position.set(tree.x, 0, tree.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(tree.trunkRadiusMeters, 0.45, tree.trunkRadiusMeters);
    _dummy.updateMatrix();
    rec.trunkMesh.setMatrixAt(rec.trunkIdx, _dummy.matrix);
    rec.trunkMesh.instanceMatrix.needsUpdate = true;

    if (rec.branchMesh) {
      for (const idx of rec.branchIndices) {
        rec.branchMesh.setMatrixAt(idx, _zeroMat);
      }
      rec.branchMesh.instanceMatrix.needsUpdate = true;
    }

    for (const idx of rec.foliageIndices) {
      rec.foliageMesh.setMatrixAt(idx, _zeroMat);
    }
    rec.foliageMesh.instanceMatrix.needsUpdate = true;

    if (rec.sprigMesh) {
      for (const idx of rec.sprigIndices) {
        rec.sprigMesh.setMatrixAt(idx, _zeroMat);
      }
      rec.sprigMesh.instanceMatrix.needsUpdate = true;
    }

    if (rec.accentMesh) {
      for (const idx of rec.accentIndices) {
        rec.accentMesh.setMatrixAt(idx, _zeroMat);
      }
      rec.accentMesh.instanceMatrix.needsUpdate = true;
    }

    if (rec.ringIdx !== null && this.edibilityRingInst) {
      this.edibilityRingInst.setMatrixAt(rec.ringIdx, _zeroMat);
      this.edibilityRingInst.instanceMatrix.needsUpdate = true;
    }

    if (rec.bandIdx !== null && this.trunkBandInst) {
      this.trunkBandInst.setMatrixAt(rec.bandIdx, _zeroMat);
      this.trunkBandInst.instanceMatrix.needsUpdate = true;
    }
  }

  public setSeason(season: SeasonMode) {
    this.season = season;
    this.applyColors(this.lastColorMode, this.lastFilterMode, season);
  }

  public applyColors(colorMode: TreeColorMode, filterMode: string, seasonOverride?: SeasonMode) {
    if (seasonOverride) this.season = seasonOverride;
    this.lastColorMode = colorMode;
    this.lastFilterMode = filterMode;
    const activeSeason = this.season;
    const touchedMeshes = new Set<THREE.InstancedMesh>();
    const slate = new THREE.Color(0x283530);
    const springLime = new THREE.Color(0x84cc16);
    const springBlossom = new THREE.Color(0xf9a8d4);
    const autumnColors = [
      new THREE.Color(0xd97706),
      new THREE.Color(0xf59e0b),
      new THREE.Color(0xb91c1c),
      new THREE.Color(0xea580c),
    ];
    const winterFrost = new THREE.Color(0xdbeafe);
    const winterConifer = new THREE.Color(0xcbd5e1);

    let i = 0;
    for (const rec of this.recordsById.values()) {
      const t = rec.tree;
      let hex = t.botanical.foliageHex;
      if (colorMode === 'height') {
        hex = HEIGHT_TIERS[t.heightTier].threeColor;
      } else if (colorMode === 'edibility') {
        hex = EDIBILITY_META[t.botanical.edibility].color;
      }

      const matchesFilter = doesTreeMatchFilter(t, filterMode);
      const isNatural = colorMode === 'natural';
      const hasSpringBlossom =
        t.botanical.accentKind === 'pink-blossoms' ||
        t.botanical.accentKind === 'cream-blossoms' ||
        t.botanical.accentKind === 'cherries' ||
        t.botanical.accentKind === 'apples' ||
        t.botanical.accentKind === 'apricots';

      for (let c = 0; c < rec.foliageIndices.length; c++) {
        const idx = rec.foliageIndices[c];
        _color.set(hex);
        if (!matchesFilter) {
          _color.lerp(slate, 0.82);
        } else {
          if (isNatural) {
            if (activeSeason === 'spring') {
              if (hasSpringBlossom) {
                _color.lerp(springBlossom, c % 2 === 0 ? 0.62 : 0.38);
              } else if (!t.botanical.isConifer) {
                _color.lerp(springLime, 0.25);
              }
            } else if (activeSeason === 'autumn') {
              if (!t.botanical.isConifer) {
                const autCol = autumnColors[(i + c) % autumnColors.length];
                _color.lerp(autCol, 0.78);
              } else {
                _color.offsetHSL(-0.02, -0.05, -0.03);
              }
            } else if (activeSeason === 'winter') {
              if (t.botanical.isConifer) {
                _color.lerp(winterConifer, c === 0 ? 0.36 : 0.16);
              } else {
                _color.lerp(winterFrost, c === 0 ? 0.68 : 0.48);
              }
            }
          }
          const shift = (((i * 73) % 11) - 5) * 0.011;
          const clusterLift = c === 0 ? 0.035 : c % 2 === 0 ? 0.015 : -0.022;
          _color.offsetHSL(shift * 0.45, 0.02, shift + clusterLift);
        }
        rec.foliageMesh.setColorAt(idx, _color);
      }
      touchedMeshes.add(rec.foliageMesh);

      if (rec.sprigMesh) {
        _color.set(hex);
        if (!matchesFilter) {
          _color.lerp(slate, 0.82);
        } else {
          if (isNatural) {
            if (activeSeason === 'spring' && !t.botanical.isConifer) {
              _color.lerp(hasSpringBlossom ? springBlossom : springLime, 0.42);
            } else if (activeSeason === 'autumn' && !t.botanical.isConifer) {
              _color.lerp(autumnColors[i % autumnColors.length], 0.76);
            } else if (activeSeason === 'winter') {
              _color.lerp(t.botanical.isConifer ? winterConifer : winterFrost, 0.56);
            }
          }
          _color.offsetHSL(0, 0.04, 0.05);
        }
        for (const sIdx of rec.sprigIndices) {
          rec.sprigMesh.setColorAt(sIdx, _color);
        }
        touchedMeshes.add(rec.sprigMesh);
      }
      i++;
    }

    for (const m of touchedMeshes) {
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  public dispose() {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries = [];
    this.materials = [];
    this.recordsById.clear();
    this.meshToTrees.clear();
  }
}

export function doesTreeMatchFilter(t: ViennaTree, filterMode: string): boolean {
  switch (filterMode) {
    case 'edible':
      return t.botanical.edibility === 'edible';
    case 'conditional':
      return t.botanical.edibility === 'conditional';
    case 'poisonous':
      return t.botanical.edibility === 'poisonous';
    case 'non-edible':
      return t.botanical.edibility === 'non-edible';
    case 'berries':
      return (
        t.botanical.edibility !== 'non-edible' &&
        (t.botanical.accentKind === 'red-berries' ||
          t.botanical.accentKind === 'purple-berries' ||
          /malus|pyrus|prunus|morus|cornus|sambucus|sorbus|amelanchier|crataegus|juglans|castanea|corylus/i.test(
            t.genus
          ))
      );
    case 'conifer':
      return t.botanical.isConifer;
    case 'broadleaf':
      return !t.botanical.isConifer;
    default:
      return true;
  }
}

interface TrunkPlaqueSlot {
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  assignedTreeId: string | null;
}

/**
 * Pool of crisp botanical plaques mounted directly on nearby tree trunks as you walk by,
 * displaying the tree's name and whether it is Edible or Poisonous.
 */
export class TrunkPlaquePool {
  public readonly group = new THREE.Group();
  private slots: TrunkPlaqueSlot[] = [];
  private sharedGeo: THREE.PlaneGeometry;

  constructor(poolSize = 8) {
    this.sharedGeo = new THREE.PlaneGeometry(1.72, 0.72);
    for (let i = 0; i < poolSize; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 440;
      canvas.height = 184;
      const ctx = canvas.getContext('2d')!;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.sharedGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.slots.push({ mesh, canvas, ctx, tex, assignedTreeId: null });
    }
  }

  private drawVisualIcon(
    ctx: CanvasRenderingContext2D,
    leafShape: LeafShape,
    fruitVisual: FruitVisualKind,
    foliageHex: string,
    cx: number,
    cy: number
  ) {
    ctx.save();
    // Soft medallion backing
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.stroke();

    // Small background leaf silhouette
    ctx.save();
    ctx.translate(cx - 8, cy - 4);
    ctx.rotate(-0.35);
    ctx.fillStyle = foliageHex;
    ctx.beginPath();
    if (leafShape === 'ginkgo') {
      ctx.moveTo(0, 18);
      ctx.lineTo(-20, -8);
      ctx.quadraticCurveTo(0, -24, 20, -8);
    } else if (leafShape === 'maple') {
      ctx.moveTo(0, -22);
      ctx.lineTo(7, -8);
      ctx.lineTo(22, -10);
      ctx.lineTo(10, 4);
      ctx.lineTo(16, 18);
      ctx.lineTo(0, 10);
      ctx.lineTo(-16, 18);
      ctx.lineTo(-10, 4);
      ctx.lineTo(-22, -10);
      ctx.lineTo(-7, -8);
    } else if (leafShape === 'oak') {
      ctx.ellipse(0, 0, 12, 22, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(18, -2, 0, 22);
      ctx.quadraticCurveTo(-18, -2, 0, -22);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Foreground bright Fruit / Safety silhouette for instant visual recognition
    ctx.save();
    ctx.translate(cx + 8, cy + 7);
    if (fruitVisual === 'apple') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(-5, -3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(3, -20);
      ctx.stroke();
    } else if (fruitVisual === 'pear') {
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(0, 6, 13, 0, Math.PI * 2);
      ctx.arc(0, -7, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruitVisual === 'cherry') {
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(2, -18);
      ctx.lineTo(-8, 4);
      ctx.moveTo(2, -18);
      ctx.lineTo(10, 6);
      ctx.stroke();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(-8, 8, 8.5, 0, Math.PI * 2);
      ctx.arc(10, 9, 8.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruitVisual === 'plum') {
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.ellipse(0, 2, 12, 16, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8b4fe';
      ctx.beginPath();
      ctx.arc(-4, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruitVisual === 'apricot') {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(-5, -3, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (fruitVisual === 'walnut' || fruitVisual === 'hazelnut' || fruitVisual === 'chestnut') {
      ctx.fillStyle = fruitVisual === 'chestnut' ? '#9a3412' : '#b45309';
      ctx.beginPath();
      ctx.ellipse(0, 2, 13, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#65a30d';
      ctx.beginPath();
      ctx.arc(0, -10, 10, Math.PI, 0);
      ctx.fill();
    } else if (fruitVisual === 'berry') {
      ctx.fillStyle = '#dc2626';
      for (const [bx, by] of [
        [-7, -2],
        [7, -2],
        [0, 6],
        [-6, 12],
        [6, 12],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fruitVisual === 'toxic') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(16, 14);
      ctx.lineTo(-16, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 18px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 4);
    } else if (fruitVisual === 'blossom') {
      ctx.fillStyle = '#f9a8d4';
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  private drawPlaque(slot: TrunkPlaqueSlot, tree: ViennaTree) {
    const { ctx, canvas } = slot;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Rounded dark timber plaque background
    const r = 18;
    ctx.fillStyle = 'rgba(14, 23, 18, 0.95)';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    const ed = tree.botanical.edibility;
    const badgeColor =
      ed === 'poisonous'
        ? '#dc2626'
        : ed === 'edible'
        ? '#059669'
        : ed === 'conditional'
        ? '#d97706'
        : '#475569';
    const badgeText =
      ed === 'poisonous'
        ? '☠ POISONOUS / DO NOT EAT'
        : ed === 'edible'
        ? `✦ EDIBLE · ${(tree.botanical.fruitLabel || 'FRUIT TREE').toUpperCase()}`
        : ed === 'conditional'
        ? `⚠ COOKED ONLY · ${(tree.botanical.fruitLabel || 'CONDITIONAL').toUpperCase()}`
        : '• NON-EDIBLE PARK TREE';

    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Top status banner
    ctx.fillStyle = badgeColor;
    ctx.fillRect(14, 14, w - 28, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText.length > 36 ? badgeText.slice(0, 35) + '…' : badgeText, w / 2, 33);

    // Left visual Leaf + Fruit Icon (instant visual cue without reading!)
    this.drawVisualIcon(
      ctx,
      tree.botanical.leafShape,
      tree.botanical.fruitVisual,
      tree.botanical.foliageHex,
      62,
      112
    );

    // German Name & Latin/Height right beside visual icon
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      tree.germanName.length > 21 ? tree.germanName.slice(0, 20) + '…' : tree.germanName,
      116,
      88
    );

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'italic 18px "Plus Jakarta Sans", system-ui, sans-serif';
    const sub = `${tree.latinName} · ${Math.round(tree.heightMeters)}m`;
    ctx.fillText(sub.length > 29 ? sub.slice(0, 28) + '…' : sub, 116, 122);

    ctx.fillStyle = '#fde68a';
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    const hint = `${tree.botanical.leafShape.toUpperCase()} LEAF · ${tree.botanical.season || 'Park Specimen'}`;
    ctx.fillText(hint.length > 34 ? hint.slice(0, 33) + '…' : hint, 116, 152);

    slot.tex.needsUpdate = true;
    slot.assignedTreeId = tree.id;
  }

  public update(
    playerX: number,
    playerZ: number,
    cameraX: number,
    cameraZ: number,
    trees: ViennaTree[],
    removedIds: Set<string>,
    filterMode = 'all'
  ) {
    const nearby: Array<{ tree: ViennaTree; dist: number; matches: boolean }> = [];
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (removedIds.has(t.id)) continue;
      const d = Math.hypot(t.x - playerX, t.z - playerZ);
      const matches = doesTreeMatchFilter(t, filterMode);
      const maxRange = filterMode !== 'all' && matches ? 32 : 20;
      if (d <= maxRange) {
        if (
          filterMode === 'all' ||
          filterMode === 'fountains' ||
          filterMode === 'sports' ||
          filterMode === 'dogzones' ||
          filterMode === 'landmarks' ||
          matches
        ) {
          nearby.push({ tree: t, dist: d, matches });
        }
      }
    }
    nearby.sort((a, b) => {
      if (a.matches !== b.matches) return a.matches ? -1 : 1;
      return a.dist - b.dist;
    });

    for (let s = 0; s < this.slots.length; s++) {
      const slot = this.slots[s];
      if (s >= nearby.length) {
        slot.mesh.visible = false;
        continue;
      }
      const { tree, dist } = nearby[s];
      if (slot.assignedTreeId !== tree.id) {
        this.drawPlaque(slot, tree);
      }

      // Mount right on the front face of the trunk facing the viewer
      const dx = cameraX - tree.x;
      const dz = cameraZ - tree.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = dx / len;
      const nz = dz / len;
      const offsetR = Math.max(0.28, tree.trunkRadiusMeters * 0.96) + 0.14;
      const plaqueY = Math.min(2.05, Math.max(1.25, tree.heightMeters * 0.24));

      slot.mesh.position.set(tree.x + nx * offsetR, plaqueY, tree.z + nz * offsetR);
      slot.mesh.rotation.set(0, Math.atan2(nx, nz), 0);
      const scale = dist < 8 ? 1.0 : 0.88;
      slot.mesh.scale.set(scale, scale, 1);
      slot.mesh.visible = true;
    }
  }

  public clear() {
    for (const slot of this.slots) {
      slot.mesh.visible = false;
      slot.assignedTreeId = null;
    }
  }

  public dispose() {
    this.sharedGeo.dispose();
    for (const slot of this.slots) {
      slot.tex.dispose();
      (slot.mesh.material as THREE.Material).dispose();
    }
    this.slots = [];
  }
}

