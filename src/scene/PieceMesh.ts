import * as THREE from 'three';
import type { Piece, PieceType, Team } from '../engine/types';
import type { ProceduralTexturePack } from './textures';

export interface PieceMaterialLibrary {
  playerBody: THREE.MeshStandardMaterial;
  playerBrass: THREE.MeshStandardMaterial;
  playerBronzeDark: THREE.MeshStandardMaterial;
  enemyBody: THREE.MeshPhysicalMaterial;
  enemyTrim: THREE.MeshStandardMaterial;
  armorMetal: THREE.MeshStandardMaterial;
  armorPip: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  selectRingMat: THREE.MeshBasicMaterial;
  aegisRingMat: THREE.MeshBasicMaterial;
  doomedMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createPieceMaterialLibrary(
  textures: ProceduralTexturePack,
): PieceMaterialLibrary {
  // Hand-carved veined warm alabaster-ivory limestone with crisp faceted chiaroscuro shading (Mockup 1!)
  const playerBody = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.ivoryAlbedo,
    bumpMap: textures.ivoryBump,
    bumpScale: 0.012,
    roughness: 0.54,
    metalness: 0.04,
    envMapIntensity: 0.15,
    flatShading: true,
  });

  // Burnished satin antique-bronze inlay rings & crown trim
  const playerBrass = new THREE.MeshStandardMaterial({
    color: 0xb8965a,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 0.78,
    bumpMap: textures.brassBump,
    bumpScale: 0.008,
    flatShading: true,
  });

  // Recessed aged dark bronze for shadow grooves, bridle hardware, and crenellation lining
  const playerBronzeDark = new THREE.MeshStandardMaterial({
    color: 0x705832,
    roughness: 0.42,
    metalness: 0.76,
    envMapIntensity: 0.56,
    flatShading: true,
  });

  // Glossy dark volcanic obsidian glass with glowing razor-thin crimson magma fissures
  const enemyBody = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.obsidianAlbedo,
    bumpMap: textures.basaltBump,
    bumpScale: 0.008,
    emissive: new THREE.Color(0xff4214),
    emissiveMap: textures.obsidianEmissive,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.26,
    clearcoat: 0.76,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.68,
    flatShading: true,
  });

  // Forged dark volcanic iron-bronze collar with smoldering seam
  const enemyTrim = new THREE.MeshStandardMaterial({
    color: 0x281416,
    emissive: new THREE.Color(0xb8220e),
    emissiveIntensity: 0.38,
    roughness: 0.3,
    metalness: 0.68,
    envMapIntensity: 0.58,
    flatShading: true,
  });

  const armorMetal = new THREE.MeshStandardMaterial({
    color: 0x768294,
    roughness: 0.26,
    metalness: 0.86,
    envMapIntensity: 0.68,
    flatShading: true,
  });

  const armorPip = new THREE.MeshStandardMaterial({
    color: 0xffc862,
    emissive: new THREE.Color(0xff7414),
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.6,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.96,
  });

  const selectRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd578,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });

  const aegisRingMat = new THREE.MeshBasicMaterial({
    color: 0x68d8ff,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  const doomedMat = new THREE.MeshStandardMaterial({
    color: 0xbf4630,
    emissive: new THREE.Color(0x9e1c06),
    emissiveIntensity: 0.45,
    roughness: 0.44,
    metalness: 0.2,
    envMapIntensity: 0.22,
    flatShading: true,
  });

  return {
    playerBody,
    playerBrass,
    playerBronzeDark,
    enemyBody,
    enemyTrim,
    armorMetal,
    armorPip,
    contactShadow,
    selectRingMat,
    aegisRingMat,
    doomedMat,
    dispose: () => {
      playerBody.dispose();
      playerBrass.dispose();
      playerBronzeDark.dispose();
      enemyBody.dispose();
      enemyTrim.dispose();
      armorMetal.dispose();
      armorPip.dispose();
      contactShadow.dispose();
      selectRingMat.dispose();
      aegisRingMat.dispose();
      doomedMat.dispose();
    },
  };
}

// 8-sided architectural fluted column lathe profile — creates crisp bold carved stone facets like Mockup 1!
function makeFacetedLathe(pts: ReadonlyArray<[number, number]>, segments = 8): THREE.LatheGeometry {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

// Detailed chiseled architectural Knight horse-head profile with stepped mane & sculpted muzzle
function makeArchitecturalKnightHead(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.20, 0.0);
  shape.lineTo(-0.23, 0.14);
  shape.lineTo(-0.14, 0.30);
  // Sculpted angular jaw, chin tuck & chiseled muzzle
  shape.lineTo(-0.27, 0.29);
  shape.lineTo(-0.36, 0.37);
  shape.lineTo(-0.33, 0.49);
  shape.lineTo(-0.17, 0.68);
  // Sharp pointed ears
  shape.lineTo(-0.05, 0.90);
  shape.lineTo(0.03, 0.77);
  shape.lineTo(0.11, 0.86);
  // Bold stepped jagged mane silhouette
  shape.lineTo(0.24, 0.68);
  shape.lineTo(0.20, 0.61);
  shape.lineTo(0.29, 0.48);
  shape.lineTo(0.24, 0.40);
  shape.lineTo(0.28, 0.25);
  shape.lineTo(0.22, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.064,
    bevelSize: 0.048,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -0.075);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted cheek armor relief plate flanking both sides of the Knight's head
function makeKnightCheekPlate(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.26, 0.36);
  s.lineTo(-0.08, 0.64);
  s.lineTo(0.10, 0.56);
  s.lineTo(0.06, 0.34);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.125);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Crisp thick beveled 3D architectural cross finial for the King
function makeKingCross(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const w = 0.052;
  const arm = 0.15;
  s.moveTo(-w, 0.0);
  s.lineTo(w, 0.0);
  s.lineTo(w, 0.14);
  s.lineTo(arm, 0.14);
  s.lineTo(arm, 0.24);
  s.lineTo(w, 0.24);
  s.lineTo(w, 0.34);
  s.lineTo(-w, 0.34);
  s.lineTo(-w, 0.24);
  s.lineTo(-arm, 0.24);
  s.lineTo(-arm, 0.14);
  s.lineTo(-w, 0.14);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.013,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.034);
  geo.computeVertexNormals();
  return geo;
}

