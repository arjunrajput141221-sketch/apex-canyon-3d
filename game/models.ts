import * as THREE from 'three';
import { CAR_LIVERIES, CarLivery, CarModelId } from './types';
import { ProceduralTextureSet } from './textures';

export interface PlayerCarRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  paintMaterial: THREE.MeshPhysicalMaterial;
  caliperMaterial: THREE.MeshStandardMaterial;
  brakeLightMaterial: THREE.MeshStandardMaterial;
  headlightConeLeft: THREE.Mesh;
  headlightConeRight: THREE.Mesh;
  wheelSpinGroups: THREE.Group[];
  frontSteerPivots: THREE.Group[];
  flameLeft: THREE.Mesh;
  flameRight: THREE.Mesh;
  flameCoreLeft: THREE.Mesh;
  flameCoreRight: THREE.Mesh;
  setLivery: (livery: CarLivery) => void;
  setHeadlightsActive: (active: boolean) => void;
}

function buildWheel(
  radius: number,
  width: number,
  caliperMat: THREE.MeshStandardMaterial,
  sideSign: number
): { steerPivot: THREE.Group; spinGroup: THREE.Group } {
  const steerPivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  steerPivot.add(spinGroup);

  // Sport low-profile tire with subtle metallic shoulder sheen
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x13161b,
    roughness: 0.82,
    metalness: 0.1,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spinGroup.add(tire);

  // Brushed alloy multi-spoke rim barrel
  const rimGeo = new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.012, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ed,
    roughness: 0.16,
    metalness: 0.96,
    envMapIntensity: 1.4,
  });
  spinGroup.add(new THREE.Mesh(rimGeo, rimMat));

  // Inner drilled steel brake rotor
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width * 0.4, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.35,
    metalness: 0.88,
  });
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.x = -sideSign * width * 0.12;
  spinGroup.add(rotor);

  // 5-spoke split alloy wheel spokes
  const spokeGeo = new THREE.BoxGeometry(width + 0.022, radius * 1.18, radius * 0.11);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i * Math.PI) / 5;
    spinGroup.add(spoke);
  }

  // Center lock racing lug cap
  const hubGeo = new THREE.CylinderGeometry(radius * 0.19, radius * 0.19, width + 0.044, 12);
  hubGeo.rotateZ(Math.PI / 2);
  spinGroup.add(new THREE.Mesh(hubGeo, caliperMat));

  // Stationary performance brake caliper inside wheel
  const caliperGeo = new THREE.BoxGeometry(width * 0.36, radius * 0.44, radius * 0.3);
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(-sideSign * width * 0.18, 0.04, -radius * 0.32);
  steerPivot.add(caliper);

  return { steerPivot, spinGroup };
}

