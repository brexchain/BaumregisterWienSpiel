import * as THREE from 'three';
import { DogZone, PublicToilet, SportSpot, WaterFountain } from '../types/vienna';

export interface AnimatedFountainRef {
  streamMesh: THREE.Mesh;
  baseY: number;
}

/**
 * Builds a 6-part Viennese cast-iron Wasserbrunnen (Trinkbrunnen) with bottom-center pivot at y=0.
 */
export function buildWaterFountainModel(
  fountain: WaterFountain,
  contactShadowMap: THREE.CanvasTexture,
  castShadow: boolean
): { group: THREE.Group; streamRef: AnimatedFountainRef } {
  const group = new THREE.Group();
  group.position.set(fountain.x, 0, fountain.z);
  group.userData = { kind: 'fountain', item: fountain };

  const ironGreenMat = new THREE.MeshStandardMaterial({
    color: 0x1d4b37,
    roughness: 0.42,
    metalness: 0.55,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9aa39d,
    roughness: 0.88,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc9a354,
    roughness: 0.22,
    metalness: 0.9,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.8,
  });

  // 1. Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  group.add(shadowPlane);

  // 2. Octagonal stone plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.14, 8), stoneMat);
  plinth.position.y = 0.07;
  plinth.castShadow = castShadow;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 3. Fluted cast-iron column (Lathe profile)
  const lathePts = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.2, 0),
    new THREE.Vector2(0.18, 0.15),
    new THREE.Vector2(0.12, 0.25),
    new THREE.Vector2(0.1, 0.95),
    new THREE.Vector2(0.15, 1.05),
    new THREE.Vector2(0.11, 1.15),
    new THREE.Vector2(0.0, 1.24),
  ];
  const column = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 12), ironGreenMat);
  column.position.y = 0.14;
  column.castShadow = castShadow;
  group.add(column);

  // 4. Catch basin
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.14, 12), stoneMat);
  basin.position.set(0, 0.52, 0.24);
  basin.castShadow = castShadow;
  group.add(basin);

  // 5. Curved brass spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.98, 0.09),
    new THREE.Vector3(0, 1.01, 0.22),
    new THREE.Vector3(0, 0.92, 0.26),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 10, 0.022, 8, false), brassMat);
  spout.castShadow = castShadow;
  group.add(spout);

  // 6. Animated water stream + finial cap
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), brassMat);
  finial.position.y = 1.41;
  group.add(finial);

  const streamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.34, 8), waterMat);
  streamMesh.position.set(0, 0.74, 0.26);
  group.add(streamMesh);

  // Subtle sky-blue ground indicator ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return { group, streamRef: { streamMesh, baseY: 0.74 } };
}

/**
 * Builds composite 3–9 part 3D models for every sport activity in the park.
 */
