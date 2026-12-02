import * as THREE from 'three';
import { BikeStation, ParkActivityStation, ParkMusician } from '../types/vienna';
import { buildParkCharacter } from './proceduralActors';

function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  textHex = '#ffffff'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = accentHex;
  ctx.fillRect(16, 16, 480, 44);

  ctx.fillStyle = '#0b120e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle.slice(0, 34), 256, 38);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.fillText(title.slice(0, 24), 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface WienerTramRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.MeshBasicMaterial[];
}

/**
 * Multi-part classic red & white Wiener Straßenbahn ("Bim") streetcar.
 * Faces +Z in local coordinates so lookAt/rotation.y matches yaw cleanly.
 */
export function buildWienerStrassenbahnModel(
  lineLabel: string,
  destination: string,
  castShadow: boolean
): WienerTramRig {
  const root = new THREE.Group();

  const redBodyMat = new THREE.MeshStandardMaterial({
    color: 0xc81e1e,
    roughness: 0.34,
    metalness: 0.18,
  });
  const whiteBandMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.1,
  });
  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.8,
  });

  // 1. Undercarriage & Bogies
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.38, 10.6), darkChassisMat);
  chassis.position.y = 0.42;
  chassis.castShadow = castShadow;
  root.add(chassis);

  // 2. 6 steel wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.16, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];
  for (const wz of [-3.6, 0, 3.6]) {
    for (const wx of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(wheelGeo, steelMat);
      wheel.position.set(wx, 0.32, wz);
      root.add(wheel);
      wheels.push(wheel);
    }
  }

  // 3. Red lower tram hull
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.92, 11.2), redBodyMat);
  lowerBody.position.y = 1.02;
  lowerBody.castShadow = castShadow;
  lowerBody.receiveShadow = true;
  root.add(lowerBody);

  // 4. White Viennese window surround band
  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.05, 11.05), whiteBandMat);
  upperBand.position.y = 1.98;
  upperBand.castShadow = castShadow;
  root.add(upperBand);

  // 5. Recessed panoramic passenger windows & cab windshields
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.8, 9.6), glassMat);
  sideGlass.position.y = 2.0;
  root.add(sideGlass);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 11.14), glassMat);
  frontGlass.position.y = 2.0;
  root.add(frontGlass);

  // 6. Rounded Red Roof Crown + Roof Pods
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 10.8), redBodyMat);
  roof.position.y = 2.62;
  roof.castShadow = castShadow;
  root.add(roof);

  const roofPod = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 6.2), darkChassisMat);
  roofPod.position.y = 2.82;
  root.add(roofPod);

  // 7. Rooftop Diamond Pantograph
  const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 1.1), steelMat);
  pantoBase.position.set(0, 2.94, 1.2);
  root.add(pantoBase);

  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), steelMat);
  arm1.position.set(0, 3.32, 1.05);
  arm1.rotation.x = 0.42;
  root.add(arm1);

  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), steelMat);
  arm2.position.set(0, 3.32, 1.35);
  arm2.rotation.x = -0.42;
  root.add(arm2);

  const contactBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.08), steelMat);
  contactBar.position.set(0, 3.74, 1.2);
  root.add(contactBar);

  // 8. Destination LED boards front & side
  const ledTex = makeSignTexture(
    `${lineLabel} · ${destination}`,
    'WIENER LINIEN · BIM',
    '#111827',
    '#f59e0b',
    '#fde68a'
  );
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });
  const frontLed = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.38), ledMat);
  frontLed.position.set(0, 2.55, 5.58);
  root.add(frontLed);

  const backLed = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.38), ledMat);
  backLed.position.set(0, 2.55, -5.58);
  backLed.rotation.y = Math.PI;
  root.add(backLed);

  // 9. Twin headlights + tail lights
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const headlights: THREE.MeshBasicMaterial[] = [headlightMat];
  for (const sx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.88, 5.62);
    root.add(hl);

    const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), taillightMat);
    tl.rotation.x = Math.PI / 2;
    tl.position.set(sx, 0.88, -5.62);
    root.add(tl);
  }

  return { root, wheels, headlightMat: headlightMat, headlights } as any;
}

export interface RiverBoatRig {
  root: THREE.Group;
  leftOar: THREE.Group;
  rightOar: THREE.Group;
}

/**
 * Multi-part Viennese wooden park rowboat with brass bow lantern and hinged rowing oars.
 */
