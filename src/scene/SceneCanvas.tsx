import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audio } from '../audio/synth';
import { hasModifier } from '../engine/modifiers';
import type { Coord, DetonationStep, Piece, PieceType } from '../engine/types';
import { type ChainCallout, useGameStore } from '../store/useGameStore';
import { BlastPreviewLayer } from './BlastPreview';
import { BoardMonolith, boardToWorldInto } from './BoardMonolith';
import { DetonationFX } from './DetonationFX';
import {
  type BuiltPieceVisual,
  buildPieceVisual,
  createPieceMaterialLibrary,
} from './PieceMesh';
import { createProceduralTexturePack } from './textures';

interface ActivePieceAnim {
  pieceId: string;
  pieceType: PieceType;
  from: THREE.Vector3;
  to: THREE.Vector3;
  recoilTo?: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface PendingDetonation {
  triggerAt: number;
  step: DetonationStep;
  isOvercharged: boolean;
}

interface ProjectedCallout {
  id: number;
  text: string;
  subtext?: string;
  chainIndex: number;
  x: number;
  y: number;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
// Dramatic 3/4 architectural hero camera framing the full 8x8 monolith + bronze-inlaid pedestal above Reserve Dock (matches image_0321787c.png)
const _baseCamPos = new THREE.Vector3(0, 10.65, 12.65);
const _lookAtBase = new THREE.Vector3(0, -0.58, 0.35);

export function SceneCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [projectedCallouts, setProjectedCallouts] = useState<ProjectedCallout[]>([]);

  // Store projected callouts without re-rendering when empty
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1440, h: 900 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    // 1. Renderer setup with ACES Filmic tone mapping & software-WebGL guard
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    sizeRef.current = { w: initW, h: initH };
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // WebGL context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 2. Transparent Scene over Moody Mist Backdrop + Controlled RoomEnvironment Reflections
    const scene = new THREE.Scene();
    scene.background = null;
    scene.fog = new THREE.FogExp2(0x111924, 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    // Keep IBL subtle so white RoomEnvironment never washes out chiaroscuro shadows on carved ivory pieces!
    scene.environmentIntensity = 0.24;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. Fixed Dramatic 3/4 Elevated Camera (Mockup 1 perspective)
    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.5, 80);
    camera.position.copy(_baseCamPos);
    camera.lookAt(_lookAtBase);
    cameraRef.current = camera;

    // 4. Sculptural Chiaroscuro 3-Point Lighting Rig + Pedestal Underglow + Dynamic Crater Firelight
    const hemiLight = new THREE.HemisphereLight(0x7498c8, 0x1a120d, 0.30);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe8c8, 2.55);
    keyLight.position.set(-8.5, 11.2, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -7.2;
    keyLight.shadow.camera.right = 7.2;
    keyLight.shadow.camera.top = 7.2;
    keyLight.shadow.camera.bottom = -7.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x74a2de, 1.05);
    rimLight.position.set(9.2, 7.2, -7.2);
    scene.add(rimLight);

    const underGlow = new THREE.PointLight(0xff7418, 5.8, 16, 1.55);
    underGlow.position.set(0, -3.0, 4.8);
    scene.add(underGlow);

    const craterFireLight = new THREE.PointLight(0xff841c, 0, 9.5, 1.65);
    craterFireLight.position.set(0, 1.25, 0);
    scene.add(craterFireLight);

    // 5. Procedural Textures, Board Monolith, Atmospheric Mist, Piece Library, Preview & FX
    const textures = createProceduralTexturePack(renderer);

