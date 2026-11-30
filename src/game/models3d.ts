import * as THREE from 'three';
import { MapTheme } from './types';

export interface MaterialLibrary {
  ceramicWhite: THREE.MeshStandardMaterial;
  ceramicLight: THREE.MeshStandardMaterial;
  charcoalMatte: THREE.MeshStandardMaterial;
  polymerDark: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  polishedBrass: THREE.MeshPhysicalMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  lightWood: THREE.MeshStandardMaterial;
  rubberBand: THREE.MeshStandardMaterial;
  rubberRed: THREE.MeshStandardMaterial;
  emberGlow: THREE.MeshStandardMaterial;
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

export function createStudioFloorTexture(
  theme: MapTheme,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, size, size);

  // Fine architectural grid
  const step = size / 16;
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const p = i * step;
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
  }
  ctx.stroke();

  // Subtle architectural crosshairs at intersections
  ctx.strokeStyle = theme.ring;
  ctx.lineWidth = 1.5;
  for (let x = 2; x <= 14; x += 4) {
    for (let y = 2; y <= 14; y += 4) {
      const px = x * step;
      const py = y * step;
      ctx.beginPath();
      ctx.moveTo(px - 6, py);
      ctx.lineTo(px + 6, py);
      ctx.moveTo(px, py - 6);
      ctx.lineTo(px, py + 6);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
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
  const emberGlow = new THREE.MeshStandardMaterial({
    color: 0xff9f43,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.1,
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
    1: new THREE.MeshStandardMaterial({
      color: 0xdc2626, // Map 1 Crimson Raider
      roughness: 0.45,
      metalness: 0.2,
    }),
    2: new THREE.MeshStandardMaterial({
      color: 0xea580c, // Map 2 Scrap Brute
      roughness: 0.55,
      metalness: 0.35,
    }),
    3: new THREE.MeshStandardMaterial({
      color: 0x991b1b, // Map 3 Outlaw Striker
      roughness: 0.42,
      metalness: 0.28,
    }),
    4: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f, // Map 4 Harbor Juggernaut
      roughness: 0.34,
      metalness: 0.55,
    }),
  };

  const allMaterials: THREE.Material[] = [
    ceramicWhite,
    ceramicLight,
    charcoalMatte,
    polymerDark,
    brushedSteel,
    darkSteel,
    polishedBrass,
    walnutWood,
    lightWood,
    rubberBand,
    rubberRed,
    emberGlow,
    visorDark,
    contactShadowMat,
    hitFlashMat,
    enemyAccentMat,
    ...Object.values(enemyMaterials),
  ];

  return {
    ceramicWhite,
    ceramicLight,
    charcoalMatte,
    polymerDark,
    brushedSteel,
    darkSteel,
    polishedBrass,
    walnutWood,
    lightWood,
    rubberBand,
    rubberRed,
    emberGlow,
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
 * Central Architectural White Turret Pedestal (grounded at y = 0)
 */
export function buildTurretPedestal(mats: MaterialLibrary, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();

  // Soft contact shadow disc
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // Lower matte white base plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.24, 0.28, 32), mats.ceramicWhite);
  base.position.y = 0.14;
  group.add(base);

  // Chamfered brushed steel bearing collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.16, 32), mats.brushedSteel);
  collar.position.y = 0.34;
  group.add(collar);

  // Brass alignment trim ring
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.035, 12, 36), mats.polishedBrass);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.41;
  group.add(trim);

  // Center rotating turret dome cap
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.76, 0.22, 24), mats.ceramicLight);
  hub.position.y = 0.51;
  group.add(hub);

  // Twin side stanchions holding weapon mount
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
 * Oriented facing +X, mounted at y = 0.88 above the turret pedestal.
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
      // T1: 나무 새총 (Wooden Slingshot - 7 parts)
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

      // Left & Right Y-fork arms
      [-1, 1].forEach((side) => {
        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.095, 0.88, 10),
          mats.lightWood
        );
        arm.rotation.z = Math.PI / 2;
        arm.rotation.y = side * -0.44;
        arm.position.set(0.42, 0.04, side * 0.24);
        recoilGroup.add(arm);

        // Elastic band from fork tip back to pouch
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8),
          mats.rubberBand
        );
        band.rotation.z = Math.PI / 2;
        band.rotation.y = side * 0.56;
        band.position.set(0.45, 0.06, side * 0.26);
        recoilGroup.add(band);
      });

      // Leather pouch + loaded stone
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.2), mats.charcoalMatte);
      pouch.position.set(0.1, 0.06, 0);
      recoilGroup.add(pouch);
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mats.ceramicLight);
      pebble.position.set(0.18, 0.07, 0);
      recoilGroup.add(pebble);
      break;
    }

    case 2: {
      // T2: 강화 고무 새총 (Reinforced Alloy Slingshot - 9 parts)
      muzzleOffset = 1.38;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.24), mats.polymerDark);
      grip.position.set(-0.22, -0.02, 0);
      recoilGroup.add(grip);

      const brace = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 20, Math.PI), mats.brushedSteel);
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

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), mats.polishedBrass);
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
      // T3: 사냥용 단궁 (Hunting Shortbow - 8 parts)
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

      // Horn tips
      [-1.05, 1.05].forEach((z) => {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), mats.polishedBrass);
        tip.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2;
        tip.position.set(-0.05, 0.06, z);
        recoilGroup.add(tip);
      });

      // Bowstring drawn back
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

      // Knocked steel arrow + broadhead + fletching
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
      // T4: 연발 쇠뇌 (Repeating Crossbow - 10 parts)
      muzzleOffset = 1.65;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 0.26), mats.walnutWood);
      stock.position.set(0.05, 0, 0);
      recoilGroup.add(stock);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.22), mats.brushedSteel);
      rail.position.set(0.45, 0.14, 0);
      recoilGroup.add(rail);

      // Curved steel prod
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

      // Pulley cams at prod tips
      [-1.05, 1.05].forEach((z) => {
        const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), mats.polishedBrass);
        cam.position.set(0.48, 0.08, z);
        recoilGroup.add(cam);
      });

      // Repeating top magazine box
      const magBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.24), mats.charcoalMatte);
      magBox.position.set(0.12, 0.28, 0);
      recoilGroup.add(magBox);

      const magLid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.2), mats.polishedBrass);
      magLid.position.set(0.12, 0.42, 0);
      recoilGroup.add(magLid);

      // Twin loaded bolts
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
      // T5: 화승 머스킷 (Matchlock Musket - 9 parts)
      muzzleOffset = 2.05;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 0.22), mats.walnutWood);
      stock.position.set(-0.08, -0.04, 0);
      recoilGroup.add(stock);

      const buttplate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.24), mats.polishedBrass);
      buttplate.position.set(-1.02, -0.06, 0);
      recoilGroup.add(buttplate);

      // Long octagonal barrel
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.105, 2.25, 8),
        mats.darkSteel
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.72, 0.1, 0);
      recoilGroup.add(barrel);

      // 3 Brass barrel bands
      [0.2, 0.85, 1.45].forEach((x) => {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
          mats.polishedBrass
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(x, 0.08, 0);
        recoilGroup.add(band);
      });

      // Serpentine matchlock hammer + glowing ember
      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), mats.brushedSteel);
      hammer.position.set(-0.18, 0.16, 0.15);
      recoilGroup.add(hammer);

      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mats.emberGlow);
      ember.position.set(-0.05, 0.22, 0.16);
      recoilGroup.add(ember);

      // Under-barrel ramrod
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
      // T6: 보안관 리볼버 (Sheriff Revolver - 9 parts)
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

      // Iconic fluted 6-chamber brass cylinder
      const cylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12),
        mats.polishedBrass
      );
      cylinder.rotation.z = Math.PI / 2;
      cylinder.position.set(0.14, 0.12, 0);
      recoilGroup.add(cylinder);

      // Heavy chamfered barrel
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.11, 1.18, 8),
        mats.brushedSteel
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.95, 0.16, 0);
      recoilGroup.add(barrel);

      // Ejector rod under barrel
      const ejector = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8),
        mats.darkSteel
      );
      ejector.rotation.z = Math.PI / 2;
      ejector.position.set(0.84, 0.02, 0);
      recoilGroup.add(ejector);

      // Front blade sight + cocked hammer
      const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.04), mats.polishedBrass);
      frontSight.position.set(1.42, 0.28, 0);
      recoilGroup.add(frontSight);

      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), mats.darkSteel);
      hammer.rotation.z = 0.5;
      hammer.position.set(-0.36, 0.26, 0);
      recoilGroup.add(hammer);
      break;
    }

    case 7: {
      // T7: 자동 권총 (Tactical Semi-Auto Pistol - 9 parts)
      muzzleOffset = 1.65;
      const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.26), mats.polymerDark);
      lowerFrame.position.set(0.26, 0, 0);
      recoilGroup.add(lowerFrame);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.24), mats.polymerDark);
      grip.rotation.z = -0.25;
      grip.position.set(-0.32, -0.14, 0);
      recoilGroup.add(grip);

      // Brushed steel upper slide
      const slide = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.28), mats.brushedSteel);
      slide.position.set(0.28, 0.18, 0);
      recoilGroup.add(slide);

      // Ejection port accent
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.3), mats.darkSteel);
      port.position.set(0.24, 0.22, 0);
      recoilGroup.add(port);

      // Compensator muzzle
      const comp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.26), mats.polishedBrass);
      comp.position.set(1.18, 0.17, 0);
      recoilGroup.add(comp);

      // Under-rail tactical module
      const railMod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), mats.charcoalMatte);
      railMod.position.set(0.75, -0.13, 0);
      recoilGroup.add(railMod);

      // Iron sights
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
      // T8: 쌍권총 (Dual Akimbo Pistols on Servo Gimbal - 11 parts)
      muzzleOffset = 1.65;
      // Central twin-servo bridge
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 1.15), mats.brushedSteel);
      bridge.position.set(-0.1, 0.02, 0);
      recoilGroup.add(bridge);

      const bridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16), mats.polishedBrass);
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

  // 3D Muzzle Flash Star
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
 * Builds composite 5-8 part 3D Enemy Models per Map (grounded at y = 0, facing +X)
 */
