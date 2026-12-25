import * as THREE from 'three';

export interface ProceduralTexturePack {
  basaltBump: THREE.CanvasTexture;
  brassBump: THREE.CanvasTexture;
  darkTileAlbedo: THREE.CanvasTexture;
  darkTileBump: THREE.CanvasTexture;
  lightTileAlbedo: THREE.CanvasTexture;
  lightTileBump: THREE.CanvasTexture;
  bezelBasaltAlbedo: THREE.CanvasTexture;
  ivoryAlbedo: THREE.CanvasTexture;
  ivoryBump: THREE.CanvasTexture;
  obsidianAlbedo: THREE.CanvasTexture;
  obsidianEmissive: THREE.CanvasTexture;
  coreAlbedo: THREE.CanvasTexture;
  coreEmissive: THREE.CanvasTexture;
  craterAlbedo: THREE.Texture;
  craterEmissive: THREE.Texture;
  craterGlowDisc: THREE.CanvasTexture;
  craterCrackDecal: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  hazardBorderStrip: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  mistPuff: THREE.CanvasTexture;
  filesLabel: THREE.CanvasTexture;
  ranksLabel: THREE.CanvasTexture;
  dispose: () => void;
}

const ASSET_CRATER_LAVA = '/src/assets/images/molten_crater_lava_1798194395694.jpg';

function seededNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function loadPbrTexture(
  loader: THREE.TextureLoader,
  url: string,
  maxAniso: number,
): THREE.Texture {
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBasaltBump(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededNoise(4109);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Coarse chiseled volcanic relief blotches
  for (let i = 0; i < 420; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 6 + rand() * 28;
    const v = Math.floor(96 + rand() * 64);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${v},${v},${v},0.32)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine mineral pitting
  for (let i = 0; i < 8000; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3;
    const v = Math.floor(68 + rand() * 116);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, r, r);
  }

  // Sharp stone micro-fissures
  ctx.strokeStyle = 'rgba(16,16,16,0.75)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 36; i += 1) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s += 1) {
      x += (rand() - 0.5) * 84;
      y += (rand() - 0.5) * 84;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeBrushedBrassBump(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededNoise(9921);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const v = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }
  // Subtle cross-wear scratches
  ctx.strokeStyle = 'rgba(72,72,72,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 14);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// High-detail 1024px weathered charcoal basalt dark tile + matched relief bump map (Mockup 1!)
function makeDarkBasaltTileMaps(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(3109);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const ctx = aCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Matte weathered dark slate gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#414752');
  grad.addColorStop(0.5, '#343A43');
  grad.addColorStop(1, '#282D35');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Subtle ambient occlusion near tile perimeter edges
  const aoGrad = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.72);
  aoGrad.addColorStop(0, 'rgba(0,0,0,0)');
  aoGrad.addColorStop(1, 'rgba(10, 12, 16, 0.34)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, size, size);

  // Organic layered mineral mottling & chiseled stone variations
  for (let i = 0; i < 520; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 8 + rand() * 44;
    const bright = rand() > 0.48;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, bright ? 'rgba(104, 114, 130, 0.11)' : 'rgba(12, 15, 20, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const bg = bCtx.createRadialGradient(x, y, 0, x, y, rad);
    bg.addColorStop(0, bright ? 'rgba(156,156,156,0.22)' : 'rgba(92,92,92,0.24)');
    bg.addColorStop(1, 'rgba(136,136,136,0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine volcanic grain & pitted mineral flecks
  for (let i = 0; i < 6400; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const isLight = rand() > 0.54;
    ctx.fillStyle = isLight ? 'rgba(136,146,162,0.08)' : 'rgba(8,10,14,0.13)';
    ctx.fillRect(x, y, w, w);
    bCtx.fillStyle = isLight ? 'rgba(164,164,164,0.32)' : 'rgba(72,72,72,0.35)';
    bCtx.fillRect(x, y, w, w);
  }

  // Sharp jagged stone fractures with recessed bump groove + specular catchlight edge
  for (let c = 0; c < 9; c += 1) {
    let x = 22 + rand() * (size - 44);
    let y = 22 + rand() * (size - 44);
    const pts: Array<[number, number]> = [[x, y]];
    const segs = 4 + Math.floor(rand() * 4);
    for (let s = 0; s < segs; s += 1) {
      x += (rand() - 0.5) * 96;
      y += (rand() - 0.5) * 96;
      pts.push([x, y]);
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(8, 10, 14, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(132, 142, 158, 0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 1.4, py + 1.4) : ctx.lineTo(px + 1.4, py + 1.4)));
    ctx.stroke();

    bCtx.strokeStyle = '#1C1C1C';
    bCtx.lineWidth = 2.8;
    bCtx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? bCtx.moveTo(px, py) : bCtx.lineTo(px, py)));
    bCtx.stroke();
  }

  // Crisp architectural recessed chamfered tile seam + upper-left sunlit catchlight
  ctx.strokeStyle = 'rgba(146, 158, 178, 0.34)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(6, size - 6);
  ctx.lineTo(6, 6);
  ctx.lineTo(size - 6, 6);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(10, 12, 16, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(2.5, 2.5, size - 5, size - 5);

  // Matching bevel drop in bump map
  bCtx.strokeStyle = '#181818';
  bCtx.lineWidth = 8;
  bCtx.strokeRect(3, 3, size - 6, size - 6);
  bCtx.strokeStyle = '#C8C8C8';
  bCtx.lineWidth = 3;
  bCtx.strokeRect(9, 9, size - 18, size - 18);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.anisotropy = maxAniso;
  bump.needsUpdate = true;

  return { albedo, bump };
}

// High-detail brushed antique-bronze tile with engraved recessed double-hairline panel & mitered corners + bump map
function makeAntiqueBronzeTileMaps(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(7741);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const ctx = aCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Clean satin antique-bronze gradient (less muddy, crisp brushed metal!)
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#A58E66');
  grad.addColorStop(0.5, '#927B56');
  grad.addColorStop(1, '#7D6746');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Subtle edge depth patina without muddying the face
  const patina = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.72);
  patina.addColorStop(0, 'rgba(225, 204, 158, 0.08)');
  patina.addColorStop(0.78, 'rgba(42, 30, 16, 0.04)');
  patina.addColorStop(1, 'rgba(22, 15, 8, 0.24)');
  ctx.fillStyle = patina;
  ctx.fillRect(0, 0, size, size);

  // Very subtle metallic tonal variation (clean satin metal, not blotchy!)
  for (let i = 0; i < 160; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 16 + rand() * 52;
    const bright = rand() > 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, bright ? 'rgba(228, 206, 158, 0.055)' : 'rgba(44, 32, 18, 0.055)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine horizontal brushed metal grain on both albedo and bump
  for (let y = 0; y < size; y += 2) {
    const a = 0.024 + rand() * 0.032;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? `rgba(238,218,172,${a})` : `rgba(38,28,14,${a})`;
    ctx.fillRect(0, y, size, 1);
    bCtx.fillStyle = bright ? 'rgba(154,154,154,0.22)' : 'rgba(116,116,116,0.22)';
    bCtx.fillRect(0, y, size, 1);
  }

  // Delicate surface micro-scratches
  ctx.strokeStyle = 'rgba(40, 29, 15, 0.24)';
  ctx.lineWidth = 1.1;
  bCtx.strokeStyle = 'rgba(78, 78, 78, 0.45)';
  bCtx.lineWidth = 1.2;
  for (let c = 0; c < 5; c += 1) {
    let x = 52 + rand() * (size - 104);
    let y = 52 + rand() * (size - 104);
    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < 3; s += 1) {
      x += (rand() - 0.5) * 68;
      y += (rand() - 0.5) * 68;
      pts.push([x, y]);
    }
    ctx.beginPath();
    bCtx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) {
        ctx.moveTo(px, py);
        bCtx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
        bCtx.lineTo(px, py);
      }
    });
    ctx.stroke();
    bCtx.stroke();
  }

  // Bold, crisp engraved architectural recessed inner square frame (Mockup 1 signature plaque!)
  const inset = 42;
  ctx.strokeStyle = 'rgba(28, 20, 10, 0.78)';
  ctx.lineWidth = 4.6;
  ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  // Bright machined top-left & inner specular bevel lip along the engraved frame
  ctx.strokeStyle = 'rgba(244, 222, 174, 0.54)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(inset + 3.5, inset + 3.5, size - (inset + 3.5) * 2, size - (inset + 3.5) * 2);

  // Subtle corner miter seams connecting outer bevel to inner engraved square
  ctx.strokeStyle = 'rgba(34, 24, 12, 0.42)';
  ctx.lineWidth = 1.6;
  const corners: Array<[number, number, number, number]> = [
    [10, 10, inset, inset],
    [size - 10, 10, size - inset, inset],
    [10, size - 10, inset, size - inset],
    [size - 10, size - 10, size - inset, size - inset],
  ];
  for (const [x1, y1, x2, y2] of corners) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Deep engraved groove in bump map so directional light glints sharply off every inner square!
  bCtx.strokeStyle = '#141414';
  bCtx.lineWidth = 5.5;
  bCtx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
  bCtx.strokeStyle = '#D4D4D4';
  bCtx.lineWidth = 2.6;
  bCtx.strokeRect(inset + 4.2, inset + 4.2, size - (inset + 4.2) * 2, size - (inset + 4.2) * 2);

  // Perimeter chamfer bevel + sunlit upper-left catchlight
  ctx.strokeStyle = 'rgba(242, 220, 172, 0.46)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, size - 6);
  ctx.lineTo(6, 6);
  ctx.lineTo(size - 6, 6);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(18, 13, 8, 0.88)';
  ctx.lineWidth = 6.5;
  ctx.strokeRect(2.5, 2.5, size - 5, size - 5);

  bCtx.strokeStyle = '#181818';
  bCtx.lineWidth = 8;
  bCtx.strokeRect(3, 3, size - 6, size - 6);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.anisotropy = maxAniso;
  bump.needsUpdate = true;

  return { albedo, bump };
}

