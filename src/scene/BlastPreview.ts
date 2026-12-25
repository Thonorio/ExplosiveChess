import * as THREE from 'three';
import type { DetonationPreview } from '../engine/detonation';
import { type Coord, type MoveOption, coordKey } from '../engine/types';
import { boardToWorld } from './BoardMonolith';
import type { ProceduralTexturePack } from './textures';

export class BlastPreviewLayer {
  public readonly group = new THREE.Group();

  private moveMarkersGroup = new THREE.Group();
  private blastZonesGroup = new THREE.Group();
  private chainArcsGroup = new THREE.Group();

  private quietDotGeo: THREE.CylinderGeometry;
  private captureRingGeo: THREE.RingGeometry;
  private deployRingGeo: THREE.RingGeometry;
  private blastFillGeo: THREE.PlaneGeometry;
  private perimeterBarHGeo: THREE.PlaneGeometry;
  private perimeterBarVGeo: THREE.PlaneGeometry;
  private perimeterGlowHGeo: THREE.PlaneGeometry;
  private perimeterGlowVGeo: THREE.PlaneGeometry;

  private quietDotMat: THREE.MeshBasicMaterial;
  private captureRingMat: THREE.MeshBasicMaterial;
  private deployRingMat: THREE.MeshBasicMaterial;
  private blastFillMat: THREE.MeshBasicMaterial;
  private chainFillMat: THREE.MeshBasicMaterial;
  private perimeterStripeMat: THREE.MeshBasicMaterial;
  private perimeterGlowMat: THREE.MeshBasicMaterial;
  private arcMat: THREE.LineBasicMaterial;

  constructor(textures: ProceduralTexturePack) {
    this.group.add(this.moveMarkersGroup, this.blastZonesGroup, this.chainArcsGroup);

    this.quietDotGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16);
    this.captureRingGeo = new THREE.RingGeometry(0.35, 0.46, 4);
    this.captureRingGeo.rotateX(-Math.PI / 2);
    this.captureRingGeo.rotateY(Math.PI / 4);

    this.deployRingGeo = new THREE.RingGeometry(0.31, 0.42, 6);
    this.deployRingGeo.rotateX(-Math.PI / 2);

    this.blastFillGeo = new THREE.PlaneGeometry(0.96, 0.96);
    this.blastFillGeo.rotateX(-Math.PI / 2);

    // Outer perimeter hazard caution strips + additive amber glow underlay (Mockup 1!)
    this.perimeterBarHGeo = new THREE.PlaneGeometry(1.08, 0.13);
    this.perimeterBarHGeo.rotateX(-Math.PI / 2);

    this.perimeterBarVGeo = new THREE.PlaneGeometry(1.08, 0.13);
    this.perimeterBarVGeo.rotateX(-Math.PI / 2);
    this.perimeterBarVGeo.rotateY(Math.PI / 2);

    this.perimeterGlowHGeo = new THREE.PlaneGeometry(1.16, 0.28);
    this.perimeterGlowHGeo.rotateX(-Math.PI / 2);

    this.perimeterGlowVGeo = new THREE.PlaneGeometry(1.16, 0.28);
    this.perimeterGlowVGeo.rotateX(-Math.PI / 2);
    this.perimeterGlowVGeo.rotateY(Math.PI / 2);

