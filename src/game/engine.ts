import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import {
  BASE_CRIT_CHANCE,
  BASE_CRIT_MULTIPLIER,
  FEVER_DURATION_SEC,
  calculateStolenGold,
  estimateGoldPerMinute,
  formatCompactNumber,
  formatGold,
  getAutoFireRate,
  getMapById,
  getMaxHp,
  getReloadReduction,
  getTurnSpeedDeg,
  getWeaponAtk,
  getWeaponById,
} from './data';
import {
  MaterialLibrary,
  WeaponRig3D,
  buildEnemyModel,
  buildTurretPedestal,
  buildWeaponModel,
  createMaterialLibrary,
  createStudioFloorTexture,
  disposeObject3D,
} from './models3d';
import { BattleSnapshot, SaveState, WeaponData } from './types';

interface Enemy3D {
  id: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  hitRadius: number;
  speed: number;
  hitFlash: number;
  angle: number;
  walkPhase: number;
  group: THREE.Group;
  bodyMeshes: THREE.Mesh[];
  bodyMat: THREE.MeshStandardMaterial;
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
  mesh: THREE.Mesh;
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
  onGoldChange: (delta: number, isKillReward: boolean, stolenAmount?: number) => void;
  onFeverGaugeChange: (gauge: number) => void;
  onConsecutiveLootWarning: (count: number) => void;
  onSnapshot: (snapshot: BattleSnapshot) => void;
}

const ARENA_SPAWN_RADIUS = 8.4;
const TURRET_HIT_RADIUS = 1.45;
const RING_SEGMENTS = 64;