const GEO = {
  shadowDisc: (() => {
    const g = new THREE.CircleGeometry(0.49, 24);
    g.rotateX(-Math.PI / 2);
    return g;
  })(),
  selectRing: (() => {
    const g = new THREE.RingGeometry(0.4, 0.47, 32);
    g.rotateX(-Math.PI / 2);
    return g;
  })(),
  aegisRing: (() => {
    const g = new THREE.TorusGeometry(0.44, 0.025, 10, 28);
    g.rotateX(Math.PI / 2);
    return g;
  })(),

  // PAWN: Octagonal stepped stone plinth + flared collar + geodesic faceted head
  pawnBody: makeFacetedLathe([
    [0.0, 0.0],
    [0.36, 0.0],
    [0.36, 0.065],
    [0.31, 0.115],
    [0.295, 0.165],
    [0.24, 0.22],
    [0.19, 0.38],
    [0.14, 0.56],
    [0.115, 0.65],
    [0.20, 0.69],
    [0.19, 0.73],
    [0.12, 0.76],
  ], 8),
  pawnHead: new THREE.IcosahedronGeometry(0.195, 1),
  pawnBaseRing: new THREE.TorusGeometry(0.325, 0.02, 6, 8),
  pawnMidRing: new THREE.TorusGeometry(0.245, 0.015, 6, 8),
  pawnNeckRing: new THREE.TorusGeometry(0.18, 0.017, 6, 8),

  // ROOK: Fluted octagonal castle tower with vertical buttress ribs, flared cornice & 6 crisp battlements
  rookBody: makeFacetedLathe([
    [0.0, 0.0],
    [0.39, 0.0],
    [0.39, 0.075],
    [0.34, 0.135],
    [0.325, 0.195],
    [0.28, 0.26],
    [0.255, 0.44],
    [0.23, 0.68],
    [0.21, 0.78],
    [0.30, 0.85],
    [0.33, 0.92],
    [0.33, 1.03],
    [0.23, 1.03],
    [0.23, 0.90],
    [0.0, 0.90],
  ], 8),
  rookBaseRing: new THREE.TorusGeometry(0.355, 0.021, 6, 8),
  rookWaistRing: new THREE.TorusGeometry(0.265, 0.016, 6, 8),
  rookCrownRing: new THREE.TorusGeometry(0.295, 0.019, 6, 8),
  rookMerlon: new THREE.BoxGeometry(0.13, 0.16, 0.095),
  rookButtress: new THREE.BoxGeometry(0.065, 0.52, 0.065),
  rookCapWell: new THREE.CylinderGeometry(0.22, 0.22, 0.04, 8),

  // KNIGHT: Stepped pedestal + detailed chiseled horse head + cheek armor + stepped mane plates + collar
  knightPedestal: makeFacetedLathe([
    [0.0, 0.0],
    [0.39, 0.0],
    [0.39, 0.075],
    [0.34, 0.135],
    [0.325, 0.195],
    [0.27, 0.27],
    [0.235, 0.35],
    [0.0, 0.35],
  ], 8),
  knightBaseRing: new THREE.TorusGeometry(0.355, 0.021, 6, 8),
  knightCollarRing: new THREE.TorusGeometry(0.255, 0.02, 6, 8),
  knightHead: makeArchitecturalKnightHead(),
  knightCheekPlate: makeKnightCheekPlate(),
  knightManeRidge: new THREE.BoxGeometry(0.085, 0.11, 0.12),
  knightBrowBar: new THREE.BoxGeometry(0.23, 0.036, 0.055),

  // BISHOP: Tall fluted spire + tiered collar + sculpted mitre cleft + faceted finial
  bishopBody: makeFacetedLathe([
    [0.0, 0.0],
    [0.38, 0.0],
    [0.38, 0.07],
    [0.33, 0.13],
    [0.305, 0.19],
    [0.245, 0.26],
    [0.165, 0.52],
    [0.13, 0.75],
    [0.22, 0.80],
    [0.20, 0.85],
    [0.145, 0.89],
    [0.225, 1.02],
    [0.235, 1.14],
    [0.18, 1.26],
    [0.09, 1.36],
    [0.0, 1.40],
  ], 8),
  bishopBaseRing: new THREE.TorusGeometry(0.345, 0.02, 6, 8),
  bishopMidRing: new THREE.TorusGeometry(0.245, 0.015, 6, 8),
  bishopNeckRing: new THREE.TorusGeometry(0.21, 0.019, 6, 8),
  bishopNotch: new THREE.BoxGeometry(0.048, 0.23, 0.28),
  bishopFinial: new THREE.OctahedronGeometry(0.09, 0),

  // QUEEN: Tall fluted chalice + 8-point coronet arches + sculpted jewel band + finial orb
  queenBody: makeFacetedLathe([
    [0.0, 0.0],
    [0.41, 0.0],
    [0.41, 0.075],
    [0.36, 0.14],
    [0.34, 0.21],
    [0.275, 0.29],
    [0.185, 0.58],
    [0.145, 0.84],
    [0.24, 0.90],
    [0.22, 0.96],
    [0.165, 1.01],
    [0.245, 1.17],
    [0.31, 1.29],
    [0.28, 1.35],
    [0.19, 1.30],
    [0.0, 1.25],
  ], 8),
  queenBaseRing: new THREE.TorusGeometry(0.375, 0.022, 6, 8),
  queenMidRing: new THREE.TorusGeometry(0.275, 0.016, 6, 8),
  queenWaistRing: new THREE.TorusGeometry(0.23, 0.02, 6, 8),
  queenCrownRing: new THREE.TorusGeometry(0.285, 0.021, 6, 8),
  queenSpike: new THREE.ConeGeometry(0.055, 0.24, 5),
  queenOrb: new THREE.IcosahedronGeometry(0.098, 1),

  // KING: Tallest cathedral-fluted 8-sided spire + double bronze plinth + crenellated flared crown + beveled cross
  kingBody: makeFacetedLathe([
    [0.0, 0.0],
    [0.42, 0.0],
    [0.42, 0.08],
    [0.37, 0.15],
    [0.35, 0.22],
    [0.285, 0.30],
    [0.195, 0.62],
    [0.158, 0.90],
    [0.26, 0.97],
    [0.24, 1.03],
    [0.18, 1.07],
    [0.27, 1.26],
    [0.315, 1.38],
    [0.28, 1.44],
    [0.16, 1.48],
    [0.0, 1.49],
  ], 8),
  kingBaseRing: new THREE.TorusGeometry(0.385, 0.023, 6, 8),
  kingMidRing: new THREE.TorusGeometry(0.288, 0.017, 6, 8),
  kingWaistRing: new THREE.TorusGeometry(0.25, 0.021, 6, 8),
  kingCrownRing: new THREE.TorusGeometry(0.30, 0.022, 6, 8),
  kingCrownNotch: new THREE.BoxGeometry(0.085, 0.095, 0.065),
  kingCross: makeKingCross(),

  armorRing: new THREE.TorusGeometry(0.28, 0.044, 6, 8),
  armorPip: new THREE.OctahedronGeometry(0.09, 0),
};