export function buildSportActivityModel(
  spot: SportSpot,
  asphaltMap: THREE.CanvasTexture,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spot.x, 0, spot.z);
  group.userData = { kind: 'sport', item: spot };

  const padMat = new THREE.MeshStandardMaterial({
    map: asphaltMap,
    color: 0x4b5563,
    roughness: 0.88,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const whiteLineMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.85,
  });

  const primary = spot.primaryActivity;

  if (primary === 'tabletennis') {
    // 1. Paved pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.06, 4.2), padMat);
    pad.position.y = 0.03;
    pad.receiveShadow = true;
    group.add(pad);

    // 2. Steel undercarriage frame
    const legGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.74, 8);
    const legOffsets: [number, number][] = [
      [-1.1, -0.62],
      [1.1, -0.62],
      [-1.1, 0.62],
      [1.1, 0.62],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, 0.39, lz);
      leg.castShadow = castShadow;
      group.add(leg);
    }

    // 3. Green regulation tabletop
    const topMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.42,
      metalness: 0.08,
    });
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.05, 1.525), topMat);
    tabletop.position.y = 0.76;
    tabletop.castShadow = castShadow;
    tabletop.receiveShadow = true;
    group.add(tabletop);

    // 4. Crisp white center line & regulation perimeter border trim
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 0.025), whiteLineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.y = 0.788;
    group.add(centerLine);

    for (const sz of [-0.745, 0.745]) {
      const sideLine = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 0.03), whiteLineMat);
      sideLine.rotation.x = -Math.PI / 2;
      sideLine.position.set(0, 0.788, sz);
      group.add(sideLine);
    }
    for (const sx of [-1.355, 1.355]) {
      const endLine = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 1.525), whiteLineMat);
      endLine.rotation.x = -Math.PI / 2;
      endLine.position.set(sx, 0.788, 0);
      group.add(endLine);
    }

    // 5. Net & posts
    const netMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.8,
      transparent: true,
      opacity: 0.82,
    });
    const net = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 1.66), netMat);
    net.position.y = 0.86;
    net.castShadow = castShadow;
    group.add(net);

    // 6. Two wooden paddles & bright orange ping-pong ball resting on table
    const paddleMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xd6b07c, roughness: 0.7 });
    for (const dir of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.015, 12), paddleMat);
      blade.position.set(dir * 0.9, 0.795, dir * 0.25);
      group.add(blade);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.025), handleMat);
      handle.position.set(dir * 1.01, 0.795, dir * 0.25);
      group.add(handle);
    }
    const pingBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
    );
    pingBall.position.set(0.35, 0.81, -0.18);
    group.add(pingBall);
  } else if (primary === 'basketball') {
    // 1. Half-court asphalt slab
    const court = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.06, 9),
      new THREE.MeshStandardMaterial({
        map: asphaltMap,
        color: 0x3b4d5e,
        roughness: 0.82,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    court.position.y = 0.03;
    court.receiveShadow = true;
    group.add(court);

    // 2. Painted key area
    const keyArea = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 4.2),
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        roughness: 0.75,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    keyArea.rotation.x = -Math.PI / 2;
    keyArea.position.set(0, 0.065, -2.1);
    group.add(keyArea);

    // 3. Hoop stanchion pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 10), steelMat);
    pole.position.set(0, 1.8, -4.1);
    pole.castShadow = castShadow;
    group.add(pole);

    // 4. Support arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), steelMat);
    arm.position.set(0, 3.35, -3.7);
    group.add(arm);

    // 5. Backboard
    const backboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.05, 0.06),
      new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.18,
        metalness: 0.1,
        transparent: true,
        opacity: 0.82,
      })
    );
    backboard.position.set(0, 3.42, -3.22);
    backboard.castShadow = castShadow;
    group.add(backboard);

    // 6. Orange rim + net cone
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.025, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.6 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.05, -2.92);
    group.add(rim);

    const netCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.14, 0.42, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        wireframe: true,
        roughness: 0.9,
      })
    );
    netCone.position.set(0, 2.84, -2.92);
    group.add(netCone);

    // 7. Crisp white half-court perimeter lines & 3-point arc (makes court readable from aerial!)
    const arc = new THREE.Mesh(new THREE.RingGeometry(4.35, 4.46, 28, 1, 0, Math.PI), whiteLineMat);
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(0, 0.068, -3.1);
    group.add(arc);

    for (const bx of [-5.2, 5.2]) {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 8.6), whiteLineMat);
      side.rotation.x = -Math.PI / 2;
      side.position.set(bx, 0.068, 0);
      group.add(side);
    }
    for (const bz of [-4.25, 4.25]) {
      const end = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 0.1), whiteLineMat);
      end.rotation.x = -Math.PI / 2;
      end.position.set(0, 0.068, bz);
      group.add(end);
    }
  } else if (primary === 'football') {
    // 1. Turf pitch pad
    const turf = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.05, 8.5),
      new THREE.MeshStandardMaterial({
        color: 0x2e6f3e,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    turf.position.y = 0.025;
    turf.receiveShadow = true;
    group.add(turf);

    // 2. White goal line, center circle & side touchlines
    const line = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 0.08), whiteLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.055, -3.6);
    group.add(line);

    const midCircle = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.56, 28), whiteLineMat);
    midCircle.rotation.x = -Math.PI / 2;
    midCircle.position.set(0, 0.056, 0.4);
    group.add(midCircle);

    const frontLine = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 0.08), whiteLineMat);
    frontLine.rotation.x = -Math.PI / 2;
    frontLine.position.set(0, 0.055, 3.8);
    group.add(frontLine);

    // 3–5. Goalposts (left, right, crossbar, back net)
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10);
    for (const sx of [-1.8, 1.8]) {
      const post = new THREE.Mesh(postGeo, whiteLineMat);
      post.position.set(sx, 1.1, -3.6);
      post.castShadow = castShadow;
      group.add(post);
    }
    const crossbar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 3.72, 10),
      whiteLineMat
    );
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 2.2, -3.6);
    crossbar.castShadow = castShadow;
    group.add(crossbar);

    const net = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 2.1, 0.9),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        wireframe: true,
      })
    );
    net.position.set(0, 1.08, -4.05);
    group.add(net);
  } else if (primary === 'volleyball' || primary === 'tennis') {
    const surfaceColor = primary === 'volleyball' ? 0xd4b483 : 0x9b4432;
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(9, 0.05, 5.5),
      new THREE.MeshStandardMaterial({
        color: surfaceColor,
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    pad.position.y = 0.025;
    pad.receiveShadow = true;
    group.add(pad);

    for (const sx of [-3.4, 3.4]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), steelMat);
      pole.position.set(sx, 1.15, 0);
      pole.castShadow = castShadow;
      group.add(pole);
    }
    const net = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.9, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, wireframe: true })
    );
    net.position.set(0, 1.75, 0);
    group.add(net);
  } else if (primary === 'fitness') {
    // Dedicated Calisthenics / Street Workout Station
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.06, 5),
      new THREE.MeshStandardMaterial({
        color: 0x7c2d12,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    pad.position.y = 0.03;
    pad.receiveShadow = true;
    group.add(pad);

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.35,
      metalness: 0.7,
    });
    for (const sx of [-1.2, 0, 1.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 10), accentMat);
      post.position.set(sx, 1.15, -0.6);
      post.castShadow = castShadow;
      group.add(post);
    }
    const barHigh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 8), steelMat);
    barHigh.rotation.z = Math.PI / 2;
    barHigh.position.set(0, 2.15, -0.6);
    group.add(barHigh);

    const barLow = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 8), steelMat);
    barLow.rotation.z = Math.PI / 2;
    barLow.position.set(0.6, 1.35, -0.6);
    group.add(barLow);
  } else {
    // Slackline / Boccia / Multisport Playground Court
    const isBocciaOrSlack = /boccia|slackline/i.test(spot.rawDetails);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.05, 5.2),
      new THREE.MeshStandardMaterial({
        map: isBocciaOrSlack ? undefined : asphaltMap,
        color: isBocciaOrSlack ? 0xc2a87e : 0x475569,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    pad.position.y = 0.025;
    pad.receiveShadow = true;
    group.add(pad);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.85 });
    for (const sx of [-3.4, 3.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 8), woodMat);
      post.position.set(sx, 0.45, -1.5);
      post.castShadow = castShadow;
      group.add(post);
    }
    const slackStrap = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.03, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 })
    );
    slackStrap.position.set(0, 0.55, -1.5);
    group.add(slackStrap);
  }

  return group;
}

