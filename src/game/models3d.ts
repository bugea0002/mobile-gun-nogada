import * as THREE from 'three';
import { EnemyVariant, MapTheme } from './types';

export interface MaterialLibrary {
  ceramicWhite: THREE.MeshStandardMaterial;
  ceramicLight: THREE.MeshStandardMaterial;
  brickLight: THREE.MeshStandardMaterial;
  concreteMatte: THREE.MeshStandardMaterial;
  charcoalMatte: THREE.MeshStandardMaterial;
  polymerDark: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  polishedBrass: THREE.MeshPhysicalMaterial;
  goldenArmor: THREE.MeshPhysicalMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  lightWood: THREE.MeshStandardMaterial;
  rubberBand: THREE.MeshStandardMaterial;
  rubberRed: THREE.MeshStandardMaterial;
  cactusGreen: THREE.MeshStandardMaterial;
  thiefEmerald: THREE.MeshStandardMaterial;
  harborNavy: THREE.MeshStandardMaterial;
  emberGlow: THREE.MeshStandardMaterial;
  beaconGlow: THREE.MeshStandardMaterial;
  visorDark: THREE.MeshPhysicalMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  hitFlashMat: THREE.MeshStandardMaterial;
  enemyAccentMat: THREE.MeshStandardMaterial;
  enemyMaterials: Record<number, THREE.MeshStandardMaterial>;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createStudioFloorTexture(
  mapId: number,
  theme: MapTheme,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(mapId * 9187 + 1337);

  // Base ground tone
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, size, size);

  if (mapId === 1) {
    // Map 1: 뒷골목 공터 — Sunlit light asphalt, sidewalk slab seams, dashed yellow alley line & storm grates
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 2.2;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(15, 23, 42, 0.065)' : 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(x, y, r, r);
    }