export function createPlayerCar(
  carId: CarModelId,
  initialLivery: CarLivery,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): PlayerCarRig {
  const spec = CAR_LIVERIES[initialLivery];
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  // Ultra-glossy multi-layer clearcoat automotive paint with environment reflections
  const paintMaterial = new THREE.MeshPhysicalMaterial({
    color: spec.primaryHex,
    metalness: 0.86,
    roughness: 0.13,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.65,
    iridescence: isSoftwareGl ? 0 : 0.14,
    iridescenceIOR: 1.35,
  });

  const carbonMaterial = new THREE.MeshPhysicalMaterial({
    map: textures.carbonAlbedo,
    roughness: 0.32,
    metalness: 0.35,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.25,
  });

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0a1322,
    metalness: 0.15,
    roughness: 0.04,
    transmission: isSoftwareGl ? 0 : 0.62,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.94,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.8,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x11141b,
    roughness: 0.65,
    metalness: 0.25,
  });

  const chromeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.12,
    metalness: 0.98,
    envMapIntensity: 1.5,
  });

  const caliperMaterial = new THREE.MeshStandardMaterial({
    color: spec.caliperHex,
    roughness: 0.24,
    metalness: 0.78,
  });

  const brakeLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xff2626,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.9,
    roughness: 0.16,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.6,
    roughness: 0.08,
  });

  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.96,
    roughness: 0.16,
  });

  if (carId === 'apex_gtr') {
    // GT Supercar silhouette with sculpted nose, hood vents & diffuser
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.26, 0.22);
    bodyShape.lineTo(-2.16, 0.43);
    bodyShape.lineTo(-1.38, 0.64);
    bodyShape.lineTo(-0.52, 0.74);
    bodyShape.lineTo(0.45, 0.85);
    bodyShape.lineTo(1.56, 0.77);
    bodyShape.lineTo(2.16, 0.69);
    bodyShape.lineTo(2.2, 0.26);
    bodyShape.lineTo(-2.26, 0.22);

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 1.78,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.065,
      bevelSegments: 3,
    });
    bodyGeo.center();
    bodyGeo.rotateY(Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, paintMaterial);
    bodyMesh.position.set(0, 0.56, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    chassisGroup.add(bodyMesh);

    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-0.94, 0);
    cabinShape.lineTo(-0.35, 0.43);
    cabinShape.lineTo(0.48, 0.45);
    cabinShape.lineTo(1.14, 0.05);
    cabinShape.closePath();
    const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    cabinGeo.center();
    cabinGeo.rotateY(Math.PI / 2);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMaterial);
    cabinMesh.position.set(0, 1.01, 0.14);
    cabinMesh.castShadow = true;
    chassisGroup.add(cabinMesh);

    const interior = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.28, 0.92), darkTrimMat);
    interior.position.set(0, 0.88, 0.18);
    chassisGroup.add(interior);

    // Sculpted hood aero vents & carbon roof panel
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.04, 0.84), carbonMaterial);
    roofCap.position.set(0, 1.23, 0.2);
    chassisGroup.add(roofCap);

    [-0.36, 0.36].forEach((x) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.46), darkTrimMat);
      vent.position.set(x, 0.72, -1.25);
      vent.rotation.x = 0.14;
      chassisGroup.add(vent);
    });

    // Aero side mirrors
    [-0.99, 0.99].forEach((x) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.14), carbonMaterial);
      mirror.position.set(x, 0.94, -0.52);
      chassisGroup.add(mirror);
    });

    // Front splitter, grille & chrome lip
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.19, 0.1), darkTrimMat);
    grille.position.set(0, 0.38, -2.23);
    chassisGroup.add(grille);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.07, 0.56), carbonMaterial);
    splitter.position.set(0, 0.23, -2.08);
    chassisGroup.add(splitter);

    const skirts = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 2.58), carbonMaterial);
    skirts.position.set(0, 0.26, 0.04);
    chassisGroup.add(skirts);

    // Rear diffuser with vertical aero fins
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.16, 0.36), carbonMaterial);
    diffuser.position.set(0, 0.26, 2.16);
    chassisGroup.add(diffuser);
    [-0.5, -0.18, 0.18, 0.5].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.38), darkTrimMat);
      fin.position.set(fx, 0.24, 2.2);
      chassisGroup.add(fin);
    });

    // GT Carbon Wing
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.06, 0.36), carbonMaterial);
    wingBlade.position.set(0, 1.25, 1.98);
    wingBlade.rotation.x = 0.14;
    wingBlade.castShadow = true;
    chassisGroup.add(wingBlade);

    [-0.99, 0.99].forEach((x) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.44), paintMaterial);
      plate.position.set(x, 1.24, 1.98);
      chassisGroup.add(plate);
    });
    [-0.46, 0.46].forEach((x) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.18), darkTrimMat);
      pylon.position.set(x, 1.05, 1.95);
      pylon.rotation.x = -0.22;
      chassisGroup.add(pylon);
    });

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 0.08), brakeLightMaterial);
    tailBar.position.set(0, 0.72, 2.24);
    chassisGroup.add(tailBar);
  } else if (carId === 'valkyrie_lmp') {
    // Le Mans Prototype Endurance Racer
    const lmpShape = new THREE.Shape();
    lmpShape.moveTo(-2.32, 0.2);
    lmpShape.lineTo(-2.12, 0.47);
    lmpShape.lineTo(-1.1, 0.63);
    lmpShape.lineTo(-0.35, 0.59);
    lmpShape.lineTo(0.85, 0.65);
    lmpShape.lineTo(2.12, 0.59);
    lmpShape.lineTo(2.24, 0.24);
    lmpShape.closePath();

    const lmpGeo = new THREE.ExtrudeGeometry(lmpShape, {
      depth: 1.88,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    lmpGeo.center();
    lmpGeo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(lmpGeo, paintMaterial);
    body.position.set(0, 0.48, 0);
    body.castShadow = true;
    chassisGroup.add(body);

    [-0.78, 0.78].forEach((x) => {
      const frontPod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 1.15), paintMaterial);
      frontPod.position.set(x, 0.62, -1.35);
      frontPod.castShadow = true;
      chassisGroup.add(frontPod);

      const rearPod = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 1.3), paintMaterial);
      rearPod.position.set(x, 0.64, 1.32);
      rearPod.castShadow = true;
      chassisGroup.add(rearPod);
    });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), glassMaterial);
    dome.scale.set(0.95, 0.68, 1.75);
    dome.position.set(0, 0.88, -0.05);
    chassisGroup.add(dome);

    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 1.54), paintMaterial);
    sharkFin.position.set(0, 1.07, 1.05);
    chassisGroup.add(sharkFin);

    const roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.62), carbonMaterial);
    roofScoop.position.set(0, 1.14, 0.22);
    chassisGroup.add(roofScoop);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.07, 0.42), carbonMaterial);
    wing.position.set(0, 1.24, 2.02);
    wing.rotation.x = 0.12;
    wing.castShadow = true;
    chassisGroup.add(wing);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.36), carbonMaterial);
    diffuser.position.set(0, 0.24, 2.18);
    chassisGroup.add(diffuser);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.06, 0.56), carbonMaterial);
    splitter.position.set(0, 0.22, -2.14);
    chassisGroup.add(splitter);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.08, 0.08), brakeLightMaterial);
    tailBar.position.set(0, 0.58, 2.26);
    chassisGroup.add(tailBar);
  } else {
    // Hyperion F1-X Formula Track Car
    const monoShape = new THREE.Shape();
    monoShape.moveTo(-2.36, 0.22);
    monoShape.lineTo(-1.1, 0.46);
    monoShape.lineTo(0.2, 0.62);
    monoShape.lineTo(1.5, 0.68);
    monoShape.lineTo(2.12, 0.42);
    monoShape.lineTo(2.12, 0.22);
    monoShape.closePath();

    const monoGeo = new THREE.ExtrudeGeometry(monoShape, {
      depth: 0.68,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    monoGeo.center();
    monoGeo.rotateY(Math.PI / 2);
    const mono = new THREE.Mesh(monoGeo, paintMaterial);
    mono.position.set(0, 0.46, 0);
    mono.castShadow = true;
    chassisGroup.add(mono);

    [-0.58, 0.58].forEach((x) => {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 1.75), paintMaterial);
      pod.position.set(x, 0.42, 0.35);
      pod.castShadow = true;
      chassisGroup.add(pod);

      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.72), carbonMaterial);
      barge.position.set(x * 1.38, 0.38, -0.45);
      chassisGroup.add(barge);
    });

    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), glassMaterial);
    visor.position.set(0, 0.82, 0.08);
    chassisGroup.add(visor);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 16, Math.PI), carbonMaterial);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.82, 0.02);
    chassisGroup.add(halo);

    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.85), paintMaterial);
    airbox.position.set(0, 0.96, 0.66);
    chassisGroup.add(airbox);

    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.46), carbonMaterial);
    frontWing.position.set(0, 0.22, -2.2);
    chassisGroup.add(frontWing);

    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.38), carbonMaterial);
    rearWing.position.set(0, 1.26, 2.02);
    rearWing.rotation.x = 0.16;
    rearWing.castShadow = true;
    chassisGroup.add(rearWing);

    const rearPylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.24), darkTrimMat);
    rearPylon.position.set(0, 0.9, 2.02);
    chassisGroup.add(rearPylon);

    const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), brakeLightMaterial);
    rainLight.position.set(0, 0.42, 2.18);
    chassisGroup.add(rainLight);
  }

  // Headlight LED housings + chrome accent bezels
  const hlGeo = new THREE.BoxGeometry(0.4, 0.085, 0.11);
  const hlBezelGeo = new THREE.BoxGeometry(0.44, 0.11, 0.08);
  [-0.6, 0.6].forEach((x) => {
    const bezel = new THREE.Mesh(hlBezelGeo, chromeTrimMat);
    bezel.position.set(x, 0.48, -2.13);
    chassisGroup.add(bezel);
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(x, 0.48, -2.16);
    chassisGroup.add(hl);
  });

  // Ground-projected headlight beam cones (activated in dusk/night/rain levels)
  const coneGeo = new THREE.ConeGeometry(2.1, 14, 16, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  coneGeo.translate(0, 0, -7);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headlightConeLeft = new THREE.Mesh(coneGeo, coneMat);
  headlightConeLeft.position.set(-0.62, 0.42, -2.2);
  headlightConeLeft.visible = false;
  chassisGroup.add(headlightConeLeft);

  const headlightConeRight = new THREE.Mesh(coneGeo, coneMat);
  headlightConeRight.position.set(0.62, 0.42, -2.2);
  headlightConeRight.visible = false;
  chassisGroup.add(headlightConeRight);

  // Twin Titanium Exhaust Tips & Dual-Layer Nitro Plasma Cones
  const exhaustGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.24, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  [-0.36, 0.36].forEach((x) => {
    const tip = new THREE.Mesh(exhaustGeo, exhaustMat);
    tip.position.set(x, 0.34, 2.2);
    chassisGroup.add(tip);
  });

  const flameGeo = new THREE.ConeGeometry(0.13, 1.15, 10);
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.56);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const flameCoreGeo = new THREE.ConeGeometry(0.065, 0.72, 8);
  flameCoreGeo.rotateX(Math.PI / 2);
  flameCoreGeo.translate(0, 0, 0.34);
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const flameLeft = new THREE.Mesh(flameGeo, flameMat);
  flameLeft.position.set(-0.36, 0.34, 2.25);
  flameLeft.visible = false;
  chassisGroup.add(flameLeft);

  const flameRight = new THREE.Mesh(flameGeo, flameMat);
  flameRight.position.set(0.36, 0.34, 2.25);
  flameRight.visible = false;
  chassisGroup.add(flameRight);

  const flameCoreLeft = new THREE.Mesh(flameCoreGeo, flameCoreMat);
  flameCoreLeft.position.set(-0.36, 0.34, 2.25);
  flameCoreLeft.visible = false;
  chassisGroup.add(flameCoreLeft);

  const flameCoreRight = new THREE.Mesh(flameCoreGeo, flameCoreMat);
  flameCoreRight.position.set(0.36, 0.34, 2.25);
  flameCoreRight.visible = false;
  chassisGroup.add(flameCoreRight);

  // 4 Multi-Part Wheels Grounded Flush at y = 0
  const wheelSpinGroups: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const wheelRadius = 0.36;
  const wheelWidth = carId === 'hyperion_f1' ? 0.34 : 0.28;
  const wheelPositions: Array<{ x: number; z: number; front: boolean; side: number }> = [
    { x: -0.94, z: -1.36, front: true, side: -1 },
    { x: 0.94, z: -1.36, front: true, side: 1 },
    { x: -0.96, z: 1.38, front: false, side: -1 },
    { x: 0.96, z: 1.38, front: false, side: 1 },
  ];

  wheelPositions.forEach((wp) => {
    const { steerPivot, spinGroup } = buildWheel(wheelRadius, wheelWidth, caliperMaterial, wp.side);
    steerPivot.position.set(wp.x, wheelRadius, wp.z);
    root.add(steerPivot);
    wheelSpinGroups.push(spinGroup);
    if (wp.front) {
      frontSteerPivots.push(steerPivot);
    }
  });

  // Ground Contact Shadow Plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 5.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  return {
    root,
    chassisGroup,
    paintMaterial,
    caliperMaterial,
    brakeLightMaterial,
    headlightConeLeft,
    headlightConeRight,
    wheelSpinGroups,
    frontSteerPivots,
    flameLeft,
    flameRight,
    flameCoreLeft,
    flameCoreRight,
    setLivery: (livery: CarLivery) => {
      const next = CAR_LIVERIES[livery];
      paintMaterial.color.setHex(next.primaryHex);
      caliperMaterial.color.setHex(next.caliperHex);
    },
    setHeadlightsActive: (active: boolean) => {
      headlightConeLeft.visible = active;
      headlightConeRight.visible = active;
    },
  };
}