export function buildRiverBoatModel(castShadow: boolean): RiverBoatRig {
  const root = new THREE.Group();

  const hullWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e26,
    roughness: 0.72,
    metalness: 0.06,
  });
  const deckWoodMat = new THREE.MeshStandardMaterial({
    color: 0xb68150,
    roughness: 0.78,
    metalness: 0.04,
  });
  const trimRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.5,
    metalness: 0.12,
  });
  const cushionWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.65,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.25,
    metalness: 0.85,
  });

  // 1. Keel / floorboard hull
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 3.6), hullWoodMat);
  floor.position.y = 0.14;
  floor.castShadow = castShadow;
  floor.receiveShadow = true;
  root.add(floor);

  // 2. Port & starboard gunwales
  for (const sx of [-0.82, 0.82]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 3.7), hullWoodMat);
    side.position.set(sx, 0.36, 0);
    side.castShadow = castShadow;
    root.add(side);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 3.55), trimRedMat);
    stripe.position.set(sx, 0.58, 0);
    root.add(stripe);
  }

  // 3. Pointed bow prow & stern transom
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 4), hullWoodMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.0, 0.5, 1.0);
  bow.position.set(0, 0.36, 2.32);
  bow.castShadow = castShadow;
  root.add(bow);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 0.16), hullWoodMat);
  stern.position.set(0, 0.36, -1.84);
  stern.castShadow = castShadow;
  root.add(stern);

  // 4. Benches + cushion
  for (const bz of [-0.95, 0.2, 1.15]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 0.42), deckWoodMat);
    bench.position.set(0, 0.38, bz);
    root.add(bench);
  }
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.36), cushionWhiteMat);
  cushion.position.set(0, 0.45, -0.95);
  root.add(cushion);

  // 5. Bow brass lantern
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), brassMat);
  lanternPost.position.set(0, 0.68, 2.2);
  root.add(lanternPost);
  const lanternGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  lanternGlow.position.set(0, 0.92, 2.2);
  root.add(lanternGlow);

  // 6. Hinged Left & Right Oars
  const makeOar = (dir: number) => {
    const oarGroup = new THREE.Group();
    oarGroup.position.set(dir * 0.88, 0.62, 0.25);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.1, 8), deckWoodMat);
    shaft.rotation.z = dir * (Math.PI / 2.6);
    shaft.position.set(dir * 0.75, -0.18, 0);
    oarGroup.add(shaft);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.03, 0.18), trimRedMat);
    blade.rotation.z = dir * (Math.PI / 2.6);
    blade.position.set(dir * 1.65, -0.45, 0);
    oarGroup.add(blade);

    root.add(oarGroup);
    return oarGroup;
  };

  const leftOar = makeOar(-1);
  const rightOar = makeOar(1);

  return { root, leftOar, rightOar };
}

/**
 * Timber Bootsverleih pier + sign.
 */
export function buildWoodenPierModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const timberMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.86 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.9 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 7.6), timberMat);
  deck.position.set(0, 0.38, 1.4);
  deck.castShadow = castShadow;
  deck.receiveShadow = true;
  group.add(deck);

  for (const px of [-1.45, 1.45]) {
    for (const pz of [-1.8, 1.4, 4.7]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.25, 8), postMat);
      piling.position.set(px, 0.45, pz);
      piling.castShadow = castShadow;
      group.add(piling);
    }
  }

  const signTex = makeSignTexture('Bootsverleih', 'ROWBOAT PIER · PRESS E', '#0c4a6e', '#38bdf8');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.96),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.0, -1.6);
  group.add(sign);

  const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 8), postMat);
  signPole.position.set(0, 1.0, -1.6);
  group.add(signPole);

  return group;
}

/**
 * Viennese U-Bahn glass station entrance with iconic blue U cube totem.
 */
