import {
  classifyBotanicalProfile,
  classifyHeightTier,
  parseCrownMeters,
  parseSpeciesName,
} from '../data/botanicalKnowledge';
import {
  DogZone,
  GreenAreaPolygon,
  LandmarkKind,
  ParkLandmark,
  ParkPreset,
  ParkSurfacePolygon,
  ParkWorldData,
  PublicToilet,
  SportActivityKind,
  SportSpot,
  TransitLinePath,
  UbahnStation,
  ViennaTree,
  WaterFountain,
} from '../types/vienna';

const WFS_BASE = 'https://data.wien.gv.at/daten/geo';

export const VIENNA_PARK_PRESETS: ParkPreset[] = [
  {
    id: 'auer-welsbach',
    name: 'Auer-Welsbach-Park',
    districtLabel: '15. Bezirk',
    description:
      'Expansive park near Schönbrunn with 1,860+ trees, real winding walkways, table tennis, basketball, volleyball, football, fountains & dog zones.',
    centerLon: 16.3204,
    centerLat: 48.1886,
    radiusMeters: 380,
  },
  {
    id: 'stadtpark',
    name: 'Stadtpark',
    districtLabel: '1. & 3. Bezirk',
    description:
      'Historic ring park with 1,980+ trees, 27 water fountains, 4 dog zones, basketball, football & table tennis.',
    centerLon: 16.3794,
    centerLat: 48.2044,
    radiusMeters: 360,
  },
  {
    id: 'augarten',
    name: 'Augarten',
    districtLabel: '2. Bezirk',
    description:
      'Baroque park avenues, chestnut & linden alleys, mulberry trees, fountains, sports courts, and fenced dog zones.',
    centerLon: 16.3772,
    centerLat: 48.2252,
    radiusMeters: 420,
  },
  {
    id: 'prater-jesuitenwiese',
    name: 'Prater · Jesuitenwiese',
    districtLabel: '2. Bezirk',
    description:
      'Monumental trees over 35 m tall, Hauptallee chestnuts, table tennis, large lawns, and expansive dog zones.',
    centerLon: 16.4105,
    centerLat: 48.2098,
    radiusMeters: 440,
  },
  {
    id: 'tuerkenschanzpark',
    name: 'Türkenschanzpark',
    districtLabel: '18. Bezirk',
    description:
      'Botanical hillside park with over 3,000 rare exotic trees, edible fruit & nut specimens, fountains & dog runs.',
    centerLon: 16.3346,
    centerLat: 48.2341,
    radiusMeters: 380,
  },
  {
    id: 'donaupark',
    name: 'Donaupark',
    districtLabel: '22. Bezirk',
    description:
      'Wide recreational park featuring dedicated table tennis tables, skatepark, tennis, fitness, and tall poplars.',
    centerLon: 16.4125,
    centerLat: 48.2398,
    radiusMeters: 440,
  },
  {
    id: 'schweizer-garten',
    name: 'Schweizer Garten',
    districtLabel: '3. Bezirk',
    description:
      'Park near Belvedere with football cages, table tennis, calisthenics, slacklines, and shaded groves.',
    centerLon: 16.3856,
    centerLat: 48.1872,
    radiusMeters: 340,
  },
];

export function metersToBbox(
  centerLon: number,
  centerLat: number,
  radiusMeters: number
): string {
  const latDeg = radiusMeters / 110540;
  const lonDeg = radiusMeters / (111320 * Math.cos((centerLat * Math.PI) / 180));
  const minLon = (centerLon - lonDeg).toFixed(6);
  const minLat = (centerLat - latDeg).toFixed(6);
  const maxLon = (centerLon + lonDeg).toFixed(6);
  const maxLat = (centerLat + latDeg).toFixed(6);
  return `${minLon},${minLat},${maxLon},${maxLat},EPSG:4326`;
}

export function projectToLocal(
  lon: number,
  lat: number,
  originLon: number,
  originLat: number
): { x: number; z: number } {
  const cosLat = Math.cos((originLat * Math.PI) / 180);
  const x = (lon - originLon) * 111320 * cosLat;
  const z = (originLat - lat) * 110540;
  return { x, z };
}

async function fetchWfsLayer(
  typeName: string,
  bbox: string,
  maxFeatures = 2500,
  propertyName?: string,
  optional = false
): Promise<any[]> {
  const params = new URLSearchParams({
    service: 'WFS',
    request: 'GetFeature',
    version: '1.1.0',
    typeName: `ogdwien:${typeName}`,
    srsName: 'EPSG:4326',
    outputFormat: 'json',
    bbox,
    maxFeatures: String(maxFeatures),
  });
  if (propertyName) {
    params.set('propertyName', propertyName);
  }
  const url = `${WFS_BASE}?${params.toString()}`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      if (optional) return [];
      throw new Error(`WFS ${typeName} returned ${res.status}`);
    }
    const json = await res.json();
    return Array.isArray(json.features) ? json.features : [];
  } catch (err) {
    if (optional) return [];
    throw err;
  }
}

function parseSportActivities(text: string): SportActivityKind[] {
  const lower = text.toLowerCase();
  const found: SportActivityKind[] = [];
  if (lower.includes('tischtennis')) found.push('tabletennis');
  if (lower.includes('basketball') || lower.includes('streetball')) found.push('basketball');
  if (
    lower.includes('fußball') ||
    lower.includes('fussball') ||
    lower.includes('rasenplatz') ||
    lower.includes('ballspielkäfig')
  )
    found.push('football');
  if (lower.includes('volleyball') || lower.includes('beachvolleyball')) found.push('volleyball');
  if (lower.includes('fitness') || lower.includes('calisthenics')) found.push('fitness');
  if (lower.includes('skat') || lower.includes('rollhockey')) found.push('skate');
  if (lower.includes('tennis') && !lower.includes('tischtennis')) found.push('tennis');
  if (lower.includes('hartpl') && !found.includes('basketball')) found.push('basketball');

  if (found.length === 0) found.push('multisport');
  return found;
}

export const SPORT_LABELS: Record<SportActivityKind, string> = {
  tabletennis: 'Table Tennis',
  basketball: 'Basketball',
  football: 'Football',
  volleyball: 'Volleyball',
  fitness: 'Fitness & Calisthenics',
  skate: 'Skatepark',
  tennis: 'Tennis',
  multisport: 'Polysport Court',
};

function extractSurfacePolygons(
  features: any[],
  originLon: number,
  originLat: number,
  prefix: string
): ParkSurfacePolygon[] {
  const result: ParkSurfacePolygon[] = [];
  for (const f of features) {
    const geom = f.geometry;
    if (!geom) continue;
    const p = f.properties || {};
    const layer = String(p.LAYER || '');
    const polys: number[][][][] =
      geom.type === 'Polygon'
        ? [geom.coordinates]
        : geom.type === 'MultiPolygon'
        ? geom.coordinates
        : [];
    for (let pIdx = 0; pIdx < polys.length; pIdx++) {
      const poly = polys[pIdx];
      const outer = poly[0];
      if (!Array.isArray(outer) || outer.length < 3) continue;
      const ringLocal = outer.map(([lon, lat]) => projectToLocal(lon, lat, originLon, originLat));
      const holesLocal = poly
        .slice(1)
        .filter((h) => Array.isArray(h) && h.length >= 3)
        .map((h) => h.map(([lon, lat]) => projectToLocal(lon, lat, originLon, originLat)));
      let sx = 0;
      let sz = 0;
      for (const pt of ringLocal) {
        sx += pt.x;
        sz += pt.z;
      }
      result.push({
        id: `${prefix}-${f.id || result.length}-${pIdx}`,
        layer,
        ringLocal,
        holesLocal: holesLocal.length > 0 ? holesLocal : undefined,
        centroid: { x: sx / ringLocal.length, z: sz / ringLocal.length },
      });
    }
  }
  return result;
}