export type TrafficKind = 'sedan' | 'suv' | 'truck';

export function createTrafficVehicle(
  kind: TrafficKind,
  colorHex: number,
  textures: ProceduralTextureSet
): { group: THREE.Group; halfWidth: number; halfLength: number } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.65,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.3,
  });
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e192b,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
    envMapIntensity: 1.4,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.78,
    metalness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2828,
    emissive: 0xdc2626,
    emissiveIntensity: 1.75,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 1.35,
  });

  let halfWidth = 0.95;
  let halfLength = 2.15;

  if (kind === 'sedan') {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 4.24), bodyMat);
    lower.position.set(0, 0.58, 0);
    lower.castShadow = true;
    group.add(lower);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 2.05), cabinGlassMat);
    roof.position.set(0, 1.06, 0.14);
    roof.castShadow = true;
    group.add(roof);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 1.28), bodyMat);
    roofCap.position.set(0, 1.29, 0.16);
    group.add(roofCap);

    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.16), trimMat);
    bumperF.position.set(0, 0.34, -2.14);
    group.add(bumperF);

    const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.16), trimMat);
    bumperR.position.set(0, 0.34, 2.14);
    group.add(bumperR);

    [-0.64, 0.64].forEach((x) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), tailMat);
      tl.position.set(x, 0.64, 2.13);
      group.add(tl);

      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), headMat);
      hl.position.set(x, 0.58, -2.13);
      group.add(hl);
    });
  } else if (kind === 'suv') {
    halfWidth = 1.02;
    halfLength = 2.35;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.68, 4.62), bodyMat);
    lower.position.set(0, 0.68, 0);
    lower.castShadow = true;
    group.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.58, 2.85), cabinGlassMat);
    cabin.position.set(0, 1.28, 0.38);
    cabin.castShadow = true;
    group.add(cabin);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 2.35), bodyMat);
    roofCap.position.set(0, 1.57, 0.4);
    group.add(roofCap);

    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 2.1), trimMat);
    roofRack.position.set(0, 1.63, 0.4);
    group.add(roofRack);

    [-0.72, 0.72].forEach((x) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), tailMat);
      tl.position.set(x, 0.76, 2.32);
      group.add(tl);
    });
  } else {
    halfWidth = 1.12;
    halfLength = 3.1;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.38, 2.1), bodyMat);
    cab.position.set(0, 1.06, -1.95);
    cab.castShadow = true;
    group.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.62, 0.12), cabinGlassMat);
    windshield.position.set(0, 1.32, -2.98);
    group.add(windshield);

    const trailerMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.48,
      metalness: 0.35,
    });
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.78, 4.05), trailerMat);
    trailer.position.set(0, 1.32, 1.05);
    trailer.castShadow = true;
    group.add(trailer);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.26, 6.0), trimMat);
    chassis.position.set(0, 0.44, 0);
    group.add(chassis);

    [-0.84, 0.84].forEach((x) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), tailMat);
      tl.position.set(x, 0.68, 3.08);
      group.add(tl);
    });
  }

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.28, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });

  const zOffsets = kind === 'truck' ? [-2.15, 0.45, 2.25] : [-1.35, 1.35];
  zOffsets.forEach((wz) => {
    [-halfWidth + 0.02, halfWidth - 0.02].forEach((wx) => {
      const w = new THREE.Mesh(wheelGeo, trimMat);
      w.position.set(wx, 0.36, wz);
      group.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.36, wz);
      group.add(r);
    });
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(halfWidth * 2.5, halfLength * 2.3),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  group.add(shadow);

  return { group, halfWidth, halfLength };
}

