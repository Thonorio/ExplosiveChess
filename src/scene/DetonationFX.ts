import * as THREE from 'three';
import type { Coord } from '../engine/types';
import { boardToWorldInto } from './BoardMonolith';
import type { ProceduralTexturePack } from './textures';

interface EmberParticle {
  active: boolean;
  ambient: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotSpeed: THREE.Vector3;
  age: number;
  maxAge: number;
  baseScale: number;
}

interface SmokeParticle {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
}

interface FlashDisc {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
}

const TOTAL_EMBERS = 220;
const AMBIENT_COUNT = 92;
const SMOKE_POOL = 24;
const FLASH_POOL = 8;

const _dummy = new THREE.Object3D();
const _origin = new THREE.Vector3();
const _colorHot = new THREE.Color(0xffe994);
const _colorMid = new THREE.Color(0xff8e24);
const _colorCool = new THREE.Color(0xc83a0a);
const _scratchColor = new THREE.Color();

export class DetonationFX {
  public readonly group = new THREE.Group();
  public trauma = 0;
  public hitStopRemaining = 0;

  private emberMesh: THREE.InstancedMesh;
  private emberGeo: THREE.OctahedronGeometry;
  private emberMat: THREE.MeshBasicMaterial;
  private embers: EmberParticle[] = [];
  private nextBurstIdx = AMBIENT_COUNT;

  private smokeGeo: THREE.PlaneGeometry;
  private smokes: SmokeParticle[] = [];
  private nextSmokeIdx = 0;

  private flashGeo: THREE.PlaneGeometry;
  private flashes: FlashDisc[] = [];

  private flashLight: THREE.PointLight;
  private flashIntensity = 0;

  constructor(textures: ProceduralTexturePack) {
    // 1. Pooled crisp glowing diamond ember sparks (92 drifting ambient sparks around board + detonation bursts!)
    this.emberGeo = new THREE.OctahedronGeometry(0.082, 0);
    this.emberMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.emberMesh = new THREE.InstancedMesh(
      this.emberGeo,
      this.emberMat,
      TOTAL_EMBERS,
    );
    this.emberMesh.frustumCulled = false;
    this.emberMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.emberMesh);