function dedupeSportFields(fields: ParkSurfacePolygon[]) {
  const boxes = fields
    .map((f) => {
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (const pt of f.ringLocal) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.z < minZ) minZ = pt.z;
        if (pt.z > maxZ) maxZ = pt.z;
      }
      const w = maxX - minX;
      const d = maxZ - minZ;
      return {
        field: f,
        x: (minX + maxX) * 0.5,
        z: (minZ + maxZ) * 0.5,
        area: w * d,
      };
    })
    .sort((a, b) => b.area - a.area);

  const unique: typeof boxes = [];
  for (const b of boxes) {
    if (unique.some((u) => Math.hypot(u.x - b.x, u.z - b.z) < 11)) continue;
    unique.push(b);
  }
  return unique;
}

const parkCache = new Map<string, ParkWorldData>();

async function fetchAllBaumkatTrees(
  centerLon: number,
  centerLat: number,
  radiusMeters: number
): Promise<any[]> {
  const props =
    'SHAPE,BAUM_ID,BAUMNUMMER,GATTUNG_ART,BAUMHOEHE,BAUMHOEHE_TXT,KRONENDURCHMESSER,KRONENDURCHMESSER_TXT,STAMMUMFANG,PFLANZJAHR,BEZIRK,OBJEKT_STRASSE';
  const bbox = metersToBbox(centerLon, centerLat, radiusMeters);
  const initial = await fetchWfsLayer('BAUMKATOGD', bbox, 4800, props);
  if (initial.length < 4400) {
    return initial;
  }

  // Sub-tile dense parks into 4 quadrants so no tree in the park radius is truncated
  const latDeg = radiusMeters / 110540;
  const lonDeg = radiusMeters / (111320 * Math.cos((centerLat * Math.PI) / 180));
  const halfR = radiusMeters * 0.54;
  const quadBoxes = [
    metersToBbox(centerLon - lonDeg * 0.5, centerLat - latDeg * 0.5, halfR),
    metersToBbox(centerLon + lonDeg * 0.5, centerLat - latDeg * 0.5, halfR),
    metersToBbox(centerLon - lonDeg * 0.5, centerLat + latDeg * 0.5, halfR),
    metersToBbox(centerLon + lonDeg * 0.5, centerLat + latDeg * 0.5, halfR),
  ];
  const quads = await Promise.all(
    quadBoxes.map((qb) => fetchWfsLayer('BAUMKATOGD', qb, 4000, props, true))
  );
  const deduped = new Map<string, any>();
  for (const f of initial) {
    const key = String(f.id || f.properties?.BAUM_ID || deduped.size);
    deduped.set(key, f);
  }
  for (const list of quads) {
    for (const f of list) {
      const key = String(f.id || f.properties?.BAUM_ID || deduped.size);
      if (!deduped.has(key)) deduped.set(key, f);
    }
  }
  return Array.from(deduped.values());
}

