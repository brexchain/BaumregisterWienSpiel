import React from 'react';
import { EDIBILITY_META } from '../data/botanicalKnowledge';
import { ViennaTree } from '../types/vienna';

type LeafShapeKind =
  | 'palmate-maple'
  | 'palmate-compound'
  | 'heart-tilia'
  | 'oak-lobed'
  | 'ginkgo-fan'
  | 'beech-wavy'
  | 'birch-serrate'
  | 'elm-asym'
  | 'pinnate-compound'
  | 'mulberry-lobed'
  | 'willow-lance'
  | 'poplar-deltoid'
  | 'fruit-oval'
  | 'taxus-toxic'
  | 'pine-fascicle'
  | 'spruce-needle';

interface LeafSpec {
  shape: LeafShapeKind;
  leafType: string;
  marginText: string;
  veinText: string;
  featureNote: string;
  fruitKind:
    | 'none'
    | 'samara'
    | 'acorn'
    | 'red-berry'
    | 'purple-berry'
    | 'chestnut-spiky'
    | 'cone'
    | 'blossom'
    | 'apple'
    | 'pear'
    | 'cherry'
    | 'plum'
    | 'apricot'
    | 'hazelnut'
    | 'walnut';
}

export function getLeafSpec(tree: ViennaTree): LeafSpec {
  const g = tree.genus.toLowerCase();
  const full = `${tree.rawSpecies} ${tree.latinName}`.toLowerCase();

  if (g === 'taxus') {
    return {
      shape: 'taxus-toxic',
      leafType: 'Flat 2-ranked needles',
      marginText: 'Soft pointed tip (NO white bands underneath)',
      veinText: 'Distinct raised upper midrib, yellow-green underside',
      featureNote: 'Red cup-shaped fleshy aril around DEADLY black seed',
      fruitKind: 'red-berry',
    };
  }
  if (g === 'pinus') {
    const bundle = full.includes('cembra') || full.includes('strobus') ? '5 needles per bundle' : '2–3 needles per bundle';
    return {
      shape: 'pine-fascicle',
      leafType: `Fascicled needles (${bundle})`,
      marginText: 'Long flexible needles wrapped in basal sheath',
      veinText: 'Resinous central vascular strand',
      featureNote: 'Woody diamond-scaled pine cone',
      fruitKind: 'cone',
    };
  }
  if (g === 'picea' || g === 'abies' || g === 'larix' || g === 'pseudotsuga' || g === 'tsuga') {
    return {
      shape: 'spruce-needle',
      leafType: g === 'larix' ? 'Deciduous rosette tufts' : 'Spirally set evergreen needles',
      marginText: g === 'abies' ? 'Flat notched tip + 2 white bands below' : 'Stiff sharp needle on tiny woody peg',
      veinText: 'Single central vein',
      featureNote: g === 'picea' ? 'Hanging papery brown cone' : 'Upright or tufted cone',
      fruitKind: 'cone',
    };
  }
  if (g === 'ginkgo') {
    return {
      shape: 'ginkgo-fan',
      leafType: 'Bilobed fan leaf',
      marginText: 'Wavy upper rim with central notch',
      veinText: 'Dichotomous radiating fan veins (NO midrib)',
      featureNote: 'Turns brilliant butter-gold in autumn',
      fruitKind: 'none',
    };
  }
  if (g === 'aesculus') {
    return {
      shape: 'palmate-compound',
      leafType: 'Palmately compound (5–7 leaflets)',
      marginText: 'Doubly toothed broad obovate leaflets',
      veinText: 'Palmate cluster radiating from long petiole',
      featureNote: 'Spiky green capsule holding toxic glossy chestnut',
      fruitKind: 'chestnut-spiky',
    };
  }
  if (g === 'acer' || g === 'platanus' || g === 'liquidambar') {
    return {
      shape: 'palmate-maple',
      leafType: g === 'platanus' ? 'Alternate 3–5 lobed palmate' : 'Opposite 5-lobed palmate',
      marginText: g === 'acer' ? 'Pointed lobes with U/V sinuses' : 'Sharply toothed broad central lobe',
      veinText: '5 primary veins fanning from leaf base',
      featureNote: g === 'acer' ? 'Twin-winged "helicopter" samara' : 'Hanging round prickly seed ball',
      fruitKind: 'samara',
    };
  }
  if (g === 'quercus') {
    return {
      shape: 'oak-lobed',
      leafType: 'Simple deeply lobed leaf',
      marginText: '4–7 rounded wavy lobes per side',
      veinText: 'Strong midrib with branches to each lobe',
      featureNote: 'Acorn nut seated in scaly cupule',
      fruitKind: 'acorn',
    };
  }
  if (g === 'tilia') {
    return {
      shape: 'heart-tilia',
      leafType: 'Asymmetric heart (cordate)',
      marginText: 'Finely serrated margin, lopsided base',
      veinText: 'Tufts of tiny hairs in vein axils below',
      featureNote: 'Fragrant blossoms dangling from ribbon bract',
      fruitKind: 'blossom',
    };
  }
  if (g === 'fagus') {
    return {
      shape: 'beech-wavy',
      leafType: 'Simple elliptic leaf',
      marginText: 'Wavy (undulate) silky-fringed edge',
      veinText: '5–9 straight parallel ribs per side',
      featureNote: 'Bristly husk enclosing triangular beechnuts',
      fruitKind: 'none',
    };
  }
  if (g === 'betula' || g === 'carpinus' || g === 'alnus') {
    return {
      shape: 'birch-serrate',
      leafType: 'Simple ovate / triangular leaf',
      marginText: 'Crisply doubly serrated (saw-toothed)',
      veinText: g === 'carpinus' ? 'Deeply pleated parallel side veins' : 'Straight teeth-ending side veins',
      featureNote: 'Hanging catkins or papery winged nutlets',
      fruitKind: 'none',
    };
  }
  if (g === 'ulmus' || g === 'celtis') {
    return {
      shape: 'elm-asym',
      leafType: 'Rough asymmetrical leaf',
      marginText: 'Doubly toothed, starkly uneven base',
      veinText: 'Prominent feather ribs, sandpaper texture',
      featureNote: g === 'celtis' ? 'Sweet small dark-purple hackberries' : 'Papery round notched samara disc',
      fruitKind: g === 'celtis' ? 'purple-berry' : 'none',
    };
  }
  if (
    g === 'fraxinus' ||
    g === 'robinia' ||
    g === 'gleditsia' ||
    g === 'juglans' ||
    g === 'sorbus' ||
    g === 'sambucus' ||
    g === 'ailanthus' ||
    g === 'sophora' ||
    g === 'styphnolobium' ||
    g === 'koelreuteria' ||
    g === 'laburnum'
  ) {
    return {
      shape: 'pinnate-compound',
      leafType: g === 'laburnum' ? '3-leaflet clover leaf' : 'Pinnate compound (7–19 leaflets)',
      marginText:
        g === 'sorbus' || g === 'sambucus'
          ? 'Serrated oval leaflets'
          : g === 'robinia' || g === 'sophora'
          ? 'Smooth rounded oval leaflets'
          : 'Tapered opposite leaflets',
      veinText: 'Central rachis stalk carrying paired leaflets',
      featureNote:
        g === 'sorbus'
          ? 'Bright orange-red berry clusters'
          : g === 'sambucus'
          ? 'Flat umbels of dark purple-black berries'
          : 'Compound clusters or hanging pods',
      fruitKind:
        g === 'sorbus'
          ? 'red-berry'
          : g === 'sambucus'
          ? 'purple-berry'
          : g === 'robinia'
          ? 'blossom'
          : 'none',
    };
  }
  if (g === 'morus') {
    return {
      shape: 'mulberry-lobed',
      leafType: 'Variable lobed / mitten leaf',
      marginText: 'Coarsely toothed glossy lobes & heart leaves on same twig',
      veinText: '3 bold basal veins, milky sap in stem',
      featureNote: 'Sweet blackberry-like mulberry fruit',
      fruitKind: 'purple-berry',
    };
  }
  if (g === 'salix') {
    return {
      shape: 'willow-lance',
      leafType: 'Long narrow lance leaf',
      marginText: 'Finely toothed slender ribbon blade',
      veinText: 'Pale silvery-green underside',
      featureNote: 'Slender drooping golden-green twigs',
      fruitKind: 'none',
    };
  }
  if (g === 'populus') {
    return {
      shape: 'poplar-deltoid',
      leafType: 'Triangular / diamond leaf',
      marginText: 'Rounded crenate teeth on flat stem',
      veinText: 'Flattened petiole makes leaf quiver in wind',
      featureNote: 'Cottony white summer seed tufts',
      fruitKind: 'none',
    };
  }
  if (g === 'cornus') {
    return {
      shape: 'fruit-oval',
      leafType: 'Simple opposite oval leaf',
      marginText: 'Smooth untoothed wavy margin',
      veinText: 'Unmistakable curving ARCUATE veins meeting tip',
      featureNote: 'Tart ruby-red oval Cornelian cherries',
      fruitKind: 'red-berry',
    };
  }
  if (g === 'malus') {
    return {
      shape: 'fruit-oval',
      leafType: 'Simple soft-hairy oval leaf',
      marginText: 'Finely rounded teeth (crenate-serrate)',
      veinText: 'Soft matte underside with curved lateral veins',
      featureNote: 'Edible red-gold apples & crabapples in late summer',
      fruitKind: 'apple',
    };
  }
  if (g === 'pyrus') {
    return {
      shape: 'fruit-oval',
      leafType: 'Glossy dark-green oval leaf',
      marginText: 'Very fine shallow teeth along glossy rim',
      veinText: 'Polished upper leaf surface, long slender stem',
      featureNote: 'Edible aromatic teardrop pears hanging on spurs',
      fruitKind: 'pear',
    };
  }
  if (g === 'corylus') {
    return {
      shape: 'birch-serrate',
      leafType: 'Broad heart-round doubly toothed leaf',
      marginText: 'Doubly serrated with pointed tip & downy feel',
      veinText: 'Prominent feathery ribs curving cleanly to rim',
      featureNote: 'Sweet edible hazelnuts in bristly fringed husks',
      fruitKind: 'hazelnut',
    };
  }
  if (g === 'prunus' && !full.includes('laurocerasus') && !full.includes('padus')) {
    const fv = tree.botanical.fruitVisual;
    const isApricot = fv === 'apricot' || tree.botanical.accentKind === 'apricots';
    const isPlum = fv === 'plum' || tree.botanical.accentKind === 'plums';
    const isCherry = fv === 'cherry' || tree.botanical.accentKind === 'cherries';
    return {
      shape: 'fruit-oval',
      leafType: isApricot
        ? 'Broad heart-round apricot leaf'
        : isPlum
        ? 'Matte wrinkled oval plum leaf'
        : 'Elliptic serrated cherry leaf',
      marginText: isApricot
        ? 'Reddish leaf stem (petiole) with rounded teeth'
        : 'Regularly toothed + 2 tiny red nectar glands on petiole',
      veinText: 'Crisp parallel pinnate ribs slightly sunken above',
      featureNote: isApricot
        ? 'Velvety golden-orange apricots (Marillen) with warm red blush'
        : isPlum
        ? 'Dusty purple/yellow plums & mirabelles (Zwetschke / Mirabelle)'
        : isCherry
        ? 'Edible twin ruby cherries on long slender stems'
        : 'Fragrant pink-white spring blossom clusters',
      fruitKind: isApricot
        ? 'apricot'
        : isPlum
        ? 'plum'
        : isCherry
        ? 'cherry'
        : 'blossom',
    };
  }
  if (g === 'juglans') {
    return {
      shape: 'pinnate-compound',
      leafType: 'Large 7–9 leaflet aromatic compound leaf',
      marginText: 'Smooth (untoothed) wavy leaflet margins',
      veinText: 'Bold central rachis with spicy walnut aroma',
      featureNote: 'Edible ridged walnut enclosed in round green husk',
      fruitKind: 'walnut',
    };
  }
  const fv = tree.botanical.fruitVisual;
  const derivedFruit: LeafSpec['fruitKind'] =
    fv === 'apple'
      ? 'apple'
      : fv === 'pear'
      ? 'pear'
      : fv === 'cherry'
      ? 'cherry'
      : fv === 'plum'
      ? 'plum'
      : fv === 'apricot'
      ? 'apricot'
      : fv === 'walnut'
      ? 'walnut'
      : fv === 'hazelnut'
      ? 'hazelnut'
      : fv === 'cone'
      ? 'cone'
      : fv === 'berry'
      ? tree.botanical.accentKind === 'purple-berries'
        ? 'purple-berry'
        : 'red-berry'
      : fv === 'blossom'
      ? 'blossom'
      : tree.botanical.accentKind === 'red-berries'
      ? 'red-berry'
      : tree.botanical.accentKind === 'purple-berries'
      ? 'purple-berry'
      : tree.botanical.accentKind === 'pink-blossoms' || tree.botanical.accentKind === 'cream-blossoms'
      ? 'blossom'
      : 'none';

  return {
    shape:
      tree.botanical.leafShape === 'compound'
        ? 'pinnate-compound'
        : tree.botanical.leafShape === 'willow'
        ? 'willow-lance'
        : tree.botanical.leafShape === 'heart'
        ? 'heart-tilia'
        : 'fruit-oval',
    leafType:
      tree.botanical.leafShape === 'compound'
        ? 'Compound multi-leaflet leaf'
        : 'Simple oval / elliptic leaf',
    marginText: 'Finely toothed or gently wavy margin',
    veinText: 'Feather-pinnate side veins branching from midrib',
    featureNote:
      tree.botanical.fruitLabel
        ? `${tree.botanical.fruitLabel}${tree.botanical.flavorNote ? ` — ${tree.botanical.flavorNote}` : ''}`
        : tree.botanical.accentKind === 'red-berries'
        ? 'Bright crimson berries / pome fruits'
        : tree.botanical.accentKind === 'purple-berries'
        ? 'Dark purple-black berry clusters'
        : 'Seasonal blossom / fruit clusters',
    fruitKind: derivedFruit,
  };
}