    // Concrete sidewalk slabs along tile borders
    const slab = size / 8;
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const p = i * slab;
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
    }
    ctx.stroke();

    // Subtle secondary curb strip & dashed amber-yellow alley markings
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fillRect(0, size * 0.44, size, size * 0.12);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.48)';
    for (let x = 24; x < size; x += 128) {
      ctx.fillRect(x, size * 0.494, 68, 12);
    }

    // Small cast-iron storm drain grates
    const drawGrate = (gx: number, gy: number) => {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.28)';
      ctx.fillRect(gx, gy, 44, 44);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx, gy, 44, 44);
      for (let s = 8; s < 40; s += 8) {
        ctx.beginPath();
        ctx.moveTo(gx + s, gy + 5);
        ctx.lineTo(gx + s, gy + 39);
        ctx.stroke();
      }
    };
    drawGrate(148, 148);
    drawGrate(660, 660);
  } else if (mapId === 2) {
    // Map 2: 폐창고 외곽 — Poured industrial concrete slabs, expansion joints, corner bolts & hazard bay stripes
    for (let i = 0; i < 3000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 2 + rand() * 5;
      ctx.fillStyle = rand() > 0.55 ? 'rgba(68, 64, 60, 0.055)' : 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(x, y, w, w);
    }

    // Large industrial concrete bays (4x4 slabs)
    const bay = size / 4;
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const p = i * bay;
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
    }
    ctx.stroke();

    // Recessed joint highlights & anchor bolts at slab corners
    ctx.fillStyle = 'rgba(71, 85, 105, 0.42)';
    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        const bx = ix * bay;
        const by = iy * bay;
        ctx.beginPath();
        ctx.arc(bx + 18, by + 18, 4.5, 0, Math.PI * 2);
        ctx.arc(bx + bay - 18, by + 18, 4.5, 0, Math.PI * 2);
        ctx.arc(bx + 18, by + bay - 18, 4.5, 0, Math.PI * 2);
        ctx.arc(bx + bay - 18, by + bay - 18, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Industrial yellow & charcoal hazard loading lane stripe
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, size * 0.72, size, 30);
    ctx.clip();
    ctx.fillStyle = 'rgba(217, 119, 6, 0.55)';
    ctx.fillRect(0, size * 0.72, size, 30);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.52)';
    for (let sx = -64; sx < size + 64; sx += 48) {
      ctx.beginPath();
      ctx.moveTo(sx, size * 0.72 + 30);
      ctx.lineTo(sx + 22, size * 0.72 + 30);
      ctx.lineTo(sx + 44, size * 0.72);
      ctx.lineTo(sx + 22, size * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (mapId === 3) {
    // Map 3: 보안관 마을 — Sun-baked desert sand/clay, fine pebbles, subtle wind ripples & wagon tracks
    // Soft wind-blown sand strata bands
    for (let y = 0; y < size; y += 36) {
      ctx.fillStyle = y % 72 === 0 ? 'rgba(180, 130, 75, 0.08)' : 'rgba(255, 248, 235, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 64) {
        ctx.lineTo(x, y + Math.sin((x / size) * Math.PI * 4) * 7);
      }
      ctx.lineTo(size, y + 20);
      ctx.lineTo(0, y + 20);
      ctx.closePath();
      ctx.fill();
    }

    // Sandy gravel & desert pebbles
    for (let i = 0; i < 4600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 2.6;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(146, 102, 54, 0.13)' : 'rgba(255, 250, 240, 0.28)';
      ctx.fillRect(x, y, r, r);
    }

    // Parallel dusty wagon wheel ruts
    ctx.strokeStyle = 'rgba(161, 120, 74, 0.24)';
    ctx.lineWidth = 18;
    [size * 0.34, size * 0.66].forEach((trackY) => {
      ctx.beginPath();
      ctx.moveTo(0, trackY);
      ctx.bezierCurveTo(size * 0.33, trackY - 14, size * 0.66, trackY + 14, size, trackY);
      ctx.stroke();
    });

    // Weathered wooden plank walkway strip along one edge
    const plankW = size / 16;
    ctx.fillStyle = 'rgba(168, 122, 74, 0.26)';
    ctx.fillRect(0, 0, size, 96);
    ctx.strokeStyle = 'rgba(120, 78, 38, 0.34)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= 16; i++) {
      const px = i * plankW;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 96);
      ctx.stroke();
    }
    ctx.strokeRect(0, 0, size, 96);
  } else {
    // Map 4: 야간 부두 — Maritime stone pier masonry, weathered timber dock planks & iron nail studs
    // Ashlar harbor stone block grid
    const rowH = size / 8;
    const blockW = size / 4;
    for (let row = 0; row < 8; row++) {
      const y = row * rowH;
      const offset = row % 2 === 0 ? 0 : blockW * 0.5;
      for (let col = -1; col <= 4; col++) {
        const x = col * blockW + offset;
        const shade = (row + col) % 3 === 0 ? 'rgba(30, 58, 95, 0.055)' : 'rgba(255, 255, 255, 0.08)';
        ctx.fillStyle = shade;
        ctx.fillRect(x + 3, y + 3, blockW - 6, rowH - 6);
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, blockW, rowH);
      }
    }

    // Recessed maritime timber pier deck band across center
    const deckY = size * 0.375;
    const deckH = size * 0.25;
    ctx.fillStyle = '#B8C6D4';
    ctx.fillRect(0, deckY, size, deckH);
    const plankCount = 10;
    const plankH = deckH / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const py = deckY + i * plankH;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(51, 65, 85, 0.08)' : 'rgba(241, 245, 249, 0.14)';
      ctx.fillRect(0, py, size, plankH);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(size, py);
      ctx.stroke();

      // Iron deck nail dots along timber joists
      ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
      [128, 384, 640, 896].forEach((nx) => {
        ctx.beginPath();
        ctx.arc(nx, py + plankH * 0.5, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Subtle sea-spray stone grain
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createMaterialLibrary(): MaterialLibrary {
  const shadowTex = createContactShadowTexture();

  const ceramicWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
  });
  const ceramicLight = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.08,
  });
  const brickLight = new THREE.MeshStandardMaterial({
    color: 0xd6cfc7,
    roughness: 0.85,
    metalness: 0.02,
  });
  const concreteMatte = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.88,
    metalness: 0.03,
  });
  const charcoalMatte = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.68,
    metalness: 0.18,
  });
  const polymerDark = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.76,
    metalness: 0.12,
  });
  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.2,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.3,
    metalness: 0.85,
  });
  const polishedBrass = new THREE.MeshPhysicalMaterial({
    color: 0xe5a93b,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.3,
  });
  const goldenArmor = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.95,
    clearcoat: 0.5,
  });
  const walnutWood = new THREE.MeshStandardMaterial({
    color: 0x8b5a36,
    roughness: 0.78,
    metalness: 0.04,
  });
  const lightWood = new THREE.MeshStandardMaterial({
    color: 0xb9804c,
    roughness: 0.76,
    metalness: 0.03,
  });
  const rubberBand = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.52,
    metalness: 0.05,
  });
  const rubberRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.48,
    metalness: 0.08,
  });
  const cactusGreen = new THREE.MeshStandardMaterial({
    color: 0x4d7c5f,
    roughness: 0.82,
    metalness: 0.02,
  });
  const thiefEmerald = new THREE.MeshStandardMaterial({
    color: 0x047857,
    roughness: 0.44,
    metalness: 0.25,
  });
  const harborNavy = new THREE.MeshStandardMaterial({
    color: 0x243b55,
    roughness: 0.52,
    metalness: 0.35,
  });
  const emberGlow = new THREE.MeshStandardMaterial({
    color: 0xff9f43,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.1,
  });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.05,
  });
  const visorDark = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.4,
    clearcoat: 0.9,
  });
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const hitFlashMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.1,
  });
  const enemyAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.12,
  });

  const enemyMaterials: Record<number, THREE.MeshStandardMaterial> = {
    1: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 }),
    2: new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55, metalness: 0.35 }),
    3: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42, metalness: 0.28 }),
    4: new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.34, metalness: 0.55 }),
  };

  const allMaterials: THREE.Material[] = [
    ceramicWhite,
    ceramicLight,
    brickLight,
    concreteMatte,
    charcoalMatte,
    polymerDark,
    brushedSteel,
    darkSteel,
    polishedBrass,
    goldenArmor,
    walnutWood,
    lightWood,
    rubberBand,
    rubberRed,
    cactusGreen,
    thiefEmerald,
    harborNavy,
    emberGlow,
    beaconGlow,
    visorDark,
    contactShadowMat,
    hitFlashMat,
    enemyAccentMat,
    ...Object.values(enemyMaterials),
  ];

  return {
    ceramicWhite,
    ceramicLight,
    brickLight,
    concreteMatte,
    charcoalMatte,
    polymerDark,
    brushedSteel,
    darkSteel,
    polishedBrass,
    goldenArmor,
    walnutWood,
    lightWood,
    rubberBand,
    rubberRed,
    cactusGreen,
    thiefEmerald,
    harborNavy,
    emberGlow,
    beaconGlow,
    visorDark,
    contactShadowMat,
    hitFlashMat,
    enemyAccentMat,
    enemyMaterials,
    dispose: () => {
      shadowTex.dispose();
      allMaterials.forEach((m) => m.dispose());
    },
  };
}