// Non-stretched chiseled ashlar basalt masonry stone for outer bezel & monumental pedestal (1:1 aspect!)
function makeBezelBasaltAlbedo(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededNoise(5527);

  // Weathered charcoal-basalt stone matched to the dark board tiles (warm neutral slate, not navy!)
  ctx.fillStyle = '#3F444D';
  ctx.fillRect(0, 0, size, size);

  // Stone tonal variation
  for (let i = 0; i < 580; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 10 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, rand() > 0.48 ? 'rgba(116, 122, 134, 0.14)' : 'rgba(14, 16, 20, 0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 6500; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 140, 158, 0.08)' : 'rgba(8, 10, 14, 0.14)';
    ctx.fillRect(x, y, s, s);
  }

  // Chiseled architectural stone block joints (clean subtle ashlar grid)
  const blockSeams = [128, 256, 384];
  for (const pos of blockSeams) {
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(136, 148, 168, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pos + 2, 0);
    ctx.lineTo(pos + 2, size);
    ctx.stroke();
  }

  // Carved diagonal rock fractures with crisp edge catchlight
  for (let i = 0; i < 18; i += 1) {
    let x = rand() * size;
    let y = rand() * size;
    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < 4; s += 1) {
      x += (rand() - 0.5) * 78;
      y += (rand() - 0.5) * 78;
      pts.push([x, y]);
    }
    ctx.strokeStyle = 'rgba(10, 13, 18, 0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(142, 154, 172, 0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px + 1.5, py + 1.5) : ctx.lineTo(px + 1.5, py + 1.5)));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

// Sculpted veined warm ivory-limestone texture for player chess pieces (eliminates flat plastic white!)
function makeCarvedIvoryMaps(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(8311);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const ctx = aCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Warm carved alabaster-ivory vertical gradient (clean architectural stone, subtle warm foot patina)
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#EFEAE0');
  bg.addColorStop(0.55, '#E5DEC9');
  bg.addColorStop(0.88, '#D7CCB7');
  bg.addColorStop(1, '#C7B89E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle carved limestone clouds & organic stone tonal warmth (no distracting dark streaks)
  for (let i = 0; i < 360; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 12 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(255, 252, 245, 0.12)' : 'rgba(150, 136, 114, 0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine stone mineral pores
  for (let i = 0; i < 4200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,246,0.06)' : 'rgba(128,114,94,0.05)';
    ctx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(144,144,144,0.22)' : 'rgba(114,114,114,0.22)';
    bCtx.fillRect(x, y, 2, 2);
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;
  albedo.anisotropy = maxAniso;
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;
  bump.anisotropy = maxAniso;
  bump.needsUpdate = true;

  return { albedo, bump };
}

// Deep smoke-black volcanic obsidian with glowing crimson magma fractures (Mockup 1!)
function makeObsidianMaps(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(6619);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;

  const bg = aCtx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#221C22');
  bg.addColorStop(0.62, '#171216');
  bg.addColorStop(1, '#261414');
  aCtx.fillStyle = bg;
  aCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(66, 56, 68, 0.11)' : 'rgba(6, 5, 7, 0.16)';
    aCtx.fillRect(x, y, 2 + rand() * 8, 2 + rand() * 8);
  }

  // Razor-thin jagged ember-crimson magma veins etched inside dark obsidian glass
  for (let i = 0; i < 16; i += 1) {
    let x = rand() * size;
    let y = size * (0.28 + rand() * 0.7);
    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < 5; s += 1) {
      x += (rand() - 0.5) * 68;
      y += (rand() - 0.42) * 56;
      pts.push([x, y]);
    }

    const drawVein = (ctx: CanvasRenderingContext2D, haloW: number, coreW: number) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(175, 22, 10, 0.55)';
      ctx.lineWidth = haloW;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();

      ctx.strokeStyle = '#FF6C26';
      ctx.lineWidth = coreW;
      ctx.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    };

    drawVein(aCtx, 2.0, 0.8);
    drawVein(eCtx, 2.8, 1.0);
  }

  // Subtle glowing magma seam along pedestal foot
  const footGrad = eCtx.createLinearGradient(0, size * 0.9, 0, size);
  footGrad.addColorStop(0, 'rgba(0,0,0,0)');
  footGrad.addColorStop(0.55, 'rgba(145, 22, 8, 0.32)');
  footGrad.addColorStop(1, 'rgba(225, 48, 14, 0.62)');
  eCtx.fillStyle = footGrad;
  eCtx.fillRect(0, size * 0.9, size, size * 0.1);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;
  albedo.anisotropy = maxAniso;
  albedo.needsUpdate = true;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.wrapS = THREE.RepeatWrapping;
  emissive.wrapT = THREE.ClampToEdgeWrapping;
  emissive.anisotropy = maxAniso;
  emissive.needsUpdate = true;

  return { albedo, emissive };
}

// Sculpted Volcanic Volatile Core tile texture (paired with 3D bronze vent frame in BoardMonolith!)
function makeVolatileCoreMaps(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededNoise(8843);

  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;

  aCtx.fillStyle = '#2B313B';
  aCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(98,108,124,0.09)' : 'rgba(8,10,14,0.15)';
    aCtx.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 5);
  }

  const cx = size / 2;
  const cy = size / 2;
  const inset = 46;
  aCtx.strokeStyle = 'rgba(158, 128, 76, 0.45)';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  // Branching tectonic magma fissures radiating from sunken crucible vent
  const branches: Array<Array<[number, number]>> = [
    [[cx, cy], [cx - 42, cy - 26], [cx - 106, cy - 78], [cx - 178, cy - 132]],
    [[cx, cy], [cx + 40, cy - 44], [cx + 112, cy - 86], [cx + 174, cy - 156]],
    [[cx, cy], [cx + 52, cy + 34], [cx + 120, cy + 96], [cx + 172, cy + 170]],
    [[cx, cy], [cx - 46, cy + 42], [cx - 118, cy + 112], [cx - 166, cy + 180]],
    [[cx - 42, cy - 26], [cx - 96, cy + 12], [cx - 162, cy + 28]],
    [[cx + 40, cy - 44], [cx + 102, cy + 6], [cx + 172, cy - 10]],
  ];

  const drawFaults = (ctx: CanvasRenderingContext2D, isEmissive: boolean) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = isEmissive ? '#681400' : '#120806';
    ctx.lineWidth = isEmissive ? 11 : 13;
    for (const b of branches) {
      ctx.beginPath();
      b.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    }

    ctx.strokeStyle = '#DE4204';
    ctx.lineWidth = isEmissive ? 5.0 : 4.5;
    for (const b of branches) {
      ctx.beginPath();
      b.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    }

    ctx.strokeStyle = '#FFC658';
    ctx.lineWidth = 1.8;
    for (const b of branches) {
      ctx.beginPath();
      b.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    }

    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 60);
    grad.addColorStop(0, '#FFF5C8');
    grad.addColorStop(0.28, '#FF8618');
    grad.addColorStop(0.65, '#9A2202');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.fill();
  };

  drawFaults(aCtx, false);
  drawFaults(eCtx, true);

  aCtx.strokeStyle = 'rgba(10, 12, 16, 0.85)';
  aCtx.lineWidth = 6;
  aCtx.strokeRect(2.5, 2.5, size - 5, size - 5);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;
  albedo.needsUpdate = true;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = maxAniso;
  emissive.needsUpdate = true;

  return { albedo, emissive };
}