    // Swirling cool slate-blue volumetric mist clouds flanking the monolith (Mockup 1!)
    const mistGeo = new THREE.PlaneGeometry(14.5, 14.5);
    const mistMat = new THREE.MeshBasicMaterial({
      map: textures.mistPuff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const mistCoords: ReadonlyArray<[number, number, number]> = [
      [-7.8, -1.0, -2.0],
      [8.0, -0.8, -1.2],
      [-7.2, -1.7, 3.8],
      [7.4, -1.6, 3.6],
      [-5.6, -2.4, 6.1],
      [5.8, -2.3, 5.9],
      [-8.8, 0.2, 0.8],
      [8.9, 0.1, 0.6],
    ];
    for (const [mx, my, mz] of mistCoords) {
      const m = new THREE.Mesh(mistGeo, mistMat);
      m.position.set(mx, my, mz);
      m.lookAt(_baseCamPos);
      scene.add(m);
    }

    // Warm fiery amber abyss clouds blooming beneath the lower monolith flanks (Mockup 1!)
    const emberMistMat = new THREE.MeshBasicMaterial({
      map: textures.craterGlowDisc,
      color: 0xff7c24,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const emberMistCoords: ReadonlyArray<[number, number, number]> = [
      [-5.6, -2.2, 5.1],
      [5.8, -2.1, 4.9],
      [0.0, -3.0, 5.6],
    ];
    for (const [ex, ey, ez] of emberMistCoords) {
      const em = new THREE.Mesh(mistGeo, emberMistMat);
      em.scale.set(0.78, 0.78, 1);
      em.position.set(ex, ey, ez);
      em.lookAt(_baseCamPos);
      scene.add(em);
    }

    const board = new BoardMonolith(textures, !isSoftwareGl);
    scene.add(board.group);

    const pieceMats = createPieceMaterialLibrary(textures);
    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);

    const blastPreviewLayer = new BlastPreviewLayer(textures);
    scene.add(blastPreviewLayer.group);

    const detonationFx = new DetonationFX(textures);
    scene.add(detonationFx.group);

    // State sync structures
    const pieceVisuals = new Map<string, { vis: BuiltPieceVisual; type: PieceType }>();
    const activeAnims = new Map<string, ActivePieceAnim>();
    const pendingDetonations: PendingDetonation[] = [];
    const delayedDestroyAt = new Map<string, number>();
    let lastEventBatchId = -1;
    let lastFloorSeen = -1;
    let lastBoardResetId = -1;

    const stampPickablePieceId = (root: THREE.Object3D, pieceId: string) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          // Ignore flat floor rings/shadows so only the 3D piece body catches pointer rays
          if (mesh.geometry instanceof THREE.PlaneGeometry || mesh.geometry instanceof THREE.RingGeometry) {
            return;
          }
          mesh.userData.pieceId = pieceId;
        }
      });
    };

    const syncPiecesFromStore = (
      pieces: Piece[],
      selectedId: string | null,
      doomedIds: string[],
      aegisAvailable: boolean,
      ironKnightsActive: boolean,
      instant = false,
      forcePurgeMissing = false,
    ) => {
      const presentIds = new Set(pieces.map((p) => p.id));
      const doomedSet = new Set(doomedIds);

      // Remove destroyed pieces (unless queued to vanish on an active staggered chain blast!)
      for (const [id, entry] of pieceVisuals) {
        if (!presentIds.has(id)) {
          if (!instant && !forcePurgeMissing && delayedDestroyAt.has(id)) {
            continue;
          }
          piecesGroup.remove(entry.vis.root);
          pieceVisuals.delete(id);
          activeAnims.delete(id);
          delayedDestroyAt.delete(id);
        }
      }

      // Add or update existing pieces (rebuilding visual if pawn promoted to queen!)
      for (const piece of pieces) {
        let entry = pieceVisuals.get(piece.id);
        if (entry && entry.type !== piece.type) {
          piecesGroup.remove(entry.vis.root);
          pieceVisuals.delete(piece.id);
          entry = undefined;
        }

        if (!entry) {
          const vis = buildPieceVisual(piece, pieceMats, !isSoftwareGl);
          stampPickablePieceId(vis.root, piece.id);
          boardToWorldInto(piece.pos, vis.root.position, 0);
          piecesGroup.add(vis.root);
          entry = { vis, type: piece.type };
          pieceVisuals.set(piece.id, entry);
        } else {
          boardToWorldInto(piece.pos, _targetPos, 0);
          if (instant) {
            entry.vis.root.position.copy(_targetPos);
            activeAnims.delete(piece.id);
          } else if (
            entry.vis.root.position.distanceToSquared(_targetPos) > 0.002 &&
            !activeAnims.has(piece.id)
          ) {
            activeAnims.set(piece.id, {
              pieceId: piece.id,
              pieceType: piece.type,
              from: entry.vis.root.position.clone(),
              to: _targetPos.clone(),
              elapsed: 0,
              duration: 0.16,
            });
          }
        }

        entry.vis.setSelected(piece.id === selectedId);
        entry.vis.setDoomed(doomedSet.has(piece.id));
        entry.vis.setHp(piece.hp);
        entry.vis.setAegisActive(
          (piece.team === 'player' && piece.type === 'king' && aegisAvailable) ||
            (piece.team === 'player' && piece.type === 'knight' && ironKnightsActive),
        );
      }
    };

    const syncFromStore = () => {
      const store = useGameStore.getState();
      const {
        game,
        selectedPieceId,
        legalMoves,
        validDeployCoords,
        blastPreview,
        activeEvents,
        eventBatchId,
        boardResetId,
      } = store;

      const isNewFloorOrReset =
        game.floor !== lastFloorSeen ||
        boardResetId !== lastBoardResetId ||
        (eventBatchId !== lastEventBatchId && activeEvents.length === 0);

      if (isNewFloorOrReset) {
        lastFloorSeen = game.floor;
        lastBoardResetId = boardResetId;
        pendingDetonations.length = 0;
        delayedDestroyAt.clear();
        activeAnims.clear();
        detonationFx.clearTransient();
        for (const [, entry] of pieceVisuals) {
          piecesGroup.remove(entry.vis.root);
        }
        pieceVisuals.clear();
        board.syncHazards(game.hazards, true);
      }

      // Queue staggered detonation FX & delayed victim removals BEFORE syncing pieces
      // so chained victims stay visible until their own blast triggers!
      const isNewBatch = eventBatchId !== lastEventBatchId;
      if (isNewBatch) {
        lastEventBatchId = eventBatchId;

        if (activeEvents.length > 0) {
          const nowSec = performance.now() / 1000;
          const isOvercharged = hasModifier(game.activeModifiers, 'overcharge');
          let baseDelaySec = 0.08;

          for (const ev of activeEvents) {
            if (ev.detonationSteps.length > 0) {
              for (const step of ev.detonationSteps) {
                const triggerAt = nowSec + baseDelaySec + step.delayMs / 1000;
                pendingDetonations.push({
                  triggerAt,
                  step,
                  isOvercharged:
                    ev.team === 'player' && step.chainIndex === 1 && isOvercharged,
                });
                for (const deadId of step.destroyedPieceIds) {
                  if (!delayedDestroyAt.has(deadId)) {
                    delayedDestroyAt.set(deadId, triggerAt);
                  }
                }
              }
              const maxDelay =
                ev.detonationSteps[ev.detonationSteps.length - 1].delayMs / 1000;
              baseDelaySec += maxDelay + 0.14;
            }
          }
        }
      }

      const aegisAvailable =
        hasModifier(game.activeModifiers, 'blast_proof_king') &&
        !game.kingBlastShieldUsed;
      const ironKnightsActive = hasModifier(
        game.activeModifiers,
        'blast_proof_knights',
      );
      const forcePurgeMissing =
        game.phase === 'playing' && pendingDetonations.length === 0;
      if (forcePurgeMissing && delayedDestroyAt.size > 0) {
        delayedDestroyAt.clear();
      }

      syncPiecesFromStore(
        game.pieces,
        selectedPieceId,
        blastPreview?.doomedPieceIds ?? [],
        aegisAvailable,
        ironKnightsActive,
        isNewFloorOrReset,
        forcePurgeMissing,
      );

      // Slide / Knight parabolic jump animation ONLY for newly committed turn events
      if (isNewBatch && activeEvents.length > 0) {
        for (const ev of activeEvents) {
          if (ev.kind === 'move' && ev.from) {
            const entry = pieceVisuals.get(ev.pieceId);
            if (entry) {
              const fromVec = new THREE.Vector3();
              const toVec = new THREE.Vector3();
              boardToWorldInto(ev.from, fromVec, 0);
              boardToWorldInto(ev.to, toVec, 0);

              // If a surviving attacker (King / Iron Knight) recoiled back from an Armored enemy,
              // animate strike to ev.to and then spring back to its authoritative resting square!
              const survivingPiece = game.pieces.find((p) => p.id === ev.pieceId);
              let recoilTo: THREE.Vector3 | undefined;
              if (
                survivingPiece &&
                (survivingPiece.pos.x !== ev.to.x || survivingPiece.pos.y !== ev.to.y)
              ) {
                recoilTo = new THREE.Vector3();
                boardToWorldInto(survivingPiece.pos, recoilTo, 0);
              }

              entry.vis.root.position.copy(fromVec);
              activeAnims.set(ev.pieceId, {
                pieceId: ev.pieceId,
                pieceType: ev.pieceType,
                from: fromVec,
                to: toVec,
                recoilTo,
                elapsed: 0,
                duration: ev.isCapture ? 0.11 : 0.16,
              });
            }
          }
        }
      }

      // If no pending detonations are animating, ensure board hazards match authoritative state
      if (pendingDetonations.length === 0) {
        board.syncHazards(game.hazards, false);
      }

      blastPreviewLayer.setLegalMoves(legalMoves, validDeployCoords);
      blastPreviewLayer.setBlastPreview(blastPreview);
    };

    // Initial sync + subscribe to Zustand changes
    syncFromStore();
    const unsubStore = useGameStore.subscribe(syncFromStore);

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 6. Raycasting & Subtle Mouse Parallax (±1.4° max)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let curParallaxX = 0;
    let curParallaxY = 0;
    const isDesktopTitleInit = useGameStore.getState().game.phase === 'title' && sizeRef.current.w >= 960;
    let curTitleOffsetX = isDesktopTitleInit ? -2.35 : 0;
    let curTitleZoom = isDesktopTitleInit ? 1.4 : 0;
    let lastHoverRaycastMs = 0;

    const pickCoordFromEvent = (clientX: number, clientY: number): Coord | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      // 1. Check 3D chess piece meshes FIRST so clicking a tall piece's head/body selects/targets its own square!
      const pieceHits = raycaster.intersectObjects(piecesGroup.children, true);
      if (pieceHits.length > 0) {
        const livePieces = useGameStore.getState().game.pieces;
        for (const hit of pieceHits) {
          const pieceId = hit.object.userData.pieceId as string | undefined;
          if (!pieceId) continue;
          const piece = livePieces.find((p) => p.id === pieceId);
          if (piece) {
            return piece.pos;
          }
        }
      }

      // 2. Fallback to flat 8x8 tile proxies
      const hits = raycaster.intersectObjects(board.raycastProxies, false);
      if (hits.length > 0) {
        return hits[0].object.userData.coord as Coord;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetParallaxX = nx * 0.28;
        targetParallaxY = ny * 0.16;
      }

      const now = performance.now();
      if (now - lastHoverRaycastMs < 24) return;
      lastHoverRaycastMs = now;

      const st = useGameStore.getState();
      if (st.game.phase !== 'playing' || st.rulesOpen) {
        board.setHoveredCoord(null);
        return;
      }

      const coord = pickCoordFromEvent(e.clientX, e.clientY);
      board.setHoveredCoord(coord);
      st.hoverCoord(coord);
      renderer.domElement.style.cursor = coord ? 'pointer' : 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const st = useGameStore.getState();
      if (st.game.phase !== 'playing' || st.rulesOpen) return;
      const coord = pickCoordFromEvent(e.clientX, e.clientY);
      if (coord) {
        st.selectCoord(coord);
      } else {
        st.clearSelection();
      }
    };

    const onPointerLeave = () => {
      targetParallaxX = 0;
      targetParallaxY = 0;
      board.setHoveredCoord(null);
      useGameStore.getState().hoverCoord(null);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // 7. Live ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        sizeRef.current = { w, h };
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // 8. Frame Loop with Software-WebGL `afterDraw(tick)` pacing
    let frameId = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let elapsedTotal = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const projectCallouts = (callouts: ChainCallout[]) => {
      if (callouts.length === 0) {
        setProjectedCallouts((prev) => (prev.length === 0 ? prev : []));
        return;
      }
      const { w, h } = sizeRef.current;
      const next: ProjectedCallout[] = [];
      for (const c of callouts) {
        boardToWorldInto(c.coord, _projVec, 1.35);
        _projVec.project(camera);
        if (_projVec.z >= -1 && _projVec.z <= 1) {
          next.push({
            id: c.id,
            text: c.text,
            subtext: c.subtext,
            chainIndex: c.chainIndex,
            x: ((_projVec.x + 1) / 2) * w,
            y: ((-_projVec.y + 1) / 2) * h,
          });
        }
      }
      setProjectedCallouts(next);
    };

    let lastCalloutSyncMs = 0;

    function tick() {
      if (disposed) return;

      const nowMs = performance.now();
      const realDt = Math.min((nowMs - lastTimeMs) / 1000, 0.05);
      lastTimeMs = nowMs;
      elapsedTotal += realDt;

      // Fire any staggered 120ms chain detonations whose time has arrived
      const nowSec = nowMs / 1000;
      for (let i = pendingDetonations.length - 1; i >= 0; i -= 1) {
        const pd = pendingDetonations[i];
        if (nowSec >= pd.triggerAt) {
          pendingDetonations.splice(i, 1);
          board.depressTiles(pd.step.affectedTiles);
          detonationFx.triggerDetonation(
            pd.step.center,
            pd.step.chainIndex,
            pd.isOvercharged,
          );
          audio.playDetonation(pd.step.chainIndex);

          const kills = pd.step.destroyedPieceIds.length;
          if (pd.step.chainIndex >= 2) {
            useGameStore.getState().pushCallout({
              text: `CHAIN ×${pd.step.chainIndex}`,
              subtext: kills > 0 ? `+${kills * 100 * pd.step.chainIndex}` : undefined,
              coord: pd.step.center,
              chainIndex: pd.step.chainIndex,
            });
          } else if (kills >= 3) {
            useGameStore.getState().pushCallout({
              text: `BLAST ×${kills}`,
              coord: pd.step.center,
              chainIndex: 1,
            });
          } else if (pd.step.damagedPieceIds.length > 0) {
            const livePieces = useGameStore.getState().game.pieces;
            const savedKing = livePieces.find(
              (p) =>
                p.team === 'player' &&
                p.type === 'king' &&
                pd.step.damagedPieceIds.includes(p.id),
            );
            const crackedEnemy = livePieces.find(
              (p) => p.team === 'enemy' && pd.step.damagedPieceIds.includes(p.id),
            );
            if (savedKing) {
              useGameStore.getState().pushCallout({
                text: 'AEGIS SAVED',
                subtext: 'SHIELD SPENT',
                coord: savedKing.pos,
                chainIndex: 1,
              });
            } else if (crackedEnemy) {
              useGameStore.getState().pushCallout({
                text: 'ARMOR CRACKED',
                subtext: `${crackedEnemy.hp} HP LEFT`,
                coord: crackedEnemy.pos,
                chainIndex: 1,
              });
            }
          }
        }
      }

      // Remove any delayed-destruction piece visuals at the exact instant their detonation triggers
      for (const [deadId, triggerTime] of delayedDestroyAt) {
        if (nowSec >= triggerTime) {
          delayedDestroyAt.delete(deadId);
          const entry = pieceVisuals.get(deadId);
          if (entry) {
            piecesGroup.remove(entry.vis.root);
            pieceVisuals.delete(deadId);
            activeAnims.delete(deadId);
          }
        }
      }

      // Always tick hit-stop, camera trauma, smoke, and embers in real time
      detonationFx.update(realDt, camera.position);
      const simDt = detonationFx.hitStopRemaining > 0 ? 0 : realDt;

      // Update board craters, dynamic firelight, & core pulses
      board.update(simDt, elapsedTotal, camera.position);
      blastPreviewLayer.update(elapsedTotal);

      const craterInfo = board.getCraterCentroid();
      if (craterInfo.count > 0) {
        craterFireLight.position.set(craterInfo.x, 1.15, craterInfo.z);
        craterFireLight.intensity =
          Math.min(5.2, 1.8 + craterInfo.count * 0.45) *
          (0.9 + Math.sin(elapsedTotal * 7.2) * 0.1);
      } else {
        craterFireLight.intensity = 0;
      }

      // Update piece move & knight jump parabolic arcs + subtle idle Aegis rotation
      for (const [id, anim] of activeAnims) {
        const entry = pieceVisuals.get(id);
        if (!entry) {
          activeAnims.delete(id);
          continue;
        }
        anim.elapsed += simDt;
        const t = Math.min(1, anim.elapsed / anim.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        entry.vis.root.position.lerpVectors(anim.from, anim.to, eased);

        if (anim.pieceType === 'knight') {
          // Crisp parabolic leap arc (height 1.4)
          entry.vis.root.position.y = Math.sin(t * Math.PI) * 1.4;
        } else {
          entry.vis.root.position.y = Math.sin(t * Math.PI) * 0.18;
        }

        if (t >= 1) {
          if (anim.recoilTo) {
            anim.from = anim.to.clone();
            anim.to = anim.recoilTo;
            anim.recoilTo = undefined;
            anim.elapsed = 0;
            anim.duration = 0.14;
          } else {
            entry.vis.root.position.copy(anim.to);
            entry.vis.root.position.y = 0;
            activeAnims.delete(id);
          }
        }
      }

      for (const { vis } of pieceVisuals.values()) {
        if (vis.aegisRing.visible) {
          vis.aegisRing.rotation.z = elapsedTotal * 1.6;
        }
        if (vis.armorGroup.visible) {
          vis.armorGroup.children[1].rotation.y = elapsedTotal * 2.2;
        }
      }

      // Smooth subtle mouse parallax + title showcase framing + trauma^2 camera shake
      const phase = useGameStore.getState().game.phase;
      const damp = 1 - Math.exp(-7 * realDt);
      const isDesktopTitle = phase === 'title' && sizeRef.current.w >= 960;
      const targetTitleOffsetX = isDesktopTitle ? -2.35 : 0;
      const targetTitleZoom = isDesktopTitle ? 1.4 : 0;
      curTitleOffsetX += (targetTitleOffsetX - curTitleOffsetX) * damp;
      curTitleZoom += (targetTitleZoom - curTitleZoom) * damp;

      const titleSwayX = phase === 'title' ? Math.sin(elapsedTotal * 0.45) * 0.42 : 0;
      const titleSwayZ = phase === 'title' ? Math.cos(elapsedTotal * 0.35) * 0.25 : 0;

      curParallaxX += (targetParallaxX + titleSwayX - curParallaxX) * damp;
      curParallaxY += (targetParallaxY - curParallaxY) * damp;

      const shakeSq = detonationFx.trauma * detonationFx.trauma;
      const shakeX = (Math.sin(elapsedTotal * 58) * 0.42 + (Math.random() - 0.5) * 0.3) * shakeSq;
      const shakeY = (Math.cos(elapsedTotal * 64) * 0.35 + (Math.random() - 0.5) * 0.25) * shakeSq;

      camera.position.set(
        _baseCamPos.x + curTitleOffsetX + curParallaxX + shakeX,
        _baseCamPos.y + curTitleZoom * 0.55 - curParallaxY * 0.5 + shakeY,
        _baseCamPos.z + curTitleZoom + titleSwayZ,
      );
      camera.lookAt(_lookAtBase.x + curTitleOffsetX, _lookAtBase.y, _lookAtBase.z);

      renderer.render(scene, camera);

      // Update projected 3D HUD callouts at <= 15Hz only when callouts exist
      if (nowMs - lastCalloutSyncMs > 66) {
        lastCalloutSyncMs = nowMs;
        const st = useGameStore.getState();
        if (st.chainCallouts.length > 0) {
          st.pruneCallouts();
          projectCallouts(useGameStore.getState().chainCallouts);
        } else {
          setProjectedCallouts((prev) => (prev.length === 0 ? prev : []));
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    // Start render loop
    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      unsubStore();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      board.dispose();
      pieceMats.dispose();
      blastPreviewLayer.dispose();
      detonationFx.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      emberMistMat.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#101824]">
      {/* Moody Storm-Mist & Rising Volcanic Ember Backdrop (Mockup 1 Atmosphere) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src="/src/assets/images/arena_void_backdrop_1798194392905.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-70 blur-[2px] scale-105 brightness-[0.86] saturate-[1.04]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 50%, rgba(15, 23, 35, 0.22) 0%, rgba(13, 20, 31, 0.60) 60%, rgba(8, 13, 21, 0.92) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[50%]"
          style={{
            background:
              'radial-gradient(ellipse 56% 84% at 50% 100%, rgba(255, 118, 28, 0.44) 0%, rgba(204, 68, 14, 0.18) 48%, rgba(0, 0, 0, 0) 80%)',
          }}
        />
      </div>

      <div
        ref={mountRef}
        data-testid="scene-canvas-mount"
        className="relative z-10 w-full h-full"
      />

      {/* Graceful fallback if WebGL context is unavailable */}
      {contextLost && (
        <div className="fixed inset-0 flex items-center justify-center bg-[#11161F] text-[#EAE4D7] p-6">
          <div className="max-w-sm border border-[#8C703E] bg-[#141922] px-6 py-5 text-center">
            <h2 className="font-display text-lg text-[#E6C882] tracking-wider">
              3D Renderer Suspended
            </h2>
            <p className="mt-2 text-sm text-[#B7B2A7]">
              WebGL context was lost. Reload or click below to restore the board.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 text-sm font-semibold bg-[#C8A258] text-[#11161F] hover:bg-[#DFBC76] transition-colors cursor-pointer"
            >
              Restore Board
            </button>
          </div>
        </div>
      )}

      {/* 3D-Anchored Beveled Hexagonal Chain Callout Plaque (Mockup 1) */}
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {projectedCallouts.map((c) => (
          <div
            key={c.id}
            style={{ left: `${c.x}px`, top: `${c.y}px` }}
            className="animate-chain-pop absolute flex flex-col items-center whitespace-nowrap"
          >
            <div
              className="relative px-7 py-2"
              style={{
                background:
                  'linear-gradient(180deg, rgba(64, 30, 12, 0.94) 0%, rgba(36, 17, 7, 0.96) 100%)',
                clipPath:
                  'polygon(14px 0%, calc(100% - 14px) 0%, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0% 50%)',
                boxShadow:
                  '0 0 28px rgba(255, 122, 24, 0.68), inset 0 0 14px rgba(255, 176, 66, 0.36)',
              }}
            >
              {/* Crisp glowing gold-amber hexagonal border frame */}
              <svg
                viewBox="0 0 220 56"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                <polygon
                  points="14,1.5 206,1.5 218.5,28 206,54.5 14,54.5 1.5,28"
                  fill="none"
                  stroke="#FFC44A"
                  strokeWidth="2.6"
                />
                <polygon
                  points="17,5 203,5 214,28 203,51 17,51 6,28"
                  fill="none"
                  stroke="#FF7A1A"
                  strokeOpacity="0.62"
                  strokeWidth="1"
                />
              </svg>
              <span
                className="relative z-10 font-sans font-extrabold tracking-[0.06em] text-xl md:text-2xl text-[#FFE69A]"
                style={{
                  textShadow:
                    '0 2px 0 #1A0B03, 0 0 16px rgba(255, 130, 28, 0.92)',
                }}
              >
                {c.text}
              </span>
            </div>
            {c.subtext && (
              <span
                className="mt-1 font-mono text-xs font-bold tracking-wider text-[#FFE8B8] tabular-nums"
                style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
              >
                {c.subtext}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