function enableShadows(obj: THREE.Object3D, castShadow: boolean): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
    }
  });
}

/**
 * Builds Distinct 3D Architectural Props & Set Dressing for Each of the 4 Maps
 * Placed along outer perimeter (radius 9.2 ~ 13.5) so combat zone remains unobstructed.
 */
export function buildMapEnvironmentProps(
  mapId: number,
  mats: MaterialLibrary,
  castShadow: boolean
): THREE.Group {
  const root = new THREE.Group();

  const placeAtRing = (obj: THREE.Object3D, radius: number, angleDeg: number, rotOffset = 0) => {
    const rad = (angleDeg * Math.PI) / 180;
    obj.position.set(Math.cos(rad) * radius, 0, Math.sin(rad) * radius);
    obj.rotation.y = -rad + Math.PI / 2 + rotOffset;
    root.add(obj);
  };

  if (mapId === 1) {
    // Map 1: 뒷골목 공터 — Low white-brick walls, alley dumpsters, streetlamps, traffic cones
    const buildBrickWall = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 0.42), mats.brickLight);
      body.position.y = 0.575;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.14, 0.52), mats.ceramicWhite);
      cap.position.y = 1.2;
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.55), mats.concreteMatte);
      pillarL.position.set(-1.65, 0.725, 0);
      const pillarR = pillarL.clone();
      pillarR.position.x = 1.65;
      g.add(body, cap, pillarL, pillarR);
      return g;
    };

    const buildDumpster = () => {
      const g = new THREE.Group();
      const bin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.95), mats.charcoalMatte);
      bin.position.y = 0.475;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.02), mats.polymerDark);
      lid.position.set(0, 0.98, 0);
      lid.rotation.x = 0.08;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 0.98), mats.brushedSteel);
      rib.position.y = 0.5;
      g.add(bin, lid, rib);
      return g;
    };

    const buildStreetLamp = () => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 10), mats.charcoalMatte);
      base.position.y = 0.175;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), mats.darkSteel);
      pole.position.y = 1.75;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), mats.darkSteel);
      arm.position.set(0.32, 3.28, 0);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 8), mats.polymerDark);
      hood.position.set(0.65, 3.26, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.beaconGlow);
      bulb.position.set(0.65, 3.12, 0);
      g.add(base, pole, arm, hood, bulb);
      return g;
    };

    const buildTrafficCone = () => {
      const g = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.45), mats.polymerDark);
      pad.position.y = 0.03;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 10), mats.rubberRed);
      cone.position.y = 0.32;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.12, 10), mats.ceramicWhite);
      stripe.position.y = 0.36;
      g.add(pad, cone, stripe);
      return g;
    };

    [-145, -90, -35, 25, 155].forEach((deg) => placeAtRing(buildBrickWall(), 10.6, deg));
    [-118, -62, 12, 168].forEach((deg) => placeAtRing(buildStreetLamp(), 9.8, deg, Math.PI / 2));
    [-162, -14, 140].forEach((deg) => placeAtRing(buildDumpster(), 9.7, deg, 0.25));
    [-75, -48, -105, 5, 130].forEach((deg) => placeAtRing(buildTrafficCone(), 9.1, deg));
  } else if (mapId === 2) {
    // Map 2: 폐창고 외곽 — Corrugated cargo containers, wooden crates, oil drums, jersey barriers
    const buildContainer = (accentMat: THREE.Material) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.75, 1.55), accentMat);
      body.position.y = 0.875;
      g.add(body);
      // Corrugated ribs
      for (let x = -1.5; x <= 1.5; x += 0.6) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.65, 1.62), mats.ceramicWhite);
        rib.position.set(x, 0.875, 0);
        g.add(rib);
      }
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.12, 1.64), mats.darkSteel);
      frameTop.position.y = 1.78;
      g.add(frameTop);
      return g;
    };

    const buildCrateStack = () => {
      const g = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.1), mats.lightWood);
      c1.position.set(-0.35, 0.5, 0);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), mats.walnutWood);
      c2.position.set(0.68, 0.45, 0.2);
      const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 0.85), mats.lightWood);
      c3.position.set(-0.2, 1.4, 0.05);
      c3.rotation.y = 0.3;
      g.add(c1, c2, c3);
      return g;
    };

    const buildOilDrums = () => {
      const g = new THREE.Group();
      [
        [-0.32, 0, mats.rubberRed],
        [0.34, 0.15, mats.charcoalMatte],
        [0.02, -0.42, mats.rubberBand],
      ].forEach(([x, z, mat]) => {
        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.88, 12),
          mat as THREE.Material
        );
        drum.position.set(x as number, 0.44, z as number);
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.28, 0.03, 6, 14),
          mats.brushedSteel
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(x as number, 0.86, z as number);
        g.add(drum, rim);
      });
      return g;
    };

    const buildBarrier = () => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 0.42), mats.concreteMatte);
      base.position.y = 0.325;
      const topStripe = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 0.44), mats.rubberBand);
      topStripe.position.y = 0.54;
      g.add(base, topStripe);
      return g;
    };

    placeAtRing(buildContainer(mats.charcoalMatte), 11.2, -135);
    placeAtRing(buildContainer(mats.rubberBand), 11.4, -45);
    placeAtRing(buildContainer(mats.darkSteel), 11.2, 150);
    [-90, -10, 175].forEach((deg) => placeAtRing(buildCrateStack(), 10.1, deg));
    [-112, -68, 22, 128].forEach((deg) => placeAtRing(buildOilDrums(), 9.4, deg));
    [-158, -28, 8, 165].forEach((deg) => placeAtRing(buildBarrier(), 9.1, deg));
  } else if (mapId === 3) {
    // Map 3: 보안관 마을 — Timber corral fences, saguaro cacti, oak barrels, frontier lanterns
    const buildCorralFence = () => {
      const g = new THREE.Group();
      [-1.3, 0, 1.3].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 8), mats.walnutWood);
        post.position.set(x, 0.575, 0);
        g.add(post);
      });
      [0.42, 0.84].forEach((y) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.11, 0.08), mats.lightWood);
        rail.position.set(0, y, 0);
        g.add(rail);
      });
      return g;
    };

    const buildCactus = () => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.9, 10), mats.cactusGreen);
      trunk.position.y = 0.95;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mats.cactusGreen);
      cap.position.y = 1.9;
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.72, 8), mats.cactusGreen);
      armL.position.set(-0.34, 1.25, 0);
      const jointL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.18), mats.cactusGreen);
      jointL.position.set(-0.2, 0.95, 0);
      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.58, 8), mats.cactusGreen);
      armR.position.set(0.32, 1.4, 0);
      const jointR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.16), mats.cactusGreen);
      jointR.position.set(0.18, 1.15, 0);
      g.add(trunk, cap, armL, jointL, armR, jointR);
      return g;
    };

    const buildOakBarrels = () => {
      const g = new THREE.Group();
      [
        [-0.36, 0],
        [0.36, 0.18],
      ].forEach(([x, z]) => {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.86, 12), mats.walnutWood);
        body.position.set(x, 0.43, z);
        const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.025, 6, 14), mats.polymerDark);
        hoop1.rotation.x = Math.PI / 2;
        hoop1.position.set(x, 0.22, z);
        const hoop2 = hoop1.clone();
        hoop2.position.y = 0.64;
        g.add(body, hoop1, hoop2);
      });
      return g;
    };

    const buildFrontierPost = () => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.22), mats.walnutWood);
      post.position.y = 1.25;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.12), mats.walnutWood);
      bar.position.set(0.28, 2.35, 0);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.32, 8), mats.beaconGlow);
      lantern.position.set(0.55, 2.08, 0);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 8), mats.polymerDark);
      cap.position.set(0.55, 2.28, 0);
      g.add(post, bar, lantern, cap);
      return g;
    };

    [-150, -90, -30, 155].forEach((deg) => placeAtRing(buildCorralFence(), 10.4, deg));
    [-122, -60, 14, 132].forEach((deg) => placeAtRing(buildCactus(), 10.6, deg));
    [-168, -108, -46, 170].forEach((deg) => placeAtRing(buildOakBarrels(), 9.4, deg));
    [-75, -15, 145].forEach((deg) => placeAtRing(buildFrontierPost(), 9.8, deg, Math.PI / 2));
  } else {
    // Map 4: 야간 부두 — Timber pier pilings, iron mooring bollards, harbor beacon towers, cargo
    const buildBeaconTower = () => {
      const g = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 0.5, 12), mats.concreteMatte);
      plinth.position.y = 0.25;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 2.4, 12), mats.ceramicWhite);
      shaft.position.y = 1.7;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.55, 12), mats.rubberRed);
      stripe.position.y = 1.65;
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.44, 0.18, 12), mats.harborNavy);
      gallery.position.y = 2.95;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.45, 12), mats.beaconGlow);
      lamp.position.y = 3.25;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.42, 12), mats.rubberRed);
      roof.position.y = 3.68;
      g.add(plinth, shaft, stripe, gallery, lamp, roof);
      return g;
    };

    const buildBollard = () => {
      const g = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.75), mats.concreteMatte);
      plate.position.y = 0.06;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.62, 12), mats.polymerDark);
      stem.position.y = 0.42;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.14, 12), mats.polymerDark);
      cap.position.y = 0.78;
      const rope = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 8, 16), mats.lightWood);
      rope.rotation.x = Math.PI / 2;
      rope.position.y = 0.34;
      g.add(plate, stem, cap, rope);
      return g;
    };

    const buildPierPilings = () => {
      const g = new THREE.Group();
      [
        [-0.35, 0, 1.35],
        [0.05, 0.18, 1.1],
        [0.42, -0.1, 1.5],
      ].forEach(([x, z, h]) => {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, h, 10), mats.walnutWood);
        log.position.set(x, h / 2, z);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 10), mats.harborNavy);
        cap.position.set(x, h + 0.02, z);
        g.add(log, cap);
      });
      return g;
    };

    const buildMaritimeContainer = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.55, 1.4), mats.harborNavy);
      body.position.y = 0.775;
      const band = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.22, 1.44), mats.ceramicWhite);
      band.position.y = 0.85;
      g.add(body, band);
      return g;
    };

    [-132, -48].forEach((deg) => placeAtRing(buildBeaconTower(), 11.2, deg));
    [-162, -108, -72, -18, 18, 162].forEach((deg) => placeAtRing(buildBollard(), 9.3, deg));
    [-90, 138, -28].forEach((deg) => placeAtRing(buildPierPilings(), 10.2, deg));
    [-150, 175].forEach((deg) => placeAtRing(buildMaritimeContainer(), 11.4, deg));
  }

  enableShadows(root, castShadow);
  return root;
}