    for (let i = 0; i < TOTAL_EMBERS; i += 1) {
      const isAmbient = i < AMBIENT_COUNT;
      const p: EmberParticle = {
        active: isAmbient,
        ambient: isAmbient,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          0,
        ),
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 3.5,
          (Math.random() - 0.5) * 3.5,
          (Math.random() - 0.5) * 3.5,
        ),
        age: Math.random() * 5,
        maxAge: isAmbient ? 3.5 + Math.random() * 4.5 : 0.9,
        baseScale: isAmbient ? 0.45 + Math.random() * 0.65 : 1.0,
      };
      if (isAmbient) {
        this.respawnAmbient(p);
      } else {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.emberMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.emberMesh.setColorAt(i, _colorHot);
      this.embers.push(p);
    }
    this.emberMesh.instanceMatrix.needsUpdate = true;
    if (this.emberMesh.instanceColor) {
      this.emberMesh.instanceColor.needsUpdate = true;
    }

    // 2. Soft billowing volcanic smoke plumes rising from craters (Mockup 1!)
    this.smokeGeo = new THREE.PlaneGeometry(1.4, 1.4);
    for (let i = 0; i < SMOKE_POOL; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        map: textures.smokePuff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.smokes.push({
        active: false,
        mesh,
        mat,
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 1.4,
        startScale: 0.7,
        endScale: 2.3,
      });
    }

    // 3. Soft additive incandescent radial fire-flash discs (replaces flat yellow shockwave rings!)
    this.flashGeo = new THREE.PlaneGeometry(1.5, 1.5);
    this.flashGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < FLASH_POOL; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        map: textures.craterGlowDisc,
        color: 0xffb848,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.flashGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.flashes.push({
        active: false,
        mesh,
        mat,
        age: 0,
        maxAge: 0.36,
        maxScale: 3.1,
      });
    }

    // 4. Dynamic blast flash PointLight
    this.flashLight = new THREE.PointLight(0xff8420, 0, 14, 1.8);
    this.flashLight.position.set(0, 1.4, 0);
    this.group.add(this.flashLight);
  }

  private respawnAmbient(p: EmberParticle): void {
    // Concentrate ambient golden embers along the monolith flanks & lower fiery abyss (Mockup 1!)
    const side = Math.random() < 0.5 ? -1 : 1;
    const isBottomAbyss = Math.random() < 0.38;
    if (isBottomAbyss) {
      p.pos.set(
        (Math.random() - 0.5) * 11.5,
        -2.6 + Math.random() * 1.4,
        3.8 + Math.random() * 3.4,
      );
    } else {
      p.pos.set(
        side * (4.7 + Math.random() * 3.8),
        -2.0 + Math.random() * 2.8,
        -3.2 + Math.random() * 9.5,
      );
    }
    p.vel.set(
      (Math.random() - 0.5) * 0.28,
      0.38 + Math.random() * 0.56,
      (Math.random() - 0.5) * 0.24,
    );
    p.age = 0;
    p.maxAge = 3.8 + Math.random() * 4.4;
    p.baseScale = 0.62 + Math.random() * 0.92;
  }

  public clearTransient(): void {
    this.trauma = 0;
    this.hitStopRemaining = 0;
    this.flashIntensity = 0;
    this.flashLight.intensity = 0;

    for (const flash of this.flashes) {
      flash.active = false;
      flash.mesh.visible = false;
    }
    for (const smoke of this.smokes) {
      smoke.active = false;
      smoke.mesh.visible = false;
    }
    for (let i = AMBIENT_COUNT; i < TOTAL_EMBERS; i += 1) {
      const p = this.embers[i];
      p.active = false;
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.emberMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.emberMesh.instanceMatrix.needsUpdate = true;
  }

  public triggerDetonation(center: Coord, chainIndex: number, isOvercharged = false): void {
    boardToWorldInto(center, _origin, 0.16);

    // 50ms hit-stop on impact
    this.hitStopRemaining = Math.max(this.hitStopRemaining, 0.05);

    // Camera trauma scales with chain depth
    const traumaBoost = Math.min(0.95, 0.36 + (chainIndex - 1) * 0.18);
    this.trauma = Math.min(1.0, Math.max(this.trauma, traumaBoost));

    // Molten light flare
    this.flashLight.position.set(_origin.x, 1.5, _origin.z);
    this.flashIntensity = Math.min(26, 12 + chainIndex * 3.5);

    // Spawn 20-26 bright flying ember sparks
    const burstCount = Math.min(28, 18 + chainIndex * 2);
    for (let k = 0; k < burstCount; k += 1) {
      const idx = this.nextBurstIdx;
      this.nextBurstIdx += 1;
      if (this.nextBurstIdx >= TOTAL_EMBERS) {
        this.nextBurstIdx = AMBIENT_COUNT;
      }

      const p = this.embers[idx];
      const ang = Math.random() * Math.PI * 2;
      const spread = 0.18 + Math.random() * 1.3;
      p.active = true;
      p.ambient = false;
      p.pos.set(
        _origin.x + Math.cos(ang) * spread * 0.5,
        0.1 + Math.random() * 0.28,
        _origin.z + Math.sin(ang) * spread * 0.5,
      );
      p.vel.set(
        Math.cos(ang) * (0.9 + Math.random() * 2.4),
        2.4 + Math.random() * 3.8,
        Math.sin(ang) * (0.9 + Math.random() * 2.4),
      );
      p.age = 0;
      p.maxAge = 0.7 + Math.random() * 0.65;
      p.baseScale = 0.75 + Math.random() * 1.1;
    }

    // Spawn 5 wispy volcanic smoke puffs rising from the blast
    for (let s = 0; s < 5; s += 1) {
      const smoke = this.smokes[this.nextSmokeIdx];
      this.nextSmokeIdx = (this.nextSmokeIdx + 1) % SMOKE_POOL;
      smoke.active = true;
      smoke.age = 0;
      smoke.maxAge = 1.15 + Math.random() * 0.65;
      smoke.startScale = 0.8 + Math.random() * 0.4;
      smoke.endScale = 2.0 + Math.random() * 0.9;
      smoke.mesh.position.set(
        _origin.x + (Math.random() - 0.5) * 1.3,
        0.22 + Math.random() * 0.35,
        _origin.z + (Math.random() - 0.5) * 1.3,
      );
      smoke.vel.set(
        (Math.random() - 0.5) * 0.35,
        0.75 + Math.random() * 0.55,
        (Math.random() - 0.5) * 0.35,
      );
      smoke.mesh.rotation.z = Math.random() * Math.PI * 2;
      smoke.mesh.scale.setScalar(smoke.startScale);
      smoke.mat.opacity = 0.42;
      smoke.mesh.visible = true;
    }

    // Activate soft incandescent fire flash disc
    const flash = this.flashes.find((r) => !r.active) ?? this.flashes[0];
    flash.active = true;
    flash.age = 0;
    flash.maxAge = 0.34;
    flash.maxScale = isOvercharged ? 4.2 : 3.2;
    flash.mesh.position.set(_origin.x, 0.14, _origin.z);
    flash.mesh.scale.setScalar(0.5);
    flash.mat.color.setHex(chainIndex >= 2 ? 0xffd260 : 0xff8c22);
    flash.mat.opacity = 0.9;
    flash.mesh.visible = true;
  }

  public update(realDt: number, cameraPos?: THREE.Vector3): void {
    if (this.hitStopRemaining > 0) {
      this.hitStopRemaining = Math.max(0, this.hitStopRemaining - realDt);
    }

    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - realDt * 2.35);
    }

    if (this.flashIntensity > 0.02) {
      this.flashIntensity *= Math.exp(-9.5 * realDt);
      this.flashLight.intensity = this.flashIntensity;
    } else if (this.flashLight.intensity !== 0) {
      this.flashLight.intensity = 0;
    }

    // Update soft radial fire-flashes
    for (const flash of this.flashes) {
      if (!flash.active) continue;
      flash.age += realDt;
      const t = flash.age / flash.maxAge;
      if (t >= 1) {
        flash.active = false;
        flash.mesh.visible = false;
      } else {
        const eased = 1 - Math.pow(1 - t, 3);
        const s = 0.5 + (flash.maxScale - 0.5) * eased;
        flash.mesh.scale.setScalar(s);
        flash.mat.opacity = (1 - t) * 0.88;
      }
    }

    // Update billboarded rising volcanic smoke plumes
    for (const smoke of this.smokes) {
      if (!smoke.active) continue;
      smoke.age += realDt;
      const t = smoke.age / smoke.maxAge;
      if (t >= 1) {
        smoke.active = false;
        smoke.mesh.visible = false;
      } else {
        smoke.mesh.position.addScaledVector(smoke.vel, realDt);
        const s = smoke.startScale + (smoke.endScale - smoke.startScale) * t;
        smoke.mesh.scale.setScalar(s);
        smoke.mat.opacity = Math.sin(t * Math.PI) * 0.44;
        if (cameraPos) {
          smoke.mesh.lookAt(cameraPos);
        }
      }
    }

    // Update instanced embers
    for (let i = 0; i < TOTAL_EMBERS; i += 1) {
      const p = this.embers[i];
      if (!p.active) continue;

      p.age += realDt;
      if (p.age >= p.maxAge) {
        if (p.ambient) {
          this.respawnAmbient(p);
        } else {
          p.active = false;
          _dummy.position.set(0, -100, 0);
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          this.emberMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
      }

      if (!p.ambient) {
        p.vel.y -= 4.8 * realDt;
        p.vel.x *= 1 - 1.5 * realDt;
        p.vel.z *= 1 - 1.5 * realDt;
      }

      p.pos.addScaledVector(p.vel, realDt);
      p.rot.x += p.rotSpeed.x * realDt;
      p.rot.y += p.rotSpeed.y * realDt;
      p.rot.z += p.rotSpeed.z * realDt;

      const lifeT = p.age / p.maxAge;
      let scale = p.baseScale;
      if (p.ambient) {
        const fadeIn = Math.min(1, lifeT * 4);
        const fadeOut = Math.min(1, (1 - lifeT) * 3);
        scale *= fadeIn * fadeOut;
        _scratchColor.lerpColors(_colorMid, _colorHot, Math.sin(lifeT * Math.PI) * 0.75);
      } else {
        scale *= 1 - lifeT * 0.85;
        if (lifeT < 0.38) {
          _scratchColor.lerpColors(_colorHot, _colorMid, lifeT / 0.38);
        } else {
          _scratchColor.lerpColors(_colorMid, _colorCool, (lifeT - 0.38) / 0.62);
        }
      }

      _dummy.position.copy(p.pos);
      _dummy.rotation.copy(p.rot);
      _dummy.scale.setScalar(Math.max(0.001, scale));
      _dummy.updateMatrix();
      this.emberMesh.setMatrixAt(i, _dummy.matrix);
      this.emberMesh.setColorAt(i, _scratchColor);
    }

    this.emberMesh.instanceMatrix.needsUpdate = true;
    if (this.emberMesh.instanceColor) {
      this.emberMesh.instanceColor.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.emberGeo.dispose();
    this.emberMat.dispose();
    this.smokeGeo.dispose();
    for (const s of this.smokes) {
      s.mat.dispose();
    }
    this.flashGeo.dispose();
    for (const f of this.flashes) {
      f.mat.dispose();
    }
  }
}