export function buildUbahnEntranceModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    transparent: true,
    opacity: 0.52,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });

  // Escalator pad & glass shelter canopy
  const pad = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 6.2), stoneMat);
  pad.position.y = 0.08;
  pad.receiveShadow = true;
  group.add(pad);

  for (const sx of [-2.0, 2.0]) {
    for (const sz of [-2.6, 2.6]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), steelMat);
      col.position.set(sx, 1.4, sz);
      col.castShadow = castShadow;
      group.add(col);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 5.8), glassMat);
  roof.position.y = 2.85;
  group.add(roof);

  // Iconic Vienna blue U-Bahn cube totem
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 4.2, 10), steelMat);
  pole.position.set(2.8, 2.1, 2.2);
  pole.castShadow = castShadow;
  group.add(pole);

  const uTex = makeSignTexture('U', station.meta || 'U-BAHN VIENNA', '#0369a1', '#facc15', '#ffffff');
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: uTex })
  );
  cube.position.set(2.8, 4.45, 2.2);
  group.add(cube);

  const boardTex = makeSignTexture(station.title, 'WIENER LINIEN · PRESS E', '#0f172a', '#38bdf8');
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.15),
    new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide })
  );
  board.position.set(0, 3.65, 2.75);
  group.add(board);

  return group;
}

/**
 * Wiener Linien Straßenbahn Stop Totem beside the perimeter rails.
 */
export function buildTramStopSignModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const poleMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.5 });
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.65, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
  );
  base.position.y = 0.08;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 10), poleMat);
  pole.position.y = 1.6;
  pole.castShadow = castShadow;
  group.add(pole);

  const tex = makeSignTexture(
    station.title,
    'DRIVE STRASSENBAHN · PRESS E',
    '#991b1b',
    '#fde047'
  );
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.95, 0.14),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  board.position.y = 3.1;
  group.add(board);

  return group;
}

/**
 * 3D Outdoor Stone Chess Table + Carved Chess Pieces + Seated Park NPC Chess Opponent.
 */
export function buildParkChessStationModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.55 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });

  // 1. Stone plaza pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.08, 20), stoneMat);
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  group.add(pad);

  // 2. Pedestal + Table Slab
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 12), stoneMat);
  ped.position.y = 0.4;
  ped.castShadow = castShadow;
  group.add(ped);

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 1.32), stoneMat);
  table.position.y = 0.8;
  table.castShadow = castShadow;
  group.add(table);

  // 3. Checkered 8x8 chess board canvas texture
  const cbCanvas = document.createElement('canvas');
  cbCanvas.width = 256;
  cbCanvas.height = 256;
  const ctx = cbCanvas.getContext('2d')!;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f3e5ab' : '#5c3a21';
      ctx.fillRect(c * 32, r * 32, 32, 32);
    }
  }
  const cbTex = new THREE.CanvasTexture(cbCanvas);
  cbTex.colorSpace = THREE.SRGBColorSpace;
  const boardPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.06),
    new THREE.MeshStandardMaterial({ map: cbTex, roughness: 0.5 })
  );
  boardPlane.rotation.x = -Math.PI / 2;
  boardPlane.position.y = 0.856;
  group.add(boardPlane);

  // 4. 3D Chessmen pieces on board
  const piecePositions: Array<[number, number, boolean, boolean]> = [
    [-0.38, -0.38, false, true],
    [-0.12, -0.38, false, true],
    [0.14, -0.25, false, false],
    [-0.25, -0.12, false, false],
    [0.38, 0.38, true, true],
    [0.12, 0.38, true, true],
    [-0.14, 0.25, true, false],
    [0.25, 0.12, true, false],
  ];
  for (const [px, pz, isWhite, isRoyal] of piecePositions) {
    const piece = new THREE.Mesh(
      new THREE.CylinderGeometry(isRoyal ? 0.032 : 0.025, 0.042, isRoyal ? 0.18 : 0.12, 10),
      isWhite ? ivoryMat : darkWoodMat
    );
    piece.position.set(px, 0.86 + (isRoyal ? 0.09 : 0.06), pz);
    piece.castShadow = castShadow;
    group.add(piece);
  }

  // 5. Two stone stools
  for (const sz of [-1.22, 1.22]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.46, 12), stoneMat);
    stool.position.set(0, 0.25, sz);
    stool.castShadow = castShadow;
    group.add(stool);
  }

  // 6. Friendly NPC Chess opponent standing/waiting at far side
  const chessMaster = buildParkCharacter({
    jacketColor: 0x4338ca,
    pantsColor: 0x1e293b,
    hatColor: 0x1f2937,
    castShadow,
  });
  chessMaster.root.position.set(0, 0, -1.62);
  chessMaster.rightArm.rotation.x = -0.55;
  group.add(chessMaster.root);

  // 7. Overhead chess sign
  const signTex = makeSignTexture('Schach im Park', 'PLAY CHESS VS NPC · E', '#1e1b4b', '#fbbf24');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.82),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.55, -1.62);
  group.add(sign);

  return group;
}