/**
 * Central Architectural White Turret Pedestal (grounded at y = 0)
 */
export function buildTurretPedestal(mats: MaterialLibrary, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.24, 0.28, 32), mats.ceramicWhite);
  base.position.y = 0.14;
  group.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.16, 32), mats.brushedSteel);
  collar.position.y = 0.34;
  group.add(collar);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.035, 12, 36), mats.polishedBrass);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.41;
  group.add(trim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.76, 0.22, 24), mats.ceramicLight);
  hub.position.y = 0.51;
  group.add(hub);

  [-0.22, 0.22].forEach((z) => {
    const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.1), mats.charcoalMatte);
    stanchion.position.set(0, 0.72, z);
    group.add(stanchion);
  });

  enableShadows(group, castShadow);
  shadow.castShadow = false;
  shadow.receiveShadow = false;
  return group;
}

export interface WeaponRig3D {
  root: THREE.Group;
  recoilGroup: THREE.Group;
  leftBarrelGroup?: THREE.Group;
  rightBarrelGroup?: THREE.Group;
  muzzleFlash: THREE.Mesh;
  muzzleOffset: number;
}

/**
 * Builds composite 5-11 part 3D procedural weapon models for Era 1~2 (T1~T8)
 */
export function buildWeaponModel(
  tier: number,
  mats: MaterialLibrary,
  castShadow: boolean
): WeaponRig3D {
  const root = new THREE.Group();
  root.position.y = 0.88;

  const recoilGroup = new THREE.Group();
  root.add(recoilGroup);

  let muzzleOffset = 1.45;
  let leftBarrelGroup: THREE.Group | undefined;
  let rightBarrelGroup: THREE.Group | undefined;

  switch (tier) {
    case 1: {
      muzzleOffset = 1.25;
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.65, 12),
        mats.walnutWood
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-0.22, 0, 0);
      recoilGroup.add(handle);

      const wrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.24, 12),
        mats.charcoalMatte
      );
      wrap.rotation.z = Math.PI / 2;
      wrap.position.set(-0.26, 0, 0);
      recoilGroup.add(wrap);

      [-1, 1].forEach((side) => {
        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.095, 0.88, 10),
          mats.lightWood
        );
        arm.rotation.z = Math.PI / 2;
        arm.rotation.y = side * -0.44;
        arm.position.set(0.42, 0.04, side * 0.24);
        recoilGroup.add(arm);

        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8),
          mats.rubberBand
        );
        band.rotation.z = Math.PI / 2;
        band.rotation.y = side * 0.56;
        band.position.set(0.45, 0.06, side * 0.26);
        recoilGroup.add(band);
      });

      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.2), mats.charcoalMatte);
      pouch.position.set(0.1, 0.06, 0);
      recoilGroup.add(pouch);
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mats.ceramicLight);
      pebble.position.set(0.18, 0.07, 0);
      recoilGroup.add(pebble);
      break;
    }

    case 2: {
      muzzleOffset = 1.38;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.24), mats.polymerDark);
      grip.position.set(-0.22, -0.02, 0);
      recoilGroup.add(grip);

      const brace = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.04, 10, 20, Math.PI),
        mats.brushedSteel
      );
      brace.rotation.y = Math.PI / 2;
      brace.rotation.x = Math.PI / 2;
      brace.position.set(-0.52, 0.02, 0);
      recoilGroup.add(brace);

      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.52), mats.brushedSteel);
      yoke.position.set(0.14, 0.02, 0);
      recoilGroup.add(yoke);

      [-1, 1].forEach((side) => {
        const prong = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.08, 0.84, 12),
          mats.brushedSteel
        );
        prong.rotation.z = Math.PI / 2;
        prong.rotation.y = side * -0.35;
        prong.position.set(0.52, 0.06, side * 0.34);
        recoilGroup.add(prong);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12),
          mats.polishedBrass
        );
        cap.rotation.z = Math.PI / 2;
        cap.position.set(0.92, 0.08, side * 0.48);
        recoilGroup.add(cap);

        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.84, 8),
          mats.rubberRed
        );
        band.rotation.z = Math.PI / 2;
        band.rotation.y = side * 0.52;
        band.position.set(0.52, 0.08, side * 0.24);
        recoilGroup.add(band);
      });

      const steelBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mats.brushedSteel);
      steelBall.position.set(0.14, 0.08, 0);
      recoilGroup.add(steelBall);
      break;
    }

    case 3: {
      muzzleOffset = 1.6;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.05, 0.06, -1.05),
        new THREE.Vector3(0.75, 0.06, 0),
        new THREE.Vector3(-0.05, 0.06, 1.05)
      );
      const bowStave = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.065, 10, false),
        mats.walnutWood
      );
      recoilGroup.add(bowStave);

      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.36), mats.charcoalMatte);
      riser.position.set(0.32, 0.06, 0);
      recoilGroup.add(riser);

      [-1.05, 1.05].forEach((z) => {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), mats.polishedBrass);
        tip.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2;
        tip.position.set(-0.05, 0.06, z);
        recoilGroup.add(tip);
      });

      [-1, 1].forEach((side) => {
        const stringSeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 1.12, 6),
          mats.ceramicLight
        );
        stringSeg.rotation.x = Math.PI / 2;
        stringSeg.rotation.z = side * -0.4;
        stringSeg.position.set(-0.24, 0.06, side * 0.52);
        recoilGroup.add(stringSeg);
      });

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 1.75, 8),
        mats.lightWood
      );
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.45, 0.11, 0);
      recoilGroup.add(shaft);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), mats.brushedSteel);
      head.rotation.z = -Math.PI / 2;
      head.position.set(1.4, 0.11, 0);
      recoilGroup.add(head);

      const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.03), mats.rubberRed);
      fletch.position.set(-0.28, 0.11, 0);
      recoilGroup.add(fletch);
      break;
    }

    case 4: {
      muzzleOffset = 1.65;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 0.26), mats.walnutWood);
      stock.position.set(0.05, 0, 0);
      recoilGroup.add(stock);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.22), mats.brushedSteel);
      rail.position.set(0.45, 0.14, 0);
      recoilGroup.add(rail);

      const prodCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0.48, 0.08, -1.05),
        new THREE.Vector3(1.12, 0.08, 0),
        new THREE.Vector3(0.48, 0.08, 1.05)
      );
      const prod = new THREE.Mesh(
        new THREE.TubeGeometry(prodCurve, 20, 0.06, 8, false),
        mats.darkSteel
      );
      recoilGroup.add(prod);

      [-1.05, 1.05].forEach((z) => {
        const cam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14),
          mats.polishedBrass
        );
        cam.position.set(0.48, 0.08, z);
        recoilGroup.add(cam);
      });

      const magBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.24), mats.charcoalMatte);
      magBox.position.set(0.12, 0.28, 0);
      recoilGroup.add(magBox);

      const magLid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.2), mats.polishedBrass);
      magLid.position.set(0.12, 0.42, 0);
      recoilGroup.add(magLid);

      [-0.06, 0.06].forEach((z) => {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, 0.85, 8),
          mats.brushedSteel
        );
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(1.02, 0.18, z);
        recoilGroup.add(bolt);
      });
      break;
    }

    case 5: {
      muzzleOffset = 2.05;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 0.22), mats.walnutWood);
      stock.position.set(-0.08, -0.04, 0);
      recoilGroup.add(stock);

      const buttplate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.24), mats.polishedBrass);
      buttplate.position.set(-1.02, -0.06, 0);
      recoilGroup.add(buttplate);

      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.105, 2.25, 8),
        mats.darkSteel
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.72, 0.1, 0);
      recoilGroup.add(barrel);

      [0.2, 0.85, 1.45].forEach((x) => {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
          mats.polishedBrass
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(x, 0.08, 0);
        recoilGroup.add(band);
      });

      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), mats.brushedSteel);
      hammer.position.set(-0.18, 0.16, 0.15);
      recoilGroup.add(hammer);

      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mats.emberGlow);
      ember.position.set(-0.05, 0.22, 0.16);
      recoilGroup.add(ember);

      const ramrod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.45, 8),
        mats.polishedBrass
      );
      ramrod.rotation.z = Math.PI / 2;
      ramrod.position.set(0.92, -0.02, 0);
      recoilGroup.add(ramrod);
      break;
    }

    case 6: {
      muzzleOffset = 1.75;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.24), mats.walnutWood);
      grip.rotation.z = -0.35;
      grip.position.set(-0.56, -0.1, 0);
      recoilGroup.add(grip);

      const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.25), mats.polishedBrass);
      pommel.rotation.z = -0.35;
      pommel.position.set(-0.68, -0.25, 0);
      recoilGroup.add(pommel);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.22), mats.brushedSteel);
      frame.position.set(0.02, 0.06, 0);
      recoilGroup.add(frame);

      const cylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12),
        mats.polishedBrass
      );
      cylinder.rotation.z = Math.PI / 2;
      cylinder.position.set(0.14, 0.12, 0);
      recoilGroup.add(cylinder);

      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.11, 1.18, 8),
        mats.brushedSteel
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.95, 0.16, 0);
      recoilGroup.add(barrel);

      const ejector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8),
        mats.darkSteel
      );
      ejector.rotation.z = Math.PI / 2;
      ejector.position.set(0.84, 0.02, 0);
      recoilGroup.add(ejector);

      const frontSight = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.12, 0.04),
        mats.polishedBrass
      );
      frontSight.position.set(1.42, 0.28, 0);
      recoilGroup.add(frontSight);

      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), mats.darkSteel);
      hammer.rotation.z = 0.5;
      hammer.position.set(-0.36, 0.26, 0);
      recoilGroup.add(hammer);
      break;
    }

    case 7: {
      muzzleOffset = 1.65;
      const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.26), mats.polymerDark);
      lowerFrame.position.set(0.26, 0, 0);
      recoilGroup.add(lowerFrame);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.24), mats.polymerDark);
      grip.rotation.z = -0.25;
      grip.position.set(-0.32, -0.14, 0);
      recoilGroup.add(grip);

      const slide = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.28), mats.brushedSteel);
      slide.position.set(0.28, 0.18, 0);
      recoilGroup.add(slide);

      const port = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.3), mats.darkSteel);
      port.position.set(0.24, 0.22, 0);
      recoilGroup.add(port);

      const comp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.26), mats.polishedBrass);
      comp.position.set(1.18, 0.17, 0);
      recoilGroup.add(comp);

      const railMod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), mats.charcoalMatte);
      railMod.position.set(0.75, -0.13, 0);
      recoilGroup.add(railMod);

      const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.22), mats.polymerDark);
      rearSight.position.set(-0.36, 0.33, 0);
      recoilGroup.add(rearSight);
      const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), mats.emberGlow);
      frontSight.position.set(1.22, 0.31, 0);
      recoilGroup.add(frontSight);
      break;
    }

    case 8:
    default: {
      muzzleOffset = 1.65;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 1.15), mats.brushedSteel);
      bridge.position.set(-0.1, 0.02, 0);
      recoilGroup.add(bridge);

      const bridgeCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16),
        mats.polishedBrass
      );
      bridgeCap.position.set(-0.1, 0.08, 0);
      recoilGroup.add(bridgeCap);

      const buildSingleSidePistol = (zOffset: number) => {
        const pGroup = new THREE.Group();
        pGroup.position.set(0.2, 0.08, zOffset);

        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.2), mats.polymerDark);
        frame.position.set(0.18, -0.02, 0);
        pGroup.add(frame);

        const slide = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.2, 0.22), mats.brushedSteel);
        slide.position.set(0.22, 0.12, 0);
        pGroup.add(slide);

        const comp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), mats.polishedBrass);
        comp.position.set(0.98, 0.11, 0);
        pGroup.add(comp);

        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.18), mats.polymerDark);
        grip.rotation.z = -0.25;
        grip.position.set(-0.28, -0.12, 0);
        pGroup.add(grip);

        return pGroup;
      };

      leftBarrelGroup = buildSingleSidePistol(-0.52);
      rightBarrelGroup = buildSingleSidePistol(0.52);
      recoilGroup.add(leftBarrelGroup);
      recoilGroup.add(rightBarrelGroup);
      break;
    }
  }

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.92,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flashMat);
  muzzleFlash.scale.set(1.8, 0.7, 0.7);
  muzzleFlash.position.set(muzzleOffset, 0.12, 0);
  muzzleFlash.visible = false;
  recoilGroup.add(muzzleFlash);

  enableShadows(root, castShadow);
  muzzleFlash.castShadow = false;
  muzzleFlash.receiveShadow = false;

  return {
    root,
    recoilGroup,
    leftBarrelGroup,
    rightBarrelGroup,
    muzzleFlash,
    muzzleOffset,
  };
}

