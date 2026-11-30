import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import {
  BASE_CRIT_CHANCE,
  BASE_CRIT_MULTIPLIER,
  ENEMY_VARIANTS,
  FEVER_DURATION_SEC,
  SHOCKWAVE_COOLDOWN_SEC,
  calculateStolenGold,
  estimateGoldPerMinute,
  formatCompactNumber,
  formatGold,
  getAutoFireRate,
  getCritChanceBonus,
  getEffectiveSpawnInterval,
  getMapById,
  getMasteryTotals,
  getMaxHp,
  getTurnSpeedDeg,
  getWeaponAtk,
  getWeaponById,
} from './data';
import {
  MaterialLibrary,
  WeaponRig3D,
  buildEnemyModel,
  buildMapEnvironmentProps,
  buildTurretPedestal,
  buildWeaponModel,
  createMaterialLibrary,
  createStudioFloorTexture,
  disposeObject3D,
} from './models3d';
import { BattleSnapshot, EnemyVariant, SaveState, WeaponData } from './types';

interface Enemy3D {
  id: number;
  variant: EnemyVariant;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  goldMult: number;
  hitRadius: number;
  speed: number;
  hitFlash: number;
  squash: number;
  angle: number;
  walkPhase: number;
  group: THREE.Group;
  bodyMeshes: THREE.Mesh[];
  bodyMat: THREE.Material;
}

interface Projectile3D {
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  isCrit: boolean;
  knockback: number;
  radius: number;
  life: number;
  group: THREE.Group;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface PulseRing3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface FloatingText {
  wx: number;
  wy: number;
  wz: number;
  screenOffsetY: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  bold: boolean;
}

interface TapRipple {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface PendingBurst {
  delay: number;
}

export interface EngineCallbacks {
  onKill: (rewardGold: number, variant: EnemyVariant, clearStolenGold: boolean) => void;
  onLootTaken: (stolenAmount: number) => void;
  onFeverGaugeChange: (gauge: number) => void;
  onConsecutiveLootWarning: (count: number) => void;
  onSnapshot: (snapshot: BattleSnapshot) => void;
}

const ARENA_SPAWN_RADIUS = 8.5;
const TURRET_HIT_RADIUS = 1.45;
const RING_SEGMENTS = 64;

const _projVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class TurretGameEngine {
  private container: HTMLDivElement;
  private overlayCanvas: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private saveState: SaveState;

  // Three.js core
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: MaterialLibrary;
  private envRT: THREE.WebGLRenderTarget;

  // Floor & map diorama props
  private floorMesh: THREE.Mesh;
  private floorMat: THREE.MeshStandardMaterial;
  private floorTex: THREE.CanvasTexture | null = null;
  private rangeRingsGroup: THREE.Group;
  private envPropsGroup: THREE.Group;
  private currentMapId = 1;

  // Turret & weapon rig
  private turretRoot: THREE.Group;
  private weaponPivot: THREE.Group;
  private weaponRig: WeaponRig3D;
  private currentWeaponTier = 1;

  // 3D Floor Gauges (Outer HP + Inner Fever Gauge)
  private hpArcMesh: THREE.Mesh;
  private hpArcMat: THREE.MeshBasicMaterial;
  private feverArcMesh: THREE.Mesh;
  private feverArcMat: THREE.MeshBasicMaterial;

  // Aim sightline
  private aimLine: THREE.Line;
  private aimLinePositions: Float32Array;
  private aimLineMat: THREE.LineBasicMaterial;

  // Shared projectile / trail / particle / ring geometries & materials
  private bulletGeo: THREE.CapsuleGeometry;
  private trailGeo: THREE.CylinderGeometry;
  private particleGeo: THREE.BoxGeometry;
  private pulseRingGeo: THREE.RingGeometry;
  private bulletMats: Record<string, THREE.MeshStandardMaterial>;
  private trailMats: Record<string, THREE.MeshBasicMaterial>;
  private particleMats: Record<string, THREE.MeshStandardMaterial>;

  // Loop & dimensions
  private frameId: number | null = null;
  private isRunning = false;
  private lastFrameTime = 0;
  private width = 360;
  private height = 420;
  private dpr = 1;
  private prefersReducedMotion = false;
  private baseCamPos = new THREE.Vector3(0, 13.8, 11.4);

  // Combat entities
  private enemies: Enemy3D[] = [];
  private projectiles: Projectile3D[] = [];
  private particles: Particle3D[] = [];
  private pulseRings: PulseRing3D[] = [];
  private floatingTexts: FloatingText[] = [];
  private tapRipples: TapRipple[] = [];
  private pendingBursts: PendingBurst[] = [];

  // Turret runtime state
  private turretAngle = -Math.PI / 2;
  private recoilOffset = 0;
  private leftBarrelRecoil = 0;
  private rightBarrelRecoil = 0;
  private barrelToggle = 0;
  private hp = 100;
  private maxHp = 100;
  private shotCounter = 0;
  private shockwaveCooldown = 0;

  // Timers
  private spawnTimer = 0.45;
  private autoFireTimer = 0;
  private hpRegenTimer = 0;
  private snapshotTimer = 0;
  private muzzleFlashTimer = 0;
  private shakeTimer = 0;
  private nextEnemyId = 1;

  // Fever & loot tracking
  private feverGauge = 0;
  private feverTimeLeft = 0;
  private lootHitTimestamps: number[] = [];
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  constructor(
    container: HTMLDivElement,
    overlayCanvas: HTMLCanvasElement,
    initialState: SaveState,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.overlayCanvas = overlayCanvas;
    const octx = overlayCanvas.getContext('2d');
    if (!octx) {
      throw new Error('Could not initialize 2D HUD overlay context');
    }
    this.overlayCtx = octx;
    this.saveState = initialState;
    this.callbacks = callbacks;
    this.feverGauge = initialState.feverGauge ?? 0;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // 1. WebGL Renderer with Software-GL Guard
    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.stop();
    };
    this.contextRestoredHandler = () => {
      if (!this.isRunning) this.start();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    // 2. Scene, Studio Environment & Horizon Fog
    const initMap = getMapById(initialState.currentMapId);
    this.currentMapId = initMap.id;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initMap.theme.fog);
    this.scene.fog = new THREE.Fog(initMap.theme.fog, 22, 42);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.5, 70);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0.35, 0.35);