/**
 * Viennese Park Arcade Pavilion ("Spiele-Pavillon") for Tetris & Sudoku mini-games.
 */
export function buildArcadePavilionModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x164e3b, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 3.2), deckMat);
  pad.position.y = 0.06;
  pad.receiveShadow = true;
  group.add(pad);

  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 1.5), woodMat);
  kiosk.position.set(0, 1.18, -0.35);
  kiosk.castShadow = castShadow;
  group.add(kiosk);

  // Striped gable canopy
  const awning = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.95, 4), trimMat);
  awning.position.set(0, 2.75, -0.35);
  awning.rotation.y = Math.PI / 4;
  awning.castShadow = castShadow;
  group.add(awning);

  // Glowing Tetris/Sudoku game screen canvas on front cabinet
  const scCanvas = document.createElement('canvas');
  scCanvas.width = 256;
  scCanvas.height = 192;
  const ctx = scCanvas.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 192);
  const blockColors = ['#22d3ee', '#f59e0b', '#a855f7', '#4ade80', '#f43f5e'];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col * 3) % 2 === 0 || row === 4) {
        ctx.fillStyle = blockColors[(row + col) % blockColors.length];
        ctx.fillRect(16 + col * 28, 32 + row * 28, 24, 24);
      }
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TETRIS · SUDOKU', 128, 20);

  const scTex = new THREE.CanvasTexture(scCanvas);
  scTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.25),
    new THREE.MeshBasicMaterial({ map: scTex })
  );
  screen.position.set(0, 1.38, 0.42);
  group.add(screen);

  const signTex = makeSignTexture('Park Arcade', 'TETRIS & SUDOKU · PRESS E', '#064e3b', '#34d399');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.92),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 3.6, -0.35);
  group.add(sign);

  return group;
}

export function buildCollectibleTokenMesh(colorHex = 0xfbbf24): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75,
    })
  );
  return mesh;
}

/**
 * Secret Mossy Hollow Tree Stump + Squirrel + Bioluminescent Mushrooms (Squirrel Memory Blitz).
 */
export function buildSecretHollowStumpModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4b3321, roughness: 0.92 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.95 });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const squirrelMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 });

  // 1. Wide gnarled tree stump + root flares
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 1.35, 10), barkMat);
  stump.position.y = 0.67;
  stump.castShadow = castShadow;
  stump.receiveShadow = true;
  group.add(stump);

  // 2. Moss ring on top
  const mossCap = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.1, 10), mossMat);
  mossCap.position.y = 1.36;
  group.add(mossCap);

  // 3. Bioluminescent glowing mushrooms around base
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const mx = Math.cos(ang) * 1.15;
    const mz = Math.sin(ang) * 1.15;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.25, 6), stemMat);
    stem.position.set(mx, 0.12, mz);
    group.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
    cap.position.set(mx, 0.24, mz);
    group.add(cap);
  }

  // 4. Squirrel sitting atop stump
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), squirrelMat);
  body.position.set(0, 1.58, 0);
  group.add(body);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.35, 4, 8), squirrelMat);
  tail.position.set(0, 1.75, -0.25);
  tail.rotation.x = -0.6;
  group.add(tail);

  // 5. Subtle floating clue plaque
  const tex = makeSignTexture('Secret Stump', 'SQUIRREL MEMORY · PRESS E', '#064e3b', '#34d399');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.78),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.45, 0);
  group.add(sign);

  return group;
}

/**
 * Secret Viennese Maroni / Chestnut Cart (Fruit & Chestnut Catcher mini-game).
 */
export function buildSecretChestnutStandModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.7 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.7,
  });

  // 1. Cart base + 2 spoked wheels
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 1.25), woodMat);
  cart.position.y = 0.75;
  cart.castShadow = castShadow;
  group.add(cart);

  for (const sx of [-0.95, 0.95]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 14), woodMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(sx, 0.38, 0);
    group.add(wheel);
  }

  // 2. Copper roasting drum & glowing brazier
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.75, 12), copperMat);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 1.38, 0);
  group.add(drum);

  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), emberMat);
  glow.position.set(0.65, 1.28, 0.25);
  group.add(glow);

  // 3. Striped Maroni stand canopy
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.72, 4), copperMat);
  roof.position.y = 2.45;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  const tex = makeSignTexture('Maroni Secret', 'CHESTNUT CATCHER · PRESS E', '#7c2d12', '#fbbf24');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.82),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 3.2, 0);
  group.add(sign);

  return group;
}