export function createGoldCoin(): { group: THREE.Group; spinBody: THREE.Group } {
  const group = new THREE.Group();
  const spinBody = new THREE.Group();
  spinBody.position.y = 0.92;
  group.add(spinBody);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    metalness: 0.94,
    roughness: 0.16,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    metalness: 0.96,
    roughness: 0.12,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 20), goldMat);
  disc.rotation.x = Math.PI / 2;
  spinBody.add(disc);

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 22), rimMat);
  spinBody.add(outerRim);

  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), rimMat);
  emblem.scale.set(1, 1, 0.55);
  spinBody.add(emblem);

  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.48, 16),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.03;
  group.add(groundRing);

  return { group, spinBody };
}

export function createBoostPad(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 4.8),
    new THREE.MeshStandardMaterial({
      map: textures.boostPadAlbedo,
      emissive: 0x0ea5e9,
      emissiveMap: textures.boostPadAlbedo,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.03;
  group.add(pad);

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
  });
  [-1.18, 1.18].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 4.8), railMat);
    rail.position.set(x, 0.05, 0);
    group.add(rail);
  });

  return group;
}

export function createHazardBarrier(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const legMat = new THREE.MeshStandardMaterial({
    color: 0x1e222a,
    roughness: 0.8,
    metalness: 0.3,
  });

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.72, 0.24),
    new THREE.MeshStandardMaterial({
      map: textures.barrierAlbedo,
      roughness: 0.5,
      metalness: 0.15,
    })
  );
  board.position.set(0, 0.78, 0);
  board.castShadow = true;
  group.add(board);

  [-0.92, 0.92].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.34), legMat);
    post.position.set(x, 0.525, 0);
    post.castShadow = true;
    group.add(post);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.18, 10),
      new THREE.MeshStandardMaterial({
        color: 0xff6b00,
        emissive: 0xff5500,
        emissiveIntensity: 2.0,
      })
    );
    beacon.position.set(x, 1.14, 0);
    group.add(beacon);
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.1),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  group.add(shadow);

  return group;
}