export function buildEnemyModel(
  mapId: number,
  mats: MaterialLibrary,
  castShadow: boolean
): { group: THREE.Group; bodyMeshes: THREE.Mesh[]; bodyMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const bodyMat = mats.enemyMaterials[mapId] ?? mats.enemyMaterials[1];
  const bodyMeshes: THREE.Mesh[] = [];

  // Ground contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mats.contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  if (mapId === 1) {
    // Map 1: Alley Raider Bot (6 parts)
    const treadsL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 0.16), mats.polymerDark);
    treadsL.position.set(0, 0.1, -0.34);
    const treadsR = treadsL.clone();
    treadsR.position.z = 0.34;
    group.add(treadsL, treadsR);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.56), bodyMat);
    chassis.position.set(0, 0.44, 0);
    bodyMeshes.push(chassis);
    group.add(chassis);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.46), mats.ceramicWhite);
    head.position.set(0.05, 0.84, 0);
    group.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.4), mats.visorDark);
    visor.position.set(0.26, 0.85, 0);
    group.add(visor);

    const ramSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 4), mats.brushedSteel);
    ramSpike.rotation.z = -Math.PI / 2;
    ramSpike.position.set(0.48, 0.42, 0);
    group.add(ramSpike);
  } else if (mapId === 2) {
    // Map 2: Scrap Brute Crawler (7 parts)
    [-0.36, 0.36].forEach((z) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 8), mats.charcoalMatte);
      leg.position.set(0, 0.17, z);
      group.add(leg);
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.68, 8), bodyMat);
    torso.position.set(0, 0.62, 0);
    bodyMeshes.push(torso);
    group.add(torso);

    // Front armored shield plate
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.78), mats.darkSteel);
    shield.position.set(0.44, 0.58, 0);
    group.add(shield);

    const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.72), mats.polishedBrass);
    shieldTrim.position.set(0.45, 0.76, 0);
    group.add(shieldTrim);

    const optic = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.emberGlow);
    optic.position.set(0.24, 0.96, 0);
    group.add(optic);

    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.24, 8), mats.ceramicWhite);
    dome.position.set(0, 1.04, 0);
    group.add(dome);
  } else if (mapId === 3) {
    // Map 3: Outlaw Striker Bot with Hat (7 parts)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.34, 10), mats.polymerDark);
    base.position.set(0, 0.17, 0);
    group.add(base);

    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.66, 10), bodyMat);
    coat.position.set(0, 0.62, 0);
    bodyMeshes.push(coat);
    group.add(coat);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mats.ceramicWhite);
    head.position.set(0, 1.08, 0);
    group.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.32), mats.visorDark);
    visor.position.set(0.2, 1.08, 0);
    group.add(visor);

    // Wide-brimmed Outlaw Hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 16), mats.polymerDark);
    brim.position.set(0, 1.24, 0);
    group.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.26, 12), mats.polymerDark);
    crown.position.set(0, 1.38, 0);
    group.add(crown);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.22), mats.polishedBrass);
    buckle.position.set(0.32, 0.56, 0);
    group.add(buckle);
  } else {
    // Map 4: Harbor Heavy Juggernaut (8 parts)
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.34, 8), mats.polymerDark);
    skirt.position.set(0, 0.17, 0);
    group.add(skirt);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.66, 0.84), bodyMat);
    hull.position.set(0, 0.64, 0);
    bodyMeshes.push(hull);
    group.add(hull);

    // Twin shoulder pauldrons
    [-0.5, 0.5].forEach((z) => {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.24), mats.ceramicWhite);
      pauldron.position.set(-0.04, 0.88, z);
      group.add(pauldron);

      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), mats.polishedBrass);
      horn.rotation.z = -Math.PI / 2;
      horn.position.set(0.34, 0.92, z);
      group.add(horn);
    });

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 8), mats.darkSteel);
    helm.position.set(0.06, 1.12, 0);
    group.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.42), mats.emberGlow);
    visor.position.set(0.28, 1.1, 0);
    group.add(visor);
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