/**
 * Golden Botanical Acorn scavenger pickup tucked beneath park trees.
 */
export function buildGoldenAcornMesh(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.8,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });

  const nut = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), goldMat);
  nut.scale.set(1, 1.28, 1);
  g.add(nut);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), capMat);
  cap.position.y = 0.14;
  g.add(cap);

  return g;
}

export interface TwoWheelRig {
  root: THREE.Group;
  frontWheel: THREE.Mesh;
  rearWheel: THREE.Mesh;
  handleGroup: THREE.Group;
}

/**
 * Multi-part Viennese WienMobil city bicycle (+Z forward).
 */
export function buildBicycleModel(castShadow: boolean, frameHex = 0xdc2626): TwoWheelRig {
  const root = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameHex,
    roughness: 0.35,
    metalness: 0.55,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.85,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.72,
  });

  const makeWheel = (wz: number) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 16), tireMat);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.36, wz);
    w.castShadow = castShadow;
    root.add(w);
    return w;
  };
  const rearWheel = makeWheel(-0.56);
  const frontWheel = makeWheel(0.56);

  // Frame diamond tubes
  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.72, 6), frameMat);
  downTube.rotation.x = Math.PI / 3.1;
  downTube.position.set(0, 0.58, 0.14);
  root.add(downTube);

  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.62, 6), frameMat);
  topTube.rotation.x = Math.PI / 2;
  topTube.position.set(0, 0.78, 0.04);
  root.add(topTube);

  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.56, 6), steelMat);
  seatPost.rotation.x = -0.18;
  seatPost.position.set(0, 0.66, -0.25);
  root.add(seatPost);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.26), leatherMat);
  saddle.position.set(0, 0.94, -0.3);
  saddle.castShadow = castShadow;
  root.add(saddle);

  // Fork + Handlebar + Front Basket
  const handleGroup = new THREE.Group();
  handleGroup.position.set(0, 0.36, 0.52);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.68, 6), steelMat);
  stem.rotation.x = -0.22;
  stem.position.set(0, 0.36, -0.06);
  handleGroup.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), steelMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.68, -0.14);
  handleGroup.add(bar);

  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), frameMat);
  basket.position.set(0, 0.55, 0.05);
  handleGroup.add(basket);

  root.add(handleGroup);
  return { root, frontWheel, rearWheel, handleGroup };
}

/**
 * Multi-part Electric Park Scooter (+Z forward).
 */
export function buildScooterModel(castShadow: boolean): TwoWheelRig {
  const root = new THREE.Group();

  const limeMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.35,
    metalness: 0.45,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
    metalness: 0.25,
  });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const rearWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 12), darkMat);
  rearWheel.rotation.y = Math.PI / 2;
  rearWheel.position.set(0, 0.16, -0.45);
  root.add(rearWheel);

  const frontWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 12), darkMat);
  frontWheel.rotation.y = Math.PI / 2;
  frontWheel.position.set(0, 0.16, 0.45);
  root.add(frontWheel);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.88), darkMat);
  deck.position.set(0, 0.19, 0);
  deck.castShadow = castShadow;
  root.add(deck);

  const accentDeck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.72), limeMat);
  accentDeck.position.set(0, 0.225, 0);
  root.add(accentDeck);

  const handleGroup = new THREE.Group();
  handleGroup.position.set(0, 0.2, 0.42);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.96, 8), limeMat);
  stem.rotation.x = -0.16;
  stem.position.set(0, 0.48, -0.05);
  stem.castShadow = castShadow;
  handleGroup.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.94, -0.12);
  handleGroup.add(bar);

  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), lampMat);
  headlight.position.set(0, 0.88, -0.06);
  handleGroup.add(headlight);

  root.add(handleGroup);
  return { root, frontWheel, rearWheel, handleGroup };
}

/**
 * WienMobil Rad Street Docking Station with solar totem & docked city bikes.
 */