export async function loadViennaParkData(opts: {
  cacheKey: string;
  parkName: string;
  subtitle: string;
  centerLon: number;
  centerLat: number;
  radiusMeters: number;
}): Promise<ParkWorldData> {
  const cached = parkCache.get(opts.cacheKey);
  if (cached) return cached;

  const bbox = metersToBbox(opts.centerLon, opts.centerLat, opts.radiusMeters);

  const [
    treeFeatures,
    fountainFeatures,
    wc2Features,
    wcLegacyFeatures,
    dogZoneFeatures,
    sportFeatures,
    spielplatzFeatures,
    greenFeatures,
    fmzkGreenFeatures,
    fmzkPathFeatures,
    fmzkBuildingFeatures,
    buildingInfoFeatures,
    burgSchlossFeatures,
    museumFeatures,
    sightFeatures,
    artworkFeatures,
    kulturWikiFeatures,
    fmzkWaterFeatures,
    ubahnFeatures,
    transitLineFeatures,
  ] = await Promise.all([
    fetchAllBaumkatTrees(opts.centerLon, opts.centerLat, opts.radiusMeters),
    fetchWfsLayer('TRINKBRUNNENOGD', bbox, 200),
    fetchWfsLayer('WCANLAGE2OGD', bbox, 100, undefined, true),
    fetchWfsLayer('WCANLAGEOGD', bbox, 100, undefined, true),
    fetchWfsLayer('HUNDEZONEFLOGD', bbox, 50),
    fetchWfsLayer('SPORTSTAETTENOGD', bbox, 100),
    fetchWfsLayer('SPIELPLATZPUNKTOGD', bbox, 100),
    fetchWfsLayer('OEFFGRUENFLOGD', bbox, 60),
    fetchWfsLayer('FMZKGRUEN2OGD', bbox, 1500, undefined, true),
    fetchWfsLayer('FMZKVERKEHR2OGD', bbox, 2500, undefined, true),
    fetchWfsLayer('FMZKGEBOGD', bbox, 500, undefined, true),
    fetchWfsLayer('GEBAEUDEINFOOGD', bbox, 300, undefined, true),
    fetchWfsLayer('BURGSCHLOSSOGD', bbox, 30, undefined, true),
    fetchWfsLayer('MUSEUMOGD', bbox, 60, undefined, true),
    fetchWfsLayer('SEHENSWUERDIGOGD', bbox, 60, undefined, true),
    fetchWfsLayer('KUNSTWERKOGD', bbox, 80, undefined, true),
    fetchWfsLayer('KULTURWIKIOGD', bbox, 150, undefined, true),
    fetchWfsLayer('FMZKGEWOGD', bbox, 250, undefined, true),
    fetchWfsLayer('UBAHNHALTOGD', bbox, 20, undefined, true),
    fetchWfsLayer('OEFFLINIENOGD', bbox, 60, undefined, true),
  ]);

  const trees: ViennaTree[] = [];
  for (const f of treeFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    const { latinName, germanName, genus } = parseSpeciesName(p.GATTUNG_ART || '');
    const heightCode = Number(p.BAUMHOEHE ?? 0);
    const heightText = String(p.BAUMHOEHE_TXT || 'nicht bekannt');
    const { tier, meters } = classifyHeightTier(heightCode, heightText);
    const crownMeters = parseCrownMeters(
      Number(p.KRONENDURCHMESSER ?? 0),
      String(p.KRONENDURCHMESSER_TXT || '')
    );
    const circCm = Number(p.STAMMUMFANG ?? 60) || 60;
    const trunkRadius = Math.max(0.12, Math.min(1.1, circCm / 100 / (2 * Math.PI)));
    const botanical = classifyBotanicalProfile(p.GATTUNG_ART || '', latinName, genus);

    trees.push({
      id: `tree-${f.id || p.BAUM_ID || trees.length}`,
      baumId: Number(p.BAUM_ID || 0),
      baumNummer: String(p.BAUMNUMMER || ''),
      rawSpecies: String(p.GATTUNG_ART || latinName),
      latinName,
      germanName,
      genus,
      lon,
      lat,
      x,
      z,
      heightCode,
      heightText,
      heightMeters: meters,
      heightTier: tier,
      crownDiameterText: String(p.KRONENDURCHMESSER_TXT || `${Math.round(crownMeters)} m`),
      crownDiameterMeters: crownMeters,
      trunkCircumferenceCm: circCm,
      trunkRadiusMeters: trunkRadius,
      plantingYear: p.PFLANZJAHR && Number(p.PFLANZJAHR) > 1700 ? Number(p.PFLANZJAHR) : null,
      district: Number(p.BEZIRK || 0),
      street: String(p.OBJEKT_STRASSE || opts.parkName),
      botanical,
    });
  }

  const fountains: WaterFountain[] = [];
  for (const f of fountainFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    fountains.push({
      id: `fountain-${f.id || p.OBJECTID || fountains.length}`,
      typeText: String(p.BASIS_TYP_TXT || 'Trinkbrunnen'),
      typeCode: Number(p.BASIS_TYP || 0),
      lon,
      lat,
      x,
      z,
    });
  }

  // Public WC Anlagen (WCANLAGE2OGD primary + WCANLAGEOGD fallback/dedup)
  const toilets: PublicToilet[] = [];
  for (const f of wc2Features) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    const street = String(p.STRASSE || 'WC-Anlage').trim();
    const hint = p.ORTSANGABE ? String(p.ORTSANGABE).trim() : '';
    const cat = String(p.KATEGORIE || 'Öffentliche WC-Anlage').trim();
    const iconTxt = String(p.ICON_TXT || '');
    const equip = String(p.AUSSTATTUNG || '').trim();
    const accessible = /barrierefrei|euro key/i.test(`${cat} ${iconTxt} ${equip}`);
    toilets.push({
      id: `wc2-${f.id || p.WC_ID || p.OBJECTID || toilets.length}`,
      wcId: String(p.WC_ID || ''),
      name: hint ? `WC · ${street} (${hint})` : `WC · ${street}`,
      address: `${p.BEZIRK ? `${p.BEZIRK}., ` : ''}${street}`,
      locationHint: hint || String(p.EINSCHRAENKUNGEN || 'MA 48 Öffentliche WC-Anlage'),
      category: cat,
      openingHours: String(p.OEFFNUNGSZEIT || '00:00–24:00 Uhr'),
      accessible,
      staffed: String(p.PERSONALBETREUUNG || 'MA 48'),
      equipment: equip && equip.toLowerCase() !== 'keine' ? equip : 'Standard MA 48 facility',
      isActive: String(p.AKTIV_TXT || 'JA').toUpperCase() !== 'NEIN',
      lon,
      lat,
      x,
      z,
    });
  }
  for (const f of wcLegacyFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    if (toilets.some((t) => Math.hypot(t.x - x, t.z - z) < 22)) continue;
    const p = f.properties || {};
    const street = String(p.STRASSE || 'WC-Anlage').trim();
    const cat = String(p.KATEGORIE || 'Öffentliche WC-Anlage').trim();
    const accessible = /behinderten|barrierefrei|euro-key/i.test(cat);
    toilets.push({
      id: `wc-${f.id || p.OBJECTID || toilets.length}`,
      wcId: String(p.OBJECTID || ''),
      name: `WC · ${street}`,
      address: `${p.BEZIRK ? `${p.BEZIRK}., ` : ''}${street}`,
      locationHint: String(p.ABTEILUNG || 'MA 48'),
      category: cat,
      openingHours: String(p.OEFFNUNGSZEIT || 'Öffnungszeiten vor Ort'),
      accessible,
      staffed: /mit wartepersonal/i.test(cat) ? 'Staffed' : 'Unstaffed / Public',
      equipment: accessible ? 'Euro-Key accessible cabin' : 'Public WC',
      isActive: true,
      lon,
      lat,
      x,
      z,
    });
  }

  const sports: SportSpot[] = [];
  for (const f of spielplatzFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const p = f.properties || {};
    const detail = String(p.SPIELPLATZ_DETAIL || '');
    const typ = String(p.TYP_DETAIL || '');
    const combined = `${detail} ${typ}`;
    if (
      !/tischtennis|basket|streetball|fußball|fussball|ballspiel|volley|fitness|calisthenics|skat|boccia|slackline|tennis/i.test(
        combined
      )
    ) {
      continue;
    }
    const [lon, lat] = coords;
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    const activities = parseSportActivities(combined);
    sports.push({
      id: `spiel-sport-${f.id || p.OBJECTID || sports.length}`,
      name: String(p.ANL_NAME || 'Park Sport Area'),
      source: 'spielplatz',
      categoryText: typ || 'Öffentlicher Sport- & Spielplatz',
      rawDetails: detail.replace(/<br\s*\/?>/gi, ', ').replace(/^,\s*/, ''),
      activities,
      primaryActivity: activities[0],
      lon,
      lat,
      x,
      z,
    });
  }

  for (const f of sportFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const p = f.properties || {};
    const art = String(p.SPORTSTAETTEN_ART || '');
    const kat = String(p.KATEGORIE_TXT || '');
    const [lon, lat] = coords;
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    const activities = parseSportActivities(`${art} ${kat}`);
    sports.push({
      id: `sport-${f.id || p.OBJECTID || sports.length}`,
      name: String(p.ADRESSE || 'Sportanlage'),
      source: 'sportstaetten',
      categoryText: kat || 'Sportstätte',
      rawDetails: art.replace(/<br\s*\/?>/gi, ', '),
      activities,
      primaryActivity: activities[0],
      areaSqm: p.FLAECHE ? Number(p.FLAECHE) : undefined,
      lon,
      lat,
      x,
      z,
    });
  }

  const dogZones: DogZone[] = [];
  for (const f of dogZoneFeatures) {
    const geom = f.geometry;
    if (!geom) continue;
    const p = f.properties || {};
    const rawRings: number[][][] =
      geom.type === 'Polygon'
        ? geom.coordinates
        : geom.type === 'MultiPolygon'
        ? geom.coordinates.flat()
        : [];
    if (rawRings.length === 0) continue;

    const polygonLocal = rawRings.map((ring) =>
      ring.map(([lon, lat]) => projectToLocal(lon, lat, opts.centerLon, opts.centerLat))
    );
    const outer = polygonLocal[0];
    let sx = 0;
    let sz = 0;
    for (const pt of outer) {
      sx += pt.x;
      sz += pt.z;
    }
    const centroid = {
      x: sx / Math.max(1, outer.length),
      z: sz / Math.max(1, outer.length),
    };

    dogZones.push({
      id: `dog-${f.id || p.OBJECTID || dogZones.length}`,
      name: String(p.ANL_NAME || 'Hundezone'),
      areaText: String(p.FLAECHE || ''),
      fenced: String(p.EINFRIEDUNG_TXT || '').toLowerCase() === 'ja' || Number(p.EINFRIEDUNG) === 1,
      fenceDetail: String(p.EINFRIEDUNG_DETAIL || ''),
      district: Number(p.BEZIRK || 0),
      polygonLocal,
      centroid,
    });
  }

  const greenAreas: GreenAreaPolygon[] = [];
  for (const f of greenFeatures) {
    const geom = f.geometry;
    if (!geom) continue;
    const p = f.properties || {};
    const outerRings: number[][][] =
      geom.type === 'Polygon'
        ? [geom.coordinates[0]]
        : geom.type === 'MultiPolygon'
        ? geom.coordinates.map((poly: number[][][]) => poly[0])
        : [];
    if (outerRings.length === 0) continue;

    const ringsLocal = outerRings
      .filter((r) => Array.isArray(r) && r.length >= 3)
      .map((ring) =>
        ring.map(([lon, lat]) => projectToLocal(lon, lat, opts.centerLon, opts.centerLat))
      );

    greenAreas.push({
      id: `green-${f.id || p.OBJECTID || greenAreas.length}`,
      name: String(p.T_LANG || p.T_TEXT || 'Grünanlage'),
      ringsLocal,
    });
  }

  const allFmzkGreen = extractSurfacePolygons(
    fmzkGreenFeatures,
    opts.centerLon,
    opts.centerLat,
    'fmzkg'
  );
  const meadows = allFmzkGreen.filter((p) => p.layer !== 'Sportfeld');
  const sportFields = allFmzkGreen.filter((p) => p.layer === 'Sportfeld');
  const uniqueSportPads = dedupeSportFields(sportFields);
  const usedPadIds = new Set<string>();

  const claimSportPad = (
    originX: number,
    originZ: number,
    activity: SportActivityKind
  ): { x: number; z: number } | null => {
    let best: (typeof uniqueSportPads)[number] | null = null;
    let bestScore = Infinity;
    for (const pad of uniqueSportPads) {
      if (usedPadIds.has(pad.field.id)) continue;
      const dist = Math.hypot(pad.x - originX, pad.z - originZ);
      if (dist > 170) continue;
      const idealArea =
        activity === 'football'
          ? 1100
          : activity === 'basketball'
          ? 380
          : activity === 'volleyball'
          ? 240
          : 55;
      const areaDiff = Math.abs(pad.area - idealArea) * 0.12;
      const score = dist + areaDiff;
      if (score < bestScore) {
        bestScore = score;
        best = pad;
      }
    }
    if (!best) return null;
    usedPadIds.add(best.field.id);
    return { x: best.x, z: best.z };
  };

  // Expand bundled sport pins into individual placed courts & snap to real FMZK Sportfeld pads where available
  const expandedSports: SportSpot[] = [];
  for (const baseSpot of sports) {
    const acts = baseSpot.activities;
    if (acts.length <= 1) {
      const snapped =
        baseSpot.primaryActivity !== 'multisport'
          ? claimSportPad(baseSpot.x, baseSpot.z, baseSpot.primaryActivity)
          : null;
      expandedSports.push(
        snapped ? { ...baseSpot, x: snapped.x, z: snapped.z } : baseSpot
      );
      continue;
    }

    const fallbackOffsets: Array<[number, number]> = [
      [0, 0],
      [13, 2],
      [-13, -3],
      [2, 13],
      [-4, -13],
    ];
    for (let ai = 0; ai < acts.length; ai++) {
      const act = acts[ai];
      const snapped = claimSportPad(baseSpot.x, baseSpot.z, act);
      const off = fallbackOffsets[ai % fallbackOffsets.length];
      expandedSports.push({
        ...baseSpot,
        id: `${baseSpot.id}-${act}`,
        name: `${baseSpot.name} · ${SPORT_LABELS[act]}`,
        primaryActivity: act,
        activities: [act],
        x: snapped ? snapped.x : baseSpot.x + off[0],
        z: snapped ? snapped.z : baseSpot.z + off[1],
      });
    }
  }

  // Ensure any remaining unclaimed real park Sportfeld polygons (like basketball/volleyball pads) are playable
  for (const pad of uniqueSportPads) {
    if (usedPadIds.has(pad.field.id)) continue;
    if (Math.hypot(pad.x, pad.z) > opts.radiusMeters * 0.72) continue;
    const act: SportActivityKind =
      pad.area > 700
        ? 'football'
        : pad.area > 280
        ? 'basketball'
        : pad.area > 140
        ? 'volleyball'
        : 'tabletennis';
    expandedSports.push({
      id: `pad-${pad.field.id}`,
      name: `${opts.parkName} · ${SPORT_LABELS[act]}`,
      source: 'sportstaetten',
      categoryText: 'Kartiertes Sportfeld',
      rawDetails: `Sportfeld (${Math.round(pad.area)} m²)`,
      activities: [act],
      primaryActivity: act,
      areaSqm: Math.round(pad.area),
      lon: opts.centerLon,
      lat: opts.centerLat,
      x: pad.x,
      z: pad.z,
    });
  }

  const walkways = extractSurfacePolygons(
    fmzkPathFeatures,
    opts.centerLon,
    opts.centerLat,
    'fmzkp'
  );
  const buildings = extractSurfacePolygons(
    fmzkBuildingFeatures,
    opts.centerLon,
    opts.centerLat,
    'fmzkb'
  );

  const landmarks = buildParkLandmarks({
    parkName: opts.parkName,
    originLon: opts.centerLon,
    originLat: opts.centerLat,
    museumFeatures,
    sightFeatures,
    artworkFeatures,
    kulturWikiFeatures,
    buildingInfoFeatures,
    burgSchlossFeatures,
  });

  const waterBodies = extractSurfacePolygons(
    fmzkWaterFeatures,
    opts.centerLon,
    opts.centerLat,
    'fmzkw'
  ).filter((w) => /natürliches gewässer|schwimmbecken/i.test(w.layer));

  const ubahnStations: UbahnStation[] = [];
  const seenStations = new Set<string>();
  for (const f of ubahnFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const name = String(p.HTXT || 'U-Bahn Station').trim();
    const lines = p.LINFO ? `U${String(p.LINFO).replace(/^U/i, '')}` : 'U-Bahn';
    const key = `${name}-${lines}`;
    if (seenStations.has(key)) continue;
    seenStations.add(key);
    const { x, z } = projectToLocal(lon, lat, opts.centerLon, opts.centerLat);
    ubahnStations.push({
      id: `ubahn-${f.id || p.OBJECTID || ubahnStations.length}`,
      name,
      lines,
      lon,
      lat,
      x,
      z,
    });
  }

  const transitLines: TransitLinePath[] = [];
  for (const f of transitLineFeatures) {
    const geom = f.geometry;
    if (!geom) continue;
    const p = f.properties || {};
    const ltypTxt = String(p.LTYPTXT || '');
    const kind: TransitLinePath['kind'] = /straßenbahn|tram/i.test(ltypTxt)
      ? 'tram'
      : /u-bahn/i.test(ltypTxt)
      ? 'ubahn'
      : 'bus';
    const rawLines: number[][][] =
      geom.type === 'LineString'
        ? [geom.coordinates]
        : geom.type === 'MultiLineString'
        ? geom.coordinates
        : [];
    for (let li = 0; li < rawLines.length; li++) {
      const pts = rawLines[li];
      if (!Array.isArray(pts) || pts.length < 2) continue;
      transitLines.push({
        id: `tline-${f.id || transitLines.length}-${li}`,
        lines: String(p.LBEZEICHNUNG || ltypTxt || 'Line'),
        kind,
        pointsLocal: pts.map(([lon, lat]) => projectToLocal(lon, lat, opts.centerLon, opts.centerLat)),
      });
    }
  }

  const data: ParkWorldData = {
    parkName: opts.parkName,
    subtitle: opts.subtitle,
    originLon: opts.centerLon,
    originLat: opts.centerLat,
    radiusMeters: opts.radiusMeters,
    trees,
    fountains,
    toilets,
    sports: expandedSports,
    dogZones,
    landmarks,
    greenAreas,
    meadows,
    walkways,
    sportFields,
    buildings,
    waterBodies,
    ubahnStations,
    transitLines,
  };

  parkCache.set(opts.cacheKey, data);
  return data;
}