/**
 * Builds 3D Hundezone (dog park) border fence posts, rails, and glowing ground outline
 * directly from official Vienna HUNDEZONEFLOGD polygon vertices.
 */
export function buildDogZoneFence(zone: DogZone, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  group.userData = { kind: 'dogzone', item: zone };

  const postMat = new THREE.MeshStandardMaterial({
    color: 0x7c5838,
    roughness: 0.88,
    metalness: 0.05,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.6,
    metalness: 0.15,
  });
  const borderLineMat = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.9,
  });

  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.05, 6);
  const postsMatrices: THREE.Matrix4[] = [];
  const railsMatrices: THREE.Matrix4[] = [];

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);

  for (const ring of zone.polygonLocal) {
    if (ring.length < 2) continue;

    // Ground outline ribbon
    const linePts = ring.map((pt) => new THREE.Vector3(pt.x, 0.08, pt.z));
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const line = new THREE.Line(lineGeo, borderLineMat);
    group.add(line);

    // Fence posts and rails along edges
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i];
      const b = ring[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.5) continue;

      const angleY = Math.atan2(dx, dz);
      const step = 4.2;
      const count = Math.max(1, Math.floor(segLen / step));

      for (let s = 0; s < count; s++) {
        const t = s / count;
        dummy.position.set(a.x + dx * t, 0.525, a.z + dz * t);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postsMatrices.push(dummy.matrix.clone());
      }

      // Horizontal top rail for the segment
      const midX = (a.x + b.x) * 0.5;
      const midZ = (a.z + b.z) * 0.5;
      dummy.position.set(midX, 0.88, midZ);
      dummy.quaternion.setFromAxisAngle(up, angleY);
      dummy.scale.set(1, 1, segLen);
      dummy.updateMatrix();
      railsMatrices.push(dummy.matrix.clone());
    }
  }

  if (postsMatrices.length > 0) {
    const postsInst = new THREE.InstancedMesh(postGeo, postMat, postsMatrices.length);
    postsInst.castShadow = castShadow;
    postsMatrices.forEach((m, idx) => postsInst.setMatrixAt(idx, m));
    postsInst.instanceMatrix.needsUpdate = true;
    postsInst.computeBoundingSphere();
    group.add(postsInst);
  }

  if (railsMatrices.length > 0) {
    const railGeo = new THREE.BoxGeometry(0.05, 0.07, 1);
    const railsInst = new THREE.InstancedMesh(railGeo, railMat, railsMatrices.length);
    railsMatrices.forEach((m, idx) => railsInst.setMatrixAt(idx, m));
    railsInst.instanceMatrix.needsUpdate = true;
    railsInst.computeBoundingSphere();
    group.add(railsInst);
  }

  // Entrance marker totem at centroid edge with readable Vienna yellow HUNDEZONE sign
  const totemGroup = new THREE.Group();
  totemGroup.position.set(zone.centroid.x, 0, zone.centroid.z);
  const totemPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.1, 8), postMat);
  totemPole.position.y = 1.05;
  totemGroup.add(totemPole);

  const dogCanvas = document.createElement('canvas');
  dogCanvas.width = 256;
  dogCanvas.height = 128;
  const dCtx = dogCanvas.getContext('2d');
  if (dCtx) {
    dCtx.fillStyle = '#fbbf24';
    dCtx.fillRect(0, 0, 256, 128);
    dCtx.strokeStyle = '#78350f';
    dCtx.lineWidth = 8;
    dCtx.strokeRect(6, 6, 244, 116);
    dCtx.fillStyle = '#1c1917';
    dCtx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    dCtx.textAlign = 'center';
    dCtx.textBaseline = 'middle';
    dCtx.fillText('HUNDEZONE', 128, 48);
    dCtx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    dCtx.fillStyle = '#78350f';
    dCtx.fillText(zone.areaText ? `${zone.areaText} · Off-Leash` : 'Off-Leash Dog Area', 128, 88);
  }
  const dogTex = new THREE.CanvasTexture(dogCanvas);
  dogTex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.56, 0.09),
    [
      railMat,
      railMat,
      railMat,
      railMat,
      new THREE.MeshBasicMaterial({ map: dogTex }),
      new THREE.MeshBasicMaterial({ map: dogTex }),
    ]
  );
  plaque.position.y = 1.92;
  totemGroup.add(plaque);

  const dogRing = new THREE.Mesh(
    new THREE.RingGeometry(1.3, 1.55, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  dogRing.rotation.x = -Math.PI / 2;
  dogRing.position.y = 0.04;
  totemGroup.add(dogRing);
  group.add(totemGroup);

  return group;
}

/**
 * Classic Viennese wooden-slat and cast-iron park bench (bottom-center pivot at y=0).
 */
export function buildParkBenchModel(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1c2520,
    roughness: 0.48,
    metalness: 0.65,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8d5b34,
    roughness: 0.78,
    metalness: 0.04,
  });

  // 3 cast-iron leg/frame brackets
  for (const lx of [-0.72, 0, 0.72]) {
    const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
    legFront.position.set(lx, 0.22, 0.22);
    legFront.castShadow = castShadow;
    group.add(legFront);

    const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 0.06), ironMat);
    legBack.position.set(lx, 0.42, -0.22);
    legBack.rotation.x = -0.14;
    legBack.castShadow = castShadow;
    group.add(legBack);
  }

  // Seat slats
  for (const sz of [0.18, 0.05, -0.08]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.045, 0.1), woodMat);
    slat.position.set(0, 0.44, sz);
    slat.castShadow = castShadow;
    slat.receiveShadow = true;
    group.add(slat);
  }

  // Backrest slats
  for (const by of [0.62, 0.76]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.04), woodMat);
    slat.position.set(0, by, -0.22);
    slat.rotation.x = -0.14;
    slat.castShadow = castShadow;
    group.add(slat);
  }

  // Curved iron armrests
  for (const ax of [-0.82, 0.82]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.46), ironMat);
    arm.position.set(ax, 0.6, 0.01);
    group.add(arm);
  }

  return group;
}