export function buildBikeStationModel(station: BikeStation, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);

  const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 2.2), padMat);
  pad.position.y = 0.05;
  pad.receiveShadow = true;
  group.add(pad);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), steelMat);
  rail.position.set(0, 0.36, -0.75);
  group.add(rail);

  // Iconic red WienMobil terminal totem
  const totem = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.15, 0.32), redMat);
  totem.position.set(-2.2, 1.12, -0.65);
  totem.castShadow = castShadow;
  group.add(totem);

  const signTex = makeSignTexture('WienMobil Rad', 'BIKE STATION · PRESS E', '#991b1b', '#f8fafc');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(-1.3, 2.45, -0.65);
  group.add(sign);

  // Decorative docked bikes on station racks
  for (let i = 0; i < 2; i++) {
    const b = buildBicycleModel(castShadow, 0xe11d48);
    b.root.position.set(-0.4 + i * 1.45, 0.08, -0.1);
    group.add(b.root);
  }

  return group;
}

export interface StreetMusicianRig {
  root: THREE.Group;
  musician: ParkMusician;
  character: ReturnType<typeof buildParkCharacter>;
  instrumentGroup: THREE.Group;
  noteMotes: THREE.Mesh[];
  signMesh: THREE.Mesh;
}

/**
 * Animated Street Musician seated on a classic Viennese park bench with instrument + open coin case.
 */
export function buildStreetMusicianOnBenchModel(
  musician: ParkMusician,
  castShadow: boolean
): StreetMusicianRig {
  const root = new THREE.Group();
  root.position.set(musician.x, 0, musician.z);
  root.userData = { kind: 'musician', item: musician };

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c2520, roughness: 0.48, metalness: 0.65 });
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.78 });
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.3,
    roughness: 0.25,
    metalness: 0.85,
  });

  // 1. Park Bench
  for (const lx of [-0.75, 0.75]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
    legF.position.set(lx, 0.22, 0.22);
    root.add(legF);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.06), ironMat);
    legB.position.set(lx, 0.43, -0.22);
    legB.rotation.x = -0.14;
    root.add(legB);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.06, 0.44), benchWoodMat);
  seat.position.set(0, 0.45, 0);
  seat.castShadow = castShadow;
  root.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.26, 0.05), benchWoodMat);
  back.position.set(0, 0.72, -0.22);
  back.rotation.x = -0.14;
  root.add(back);

  // 2. Musician Character seated on bench
  const coatHex =
    musician.instrument === 'violin'
      ? 0x7c2d12
      : musician.instrument === 'guitar'
      ? 0x1d4ed8
      : 0x6d28d9;
  const character = buildParkCharacter({
    jacketColor: coatHex,
    pantsColor: 0x1e293b,
    hatColor: 0x292524,
    castShadow,
  });
  // Lower & tilt legs forward for seated bench pose
  character.root.position.set(0, -0.04, 0.06);
  character.leftLeg.rotation.x = -Math.PI / 2.2;
  character.rightLeg.rotation.x = -Math.PI / 2.2;
  root.add(character.root);

  // 3. Instrument in Musician's hands
  const instrumentGroup = new THREE.Group();
  instrumentGroup.position.set(0, 1.15, 0.34);
  const instWoodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.42 });

  if (musician.instrument === 'violin') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.38), instWoodMat);
    body.position.set(0.12, 0.14, 0.05);
    body.rotation.y = -0.4;
    instrumentGroup.add(body);
    const bow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.56, 5),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
    );
    bow.rotation.z = Math.PI / 2;
    bow.position.set(0.05, 0.18, 0.18);
    instrumentGroup.add(bow);
  } else if (musician.instrument === 'guitar') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12), instWoodMat);
    body.rotation.x = Math.PI / 2;
    body.rotation.z = 0.35;
    instrumentGroup.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.04), caseMat);
    neck.rotation.z = 0.85;
    neck.position.set(0.28, 0.2, 0.02);
    instrumentGroup.add(neck);
  } else {
    // Accordion
    const bellows = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 })
    );
    bellows.position.set(0, 0.04, 0.04);
    instrumentGroup.add(bellows);
  }
  root.add(instrumentGroup);

  // 4. Open Velvet Tip Case on gravel in front of bench
  const tipCase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.36), caseMat);
  tipCase.position.set(0, 0.05, 0.92);
  root.add(tipCase);
  const lining = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.28), velvetMat);
  lining.position.set(0, 0.09, 0.92);
  root.add(lining);
  for (let c = 0; c < 4; c++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 8), goldMat);
    coin.position.set(-0.14 + c * 0.09, 0.115, 0.9 + (c % 2) * 0.05);
    root.add(coin);
  }

  // 5. Floating music note motes
  const noteMotes: THREE.Mesh[] = [];
  const noteMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const note = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), noteMat);
    note.position.set(-0.2 + i * 0.22, 1.9 + i * 0.25, 0.35);
    root.add(note);
    noteMotes.push(note);
  }

  // 6. Busker plaque
  const signTex = makeSignTexture(musician.pieceTitle, `${musician.name} · TIP €2 (E)`, '#312e81', '#fde047');
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.75),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  signMesh.position.set(0, 2.55, 0);
  root.add(signMesh);

  return { root, musician, character, instrumentGroup, noteMotes, signMesh };
}