/**
 * Builds composite 5-9 part 3D Enemy Models across Map Themes + 5 Distinct Variants
 * (normal, scout, heavy, golden, thief)
 */
export function buildEnemyModel(
  mapId: number,
  variant: EnemyVariant,
  mats: MaterialLibrary,
  castShadow: boolean
): { group: THREE.Group; bodyMeshes: THREE.Mesh[]; bodyMat: THREE.Material } {
  const group = new THREE.Group();
  const bodyMeshes: THREE.Mesh[] = [];

  let bodyMat: THREE.Material = mats.enemyMaterials[mapId] ?? mats.enemyMaterials[1];
  if (variant === 'golden') bodyMat = mats.goldenArmor;
  if (variant === 'thief') bodyMat = mats.thiefEmerald;

  const shadowSize = variant === 'heavy' ? 1.95 : variant === 'scout' ? 1.2 : 1.5;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize, shadowSize), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  if (variant === 'golden') {
    // 황금 보급기 (Golden Supply Automaton with Crown & Brass Halo)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.24, 12), mats.ceramicWhite);
    base.position.y = 0.12;
    const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), mats.goldenArmor);
    hull.scale.set(1.05, 0.95, 1.05);
    hull.position.y = 0.65;
    bodyMeshes.push(hull);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.16, 8), mats.polishedBrass);
    crownBase.position.y = 1.15;
    // 4 Crown spikes
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), mats.goldenArmor);
      spike.position.set(Math.cos(ang) * 0.2, 1.32, Math.sin(ang) * 0.2);
      group.add(spike);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 24), mats.polishedBrass);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.65;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.34), mats.visorDark);
    visor.position.set(0.36, 0.68, 0);
    group.add(base, hull, crownBase, halo, visor);
  } else if (variant === 'thief') {
    // 금화 도둑기 (Agile Hooded Bandit carrying a gleaming Gold Sack!)
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.32, 8), mats.polymerDark);
    legs.position.y = 0.16;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.44), mats.thiefEmerald);
    torso.position.set(0.05, 0.54, 0);
    torso.rotation.z = -0.18;
    bodyMeshes.push(torso);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.46, 8), mats.polymerDark);
    hood.rotation.z = 0.32;
    hood.position.set(0.08, 0.96, 0);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.34), mats.emberGlow);
    mask.position.set(0.26, 0.88, 0);
    // Bulging Gold Loot Sack on back
    const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), mats.goldenArmor);
    sack.position.set(-0.36, 0.62, 0);
    const sackTie = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.16, 8), mats.walnutWood);
    sackTie.position.set(-0.32, 0.94, 0);
    group.add(legs, torso, hood, mask, sack, sackTie);
  } else if (variant === 'scout') {
    // 고속 정찰기 (Low-slung Aerodynamic Speed Runner)
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.22), mats.polymerDark);
    finL.position.set(-0.08, 0.22, -0.34);
    finL.rotation.y = 0.22;
    const finR = finL.clone();
    finR.position.z = 0.34;
    finR.rotation.y = -0.22;
    const wedge = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 4), bodyMat);
    wedge.rotation.z = -Math.PI / 2;
    wedge.rotation.x = Math.PI / 4;
    wedge.position.set(0.08, 0.36, 0);
    bodyMeshes.push(wedge);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.28), mats.visorDark);
    canopy.position.set(0.02, 0.56, 0);
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.22, 8), mats.emberGlow);
    thruster.rotation.z = Math.PI / 2;
    thruster.position.set(-0.44, 0.36, 0);
    group.add(finL, finR, wedge, canopy, thruster);
  } else if (variant === 'heavy') {
    // 중장갑 강습기 (Armored Siege Juggernaut)
    const treadsL = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.26), mats.polymerDark);
    treadsL.position.set(0, 0.14, -0.46);
    const treadsR = treadsL.clone();
    treadsR.position.z = 0.46;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.78, 0.88), bodyMat);
    hull.position.set(0, 0.66, 0);
    bodyMeshes.push(hull);
    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.86, 1.04), mats.darkSteel);
    frontShield.position.set(0.56, 0.58, 0);
    const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.96), mats.polishedBrass);
    shieldTrim.position.set(0.57, 0.84, 0);
    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.28), mats.ceramicWhite);
    shoulderL.position.set(-0.08, 1.04, -0.52);
    const shoulderR = shoulderL.clone();
    shoulderR.position.z = 0.52;
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 8), mats.ceramicLight);
    dome.position.set(0, 1.18, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.44), mats.emberGlow);
    visor.position.set(0.3, 1.14, 0);
    group.add(treadsL, treadsR, hull, frontShield, shieldTrim, shoulderL, shoulderR, dome, visor);
  } else {
    // Standard Map-Specific Archetype (normal)
    if (mapId === 1) {
      const treadsL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 0.16), mats.polymerDark);
      treadsL.position.set(0, 0.1, -0.34);
      const treadsR = treadsL.clone();
      treadsR.position.z = 0.34;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.56), bodyMat);
      chassis.position.set(0, 0.44, 0);
      bodyMeshes.push(chassis);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.46), mats.ceramicWhite);
      head.position.set(0.05, 0.84, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.4), mats.visorDark);
      visor.position.set(0.26, 0.85, 0);
      const ramSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 4), mats.brushedSteel);
      ramSpike.rotation.z = -Math.PI / 2;
      ramSpike.position.set(0.48, 0.42, 0);
      group.add(treadsL, treadsR, chassis, head, visor, ramSpike);
    } else if (mapId === 2) {
      [-0.36, 0.36].forEach((z) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 8), mats.charcoalMatte);
        leg.position.set(0, 0.17, z);
        group.add(leg);
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.68, 8), bodyMat);
      torso.position.set(0, 0.62, 0);
      bodyMeshes.push(torso);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.78), mats.darkSteel);
      shield.position.set(0.44, 0.58, 0);
      const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.72), mats.polishedBrass);
      shieldTrim.position.set(0.45, 0.76, 0);
      const optic = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.emberGlow);
      optic.position.set(0.24, 0.96, 0);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.24, 8), mats.ceramicWhite);
      dome.position.set(0, 1.04, 0);
      group.add(torso, shield, shieldTrim, optic, dome);
    } else if (mapId === 3) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.34, 10), mats.polymerDark);
      base.position.set(0, 0.17, 0);
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.66, 10), bodyMat);
      coat.position.set(0, 0.62, 0);
      bodyMeshes.push(coat);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mats.ceramicWhite);
      head.position.set(0, 1.08, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.32), mats.visorDark);
      visor.position.set(0.2, 1.08, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 16), mats.polymerDark);
      brim.position.set(0, 1.24, 0);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.26, 12), mats.polymerDark);
      crown.position.set(0, 1.38, 0);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.22), mats.polishedBrass);
      buckle.position.set(0.32, 0.56, 0);
      group.add(base, coat, head, visor, brim, crown, buckle);
    } else {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.34, 8), mats.polymerDark);
      skirt.position.set(0, 0.17, 0);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.66, 0.84), bodyMat);
      hull.position.set(0, 0.64, 0);
      bodyMeshes.push(hull);
      [-0.5, 0.5].forEach((z) => {
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.24), mats.ceramicWhite);
        pauldron.position.set(-0.04, 0.88, z);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), mats.polishedBrass);
        horn.rotation.z = -Math.PI / 2;
        horn.position.set(0.34, 0.92, z);
        group.add(pauldron, horn);
      });
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 8), mats.darkSteel);
      helm.position.set(0.06, 1.12, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.42), mats.emberGlow);
      visor.position.set(0.28, 1.1, 0);
      group.add(skirt, hull, helm, visor);
    }
  }

  enableShadows(group, castShadow);
  shadow.castShadow = false;
  shadow.receiveShadow = false;

  return { group, bodyMeshes, bodyMat };
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      mesh.geometry.dispose();
    }
  });
}