/**
 * Historic Viennese fluted park lamppost with warm lantern crown (bottom-center pivot at y=0).
 */
export function buildParkLamppostModel(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1b2922,
    roughness: 0.45,
    metalness: 0.68,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.05,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.65, 8), ironMat);
  base.position.y = 0.325;
  base.castShadow = castShadow;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 2.85, 8), ironMat);
  shaft.position.y = 2.05;
  shaft.castShadow = castShadow;
  group.add(shaft);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.14, 8), ironMat);
  collar.position.y = 3.5;
  group.add(collar);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.38, 6), glassMat);
  lantern.position.y = 3.74;
  lantern.userData.isLampGlow = true;
  group.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), ironMat);
  cap.position.y = 4.02;
  cap.castShadow = castShadow;
  group.add(cap);

  return group;
}

/**
 * Builds a composite 7-part Viennese MA 48 public WC Anlage pavilion (bottom-center pivot at y=0).
 */
export function buildPublicToiletModel(
  toilet: PublicToilet,
  contactShadowMap: THREE.CanvasTexture,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(toilet.x, 0, toilet.z);
  group.userData = { kind: 'toilet', item: toilet };

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x263832,
    roughness: 0.62,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4e0,
    roughness: 0.35,
    metalness: 0.65,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x2d6a5a,
    roughness: 0.45,
    metalness: 0.42,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x8b948e,
    roughness: 0.9,
    metalness: 0.04,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.22,
    roughness: 0.2,
    metalness: 0.1,
  });

  // 1. Contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.2),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  group.add(shadowPlane);

  // 2. Concrete foundation pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 2.3), plinthMat);
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  group.add(pad);

  // 3. Main dark-green/slate cabin body
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.35, 1.9), wallMat);
  cabin.position.y = 1.31;
  cabin.castShadow = castShadow;
  cabin.receiveShadow = true;
  group.add(cabin);

  // 4. Frosted clerestory window band near top
  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.24, 1.94), glassMat);
  windowBand.position.y = 2.25;
  group.add(windowBand);

  // 5. Pitched patinated copper roof overhang
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.18, 2.35), roofMat);
  roof.position.y = 2.57;
  roof.castShadow = castShadow;
  group.add(roof);

  // 6. Stainless-steel entry door & accessible emblem
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.95, 0.08), trimMat);
  door.position.set(0, 1.12, 0.96);
  group.add(door);

  if (toilet.accessible) {
    const accessMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.35,
      metalness: 0.2,
    });
    const accessSign = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.05), accessMat);
    accessSign.position.set(0.85, 1.55, 0.96);
    group.add(accessSign);
  }

  // 7. Crisp "WC" CanvasTexture fascia nameplate
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 96;
  const ctx = signCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f2922';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(toilet.accessible ? 'WC ♿' : 'WC', 128, 48);
  }
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.43),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signMesh.position.set(0, 2.95, 0.98);
  group.add(signMesh);

  const signBack = signMesh.clone();
  signBack.rotation.y = Math.PI;
  signBack.position.set(0, 2.95, -0.98);
  group.add(signBack);

  // Upward-facing roof "WC" plaque for instant Aerial view recognition
  const roofSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 0.85),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  roofSign.rotation.x = -Math.PI / 2;
  roofSign.position.set(0, 2.68, 0);
  group.add(roofSign);

  // 8. Subtle teal ground indicator ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.76, 28),
    new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.032;
  group.add(ring);

  return group;
}