/**
 * Hidden Park Gem Shrine placed inside open clearings or hidden nooks: stone plinth + glowing rotating crystal.
 */
export function buildHiddenGemShrineModel(
  station: ParkActivityStation,
  castShadow: boolean
): { group: THREE.Group; crystal: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.85,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.3,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.24, 8), stoneMat);
  base.position.y = 0.12;
  base.receiveShadow = true;
  group.add(base);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.1, 8), stoneMat);
  plinth.position.y = 0.79;
  plinth.castShadow = castShadow;
  group.add(plinth);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 24), goldMat);
  ring.position.y = 1.92;
  ring.rotation.x = Math.PI / 2.6;
  group.add(ring);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
  crystal.position.y = 1.92;
  crystal.castShadow = castShadow;
  group.add(crystal);

  const signTex = makeSignTexture(station.title, 'HIDDEN GEM · PRESS E', '#064e3b', '#34d399');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.95, 0);
  group.add(sign);

  return { group, crystal };
}

/**
 * Colorful open-air Park Arcade Cabinet for Fruit Snake, Whac-a-Squirrel & Brick Breaker in clearings.
 */
export function buildMeadowArcadeCabinetModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const primaryHex =
    station.kind === 'snake'
      ? 0x059669
      : station.kind === 'whack'
      ? 0xd97706
      : 0xe11d48;
  const accentHex =
    station.kind === 'snake'
      ? '#34d399'
      : station.kind === 'whack'
      ? '#fbbf24'
      : '#fb7185';

  const cabMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.48, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x022c22,
    emissive: primaryHex,
    emissiveIntensity: 0.52,
    roughness: 0.18,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.4), darkMat);
  base.position.y = 0.07;
  base.receiveShadow = true;
  group.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.78), cabMat);
  body.position.y = 1.05;
  body.castShadow = castShadow;
  group.add(body);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.56), screenMat);
  screen.position.set(0, 1.48, 0.4);
  screen.rotation.x = -0.15;
  group.add(screen);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.36), darkMat);
  deck.position.set(0, 1.06, 0.45);
  group.add(deck);

  for (const bx of [-0.22, 0, 0.22]) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.06, 8),
      new THREE.MeshBasicMaterial({ color: bx === 0 ? 0xfacc15 : 0xf43f5e })
    );
    btn.position.set(bx, 1.14, 0.48);
    group.add(btn);
  }

  const signTex = makeSignTexture(station.title, 'PARK ARCADE · PRESS E', '#0f172a', accentHex);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.8),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.55, 0);
  group.add(sign);

  return group;
}

/**
 * Open-clearing Wooden Board Game Picnic Table (Backgammon / Dominoes / 3x3 & Line) with stools.
 */
export function buildLawnBoardTableModel(
  station: ParkActivityStation,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(station.x, 0, station.z);
  group.userData = { kind: 'station', item: station };

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
  const boardMat = new THREE.MeshStandardMaterial({
    color: station.kind === 'backgammon' ? 0xfef3c7 : station.kind === 'dominoes' ? 0x064e3b : 0x1e3a8a,
    roughness: 0.45,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.5 });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.76, 8), ironMat);
  ped.position.y = 0.38;
  ped.castShadow = castShadow;
  group.add(ped);

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 1.15), woodMat);
  top.position.y = 0.8;
  top.castShadow = castShadow;
  group.add(top);

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.78), boardMat);
  board.position.y = 0.865;
  group.add(board);

  // Two opposing wooden park stools
  for (const sz of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.44, 6), ironMat);
    leg.position.set(0, 0.22, sz);
    group.add(leg);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 10), woodMat);
    seat.position.set(0, 0.46, sz);
    seat.castShadow = castShadow;
    group.add(seat);
  }

  const signTex = makeSignTexture(
    station.title,
    `${station.subtitle.toUpperCase()} · PRESS E`,
    '#1c1917',
    '#fbbf24'
  );
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.25, 0);
  group.add(sign);

  return group;
}
