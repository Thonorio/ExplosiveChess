import * as THREE from 'three';
import { type Coord, type TileHazard, coordKey } from '../engine/types';
import type { ProceduralTexturePack } from './textures';

export function boardToWorld(c: Coord, yOffset = 0): THREE.Vector3 {
  return new THREE.Vector3(c.x - 3.5, yOffset, 3.5 - c.y);
}

export function boardToWorldInto(c: Coord, out: THREE.Vector3, yOffset = 0): THREE.Vector3 {
  out.set(c.x - 3.5, yOffset, 3.5 - c.y);
  return out;
}

// World-space isotropic UV projection for BoxGeometry so elongated stone rails never stretch textures!
function applyBoxUVScale(
  geo: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number,
  tileUnit = 1.6,
): THREE.BoxGeometry {
  const uv = geo.attributes.uv;
  // BoxGeometry face order (4 verts per face): +X (d,h), -X (d,h), +Y (w,d), -Y (w,d), +Z (w,h), -Z (w,h)
  const scales: ReadonlyArray<[number, number]> = [
    [d / tileUnit, h / tileUnit],
    [d / tileUnit, h / tileUnit],
    [w / tileUnit, d / tileUnit],
    [w / tileUnit, d / tileUnit],
    [w / tileUnit, h / tileUnit],
    [w / tileUnit, h / tileUnit],
  ];
  for (let face = 0; face < 6; face += 1) {
    const [su, sv] = scales[face];
    for (let v = 0; v < 4; v += 1) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// Coordinate-aligned UV mapper for the 4 chiseled basalt bezel rails:
// aligns vertical ashlar stone joints 1:1 with the 8x8 chess tile seams (A-H, 1-8) and keeps edge bevels crisp.
function applyRailUVs(
  geo: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number,
  isSideRail: boolean,
): THREE.BoxGeometry {
  const uv = geo.attributes.uv;
  const length = isSideRail ? d : w;
  const blockSpan = length / 4.0; // texture contains 4 distinct 1-unit blocks along U (seam every 0.25 U)

  for (let face = 0; face < 6; face += 1) {
    for (let v = 0; v < 4; v += 1) {
      const idx = face * 4 + v;
      const u0 = uv.getX(idx);
      const v0 = uv.getY(idx);

      if (face === 2 || face === 3) {
        // +Y (top) / -Y (bottom) faces
        if (isSideRail) {
          // Rotate 90 deg so U runs along Z (ranks 1-8) and V spans the rail width
          uv.setXY(idx, (v0 - 0.5) * blockSpan + 1.0, u0);
        } else {
          // U runs along X (files A-H) and V spans the rail depth
          uv.setXY(idx, (u0 - 0.5) * blockSpan + 1.0, v0);
        }
      } else {
        // Side vertical faces (+X, -X, +Z, -Z): sample central volcanic rock strip without stretching
        const faceLen = face < 2 ? d : w;
        const vInset = 0.16 + v0 * Math.min(0.68, (h / 0.72) * 0.68);
        uv.setXY(idx, (u0 - 0.5) * (faceLen / 4.0) + 1.0, vInset);
      }
    }
  }
  uv.needsUpdate = true;
  return geo;
}

interface TileVisual {
  coord: Coord;
  key: string;
  isLight: boolean;
  mesh: THREE.Mesh;
  rubbleGroup: THREE.Group;
  coreFrameGroup: THREE.Group;
  glowPlane: THREE.Mesh;
  smokePlane: THREE.Mesh;
  smokePhase: number;
  targetY: number;
  currentY: number;
  currentHazard: TileHazard;
}

export class BoardMonolith {
  public readonly group = new THREE.Group();
  public readonly raycastProxies: THREE.Mesh[] = [];

  private tiles = new Map<string, TileVisual>();
  private craterPerimeterGroup = new THREE.Group();

  private darkTileMat: THREE.MeshStandardMaterial;
  private lightTileMat: THREE.MeshStandardMaterial;
  private coreTileMat: THREE.MeshStandardMaterial;
  private craterDarkTileMat: THREE.MeshStandardMaterial;
  private craterLightTileMat: THREE.MeshStandardMaterial;
  private rubbleDarkMat: THREE.MeshStandardMaterial;
  private rubbleLightMat: THREE.MeshStandardMaterial;
  private magmaMat: THREE.MeshStandardMaterial;
  private craterGlowMat: THREE.MeshBasicMaterial;
  private coreGlowMat: THREE.MeshBasicMaterial;
  private craterStripeMat: THREE.MeshBasicMaterial;
  private craterStripeGlowMat: THREE.MeshBasicMaterial;
  private craterCrackMat: THREE.MeshBasicMaterial;
  private hoverOutlineMesh: THREE.Mesh;

  private perimeterBarHGeo: THREE.PlaneGeometry;
  private perimeterBarVGeo: THREE.PlaneGeometry;
  private perimeterGlowHGeo: THREE.PlaneGeometry;
  private perimeterGlowVGeo: THREE.PlaneGeometry;
  private crackDecalGeo: THREE.PlaneGeometry;

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(textures: ProceduralTexturePack, castShadows: boolean) {
    // 1. High-Detail Relief Stone & Brushed Antique-Bronze Tile Materials (Matched Bump Maps!)
    this.darkTileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.darkTileAlbedo,
      roughness: 0.8,
      metalness: 0.1,
      envMapIntensity: 0.28,
      bumpMap: textures.darkTileBump,
      bumpScale: 0.036,
    });
    this.lightTileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.lightTileAlbedo,
      roughness: 0.5,
      metalness: 0.38,
      envMapIntensity: 0.46,
      bumpMap: textures.lightTileBump,
      bumpScale: 0.028,
    });
    this.coreTileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.coreAlbedo,
      emissive: new THREE.Color(0xff6b12),
      emissiveMap: textures.coreEmissive,
      emissiveIntensity: 1.5,
      roughness: 0.68,
      metalness: 0.16,
      envMapIntensity: 0.28,
      bumpMap: textures.basaltBump,
      bumpScale: 0.032,
    });
    // Polarity-preserving scorched crater materials: keep cool dark basalt vs warm antique-bronze
    // clearly legible inside every blasted square while blending glowing molten fissures!
    this.craterDarkTileMat = new THREE.MeshStandardMaterial({
      color: 0x3e4c5e,
      map: textures.darkTileAlbedo,
      emissive: new THREE.Color(0xc93b08),
      emissiveMap: textures.craterEmissive,
      emissiveIntensity: 0.24,
      roughness: 0.8,
      metalness: 0.08,
      envMapIntensity: 0.24,
      bumpMap: textures.darkTileBump,
      bumpScale: 0.044,
    });
    this.craterLightTileMat = new THREE.MeshStandardMaterial({
      color: 0xf2d8a0,
      map: textures.lightTileAlbedo,
      emissive: new THREE.Color(0xdc6212),
      emissiveMap: textures.craterEmissive,
      emissiveIntensity: 0.19,
      roughness: 0.5,
      metalness: 0.36,
      envMapIntensity: 0.48,
      bumpMap: textures.lightTileBump,
      bumpScale: 0.036,
    });
    // Color-matched angular stone shards tucked around crater rims (preserving square polarity!)
    this.rubbleDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      map: textures.darkTileAlbedo,
      emissive: new THREE.Color(0x6e2005),
      emissiveIntensity: 0.24,
      roughness: 0.76,
      metalness: 0.12,
      envMapIntensity: 0.22,
      bumpMap: textures.basaltBump,
      bumpScale: 0.032,
      flatShading: true,
    });
    this.rubbleLightMat = new THREE.MeshStandardMaterial({
      color: 0xb99a65,
      map: textures.lightTileAlbedo,
      emissive: new THREE.Color(0x702808),
      emissiveIntensity: 0.18,
      roughness: 0.58,
      metalness: 0.3,
      envMapIntensity: 0.38,
      bumpMap: textures.lightTileBump,
      bumpScale: 0.028,
      flatShading: true,
    });
    this.magmaMat = new THREE.MeshStandardMaterial({
      color: 0x5c1a04,
      emissive: new THREE.Color(0xff8c1c),
      emissiveIntensity: 2.8,
      roughness: 0.36,
      metalness: 0.04,
    });
    this.craterGlowMat = new THREE.MeshBasicMaterial({
      map: textures.craterGlowDisc,
      color: 0xffa838,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.coreGlowMat = new THREE.MeshBasicMaterial({
      map: textures.craterGlowDisc,
      color: 0xff7218,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.craterStripeMat = new THREE.MeshBasicMaterial({
      map: textures.hazardBorderStrip,
      color: 0xffdc72,
      transparent: true,
      opacity: 0.99,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    this.craterStripeGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff9220,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    this.craterCrackMat = new THREE.MeshBasicMaterial({
      map: textures.craterCrackDecal,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    // Chiseled volcanic ashlar basalt stone for outer bezel, cornerstones & monumental terraced pedestal (Mockup 1!)
    const bezelBasaltMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bezelBasaltAlbedo,
      roughness: 1.0,
      roughnessMap: textures.bezelBasaltRoughness,
      metalness: 0.08,
      envMapIntensity: 0.34,
      bumpMap: textures.bezelBasaltBump,
      bumpScale: 0.052,
    });

    const cornerStoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.cornerStoneAlbedo,
      roughness: 1.0,
      roughnessMap: textures.cornerStoneRoughness,
      metalness: 0.09,
      envMapIntensity: 0.34,
      bumpMap: textures.cornerStoneBump,
      bumpScale: 0.055,
    });

    const corniceBasaltMat = new THREE.MeshStandardMaterial({
      color: 0xe6ebf2,
      map: textures.plinthMasonryAlbedo,
      roughness: 1.0,
      roughnessMap: textures.plinthMasonryRoughness,
      metalness: 0.09,
      envMapIntensity: 0.3,
      bumpMap: textures.plinthMasonryBump,
      bumpScale: 0.05,
    });

    const plinthBasaltMat = new THREE.MeshStandardMaterial({
      color: 0xc2ccd8,
      map: textures.plinthMasonryAlbedo,
      roughness: 1.0,
      roughnessMap: textures.plinthMasonryRoughness,
      metalness: 0.1,
      envMapIntensity: 0.26,
      bumpMap: textures.plinthMasonryBump,
      bumpScale: 0.048,
    });

    const darkRecessMat = new THREE.MeshStandardMaterial({
      color: 0x13171e,
      roughness: 0.92,
      metalness: 0.12,
      bumpMap: textures.basaltBump,
      bumpScale: 0.02,
    });

    // Forged & weathered brushed antique-bronze inner frame, corner armor & beveled hardware (Mockup 1 exact highlight!)
    const bronzeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffefc8,
      map: textures.bronzeArmorAlbedo,
      roughness: 0.72,
      roughnessMap: textures.bronzeArmorRoughness,
      metalness: 0.85,
      envMapIntensity: 1.15,
      bumpMap: textures.bronzeArmorBump,
      bumpScale: 0.018,
    });

    const bronzeDarkMat = new THREE.MeshStandardMaterial({
      color: 0xc8aa74,
      map: textures.bronzeArmorAlbedo,
      roughness: 0.86,
      roughnessMap: textures.bronzeArmorRoughness,
      metalness: 0.78,
      envMapIntensity: 0.88,
      bumpMap: textures.bronzeArmorBump,
      bumpScale: 0.022,
    });

    const bronzeEmberMat = new THREE.MeshStandardMaterial({
      color: 0xd6b478,
      map: textures.bronzeArmorAlbedo,
      emissive: new THREE.Color(0x883c0a),
      emissiveIntensity: 0.44,
      roughness: 0.84,
      roughnessMap: textures.bronzeArmorRoughness,
      metalness: 0.78,
      envMapIntensity: 0.85,
      bumpMap: textures.bronzeArmorBump,
      bumpScale: 0.018,
    });

    const furnaceGlowMat = new THREE.MeshBasicMaterial({
      map: textures.craterGlowDisc,
      color: 0xff7a1e,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.disposables.push(
      this.darkTileMat,
      this.lightTileMat,
      this.coreTileMat,
      this.craterDarkTileMat,
      this.craterLightTileMat,
      this.rubbleDarkMat,
      this.rubbleLightMat,
      this.magmaMat,
      this.craterGlowMat,
      this.coreGlowMat,
      this.craterStripeMat,
      this.craterStripeGlowMat,
      this.craterCrackMat,
      bezelBasaltMat,
      cornerStoneMat,
      corniceBasaltMat,
      plinthBasaltMat,
      darkRecessMat,
      bronzeTrimMat,
      bronzeDarkMat,
      bronzeEmberMat,
      furnaceGlowMat,
    );

    // 2. Monumental Terraced Basalt Pedestal with Sculpted Overhang Cornice, Fluted Buttresses & Bronze Chevrons (Mockup 1!)
    const overhangGeo = applyBoxUVScale(new THREE.BoxGeometry(10.02, 0.25, 10.02), 10.02, 0.25, 10.02, 2.4);
    const overhang = new THREE.Mesh(overhangGeo, corniceBasaltMat);
    overhang.position.set(0, -0.26, 0);
    overhang.receiveShadow = true;
    this.group.add(overhang);

    // Stepped lower stone cornice bevel shelf under the tabletop slab (Mockup 1 sculpted outer shoulder!)
    const corniceStepGeo = applyBoxUVScale(new THREE.BoxGeometry(9.72, 0.13, 9.72), 9.72, 0.13, 9.72, 2.3);
    const corniceStep = new THREE.Mesh(corniceStepGeo, plinthBasaltMat);
    corniceStep.position.set(0, -0.43, 0);
    corniceStep.receiveShadow = true;
    this.group.add(corniceStep);

    // Dark recessed shadow reveal directly beneath the sculpted cornice
    const shadowRevealGeo = new THREE.BoxGeometry(9.38, 0.16, 9.38);
    const shadowReveal = new THREE.Mesh(shadowRevealGeo, darkRecessMat);
    shadowReveal.position.set(0, -0.54, 0);
    this.group.add(shadowReveal);

    const plinthGeo = applyBoxUVScale(new THREE.BoxGeometry(9.58, 0.76, 9.58), 9.58, 0.76, 9.58, 2.4);
    const plinth = new THREE.Mesh(plinthGeo, plinthBasaltMat);
    plinth.position.set(0, -0.84, 0);
    plinth.receiveShadow = true;
    this.group.add(plinth);

    // Solid wide monolithic basalt pedestal base descending into the fiery mist (ZERO gaps between legs!)
    const subPlinthGeo = applyBoxUVScale(new THREE.BoxGeometry(8.92, 3.4, 8.92), 8.92, 3.4, 8.92, 2.5);
    const subPlinth = new THREE.Mesh(subPlinthGeo, plinthBasaltMat);
    subPlinth.position.set(0, -2.58, 0);
    this.group.add(subPlinth);

    // Sculpted vertical architectural buttress ribs + prominent stepped forged-bronze chevrons flanking Reserve Dock
    const buttressGeo = applyBoxUVScale(new THREE.BoxGeometry(0.46, 2.3, 0.38), 0.46, 2.3, 0.38, 1.9);
    const chevHorizGeo = applyBoxUVScale(new THREE.BoxGeometry(2.15, 0.13, 0.22), 2.15, 0.13, 0.22, 1.15);
    const chevHorizSubGeo = applyBoxUVScale(new THREE.BoxGeometry(1.85, 0.065, 0.18), 1.85, 0.065, 0.18, 1.15);
    const chevDiagGeo = applyBoxUVScale(new THREE.BoxGeometry(1.22, 0.125, 0.22), 1.22, 0.125, 0.22, 1.15);
    const chevVertGeo = applyBoxUVScale(new THREE.BoxGeometry(0.13, 1.85, 0.22), 0.13, 1.85, 0.22, 1.15);
    for (const side of [-1, 1]) {
      // Outer & inner vertical stone buttress columns integrated into the solid monolith
      const outerButt = new THREE.Mesh(buttressGeo, corniceBasaltMat);
      outerButt.position.set(side * 3.92, -1.8, 4.46);
      const innerButt = new THREE.Mesh(buttressGeo, plinthBasaltMat);
      innerButt.position.set(side * 2.28, -1.86, 4.44);

      // Upper stepped antique-bronze chevron inlays framing the Reserve Dock (Mockup 1 exact!)
      const hBar = new THREE.Mesh(chevHorizGeo, bronzeTrimMat);
      hBar.position.set(side * 3.08, -0.86, 4.78);
      const hSub = new THREE.Mesh(chevHorizSubGeo, bronzeDarkMat);
      hSub.position.set(side * 3.08, -1.01, 4.72);
      const dBar = new THREE.Mesh(chevDiagGeo, bronzeEmberMat);
      dBar.position.set(side * 1.94, -1.22, 4.66);
      dBar.rotation.z = side * -0.62;
      const vBar = new THREE.Mesh(chevVertGeo, bronzeEmberMat);
      vBar.position.set(side * 1.54, -2.14, 4.54);

      this.group.add(outerButt, innerButt, hBar, hSub, dBar, vBar);
    }

    // Soft recessed warm furnace under-glow tucked deep inside the pedestal beneath Reserve Dock
    const furnaceGlowGeo = new THREE.PlaneGeometry(6.6, 2.8);
    const furnaceGlow = new THREE.Mesh(furnaceGlowGeo, furnaceGlowMat);
    furnaceGlow.position.set(0, -2.35, 4.52);
    this.group.add(furnaceGlow);

    // Recessed continuous incandescent molten lava pool beneath all 64 tiles (shows cleanly through seams)
    const magmaGeo = new THREE.PlaneGeometry(8.04, 8.04);
    magmaGeo.rotateX(-Math.PI / 2);
    const magmaPlane = new THREE.Mesh(magmaGeo, this.magmaMat);
    magmaPlane.position.set(0, -0.295, 0);
    this.group.add(magmaPlane);

    // 3. Chiseled Segmented Dark-Basalt Coordinate Bezel (1:1 Ashlar Grid Alignment!) + Cornerstones + Layered Bronze Armor
    const railLongGeo = applyRailUVs(new THREE.BoxGeometry(8.22, 0.26, 0.72), 8.22, 0.26, 0.72, false);
    const railSideGeo = applyRailUVs(new THREE.BoxGeometry(0.72, 0.26, 8.22), 0.72, 0.26, 8.22, true);
    const railY = -0.095;

    const northRail = new THREE.Mesh(railLongGeo, bezelBasaltMat);
    northRail.position.set(0, railY, -4.44);
    northRail.receiveShadow = true;

    const southRail = new THREE.Mesh(railLongGeo, bezelBasaltMat);
    southRail.position.set(0, railY, 4.44);
    southRail.receiveShadow = true;

    const westRail = new THREE.Mesh(railSideGeo, bezelBasaltMat);
    westRail.position.set(-4.44, railY, 0);
    westRail.receiveShadow = true;

    const eastRail = new THREE.Mesh(railSideGeo, bezelBasaltMat);
    eastRail.position.set(4.44, railY, 0);
    eastRail.receiveShadow = true;

    this.group.add(northRail, southRail, westRail, eastRail);

    // 4 Flush Cornerstone Masonry Blocks (1:1 carved plaque UV!) seamlessly integrated into the outer bezel perimeter
    const cornerStoneGeo = new THREE.BoxGeometry(0.76, 0.264, 0.76);
    const cornerRivetGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.034, 6);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const block = new THREE.Mesh(cornerStoneGeo, cornerStoneMat);
        block.position.set(sx * 4.44, -0.094, sz * 4.44);
        block.receiveShadow = true;
        const rivet = new THREE.Mesh(cornerRivetGeo, bronzeTrimMat);
        rivet.position.set(sx * 4.5, 0.048, sz * 4.5);
        this.group.add(block, rivet);
      }
    }

    // Double-stepped antique-bronze inlay framing the 8x8 playing surface + dark recessed reveal channel
    const grooveLongGeo = new THREE.BoxGeometry(8.26, 0.265, 0.14);
    const grooveSideGeo = new THREE.BoxGeometry(0.14, 0.265, 8.26);
    const grN = new THREE.Mesh(grooveLongGeo, darkRecessMat);
    grN.position.set(0, -0.1, -4.09);
    const grS = new THREE.Mesh(grooveLongGeo, darkRecessMat);
    grS.position.set(0, -0.1, 4.09);
    const grW = new THREE.Mesh(grooveSideGeo, darkRecessMat);
    grW.position.set(-4.09, -0.1, 0);
    const grE = new THREE.Mesh(grooveSideGeo, darkRecessMat);
    grE.position.set(4.09, -0.1, 0);
    this.group.add(grN, grS, grW, grE);

    const innerBrassLong = applyBoxUVScale(new THREE.BoxGeometry(8.14, 0.282, 0.056), 8.14, 0.282, 0.056, 1.2);
    const innerBrassSide = applyBoxUVScale(new THREE.BoxGeometry(0.056, 0.282, 8.06), 0.056, 0.282, 8.06, 1.2);
    const outerInlayLong = applyBoxUVScale(new THREE.BoxGeometry(8.38, 0.278, 0.04), 8.38, 0.278, 0.04, 1.2);
    const outerInlaySide = applyBoxUVScale(new THREE.BoxGeometry(0.04, 0.278, 8.32), 0.04, 0.278, 8.32, 1.2);

    const ibN = new THREE.Mesh(innerBrassLong, bronzeTrimMat);
    ibN.position.set(0, -0.088, -4.045);
    const ibS = new THREE.Mesh(innerBrassLong, bronzeTrimMat);
    ibS.position.set(0, -0.088, 4.045);
    const ibW = new THREE.Mesh(innerBrassSide, bronzeTrimMat);
    ibW.position.set(-4.045, -0.088, 0);
    const ibE = new THREE.Mesh(innerBrassSide, bronzeTrimMat);
    ibE.position.set(4.045, -0.088, 0);

    const oiN = new THREE.Mesh(outerInlayLong, bronzeDarkMat);
    oiN.position.set(0, -0.088, -4.165);
    const oiS = new THREE.Mesh(outerInlayLong, bronzeDarkMat);
    oiS.position.set(0, -0.088, 4.165);
    const oiW = new THREE.Mesh(outerInlaySide, bronzeDarkMat);
    oiW.position.set(-4.165, -0.088, 0);
    const oiE = new THREE.Mesh(outerInlaySide, bronzeDarkMat);
    oiE.position.set(4.165, -0.088, 0);
    this.group.add(ibN, ibS, ibW, ibE, oiN, oiS, oiW, oiE);

    // Outer perimeter antique-bronze stepped bevel lip
    const outerLipLong = applyBoxUVScale(new THREE.BoxGeometry(9.74, 0.14, 0.11), 9.74, 0.14, 0.11, 1.25);
    const outerLipSide = applyBoxUVScale(new THREE.BoxGeometry(0.11, 0.14, 9.66), 0.11, 0.14, 9.66, 1.25);
    const olN = new THREE.Mesh(outerLipLong, bronzeDarkMat);
    olN.position.set(0, -0.155, -4.84);
    const olS = new THREE.Mesh(outerLipLong, bronzeDarkMat);
    olS.position.set(0, -0.155, 4.84);
    const olW = new THREE.Mesh(outerLipSide, bronzeDarkMat);
    olW.position.set(-4.84, -0.155, 0);
    const olE = new THREE.Mesh(outerLipSide, bronzeDarkMat);
    olE.position.set(4.84, -0.155, 0);
    this.group.add(olN, olS, olW, olE);

    // Sculpted 2-tier L-shaped forged bronze corner armor brackets (front-left, front-right, back corners)
    const cornerFrontBarGeo = applyBoxUVScale(new THREE.BoxGeometry(1.92, 0.2, 0.24), 1.92, 0.2, 0.24, 1.15);
    const cornerFrontCapGeo = applyBoxUVScale(new THREE.BoxGeometry(1.72, 0.085, 0.14), 1.72, 0.085, 0.14, 1.15);
    const cornerSideBarGeo = applyBoxUVScale(new THREE.BoxGeometry(0.24, 0.2, 1.62), 0.24, 0.2, 1.62, 1.15);
    const cornerSideCapGeo = applyBoxUVScale(new THREE.BoxGeometry(0.14, 0.085, 1.42), 0.14, 0.085, 1.42, 1.15);
    const cornerJointGeo = applyBoxUVScale(new THREE.BoxGeometry(0.28, 0.22, 0.28), 0.28, 0.22, 0.28, 1.0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const frontBar = new THREE.Mesh(cornerFrontBarGeo, bronzeDarkMat);
        frontBar.position.set(sx * 4.02, -0.19, sz * 4.9);
        const frontCap = new THREE.Mesh(cornerFrontCapGeo, bronzeTrimMat);
        frontCap.position.set(sx * 4.02, -0.072, sz * 4.89);

        const sideBar = new THREE.Mesh(cornerSideBarGeo, bronzeDarkMat);
        sideBar.position.set(sx * 4.9, -0.19, sz * 4.18);
        const sideCap = new THREE.Mesh(cornerSideCapGeo, bronzeTrimMat);
        sideCap.position.set(sx * 4.89, -0.072, sz * 4.18);

        // Reinforced miter corner cap fusing the front & side bronze L-arms cleanly
        const joint = new THREE.Mesh(cornerJointGeo, bronzeTrimMat);
        joint.position.set(sx * 4.91, -0.165, sz * 4.91);
        this.group.add(frontBar, frontCap, sideBar, sideCap, joint);
      }
    }

    // Stepped 3-tier Mid-Side Forged Bronze Lock Clasps on West & East (iconic Mockup 1 architectural lugs!)
    const midLugBaseGeo = applyBoxUVScale(new THREE.BoxGeometry(0.32, 0.24, 1.14), 0.32, 0.24, 1.14, 1.1);
    const midLugMidGeo = applyBoxUVScale(new THREE.BoxGeometry(0.27, 0.12, 0.9), 0.27, 0.12, 0.9, 1.1);
    const midLugCapGeo = applyBoxUVScale(new THREE.BoxGeometry(0.22, 0.075, 0.62), 0.22, 0.075, 0.62, 1.1);
    for (const sx of [-1, 1]) {
      const base = new THREE.Mesh(midLugBaseGeo, bronzeDarkMat);
      base.position.set(sx * 4.92, -0.16, 0);
      const mid = new THREE.Mesh(midLugMidGeo, bronzeDarkMat);
      mid.position.set(sx * 4.9, -0.03, 0);
      const cap = new THREE.Mesh(midLugCapGeo, bronzeTrimMat);
      cap.position.set(sx * 4.89, 0.04, 0);
      this.group.add(base, mid, cap);
    }

    // Front-center recessed architectural deck notch & metallic louver bracket above Reserve Dock!
    const deckBracketGeo = new THREE.BoxGeometry(2.35, 0.18, 0.26);
    const deckBracket = new THREE.Mesh(deckBracketGeo, darkRecessMat);
    deckBracket.position.set(0, -0.17, 4.9);
    const deckLouverGeo = applyBoxUVScale(new THREE.BoxGeometry(1.9, 0.055, 0.12), 1.9, 0.055, 0.12, 1.1);
    const deckLouverTop = new THREE.Mesh(deckLouverGeo, bronzeTrimMat);
    deckLouverTop.position.set(0, -0.09, 4.94);
    const deckLouverBot = new THREE.Mesh(deckLouverGeo, bronzeDarkMat);
    deckLouverBot.position.set(0, -0.22, 4.94);
    this.group.add(deckBracket, deckLouverTop, deckLouverBot);

    // 4. Etched Antique-Bronze A-H and 1-8 Coordinate Labels on the Chiseled Basalt Rails
    const fileLabelMat = new THREE.MeshBasicMaterial({
      map: textures.filesLabel,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const rankLabelMat = new THREE.MeshBasicMaterial({
      map: textures.ranksLabel,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const fileStripGeo = new THREE.PlaneGeometry(8.0, 0.46);
    fileStripGeo.rotateX(-Math.PI / 2);
    const southLabels = new THREE.Mesh(fileStripGeo, fileLabelMat);
    southLabels.position.set(0, 0.044, 4.46);
    this.group.add(southLabels);

    const rankStripGeo = new THREE.PlaneGeometry(0.46, 8.0);
    rankStripGeo.rotateX(-Math.PI / 2);
    const westLabels = new THREE.Mesh(rankStripGeo, rankLabelMat);
    westLabels.position.set(-4.46, 0.044, 0);
    const eastLabels = new THREE.Mesh(rankStripGeo, rankLabelMat);
    eastLabels.position.set(4.46, 0.044, 0);
    this.group.add(westLabels, eastLabels);

    // 5. 64 Flush Architectural Tiles + 3D Recessed Core Vent Collars + Dense Angular Shattered Crater Slabs
    const tileGeo = new THREE.BoxGeometry(0.988, 0.28, 0.988);
    // Flat-topped 5-sided, 6-sided, and small wedge stone slabs for rich shattered craters
    const slabPentGeo = new THREE.CylinderGeometry(0.21, 0.24, 0.14, 5);
    const slabHexGeo = new THREE.CylinderGeometry(0.23, 0.26, 0.13, 6);
    const slabShardGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.11, 5);

    // 3D beveled octagonal bronze vent collar for Volatile Core tiles
    const coreRingGeo = new THREE.TorusGeometry(0.27, 0.028, 6, 8);
    coreRingGeo.rotateX(Math.PI / 2);
    coreRingGeo.rotateY(Math.PI / 8);
    const coreCornerPinGeo = new THREE.BoxGeometry(0.08, 0.032, 0.08);

    const glowPlaneGeo = new THREE.PlaneGeometry(1.62, 1.62);
    glowPlaneGeo.rotateX(-Math.PI / 2);
    const craterSmokeGeo = new THREE.PlaneGeometry(1.55, 1.55);
    const craterSmokeMat = new THREE.MeshBasicMaterial({
      map: textures.smokePuff,
      color: 0xe6d4c4,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    });
    const proxyGeo = new THREE.PlaneGeometry(0.99, 0.99);
    proxyGeo.rotateX(-Math.PI / 2);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

    // Crater perimeter caution border & bold radiating forked crack geometries
    this.perimeterBarHGeo = new THREE.PlaneGeometry(1.08, 0.13);
    this.perimeterBarHGeo.rotateX(-Math.PI / 2);
    this.perimeterBarVGeo = new THREE.PlaneGeometry(1.08, 0.13);
    this.perimeterBarVGeo.rotateX(-Math.PI / 2);
    this.perimeterBarVGeo.rotateY(Math.PI / 2);
    this.perimeterGlowHGeo = new THREE.PlaneGeometry(1.22, 0.32);
    this.perimeterGlowHGeo.rotateX(-Math.PI / 2);
    this.perimeterGlowVGeo = new THREE.PlaneGeometry(1.22, 0.32);
    this.perimeterGlowVGeo.rotateX(-Math.PI / 2);
    this.perimeterGlowVGeo.rotateY(Math.PI / 2);
    this.crackDecalGeo = new THREE.PlaneGeometry(1.42, 1.05);
    this.crackDecalGeo.rotateX(-Math.PI / 2);

    this.group.add(this.craterPerimeterGroup);

    for (let x = 0; x < 8; x += 1) {
      for (let y = 0; y < 8; y += 1) {
        const isLight = (x + y) % 2 === 1;
        const coord: Coord = { x, y };
        const key = coordKey(coord);
        const worldPos = boardToWorld(coord, -0.14);

        const tileMesh = new THREE.Mesh(
          tileGeo,
          isLight ? this.lightTileMat : this.darkTileMat,
        );
        tileMesh.position.copy(worldPos);
        tileMesh.rotation.y = (((x * 7 + y * 13) % 4) * Math.PI) / 2;
        tileMesh.receiveShadow = true;
        this.group.add(tileMesh);

        // 3D Sculpted Bronze Furnace Vent Frame for Volatile Cores
        const coreFrameGroup = new THREE.Group();
        coreFrameGroup.position.set(worldPos.x, 0.022, worldPos.z);
        coreFrameGroup.visible = false;
        const ring = new THREE.Mesh(coreRingGeo, bronzeTrimMat);
        coreFrameGroup.add(ring);
        for (const cx of [-0.34, 0.34]) {
          for (const cz of [-0.34, 0.34]) {
            const pin = new THREE.Mesh(coreCornerPinGeo, bronzeDarkMat);
            pin.position.set(cx, -0.004, cz);
            coreFrameGroup.add(pin);
          }
        }
        this.group.add(coreFrameGroup);

        // Rim-hugging shattered stone shards matching tile polarity so the crater center stays crisp and readable
        const rubbleGroup = new THREE.Group();
        rubbleGroup.position.set(worldPos.x, -0.115, worldPos.z);
        rubbleGroup.visible = false;
        const seed = (x * 17 + y * 31 + 5) % 19;
        const rubbleMatForTile = isLight ? this.rubbleLightMat : this.rubbleDarkMat;
        const slabs: ReadonlyArray<[number, number, number, number, number]> = [
          [-0.36, 0.03, -0.35, 0.72, 0],
          [0.35, 0.025, -0.34, 0.68, 1],
          [-0.35, 0.03, 0.36, 0.7, 1],
          [0.36, 0.025, 0.34, 0.66, 0],
          [0.01, 0.02, -0.4, 0.56, 2],
          [-0.02, 0.02, 0.4, 0.54, 2],
        ];
        slabs.forEach(([ox, oy, oz, sc, geoType], idx) => {
          const geo =
            geoType === 0 ? slabPentGeo : geoType === 1 ? slabHexGeo : slabShardGeo;
          const chunk = new THREE.Mesh(geo, rubbleMatForTile);
          chunk.position.set(ox, oy, oz);
          chunk.scale.set(sc, 0.42 + ((seed + idx) % 3) * 0.12, sc * 0.92);
          chunk.rotation.set(
            ((seed + idx * 3) % 5) * 0.12 - 0.24,
            ((seed * 2 + idx * 5) % 7) * 0.88,
            ((seed + idx * 2) % 5) * 0.12 - 0.24,
          );
          chunk.castShadow = castShadows;
          chunk.receiveShadow = true;
          rubbleGroup.add(chunk);
        });
        this.group.add(rubbleGroup);

        // Additive radial volcanic heat bloom hovering over craters & volatile cores
        const glowPlane = new THREE.Mesh(glowPlaneGeo, this.craterGlowMat);
        glowPlane.position.set(worldPos.x, -0.02, worldPos.z);
        glowPlane.visible = false;
        this.group.add(glowPlane);

        // Persistent gently-rising wispy volcanic smoke curling out of active craters (Mockup 1!)
        const smokePlane = new THREE.Mesh(craterSmokeGeo, craterSmokeMat);
        smokePlane.position.set(worldPos.x, 0.45, worldPos.z);
        smokePlane.visible = false;
        this.group.add(smokePlane);

        this.tiles.set(key, {
          coord,
          key,
          isLight,
          mesh: tileMesh,
          rubbleGroup,
          coreFrameGroup,
          glowPlane,
          smokePlane,
          smokePhase: (x * 1.37 + y * 2.13) % (Math.PI * 2),
          targetY: -0.14,
          currentY: -0.14,
          currentHazard: 'none',
        });

        const proxy = new THREE.Mesh(proxyGeo, proxyMat);
        proxy.position.set(worldPos.x, 0.01, worldPos.z);
        proxy.userData.coord = coord;
        this.group.add(proxy);
        this.raycastProxies.push(proxy);
      }
    }

    // 6. Crisp Hover Reticle
    const hoverGeo = new THREE.RingGeometry(0.43, 0.48, 4);
    hoverGeo.rotateX(-Math.PI / 2);
    hoverGeo.rotateY(Math.PI / 4);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0xffd578,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    this.hoverOutlineMesh = new THREE.Mesh(hoverGeo, hoverMat);
    this.hoverOutlineMesh.visible = false;
    this.hoverOutlineMesh.position.y = 0.028;
    this.group.add(this.hoverOutlineMesh);

    this.disposables.push(
      overhangGeo,
      corniceStepGeo,
      shadowRevealGeo,
      plinthGeo,
      subPlinthGeo,
      buttressGeo,
      chevHorizGeo,
      chevHorizSubGeo,
      chevDiagGeo,
      chevVertGeo,
      furnaceGlowGeo,
      magmaGeo,
      railLongGeo,
      railSideGeo,
      cornerStoneGeo,
      cornerRivetGeo,
      grooveLongGeo,
      grooveSideGeo,
      innerBrassLong,
      innerBrassSide,
      outerInlayLong,
      outerInlaySide,
      outerLipLong,
      outerLipSide,
      cornerFrontBarGeo,
      cornerFrontCapGeo,
      cornerSideBarGeo,
      cornerSideCapGeo,
      cornerJointGeo,
      midLugBaseGeo,
      midLugMidGeo,
      midLugCapGeo,
      deckBracketGeo,
      deckLouverGeo,
      fileLabelMat,
      rankLabelMat,
      fileStripGeo,
      rankStripGeo,
      tileGeo,
      slabPentGeo,
      slabHexGeo,
      slabShardGeo,
      coreRingGeo,
      coreCornerPinGeo,
      glowPlaneGeo,
      craterSmokeGeo,
      craterSmokeMat,
      proxyGeo,
      proxyMat,
      this.perimeterBarHGeo,
      this.perimeterBarVGeo,
      this.perimeterGlowHGeo,
      this.perimeterGlowVGeo,
      this.crackDecalGeo,
      hoverGeo,
      hoverMat,
    );
  }

  private rebuildCraterPerimeter(): void {
    while (this.craterPerimeterGroup.children.length > 0) {
      this.craterPerimeterGroup.remove(
        this.craterPerimeterGroup.children[this.craterPerimeterGroup.children.length - 1],
      );
    }

    const craterSet = new Set<string>();
    for (const [key, tile] of this.tiles) {
      if (tile.currentHazard === 'crater') craterSet.add(key);
    }
    if (craterSet.size === 0) return;

    const borderY = 0.046;
    const glowY = 0.036;
    const crackY = 0.022;

    for (const key of craterSet) {
      const tile = this.tiles.get(key)!;
      const { x, y } = tile.coord;
      const pos = boardToWorld(tile.coord, 0);

      const hasNorth = craterSet.has(coordKey({ x, y: y + 1 }));
      const hasSouth = craterSet.has(coordKey({ x, y: y - 1 }));
      const hasWest = craterSet.has(coordKey({ x: x - 1, y }));
      const hasEast = craterSet.has(coordKey({ x: x + 1, y }));

      const crackFlip = (x + y) % 2 === 0 ? 1 : -1;

      if (!hasNorth) {
        const glow = new THREE.Mesh(this.perimeterGlowHGeo, this.craterStripeGlowMat);
        glow.position.set(pos.x, glowY, pos.z - 0.485);
        const bar = new THREE.Mesh(this.perimeterBarHGeo, this.craterStripeMat);
        bar.position.set(pos.x, borderY, pos.z - 0.485);
        this.craterPerimeterGroup.add(glow, bar);
        if (y < 7) {
          const crack = new THREE.Mesh(this.crackDecalGeo, this.craterCrackMat);
          crack.position.set(pos.x, crackY, pos.z - 0.96);
          crack.scale.x = crackFlip;
          this.craterPerimeterGroup.add(crack);
        }
      }
      if (!hasSouth) {
        const glow = new THREE.Mesh(this.perimeterGlowHGeo, this.craterStripeGlowMat);
        glow.position.set(pos.x, glowY, pos.z + 0.485);
        const bar = new THREE.Mesh(this.perimeterBarHGeo, this.craterStripeMat);
        bar.position.set(pos.x, borderY, pos.z + 0.485);
        this.craterPerimeterGroup.add(glow, bar);
        if (y > 0) {
          const crack = new THREE.Mesh(this.crackDecalGeo, this.craterCrackMat);
          crack.position.set(pos.x, crackY, pos.z + 0.96);
          crack.rotation.y = Math.PI;
          crack.scale.x = -crackFlip;
          this.craterPerimeterGroup.add(crack);
        }
      }
      if (!hasWest) {
        const glow = new THREE.Mesh(this.perimeterGlowVGeo, this.craterStripeGlowMat);
        glow.position.set(pos.x - 0.485, glowY, pos.z);
        const bar = new THREE.Mesh(this.perimeterBarVGeo, this.craterStripeMat);
        bar.position.set(pos.x - 0.485, borderY, pos.z);
        this.craterPerimeterGroup.add(glow, bar);
        if (x > 0) {
          const crack = new THREE.Mesh(this.crackDecalGeo, this.craterCrackMat);
          crack.position.set(pos.x - 0.96, crackY, pos.z);
          crack.rotation.y = Math.PI / 2;
          crack.scale.x = crackFlip;
          this.craterPerimeterGroup.add(crack);
        }
      }
      if (!hasEast) {
        const glow = new THREE.Mesh(this.perimeterGlowVGeo, this.craterStripeGlowMat);
        glow.position.set(pos.x + 0.485, glowY, pos.z);
        const bar = new THREE.Mesh(this.perimeterBarVGeo, this.craterStripeMat);
        bar.position.set(pos.x + 0.485, borderY, pos.z);
        this.craterPerimeterGroup.add(glow, bar);
        if (x < 7) {
          const crack = new THREE.Mesh(this.crackDecalGeo, this.craterCrackMat);
          crack.position.set(pos.x + 0.96, crackY, pos.z);
          crack.rotation.y = -Math.PI / 2;
          crack.scale.x = -crackFlip;
          this.craterPerimeterGroup.add(crack);
        }
      }
    }
  }

  public getCraterCentroid(): { count: number; x: number; z: number } {
    let count = 0;
    let sumX = 0;
    let sumZ = 0;
    for (const tile of this.tiles.values()) {
      if (tile.currentHazard === 'crater') {
        count += 1;
        sumX += tile.mesh.position.x;
        sumZ += tile.mesh.position.z;
      }
    }
    return count > 0 ? { count, x: sumX / count, z: sumZ / count } : { count: 0, x: 0, z: 0 };
  }

  public syncHazards(hazards: Record<string, TileHazard>, instant = false): void {
    let cratersChanged = instant;
    for (const [key, tile] of this.tiles) {
      const nextHazard: TileHazard = hazards[key] ?? 'none';
      if (tile.currentHazard !== nextHazard || instant) {
        if (tile.currentHazard === 'crater' || nextHazard === 'crater') {
          cratersChanged = true;
        }
        tile.currentHazard = nextHazard;
        if (nextHazard === 'volatile_core') {
          tile.mesh.material = this.coreTileMat;
          tile.targetY = -0.12;
          tile.rubbleGroup.visible = false;
          tile.coreFrameGroup.visible = true;
          tile.smokePlane.visible = false;
          tile.glowPlane.material = this.coreGlowMat;
          tile.glowPlane.position.y = 0.028;
          tile.glowPlane.scale.set(0.66, 0.66, 1);
          tile.glowPlane.visible = true;
        } else if (nextHazard === 'crater') {
          tile.mesh.material = tile.isLight
            ? this.craterLightTileMat
            : this.craterDarkTileMat;
          tile.targetY = -0.205;
          tile.rubbleGroup.visible = true;
          tile.coreFrameGroup.visible = false;
          tile.smokePlane.visible = (tile.coord.x + tile.coord.y) % 2 === 0;
          tile.glowPlane.material = this.craterGlowMat;
          tile.glowPlane.position.y = -0.05;
          tile.glowPlane.scale.set(0.92, 0.92, 1);
          tile.glowPlane.visible = true;
        } else {
          tile.mesh.material = tile.isLight ? this.lightTileMat : this.darkTileMat;
          tile.targetY = -0.14;
          tile.rubbleGroup.visible = false;
          tile.coreFrameGroup.visible = false;
          tile.smokePlane.visible = false;
          tile.glowPlane.visible = false;
        }
        if (instant) {
          tile.currentY = tile.targetY;
          tile.mesh.position.y = tile.currentY;
        }
      }
    }
    if (cratersChanged) {
      this.rebuildCraterPerimeter();
    }
  }

  public depressTiles(coords: Coord[]): void {
    for (const c of coords) {
      const tile = this.tiles.get(coordKey(c));
      if (!tile) continue;
      tile.currentHazard = 'crater';
      tile.mesh.material = tile.isLight
        ? this.craterLightTileMat
        : this.craterDarkTileMat;
      tile.targetY = -0.205;
      tile.rubbleGroup.visible = true;
      tile.coreFrameGroup.visible = false;
      tile.smokePlane.visible = (tile.coord.x + tile.coord.y) % 2 === 0;
      tile.glowPlane.material = this.craterGlowMat;
      tile.glowPlane.position.y = -0.05;
      tile.glowPlane.scale.set(0.92, 0.92, 1);
      tile.glowPlane.visible = true;
    }
    this.rebuildCraterPerimeter();
  }

  public setHoveredCoord(coord: Coord | null): void {
    if (!coord) {
      this.hoverOutlineMesh.visible = false;
      return;
    }
    const pos = boardToWorld(coord, 0.028);
    this.hoverOutlineMesh.position.copy(pos);
    this.hoverOutlineMesh.visible = true;
  }

  public update(dt: number, elapsed: number, cameraPos?: THREE.Vector3): void {
    const pulse = Math.sin(elapsed * 3.6);
    this.coreTileMat.emissiveIntensity = 1.38 + Math.sin(elapsed * 3.4) * 0.36;
    this.magmaMat.emissiveIntensity = 2.5 + Math.sin(elapsed * 2.8) * 0.4;
    this.craterDarkTileMat.emissiveIntensity = 0.24 + pulse * 0.06;
    this.craterLightTileMat.emissiveIntensity = 0.19 + pulse * 0.04;
    this.craterGlowMat.opacity = 0.13 + Math.sin(elapsed * 4.4) * 0.03;
    this.craterStripeGlowMat.opacity = 0.42 + Math.sin(elapsed * 5.2) * 0.12;
    this.coreGlowMat.opacity = 0.28 + Math.sin(elapsed * 3.4) * 0.1;

    const lambda = 1 - Math.exp(-15 * dt);
    for (const tile of this.tiles.values()) {
      if (Math.abs(tile.currentY - tile.targetY) > 0.001) {
        tile.currentY += (tile.targetY - tile.currentY) * lambda;
        tile.mesh.position.y = tile.currentY;
      }
      if (tile.smokePlane.visible) {
        const wave = Math.sin(elapsed * 0.9 + tile.smokePhase);
        tile.smokePlane.position.y = 0.52 + (wave * 0.5 + 0.5) * 0.36;
        const s = 0.95 + (wave * 0.5 + 0.5) * 0.35;
        tile.smokePlane.scale.set(s, s, 1);
        if (cameraPos) {
          tile.smokePlane.lookAt(cameraPos);
        }
      }
    }
  }

  public dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables.length = 0;
  }
}