interface CuratedStory {
  story: string;
  interestingFact: string;
  wikiQuery?: string;
  kind?: LandmarkKind;
  builtYear?: string;
  builtBy?: string;
  builtWhy?: string;
  isPublicBuilding?: boolean;
}

const CURATED_LANDMARK_STORIES: Array<{ pattern: RegExp; info: CuratedStory }> = [
  {
    pattern: /technisches museum/i,
    info: {
      kind: 'museum',
      isPublicBuilding: true,
      builtYear: '1909–1918 (opened 1918)',
      builtBy: 'Architekt Hans Schneider (initiated by Emperor Franz Joseph & Austrian industry)',
      builtWhy: 'Built as a national museum to celebrate Austria-Hungary’s industrial, scientific, and engineering milestones.',
      wikiQuery: 'Technisches Museum Wien',
      story:
        'Opened in 1918 right along Auer-Welsbach-Park’s northern edge, Vienna’s Museum of Technology occupies a grand Secession-era exhibition hall built to showcase imperial engineering and scientific breakthroughs.',
      interestingFact:
        'Inside stand working steam locomotives, early Austrian aviation pioneers, historic musical automatons, and a full-scale walkable coal mine replica.',
    },
  },
  {
    pattern: /nannette streicher/i,
    info: {
      kind: 'institution',
      isPublicBuilding: true,
      builtYear: 'Contemporary memorial & cultural plaque',
      builtBy: 'City of Vienna Cultural Department',
      builtWhy: 'Dedicated to piano builder & composer Nannette Streicher who transformed Viennese concert instrument making.',
      wikiQuery: 'Nannette Streicher',
      story:
        'Commemorates Nannette Streicher (1769–1833), Vienna’s trailblazing female piano builder, composer, and close confidante of Ludwig van Beethoven.',
      interestingFact:
        'Beethoven trusted her workshop’s heavy six-octave concert grands above all others and relied on Nannette to organize his Vienna household and concerts.',
    },
  },
  {
    pattern: /auer.*welsbach/i,
    info: {
      kind: 'monument',
      builtYear: '1890 (park laid out) · Bust erected 1935',
      builtBy: 'City of Vienna Garden Office · Sculptor Wilhelm Frass',
      builtWhy: 'Laid out as a public green promenade beside Schönbrunn and later dedicated to chemist Carl Auer von Welsbach.',
      wikiQuery: 'Carl Auer von Welsbach',
      story:
        'Named after Austrian chemist and inventor Carl Auer von Welsbach (1858–1929), whose park grounds were laid out beside Schönbrunn in 1890.',
      interestingFact:
        'He discovered four rare-earth elements (neodymium, praseodymium, ytterbium, lutetium) and invented the gas mantle, metal-filament light bulb, and lighter flint (Auermetall)!',
    },
  },
  {
    pattern: /schönbrunn|schoenbrunn/i,
    info: {
      kind: 'sight',
      isPublicBuilding: true,
      builtYear: '1696–1749 (Baroque redesign under Maria Theresa)',
      builtBy: 'Johann Bernhard Fischer von Erlach & Nikolaus Pacassi',
      builtWhy: 'Constructed as the Habsburg imperial summer palace and court residence outside the walled city.',
      wikiQuery: 'Schloss Schönbrunn',
      story:
        'Just across Linke Wienzeile to the south stands Schloss Schönbrunn, the 1,441-room Baroque summer residence of the Habsburgs and a UNESCO World Heritage site.',
      interestingFact:
        'Its Tiergarten Schönbrunn next door opened in 1752, making it the oldest continuously operating zoo in the world.',
    },
  },
  {
    pattern: /johann strau(ß|ss)/i,
    info: {
      kind: 'monument',
      builtYear: '1921 (unveiled June 26, 1921)',
      builtBy: 'Sculptor Edmund Hellmer (with Franz Schubert committee)',
      builtWhy: 'Erected in Stadtpark to honor Vienna’s "Waltz King" Johann Strauss II near the Kursalon where he performed.',
      wikiQuery: 'Johann-Strauß-Denkmal',
      story:
        'Unveiled in Stadtpark in 1921, Edmund Hellmer’s gilded bronze monument portrays the "Waltz King" Johann Strauss II framed by a Carrara marble arch of swirling river nymphs.',
      interestingFact:
        'It is one of Vienna’s most photographed statues—the bright gold finish was restored after weather wear so the violin glints under the park’s chestnut canopy.',
    },
  },
  {
    pattern: /kursalon/i,
    info: {
      kind: 'institution',
      isPublicBuilding: true,
      builtYear: '1865–1867',
      builtBy: 'Architect Johann Garben (commissioned by City of Vienna)',
      builtWhy: 'Built in Italian Renaissance style as a municipal mineral-water spa pavilion (Trinkhalle) for Ringstraße promenaders before becoming a concert hall.',
      wikiQuery: 'Kursalon Hübner',
      story:
        'Built in 1865–1867 in Italian Renaissance style by Johann Garben, the Kursalon originally served mineral spa waters to strolling Ringstraße citizens before becoming a legendary ballroom.',
      interestingFact:
        'Johann Strauss II gave his first promenade concert inside the Kursalon in 1868, turning a health pavilion into Vienna’s home of the waltz.',
    },
  },
  {
    pattern: /flakturm|leitturm|gefechtsturm/i,
    info: {
      kind: 'monument',
      isPublicBuilding: true,
      builtYear: '1944–1945',
      builtBy: 'Architect Friedrich Tamms (Organisation Todt)',
      builtWhy: 'Constructed as reinforced-concrete anti-aircraft defense towers and civilian air-raid shelters during WWII.',
      wikiQuery: 'Wiener Flaktürme',
      story:
        'Rising above Augarten’s Baroque avenues stand two colossal reinforced-concrete WWII anti-aircraft towers erected in 1944–1945.',
      interestingFact:
        'Their 3.5-meter-thick walls proved impossible to demolish safely in the dense city center, so today they house swift nests and stand as silent architectural monuments.',
    },
  },
  {
    pattern: /porzellan|augarten.*palais|schloss augarten/i,
    info: {
      kind: 'museum',
      isPublicBuilding: true,
      builtYear: '1650s–1705 (opened to public 1775 by Joseph II)',
      builtBy: 'Jean Trehet & Isidor Canevale (for Emperor Joseph II)',
      builtWhy: 'Built as an imperial Baroque garden palace and later transformed into Vienna’s porcelain manufactory & public park.',
      wikiQuery: 'Porzellanmanufaktur Augarten',
      story:
        'Founded in 1718 as Europe’s second-oldest porcelain manufactory, Augarten Porcelain still crafts hand-painted tableware inside the Baroque Augarten Palace.',
      interestingFact:
        'Maria Theresa nationalized the workshop in 1744 and granted it the blue Habsburg shield hallmark stamped on every piece today.',
    },
  },
  {
    pattern: /riesenrad|prater/i,
    info: {
      kind: 'sight',
      isPublicBuilding: true,
      builtYear: '1897',
      builtBy: 'English engineer Walter Bassett & Harry Hitchins (Gabor Steiner)',
      builtWhy: 'Erected in the Wurstelprater to celebrate Emperor Franz Joseph I’s 50th Golden Jubilee on the throne.',
      wikiQuery: 'Wiener Riesenrad',
      story:
        'Constructed in 1897 for Emperor Franz Joseph’s Golden Jubilee, the Giant Ferris Wheel anchors Vienna’s Prater parkland—once an imperial hunting ground opened to the public in 1766.',
      interestingFact:
        'Its 15 wooden red gondolas rotate at just 2.7 km/h and starred in classic cinema including "The Third Man" and "The Living Daylights".',
    },
  },
  {
    pattern: /belvedere|arsenal|heeresgeschicht/i,
    info: {
      kind: 'museum',
      isPublicBuilding: true,
      builtYear: '1850–1856',
      builtBy: 'Architects Ludwig Förster & Theophil Hansen',
      builtWhy: 'Built as the centerpiece of the Imperial Arsenal to house Austria’s national military history museum—Vienna’s oldest purpose-built museum.',
      wikiQuery: 'Heeresgeschichtliches Museum',
      story:
        'Framing Schweizer Garten’s southern border, the Arsenal complex houses Vienna’s oldest purpose-built museum building (1856) in striking Moorish-Byzantine brick.',
      interestingFact:
        'Its grand Hall of Fame showcases historic Habsburg architecture alongside artifacts spanning four centuries of Central European history.',
    },
  },
  {
    pattern: /universität für musik|musik.*wien/i,
    info: {
      kind: 'institution',
      isPublicBuilding: true,
      builtYear: '1850s–1910s (historic campus buildings)',
      builtBy: 'Imperial & Municipal Architects',
      builtWhy: 'Established as Vienna’s leading conservatory and public university for music and performing arts.',
      wikiQuery: 'Universität für Musik und darstellende Kunst Wien',
      story:
        'Adjacent to Stadtpark, mdw is one of the world’s premier universities for music and performing arts, educating conductors, composers, and orchestra musicians.',
      interestingFact:
        'Graduates include Gustav Mahler, Herbert von Karajan, Claudio Abbado, and countless members of the Vienna Philharmonic.',
    },
  },
  {
    pattern: /herz-maria-kirche|unbeflecktes herz mariä/i,
    info: {
      kind: 'institution',
      isPublicBuilding: true,
      builtYear: '1946–1949',
      builtBy: 'Claretian Fathers & Post-war Vienna Parish Community',
      builtWhy: 'Built directly after WWII as a neighborhood parish church beside Auer-Welsbach-Park.',
      wikiQuery: 'Herz-Maria-Kirche (Wien)',
      story:
        'Situated along Winckelmannstraße beside Auer-Welsbach-Park, this post-war parish church became a spiritual and community anchor for the 15th district.',
      interestingFact:
        'Its clean post-war lines contrast with the nearby 1918 Secession facade of the Technisches Museum.',
    },
  },
];