/**
 * Authentic Viennese blue/white enamel street name signpost for immediate spatial orientation.
 */
export function buildViennaStreetSignpost(
  streetName: string,
  x: number,
  z: number,
  yaw: number,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.45,
    metalness: 0.72,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 2.75, 8), poleMat);
  pole.position.y = 1.375;
  pole.castShadow = castShadow;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), poleMat);
  finial.position.y = 2.78;
  group.add(finial);

  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Classic Vienna street sign: white enamel border + Vienna dark blue field
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 384, 112);
    ctx.fillStyle = '#0f3668';
    ctx.fillRect(8, 8, 368, 96);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 356, 84);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 31px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = streetName.length > 21 ? `${streetName.slice(0, 20)}…` : streetName;
    ctx.fillText(label, 192, 57);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.5, 0.06), [
    poleMat,
    poleMat,
    poleMat,
    poleMat,
    signMat,
    signMat,
  ]);
  plate.position.y = 2.45;
  group.add(plate);

  return group;
}

/**
 * Viennese green-enamel Park Welcome Totem & Compass Rose marker near spawn.
 */
export function buildParkWelcomeTotem(
  parkName: string,
  subtitle: string,
  x: number,
  z: number,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1b2b22,
    roughness: 0.45,
    metalness: 0.65,
  });
  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 8), ironMat);
    post.position.set(sx, 1.175, 0);
    post.castShadow = castShadow;
    group.add(post);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d261b';
    ctx.fillRect(0, 0, 512, 176);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 160);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WIENER STADTGÄRTEN · BAUMKATASTER', 256, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    const title = parkName.length > 24 ? `${parkName.slice(0, 23)}…` : parkName;
    ctx.fillText(title, 256, 94);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 138);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.66, 0.08), [
    ironMat,
    ironMat,
    ironMat,
    ironMat,
    signMat,
    signMat,
  ]);
  board.position.y = 1.86;
  board.castShadow = castShadow;
  group.add(board);

  return group;
}