    // 4. Balanced 3-Point Bright Gallery Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.95);
    hemiLight.position.set(0, 22, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(9, 17, 11);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 44;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    rimLight.position.set(-10, 10, -10);
    this.scene.add(rimLight);

    // 5. Material Library
    this.mats = createMaterialLibrary();

    // 6. Extended Architectural Studio Floor
    this.floorTex = createStudioFloorTexture(
      initMap.id,
      initMap.theme,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), this.floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Architectural Range Rings
    this.rangeRingsGroup = new THREE.Group();
    [3.8, 6.4, 8.6].forEach((radius) => {
      const ringGeo = new THREE.RingGeometry(radius - 0.03, radius + 0.03, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.02;
      this.rangeRingsGroup.add(ringMesh);
    });
    this.scene.add(this.rangeRingsGroup);

    // Map-specific 3D Diorama Props
    this.envPropsGroup = buildMapEnvironmentProps(initMap.id, this.mats, !this.isSoftwareGl);
    this.scene.add(this.envPropsGroup);

    // 7. Central Turret Pedestal + 3D Floor HP & Reload Gauges
    this.turretRoot = new THREE.Group();
    this.scene.add(this.turretRoot);
    const pedestal = buildTurretPedestal(this.mats, !this.isSoftwareGl);
    this.turretRoot.add(pedestal);

    const createTrackRing = (inner: number, outer: number, y: number) => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, RING_SEGMENTS),
        new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = y;
      return mesh;
    };
    this.turretRoot.add(createTrackRing(1.56, 1.72, 0.028));
    this.turretRoot.add(createTrackRing(1.34, 1.48, 0.028));

    const hpArcGeo = new THREE.RingGeometry(1.56, 1.72, RING_SEGMENTS);
    this.hpArcMat = new THREE.MeshBasicMaterial({
      color: 0x059669,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.hpArcMesh = new THREE.Mesh(hpArcGeo, this.hpArcMat);
    this.hpArcMesh.rotation.x = -Math.PI / 2;
    this.hpArcMesh.rotation.z = Math.PI / 2;
    this.hpArcMesh.position.y = 0.036;
    this.turretRoot.add(this.hpArcMesh);

    const feverArcGeo = new THREE.RingGeometry(1.34, 1.48, RING_SEGMENTS);
    this.feverArcMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.feverArcMesh = new THREE.Mesh(feverArcGeo, this.feverArcMat);
    this.feverArcMesh.rotation.x = -Math.PI / 2;
    this.feverArcMesh.rotation.z = Math.PI / 2;
    this.feverArcMesh.position.y = 0.036;
    this.turretRoot.add(this.feverArcMesh);

    this.weaponPivot = new THREE.Group();
    this.turretRoot.add(this.weaponPivot);
    const initWeapon = getWeaponById(initialState.equippedWeaponId);
    this.currentWeaponTier = initWeapon.tier;
    this.weaponRig = buildWeaponModel(initWeapon.tier, this.mats, !this.isSoftwareGl);
    this.weaponPivot.add(this.weaponRig.root);

    // 8. Aiming Sightline
    this.aimLinePositions = new Float32Array([0, 0.95, 0, 4, 0.95, 0]);
    const aimGeo = new THREE.BufferGeometry();
    aimGeo.setAttribute('position', new THREE.BufferAttribute(this.aimLinePositions, 3));
    this.aimLineMat = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.45,
    });
    this.aimLine = new THREE.Line(aimGeo, this.aimLineMat);
    this.scene.add(this.aimLine);

    // 9. Shared Projectile, 3D Trail Ribbon, Particle & Pulse Ring Assets
    this.bulletGeo = new THREE.CapsuleGeometry(0.11, 0.32, 6, 10);
    this.bulletGeo.rotateZ(Math.PI / 2);

    // Tapered 3D Bullet Trail Tail behind projectile (-X)
    this.trailGeo = new THREE.CylinderGeometry(0.015, 0.095, 1.15, 6);
    this.trailGeo.rotateZ(Math.PI / 2);

    this.particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    this.pulseRingGeo = new THREE.RingGeometry(0.86, 1.0, 48);
    this.pulseRingGeo.rotateX(-Math.PI / 2);