function matchCuratedStory(name: string): CuratedStory | null {
  for (const entry of CURATED_LANDMARK_STORIES) {
    if (entry.pattern.test(name)) return entry.info;
  }
  return null;
}

function stripHtml(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, ' · ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function describeUsage(nutzung: string, bautyp: string): string {
  const cleanUse = nutzung && !/keine angabe/i.test(nutzung) ? nutzung : '';
  const cleanType = bautyp && !/keine angabe/i.test(bautyp) ? bautyp : '';
  if (cleanUse && cleanType) return `${cleanUse} (${cleanType})`;
  return cleanUse || cleanType || 'Civic & Architectural Landmark';
}

function buildParkLandmarks(opts: {
  parkName: string;
  originLon: number;
  originLat: number;
  museumFeatures: any[];
  sightFeatures: any[];
  artworkFeatures: any[];
  kulturWikiFeatures: any[];
  buildingInfoFeatures: any[];
  burgSchlossFeatures: any[];
}): ParkLandmark[] {
  const rawList: ParkLandmark[] = [];

  // Index GEBAEUDEINFOOGD records for cross-referencing real BAUJAHR / ARCHITEKT / L_NUTZUNG
  const buildingRecords: Array<{
    x: number;
    z: number;
    lon: number;
    lat: number;
    name: string;
    address: string;
    year: string;
    architect: string;
    usage: string;
    bautyp: string;
  }> = [];

  for (const f of opts.buildingInfoFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const { x, z } = projectToLocal(lon, lat, opts.originLon, opts.originLat);
    const street = p.STRNAML ? `${p.STRNAML}${p.VONN ? ` ${p.VONN}` : ''}` : '';
    const bez = p.BEZ ? `${Number(p.BEZ)}., ` : '';
    buildingRecords.push({
      x,
      z,
      lon,
      lat,
      name: p.HA_NAME ? String(p.HA_NAME).replace(/"/g, '').trim() : '',
      address: `${bez}${street}`.trim(),
      year: p.BAUJAHR ? String(p.BAUJAHR) : p.L_BAUJ ? String(p.L_BAUJ) : '',
      architect: p.ARCHITEKT ? String(p.ARCHITEKT).trim() : '',
      usage: p.L_NUTZUNG ? String(p.L_NUTZUNG).trim() : '',
      bautyp: p.L_BAUTYP ? String(p.L_BAUTYP).trim() : '',
    });
  }

  const findBuildingMeta = (x: number, z: number) => {
    let best: (typeof buildingRecords)[number] | null = null;
    let bestD = 32;
    for (const rec of buildingRecords) {
      const d = Math.hypot(rec.x - x, rec.z - z);
      if (d < bestD && (rec.year || rec.architect || rec.name)) {
        bestD = d;
        best = rec;
      }
    }
    return best;
  };

  // 1. Official Museums (MUSEUMOGD)
  for (const f of opts.museumFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const name = String(p.NAME || p.BEZEICHNUNG || 'Museum').trim();
    if (!name) continue;
    const curated = matchCuratedStory(name);
    const { x, z } = projectToLocal(lon, lat, opts.originLon, opts.originLat);
    const bMeta = findBuildingMeta(x, z);
    const isTechMuseum = /technisches museum/i.test(name);
    const addr = String(
      p.ADRESSE ||
        bMeta?.address ||
        (isTechMuseum ? 'Mariahilfer Straße 212, 1140 Wien' : '')
    );
    rawList.push({
      id: `museum-${f.id || p.OBJECTID || rawList.length}`,
      name,
      kind: curated?.kind ?? 'museum',
      isPublicBuilding: true,
      categoryLabel: 'Public Museum & Cultural Building',
      address: addr,
      yearText: curated?.builtYear || bMeta?.year || undefined,
      builtYear: curated?.builtYear || bMeta?.year || 'Cataloged Municipal Heritage',
      builtBy: curated?.builtBy || bMeta?.architect || 'City of Vienna / Cultural Foundation',
      builtWhy:
        curated?.builtWhy ||
        describeUsage(bMeta?.usage || 'Public Museum & Exhibition Hall', bMeta?.bautyp || ''),
      story:
        curated?.story ??
        `${name} is an official Viennese public museum & cultural building located along ${
          addr || 'this park perimeter'
        }.`,
      interestingFact:
        curated?.interestingFact ??
        'Cataloged in the City of Vienna’s cultural registry (MUSEUMOGD) — explore its historical collection right beside the park.',
      wikiQuery: curated?.wikiQuery ?? name,
      website: p.WEITERE_INF ? String(p.WEITERE_INF) : undefined,
      lon,
      lat,
      x,
      z,
    });
  }

  // 2. Official Sights (SEHENSWUERDIGOGD)
  for (const f of opts.sightFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const name = String(p.NAME || 'Vienna Sight').trim();
    if (!name) continue;
    const curated = matchCuratedStory(name);
    const { x, z } = projectToLocal(lon, lat, opts.originLon, opts.originLat);
    const bMeta = findBuildingMeta(x, z);
    rawList.push({
      id: `sight-${f.id || p.OBJECTID || rawList.length}`,
      name,
      kind: curated?.kind ?? 'sight',
      isPublicBuilding: curated?.isPublicBuilding ?? Boolean(bMeta),
      categoryLabel: 'Historic Public Sight',
      address: String(p.ADRESSE || bMeta?.address || ''),
      yearText: curated?.builtYear || bMeta?.year || undefined,
      builtYear: curated?.builtYear || bMeta?.year || 'Historic Vienna Monument',
      builtBy: curated?.builtBy || bMeta?.architect || 'Imperial / Municipal Patronage',
      builtWhy:
        curated?.builtWhy ||
        describeUsage(bMeta?.usage || 'Public Heritage & Civic Landmark', bMeta?.bautyp || ''),
      story:
        curated?.story ??
        `${name} is a landmark attraction recognized in Vienna’s official heritage guide.`,
      interestingFact:
        curated?.interestingFact ??
        'A notable cultural highlight within walking distance of the park’s greenways.',
      wikiQuery: curated?.wikiQuery ?? name,
      thumbnailUrl: p.THUMBNAIL ? String(p.THUMBNAIL) : undefined,
      website: p.WEITERE_INF ? String(p.WEITERE_INF) : undefined,
      lon,
      lat,
      x,
      z,
    });
  }

  // 3. Historic Castles / Palaces (BURGSCHLOSSOGD)
  for (const f of opts.burgSchlossFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const name = String(p.NAME || '').trim();
    if (!name) continue;
    const curated = matchCuratedStory(name);
    const { x, z } = projectToLocal(lon, lat, opts.originLon, opts.originLat);
    const desc = stripHtml(String(p.BESCHREIBUNG || ''));
    rawList.push({
      id: `palace-${f.id || p.OBJECTID || rawList.length}`,
      name,
      kind: 'sight',
      isPublicBuilding: true,
      categoryLabel: String(p.KATEGORIE || 'Historic Palace / Manor'),
      address: opts.parkName,
      builtYear: curated?.builtYear || 'Medieval / Baroque Heritage',
      builtBy: curated?.builtBy || 'Historic Nobility / Imperial Court',
      builtWhy: curated?.builtWhy || String(p.KATEGORIE || 'Historic Residence & Estate'),
      story: curated?.story ?? (desc || `${name} is a documented historic palace/estate site.`),
      interestingFact:
        curated?.interestingFact ??
        'Cataloged in Vienna’s Burg- und Schlossdatenbank (BURGSCHLOSSOGD).',
      wikiQuery: curated?.wikiQuery ?? name,
      lon,
      lat,
      x,
      z,
    });
  }

  // 4. Historic Architectural Works & Public Organisations (KULTURWIKIOGD)
  for (const f of opts.kulturWikiFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const kat = String(p.KATEGORIE_TXT || '').toLowerCase();
    if (kat !== 'bauwerke' && kat !== 'organisationen') continue;
    const name = String(p.SEITENNAME || '').trim();
    if (!name || /parkbank|stiege|nsdap|lager /i.test(name)) continue;
    const curated = matchCuratedStory(name);
    const { x, z } = projectToLocal(lon, lat, opts.originLon, opts.originLat);
    const bMeta = findBuildingMeta(x, z);
    const art = String(
      p.ART_DES_BAUWERKS || p.ART_DER_ORGANISATION || 'Public Institution / Building'
    );
    const yearText = curated?.builtYear || (p.DATUM_VON ? String(p.DATUM_VON) : bMeta?.year || undefined);
    const namedAfter = p.BENANNT_NACH ? String(p.BENANNT_NACH) : '';
    const persons = p.PROMINENTE_PERSONEN ? String(p.PROMINENTE_PERSONEN).split(',').slice(0, 3).join(', ') : '';

    rawList.push({
      id: `wiki-${f.id || p.OBJECTID || rawList.length}`,
      name,
      kind:
        curated?.kind ??
        (/museum|schule|halle|theater|pavillon|kirche|universität|kindergarten|hof/i.test(name + art)
          ? 'institution'
          : 'monument'),
      isPublicBuilding: true,
      categoryLabel: `Public Building · ${art}`,
      address: String(p.ADRESSE || bMeta?.address || ''),
      yearText,
      builtYear: yearText || 'Cataloged Vienna Building',
      builtBy:
        curated?.builtBy ||
        bMeta?.architect ||
        (namedAfter ? `Named after ${namedAfter}` : 'Vienna Municipal / Architectural Registry'),
      builtWhy:
        curated?.builtWhy ||
        (bMeta?.usage && !/keine angabe/i.test(bMeta.usage)
          ? describeUsage(bMeta.usage, bMeta.bautyp)
          : `${art} documented in the Wien Geschichte Wiki${persons ? ` (associated with ${persons})` : ''}`),
      story:
        curated?.story ??
        `${name} is a documented Viennese ${art.toLowerCase()}${
          yearText ? ` dating from ${yearText}` : ''
        }.`,
      interestingFact:
        curated?.interestingFact ??
        (persons
          ? `Notable figures associated with this building: ${persons}.`
          : namedAfter
          ? `Named in honor of ${namedAfter}. Documented in the Wien Geschichte Wiki.`
          : 'Documented in the City of Vienna’s historical architecture registry (Wien Geschichte Wiki).'),
      wikiQuery: curated?.wikiQuery ?? name,
      website: p.WEBLINK1 ? String(p.WEBLINK1) : undefined,
      lon,
      lat,
      x,
      z,
    });
  }

  // 5. Notable Named / Architect-Signed Public & Historic Buildings (GEBAEUDEINFOOGD)
  for (const rec of buildingRecords) {
    if (!rec.name && !/öffentlich|amt|schule|kultur|museum|kirche|spital/i.test(rec.usage)) {
      continue;
    }
    const displayName = rec.name || `${rec.address} (${rec.usage})`;
    const curated = matchCuratedStory(displayName);
    rawList.push({
      id: `geb-${rec.address}-${displayName}`,
      name: displayName,
      kind: curated?.kind ?? 'institution',
      isPublicBuilding: true,
      categoryLabel: 'Historic Building (MA 19 Architecture Registry)',
      address: rec.address,
      yearText: rec.year || undefined,
      builtYear: curated?.builtYear || rec.year || 'Historic Gründerzeit / Modern',
      builtBy: curated?.builtBy || rec.architect || 'Viennese Municipal / Private Builders',
      builtWhy: curated?.builtWhy || describeUsage(rec.usage, rec.bautyp),
      story:
        curated?.story ??
        `${displayName} at ${rec.address || 'park perimeter'} was built${
          rec.year ? ` in ${rec.year}` : ''
        }${rec.architect ? ` by architect ${rec.architect}` : ''}.`,
      interestingFact:
        curated?.interestingFact ??
        `Building typology: ${describeUsage(rec.usage, rec.bautyp)} (Vienna Cultural Heritage Inventory).`,
      wikiQuery: curated?.wikiQuery ?? displayName,
      lon: rec.lon,
      lat: rec.lat,
      x: rec.x,
      z: rec.z,
    });
  }

  // 6. Public Monuments & Sculptures (KUNSTWERKOGD)
  for (const f of opts.artworkFeatures) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const p = f.properties || {};
    const name = String(p.OBJEKTTITEL || '').trim();
    if (!name || /brunnen/i.test(name)) continue;
    const curated = matchCuratedStory(name);
    const artist = p.KUENSTLER ? String(p.KUENSTLER).trim() : '';
    const era = p.ENTSTEHUNG ? String(p.ENTSTEHUNG).trim() : '';
    const desc = stripHtml(String(p.BESCHREIBUNG || ''));
    const hist = stripHtml(String(p.GESCHICHTE || ''));
    const { x, z } = projectToLocal(lon, lat, opts.originLon, opts.originLat);

    rawList.push({
      id: `artwork-${f.id || p.OBJECTID || rawList.length}`,
      name,
      kind: curated?.kind ?? 'monument',
      isPublicBuilding: curated?.isPublicBuilding ?? false,
      categoryLabel: String(p.TYP || 'Park Monument & Sculpture'),
      address: String(p.STANDORT || p.STRASSE || opts.parkName),
      yearText: curated?.builtYear || era || undefined,
      builtYear: curated?.builtYear || era || 'Public Art Registry',
      builtBy: curated?.builtBy || artist || 'Vienna Public Art Commission',
      builtWhy: curated?.builtWhy || hist || `${p.TYP || 'Public monument'} installed in ${opts.parkName}.`,
      story:
        curated?.story ??
        (desc ||
          `${name}${artist ? ` by ${artist}` : ''} stands in public green space along ${
            p.STRASSE || opts.parkName
          }.`),
      interestingFact:
        curated?.interestingFact ??
        (hist ||
          `${artist ? `Sculptor / Designer: ${artist}. ` : ''}${
            era ? `Created: ${era}.` : 'Part of Vienna’s public art collection.'
          }`),
      wikiQuery: curated?.wikiQuery ?? name,
      lon,
      lat,
      x,
      z,
    });
  }

  // Park-specific heritage anchors in Auer-Welsbach-Park
  if (/auer-welsbach/i.test(opts.parkName)) {
    const { x, z } = projectToLocal(16.3204, 48.1886, opts.originLon, opts.originLat);
    rawList.push({
      id: 'curated-auer-welsbach-park',
      name: 'Auer-Welsbach-Park · Carl Auer v. Welsbach',
      kind: 'monument',
      categoryLabel: 'Historic Park & Inventor Heritage',
      address: '15., Winckelmannstraße / Mariahilfer Straße',
      yearText: '1890',
      builtYear: '1890 (dedicated 1892)',
      builtBy: 'City of Vienna Garden Office (Stadtgartenamt)',
      builtWhy: 'Created on former Schönbrunn meadowlands as a public Kaiser-Franz-Joseph recreation park, later honoring Austrian inventor Carl Auer von Welsbach.',
      story:
        'Laid out in 1890 as a Kaiser-Franz-Joseph-Park opposite Schönbrunn, these grounds honor chemist Carl Auer von Welsbach—one of Austria’s greatest inventors.',
      interestingFact:
        'Right south across Linke Wienzeile lies Schloß Schönbrunn, while Technisches Museum Wien towers along the northern avenue—connect nature, chemistry, and engineering in one walk!',
      wikiQuery: 'Auer-Welsbach-Park',
      lon: 16.3204,
      lat: 48.1886,
      x,
      z,
    });

    const sbCoords = projectToLocal(16.3168, 48.1856, opts.originLon, opts.originLat);
    rawList.push({
      id: 'curated-schoenbrunn-vista',
      name: 'Schloß Schönbrunn (Parkblick)',
      kind: 'sight',
      isPublicBuilding: true,
      categoryLabel: 'Imperial Heritage Palace',
      address: '13., Schönbrunner Schloßstraße 47',
      yearText: '1696–1749',
      builtYear: '1696–1749',
      builtBy: 'Johann Bernhard Fischer von Erlach & Nikolaus Pacassi',
      builtWhy: 'Built as the Habsburg imperial summer residence and formal gardens—now a UNESCO World Heritage landmark.',
      story:
        'Standing at the southern lawns of Auer-Welsbach-Park, you look directly toward the grand imperial approach of Schloß Schönbrunn across the Wien River valley.',
      interestingFact:
        'Maria Theresa transformed Schönbrunn into the Habsburg summer court, and its Baroque axes still align straight toward the surrounding 14th & 15th district parklands.',
      wikiQuery: 'Schloss Schönbrunn',
      lon: 16.3168,
      lat: 48.1856,
      x: sbCoords.x,
      z: sbCoords.z,
    });

    if (!rawList.some((lm) => /technisches museum/i.test(lm.name))) {
      const tmCoords = projectToLocal(16.3177, 48.1905, opts.originLon, opts.originLat);
      rawList.push({
        id: 'curated-technisches-museum',
        name: 'Technisches Museum Wien',
        kind: 'museum',
        isPublicBuilding: true,
        categoryLabel: 'Public Museum & Cultural Building',
        address: 'Mariahilfer Straße 212, 1140 Wien',
        yearText: '1909–1918',
        builtYear: '1909–1918 (opened 1918)',
        builtBy: 'Architekt Hans Schneider',
        builtWhy:
          'Built as a national museum to celebrate Austria-Hungary’s industrial, scientific, and engineering milestones.',
        story:
          'Opened in 1918 right along Auer-Welsbach-Park’s northern edge at Mariahilfer Straße 212, Vienna’s Museum of Technology occupies a grand Secession-era exhibition hall.',
        interestingFact:
          'Inside stand working steam locomotives, early Austrian aviation pioneers, historic musical automatons, and a full-scale walkable coal mine replica.',
        wikiQuery: 'Technisches Museum Wien',
        lon: 16.3177,
        lat: 48.1905,
        x: tmCoords.x,
        z: tmCoords.z,
      });
    }
  }

  // Deduplicate landmarks within 38 meters (preferring museums/sights/public institutions)
  const priority: Record<LandmarkKind, number> = {
    museum: 4,
    sight: 3,
    institution: 2,
    monument: 1,
  };
  rawList.sort((a, b) => priority[b.kind] - priority[a.kind]);

  const deduped: ParkLandmark[] = [];
  for (const lm of rawList) {
    const duplicate = deduped.some((existing) => {
      const dist = Math.hypot(existing.x - lm.x, existing.z - lm.z);
      const sameName =
        existing.name.toLowerCase().includes(lm.name.toLowerCase()) ||
        lm.name.toLowerCase().includes(existing.name.toLowerCase());
      return dist < 36 || (sameName && dist < 120);
    });
    if (!duplicate) {
      deduped.push(lm);
    }
    if (deduped.length >= 20) break;
  }

  return deduped;
}