    this.quietDotMat = new THREE.MeshBasicMaterial({
      color: 0xe6c882,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.captureRingMat = new THREE.MeshBasicMaterial({
      color: 0xff6229,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    this.deployRingMat = new THREE.MeshBasicMaterial({
      color: 0x5ee0a8,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.blastFillMat = new THREE.MeshBasicMaterial({
      color: 0xff7b1c,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.chainFillMat = new THREE.MeshBasicMaterial({
      color: 0xff4016,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.perimeterStripeMat = new THREE.MeshBasicMaterial({
      map: textures.hazardBorderStrip,
      color: 0xffca54,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    this.perimeterGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff8c1a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.arcMat = new THREE.LineBasicMaterial({
      color: 0xffd868,
      transparent: true,
      opacity: 0.96,
    });
  }

  private clearGroup(g: THREE.Group, disposeGeos = false): void {
    while (g.children.length > 0) {
      const child = g.children[g.children.length - 1];
      g.remove(child);
      if (disposeGeos && (child as THREE.Line).geometry) {
        (child as THREE.Line).geometry.dispose();
      }
    }
  }

  public setLegalMoves(moves: MoveOption[], deployCoords: Coord[]): void {
    this.clearGroup(this.moveMarkersGroup);

    for (const move of moves) {
      const pos = boardToWorld(move.to, 0.032);
      if (move.isCapture) {
        const ring = new THREE.Mesh(this.captureRingGeo, this.captureRingMat);
        ring.position.copy(pos);
        this.moveMarkersGroup.add(ring);
      } else {
        const dot = new THREE.Mesh(this.quietDotGeo, this.quietDotMat);
        dot.position.copy(pos);
        this.moveMarkersGroup.add(dot);
      }
    }

    for (const c of deployCoords) {
      const pos = boardToWorld(c, 0.034);
      const ring = new THREE.Mesh(this.deployRingGeo, this.deployRingMat);
      ring.position.copy(pos);
      this.moveMarkersGroup.add(ring);
    }
  }

  public setBlastPreview(preview: DetonationPreview | null): void {
    this.clearGroup(this.blastZonesGroup);
    this.clearGroup(this.chainArcsGroup, true);

    if (!preview || preview.steps.length === 0) return;

    const unionCoords = new Map<string, { coord: Coord; stepIndex: number }>();

    preview.steps.forEach((step, stepIndex) => {
      for (const tile of step.affectedTiles) {
        const key = coordKey(tile);
        if (!unionCoords.has(key)) {
          unionCoords.set(key, { coord: tile, stepIndex });
        }
      }

      // Draw glowing parabolic energy arcs from blast center to triggered Volatile Cores
      const fromPos = boardToWorld(step.center, 0.24);
      for (const coreCoord of step.triggeredCoreCoords) {
        const toPos = boardToWorld(coreCoord, 0.24);
        const mid = fromPos.clone().lerp(toPos, 0.5);
        mid.y += 1.0;
        const curve = new THREE.QuadraticBezierCurve3(fromPos, mid, toPos);
        const points = curve.getPoints(16);
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const arc = new THREE.Line(geo, this.arcMat);
        this.chainArcsGroup.add(arc);
      }
    });

    // Render translucent molten fill + outer glowing perimeter hazard caution bars around the union
    for (const { coord, stepIndex } of unionCoords.values()) {
      const pos = boardToWorld(coord, 0.038);
      const fill = new THREE.Mesh(
        this.blastFillGeo,
        stepIndex === 0 ? this.blastFillMat : this.chainFillMat,
      );
      fill.position.copy(pos);
      this.blastZonesGroup.add(fill);

      const hasNorth = unionCoords.has(coordKey({ x: coord.x, y: coord.y + 1 }));
      const hasSouth = unionCoords.has(coordKey({ x: coord.x, y: coord.y - 1 }));
      const hasEast = unionCoords.has(coordKey({ x: coord.x + 1, y: coord.y }));
      const hasWest = unionCoords.has(coordKey({ x: coord.x - 1, y: coord.y }));

      const borderY = 0.058;
      const glowY = 0.049;
      if (!hasNorth) {
        const glow = new THREE.Mesh(this.perimeterGlowHGeo, this.perimeterGlowMat);
        glow.position.set(pos.x, glowY, pos.z - 0.47);
        const bar = new THREE.Mesh(this.perimeterBarHGeo, this.perimeterStripeMat);
        bar.position.set(pos.x, borderY, pos.z - 0.47);
        this.blastZonesGroup.add(glow, bar);
      }
      if (!hasSouth) {
        const glow = new THREE.Mesh(this.perimeterGlowHGeo, this.perimeterGlowMat);
        glow.position.set(pos.x, glowY, pos.z + 0.47);
        const bar = new THREE.Mesh(this.perimeterBarHGeo, this.perimeterStripeMat);
        bar.position.set(pos.x, borderY, pos.z + 0.47);
        this.blastZonesGroup.add(glow, bar);
      }
      if (!hasWest) {
        const glow = new THREE.Mesh(this.perimeterGlowVGeo, this.perimeterGlowMat);
        glow.position.set(pos.x - 0.47, glowY, pos.z);
        const bar = new THREE.Mesh(this.perimeterBarVGeo, this.perimeterStripeMat);
        bar.position.set(pos.x - 0.47, borderY, pos.z);
        this.blastZonesGroup.add(glow, bar);
      }
      if (!hasEast) {
        const glow = new THREE.Mesh(this.perimeterGlowVGeo, this.perimeterGlowMat);
        glow.position.set(pos.x + 0.47, glowY, pos.z);
        const bar = new THREE.Mesh(this.perimeterBarVGeo, this.perimeterStripeMat);
        bar.position.set(pos.x + 0.47, borderY, pos.z);
        this.blastZonesGroup.add(glow, bar);
      }
    }
  }

  public update(elapsed: number): void {
    this.perimeterStripeMat.opacity = 0.86 + Math.sin(elapsed * 7.5) * 0.14;
    this.perimeterGlowMat.opacity = 0.34 + Math.sin(elapsed * 7.5) * 0.16;
    this.blastFillMat.opacity = 0.18 + Math.sin(elapsed * 6.0) * 0.06;
    this.chainFillMat.opacity = 0.24 + Math.sin(elapsed * 7.2 + 0.9) * 0.07;
    this.captureRingMat.opacity = 0.76 + Math.sin(elapsed * 5.2) * 0.2;
    this.deployRingMat.opacity = 0.74 + Math.sin(elapsed * 4.5) * 0.2;
  }

  public dispose(): void {
    this.clearGroup(this.moveMarkersGroup);
    this.clearGroup(this.blastZonesGroup);
    this.clearGroup(this.chainArcsGroup, true);
    this.quietDotGeo.dispose();
    this.captureRingGeo.dispose();
    this.deployRingGeo.dispose();
    this.blastFillGeo.dispose();
    this.perimeterBarHGeo.dispose();
    this.perimeterBarVGeo.dispose();
    this.perimeterGlowHGeo.dispose();
    this.perimeterGlowVGeo.dispose();
    this.quietDotMat.dispose();
    this.captureRingMat.dispose();
    this.deployRingMat.dispose();
    this.blastFillMat.dispose();
    this.chainFillMat.dispose();
    this.perimeterStripeMat.dispose();
    this.perimeterGlowMat.dispose();
    this.arcMat.dispose();
  }
}