export interface BuiltPieceVisual {
  id: string;
  team: Team;
  type: PieceType;
  root: THREE.Group;
  bodyMeshes: THREE.Mesh[];
  selectRing: THREE.Mesh;
  aegisRing: THREE.Mesh;
  armorGroup: THREE.Group;
  setDoomed: (doomed: boolean) => void;
  setSelected: (selected: boolean) => void;
  setHp: (hp: number) => void;
  setAegisActive: (active: boolean) => void;
}

export function buildPieceVisual(
  piece: Piece,
  mats: PieceMaterialLibrary,
  castShadows: boolean,
): BuiltPieceVisual {
  const root = new THREE.Group();
  const isPlayer = piece.team === 'player';
  const bodyMat = isPlayer ? mats.playerBody : mats.enemyBody;
  const accentMat = isPlayer ? mats.playerBrass : mats.enemyTrim;
  const darkDetailMat = isPlayer ? mats.playerBronzeDark : mats.enemyTrim;
  const bodyMeshes: THREE.Mesh[] = [];

  // Grounding contact shadow disc
  const shadowMesh = new THREE.Mesh(GEO.shadowDisc, mats.contactShadow);
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Selection ring
  const selectRing = new THREE.Mesh(GEO.selectRing, mats.selectRingMat);
  selectRing.position.y = 0.026;
  selectRing.visible = false;
  root.add(selectRing);

  // Aegis King ring
  const aegisRing = new THREE.Mesh(GEO.aegisRing, mats.aegisRingMat);
  aegisRing.position.y = 0.24;
  aegisRing.visible = false;
  root.add(aegisRing);

  const addPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    isMainBody = true,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = castShadows;
    m.receiveShadow = true;
    root.add(m);
    if (isMainBody) bodyMeshes.push(m);
    return m;
  };

  switch (piece.type) {
    case 'pawn': {
      addPart(GEO.pawnBody, bodyMat, 0, 0, 0);
      addPart(GEO.pawnHead, bodyMat, 0, 0.90, 0, 0.2, 0.4, 0);
      addPart(GEO.pawnBaseRing, accentMat, 0, 0.145, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.pawnMidRing, darkDetailMat, 0, 0.23, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.pawnNeckRing, accentMat, 0, 0.70, 0, Math.PI / 2, 0, Math.PI / 8, false);
      break;
    }

    case 'rook': {
      addPart(GEO.rookBody, bodyMat, 0, 0, 0);
      addPart(GEO.rookBaseRing, accentMat, 0, 0.165, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.rookWaistRing, darkDetailMat, 0, 0.27, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.rookCrownRing, accentMat, 0, 0.87, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.rookCapWell, darkDetailMat, 0, 0.91, 0, 0, Math.PI / 8, 0, false);
      // 4 recessed vertical castle buttress ribs around the octagonal tower
      for (let i = 0; i < 4; i += 1) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        addPart(
          GEO.rookButtress,
          bodyMat,
          Math.sin(ang) * 0.225,
          0.54,
          Math.cos(ang) * 0.225,
          0,
          ang,
          0,
        );
      }
      // 6 crisp carved battlements around parapet
      for (let i = 0; i < 6; i += 1) {
        const ang = (i * Math.PI * 2) / 6;
        addPart(
          GEO.rookMerlon,
          bodyMat,
          Math.sin(ang) * 0.27,
          1.10,
          Math.cos(ang) * 0.27,
          0,
          ang,
          0,
        );
      }
      break;
    }

    case 'knight': {
      addPart(GEO.knightPedestal, bodyMat, 0, 0, 0);
      addPart(GEO.knightBaseRing, accentMat, 0, 0.165, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.knightCollarRing, accentMat, 0, 0.34, 0, Math.PI / 2, 0, Math.PI / 8, false);
      // Hero 3/4 side profile facing inward/forward so horse snout, cheek plates, and mane read like Mockup 1!
      const headRotY = isPlayer ? 1.18 : -1.18;
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.30, 0);
      headGroup.rotation.y = headRotY;

      const headMesh = new THREE.Mesh(GEO.knightHead, bodyMat);
      headMesh.castShadow = castShadows;
      headMesh.receiveShadow = true;
      bodyMeshes.push(headMesh);
      headGroup.add(headMesh);

      // Sculpted layered cheek armor plate flanking both sides of the Knight's head
      const cheekMesh = new THREE.Mesh(GEO.knightCheekPlate, bodyMat);
      cheekMesh.castShadow = castShadows;
      bodyMeshes.push(cheekMesh);
      headGroup.add(cheekMesh);

      // Bronze bridle brow bar across the forehead above the snout (+Z is snout after rotateY(PI/2))
      const brow = new THREE.Mesh(GEO.knightBrowBar, darkDetailMat);
      brow.position.set(0, 0.56, 0.16);
      brow.rotation.x = -0.55;
      headGroup.add(brow);

      // 3 stepped sculpted mane ridge plates descending the back of the neck (-Z is mane)
      const maneOffsets: ReadonlyArray<[number, number, number]> = [
        [0.64, -0.22, 0.45],
        [0.47, -0.25, 0.32],
        [0.30, -0.24, 0.20],
      ];
      for (const [my, mz, mrx] of maneOffsets) {
        const ridge = new THREE.Mesh(GEO.knightManeRidge, accentMat);
        ridge.position.set(0, my, mz);
        ridge.rotation.x = mrx;
        headGroup.add(ridge);
      }

      root.add(headGroup);
      break;
    }

    case 'bishop': {
      addPart(GEO.bishopBody, bodyMat, 0, 0, 0);
      addPart(GEO.bishopBaseRing, accentMat, 0, 0.16, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.bishopMidRing, darkDetailMat, 0, 0.27, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.bishopNeckRing, accentMat, 0, 0.82, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.bishopNotch, darkDetailMat, 0.08, 1.15, 0, 0, 0, -0.58, false);
      addPart(GEO.bishopFinial, accentMat, 0, 1.46, 0, 0, Math.PI / 4, 0, false);
      break;
    }

    case 'queen': {
      addPart(GEO.queenBody, bodyMat, 0, 0, 0);
      addPart(GEO.queenBaseRing, accentMat, 0, 0.175, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.queenMidRing, darkDetailMat, 0, 0.30, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.queenWaistRing, accentMat, 0, 0.93, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.queenCrownRing, accentMat, 0, 1.30, 0, Math.PI / 2, 0, Math.PI / 8, false);
      for (let i = 0; i < 8; i += 1) {
        const ang = (i * Math.PI * 2) / 8;
        addPart(
          GEO.queenSpike,
          bodyMat,
          Math.sin(ang) * 0.25,
          1.43,
          Math.cos(ang) * 0.25,
          Math.sin(ang) * 0.22,
          0,
          -Math.cos(ang) * 0.22,
        );
      }
      addPart(GEO.queenOrb, accentMat, 0, 1.46, 0, 0, 0, 0, false);
      break;
    }

    case 'king': {
      addPart(GEO.kingBody, bodyMat, 0, 0, 0);
      addPart(GEO.kingBaseRing, accentMat, 0, 0.18, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.kingMidRing, darkDetailMat, 0, 0.31, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.kingWaistRing, accentMat, 0, 1.0, 0, Math.PI / 2, 0, Math.PI / 8, false);
      addPart(GEO.kingCrownRing, accentMat, 0, 1.37, 0, Math.PI / 2, 0, Math.PI / 8, false);
      // 6 sculpted crown notches crowning the King's flared diadem
      for (let i = 0; i < 6; i += 1) {
        const ang = (i * Math.PI * 2) / 6;
        addPart(
          GEO.kingCrownNotch,
          bodyMat,
          Math.sin(ang) * 0.26,
          1.45,
          Math.cos(ang) * 0.26,
          0,
          ang,
          0,
        );
      }
      addPart(GEO.kingCross, accentMat, 0, 1.47, 0, 0, 0, 0, false);
      break;
    }
  }

  // Armor group for 2-HP / 3-HP Armored enemies & Bosses
  const armorGroup = new THREE.Group();
  const armorCollar = new THREE.Mesh(GEO.armorRing, mats.armorMetal);
  armorCollar.rotation.x = Math.PI / 2;
  armorCollar.position.y = 0.62;
  const pip1 = new THREE.Mesh(GEO.armorPip, mats.armorPip);
  pip1.position.set(piece.hp >= 3 ? -0.15 : 0, 1.82, 0);
  const pip2 = new THREE.Mesh(GEO.armorPip, mats.armorPip);
  pip2.position.set(0.15, 1.82, 0);
  pip2.visible = piece.hp >= 3;
  armorGroup.add(armorCollar, pip1, pip2);
  armorGroup.visible = piece.hp >= 2;
  root.add(armorGroup);

  root.scale.set(0.86, 0.9, 0.86);

  let isCurrentlyDoomed = false;

  return {
    id: piece.id,
    team: piece.team,
    type: piece.type,
    root,
    bodyMeshes,
    selectRing,
    aegisRing,
    armorGroup,
    setDoomed: (doomed: boolean) => {
      if (isCurrentlyDoomed === doomed) return;
      isCurrentlyDoomed = doomed;
      const mat = doomed ? mats.doomedMat : bodyMat;
      for (const m of bodyMeshes) {
        m.material = mat;
      }
    },
    setSelected: (selected: boolean) => {
      selectRing.visible = selected;
    },
    setHp: (hp: number) => {
      armorGroup.visible = hp >= 2;
      pip2.visible = hp >= 3;
      pip1.position.x = hp >= 3 ? -0.15 : 0;
      pip2.position.x = 0.15;
    },
    setAegisActive: (active: boolean) => {
      aegisRing.visible = active;
    },
  };
}