// High-detail 512px radiating scorched-earth & magma-lit forked crack fissures spilling onto intact tiles (Mockup 1!)
function makeCraterCrackDecalTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededNoise(9217);

  ctx.clearRect(0, 0, size, size);

  // Subtle charred blast-scorch halo hugging the crater lip (bottom edge y = size)
  const scorch = ctx.createLinearGradient(0, size, 0, size * 0.42);
  scorch.addColorStop(0, 'rgba(12, 8, 6, 0.56)');
  scorch.addColorStop(0.45, 'rgba(18, 12, 8, 0.24)');
  scorch.addColorStop(1, 'rgba(12, 8, 6, 0)');
  ctx.fillStyle = scorch;
  ctx.fillRect(0, size * 0.4, size, size * 0.6);

  const drawCrackPath = (
    pts: Array<[number, number]>,
    outerWidth: number,
    innerWidth: number,
    glowStopY: number,
  ) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(6, 5, 4, 0.96)';
    ctx.lineWidth = outerWidth;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    const grad = ctx.createLinearGradient(0, size, 0, glowStopY);
    grad.addColorStop(0, '#FFD45E');
    grad.addColorStop(0.32, '#FF680C');
    grad.addColorStop(0.75, 'rgba(130, 26, 2, 0.55)');
    grad.addColorStop(1, 'rgba(40, 8, 0, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = innerWidth;
    ctx.stroke();
  };

  // 3 dramatically fanned diagonal lightning fissures + forked splinters radiating outward (no comb pattern!)
  const roots: ReadonlyArray<[number, number, number]> = [
    [138, -26, 6], // Leftward diagonal fissure
    [262, 6, 7],   // Main central deep branching lightning crack
    [388, 28, 5],  // Rightward diagonal fissure
  ];
  for (const [startX, driftX, steps] of roots) {
    let x = startX + (rand() - 0.5) * 18;
    let y = size;
    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < steps; s += 1) {
      x += driftX + (rand() - 0.5) * 68;
      y -= 44 + rand() * 54;
      pts.push([Math.max(18, Math.min(size - 18, x)), Math.max(20, y)]);
    }
    drawCrackPath(pts, 10.5, 4.8, size * 0.28);

    // Primary splinter fork
    const forkOrigin = pts[Math.min(2, pts.length - 1)];
    let fx = forkOrigin[0];
    let fy = forkOrigin[1];
    const forkPts: Array<[number, number]> = [[fx, fy]];
    const dir = driftX >= 0 ? -1 : 1;
    for (let k = 0; k < 3; k += 1) {
      fx += dir * (28 + rand() * 48);
      fy -= 22 + rand() * 42;
      forkPts.push([Math.max(14, Math.min(size - 14, fx)), Math.max(16, fy)]);
    }
    drawCrackPath(forkPts, 5.8, 2.4, size * 0.34);

    // Fine hairline secondary splinter near tip
    if (pts.length > 4) {
      const tipOrigin = pts[3];
      let tx = tipOrigin[0];
      let ty = tipOrigin[1];
      const tipPts: Array<[number, number]> = [[tx, ty]];
      for (let k = 0; k < 2; k += 1) {
        tx -= dir * (20 + rand() * 34);
        ty -= 18 + rand() * 28;
        tipPts.push([Math.max(14, Math.min(size - 14, tx)), Math.max(14, ty)]);
      }
      drawCrackPath(tipPts, 3.6, 1.0, size * 0.52);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function makeCraterGlowDiscTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 250, 206, 0.96)');
  grad.addColorStop(0.24, 'rgba(255, 162, 42, 0.72)');
  grad.addColorStop(0.56, 'rgba(235, 72, 10, 0.30)');
  grad.addColorStop(1, 'rgba(180, 32, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSmokePuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededNoise(6101);

  // Layered billowing wispy volcanic smoke puffs (richer than a single gradient circle)
  for (let i = 0; i < 16; i += 1) {
    const cx = 128 + (rand() - 0.5) * 76;
    const cy = 128 + (rand() - 0.5) * 76;
    const rad = 36 + rand() * 48;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, 'rgba(225, 214, 206, 0.18)');
    grad.addColorStop(0.5, 'rgba(130, 122, 118, 0.09)');
    grad.addColorStop(1, 'rgba(24, 26, 32, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeHazardBorderStripTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFC64E';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#180E06';
  for (let x = -h; x < w + h; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 12, 0);
    ctx.lineTo(x + 12 - h, h);
    ctx.lineTo(x - h, h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#FFF4C2';
  ctx.fillRect(0, 0, w, 4.5);
  ctx.fillRect(0, h - 4.5, w, 4.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 4, 8, 0.94)');
  grad.addColorStop(0.56, 'rgba(2, 4, 8, 0.58)');
  grad.addColorStop(1, 'rgba(2, 4, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Volumetric multi-cloud slate-blue atmospheric mist texture (Mockup 1 flanking clouds!)
function makeMistPuffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededNoise(7321);

  for (let i = 0; i < 18; i += 1) {
    const cx = 128 + (rand() - 0.5) * 90;
    const cy = 128 + (rand() - 0.5) * 84;
    const rad = 42 + rand() * 56;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, 'rgba(148, 178, 218, 0.16)');
    grad.addColorStop(0.52, 'rgba(84, 110, 148, 0.08)');
    grad.addColorStop(1, 'rgba(18, 26, 38, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBezelLabelTexture(
  labels: string[],
  horizontal: boolean,
  maxAniso: number,
): THREE.CanvasTexture {
  const width = horizontal ? 1024 : 128;
  const height = horizontal ? 128 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.font = '700 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const count = labels.length;
  for (let i = 0; i < count; i += 1) {
    const x = horizontal ? ((i + 0.5) / count) * width : width / 2;
    const y = horizontal ? height / 2 : ((i + 0.5) / count) * height;
    ctx.save();
    ctx.translate(x, y);
    if (horizontal) {
      ctx.scale(0.62, 1.0);
    } else {
      ctx.scale(0.95, 0.7);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.fillText(labels[i], 0, 3.5);
    ctx.fillStyle = '#D2BA84';
    ctx.fillText(labels[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTexturePack(
  renderer: THREE.WebGLRenderer,
): ProceduralTexturePack {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();

  const basaltBump = makeBasaltBump();
  const brassBump = makeBrushedBrassBump();

  const darkTile = makeDarkBasaltTileMaps(maxAniso);
  const lightTile = makeAntiqueBronzeTileMaps(maxAniso);
  const bezelBasaltAlbedo = makeBezelBasaltAlbedo(maxAniso);
  const ivory = makeCarvedIvoryMaps(maxAniso);

  const obsidian = makeObsidianMaps(maxAniso);
  const core = makeVolatileCoreMaps(maxAniso);

  const craterAlbedo = loadPbrTexture(loader, ASSET_CRATER_LAVA, maxAniso);
  const craterEmissive = loadPbrTexture(loader, ASSET_CRATER_LAVA, maxAniso);
  const craterGlowDisc = makeCraterGlowDiscTexture();
  const craterCrackDecal = makeCraterCrackDecalTexture(maxAniso);
  const smokePuff = makeSmokePuffTexture();

  const hazardBorderStrip = makeHazardBorderStripTexture(maxAniso);
  const contactShadow = makeContactShadowTexture();
  const mistPuff = makeMistPuffTexture();

  const filesLabel = makeBezelLabelTexture(
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    true,
    maxAniso,
  );
  const ranksLabel = makeBezelLabelTexture(
    ['8', '7', '6', '5', '4', '3', '2', '1'],
    false,
    maxAniso,
  );

  return {
    basaltBump,
    brassBump,
    darkTileAlbedo: darkTile.albedo,
    darkTileBump: darkTile.bump,
    lightTileAlbedo: lightTile.albedo,
    lightTileBump: lightTile.bump,
    bezelBasaltAlbedo,
    ivoryAlbedo: ivory.albedo,
    ivoryBump: ivory.bump,
    obsidianAlbedo: obsidian.albedo,
    obsidianEmissive: obsidian.emissive,
    coreAlbedo: core.albedo,
    coreEmissive: core.emissive,
    craterAlbedo,
    craterEmissive,
    craterGlowDisc,
    craterCrackDecal,
    smokePuff,
    hazardBorderStrip,
    contactShadow,
    mistPuff,
    filesLabel,
    ranksLabel,
    dispose: () => {
      basaltBump.dispose();
      brassBump.dispose();
      darkTile.albedo.dispose();
      darkTile.bump.dispose();
      lightTile.albedo.dispose();
      lightTile.bump.dispose();
      bezelBasaltAlbedo.dispose();
      ivory.albedo.dispose();
      ivory.bump.dispose();
      obsidian.albedo.dispose();
      obsidian.emissive.dispose();
      core.albedo.dispose();
      core.emissive.dispose();
      craterAlbedo.dispose();
      craterEmissive.dispose();
      craterGlowDisc.dispose();
      craterCrackDecal.dispose();
      smokePuff.dispose();
      hazardBorderStrip.dispose();
      contactShadow.dispose();
      mistPuff.dispose();
      filesLabel.dispose();
      ranksLabel.dispose();
    },
  };
}