// Pre-allocated vectors for zero-GC render loop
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

  // Floor & environment
  private floorMesh: THREE.Mesh;
  private floorMat: THREE.MeshStandardMaterial;
  private floorTex: THREE.CanvasTexture | null = null;
  private rangeRingsGroup: THREE.Group;

  // Turret & weapon rig
  private turretRoot: THREE.Group;
  private weaponPivot: THREE.Group;
  private weaponRig: WeaponRig3D;
  private currentWeaponTier = 1;

  // 3D Floor Gauges (zero-allocation drawRange updates)
  private hpArcMesh: THREE.Mesh;
  private hpArcMat: THREE.MeshBasicMaterial;
  private ammoArcMesh: THREE.Mesh;
  private ammoArcMat: THREE.MeshBasicMaterial;

  // Aim sightline
  private aimLine: THREE.Line;
  private aimLinePositions: Float32Array;
  private aimLineMat: THREE.LineBasicMaterial;

  // Shared projectile / particle geometries & materials
  private bulletGeo: THREE.CapsuleGeometry;
  private particleGeo: THREE.BoxGeometry;
  private bulletMats: Record<string, THREE.MeshStandardMaterial>;
  private particleMats: Record<string, THREE.MeshStandardMaterial>;

  // Loop & dimensions
  private frameId: number | null = null;
  private isRunning = false;
  private lastFrameTime = 0;
  private width = 360;
  private height = 420;
  private dpr = 1;
  private prefersReducedMotion = false;
  private baseCamPos = new THREE.Vector3(0, 13.5, 11.2);

  // Combat entities
  private enemies: Enemy3D[] = [];
  private projectiles: Projectile3D[] = [];
  private particles: Particle3D[] = [];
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
  private ammo = 6;
  private maxAmmo = 6;
  private isReloading = false;
  private reloadTimer = 0;
  private reloadDuration = 0.6;
  private shotIndexInMag = 0;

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

    // 1. WebGL Renderer setup with Software-GL Guard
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

    // WebGL context loss safety
    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.stop();
    };
    this.contextRestoredHandler = () => {
      if (!this.isRunning) this.start();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    // 2. Scene, Studio Environment & Fog
    const initMap = getMapById(initialState.currentMapId);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initMap.theme.bg);
    this.scene.fog = new THREE.Fog(initMap.theme.bg, 19, 36);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.5, 65);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0.35, 0.3);

    // 4. Balanced 3-Point Bright Gallery Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.95);
    hemiLight.position.set(0, 20, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(8, 16, 10);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 38;
    keyLight.shadow.camera.left = -11;
    keyLight.shadow.camera.right = 11;
    keyLight.shadow.camera.top = 11;
    keyLight.shadow.camera.bottom = -11;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    rimLight.position.set(-9, 10, -10);
    this.scene.add(rimLight);

    // 5. Material Library
    this.mats = createMaterialLibrary();

    // 6. Extended Architectural White Studio Floor
    this.floorTex = createStudioFloorTexture(
      initMap.theme,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), this.floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Subtle Architectural Range Rings on Floor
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

    // 7. Central Turret Pedestal + 3D Floor HP & Reload Gauges
    this.turretRoot = new THREE.Group();
    this.scene.add(this.turretRoot);
    const pedestal = buildTurretPedestal(this.mats, !this.isSoftwareGl);
    this.turretRoot.add(pedestal);

    // Static track rings for HP & Ammo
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

    // Dynamic HP Arc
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

    // Dynamic Ammo / Reload Arc
    const ammoArcGeo = new THREE.RingGeometry(1.34, 1.48, RING_SEGMENTS);
    this.ammoArcMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.ammoArcMesh = new THREE.Mesh(ammoArcGeo, this.ammoArcMat);
    this.ammoArcMesh.rotation.x = -Math.PI / 2;
    this.ammoArcMesh.rotation.z = Math.PI / 2;
    this.ammoArcMesh.position.y = 0.036;
    this.turretRoot.add(this.ammoArcMesh);

    // Weapon Pivot & Initial Weapon Model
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

    // 9. Shared Projectile & Particle Geometries/Materials
    this.bulletGeo = new THREE.CapsuleGeometry(0.11, 0.34, 6, 10);
    this.bulletGeo.rotateZ(Math.PI / 2); // oriented along +X
    this.particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

    this.bulletMats = {
      tier0: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.25,
        metalness: 0.85,
      }),
      tier1: new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.85,
      }),
      tier2: new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0xea580c,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.7,
      }),
      tier3: new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.6,
      }),
      crit: new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.75,
      }),
    };

    this.particleMats = {
      crimson: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.2 }),
      amber: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.5 }),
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

    if (mapChanged) {
      this.clearCombatEntities();
      this.lootHitTimestamps = [];
      this.spawnTimer = 0.35;
      this.hp = this.maxHp;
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
    const map = getMapById(mapId);
    this.scene.background = new THREE.Color(map.theme.bg);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(map.theme.bg);
    }
    if (this.floorTex) this.floorTex.dispose();
    this.floorTex = createStudioFloorTexture(
      map.theme,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.floorMat.map = this.floorTex;
    this.floorMat.needsUpdate = true;
  }

  private clearCombatEntities(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.group);
      disposeObject3D(e.group);
    }
    this.enemies = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
    }
    this.projectiles = [];
    this.pendingBursts = [];
  }

  private syncStatsFromState(resetMagazine: boolean): void {
    const weapon = getWeaponById(this.saveState.equippedWeaponId);
    this.maxHp = getMaxHp(this.saveState.stats.maxHp);
    if (this.hp > this.maxHp || resetMagazine) {
      this.hp = Math.min(this.maxHp, this.hp || this.maxHp);
    }
    this.maxAmmo = weapon.magazine;
    this.reloadDuration = Math.max(
      0.18,
      weapon.reloadTime * (1 - getReloadReduction(this.saveState.stats.reloadSpeed))
    );
    if (resetMagazine) {
      this.ammo = weapon.magazine;
      this.isReloading = false;
      this.reloadTimer = 0;
      this.shotIndexInMag = 0;
    } else if (this.ammo > this.maxAmmo) {
      this.ammo = this.maxAmmo;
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

    // Responsive framing so 3D turret & 360° arena look balanced on both 9:16 mobile & 1440px desktop
    const dist = THREE.MathUtils.clamp(16.2 / Math.min(1, aspect * 0.95), 16.0, 22.8);
    this.baseCamPos.set(0, dist * 0.77, dist * 0.64);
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
    for (const pt of this.particles) {
      this.scene.remove(pt.mesh);
    }
    this.particles = [];

    disposeObject3D(this.turretRoot);
    disposeObject3D(this.rangeRingsGroup);
    this.floorMesh.geometry.dispose();
    this.floorMat.dispose();
    this.floorTex?.dispose();
    this.aimLine.geometry.dispose();
    this.aimLineMat.dispose();
    this.hpArcMat.dispose();
    this.ammoArcMat.dispose();
    this.bulletGeo.dispose();
    this.particleGeo.dispose();
    Object.values(this.bulletMats).forEach((m) => m.dispose());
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
    this.isReloading = false;
    this.reloadTimer = 0;
    this.ammo = this.maxAmmo;
    this.callbacks.onFeverGaugeChange(0);
    gameAudio.playFever();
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

    if (autoUnlocked || isFever) {
      this.triggerShot(false);
    } else {
      if (this.isReloading) return;
      this.triggerShot(true);
    }
  }

  private triggerShot(consumeAmmo: boolean): void {
    const weapon = getWeaponById(this.saveState.equippedWeaponId);
    const isFever = this.feverTimeLeft > 0;

    if (consumeAmmo && !isFever) {
      if (this.ammo <= 0) {
        this.startReload();
        return;
      }
      this.ammo -= 1;
    }

    const burstCount = weapon.burstCount ?? 1;
    this.spawnProjectile(weapon, this.shotIndexInMag === 0);
    this.shotIndexInMag += 1;

    if (burstCount > 1) {
      for (let i = 1; i < burstCount; i++) {
        this.pendingBursts.push({ delay: i * 0.075 });
      }
    }

    if (consumeAmmo && !isFever && this.ammo <= 0) {
      this.startReload();
    }
  }

  private startReload(): void {
    if (this.isReloading) return;
    this.isReloading = true;
    this.reloadTimer = 0;
    this.shotIndexInMag = 0;
  }

  private spawnProjectile(weapon: WeaponData, isFirstMagShot: boolean): void {
    const level = this.saveState.weaponLevels[weapon.id] ?? 1;
    const baseAtk = getWeaponAtk(weapon, level);

    const critChance = Math.min(1, BASE_CRIT_CHANCE + (weapon.critChanceBonus ?? 0));
    const critMult = weapon.critMultiplier ?? BASE_CRIT_MULTIPLIER;
    const isCrit =
      (Boolean(weapon.firstShotCrit) && isFirstMagShot) || Math.random() < critChance;
    const damage = Math.round(baseAtk * (isCrit ? critMult : 1));

    // Exact Lv.25 / Lv.50 / Lv.100 milestone scaling (1.15x per tier)
    const milestoneTier = Math.min(3, Math.floor(level / 25));
    const evolvedScale = Math.pow(1.15, milestoneTier);

    const mat = isCrit
      ? this.bulletMats.crit
      : milestoneTier === 0
        ? this.bulletMats.tier0
        : milestoneTier === 1
          ? this.bulletMats.tier1
          : milestoneTier === 2
            ? this.bulletMats.tier2
            : this.bulletMats.tier3;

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

    const mesh = new THREE.Mesh(this.bulletGeo, mat);
    mesh.scale.setScalar(evolvedScale * (weapon.tier >= 5 ? 1.15 : 0.95));
    mesh.position.set(startX, 0.98, startZ);
    mesh.rotation.y = -this.turretAngle;
    this.scene.add(mesh);

    // World speed scaled cleanly from spec projectileSpeed
    const worldSpeed = weapon.projectileSpeed * 0.025;
    const worldKnockback = (weapon.knockback ?? 0) * 0.022;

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
      mesh,
    });

    // Position muzzle flash cleanly (including dual barrel side)
    this.weaponRig.muzzleFlash.position.set(muzzleDist, 0.12, sideOffset);
    this.weaponRig.muzzleFlash.visible = true;
    this.muzzleFlashTimer = 0.055;
    gameAudio.playShoot(weapon.soundProfile, isCrit);
  }

  private spawnEnemy(): void {
    const map = getMapById(this.saveState.currentMapId);
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * ARENA_SPAWN_RADIUS;
    const z = Math.sin(angle) * ARENA_SPAWN_RADIUS;

    const { group, bodyMeshes, bodyMat } = buildEnemyModel(
      map.id,
      this.mats,
      !this.isSoftwareGl
    );
    const angleToCenter = Math.atan2(-z, -x);
    group.position.set(x, 0, z);
    group.rotation.y = -angleToCenter;
    this.scene.add(group);

    const worldSpeed = map.mobSpeed * 0.032 * (0.92 + Math.random() * 0.16);

    this.enemies.push({
      id: this.nextEnemyId++,
      x,
      z,
      hp: map.mobHp,
      maxHp: map.mobHp,
      hitRadius: 0.56 + map.id * 0.04,
      speed: worldSpeed,
      hitFlash: 0,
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
    matKey: 'crimson' | 'amber' | 'slate',
    count: number
  ): void {
    if (this.prefersReducedMotion) return;
    const mat = this.particleMats[matKey];
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 48) break;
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
      life: 0.75,
      maxLife: 0.75,
      bold,
    });
  }

  private update(dt: number): void {
    const weapon = getWeaponById(this.saveState.equippedWeaponId);
    const map = getMapById(this.saveState.currentMapId);
    const isFever = this.feverTimeLeft > 0;

    // 1. Fever timer
    if (this.feverTimeLeft > 0) {
      this.feverTimeLeft = Math.max(0, this.feverTimeLeft - dt);
    }

    // 2. Passive HP regeneration
    if (this.hp < this.maxHp) {
      this.hpRegenTimer += dt;
      if (this.hpRegenTimer >= 1.5) {
        this.hpRegenTimer = 0;
        this.hp = Math.min(this.maxHp, this.hp + Math.max(3, Math.round(this.maxHp * 0.03)));
      }
    }

    // 3. Reloading progress
    if (this.isReloading) {
      if (isFever) {
        this.isReloading = false;
        this.ammo = this.maxAmmo;
        this.reloadTimer = 0;
      } else {
        this.reloadTimer += dt;
        if (this.reloadTimer >= this.reloadDuration) {
          this.isReloading = false;
          this.reloadTimer = 0;
          this.ammo = this.maxAmmo;
          this.shotIndexInMag = 0;
        }
      }
    }

    // 4. Pending burst shots
    for (let i = this.pendingBursts.length - 1; i >= 0; i--) {
      this.pendingBursts[i].delay -= dt;
      if (this.pendingBursts[i].delay <= 0) {
        this.pendingBursts.splice(i, 1);
        this.spawnProjectile(weapon, false);
      }
    }

    // 5. Enemy Spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = map.spawnInterval;
      if (this.enemies.length < 28) {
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

      const baseTurnDeg = getTurnSpeedDeg(this.saveState.stats.turnSpeed);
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

    // 7. Auto-Fire logic
    const autoFireRate = getAutoFireRate(this.saveState.stats.autoFire);
    if (autoFireRate > 0 && !this.isReloading && nearestEnemy && aimAligned) {
      const effectiveRate =
        autoFireRate * (weapon.autoFireMult ?? 1) * (isFever ? 2 : 1);
      const interval = 1 / Math.max(0.1, effectiveRate);
      this.autoFireTimer += dt;
      if (this.autoFireTimer >= interval) {
        this.autoFireTimer = 0;
        this.triggerShot(true);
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
      p.mesh.position.set(p.x, 0.96, p.z);

      if (p.life <= 0 || p.x * p.x + p.z * p.z > 130) {
        this.scene.remove(p.mesh);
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
          for (const m of e.bodyMeshes) {
            m.material = this.mats.hitFlashMat;
          }

          if (p.knockback > 0) {
            const dCenter = Math.hypot(e.x, e.z) || 1;
            e.x += (e.x / dCenter) * p.knockback;
            e.z += (e.z / dCenter) * p.knockback;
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
            const reward = Math.floor(map.killGold * (isFever ? 2 : 1));
            this.scene.remove(e.group);
            disposeObject3D(e.group);
            this.enemies.splice(j, 1);

            this.spawnParticles3D(e.x, 0.65, e.z, 'crimson', 6);
            this.spawnParticles3D(e.x, 0.85, e.z, 'amber', 3);
            this.spawnFloatingText(e.x, 2.05, e.z, `+${formatGold(reward)}`, '#B45309', true);
            gameAudio.playKill();
            this.callbacks.onGoldChange(reward, true);
          } else {
            this.spawnParticles3D(p.x, 0.8, p.z, 'slate', 2);
          }
          break;
        }
      }

      if (hit) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 9. Enemies movement, walk cycle & center contact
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

      const dist = Math.hypot(e.x, e.z) || 1;
      e.angle = Math.atan2(-e.z, -e.x);
      e.x += (-e.x / dist) * e.speed * dt;
      e.z += (-e.z / dist) * e.speed * dt;

      // Subtle grounded stride animation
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

        this.hp = Math.max(0, this.hp - map.mobDamage);
        this.shakeTimer = this.prefersReducedMotion ? 0 : 0.22;
        gameAudio.playLootHit();

        const stolen = calculateStolenGold(
          this.saveState.gold,
          map,
          this.saveState.stats.lootResist
        );

        if (stolen > 0) {
          this.callbacks.onGoldChange(-stolen, false, stolen);
          this.spawnFloatingText(0, 2.3, 0, `-${formatGold(stolen)} 약탈`, '#DC2626', true);
        } else {
          this.spawnFloatingText(0, 2.3, 0, `-${map.mobDamage} HP`, '#DC2626', true);
        }

        this.spawnParticles3D(0, 0.8, 0, 'crimson', 8);
        this.lootHitTimestamps.push(nowMs);

        if (this.lootHitTimestamps.length >= 2 && map.id > 1) {
          this.callbacks.onConsecutiveLootWarning(this.lootHitTimestamps.length);
        }

        if (this.hp <= 0) {
          this.hp = Math.round(this.maxHp * 0.65);
          for (const other of this.enemies) {
            const od = Math.hypot(other.x, other.z) || 1;
            other.x += (other.x / od) * 2.6;
            other.z += (other.z / od) * 2.6;
          }
          this.spawnFloatingText(0, 2.6, 0, '긴급 충격파 방출', '#B45309', true);
        }
      }
    }

    // 10. Update 3D Floor HP & Reload Arcs (zero-GC drawRange)
    const hpRatio = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    this.hpArcMesh.geometry.setDrawRange(0, Math.round(hpRatio * RING_SEGMENTS) * 6);
    this.hpArcMat.color.setHex(
      hpRatio > 0.5 ? 0x059669 : hpRatio > 0.25 ? 0xd97706 : 0xdc2626
    );

    if (isFever) {
      this.ammoArcMesh.geometry.setDrawRange(0, RING_SEGMENTS * 6);
      this.ammoArcMat.color.setHex(0xf59e0b);
    } else if (this.isReloading) {
      const prog = Math.min(1, this.reloadTimer / Math.max(0.05, this.reloadDuration));
      this.ammoArcMesh.geometry.setDrawRange(0, Math.round(prog * RING_SEGMENTS) * 6);
      this.ammoArcMat.color.setHex(0x2563eb);
    } else {
      const ammoRatio = Math.max(0, Math.min(1, this.ammo / Math.max(1, this.maxAmmo)));
      this.ammoArcMesh.geometry.setDrawRange(0, Math.round(ammoRatio * RING_SEGMENTS) * 6);
      this.ammoArcMat.color.setHex(0xd97706);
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

    // 12. 3D Particles physics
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
      const s = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);

      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // 13. Floating texts & tap ripples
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

    // 14. Periodic HUD snapshot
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

    // 2. Enemy mini HP bars & nearest target lock-on indicator
    let nearest: Enemy3D | null = null;
    let minD = Infinity;
    for (const e of this.enemies) {
      const d = e.x * e.x + e.z * e.z;
      if (d < minD) {
        minD = d;
        nearest = e;
      }

      if (e.hp < e.maxHp) {
        const pos = this.projectToScreen(e.x, 1.55, e.z);
        const barW = 34;
        const barH = 4;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.fillRect(pos.x - barW / 2, pos.y, barW, barH);
        ctx.fillStyle = '#DC2626';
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

    // 3. Ammo / Reload status directly below 3D turret base
    const baseLabelPos = this.projectToScreen(0, 0.05, 2.05);
    ctx.font = '600 13px "Outfit", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    if (this.feverTimeLeft > 0) {
      ctx.fillStyle = '#B45309';
      ctx.fillText(`피버 ${this.feverTimeLeft.toFixed(1)}초`, baseLabelPos.x, baseLabelPos.y + 8);
    } else if (this.isReloading) {
      ctx.fillStyle = '#2563EB';
      ctx.fillText('장전 중', baseLabelPos.x, baseLabelPos.y + 8);
    } else {
      ctx.fillStyle = '#475569';
      ctx.fillText(`${this.ammo} / ${this.maxAmmo}`, baseLabelPos.x, baseLabelPos.y + 8);
    }

    // 4. Floating damage & gold texts (crisp light-halo stroke on white studio)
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
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading
        ? Math.min(1, this.reloadTimer / Math.max(0.05, this.reloadDuration))
        : 1,
      feverGauge: Math.round(this.feverGauge),
      feverTimeLeft: Number(this.feverTimeLeft.toFixed(1)),
      estimatedGoldPerMin: estimateGoldPerMinute(this.saveState, this.feverTimeLeft > 0),
      enemyCount: this.enemies.length,
      recentStolenGold: this.saveState.recentStolenGold,
      consecutiveLootHits: this.lootHitTimestamps.length,
    });
  }
}