export function createTrafficConeCluster(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.3,
    roughness: 0.3,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
  });

  const coneGeo = new THREE.ConeGeometry(0.28, 0.85, 10);
  const stripeGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.2, 10);
  const baseGeo = new THREE.BoxGeometry(0.64, 0.08, 0.64);

  [-0.75, 0.75].forEach((x) => {
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.set(x, 0.04, 0);
    group.add(base);

    const cone = new THREE.Mesh(coneGeo, orangeMat);
    cone.position.set(x, 0.46, 0);
    cone.castShadow = true;
    group.add(cone);

    const stripe = new THREE.Mesh(stripeGeo, whiteMat);
    stripe.position.set(x, 0.48, 0);
    group.add(stripe);
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.1),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  group.add(shadow);

  return group;
}

export function createConcreteDivider(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.9,
    metalness: 0.08,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, 0.72), concreteMat);
  base.position.set(0, 0.21, 0);
  base.castShadow = true;
  group.add(base);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.65, 0.36), concreteMat);
  upper.position.set(0, 0.72, 0);
  upper.castShadow = true;
  group.add(upper);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.24, 0.4),
    new THREE.MeshStandardMaterial({
      map: textures.barrierAlbedo,
      roughness: 0.45,
    })
  );
  stripe.position.set(0, 0.85, 0);
  group.add(stripe);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  group.add(shadow);

  return group;
}
