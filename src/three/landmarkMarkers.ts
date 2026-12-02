import * as THREE from 'three';
import { LandmarkKind, ParkLandmark, ParkSurfacePolygon } from '../types/vienna';

export interface LandmarkMarkerHandle {
  group: THREE.Group;
  signMesh: THREE.Mesh;
  landmark: ParkLandmark;
}

function isInsidePolygon(px: number, pz: number, ring: Array<{ x: number; z: number }>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x;
    const zi = ring[i].z;
    const xj = ring[j].x;
    const zj = ring[j].z;
    const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const KIND_STYLE: Record<
  LandmarkKind,
  { accentHex: string; headerLabel: string; pillarColor: number }
> = {
  museum: {
    accentHex: '#f59e0b',
    headerLabel: 'PUBLIC MUSEUM & INSTITUTION',
    pillarColor: 0xd97706,
  },
  sight: {
    accentHex: '#38bdf8',
    headerLabel: 'HISTORIC VIENNA SIGHT',
    pillarColor: 0x0284c7,
  },
  institution: {
    accentHex: '#818cf8',
    headerLabel: 'CULTURAL INSTITUTION',
    pillarColor: 0x4f46e5,
  },
  monument: {
    accentHex: '#34d399',
    headerLabel: 'PARK HERITAGE & MONUMENT',
    pillarColor: 0x059669,
  },
};

function drawLandmarkBannerTexture(landmark: ParkLandmark): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;

  const st = KIND_STYLE[landmark.kind];
  const w = canvas.width;
  const h = canvas.height;
  const r = 22;

  ctx.clearRect(0, 0, w, h);

  // Dark heritage panel
  ctx.fillStyle = 'rgba(13, 21, 17, 0.95)';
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

  ctx.strokeStyle = st.accentHex;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Header strip
  ctx.fillStyle = st.accentHex;
  ctx.fillRect(14, 14, w - 28, 42);
  ctx.fillStyle = '#0b120e';
  ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.headerLabel, w / 2, 35);

  // Institution / Landmark Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  const title =
    landmark.name.length > 34 ? landmark.name.slice(0, 33) + '…' : landmark.name;
  ctx.fillText(title, w / 2, 102);

  // Subtitle / Address / Click prompt
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const sub = landmark.address
    ? `${landmark.address}${landmark.yearText ? ` · ${landmark.yearText}` : ''} · Click for Story`
    : `${landmark.categoryLabel} · Click for Story`;
  ctx.fillText(sub.length > 52 ? sub.slice(0, 51) + '…' : sub, w / 2, 154);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildLandmarkMarker(
  landmark: ParkLandmark,
  buildings: ParkSurfacePolygon[],
  castShadow: boolean
): LandmarkMarkerHandle {
  const group = new THREE.Group();
  group.position.set(landmark.x, 0, landmark.z);
  group.userData = { kind: 'landmark', item: landmark };

  const insideBuilding = buildings.some((b) => isInsidePolygon(landmark.x, landmark.z, b.ringLocal));
  const style = KIND_STYLE[landmark.kind];

  // Ground stone & brass heritage plinth (or rooftop beacon if inside extruded building footprint)
  const baseRadius = insideBuilding ? 1.6 : 1.05;
  const plinthHeight = insideBuilding ? 16.5 : 1.5;

  if (!insideBuilding) {
    const stonePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.02, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.8 })
    );
    stonePlinth.position.y = 0.675;
    stonePlinth.castShadow = castShadow;
    stonePlinth.receiveShadow = true;
    group.add(stonePlinth);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: style.pillarColor, roughness: 0.4, metalness: 0.35 })
    );
    cap.position.y = 1.44;
    group.add(cap);
  } else {
    // Tall slender architectural mast rising cleanly above roof so the building name is visible from afar
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, plinthHeight, 8),
      new THREE.MeshStandardMaterial({ color: style.pillarColor, roughness: 0.45, metalness: 0.4 })
    );
    mast.position.y = plinthHeight * 0.5;
    group.add(mast);
  }

  // Ground halo ring for visibility
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(baseRadius, baseRadius + 0.35, 28),
    new THREE.MeshBasicMaterial({
      color: style.pillarColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  // Floating 3D Banner Signboard
  const signW = insideBuilding ? 11.5 : 5.4;
  const signH = insideBuilding ? 3.6 : 1.7;
  const tex = drawLandmarkBannerTexture(landmark);
  const signMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
  signMesh.position.y = insideBuilding ? plinthHeight + 2.4 : 3.25;
  group.add(signMesh);

  return { group, signMesh, landmark };
}
