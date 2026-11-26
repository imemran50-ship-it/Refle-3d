import * as THREE from 'three';
import { RIFLE_FINISHES, type FinishId } from './finishes';
import type { RifleTextureSet } from './textures';
import type { RiflePartId } from './timeline';

export interface RifleMaterials {
  receiver: THREE.MeshStandardMaterial;
  handguard: THREE.MeshStandardMaterial;
  polymer: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  barrel: THREE.MeshStandardMaterial;
  bcg: THREE.MeshStandardMaterial;
  opticBody: THREE.MeshStandardMaterial;
  opticDial: THREE.MeshStandardMaterial;
  opticLens: THREE.MeshPhysicalMaterial;
  accentMetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  suppressor: THREE.MeshStandardMaterial;
  workbenchTop: THREE.MeshStandardMaterial;
  workbenchMat: THREE.MeshStandardMaterial;
  standMat: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

export interface RifleAssembly {
  root: THREE.Group;
  rifleRoot: THREE.Group;
  parts: Record<RiflePartId, THREE.Group>;
  partBasePos: Record<RiflePartId, THREE.Vector3>;
  materials: RifleMaterials;
  applyFinish: (finishId: FinishId) => void;
  setHighlightPart: (partId: RiflePartId | null) => void;
  dispose: () => void;
}

function createExtrudedShape(
  points: Array<[number, number]>,
  depth: number,
  bevelThickness = 0.015,
  bevelSize = 0.012,
  bevelSegments = 2,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 16,
  });
  // Center extrusion along Z so local Z=0 is the symmetry plane
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeLatheX(profile: Array<[number, number]>, segments = 32): THREE.LatheGeometry {
  // LatheGeometry revolves around +Y; rotateZ(-PI/2) aligns axis with +X
  const pts = profile.map(([x, r]) => new THREE.Vector2(r, x));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createRifleAssembly(
  textures: RifleTextureSet,
  isSoftwareGl: boolean,
): RifleAssembly {
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const f = RIFLE_FINISHES.obsidian;

  const materials: RifleMaterials = {
    receiver: new THREE.MeshStandardMaterial({
      color: f.receiverColor,
      metalness: f.receiverMetalness,
      roughness: f.receiverRoughness,
      bumpMap: textures.metalBump,
      bumpScale: 0.004,
      roughnessMap: textures.metalRoughness,
    }),
    handguard: new THREE.MeshStandardMaterial({
      color: f.handguardColor,
      metalness: f.receiverMetalness,
      roughness: f.handguardRoughness,
      bumpMap: textures.metalBump,
      bumpScale: 0.005,
    }),
    polymer: new THREE.MeshStandardMaterial({
      color: f.polymerColor,
      metalness: 0.06,
      roughness: f.polymerRoughness,
      bumpMap: textures.polymerStippleBump,
      bumpScale: 0.012,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x111316,
      metalness: 0.02,
      roughness: 0.9,
      bumpMap: textures.polymerStippleBump,
      bumpScale: 0.008,
    }),
    barrel: new THREE.MeshStandardMaterial({
      color: f.barrelColor,
      metalness: f.barrelMetalness,
      roughness: f.barrelRoughness,
      bumpMap: textures.metalBump,
      bumpScale: 0.003,
    }),
    bcg: new THREE.MeshStandardMaterial({
      color: f.bcgColor,
      metalness: f.bcgMetalness,
      roughness: f.bcgRoughness,
    }),
    opticBody: new THREE.MeshStandardMaterial({
      color: f.opticColor,
      metalness: 0.72,
      roughness: 0.3,
      bumpMap: textures.metalBump,
      bumpScale: 0.003,
    }),
    opticDial: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.turretDialMap,
      metalness: 0.45,
      roughness: 0.4,
      bumpMap: textures.knurlBump,
      bumpScale: 0.006,
    }),
    opticLens: new THREE.MeshPhysicalMaterial({
      color: 0x1d6b57,
      metalness: 0.1,
      roughness: 0.04,
      ior: 1.56,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 1.0,
      thickness: 0.35,
      attenuationColor: new THREE.Color(0x2da884),
      attenuationDistance: 0.6,
    }),
    accentMetal: new THREE.MeshStandardMaterial({
      color: f.accentColor,
      metalness: 0.85,
      roughness: 0.28,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a84f,
      metalness: 0.92,
      roughness: 0.22,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xb8663a,
      metalness: 0.88,
      roughness: 0.25,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: 0x202329,
      metalness: 0.86,
      roughness: 0.32,
      bumpMap: textures.knurlBump,
      bumpScale: 0.005,
    }),
    suppressor: new THREE.MeshStandardMaterial({
      color: 0x262930,
      metalness: 0.65,
      roughness: 0.48,
      bumpMap: textures.knurlBump,
      bumpScale: 0.004,
    }),
    workbenchTop: new THREE.MeshStandardMaterial({
      color: 0x13161b,
      metalness: 0.35,
      roughness: 0.68,
    }),
    workbenchMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.workbenchMatMap,
      metalness: 0.04,
      roughness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    standMat: new THREE.MeshStandardMaterial({
      color: 0x1c2026,
      metalness: 0.55,
      roughness: 0.46,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  };

  const root = new THREE.Group();
  root.name = 'ArmorySceneRoot';

  // =========================================================================
  // 1. ARMORER WORKBENCH & DUAL-POST DISPLAY CRADLE (Y = 0)
  // =========================================================================
  const benchGroup = new THREE.Group();

  const tableGeo = track(new THREE.BoxGeometry(48, 0.5, 32));
  const tableMesh = new THREE.Mesh(tableGeo, materials.workbenchTop);
  tableMesh.position.set(1.0, -0.25, 0);
  tableMesh.receiveShadow = true;
  benchGroup.add(tableMesh);

  const matGeo = track(new THREE.PlaneGeometry(11.6, 5.2));
  matGeo.rotateX(-Math.PI / 2);
  const matMesh = new THREE.Mesh(matGeo, materials.workbenchMat);
  matMesh.position.set(0.85, 0.012, 0);
  matMesh.receiveShadow = true;
  benchGroup.add(matMesh);

  // Soft radial contact shadow beneath the stand and rifle
  const shadowGeo = track(new THREE.PlaneGeometry(9.6, 3.2));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(shadowGeo, materials.contactShadow);
  shadowMesh.position.set(0.8, 0.016, 0);
  benchGroup.add(shadowMesh);

  // Two-post anodized armorer cradle (leaves magwell open for magazine seating!)
  const standBaseGeo = track(
    createExtrudedShape(
      [
        [-1.35, 0],
        [1.15, 0],
        [1.05, 0.1],
        [-1.25, 0.1],
      ],
      0.78,
      0.015,
      0.015,
    ),
  );
  const standBase = new THREE.Mesh(standBaseGeo, materials.standMat);
  standBase.position.set(0, 0.015, 0);
  standBase.castShadow = true;
  standBase.receiveShadow = true;
  benchGroup.add(standBase);

  // Rear cradle post supporting under buffer tower (x = -0.90)
  const rearPostGeo = track(
    createExtrudedShape(
      [
        [-1.06, 0.1],
        [-0.76, 0.1],
        [-0.8, 1.32],
        [-1.02, 1.32],
      ],
      0.24,
      0.012,
      0.012,
    ),
  );
  const rearPost = new THREE.Mesh(rearPostGeo, materials.standMat);
  rearPost.castShadow = true;
  rearPost.receiveShadow = true;
  benchGroup.add(rearPost);

  // Front cradle post supporting front pivot lug (x = +0.66)
  const frontPostGeo = track(
    createExtrudedShape(
      [
        [0.54, 0.1],
        [0.82, 0.1],
        [0.76, 1.4],
        [0.6, 1.4],
      ],
      0.24,
      0.012,
      0.012,
    ),
  );
  const frontPost = new THREE.Mesh(frontPostGeo, materials.standMat);
  frontPost.castShadow = true;
  frontPost.receiveShadow = true;
  benchGroup.add(frontPost);

  // Brass alignment pins on cradle posts
  const cradlePinGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.32, 16));
  cradlePinGeo.rotateX(Math.PI / 2);
  const rearPin = new THREE.Mesh(cradlePinGeo, materials.accentMetal);
  rearPin.position.set(-0.91, 1.25, 0);
  const frontPin = new THREE.Mesh(cradlePinGeo, materials.accentMetal);
  frontPin.position.set(0.68, 1.33, 0);
  benchGroup.add(rearPin, frontPin);

  root.add(benchGroup);

  // =========================================================================
  // 2. RIFLE ROOT (CENTERED AT Y = 1.45)
  // =========================================================================
  const rifleRoot = new THREE.Group();
  rifleRoot.position.set(0, 1.45, 0);
  root.add(rifleRoot);

  const makePartGroup = (id: RiflePartId): THREE.Group => {
    const g = new THREE.Group();
    g.name = id;
    g.userData.partId = id;
    rifleRoot.add(g);
    return g;
  };

  // -------------------------------------------------------------------------
  // PART 1: LOWER RECEIVER & FIRE CONTROL
  // -------------------------------------------------------------------------
  const lower = makePartGroup('lower');
  const lowerBodyGeo = track(
    createExtrudedShape(
      [
        [-1.06, -0.08],
        [-0.78, -0.18],
        [-0.56, -0.22],
        [-0.08, -0.22],
        [-0.02, -0.34],
        [0.54, -0.34],
        [0.6, -0.04],
        [0.72, 0.02],
        [0.72, 0.1],
        [-0.72, 0.1],
        [-0.76, 0.23],
        [-1.06, 0.23],
      ],
      0.32,
      0.018,
      0.015,
    ),
  );
  const lowerBody = new THREE.Mesh(lowerBodyGeo, materials.receiver);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  lower.add(lowerBody);

  // Magwell flared lip
  const magwellFlareGeo = track(
    createExtrudedShape(
      [
        [-0.04, -0.35],
        [0.56, -0.35],
        [0.58, -0.28],
        [-0.05, -0.28],
      ],
      0.38,
      0.012,
      0.01,
    ),
  );
  const magwellFlare = new THREE.Mesh(magwellFlareGeo, materials.receiver);
  magwellFlare.castShadow = true;
  lower.add(magwellFlare);

  // Curved Trigger Guard (TubeGeometry)
  const triggerGuardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, -0.21, 0),
    new THREE.Vector3(-0.48, -0.43, 0),
    new THREE.Vector3(-0.24, -0.46, 0),
    new THREE.Vector3(-0.04, -0.32, 0),
  ]);
  const triggerGuardGeo = track(new THREE.TubeGeometry(triggerGuardCurve, 20, 0.032, 10, false));
  const triggerGuard = new THREE.Mesh(triggerGuardGeo, materials.receiver);
  triggerGuard.castShadow = true;
  lower.add(triggerGuard);

  // Flat-face Match Trigger
  const triggerGeo = track(
    createExtrudedShape(
      [
        [-0.36, -0.2],
        [-0.31, -0.2],
        [-0.34, -0.41],
        [-0.4, -0.4],
      ],
      0.07,
      0.008,
      0.008,
    ),
  );
  const triggerMesh = new THREE.Mesh(triggerGeo, materials.accentMetal);
  triggerMesh.castShadow = true;
  lower.add(triggerMesh);

  // Takedown Pins & Ambidextrous Safety Selector
  const pinGeo = track(new THREE.CylinderGeometry(0.048, 0.048, 0.39, 16));
  pinGeo.rotateX(Math.PI / 2);
  const rearTakedownPin = new THREE.Mesh(pinGeo, materials.steelDark);
  rearTakedownPin.position.set(-0.82, 0.04, 0);
  const frontPivotPin = new THREE.Mesh(pinGeo, materials.steelDark);
  frontPivotPin.position.set(0.64, 0.04, 0);
  lower.add(rearTakedownPin, frontPivotPin);

  const selectorHub = new THREE.Mesh(pinGeo, materials.steelDark);
  selectorHub.position.set(-0.74, -0.05, 0);
  const selectorLeverGeo = track(
    createExtrudedShape(
      [
        [-0.03, -0.03],
        [0.16, -0.02],
        [0.16, 0.025],
        [-0.03, 0.03],
      ],
      0.04,
      0.006,
      0.006,
    ),
  );
  const selectorR = new THREE.Mesh(selectorLeverGeo, materials.accentMetal);
  selectorR.position.set(-0.74, -0.05, 0.19);
  selectorR.rotation.z = -0.35;
  const selectorL = new THREE.Mesh(selectorLeverGeo, materials.accentMetal);
  selectorL.position.set(-0.74, -0.05, -0.19);
  selectorL.rotation.z = -0.35;
  lower.add(selectorHub, selectorR, selectorL);

  // Magazine release & Bolt catch
  const magRelGeo = track(new THREE.BoxGeometry(0.11, 0.07, 0.05));
  const magRel = new THREE.Mesh(magRelGeo, materials.steelDark);
  magRel.position.set(0.08, -0.12, 0.18);
  const boltCatchGeo = track(new THREE.BoxGeometry(0.08, 0.18, 0.045));
  const boltCatch = new THREE.Mesh(boltCatchGeo, materials.steelDark);
  boltCatch.position.set(-0.08, 0.02, -0.185);
  lower.add(magRel, boltCatch);

  // -------------------------------------------------------------------------
  // PART 2: STIPPLED PISTOL GRIP
  // -------------------------------------------------------------------------
  const grip = makePartGroup('grip');
  const gripGeo = track(
    createExtrudedShape(
      [
        [-0.86, -0.16],
        [-0.54, -0.22],
        [-0.64, -0.52],
        [-0.76, -0.84],
        [-0.84, -1.1],
        [-1.12, -1.03],
        [-1.02, -0.68],
        [-0.95, -0.36],
        [-1.05, -0.12],
      ],
      0.27,
      0.025,
      0.02,
    ),
  );
  const gripMesh = new THREE.Mesh(gripGeo, materials.polymer);
  gripMesh.castShadow = true;
  gripMesh.receiveShadow = true;
  grip.add(gripMesh);

  const gripCapGeo = track(
    createExtrudedShape(
      [
        [-1.13, -1.04],
        [-0.83, -1.11],
        [-0.85, -1.15],
        [-1.14, -1.08],
      ],
      0.28,
      0.008,
      0.008,
    ),
  );
  const gripCap = new THREE.Mesh(gripCapGeo, materials.rubber);
  grip.add(gripCap);

  // -------------------------------------------------------------------------
  // PART 3: BUFFER TUBE & TACTICAL BUTTSTOCK
  // -------------------------------------------------------------------------
  const stock = makePartGroup('stock');
  // Castle nut & endplate
  const castleNutGeo = track(
    makeLatheX(
      [
        [-1.06, 0.2],
        [-1.14, 0.2],
        [-1.15, 0.185],
        [-1.23, 0.185],
        [-1.24, 0.16],
      ],
      28,
    ),
  );
  const castleNut = new THREE.Mesh(castleNutGeo, materials.steelDark);
  castleNut.position.set(0, 0.12, 0);
  stock.add(castleNut);

  // 6-position buffer tube
  const bufferTubeGeo = track(
    makeLatheX(
      [
        [-1.18, 0.155],
        [-2.86, 0.155],
        [-2.9, 0.14],
        [-2.9, 0.0],
      ],
      28,
    ),
  );
  const bufferTube = new THREE.Mesh(bufferTubeGeo, materials.receiver);
  bufferTube.position.set(0, 0.12, 0);
  bufferTube.castShadow = true;
  stock.add(bufferTube);

  // Tactical buttstock body
  const stockBodyGeo = track(
    createExtrudedShape(
      [
        [-1.68, 0.29],
        [-3.12, 0.25],
        [-3.18, -0.58],
        [-2.82, -0.58],
        [-2.42, -0.18],
        [-1.92, -0.1],
        [-1.68, -0.05],
      ],
      0.34,
      0.025,
      0.02,
    ),
  );
  const stockBody = new THREE.Mesh(stockBodyGeo, materials.polymer);
  stockBody.castShadow = true;
  stockBody.receiveShadow = true;
  stock.add(stockBody);

  // Cheek weld rib & rubber recoil buttpad
  const cheekWeldGeo = track(
    createExtrudedShape(
      [
        [-1.74, 0.26],
        [-3.08, 0.22],
        [-3.08, 0.34],
        [-1.84, 0.35],
      ],
      0.42,
      0.03,
      0.02,
    ),
  );
  const cheekWeld = new THREE.Mesh(cheekWeldGeo, materials.polymer);
  cheekWeld.castShadow = true;
  stock.add(cheekWeld);

  const buttpadGeo = track(
    createExtrudedShape(
      [
        [-3.12, 0.32],
        [-3.23, 0.31],
        [-3.27, -0.6],
        [-3.16, -0.6],
      ],
      0.36,
      0.015,
      0.015,
    ),
  );
  const buttpad = new THREE.Mesh(buttpadGeo, materials.rubber);
  buttpad.castShadow = true;
  stock.add(buttpad);

  // Stock adjustment latch lever
  const stockLatchGeo = track(
    createExtrudedShape(
      [
        [-2.25, -0.12],
        [-2.75, -0.34],
        [-2.82, -0.44],
        [-2.22, -0.22],
      ],
      0.16,
      0.01,
      0.01,
    ),
  );
  const stockLatch = new THREE.Mesh(stockLatchGeo, materials.accentMetal);
  stock.add(stockLatch);

  // -------------------------------------------------------------------------
  // PART 4: UPPER RECEIVER & PICATINNY RAIL
  // -------------------------------------------------------------------------
  const upper = makePartGroup('upper');
  // Main forged upper housing with ejection port cutout silhouette
  const upperMainGeo = track(
    createExtrudedShape(
      [
        [-1.06, 0.1],
        [0.72, 0.1],
        [0.72, 0.48],
        [-1.02, 0.48],
        [-1.06, 0.42],
      ],
      0.34,
      0.02,
      0.015,
    ),
  );
  const upperMain = new THREE.Mesh(upperMainGeo, materials.receiver);
  upperMain.castShadow = true;
  upperMain.receiveShadow = true;
  upper.add(upperMain);

  // Ejection port recess window on +Z side (dark interior cavity)
  const portWindowGeo = track(new THREE.BoxGeometry(0.68, 0.165, 0.03));
  const portWindow = new THREE.Mesh(portWindowGeo, materials.steelDark);
  portWindow.position.set(0.12, 0.3, 0.165);
  upper.add(portWindow);

  // Hinged dust cover flipped open underneath ejection port
  const dustCoverGeo = track(new THREE.BoxGeometry(0.64, 0.14, 0.024));
  const dustCover = new THREE.Mesh(dustCoverGeo, materials.steelDark);
  dustCover.position.set(0.12, 0.14, 0.21);
  dustCover.rotation.x = 0.72;
  upper.add(dustCover);

  // Brass deflector wedge (+Z side behind ejection port)
  const deflectorGeo = track(
    createExtrudedShape(
      [
        [-0.36, 0.2],
        [-0.22, 0.2],
        [-0.28, 0.42],
        [-0.4, 0.42],
      ],
      0.14,
      0.012,
      0.01,
    ),
  );
  const deflector = new THREE.Mesh(deflectorGeo, materials.receiver);
  deflector.position.set(0, 0, 0.18);
  deflector.castShadow = true;
  upper.add(deflector);

  // Forward assist housing & plunger
  const forwardAssistGeo = track(
    makeLatheX(
      [
        [-0.86, 0.075],
        [-0.56, 0.075],
        [-0.55, 0.06],
      ],
      20,
    ),
  );
  const forwardAssist = new THREE.Mesh(forwardAssistGeo, materials.receiver);
  forwardAssist.position.set(-0.08, 0.24, 0.2);
  forwardAssist.rotation.y = -0.22;
  upper.add(forwardAssist);

  const faPlungerGeo = track(
    makeLatheX(
      [
        [-0.96, 0.055],
        [-0.86, 0.055],
      ],
      18,
    ),
  );
  const faPlunger = new THREE.Mesh(faPlungerGeo, materials.steelDark);
  faPlunger.position.set(-0.08, 0.24, 0.2);
  faPlunger.rotation.y = -0.22;
  upper.add(faPlunger);

  // Top Picatinny Rail base + InstancedMesh rail lugs (17 slots)
  const upperRailBaseGeo = track(new THREE.BoxGeometry(1.72, 0.04, 0.21));
  const upperRailBase = new THREE.Mesh(upperRailBaseGeo, materials.receiver);
  upperRailBase.position.set(-0.15, 0.495, 0);
  upper.add(upperRailBase);

  const railToothGeo = track(new THREE.BoxGeometry(0.052, 0.045, 0.24));
  const upperRailTeeth = new THREE.InstancedMesh(railToothGeo, materials.receiver, 17);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 17; i++) {
    dummy.position.set(-0.95 + i * 0.1, 0.525, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    upperRailTeeth.setMatrixAt(i, dummy.matrix);
  }
  upperRailTeeth.instanceMatrix.needsUpdate = true;
  upperRailTeeth.computeBoundingSphere();
  upperRailTeeth.castShadow = true;
  upper.add(upperRailTeeth);

  // -------------------------------------------------------------------------
  // PART 5: BOLT CARRIER GROUP (CHROME / DLC FINISH)
  // -------------------------------------------------------------------------
  const bcg = makePartGroup('bcg');
  const carrierGeo = track(
    makeLatheX(
      [
        [-0.78, 0.095],
        [-0.66, 0.11],
        [0.42, 0.11],
        [0.44, 0.075],
        [0.54, 0.075],
        [0.54, 0.0],
      ],
      24,
    ),
  );
  const carrierMesh = new THREE.Mesh(carrierGeo, materials.bcg);
  carrierMesh.position.set(0, 0.3, 0.085);
  carrierMesh.castShadow = true;
  bcg.add(carrierMesh);

  // Machined gas key on top of BCG
  const gasKeyGeo = track(new THREE.BoxGeometry(0.45, 0.065, 0.075));
  const gasKey = new THREE.Mesh(gasKeyGeo, materials.steelDark);
  gasKey.position.set(0.02, 0.41, 0.085);
  bcg.add(gasKey);

  // Ejection-port visible machined serrations on BCG
  const bcgCutGeo = track(new THREE.BoxGeometry(0.28, 0.06, 0.04));
  const bcgCut = new THREE.Mesh(bcgCutGeo, materials.steelDark);
  bcgCut.position.set(0.14, 0.3, 0.185);
  bcg.add(bcgCut);

  // -------------------------------------------------------------------------
  // PART 6: AMBIDEXTROUS CHARGING HANDLE
  // -------------------------------------------------------------------------
  const chargingHandle = makePartGroup('chargingHandle');
  const chShaftGeo = track(new THREE.BoxGeometry(1.18, 0.036, 0.11));
  const chShaft = new THREE.Mesh(chShaftGeo, materials.steelDark);
  chShaft.position.set(-0.48, 0.43, 0);
  chargingHandle.add(chShaft);

  const chWingGeo = track(
    createExtrudedShape(
      [
        [-1.08, 0.39],
        [-1.22, 0.39],
        [-1.24, 0.46],
        [-1.08, 0.46],
      ],
      0.42,
      0.01,
      0.01,
    ),
  );
  const chWing = new THREE.Mesh(chWingGeo, materials.accentMetal);
  chWing.castShadow = true;
  chargingHandle.add(chWing);

  // -------------------------------------------------------------------------
  // PART 7: COLD HAMMER-FORGED BARREL & GAS SYSTEM
  // -------------------------------------------------------------------------
  const barrel = makePartGroup('barrel');
  const barrelProfileGeo = track(
    makeLatheX(
      [
        [0.64, 0.14],
        [0.86, 0.14],
        [0.9, 0.11],
        [2.25, 0.105],
        [2.45, 0.12],
        [2.52, 0.092],
        [3.85, 0.09],
        [3.96, 0.074],
        [3.96, 0.04],
        [3.88, 0.04],
      ],
      28,
    ),
  );
  const barrelMesh = new THREE.Mesh(barrelProfileGeo, materials.barrel);
  barrelMesh.position.set(0, 0.3, 0);
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  barrel.add(barrelMesh);

  // Low-profile steel gas block
  const gasBlockGeo = track(
    createExtrudedShape(
      [
        [2.24, 0.17],
        [2.52, 0.17],
        [2.52, 0.47],
        [2.24, 0.47],
      ],
      0.24,
      0.012,
      0.01,
    ),
  );
  const gasBlock = new THREE.Mesh(gasBlockGeo, materials.steelDark);
  gasBlock.castShadow = true;
  barrel.add(gasBlock);

  // Stainless steel bent carbine gas tube (TubeGeometry)
  const gasTubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.34, 0.43, 0),
    new THREE.Vector3(1.85, 0.43, 0),
    new THREE.Vector3(1.12, 0.41, 0),
    new THREE.Vector3(0.7, 0.41, 0),
  ]);
  const gasTubeGeo = track(new THREE.TubeGeometry(gasTubeCurve, 24, 0.022, 10, false));
  const gasTube = new THREE.Mesh(gasTubeGeo, materials.bcg);
  barrel.add(gasTube);

  // -------------------------------------------------------------------------
  // PART 8: M-LOK FREE-FLOAT HANDGUARD
  // -------------------------------------------------------------------------
  const handguard = makePartGroup('handguard');
  // Barrel nut collar
  const barrelNutGeo = track(
    makeLatheX(
      [
        [0.73, 0.19],
        [0.92, 0.19],
      ],
      24,
    ),
  );
  const barrelNut = new THREE.Mesh(barrelNutGeo, materials.steelDark);
  barrelNut.position.set(0, 0.3, 0);
  handguard.add(barrelNut);

  // Octagonal free-float shroud: constructed with 4 sculpted rails (top/bottom/left/right)
  // around the barrel so the fluted barrel & gas block are visibly recessed inside!
  const hgTopGeo = track(new THREE.BoxGeometry(2.44, 0.09, 0.25));
  const hgTop = new THREE.Mesh(hgTopGeo, materials.handguard);
  hgTop.position.set(1.96, 0.475, 0);
  hgTop.castShadow = true;
  handguard.add(hgTop);

  const hgBottomGeo = track(new THREE.BoxGeometry(2.44, 0.085, 0.26));
  const hgBottom = new THREE.Mesh(hgBottomGeo, materials.handguard);
  hgBottom.position.set(1.96, 0.12, 0);
  hgBottom.castShadow = true;
  handguard.add(hgBottom);

  // Left & Right octagonal flank plates with M-LOK rail ribs
  const hgSideGeo = track(
    createExtrudedShape(
      [
        [0.74, 0.15],
        [3.18, 0.15],
        [3.12, 0.45],
        [0.74, 0.45],
      ],
      0.045,
      0.01,
      0.01,
    ),
  );
  const hgSideR = new THREE.Mesh(hgSideGeo, materials.handguard);
  hgSideR.position.set(0, 0, 0.165);
  hgSideR.castShadow = true;
  const hgSideL = new THREE.Mesh(hgSideGeo, materials.handguard);
  hgSideL.position.set(0, 0, -0.165);
  hgSideL.castShadow = true;
  handguard.add(hgSideR, hgSideL);

  // Machined M-LOK slot ribs (InstancedMesh on both flanks, 24 items)
  const mlokSlotGeo = track(new THREE.BoxGeometry(0.18, 0.052, 0.032));
  const mlokSlots = new THREE.InstancedMesh(mlokSlotGeo, materials.steelDark, 14);
  for (let i = 0; i < 7; i++) {
    const xPos = 1.05 + i * 0.31;
    dummy.position.set(xPos, 0.3, 0.186);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mlokSlots.setMatrixAt(i, dummy.matrix);

    dummy.position.set(xPos, 0.3, -0.186);
    dummy.updateMatrix();
    mlokSlots.setMatrixAt(i + 7, dummy.matrix);
  }
  mlokSlots.instanceMatrix.needsUpdate = true;
  mlokSlots.computeBoundingSphere();
  handguard.add(mlokSlots);

  // Continuous handguard top Picatinny rail teeth (24 teeth matching upper rail)
  const hgRailTeeth = new THREE.InstancedMesh(railToothGeo, materials.handguard, 24);
  for (let i = 0; i < 24; i++) {
    dummy.position.set(0.78 + i * 0.1, 0.525, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    hgRailTeeth.setMatrixAt(i, dummy.matrix);
  }
  hgRailTeeth.instanceMatrix.needsUpdate = true;
  hgRailTeeth.computeBoundingSphere();
  hgRailTeeth.castShadow = true;
  handguard.add(hgRailTeeth);

  // -------------------------------------------------------------------------
  // PART 9: 1-8x LPVO OPTIC & CANTILEVER MOUNT
  // -------------------------------------------------------------------------
  const optic = makePartGroup('optic');
  // Cantilever rail base
  const mountBaseGeo = track(
    createExtrudedShape(
      [
        [-0.45, 0.54],
        [0.85, 0.54],
        [0.92, 0.63],
        [0.45, 0.63],
        [0.35, 0.6],
        [-0.1, 0.6],
        [-0.22, 0.63],
        [-0.45, 0.63],
      ],
      0.24,
      0.01,
      0.01,
    ),
  );
  const mountBase = new THREE.Mesh(mountBaseGeo, materials.steelDark);
  mountBase.castShadow = true;
  optic.add(mountBase);

  // Dual scope rings & cross-bolts
  const ringGeo = track(
    makeLatheX(
      [
        [-0.08, 0.21],
        [0.08, 0.21],
      ],
      28,
    ),
  );
  const rearRing = new THREE.Mesh(ringGeo, materials.steelDark);
  rearRing.position.set(-0.24, 0.88, 0);
  const frontRing = new THREE.Mesh(ringGeo, materials.steelDark);
  frontRing.position.set(0.62, 0.88, 0);
  optic.add(rearRing, frontRing);

  const ringStrutGeo = track(new THREE.BoxGeometry(0.14, 0.24, 0.22));
  const rearStrut = new THREE.Mesh(ringStrutGeo, materials.steelDark);
  rearStrut.position.set(-0.24, 0.72, 0);
  const frontStrut = new THREE.Mesh(ringStrutGeo, materials.steelDark);
  frontStrut.position.set(0.62, 0.72, 0);
  optic.add(rearStrut, frontStrut);

  // LPVO Scope main optical tube
  const scopeTubeGeo = track(
    makeLatheX(
      [
        [-0.86, 0.225],
        [-0.58, 0.225],
        [-0.46, 0.175],
        [0.72, 0.175],
        [0.86, 0.215],
        [1.18, 0.215],
        [1.18, 0.185],
        [1.12, 0.185],
      ],
      32,
    ),
  );
  const scopeTube = new THREE.Mesh(scopeTubeGeo, materials.opticBody);
  scopeTube.position.set(0, 0.88, 0);
  scopeTube.castShadow = true;
  optic.add(scopeTube);

  // Magnification throw lever ring
  const throwRingGeo = track(new THREE.CylinderGeometry(0.232, 0.232, 0.075, 24));
  throwRingGeo.rotateZ(Math.PI / 2);
  const throwRing = new THREE.Mesh(throwRingGeo, materials.accentMetal);
  throwRing.position.set(-0.54, 0.88, 0);
  optic.add(throwRing);

  const throwLeverGeo = track(new THREE.BoxGeometry(0.05, 0.16, 0.04));
  const throwLever = new THREE.Mesh(throwLeverGeo, materials.accentMetal);
  throwLever.position.set(-0.54, 1.12, 0.06);
  throwLever.rotation.x = 0.35;
  optic.add(throwLever);

  // Elevation & Windage MRAD Turrets (using graduated dial texture)
  const turretGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.15, 24));
  const elevTurret = new THREE.Mesh(turretGeo, materials.opticDial);
  elevTurret.position.set(0.18, 1.1, 0);
  const windTurret = new THREE.Mesh(turretGeo, materials.opticDial);
  windTurret.rotation.x = Math.PI / 2;
  windTurret.position.set(0.18, 0.88, 0.22);
  optic.add(elevTurret, windTurret);

  // Multi-coated Sapphire / Emerald optical lenses
  const lensGeo = track(new THREE.SphereGeometry(0.195, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.35));
  const frontLens = new THREE.Mesh(lensGeo, materials.opticLens);
  frontLens.rotation.z = -Math.PI / 2;
  frontLens.position.set(1.06, 0.88, 0);
  const rearLens = new THREE.Mesh(lensGeo, materials.opticLens);
  rearLens.rotation.z = Math.PI / 2;
  rearLens.position.set(-0.75, 0.88, 0);
  optic.add(frontLens, rearLens);

  // -------------------------------------------------------------------------
  // PART 10: QD SUPPRESSOR & MUZZLE BRAKE
  // -------------------------------------------------------------------------
  const muzzle = makePartGroup('muzzle');
  // 3-prong flash hider collar
  const flashHiderGeo = track(
    makeLatheX(
      [
        [3.88, 0.105],
        [4.04, 0.11],
        [4.1, 0.095],
      ],
      24,
    ),
  );
  const flashHider = new THREE.Mesh(flashHiderGeo, materials.steelDark);
  flashHider.position.set(0, 0.3, 0);
  muzzle.add(flashHider);

  // Suppressor main baffled body
  const suppressorGeo = track(
    makeLatheX(
      [
        [4.04, 0.17],
        [4.24, 0.17],
        [4.26, 0.155],
        [5.46, 0.155],
        [5.54, 0.13],
        [5.54, 0.055],
        [5.46, 0.055],
      ],
      32,
    ),
  );
  const suppressorBody = new THREE.Mesh(suppressorGeo, materials.suppressor);
  suppressorBody.position.set(0, 0.3, 0);
  suppressorBody.castShadow = true;
  suppressorBody.receiveShadow = true;
  muzzle.add(suppressorBody);

  // Knurled QD locking collar
  const qdCollarGeo = track(new THREE.CylinderGeometry(0.178, 0.178, 0.2, 24));
  qdCollarGeo.rotateZ(Math.PI / 2);
  const qdCollar = new THREE.Mesh(qdCollarGeo, materials.steelDark);
  qdCollar.position.set(4.14, 0.3, 0);
  muzzle.add(qdCollar);

  // -------------------------------------------------------------------------
  // PART 11: ANGLED TACTICAL FOREGRIP
  // -------------------------------------------------------------------------
  const foregrip = makePartGroup('foregrip');
  const fgMountGeo = track(new THREE.BoxGeometry(0.46, 0.045, 0.2));
  const fgMount = new THREE.Mesh(fgMountGeo, materials.steelDark);
  fgMount.position.set(2.2, 0.06, 0);
  foregrip.add(fgMount);

  const fgBodyGeo = track(
    createExtrudedShape(
      [
        [2.02, 0.05],
        [2.38, 0.05],
        [2.28, -0.34],
        [2.16, -0.44],
        [1.96, -0.42],
        [1.94, -0.22],
      ],
      0.19,
      0.018,
      0.015,
    ),
  );
  const fgBody = new THREE.Mesh(fgBodyGeo, materials.polymer);
  fgBody.castShadow = true;
  foregrip.add(fgBody);

  // -------------------------------------------------------------------------
  // PART 12: 30-ROUND CURVED MAGAZINE & 5.56MM BRASS ROUNDS
  // -------------------------------------------------------------------------
  const magazine = makePartGroup('magazine');
  const magBodyGeo = track(
    createExtrudedShape(
      [
        [-0.01, 0.02],
        [0.52, 0.02],
        [0.58, -0.52],
        [0.72, -1.24],
        [0.2, -1.33],
        [0.06, -0.56],
      ],
      0.24,
      0.018,
      0.015,
    ),
  );
  const magBody = new THREE.Mesh(magBodyGeo, materials.polymer);
  magBody.castShadow = true;
  magBody.receiveShadow = true;
  magazine.add(magBody);

  // Magazine floorplate
  const magPlateGeo = track(
    createExtrudedShape(
      [
        [0.18, -1.32],
        [0.74, -1.23],
        [0.75, -1.28],
        [0.17, -1.37],
      ],
      0.27,
      0.01,
      0.01,
    ),
  );
  const magPlate = new THREE.Mesh(magPlateGeo, materials.rubber);
  magazine.add(magPlate);

  // Visible brass-cased 5.56×45mm cartridge seated at top feed lips
  const brassCaseGeo = track(
    makeLatheX(
      [
        [-0.02, 0.042],
        [0.24, 0.04],
        [0.3, 0.028],
        [0.36, 0.028],
      ],
      18,
    ),
  );
  const brassCase = new THREE.Mesh(brassCaseGeo, materials.brass);
  brassCase.position.set(0.08, 0.05, 0.03);
  magazine.add(brassCase);

  const bulletTipGeo = track(
    makeLatheX(
      [
        [0.36, 0.028],
        [0.44, 0.02],
        [0.5, 0.002],
      ],
      16,
    ),
  );
  const bulletTip = new THREE.Mesh(bulletTipGeo, materials.copper);
  bulletTip.position.set(0.08, 0.05, 0.03);
  magazine.add(bulletTip);

  const parts: Record<RiflePartId, THREE.Group> = {
    lower,
    grip,
    stock,
    upper,
    bcg,
    chargingHandle,
    barrel,
    handguard,
    optic,
    muzzle,
    foregrip,
    magazine,
  };

  const partBasePos: Record<RiflePartId, THREE.Vector3> = {
    lower: new THREE.Vector3(),
    grip: new THREE.Vector3(),
    stock: new THREE.Vector3(),
    upper: new THREE.Vector3(),
    bcg: new THREE.Vector3(),
    chargingHandle: new THREE.Vector3(),
    barrel: new THREE.Vector3(),
    handguard: new THREE.Vector3(),
    optic: new THREE.Vector3(),
    muzzle: new THREE.Vector3(),
    foregrip: new THREE.Vector3(),
    magazine: new THREE.Vector3(),
  };

  const applyFinish = (finishId: FinishId) => {
    const preset = RIFLE_FINISHES[finishId];
    materials.receiver.color.setHex(preset.receiverColor);
    materials.receiver.metalness = preset.receiverMetalness;
    materials.receiver.roughness = preset.receiverRoughness;

    materials.handguard.color.setHex(preset.handguardColor);
    materials.handguard.metalness = preset.receiverMetalness;
    materials.handguard.roughness = preset.handguardRoughness;

    materials.polymer.color.setHex(preset.polymerColor);
    materials.polymer.roughness = preset.polymerRoughness;

    materials.barrel.color.setHex(preset.barrelColor);
    materials.barrel.metalness = preset.barrelMetalness;
    materials.barrel.roughness = preset.barrelRoughness;

    materials.bcg.color.setHex(preset.bcgColor);
    materials.bcg.metalness = preset.bcgMetalness;
    materials.bcg.roughness = preset.bcgRoughness;

    materials.opticBody.color.setHex(preset.opticColor);
    materials.accentMetal.color.setHex(preset.accentColor);
  };

  const setHighlightPart = (_partId: RiflePartId | null) => {
    // Part inspection readout is handled in the HUD overlay without mutating shared PBR materials
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    Object.values(materials).forEach((m) => m.dispose());
  };

  return {
    root,
    rifleRoot,
    parts,
    partBasePos,
    materials,
    applyFinish,
    setHighlightPart,
    dispose,
  };
}