interface LeafDetailIllustrationProps {
  tree: ViennaTree;
  expanded?: boolean;
}

export const LeafDetailIllustration: React.FC<LeafDetailIllustrationProps> = ({
  tree,
  expanded = false,
}) => {
  const spec = getLeafSpec(tree);
  const edColor = EDIBILITY_META[tree.botanical.edibility].color;
  const leafFill = tree.botanical.edibility === 'poisonous' ? '#2c5934' : tree.botanical.foliageHex;

  return (
    <div className="rounded-lg border border-white/12 bg-[#111b15] overflow-hidden">
      <div className="relative bg-[#0c140f] border-b border-white/10">
        {/* Subtle botanical scale grid */}
        <svg
          viewBox="0 0 280 156"
          className={`w-full block ${expanded ? 'h-64' : 'h-36'}`}
          role="img"
          aria-label={`Close-up leaf anatomy of ${tree.germanName}`}
        >
          <defs>
            <pattern id={`grid-${tree.id}`} width="16" height="16" patternUnits="userSpaceOnUse">
              <path
                d="M 16 0 L 0 0 0 16"
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeWidth="0.7"
              />
            </pattern>
            <radialGradient id={`glow-${tree.id}`} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor={edColor} stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0c140f" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="280" height="156" fill={`url(#grid-${tree.id})`} />
          <rect width="280" height="156" fill={`url(#glow-${tree.id})`} />

          {/* Leaf Shape Render */}
          {spec.shape === 'palmate-maple' && (
            <g transform="translate(122, 82)">
              <path d="M 0 38 L 0 64" stroke="#8fb96e" strokeWidth="3.2" strokeLinecap="round" />
              <path
                d="M 0 36 C -16 38 -36 32 -44 18 L -28 16 C -40 4 -54 -10 -50 -20 L -24 -12 L -28 -36 L -12 -22 L 0 -56 L 12 -22 L 28 -36 L 24 -12 L 50 -20 C 54 -10 40 4 28 16 L 44 18 C 36 32 16 38 0 36 Z"
                fill={leafFill}
                stroke="#bef264"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* 5 palmate veins */}
              <path
                d="M 0 35 L 0 -48 M 0 35 L -24 -28 M 0 35 L 24 -28 M 0 35 L -40 12 M 0 35 L 40 12"
                stroke="#d9f99d"
                strokeOpacity="0.7"
                strokeWidth="1.1"
                fill="none"
              />
            </g>
          )}

          {spec.shape === 'palmate-compound' && (
            <g transform="translate(122, 84)">
              <path d="M 0 26 L 0 60" stroke="#7da85c" strokeWidth="3.2" strokeLinecap="round" />
              {[
                { ang: -75, len: 36, w: 12 },
                { ang: -45, len: 50, w: 15 },
                { ang: -20, len: 62, w: 17 },
                { ang: 0, len: 68, w: 19 },
                { ang: 20, len: 62, w: 17 },
                { ang: 45, len: 50, w: 15 },
                { ang: 75, len: 36, w: 12 },
              ].map((lf, idx) => (
                <g key={idx} transform={`translate(0,22) rotate(${lf.ang})`}>
                  <path
                    d={`M 0 0 Q -${lf.w} -${lf.len * 0.65} 0 -${lf.len} Q ${lf.w} -${lf.len * 0.65} 0 0 Z`}
                    fill={leafFill}
                    stroke="#bef264"
                    strokeWidth="1.1"
                  />
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2={-lf.len * 0.9}
                    stroke="#d9f99d"
                    strokeOpacity="0.65"
                    strokeWidth="0.9"
                  />
                </g>
              ))}
            </g>
          )}

          {spec.shape === 'heart-tilia' && (
            <g transform="translate(122, 82)">
              <path d="M 0 36 L 6 60" stroke="#8fb96e" strokeWidth="3" strokeLinecap="round" />
              <path
                d="M 0 34 C -26 42 -48 16 -44 -10 C -40 -30 -16 -42 0 -58 C 18 -40 42 -26 44 -4 C 46 22 22 40 0 34 Z"
                fill={leafFill}
                stroke="#bef264"
                strokeWidth="1.5"
              />
              <path
                d="M 0 34 L 0 -52 M 0 18 L -28 4 M 0 4 L -32 -14 M 0 -14 L -20 -30 M 0 18 L 28 6 M 0 2 L 32 -12 M 0 -16 L 20 -30"
                stroke="#d9f99d"
                strokeOpacity="0.72"
                strokeWidth="1.1"
                fill="none"
              />
            </g>
          )}

          {spec.shape === 'oak-lobed' && (
            <g transform="translate(122, 82)">
              <path d="M 0 42 L 0 64" stroke="#86ab5e" strokeWidth="3.2" strokeLinecap="round" />
              <path
                d="M 0 42 C -12 40 -14 30 -24 28 C -30 26 -24 18 -14 14 C -24 10 -38 8 -38 -2 C -38 -12 -20 -10 -14 -14 C -24 -18 -34 -26 -28 -36 C -22 -44 -10 -34 -8 -40 C -6 -50 0 -58 0 -58 C 0 -58 6 -50 8 -40 C 10 -34 22 -44 28 -36 C 34 -26 24 -18 14 -14 C 20 -10 38 -12 38 -2 C 38 8 24 10 14 14 C 24 18 30 26 24 28 C 14 30 12 40 0 42 Z"
                fill={leafFill}
                stroke="#bef264"
                strokeWidth="1.4"
              />
              <path
                d="M 0 42 L 0 -52 M 0 22 L -20 22 M 0 4 L -30 -2 M 0 -22 L -22 -32 M 0 22 L 20 22 M 0 4 L 30 -2 M 0 -22 L 22 -32"
                stroke="#d9f99d"
                strokeOpacity="0.65"
                strokeWidth="1.1"
                fill="none"
              />
            </g>
          )}

          {spec.shape === 'ginkgo-fan' && (
            <g transform="translate(122, 88)">
              <path d="M 0 18 L 0 54" stroke="#d4af37" strokeWidth="3" strokeLinecap="round" />
              <path
                d="M 0 18 L -48 -18 C -44 -42 -18 -54 -4 -44 L 0 -26 L 4 -44 C 18 -54 44 -42 48 -18 Z"
                fill="#eab308"
                stroke="#fef08a"
                strokeWidth="1.5"
              />
              {[-36, -26, -16, -7, 7, 16, 26, 36].map((xEnd, idx) => (
                <line
                  key={idx}
                  x1="0"
                  y1="16"
                  x2={xEnd}
                  y2={-28 - (idx % 2) * 8}
                  stroke="#fef9c3"
                  strokeOpacity="0.65"
                  strokeWidth="0.95"
                />
              ))}
            </g>
          )}

          {(spec.shape === 'beech-wavy' ||
            spec.shape === 'birch-serrate' ||
            spec.shape === 'elm-asym' ||
            spec.shape === 'fruit-oval' ||
            spec.shape === 'poplar-deltoid') && (
            <g transform="translate(122, 82)">
              <path d="M 0 38 L 0 62" stroke="#8fb96e" strokeWidth="3" strokeLinecap="round" />
              <path
                d={
                  spec.shape === 'poplar-deltoid'
                    ? 'M 0 36 C -30 38 -46 22 -38 2 C -26 -24 -8 -44 0 -58 C 8 -44 26 -24 38 2 C 46 22 30 38 0 36 Z'
                    : spec.shape === 'elm-asym'
                    ? 'M 0 38 C -16 42 -36 22 -34 -6 C -32 -30 -12 -46 0 -58 C 14 -44 36 -26 36 -2 C 36 20 20 30 0 28 Z'
                    : 'M 0 38 C -22 34 -36 14 -34 -10 C -32 -32 -14 -46 0 -58 C 14 -46 32 -32 34 -10 C 36 14 22 34 0 38 Z'
                }
                fill={leafFill}
                stroke="#bef264"
                strokeWidth="1.5"
                strokeDasharray={spec.shape === 'birch-serrate' ? '3,1.5' : undefined}
              />
              <path
                d="M 0 36 L 0 -52 M 0 22 L -24 8 M 0 8 L -28 -8 M 0 -8 L -22 -24 M 0 -24 L -14 -36 M 0 22 L 24 8 M 0 8 L 28 -8 M 0 -8 L 22 -24 M 0 -24 L 14 -36"
                stroke="#d9f99d"
                strokeOpacity="0.72"
                strokeWidth="1.1"
                fill="none"
              />
            </g>
          )}

          {spec.shape === 'pinnate-compound' && (
            <g transform="translate(122, 82)">
              <path d="M 0 -52 L 0 62" stroke="#8ab865" strokeWidth="2.8" strokeLinecap="round" />
              {/* Terminal leaflet */}
              <ellipse cx="0" cy="-48" rx="9" ry="15" fill={leafFill} stroke="#bef264" strokeWidth="1" />
              {/* 4 pairs of side leaflets */}
              {[-26, -6, 14, 34].map((ly, idx) => (
                <g key={idx} transform={`translate(0, ${ly})`}>
                  <ellipse
                    cx="-22"
                    cy="-4"
                    rx="18"
                    ry="7.5"
                    transform="rotate(-20 -22 -4)"
                    fill={leafFill}
                    stroke="#bef264"
                    strokeWidth="1"
                  />
                  <ellipse
                    cx="22"
                    cy="-4"
                    rx="18"
                    ry="7.5"
                    transform="rotate(20 22 -4)"
                    fill={leafFill}
                    stroke="#bef264"
                    strokeWidth="1"
                  />
                </g>
              ))}
            </g>
          )}

          {spec.shape === 'mulberry-lobed' && (
            <g transform="translate(122, 82)">
              <path d="M 0 38 L 0 60" stroke="#8ab865" strokeWidth="3" strokeLinecap="round" />
              <path
                d="M 0 38 C -26 40 -42 18 -34 2 C -26 -4 -20 -4 -22 -14 C -32 -16 -38 -26 -24 -34 C -14 -38 -8 -48 0 -58 C 12 -46 28 -34 34 -16 C 38 -2 32 34 0 38 Z"
                fill={leafFill}
                stroke="#bef264"
                strokeWidth="1.5"
              />
              <path
                d="M 0 36 L 0 -52 M 0 22 L -24 6 M 0 22 L 24 6 M 0 -6 L -20 -22"
                stroke="#d9f99d"
                strokeOpacity="0.7"
                strokeWidth="1.1"
              />
            </g>
          )}

          {spec.shape === 'willow-lance' && (
            <g transform="translate(122, 82)">
              <path d="M 0 46 L 0 64" stroke="#8fb96e" strokeWidth="2.8" strokeLinecap="round" />
              <path
                d="M 0 46 C -14 26 -14 -16 0 -62 C 14 -16 14 26 0 46 Z"
                fill={leafFill}
                stroke="#bef264"
                strokeWidth="1.4"
              />
              <path
                d="M 26 38 C 14 20 14 -14 30 -50 C 38 -16 36 18 26 38 Z"
                fill={leafFill}
                fillOpacity="0.78"
                stroke="#bef264"
                strokeWidth="1.1"
              />
              <line x1="0" y1="44" x2="0" y2="-56" stroke="#ecfccb" strokeWidth="1.2" />
            </g>
          )}

          {spec.shape === 'taxus-toxic' && (
            <g transform="translate(115, 82)">
              {/* Dark brown twig */}
              <path d="M 0 58 L 0 -58" stroke="#7c4a32" strokeWidth="4.2" strokeLinecap="round" />
              {/* Flat 2-ranked comb needles */}
              {[-46, -34, -22, -10, 2, 14, 26, 38].map((ny, idx) => (
                <g key={idx}>
                  <path
                    d={`M -2 ${ny} Q -24 ${ny - 6} -42 ${ny - 12} Q -22 ${ny + 2} -2 ${ny + 4} Z`}
                    fill="#1d4426"
                    stroke="#4ade80"
                    strokeOpacity="0.55"
                    strokeWidth="0.8"
                  />
                  <path
                    d={`M 2 ${ny} Q 24 ${ny - 6} 42 ${ny - 12} Q 22 ${ny + 2} 2 ${ny + 4} Z`}
                    fill="#1d4426"
                    stroke="#4ade80"
                    strokeOpacity="0.55"
                    strokeWidth="0.8"
                  />
                </g>
              ))}
              {/* Signature red aril cup + exposed dark seed */}
              <g transform="translate(22, 16)">
                <circle cx="0" cy="0" r="10.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
                <circle cx="0" cy="-1.5" r="4.5" fill="#1e1b18" />
              </g>
            </g>
          )}

          {spec.shape === 'pine-fascicle' && (
            <g transform="translate(118, 86)">
              {/* Woody twig */}
              <path d="M -26 52 L 10 18" stroke="#784b32" strokeWidth="6" strokeLinecap="round" />
              {/* Sheath */}
              <rect x="-4" y="6" width="12" height="16" rx="3" fill="#a87c4f" />
              {/* Fan of long bundled pine needles */}
              {[-28, -14, 0, 14, 28].map((ang, idx) => (
                <line
                  key={idx}
                  x1="2"
                  y1="8"
                  x2={Math.sin((ang * Math.PI) / 180) * 66}
                  y2={8 - Math.cos((ang * Math.PI) / 180) * 66}
                  stroke="#3b7a48"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}

          {spec.shape === 'spruce-needle' && (
            <g transform="translate(116, 82)">
              <path d="M 0 56 L 0 -54" stroke="#7c4a32" strokeWidth="4.5" strokeLinecap="round" />
              {[-46, -34, -22, -10, 2, 14, 26, 38].map((ny, idx) => (
                <g key={idx}>
                  <line x1="-2" y1={ny} x2="-32" y2={ny - 15} stroke="#2e633b" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="2" y1={ny} x2="32" y2={ny - 15} stroke="#2e633b" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="0" y1={ny} x2={idx % 2 === 0 ? -12 : 12} y2={ny - 24} stroke="#438754" strokeWidth="2" strokeLinecap="round" />
                </g>
              ))}
            </g>
          )}

          {/* Diagnostic Fruit / Seed / Blossom inset at right side */}
          {spec.fruitKind === 'samara' && (
            <g transform="translate(222, 66)">
              <circle cx="-4" cy="0" r="5" fill="#a3be5b" stroke="#bef264" />
              <circle cx="4" cy="0" r="5" fill="#a3be5b" stroke="#bef264" />
              <path d="M -5 0 C -18 10 -32 24 -28 32 C -20 34 -10 14 -3 3 Z" fill="#c2d672" opacity="0.88" />
              <path d="M 5 0 C 18 10 32 24 28 32 C 20 34 10 14 3 3 Z" fill="#c2d672" opacity="0.88" />
              <text x="0" y="52" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Winged Fruit
              </text>
            </g>
          )}
          {spec.fruitKind === 'acorn' && (
            <g transform="translate(224, 68)">
              <ellipse cx="0" cy="8" rx="11" ry="14" fill="#926239" stroke="#d4a373" />
              <path d="M -13 0 C -13 -12 13 -12 13 0 Z" fill="#5c4033" stroke="#8b654a" />
              <line x1="0" y1="-10" x2="0" y2="-16" stroke="#5c4033" strokeWidth="2.5" />
              <text x="0" y="38" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Acorn Cupule
              </text>
            </g>
          )}
          {spec.fruitKind === 'chestnut-spiky' && (
            <g transform="translate(222, 68)">
              <circle cx="0" cy="0" r="16" fill="#4f7c3b" stroke="#a3e635" strokeDasharray="3,2" strokeWidth="3" />
              <circle cx="-5" cy="-2" r="5" fill="#5b3119" />
              <circle cx="5" cy="4" r="5" fill="#7c4223" />
              <text x="0" y="34" textAnchor="middle" fill="#fca5a5" fontSize="9.5">
                Toxic Spiny Husk
              </text>
            </g>
          )}
          {(spec.fruitKind === 'red-berry' || spec.fruitKind === 'purple-berry') && spec.shape !== 'taxus-toxic' && (
            <g transform="translate(222, 68)">
              {[
                [-8, -4],
                [6, -6],
                [-2, 7],
                [10, 8],
                [-11, 10],
              ].map(([bx, by], idx) => (
                <circle
                  key={idx}
                  cx={bx}
                  cy={by}
                  r="6.5"
                  fill={spec.fruitKind === 'red-berry' ? '#dc2626' : '#7e22ce'}
                  stroke="#ffffff"
                  strokeOpacity="0.35"
                />
              ))}
              <text x="0" y="34" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
                Fruit Cluster
              </text>
            </g>
          )}
          {spec.fruitKind === 'cone' && (
            <g transform="translate(222, 68)">
              <ellipse cx="0" cy="4" rx="11" ry="18" fill="#7c4a2d" stroke="#b4784d" strokeDasharray="4,2" />
              <text x="0" y="38" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Conifer Cone
              </text>
            </g>
          )}
          {spec.fruitKind === 'blossom' && (
            <g transform="translate(222, 66)">
              {[0, 72, 144, 216, 288].map((ang) => (
                <circle
                  key={ang}
                  cx={Math.cos((ang * Math.PI) / 180) * 9}
                  cy={Math.sin((ang * Math.PI) / 180) * 9}
                  r="6.5"
                  fill={tree.botanical.accentKind === 'pink-blossoms' ? '#f9a8d4' : '#fef3c7'}
                  opacity="0.92"
                />
              ))}
              <circle cx="0" cy="0" r="4" fill="#f59e0b" />
              <text x="0" y="34" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
                Blossom Detail
              </text>
            </g>
          )}
          {spec.fruitKind === 'apple' && (
            <g transform="translate(222, 70)">
              <path d="M 0 -15 Q 2 -24 6 -26" stroke="#784b32" strokeWidth="2.4" fill="none" />
              <ellipse cx="6" cy="-21" rx="6" ry="3" transform="rotate(-25 6 -21)" fill="#4ade80" />
              <path
                d="M 0 -13 C -13 -16 -20 -4 -16 10 C -13 19 -5 21 0 18 C 5 21 13 19 16 10 C 20 -4 13 -16 0 -13 Z"
                fill="#e11d48"
                stroke="#fda4af"
                strokeWidth="1.1"
              />
              <ellipse cx="-6" cy="-4" rx="3" ry="6" fill="#ffffff" opacity="0.24" />
              <text x="0" y="34" textAnchor="middle" fill="#86efac" fontSize="9.5">
                Edible Apple (Apfel)
              </text>
            </g>
          )}
          {spec.fruitKind === 'pear' && (
            <g transform="translate(222, 72)">
              <path d="M 0 -22 L 2 -30" stroke="#784b32" strokeWidth="2.4" fill="none" />
              <path
                d="M 0 -22 C -6 -22 -8 -12 -11 -4 C -16 6 -13 18 0 18 C 13 18 16 6 11 -4 C 8 -12 6 -22 0 -22 Z"
                fill="#bef264"
                stroke="#65a30d"
                strokeWidth="1.2"
              />
              <ellipse cx="-5" cy="4" rx="3" ry="5.5" fill="#ffffff" opacity="0.28" />
              <text x="0" y="33" textAnchor="middle" fill="#86efac" fontSize="9.5">
                Edible Pear (Birne)
              </text>
            </g>
          )}
          {spec.fruitKind === 'cherry' && (
            <g transform="translate(222, 68)">
              <path d="M 0 -24 L -9 2 M 0 -24 L 10 4" stroke="#65a30d" strokeWidth="1.8" fill="none" />
              <circle cx="-10" cy="6" r="8.5" fill="#be123c" stroke="#fda4af" strokeWidth="1" />
              <circle cx="10" cy="8" r="8.5" fill="#dc2626" stroke="#fda4af" strokeWidth="1" />
              <circle cx="-12.5" cy="3.5" r="2.2" fill="#ffffff" opacity="0.4" />
              <circle cx="7.5" cy="5.5" r="2.2" fill="#ffffff" opacity="0.4" />
              <text x="0" y="34" textAnchor="middle" fill="#86efac" fontSize="9.5">
                Twin Cherries (Kirsche)
              </text>
            </g>
          )}
          {spec.fruitKind === 'hazelnut' && (
            <g transform="translate(222, 68)">
              <path
                d="M -15 2 L -11 -12 L -5 -5 L 0 -15 L 5 -5 L 11 -12 L 15 2 Z"
                fill="#65a30d"
                stroke="#bef264"
                strokeWidth="0.9"
              />
              <ellipse cx="-5" cy="5" rx="7.5" ry="9" fill="#92400e" stroke="#f59e0b" strokeWidth="1" />
              <ellipse cx="6" cy="7" rx="7" ry="8.5" fill="#b45309" stroke="#fcd34d" strokeWidth="1" />
              <text x="0" y="34" textAnchor="middle" fill="#86efac" fontSize="9.5">
                Hazelnuts (Haselnuss)
              </text>
            </g>
          )}
          {spec.fruitKind === 'walnut' && (
            <g transform="translate(222, 68)">
              <circle cx="0" cy="2" r="14" fill="#65a30d" stroke="#bef264" strokeWidth="1.2" />
              <ellipse cx="0" cy="2" rx="8" ry="10" fill="#a16207" stroke="#fde68a" strokeWidth="0.9" />
              <line x1="0" y1="-8" x2="0" y2="12" stroke="#713f12" strokeWidth="1.2" />
              <text x="0" y="34" textAnchor="middle" fill="#86efac" fontSize="9.5">
                Walnut (Walnuss)
              </text>
            </g>
          )}

          {spec.fruitKind === 'plum' && (
            <g transform="translate(222, 68)">
              <path d="M 0 -22 L 3 -29" stroke="#784b32" strokeWidth="2.4" fill="none" />
              <ellipse cx="-6" cy="2" rx="11.5" ry="15" fill="#7e22ce" stroke="#d8b4fe" strokeWidth="1" />
              <ellipse cx="9" cy="6" rx="10" ry="13" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
              <line x1="-6" y1="-11" x2="-6" y2="15" stroke="#581c87" strokeWidth="1.2" opacity="0.6" />
              <text x="0" y="34" textAnchor="middle" fill="#86efac" fontSize="9.5">
                Plum / Mirabelle
              </text>
            </g>
          )}
          {spec.fruitKind === 'apricot' && (
            <g transform="translate(222, 68)">
              <path d="M 0 -20 L 2 -27" stroke="#784b32" strokeWidth="2.2" fill="none" />
              <ellipse cx="6" cy="-22" rx="6" ry="3.2" transform="rotate(-22 6 -22)" fill="#4ade80" />
              <circle cx="0" cy="2" r="15" fill="#fb923c" stroke="#fed7aa" strokeWidth="1.2" />
              <path d="M -3 -10 C 4 -12 12 -4 11 6" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
              <line x1="-2" y1="-12" x2="-2" y2="16" stroke="#c2410c" strokeWidth="1.2" opacity="0.55" />
              <text x="0" y="34" textAnchor="middle" fill="#fed7aa" fontSize="9.5">
                Apricot (Marille)
              </text>
            </g>
          )}

          {/* Bottom-left scale bar */}
          <g transform="translate(12, 140)">
            <line x1="0" y1="0" x2="36" y2="0" stroke="#94a3b8" strokeWidth="1.2" />
            <line x1="0" y1="-3" x2="0" y2="3" stroke="#94a3b8" strokeWidth="1.2" />
            <line x1="36" y1="-3" x2="36" y2="3" stroke="#94a3b8" strokeWidth="1.2" />
            <text x="42" y="3" fill="#94a3b8" fontSize="9" fontFamily="monospace">
              approx. 5 cm
            </text>
          </g>
        </svg>
      </div>

      {/* Instant Sight-Recognition Fruit & Flavor Header */}
      {(tree.botanical.fruitLabel || tree.botanical.flavorNote) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#142219] px-2.5 py-1.5 text-[11px]">
          {tree.botanical.fruitLabel && (
            <span className="font-semibold text-emerald-300">
              {tree.botanical.fruitLabel}
            </span>
          )}
          {tree.botanical.flavorNote && (
            <span className="text-amber-200/95">{tree.botanical.flavorNote}</span>
          )}
        </div>
      )}

      {/* Morphological Anatomy Callouts */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 p-2.5 text-[11px]">
        <div>
          <span className="text-slate-400">Leaf / Needle:</span>{' '}
          <span className="font-medium text-white">{spec.leafType}</span>
        </div>
        <div>
          <span className="text-slate-400">Venation:</span>{' '}
          <span className="font-medium text-emerald-200">{spec.veinText}</span>
        </div>
        <div className="col-span-2">
          <span className="text-slate-400">Margin &amp; Edge:</span>{' '}
          <span className="text-slate-200">{spec.marginText}</span>
        </div>
        <div className="col-span-2">
          <span className="text-slate-400">Fruit / Diagnostic:</span>{' '}
          <span className="text-amber-200">{spec.featureNote}</span>
        </div>
      </div>
    </div>
  );
};