    this.bulletMats = {
      tier0: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.85 }),
      tier1: new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0xb45309,
        emissiveIntensity: 0.38,
        roughness: 0.22,
        metalness: 0.85,
      }),
      tier2: new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0xea580c,
        emissiveIntensity: 0.58,
        roughness: 0.2,
        metalness: 0.7,
      }),
      tier3: new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.15,
        metalness: 0.6,
      }),
      crit: new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.95,
        roughness: 0.15,
        metalness: 0.75,
      }),
    };

    this.trailMats = {
      tier0: new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.42 }),
      tier1: new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.52 }),
      tier2: new THREE.MeshBasicMaterial({ color: 0xea580c, transparent: true, opacity: 0.6 }),
      tier3: new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.7 }),
      crit: new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 }),
    };

    this.particleMats = {
      crimson: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.2 }),
      amber: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.7 }),
      emerald: new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.3 }),
      slate: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.4 }),
    };

    this.syncStatsFromState(true);
    this.resize();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public syncState(nextState: SaveState, mapChanged = false, weaponChanged = false): void {
    const prevMaxHp = this.maxHp;
    this.saveState = nextState;
    this.feverGauge = nextState.feverGauge;
    this.syncStatsFromState(weaponChanged);

    if (this.maxHp > prevMaxHp) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMaxHp));
    }

    const weapon = getWeaponById(nextState.equippedWeaponId);
    if (weaponChanged || weapon.tier !== this.currentWeaponTier) {
      this.swapWeaponModel(weapon.tier);
    }

    if (mapChanged || nextState.currentMapId !== this.currentMapId) {
      this.clearCombatEntities();
      this.lootHitTimestamps = [];
      this.spawnTimer = 0.35;
      this.hp = this.maxHp;
      this.shockwaveCooldown = 0;
      this.applyMapTheme(nextState.currentMapId);
    }

    this.emitSnapshot();
  }

  private swapWeaponModel(tier: number): void {
    this.weaponPivot.remove(this.weaponRig.root);
    disposeObject3D(this.weaponRig.root);
    this.currentWeaponTier = tier;
    this.weaponRig = buildWeaponModel(tier, this.mats, !this.isSoftwareGl);
    this.weaponPivot.add(this.weaponRig.root);
  }

  private applyMapTheme(mapId: number): void {
    this.currentMapId = mapId;
    const map = getMapById(mapId);
    this.scene.background = new THREE.Color(map.theme.fog);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(map.theme.fog);
    }
    if (this.floorTex) this.floorTex.dispose();
    this.floorTex = createStudioFloorTexture(
      map.id,
      map.theme,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.floorMat.map = this.floorTex;
    this.floorMat.needsUpdate = true;

    // Rebuild per-map 3D diorama props cleanly
    this.scene.remove(this.envPropsGroup);
    disposeObject3D(this.envPropsGroup);
    this.envPropsGroup = buildMapEnvironmentProps(mapId, this.mats, !this.isSoftwareGl);
    this.scene.add(this.envPropsGroup);
  }

  private clearCombatEntities(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.group);
      disposeObject3D(e.group);
    }
    this.enemies = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.group);
    }
    this.projectiles = [];
    this.pendingBursts = [];
  }

  private syncStatsFromState(resetWeaponCounter: boolean): void {
    this.maxHp = getMaxHp(this.saveState.stats.maxHp);
    if (this.hp > this.maxHp || resetWeaponCounter) {
      this.hp = Math.min(this.maxHp, this.hp || this.maxHp);
    }
    if (resetWeaponCounter) {
      this.shotCounter = 0;
    }
  }

  public resize(): void {
    const rect = this.container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    this.width = rect.width;
    this.height = rect.height;
    this.dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setPixelRatio(this.dpr);

    this.overlayCanvas.width = Math.round(this.width * this.dpr);
    this.overlayCanvas.height = Math.round(this.height * this.dpr);
    this.overlayCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const aspect = this.width / Math.max(1, this.height);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    // Slightly wider pullback so outer 3D perimeter props frame the arena cleanly
    const dist = THREE.MathUtils.clamp(17.8 / Math.min(1, aspect * 0.94), 17.5, 24.5);
    this.baseCamPos.set(0, dist * 0.76, dist * 0.65);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0.35, 0.35);
  }

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastFrameTime = performance.now();
    if (this.enemies.length === 0) {
      this.spawnEnemy();
    }

    const scheduleNext = (cb: () => void) => {
      if (!this.isRunning) return;
      if (this.isSoftwareGl) {
        this.afterDraw(cb);
      } else {
        this.frameId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (!this.isRunning) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.renderOverlay2D();
      scheduleNext(tick);
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!this.isRunning) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public stop(): void {
    this.isRunning = false;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.clearCombatEntities();
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];
    for (const pr of this.pulseRings) {
      this.scene.remove(pr.mesh);
      pr.mat.dispose();
    }
    this.pulseRings = [];

    disposeObject3D(this.turretRoot);
    disposeObject3D(this.rangeRingsGroup);
    disposeObject3D(this.envPropsGroup);
    this.floorMesh.geometry.dispose();
    this.floorMat.dispose();
    this.floorTex?.dispose();
    this.aimLine.geometry.dispose();
    this.aimLineMat.dispose();
    this.hpArcMat.dispose();
    this.feverArcMat.dispose();
    this.bulletGeo.dispose();
    this.trailGeo.dispose();
    this.particleGeo.dispose();
    this.pulseRingGeo.dispose();
    Object.values(this.bulletMats).forEach((m) => m.dispose());
    Object.values(this.trailMats).forEach((m) => m.dispose());
    Object.values(this.particleMats).forEach((m) => m.dispose());
    this.mats.dispose();
    this.envRT.dispose();

    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  public activateFever(): void {
    this.feverTimeLeft = FEVER_DURATION_SEC;
    this.feverGauge = 0;
    this.callbacks.onFeverGaugeChange(0);
    gameAudio.playFever();
    this.spawnPulseRing(0xf59e0b, 5.2, 0.5);
    this.spawnFloatingText(0, 2.2, 0, '피버타임! 2배 가속', '#B45309', true);
    this.emitSnapshot();
  }

  public handleManualTap(clientX: number, clientY: number): void {
    const rect = this.container.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    this.tapRipples.push({ x, y, life: 0.28, maxLife: 0.28 });

    const autoUnlocked = this.saveState.stats.autoFire > 0;
    const isFever = this.feverTimeLeft > 0;

    if (!isFever) {
      const gain = autoUnlocked ? 4 : 5;
      this.feverGauge = Math.min(100, this.feverGauge + gain);
      this.callbacks.onFeverGaugeChange(this.feverGauge);
    }

    // Infinite rapid tap firing — zero ammo cap or reload pause
    this.triggerShot();
  }

  private triggerShot(): void {
    const weapon = getWeaponById(this.saveState.equippedWeaponId);
    const burstCount = weapon.burstCount ?? 1;

    this.shotCounter += 1;
    const isGuaranteedCrit = Boolean(
      weapon.guaranteedCritEvery && this.shotCounter % weapon.guaranteedCritEvery === 0
    );
    this.spawnProjectile(weapon, isGuaranteedCrit);

    if (burstCount > 1) {
      for (let i = 1; i < burstCount; i++) {
        this.pendingBursts.push({ delay: i * 0.075 });
      }
    }
  }

  private spawnPulseRing(colorHex: number, maxScale: number, duration: number): void {
    if (this.prefersReducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.pulseRingGeo, mat);
    mesh.position.y = 0.06;
    mesh.scale.setScalar(1.3);
    this.scene.add(mesh);
    this.pulseRings.push({
      mesh,
      mat,
      life: duration,
      maxLife: duration,
      maxScale,
    });
  }

  private spawnProjectile(weapon: WeaponData, forceGuaranteedCrit: boolean): void {
    const level = this.saveState.weaponLevels[weapon.id] ?? 1;
    const mastery = getMasteryTotals(this.saveState);
    const baseAtk = getWeaponAtk(weapon, level, mastery.atkMult);

    const critChance = Math.min(
      1,
      BASE_CRIT_CHANCE +
        getCritChanceBonus(this.saveState.stats.critChance) +
        (weapon.critChanceBonus ?? 0) +
        mastery.critChance
    );
    const critMult = (weapon.critMultiplier ?? BASE_CRIT_MULTIPLIER) + mastery.critDamage;
    const isCrit = forceGuaranteedCrit || Math.random() < critChance;
    const damage = Math.round(baseAtk * (isCrit ? critMult : 1));

    const milestoneTier = Math.min(3, Math.floor(level / 25));
    const evolvedScale = Math.pow(1.15, milestoneTier);
    const tierKey = isCrit
      ? 'crit'
      : milestoneTier === 0
        ? 'tier0'
        : milestoneTier === 1
          ? 'tier1'
          : milestoneTier === 2
            ? 'tier2'
            : 'tier3';

    let sideOffset = 0;
    if (weapon.dualBarrel) {
      const isLeft = this.barrelToggle % 2 === 0;
      sideOffset = isLeft ? -0.52 : 0.52;
      if (isLeft) this.leftBarrelRecoil = 0.28;
      else this.rightBarrelRecoil = 0.28;
      this.barrelToggle += 1;
    } else {
      this.recoilOffset = weapon.tier >= 5 ? 0.34 : 0.22;
    }

    const cos = Math.cos(this.turretAngle);
    const sin = Math.sin(this.turretAngle);
    const perpX = -sin * sideOffset;
    const perpZ = cos * sideOffset;

    const muzzleDist = this.weaponRig.muzzleOffset;
    const startX = cos * muzzleDist + perpX;
    const startZ = sin * muzzleDist + perpZ;

    // Composite 3D Bullet + Tapered 3D Trail Ribbon
    const group = new THREE.Group();
    const bulletMesh = new THREE.Mesh(this.bulletGeo, this.bulletMats[tierKey]);
    const scaleFactor = evolvedScale * (weapon.tier >= 5 ? 1.15 : 0.95);
    bulletMesh.scale.setScalar(scaleFactor);
    group.add(bulletMesh);

    const trailMesh = new THREE.Mesh(this.trailGeo, this.trailMats[tierKey]);
    const trailLenScale = 0.85 + milestoneTier * 0.35 + (isCrit ? 0.3 : 0);
    trailMesh.scale.set(trailLenScale, scaleFactor * 0.9, scaleFactor * 0.9);
    trailMesh.position.set(-0.62 * trailLenScale, 0, 0);
    group.add(trailMesh);

    group.position.set(startX, 0.98, startZ);
    group.rotation.y = -this.turretAngle;
    this.scene.add(group);

    const worldSpeed = weapon.projectileSpeed * 0.025;
    const worldKnockback = (weapon.knockback ?? 0) * 0.022 * (1 + mastery.knockbackMult);

    this.projectiles.push({
      x: startX,
      z: startZ,
      vx: cos * worldSpeed,
      vz: sin * worldSpeed,
      damage,
      isCrit,
      knockback: worldKnockback,
      radius: 0.22 * evolvedScale,
      life: 1.5,
      group,
    });

    this.weaponRig.muzzleFlash.position.set(muzzleDist, 0.12, sideOffset);
    this.weaponRig.muzzleFlash.visible = true;
    this.muzzleFlashTimer = 0.055;
    gameAudio.playShoot(weapon.soundProfile, isCrit);
  }

  private pickEnemyVariant(): EnemyVariant {
    const roll = Math.random();
    const thiefChance = this.saveState.recentStolenGold > 0 ? 0.13 : 0.05;
    const goldenChance = 0.075;
    const heavyChance = 0.15;
    const scoutChance = 0.22;

    if (roll < thiefChance) return 'thief';
    if (roll < thiefChance + goldenChance) return 'golden';
    if (roll < thiefChance + goldenChance + heavyChance) return 'heavy';
    if (roll < thiefChance + goldenChance + heavyChance + scoutChance) return 'scout';
    return 'normal';
  }

  private spawnEnemy(): void {
    const map = getMapById(this.saveState.currentMapId);
    const variant = this.pickEnemyVariant();
    const spec = ENEMY_VARIANTS.find((v) => v.id === variant) ?? ENEMY_VARIANTS[0];

    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * ARENA_SPAWN_RADIUS;
    const z = Math.sin(angle) * ARENA_SPAWN_RADIUS;

    const { group, bodyMeshes, bodyMat } = buildEnemyModel(
      map.id,
      variant,
      this.mats,
      !this.isSoftwareGl
    );
    const angleToCenter = Math.atan2(-z, -x);
    group.position.set(x, 0, z);
    group.rotation.y = -angleToCenter;
    this.scene.add(group);

    const maxHp = Math.max(10, Math.round(map.mobHp * spec.hpMult));
    const worldSpeed =
      map.mobSpeed * 0.032 * spec.speedMult * (0.93 + Math.random() * 0.14);
    const hitRadius =
      variant === 'heavy' ? 0.72 : variant === 'scout' ? 0.48 : 0.58 + map.id * 0.03;

    this.enemies.push({
      id: this.nextEnemyId++,
      variant,
      x,
      z,
      hp: maxHp,
      maxHp,
      goldMult: spec.goldMult,
      hitRadius,
      speed: worldSpeed,
      hitFlash: 0,
      squash: 0,
      angle: angleToCenter,
      walkPhase: Math.random() * Math.PI * 2,
      group,
      bodyMeshes,
      bodyMat,
    });
  }

  private spawnParticles3D(
    x: number,
    y: number,
    z: number,
    matKey: 'crimson' | 'amber' | 'emerald' | 'slate',
    count: number
  ): void {
    if (this.prefersReducedMotion) return;
    const mat = this.particleMats[matKey];
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 52) break;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      const scale = 0.6 + Math.random() * 0.7;
      mesh.scale.setScalar(scale);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 3.4;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 2.8,
        vz: Math.sin(ang) * spd,
        life: 0.42 + Math.random() * 0.18,
        maxLife: 0.6,
        mesh,
      });
    }
  }

  private spawnFloatingText(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    color: string,
    bold = false
  ): void {
    this.floatingTexts.push({
      wx,
      wy,
      wz,
      screenOffsetY: 0,
      text,
      color,
      life: 0.8,
      maxLife: 0.8,
      bold,
    });
  }

  private update(dt: number): void {
    const weapon = getWeaponById(this.saveState.equippedWeaponId);
    const map = getMapById(this.saveState.currentMapId);
    const mastery = getMasteryTotals(this.saveState);
    const isFever = this.feverTimeLeft > 0;

    // 1. Fever & Shockwave cooldown timers
    if (this.feverTimeLeft > 0) {
      this.feverTimeLeft = Math.max(0, this.feverTimeLeft - dt);
    }
    if (this.shockwaveCooldown > 0) {
      this.shockwaveCooldown = Math.max(0, this.shockwaveCooldown - dt);
    }

    // 2. Passive HP regeneration
    if (this.hp < this.maxHp) {
      this.hpRegenTimer += dt;
      if (this.hpRegenTimer >= 1.5) {
        this.hpRegenTimer = 0;
        this.hp = Math.min(this.maxHp, this.hp + Math.max(3, Math.round(this.maxHp * 0.03)));
      }
    }

    // 3. Pending burst shots
    for (let i = this.pendingBursts.length - 1; i >= 0; i--) {
      this.pendingBursts[i].delay -= dt;
      if (this.pendingBursts[i].delay <= 0) {
        this.pendingBursts.splice(i, 1);
        this.spawnProjectile(weapon, false);
      }
    }

    // 4. Enemy Spawning (accelerated by per-map upgrade level)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const mapLv = this.saveState.mapLevels[map.id] ?? 1;
      this.spawnTimer = getEffectiveSpawnInterval(map, mapLv);
      if (this.enemies.length < 34) {
        this.spawnEnemy();
      }
    }

    // 6. Auto-Aim Rotation toward nearest monster
    let nearestEnemy: Enemy3D | null = null;
    let nearestDistSq = Infinity;
    for (const enemy of this.enemies) {
      const dSq = enemy.x * enemy.x + enemy.z * enemy.z;
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearestEnemy = enemy;
      }
    }

    let aimAligned = false;
    if (nearestEnemy) {
      const targetAngle = Math.atan2(nearestEnemy.z, nearestEnemy.x);
      let diff = targetAngle - this.turretAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      const baseTurnDeg = getTurnSpeedDeg(
        this.saveState.stats.turnSpeed,
        mastery.turnSpeedMult
      );
      const turnMult = (weapon.turnSpeedMult ?? 1) * (isFever ? 2 : 1);
      const maxStep = (((baseTurnDeg * turnMult) * Math.PI) / 180) * dt;

      if (Math.abs(diff) <= maxStep) {
        this.turretAngle = targetAngle;
        aimAligned = true;
      } else {
        this.turretAngle += Math.sign(diff) * maxStep;
        aimAligned = Math.abs(diff) < 0.24;
      }
    }

    // Apply turret rotation & damped recoil kinematics
    this.weaponPivot.rotation.y = -this.turretAngle;
    this.recoilOffset = THREE.MathUtils.damp(this.recoilOffset, 0, 18, dt);
    this.weaponRig.recoilGroup.position.x = -this.recoilOffset;

    if (this.weaponRig.leftBarrelGroup && this.weaponRig.rightBarrelGroup) {
      this.leftBarrelRecoil = THREE.MathUtils.damp(this.leftBarrelRecoil, 0, 18, dt);
      this.rightBarrelRecoil = THREE.MathUtils.damp(this.rightBarrelRecoil, 0, 18, dt);
      this.weaponRig.leftBarrelGroup.position.x = 0.2 - this.leftBarrelRecoil;
      this.weaponRig.rightBarrelGroup.position.x = 0.2 - this.rightBarrelRecoil;
    }

    // Update 3D Aiming Sightline
    const aimLen = nearestEnemy ? Math.min(Math.sqrt(nearestDistSq), 8.2) : 6.0;
    const cosA = Math.cos(this.turretAngle);
    const sinA = Math.sin(this.turretAngle);
    this.aimLinePositions[0] = cosA * this.weaponRig.muzzleOffset;
    this.aimLinePositions[1] = 0.96;
    this.aimLinePositions[2] = sinA * this.weaponRig.muzzleOffset;
    this.aimLinePositions[3] = cosA * aimLen;
    this.aimLinePositions[4] = 0.65;
    this.aimLinePositions[5] = sinA * aimLen;
    this.aimLine.geometry.attributes.position.needsUpdate = true;
    this.aimLineMat.color.setHex(isFever ? 0xd97706 : 0x94a3b8);

    // 7. Auto-Fire logic (infinite ammo, zero reload interruption)
    const autoFireRate = getAutoFireRate(this.saveState.stats.autoFire);
    if (autoFireRate > 0 && nearestEnemy && aimAligned) {
      const effectiveRate =
        autoFireRate * (weapon.autoFireMult ?? 1) * (isFever ? 2 : 1);
      const interval = 1 / Math.max(0.1, effectiveRate);
      this.autoFireTimer += dt;
      if (this.autoFireTimer >= interval) {
        this.autoFireTimer = 0;
        this.triggerShot();
      }
    } else {
      this.autoFireTimer = Math.min(this.autoFireTimer, 0.25);
    }

    // 8. Projectiles update & collision
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      p.group.position.set(p.x, 0.96, p.z);

      if (p.life <= 0 || p.x * p.x + p.z * p.z > 135) {
        this.scene.remove(p.group);
        this.projectiles.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        const dx = e.x - p.x;
        const dz = e.z - p.z;
        const hitRad = e.hitRadius + p.radius;
        if (dx * dx + dz * dz <= hitRad * hitRad) {
          hit = true;
          e.hp -= p.damage;
          e.hitFlash = 0.1;
          e.squash = 1.0; // Impact squash punch!
          for (const m of e.bodyMeshes) {
            m.material = this.mats.hitFlashMat;
          }

          if (p.knockback > 0) {
            const kbScale = e.variant === 'heavy' ? 0.5 : 1.0;
            const dCenter = Math.hypot(e.x, e.z) || 1;
            e.x += (e.x / dCenter) * p.knockback * kbScale;
            e.z += (e.z / dCenter) * p.knockback * kbScale;
          }

          this.spawnFloatingText(
            e.x,
            1.65,
            e.z,
            p.isCrit ? `${formatCompactNumber(p.damage)}!` : formatCompactNumber(p.damage),
            p.isCrit ? '#B45309' : '#0F172A',
            p.isCrit
          );

          if (e.hp <= 0) {
            const baseKillReward = Math.floor(
              map.killGold * e.goldMult * (isFever ? 2 : 1) * (1 + mastery.goldMult)
            );
            let finalReward = baseKillReward;
            let clearStolen = false;

            if (e.variant === 'thief' && this.saveState.recentStolenGold > 0) {
              const recovered = Math.floor(this.saveState.recentStolenGold * 1.5);
              finalReward = Math.max(baseKillReward, recovered);
              clearStolen = true;
            }

            this.scene.remove(e.group);
            disposeObject3D(e.group);
            this.enemies.splice(j, 1);

            if (e.variant === 'golden') {
              this.spawnParticles3D(e.x, 0.75, e.z, 'amber', 12);
              this.spawnFloatingText(
                e.x,
                2.25,
                e.z,
                `황금 처치! +${formatGold(finalReward)}`,
                '#B45309',
                true
              );
              gameAudio.playSpecialKill();
            } else if (e.variant === 'thief') {
              this.spawnParticles3D(e.x, 0.75, e.z, 'emerald', 8);
              this.spawnParticles3D(e.x, 0.85, e.z, 'amber', 6);
              this.spawnFloatingText(
                e.x,
                2.25,
                e.z,
                clearStolen
                  ? `약탈금 1.5배 회수! +${formatGold(finalReward)}`
                  : `도둑 처치! +${formatGold(finalReward)}`,
                '#047857',
                true
              );
              gameAudio.playSpecialKill();
            } else {
              this.spawnParticles3D(e.x, 0.65, e.z, 'crimson', 6);
              this.spawnParticles3D(e.x, 0.85, e.z, 'amber', 3);
              this.spawnFloatingText(
                e.x,
                2.05,
                e.z,
                `+${formatGold(finalReward)}`,
                '#B45309',
                true
              );
              gameAudio.playKill();
            }

            this.callbacks.onKill(finalReward, e.variant, clearStolen);
          } else {
            this.spawnParticles3D(p.x, 0.8, p.z, 'slate', 2);
          }
          break;
        }
      }

      if (hit) {
        this.scene.remove(p.group);
        this.projectiles.splice(i, 1);
      }
    }

    // 9. Enemies movement, stride, squash recovery & center contact
    const nowMs = Date.now();
    this.lootHitTimestamps = this.lootHitTimestamps.filter((ts) => nowMs - ts < 12000);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.hitFlash === 0) {
          for (const m of e.bodyMeshes) {
            m.material = e.bodyMat;
          }
        }
      }

      // Smooth squash & stretch recovery on hit
      e.squash = THREE.MathUtils.damp(e.squash, 0, 16, dt);
      const sx = 1 + e.squash * 0.24;
      const sy = 1 - e.squash * 0.28;
      e.group.scale.set(sx, sy, sx);

      const dist = Math.hypot(e.x, e.z) || 1;
      e.angle = Math.atan2(-e.z, -e.x);
      e.x += (-e.x / dist) * e.speed * dt;
      e.z += (-e.z / dist) * e.speed * dt;

      e.walkPhase += dt * (e.speed * 4.5);
      const bobY = this.prefersReducedMotion ? 0 : Math.abs(Math.sin(e.walkPhase)) * 0.08;
      const tiltZ = this.prefersReducedMotion ? 0 : Math.sin(e.walkPhase) * 0.06;
      e.group.position.set(e.x, bobY, e.z);
      e.group.rotation.y = -e.angle;
      e.group.rotation.x = tiltZ;

      if (dist <= TURRET_HIT_RADIUS + e.hitRadius * 0.65) {
        this.scene.remove(e.group);
        disposeObject3D(e.group);
        this.enemies.splice(i, 1);

        const hitDamage =
          e.variant === 'heavy' ? Math.round(map.mobDamage * 1.4) : map.mobDamage;
        this.hp = Math.max(0, this.hp - hitDamage);
        this.shakeTimer = this.prefersReducedMotion ? 0 : 0.22;
        gameAudio.playLootHit();

        // If HP hits 0 while shockwave is cooling down, turret takes heavier vulnerable loot hit
        const vulnerableMult = this.hp <= 0 && this.shockwaveCooldown > 0 ? 1.35 : 1.0;
        const stolen = calculateStolenGold(
          this.saveState.gold,
          map,
          this.saveState.stats.lootResist,
          mastery.lootResist,
          vulnerableMult
        );

        if (stolen > 0) {
          this.callbacks.onLootTaken(stolen);
          this.spawnFloatingText(0, 2.3, 0, `-${formatGold(stolen)} 약탈`, '#DC2626', true);
        } else {
          this.spawnFloatingText(0, 2.3, 0, `-${hitDamage} HP`, '#DC2626', true);
        }

        this.spawnParticles3D(0, 0.8, 0, 'crimson', 8);
        this.lootHitTimestamps.push(nowMs);

        if (this.lootHitTimestamps.length >= 2 && map.id > 1) {
          this.callbacks.onConsecutiveLootWarning(this.lootHitTimestamps.length);
        }

        // Strategic Emergency Shockwave with 15s Cooldown
        if (this.hp <= 0) {
          if (this.shockwaveCooldown <= 0) {
            this.shockwaveCooldown = SHOCKWAVE_COOLDOWN_SEC;
            this.hp = Math.round(this.maxHp * 0.65);
            this.spawnPulseRing(0xdc2626, 6.2, 0.45);
            for (const other of this.enemies) {
              const od = Math.hypot(other.x, other.z) || 1;
              other.x += (other.x / od) * 3.2;
              other.z += (other.z / od) * 3.2;
            }
            this.spawnFloatingText(0, 2.65, 0, '긴급 충격파 방출!', '#B45309', true);
          } else {
            this.hp = Math.round(this.maxHp * 0.3);
            this.spawnFloatingText(
              0,
              2.65,
              0,
              `충격파 대기 중 (${Math.ceil(this.shockwaveCooldown)}초)`,
              '#DC2626',
              true
            );
          }
        }
      }
    }

    // 10. Update 3D Floor HP & Fever Gauge Arcs
    const hpRatio = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    this.hpArcMesh.geometry.setDrawRange(0, Math.round(hpRatio * RING_SEGMENTS) * 6);
    this.hpArcMat.color.setHex(
      hpRatio > 0.5 ? 0x059669 : hpRatio > 0.25 ? 0xd97706 : 0xdc2626
    );

    if (isFever) {
      const remRatio = Math.max(0, Math.min(1, this.feverTimeLeft / FEVER_DURATION_SEC));
      this.feverArcMesh.geometry.setDrawRange(0, Math.round(remRatio * RING_SEGMENTS) * 6);
      this.feverArcMat.color.setHex(0xf59e0b);
    } else {
      const feverRatio = Math.max(0, Math.min(1, this.feverGauge / 100));
      this.feverArcMesh.geometry.setDrawRange(0, Math.round(feverRatio * RING_SEGMENTS) * 6);
      this.feverArcMat.color.setHex(this.feverGauge >= 100 ? 0xf59e0b : 0xd97706);
    }

    // 11. Muzzle flash & Camera shake decay
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      if (this.muzzleFlashTimer === 0) {
        this.weaponRig.muzzleFlash.visible = false;
      }
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const amp = (this.shakeTimer / 0.22) * 0.28;
      this.camera.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * amp,
        this.baseCamPos.y + (Math.random() - 0.5) * amp * 0.5,
        this.baseCamPos.z
      );
    } else {
      this.camera.position.copy(this.baseCamPos);
    }

    // 12. 3D Pulse Rings update (Reload-complete & Shockwave)
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const pr = this.pulseRings[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.scene.remove(pr.mesh);
        pr.mat.dispose();
        this.pulseRings.splice(i, 1);
      } else {
        const t = 1 - pr.life / pr.maxLife;
        const scale = 1.3 + (pr.maxScale - 1.3) * (1 - Math.pow(1 - t, 3));
        pr.mesh.scale.setScalar(scale);
        pr.mat.opacity = (1 - t) * 0.72;
      }
    }

    // 13. 3D Particles physics
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.vy -= 11.5 * dt;
      pt.x += pt.vx * dt;
      pt.y = Math.max(0.08, pt.y + pt.vy * dt);
      pt.z += pt.vz * dt;
      if (pt.y <= 0.09 && pt.vy < 0) {
        pt.vy *= -0.35;
        pt.vx *= 0.7;
        pt.vz *= 0.7;
      }
      pt.life -= dt;
      pt.mesh.position.set(pt.x, pt.y, pt.z);
      pt.mesh.rotation.x += dt * 7;
      pt.mesh.rotation.y += dt * 6;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));

      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // 14. Floating texts & tap ripples
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.screenOffsetY -= 38 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.tapRipples.length - 1; i >= 0; i--) {
      this.tapRipples[i].life -= dt;
      if (this.tapRipples[i].life <= 0) this.tapRipples.splice(i, 1);
    }

    // 15. Periodic HUD snapshot
    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.08) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number } {
    _projVec.set(wx, wy, wz);
    _projVec.project(this.camera);
    return {
      x: (_projVec.x * 0.5 + 0.5) * this.width,
      y: (-_projVec.y * 0.5 + 0.5) * this.height,
    };
  }

  private renderOverlay2D(): void {
    const ctx = this.overlayCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Tap ripples
    for (const r of this.tapRipples) {
      const prog = 1 - r.life / r.maxLife;
      ctx.strokeStyle = `rgba(217, 119, 6, ${(1 - prog) * 0.55})`;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 10 + prog * 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Enemy mini HP bars, special tags (황금/도둑), & lock-on reticle
    let nearest: Enemy3D | null = null;
    let minD = Infinity;
    for (const e of this.enemies) {
      const d = e.x * e.x + e.z * e.z;
      if (d < minD) {
        minD = d;
        nearest = e;
      }

      if (e.variant === 'golden' || e.variant === 'thief') {
        const tagPos = this.projectToScreen(e.x, 1.85, e.z);
        ctx.font = '700 13px "Outfit", "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
        const label = e.variant === 'golden' ? '황금 8배' : '도둑';
        ctx.strokeText(label, tagPos.x, tagPos.y);
        ctx.fillStyle = e.variant === 'golden' ? '#B45309' : '#047857';
        ctx.fillText(label, tagPos.x, tagPos.y);
      }

      if (e.hp < e.maxHp) {
        const pos = this.projectToScreen(e.x, 1.55, e.z);
        const barW = e.variant === 'heavy' ? 42 : 34;
        const barH = 4;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.fillRect(pos.x - barW / 2, pos.y, barW, barH);
        ctx.fillStyle =
          e.variant === 'golden'
            ? '#D97706'
            : e.variant === 'thief'
              ? '#059669'
              : '#DC2626';
        ctx.fillRect(pos.x - barW / 2, pos.y, barW * Math.max(0, e.hp / e.maxHp), barH);
      }
    }

    if (nearest) {
      const pos = this.projectToScreen(nearest.x, 0.7, nearest.z);
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Fever status directly below 3D turret base
    const baseLabelPos = this.projectToScreen(0, 0.05, 2.05);
    ctx.font = '600 13px "Outfit", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
    let baseText = `피버 ${Math.round(this.feverGauge)}%`;
    let baseColor = '#334155';
    if (this.feverTimeLeft > 0) {
      baseText = `피버 ${this.feverTimeLeft.toFixed(1)}초`;
      baseColor = '#B45309';
    } else if (this.feverGauge >= 100) {
      baseText = '피버 준비 완료!';
      baseColor = '#B45309';
    }
    ctx.strokeText(baseText, baseLabelPos.x, baseLabelPos.y + 8);
    ctx.fillStyle = baseColor;
    ctx.fillText(baseText, baseLabelPos.x, baseLabelPos.y + 8);

    // 4. Floating damage & gold texts
    for (const ft of this.floatingTexts) {
      const pos = this.projectToScreen(ft.wx, ft.wy, ft.wz);
      const y = pos.y + ft.screenOffsetY;
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font = `${ft.bold ? '700 14px' : '600 13px'} "Outfit", "Noto Sans KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.strokeText(ft.text, pos.x, y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, pos.x, y);
    }
    ctx.globalAlpha = 1;
  }

  private emitSnapshot(): void {
    this.callbacks.onSnapshot({
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      feverGauge: Math.round(this.feverGauge),
      feverTimeLeft: Number(this.feverTimeLeft.toFixed(1)),
      shockwaveCooldown: Number(this.shockwaveCooldown.toFixed(1)),
      estimatedGoldPerMin: estimateGoldPerMinute(this.saveState, this.feverTimeLeft > 0),
      enemyCount: this.enemies.length,
      recentStolenGold: this.saveState.recentStolenGold,
      consecutiveLootHits: this.lootHitTimestamps.length,
    });
  }
}
