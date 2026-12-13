import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import {
  createBoostPad,
  createConcreteDivider,
  createGoldCoin,
  createHazardBarrier,
  createPlayerCar,
  createTrafficConeCluster,
  createTrafficVehicle,
  PlayerCarRig,
  TrafficKind,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  CameraPreset,
  CAR_SPECS,
  CarLivery,
  CarModelId,
  ENDLESS_LEVEL,
  EXTREME_LEVEL,
  GamePhase,
  HudTelemetry,
  LeaderboardEntry,
  LevelSpec,
  loadProgress,
  MAX_LEVEL,
  RACING_LEVELS,
  SavedProgress,
  saveProgress,
  TimeOfDay,
  WeatherMode,
} from './types';

// Reusable module-scope math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _vec3 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _color = new THREE.Color();

const LANE_CENTERS = [-5.4, -1.8, 1.8, 5.4];
const ROAD_HALF_LIMIT = 6.75;
const TRAFFIC_COLORS = [0x3b82f6, 0xeab308, 0x10b981, 0xf8fafc, 0x64748b, 0xec4899, 0x8b5cf6];

interface TrafficEntity {
  group: THREE.Group;
  lane: number;
  targetLane: number;
  x: number;
  z: number;
  speed: number;
  halfWidth: number;
  halfLength: number;
  nearMissed: boolean;
  hitCooldown: number;
  canShiftLane: boolean;
  hasShifted: boolean;
}

interface CoinEntity {
  group: THREE.Group;
  spinBody: THREE.Group;
  x: number;
  z: number;
  active: boolean;
  phaseOffset: number;
}

interface PadEntity {
  group: THREE.Group;
  x: number;
  z: number;
  triggered: boolean;
}

interface BarrierEntity {
  group: THREE.Group;
  x: number;
  z: number;
  halfWidth: number;
  hitCooldown: number;
}

interface PropTransform {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  ry: number;
}

export interface TouchControlState {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
  boost: boolean;
}

export class CityRacerEngine {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private playerRig!: PlayerCarRig;
  private audio = new GameAudio();
  private isSoftwareGl = false;
  private isMobileGpu = false;

  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private sunDisc!: THREE.Mesh;
  private sunHalo!: THREE.Mesh;
  private roadMaterial!: THREE.MeshPhysicalMaterial;
  private cityMaterial!: THREE.MeshStandardMaterial;
  private cityCrownMaterial!: THREE.MeshStandardMaterial;
  private mountainMaterial!: THREE.MeshStandardMaterial;
  private lampHeadMaterial!: THREE.MeshStandardMaterial;
  private lampGlowMaterial!: THREE.MeshBasicMaterial;
  private curbMaterial!: THREE.MeshStandardMaterial;
  private foliageMaterial!: THREE.MeshStandardMaterial;
  private weatherMode: WeatherMode = 'auto';
  private rainActive = false;

  private frameId = 0;
  private clock = new THREE.Clock();
  private disposed = false;
  private webglLost = false;

  // Game & Progression State
  private progress: SavedProgress = loadProgress();
  private phase: GamePhase = 'menu';
  private activeLevel: LevelSpec = RACING_LEVELS[0];
  private carModelId: CarModelId = this.progress.selectedCar;
  private livery: CarLivery = this.progress.selectedLivery;
  private cameraPreset: CameraPreset = 'chase';

  // Player kinematics
  private playerX = 1.8;
  private lateralVel = 0;
  private forwardSpeed = 30; // m/s
  private nitro = 100;
  private padBoostTimer = 0;
  private invulnTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  // Run stats
  private score = 0;
  private distanceM = 0;
  private raceElapsedSec = 0;
  private speedRampKmh = 0;
  private runCoins = 0;
  private distanceCoins = 0;
  private bonusCoins = 0;
  private nextCoinMilestoneM = 100;
  private challengeBonuses: string[] = [];
  private achievedChallenges = new Set<string>();
  private tookDamage = false;
  private shields = 3;
  private maxShields = 3;
  private combo = 1;
  private comboTimer = 0;
  private nearMisses = 0;
  private topSpeedKmh = 0;
  private isNewBest = false;
  private isNewDistanceRecord = false;
  private runBaselineBestScore = 0;
  private runBaselineBestDistance = 0;
  private scoreRecordCelebrated = false;
  private distRecordCelebrated = false;
  private leaderboardRank: number | null = null;
  private checkpointedDistM = 0;
  private eventText: string | null = null;
  private eventAccent: 'amber' | 'cyan' | 'red' | null = null;
  private eventTimer = 0;
  private recordBannerText: string | null = null;
  private recordBannerTimer = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private touch: TouchControlState = {
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    boost: false,
  };

  // World entities & instanced props
  private traffic: TrafficEntity[] = [];
  private coins: CoinEntity[] = [];
  private pads: PadEntity[] = [];
  private barriers: BarrierEntity[] = [];
  private gantries: THREE.Group[] = [];

  private cityTowerInstanced!: THREE.InstancedMesh;
  private cityCrownInstanced!: THREE.InstancedMesh;
  private cityTransforms: PropTransform[] = [];
  private mountainInstanced!: THREE.InstancedMesh;
  private mountainTransforms: PropTransform[] = [];
  private treeTrunkInstanced!: THREE.InstancedMesh;
  private treeCanopyInstanced!: THREE.InstancedMesh;
  private treeUpperCanopyInstanced!: THREE.InstancedMesh;
  private treeTransforms: PropTransform[] = [];
  private lampPoleInstanced!: THREE.InstancedMesh;
  private lampHeadInstanced!: THREE.InstancedMesh;
  private lampGlowInstanced!: THREE.InstancedMesh;
  private lampTransforms: PropTransform[] = [];
  private speedLinesInstanced!: THREE.InstancedMesh;
  private speedLinesData: Array<{ x: number; y: number; z: number; speed: number }> = [];
  private rainInstanced!: THREE.InstancedMesh;
  private rainData: Array<{ x: number; y: number; z: number; vy: number }> = [];
  private sparkInstanced!: THREE.InstancedMesh;
  private sparkParticles: Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number }> = [];

  private spawnTimer = 0;
  private padSpawnTimer = 0;
  private barrierSpawnTimer = 0;
  private coneSpawnTimer = 0;
  private chicaneSpawnTimer = 0;
  private hudEmitAccum = 0;
  private menuOrbitAngle = 0;

  private onTelemetry: (t: HudTelemetry) => void;

  constructor(container: HTMLElement, onTelemetry: (t: HudTelemetry) => void) {
    this.container = container;
    this.onTelemetry = onTelemetry;
    this.initRendererAndScene();
    this.initWorldScenery();
    this.initDynamicPools();
    this.applyLevelAtmosphere(this.activeLevel);
    this.bindEvents();
    this.emitTelemetry();
    this.clock.start();
    this.tick();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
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

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    this.isMobileGpu = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    // Cap pixel ratio for crisp visuals and smooth thermal budget on Android phones
    const maxRatio = this.isMobileGpu ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxRatio));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x93c5fd);
    this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0034);

    // Studio PBR Reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 440);
    this.camera.position.set(1.8, 3.0, 7.6);
    this.camera.lookAt(1.8, 1.0, -12);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Sky Dome + Horizon Sun/Moon Disc
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(350, 20, 14),
      new THREE.MeshBasicMaterial({
        map: this.textures.skyDomeTexture,
        side: THREE.BackSide,
        fog: false,
      })
    );
    this.scene.add(skyDome);

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(22, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfff3c4,
        fog: false,
      })
    );
    this.sunDisc.position.set(-22, 42, -300);
    this.scene.add(this.sunDisc);

    this.sunHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 118),
      new THREE.MeshBasicMaterial({
        map: this.textures.radialLightPool,
        color: 0xfdba74,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    this.sunHalo.position.set(-22, 42, -302);
    this.scene.add(this.sunHalo);

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbfdbfe, 0x3f6212, 0.85);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5dc, 2.3);
    this.keyLight.position.set(-18, 28, -24);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowRes = this.isMobileGpu ? 512 : 1024;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 88;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x7cc4ff, 0.72);
    rimLight.position.set(18, 12, 24);
    this.scene.add(rimLight);

    // Player Car
    this.playerRig = createPlayerCar(this.carModelId, this.livery, this.textures, this.isSoftwareGl);
    this.playerRig.root.position.set(this.playerX, 0, 0);
    this.scene.add(this.playerRig.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initWorldScenery(): void {
    // 1. Park Grass & City Ground Plane
    const groundGeo = new THREE.PlaneGeometry(540, 520);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.parkGrassAlbedo,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, -0.04, -140);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. 4-Lane City Asphalt Road (Physical Wet/Dry Reflections)
    const roadGeo = new THREE.PlaneGeometry(16.2, 420);
    roadGeo.rotateX(-Math.PI / 2);
    this.roadMaterial = new THREE.MeshPhysicalMaterial({
      map: this.textures.asphaltAlbedo,
      roughnessMap: this.textures.asphaltRoughness,
      roughness: 0.78,
      metalness: 0.1,
      clearcoat: 0.08,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.75,
    });
    const road = new THREE.Mesh(roadGeo, this.roadMaterial);
    road.position.set(0, 0.0, -140);
    road.receiveShadow = true;
    this.scene.add(road);

    // 3. Raised Side Curbs / Guardrails
    const curbGeo = new THREE.BoxGeometry(0.46, 0.42, 420);
    this.curbMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.55,
      metalness: 0.45,
    });
    [-8.35, 8.35].forEach((x) => {
      const curb = new THREE.Mesh(curbGeo, this.curbMaterial);
      curb.position.set(x, 0.21, -140);
      curb.receiveShadow = true;
      this.scene.add(curb);
    });

    // 4. Instanced City Skyscrapers, Rooftop Crowns & 3D Horizon Mountains
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    towerGeo.translate(0, 0.5, 0);
    this.cityMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.cityFacadeAlbedo,
      emissiveMap: this.textures.cityFacadeEmissive,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.4,
      metalness: 0.42,
    });
    const towerCount = 60;
    this.cityTowerInstanced = new THREE.InstancedMesh(towerGeo, this.cityMaterial, towerCount);
    this.cityTowerInstanced.frustumCulled = false;

    const crownGeo = new THREE.BoxGeometry(0.68, 0.14, 0.68);
    crownGeo.translate(0, 1.07, 0);
    this.cityCrownMaterial = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.65,
    });
    this.cityCrownInstanced = new THREE.InstancedMesh(crownGeo, this.cityCrownMaterial, towerCount);
    this.cityCrownInstanced.frustumCulled = false;

    const cityTintPalette = [0xe2e8f0, 0xcbd5e1, 0x94a3b8, 0xf1f5f9];
    for (let i = 0; i < towerCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const dist = 24 + (row % 3) * 10 + Math.random() * 6;
      const height = 18 + Math.random() * 46;
      const width = 9 + Math.random() * 8;
      const depth = 9 + Math.random() * 9;
      this.cityTransforms.push({
        x: side * dist,
        y: -0.05,
        z: 30 - (i / towerCount) * 340,
        sx: width,
        sy: height,
        sz: depth,
        ry: 0,
      });
      _color.setHex(cityTintPalette[i % cityTintPalette.length]);
      this.cityTowerInstanced.setColorAt(i, _color);
    }
    this.cityTowerInstanced.instanceColor!.needsUpdate = true;
    this.scene.add(this.cityTowerInstanced);
    this.scene.add(this.cityCrownInstanced);
    this.syncInstancedTransforms(this.cityTowerInstanced, this.cityTransforms);
    this.syncInstancedTransforms(this.cityCrownInstanced, this.cityTransforms);

    // Distant Sculpted 3D Mountain Range
    const mountainGeo = new THREE.ConeGeometry(1, 1, 6);
    mountainGeo.translate(0, 0.5, 0);
    this.mountainMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.92,
      metalness: 0.05,
      flatShading: true,
    });
    const mountainCount = 26;
    this.mountainInstanced = new THREE.InstancedMesh(mountainGeo, this.mountainMaterial, mountainCount);
    this.mountainInstanced.frustumCulled = false;
    for (let i = 0; i < mountainCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const w = 36 + Math.random() * 34;
      const h = 28 + Math.random() * 52;
      this.mountainTransforms.push({
        x: side * (78 + Math.random() * 54),
        y: -0.5,
        z: 40 - (i / mountainCount) * 360,
        sx: w,
        sy: h,
        sz: w * (0.9 + Math.random() * 0.4),
        ry: Math.random() * Math.PI,
      });
      const shade = 0.72 + Math.random() * 0.32;
      _color.setRGB(shade, shade, shade);
      this.mountainInstanced.setColorAt(i, _color);
    }
    this.mountainInstanced.instanceColor!.needsUpdate = true;
    this.scene.add(this.mountainInstanced);
    this.syncInstancedTransforms(this.mountainInstanced, this.mountainTransforms);

    // 5. Instanced Multi-Part Roadside Trees (Trunks + Lower Canopy + Upper Crown)
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.6, 8);
    trunkGeo.translate(0, 1.3, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.9,
      metalness: 0.02,
    });

    const canopyGeo = new THREE.ConeGeometry(1.9, 3.6, 8);
    canopyGeo.translate(0, 3.7, 0);
    const upperCanopyGeo = new THREE.ConeGeometry(1.35, 2.8, 8);
    upperCanopyGeo.translate(0, 5.2, 0);
    this.foliageMaterial = new THREE.MeshStandardMaterial({
      roughness: 0.85,
      metalness: 0.04,
      flatShading: true,
    });

    const treeCount = 52;
    this.treeTrunkInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    this.treeCanopyInstanced = new THREE.InstancedMesh(canopyGeo, this.foliageMaterial, treeCount);
    this.treeUpperCanopyInstanced = new THREE.InstancedMesh(upperCanopyGeo, this.foliageMaterial, treeCount);
    this.treeTrunkInstanced.frustumCulled = false;
    this.treeCanopyInstanced.frustumCulled = false;
    this.treeUpperCanopyInstanced.frustumCulled = false;

    const leafColors = [0x2f7a32, 0x3b8c3a, 0x26632a, 0x4b9943];
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const scale = 0.85 + Math.random() * 0.35;
      this.treeTransforms.push({
        x: side * (11.2 + Math.random() * 4.5),
        y: -0.04,
        z: 28 - (i / treeCount) * 330,
        sx: scale,
        sy: scale * (0.9 + Math.random() * 0.25),
        sz: scale,
        ry: Math.random() * Math.PI * 2,
      });
      _color.setHex(leafColors[i % leafColors.length]);
      this.treeCanopyInstanced.setColorAt(i, _color);
      _color.offsetHSL(0, 0, 0.05);
      this.treeUpperCanopyInstanced.setColorAt(i, _color);
    }
    this.treeCanopyInstanced.instanceColor!.needsUpdate = true;
    this.treeUpperCanopyInstanced.instanceColor!.needsUpdate = true;

    this.scene.add(this.treeTrunkInstanced);
    this.scene.add(this.treeCanopyInstanced);
    this.scene.add(this.treeUpperCanopyInstanced);
    this.syncTreeInstances();

    // 6. Instanced Highway Streetlamps
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 5.4, 8);
    poleGeo.translate(0, 2.7, 0);
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.75,
      roughness: 0.35,
    });
    const lampGeo = new THREE.BoxGeometry(0.85, 0.16, 0.36);
    lampGeo.translate(0, 5.42, 0);
    this.lampHeadMaterial = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde047,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });

    const lampCount = 28;
    this.lampPoleInstanced = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
    this.lampHeadInstanced = new THREE.InstancedMesh(lampGeo, this.lampHeadMaterial, lampCount);
    this.lampPoleInstanced.frustumCulled = false;
    this.lampHeadInstanced.frustumCulled = false;

    const glowGeo = new THREE.PlaneGeometry(7.2, 10.5);
    glowGeo.rotateX(-Math.PI / 2);
    this.lampGlowMaterial = new THREE.MeshBasicMaterial({
      map: this.textures.radialLightPool,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.lampGlowInstanced = new THREE.InstancedMesh(glowGeo, this.lampGlowMaterial, lampCount);
    this.lampGlowInstanced.frustumCulled = false;

    for (let i = 0; i < lampCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      this.lampTransforms.push({
        x: side * 8.6,
        y: 0,
        z: 20 - row * 24,
        sx: 1,
        sy: 1,
        sz: 1,
        ry: side < 0 ? 0 : Math.PI,
      });
    }
    this.scene.add(this.lampPoleInstanced);
    this.scene.add(this.lampHeadInstanced);
    this.scene.add(this.lampGlowInstanced);
    this.syncLampInstances();

    // 7. Overhead City Highway Gantries
    const gantryMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.7,
      roughness: 0.35,
    });
    const signMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      emissive: 0x10b981,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      [-8.7, 8.7].forEach((x) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 6.8, 0.48), gantryMat);
        pillar.position.set(x, 3.4, 0);
        g.add(pillar);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(17.9, 0.45, 0.45), gantryMat);
      beam.position.set(0, 6.6, 0);
      g.add(beam);

      const board = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 0.18), signMat);
      board.position.set(0, 6.65, 0.25);
      g.add(board);

      g.position.z = -55 - i * 85;
      this.gantries.push(g);
      this.scene.add(g);
    }

    // 8. Nitro Speed Streaks
    const streakGeo = new THREE.BoxGeometry(0.05, 0.05, 3.6);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.65,
    });
    const streakCount = 32;
    this.speedLinesInstanced = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    this.speedLinesInstanced.frustumCulled = false;
    this.speedLinesInstanced.visible = false;
    for (let i = 0; i < streakCount; i++) {
      this.speedLinesData.push({
        x: (Math.random() - 0.5) * 18,
        y: 0.8 + Math.random() * 4.5,
        z: -10 - Math.random() * 80,
        speed: 65 + Math.random() * 35,
      });
    }
    this.scene.add(this.speedLinesInstanced);

    // 9. Instanced 3D Rain Streaks (Mobile GPU Budgeted)
    const rainCount = this.isSoftwareGl ? 40 : this.isMobileGpu ? 72 : 120;
    const rainGeo = new THREE.BoxGeometry(0.025, 1.45, 0.025);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainInstanced = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    this.rainInstanced.frustumCulled = false;
    this.rainInstanced.visible = false;
    for (let i = 0; i < rainCount; i++) {
      this.rainData.push({
        x: (Math.random() - 0.5) * 26,
        y: Math.random() * 14,
        z: 8 - Math.random() * 68,
        vy: 24 + Math.random() * 10,
      });
    }
    this.scene.add(this.rainInstanced);

    // 10. Instanced Crash Spark Burst Pool
    const sparkCount = 24;
    const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.32);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    this.sparkInstanced.frustumCulled = false;
    this.sparkInstanced.visible = false;
    for (let i = 0; i < sparkCount; i++) {
      this.sparkParticles.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    this.scene.add(this.sparkInstanced);
  }

  private syncInstancedTransforms(mesh: THREE.InstancedMesh, list: PropTransform[]): void {
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      _dummy.position.set(t.x, t.y, t.z);
      _dummy.rotation.set(0, t.ry, 0);
      _dummy.scale.set(t.sx, t.sy, t.sz);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }

  private syncTreeInstances(): void {
    for (let i = 0; i < this.treeTransforms.length; i++) {
      const t = this.treeTransforms[i];
      _dummy.position.set(t.x, t.y, t.z);
      _dummy.rotation.set(0, t.ry, 0);
      _dummy.scale.set(t.sx, t.sy, t.sz);
      _dummy.updateMatrix();
      this.treeTrunkInstanced.setMatrixAt(i, _dummy.matrix);
      this.treeCanopyInstanced.setMatrixAt(i, _dummy.matrix);
      this.treeUpperCanopyInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.treeTrunkInstanced.instanceMatrix.needsUpdate = true;
    this.treeCanopyInstanced.instanceMatrix.needsUpdate = true;
    this.treeUpperCanopyInstanced.instanceMatrix.needsUpdate = true;
    this.treeTrunkInstanced.computeBoundingSphere();
    this.treeCanopyInstanced.computeBoundingSphere();
    this.treeUpperCanopyInstanced.computeBoundingSphere();
  }

  private syncLampInstances(): void {
    for (let i = 0; i < this.lampTransforms.length; i++) {
      const t = this.lampTransforms[i];
      _dummy.position.set(t.x, t.y, t.z);
      _dummy.rotation.set(0, t.ry, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      this.lampPoleInstanced.setMatrixAt(i, _dummy.matrix);

      // Offset lamp arm & road glow pool inward toward highway lanes
      const armOffset = t.x < 0 ? 0.45 : -0.45;
      _dummy.position.set(t.x + armOffset, t.y, t.z);
      _dummy.updateMatrix();
      this.lampHeadInstanced.setMatrixAt(i, _dummy.matrix);

      const poolOffset = t.x < 0 ? 2.6 : -2.6;
      _dummy.position.set(t.x + poolOffset, 0.025, t.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      this.lampGlowInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.lampPoleInstanced.instanceMatrix.needsUpdate = true;
    this.lampHeadInstanced.instanceMatrix.needsUpdate = true;
    this.lampGlowInstanced.instanceMatrix.needsUpdate = true;
    this.lampPoleInstanced.computeBoundingSphere();
    this.lampHeadInstanced.computeBoundingSphere();
    this.lampGlowInstanced.computeBoundingSphere();
  }

  private initDynamicPools(): void {
    for (let i = 0; i < 8; i++) {
      const coin = createGoldCoin();
      coin.group.position.set(LANE_CENTERS[i % 4], 0, -40 - i * 26);
      this.scene.add(coin.group);
      this.coins.push({
        group: coin.group,
        spinBody: coin.spinBody,
        x: coin.group.position.x,
        z: coin.group.position.z,
        active: true,
        phaseOffset: i * 0.7,
      });
    }
  }

  private applyLevelAtmosphere(level: LevelSpec): void {
    const tod: TimeOfDay = level.timeOfDay ?? (level.isNight ? 'night' : 'day');
    this.rainActive =
      this.weatherMode === 'rain' ? true : this.weatherMode === 'clear' ? false : Boolean(level.isRainy);

    this.textures.updateSkyGradient(level.skyTopColor, level.skyHorizonColor, tod);
    this.textures.updateGroundTheme(level.trackTheme);
    this.textures.updateRoadWeather(this.rainActive);

    // Wet glossy road reflections vs dry high-grip tarmac
    if (this.rainActive) {
      this.roadMaterial.roughness = 0.22;
      this.roadMaterial.clearcoat = this.isSoftwareGl ? 0.25 : 0.92;
      this.roadMaterial.clearcoatRoughness = 0.12;
      this.roadMaterial.envMapIntensity = 1.9;
    } else {
      this.roadMaterial.roughness = 0.78;
      this.roadMaterial.clearcoat = 0.08;
      this.roadMaterial.clearcoatRoughness = 0.45;
      this.roadMaterial.envMapIntensity = 0.8;
    }
    this.roadMaterial.needsUpdate = true;

    this.rainInstanced.visible = this.rainActive;

    const fogDensity = this.rainActive ? Math.max(level.fogDensity, 0.0052) : level.fogDensity;
    this.scene.background = new THREE.Color(level.fogColor);
    this.scene.fog = new THREE.FogExp2(level.fogColor, fogDensity);
    this.hemiLight.color.setHex(level.hemiSkyColor);
    this.hemiLight.groundColor.setHex(level.hemiGroundColor);
    this.hemiLight.intensity = level.hemiIntensity;
    this.keyLight.color.setHex(level.sunColor);
    this.keyLight.intensity = this.rainActive ? level.sunIntensity * 0.78 : level.sunIntensity;

    const sunMat = this.sunDisc.material as THREE.MeshBasicMaterial;
    const haloMat = this.sunHalo.material as THREE.MeshBasicMaterial;
    if (tod === 'sunrise') {
      this.sunDisc.position.set(-24, 24, -300);
      this.sunHalo.position.set(-24, 24, -302);
      sunMat.color.setHex(0xfef08a);
      haloMat.color.setHex(0xfdba74);
      haloMat.opacity = 0.62;
    } else if (tod === 'sunset') {
      this.sunDisc.position.set(22, 19, -300);
      this.sunHalo.position.set(22, 19, -302);
      sunMat.color.setHex(0xfdba74);
      haloMat.color.setHex(0xf97316);
      haloMat.opacity = 0.68;
    } else if (tod === 'night') {
      this.sunDisc.position.set(-26, 56, -300);
      this.sunHalo.position.set(-26, 56, -302);
      sunMat.color.setHex(0xe2e8f0);
      haloMat.color.setHex(0x60a5fa);
      haloMat.opacity = 0.22;
    } else {
      this.sunDisc.position.set(-22, 46, -300);
      this.sunHalo.position.set(-22, 46, -302);
      sunMat.color.setHex(0xfffbeb);
      haloMat.color.setHex(0xfef08a);
      haloMat.opacity = 0.36;
    }

    const showTrees = level.trackTheme === 'city' || level.trackTheme === 'coastal';
    this.treeTrunkInstanced.visible = showTrees;
    this.treeCanopyInstanced.visible = showTrees;
    this.treeUpperCanopyInstanced.visible = showTrees;
    this.cityCrownInstanced.visible = level.trackTheme !== 'desert';

    if (level.trackTheme === 'desert') {
      this.cityMaterial.color.setHex(0xc26d3a);
      this.cityMaterial.emissive.setHex(0x000000);
      this.cityMaterial.emissiveIntensity = 0;
      this.mountainMaterial.color.setHex(0x9a4927);
      this.curbMaterial.color.setHex(0x92400e);
      this.lampHeadMaterial.emissive.setHex(0xfbbf24);
      this.lampGlowMaterial.color.setHex(0xfbbf24);
    } else if (level.trackTheme === 'neonGrid') {
      this.cityMaterial.color.setHex(0x1e293b);
      this.cityMaterial.emissive.setHex(0x22d3ee);
      this.cityMaterial.emissiveIntensity = 1.45;
      this.cityCrownMaterial.emissive.setHex(0x22d3ee);
      this.cityCrownMaterial.emissiveIntensity = 1.6;
      this.mountainMaterial.color.setHex(0x0f172a);
      this.curbMaterial.color.setHex(0x0ea5e9);
      this.lampHeadMaterial.emissive.setHex(0x38bdf8);
      this.lampGlowMaterial.color.setHex(0x38bdf8);
    } else if (level.trackTheme === 'coastal') {
      this.cityMaterial.color.setHex(0xf1f5f9);
      this.cityMaterial.emissive.setHex(0xffffff);
      this.cityMaterial.emissiveIntensity = level.isNight ? 0.95 : 0.16;
      this.cityCrownMaterial.emissive.setHex(0x7dd3fc);
      this.cityCrownMaterial.emissiveIntensity = level.isNight ? 1.1 : 0.25;
      this.mountainMaterial.color.setHex(level.isNight ? 0x1e293b : 0x475569);
      this.foliageMaterial.color.setHex(0xbef264);
      this.curbMaterial.color.setHex(0x94a3b8);
      this.lampHeadMaterial.emissive.setHex(0x7dd3fc);
      this.lampGlowMaterial.color.setHex(0x7dd3fc);
    } else {
      this.cityMaterial.color.setHex(0xffffff);
      this.cityMaterial.emissive.setHex(0xffffff);
      this.cityMaterial.emissiveIntensity = level.isNight ? 1.08 : 0.2;
      this.cityCrownMaterial.emissive.setHex(0xfbbf24);
      this.cityCrownMaterial.emissiveIntensity = level.isNight ? 1.1 : 0.25;
      this.mountainMaterial.color.setHex(level.isNight ? 0x1e2538 : 0x4b5563);
      this.foliageMaterial.color.setHex(0xffffff);
      this.curbMaterial.color.setHex(0x64748b);
      this.lampHeadMaterial.emissive.setHex(0xfde047);
      this.lampGlowMaterial.color.setHex(0xfef08a);
    }

    const lightsActive = level.isNight || tod === 'sunset' || this.rainActive;
    this.lampHeadMaterial.emissiveIntensity = level.lampEmissiveIntensity;
    this.lampGlowInstanced.visible = lightsActive;
    this.lampGlowMaterial.opacity = level.isNight ? (this.rainActive ? 0.44 : 0.34) : 0.18;
    this.playerRig.setHeadlightsActive(lightsActive);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pagehide', this.handlePageSave);
    document.addEventListener('visibilitychange', this.handleVisibilitySave);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handlePageSave = (): void => {
    this.checkpointRunProgress();
  };

  private handleVisibilitySave = (): void => {
    if (document.visibilityState === 'hidden') {
      this.checkpointRunProgress();
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (this.phase === 'playing') {
        e.preventDefault();
      }
    }
    if (e.code === 'KeyC' && !e.repeat) {
      this.cycleCamera();
    }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.webglLost = true;
    this.emitTelemetry();
  };

  private handleContextRestored = (): void => {
    this.webglLost = false;
    this.emitTelemetry();
  };

  private resolveLevel(levelId: number): LevelSpec {
    if (levelId === 0) return ENDLESS_LEVEL;
    if (levelId === -1) return EXTREME_LEVEL;
    return RACING_LEVELS.find((l) => l.id === levelId) || RACING_LEVELS[0];
  }

  // Public API
  public startRace(levelId: number, carId: CarModelId, livery: CarLivery): void {
    this.audio.unlock();
    this.audio.playStartCue();

    const foundLevel = this.resolveLevel(levelId);
    this.activeLevel = foundLevel;
    this.applyLevelAtmosphere(foundLevel);

    if (carId !== this.carModelId) {
      this.setCarModel(carId);
    }
    this.setLivery(livery);
    this.clearDynamicEntities();

    this.phase = 'playing';
    this.playerX = 1.8;
    this.lateralVel = 0;
    this.forwardSpeed = foundLevel.id === -1 ? 35 : 28; // rolling start
    this.nitro = 100;
    this.padBoostTimer = 0;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.score = 0;
    this.distanceM = 0;
    this.raceElapsedSec = 0;
    this.speedRampKmh = 0;
    this.runCoins = 0;
    this.distanceCoins = 0;
    this.bonusCoins = 0;
    this.nextCoinMilestoneM = 100;
    this.challengeBonuses = [];
    this.achievedChallenges.clear();
    this.tookDamage = false;
    this.maxShields = foundLevel.maxShields ?? 3;
    this.shields = this.maxShields;
    this.combo = 1;
    this.comboTimer = 0;
    this.nearMisses = 0;
    this.topSpeedKmh = Math.round(this.forwardSpeed * 3.6);
    this.runBaselineBestScore = this.progress.bestScore;
    this.runBaselineBestDistance = this.progress.bestDistanceM;
    this.isNewBest = false;
    this.isNewDistanceRecord = false;
    this.scoreRecordCelebrated = false;
    this.distRecordCelebrated = false;
    this.leaderboardRank = null;
    this.checkpointedDistM = 0;
    this.recordBannerText = null;
    this.recordBannerTimer = 0;
    this.eventText = foundLevel.name;
    this.eventAccent = 'cyan';
    this.eventTimer = 1.8;
    this.spawnTimer = 0.7;
    this.padSpawnTimer = 5.0;
    this.barrierSpawnTimer = foundLevel.barrierInterval > 0 ? foundLevel.barrierInterval * 0.85 : 6.5;
    this.coneSpawnTimer = foundLevel.coneInterval > 0 ? foundLevel.coneInterval * 0.7 : 5.0;
    this.chicaneSpawnTimer = foundLevel.chicaneInterval > 0 ? foundLevel.chicaneInterval : 8.0;

    this.playerRig.root.position.set(this.playerX, 0, 0);
    this.playerRig.root.visible = true;
    this.emitTelemetry();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.checkpointRunProgress();
    this.phase = 'paused';
    this.audio.updateEngine(0, false, false);
    this.emitTelemetry();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.phase = 'playing';
    this.clock.getDelta();
    this.emitTelemetry();
  }

  public returnToMenu(): void {
    this.checkpointRunProgress();
    this.phase = 'menu';
    this.clearDynamicEntities();
    this.playerX = 1.8;
    this.forwardSpeed = 30;
    this.playerRig.root.visible = true;
    this.audio.updateEngine(0, false, false);
    this.emitTelemetry();
  }

  public previewLevel(levelId: number): void {
    const found = this.resolveLevel(levelId);
    this.activeLevel = found;
    this.applyLevelAtmosphere(found);
    this.emitTelemetry();
  }

  public setCarModel(carId: CarModelId): void {
    this.carModelId = carId;
    this.progress.selectedCar = carId;
    saveProgress(this.progress);

    const prevPos = this.playerRig.root.position.clone();
    this.scene.remove(this.playerRig.root);
    this.playerRig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });

    this.playerRig = createPlayerCar(carId, this.livery, this.textures, this.isSoftwareGl);
    this.playerRig.root.position.copy(prevPos);
    this.playerRig.setHeadlightsActive(this.activeLevel.isNight);
    this.scene.add(this.playerRig.root);
  }

  public setLivery(livery: CarLivery): void {
    this.livery = livery;
    this.progress.selectedLivery = livery;
    saveProgress(this.progress);
    this.playerRig.setLivery(livery);
  }

  public unlockCar(carId: CarModelId): boolean {
    const spec = CAR_SPECS[carId];
    if (this.progress.unlockedCars.includes(carId)) {
      this.setCarModel(carId);
      return true;
    }
    if (this.progress.coins >= spec.costCoins) {
      this.progress.coins -= spec.costCoins;
      this.progress.unlockedCars.push(carId);
      this.progress.selectedCar = carId;
      saveProgress(this.progress);
      this.setCarModel(carId);
      this.emitTelemetry();
      return true;
    }
    return false;
  }

  public getProgress(): SavedProgress {
    return { ...this.progress };
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
  }

  public cycleCamera(): CameraPreset {
    const order: CameraPreset[] = ['chase', 'hood', 'cinematic'];
    const next = order[(order.indexOf(this.cameraPreset) + 1) % order.length];
    this.cameraPreset = next;
    return next;
  }

  public setMuted(mute: boolean): void {
    this.audio.setMuted(mute);
  }

  public setWeatherMode(mode: WeatherMode): void {
    this.weatherMode = mode;
    this.applyLevelAtmosphere(this.activeLevel);
    this.emitTelemetry();
  }

  public setTouchInput(partial: Partial<TouchControlState>): void {
    this.touch = { ...this.touch, ...partial };
  }

  private clearDynamicEntities(): void {
    this.traffic.forEach((t) => this.scene.remove(t.group));
    this.traffic = [];
    this.pads.forEach((p) => this.scene.remove(p.group));
    this.pads = [];
    this.barriers.forEach((b) => this.scene.remove(b.group));
    this.barriers = [];
    this.coins.forEach((c, idx) => {
      c.active = true;
      c.group.visible = true;
      c.x = LANE_CENTERS[idx % 4];
      c.z = -45 - idx * 28;
      c.group.position.set(c.x, 0, c.z);
    });
  }

  private triggerEvent(text: string, accent: 'amber' | 'cyan' | 'red', duration = 1.4): void {
    this.eventText = text;
    this.eventAccent = accent;
    this.eventTimer = duration;
  }

  private grantChallengeBonus(key: string, label: string, coins: number): void {
    if (this.achievedChallenges.has(key)) return;
    this.achievedChallenges.add(key);
    this.bonusCoins += coins;
    this.progress.coins += coins;
    this.challengeBonuses.push(`${label} +${coins}c`);
    saveProgress(this.progress);
    this.audio.playOrbPickup(7);
    this.triggerEvent(`Challenge: ${label} (+${coins} Coins)`, 'cyan', 1.7);
  }

  private checkpointRunProgress(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distanceM);
    if (finalScore > this.progress.bestScore) {
      this.isNewBest = true;
      this.progress.bestScore = finalScore;
    }
    if (finalDist > this.progress.bestDistanceM) {
      this.isNewDistanceRecord = true;
      this.progress.bestDistanceM = finalDist;
    }
    if (finalDist > this.checkpointedDistM) {
      this.progress.totalDistanceM += finalDist - this.checkpointedDistM;
      this.checkpointedDistM = finalDist;
    }
    saveProgress(this.progress);
  }

  private recordLeaderboardRun(levelBonusCoins: number): void {
    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distanceM);

    if (finalScore > this.progress.bestScore) {
      this.isNewBest = true;
      this.progress.bestScore = finalScore;
    }
    if (finalDist > this.progress.bestDistanceM) {
      this.isNewDistanceRecord = true;
      this.progress.bestDistanceM = finalDist;
    }
    if (finalDist > this.checkpointedDistM) {
      this.progress.totalDistanceM += finalDist - this.checkpointedDistM;
      this.checkpointedDistM = finalDist;
    }
    this.progress.totalRaces += 1;

    if (finalScore > 0) {
      const entry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        score: finalScore,
        distanceM: finalDist,
        modeName: this.activeLevel.name,
        carName: CAR_SPECS[this.carModelId].name,
        topSpeedKmh: Math.round(this.topSpeedKmh),
        coinsEarned: this.runCoins + this.distanceCoins + this.bonusCoins + levelBonusCoins,
        timestamp: Date.now(),
      };
      const nextBoard = [...this.progress.leaderboard, entry]
        .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.distanceM - a.distanceM))
        .slice(0, 10);
      this.progress.leaderboard = nextBoard;
      const idx = nextBoard.findIndex((item) => item.id === entry.id);
      this.leaderboardRank = idx >= 0 ? idx + 1 : null;
    }

    saveProgress(this.progress);
  }

  private completeLevel(): void {
    this.phase = 'levelComplete';
    this.audio.updateEngine(0, false, false);
    this.audio.playStartCue();

    if (!this.tookDamage) {
      this.grantChallengeBonus('clean_finish', 'Flawless Run', 25);
    }
    if (this.activeLevel.id >= 10) {
      this.grantChallengeBonus('pro_tier', 'Pro Tier Clear', 25);
    }

    const reward = this.activeLevel.rewardCoins;
    this.progress.coins += reward;
    if (this.activeLevel.id >= this.progress.highestUnlockedLevel && this.activeLevel.id < MAX_LEVEL) {
      this.progress.highestUnlockedLevel = this.activeLevel.id + 1;
    }

    this.recordLeaderboardRun(reward);
    if (this.isNewBest || this.isNewDistanceRecord) {
      this.audio.playRecordFanfare();
    }
    this.emitTelemetry();
  }

  private finishGameOver(): void {
    this.phase = 'gameover';
    this.audio.updateEngine(0, false, false);

    this.recordLeaderboardRun(0);
    if (this.isNewBest || this.isNewDistanceRecord) {
      this.audio.playRecordFanfare();
    }
    this.emitTelemetry();
  }

  private spawnTraffic(): void {
    const baseCap = this.activeLevel.id === -1 ? 14 : 9 + Math.floor(Math.max(0, this.activeLevel.id) / 3);
    const maxTraffic = Math.min(14, baseCap);
    if (this.traffic.length >= maxTraffic) return;
    const lane = Math.floor(Math.random() * 4);
    const spawnZ = -215 - Math.random() * 35;

    // Leave at least one adjacent lane clear at the same spawn depth
    let occupiedAtDepth = 0;
    for (const existing of this.traffic) {
      if (Math.abs(existing.z - spawnZ) < 22) {
        if (existing.lane === lane) return;
        occupiedAtDepth++;
      }
    }
    if (occupiedAtDepth >= 3) return;

    const roll = Math.random();
    const kind: TrafficKind = roll < 0.46 ? 'sedan' : roll < 0.8 ? 'suv' : 'truck';
    const colorHex = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
    const built = createTrafficVehicle(kind, colorHex, this.textures);
    const x = LANE_CENTERS[lane];
    built.group.position.set(x, 0, spawnZ);
    this.scene.add(built.group);

    const rampBoostMs = (this.speedRampKmh * 0.25) / 3.6;
    const minSpd = this.activeLevel.trafficSpeedMin + rampBoostMs;
    const maxSpd = this.activeLevel.trafficSpeedMax + rampBoostMs;
    const laneSpeed =
      kind === 'truck'
        ? minSpd - 2
        : minSpd + ((3 - lane) / 3) * (maxSpd - minSpd) + Math.random() * 3;

    this.traffic.push({
      group: built.group,
      lane,
      targetLane: lane,
      x,
      z: spawnZ,
      speed: laneSpeed,
      halfWidth: built.halfWidth,
      halfLength: built.halfLength,
      nearMissed: false,
      hitCooldown: 0,
      canShiftLane: kind !== 'truck' && Math.random() < this.activeLevel.laneChangeChance,
      hasShifted: false,
    });
  }

  private spawnBoostPad(): void {
    if (this.pads.length >= 2) return;
    const lane = Math.floor(Math.random() * 4);
    const x = LANE_CENTERS[lane];
    const z = -225;
    const group = createBoostPad(this.textures);
    group.position.set(x, 0, z);
    this.scene.add(group);
    this.pads.push({ group, x, z, triggered: false });
  }

  private isSliceSafeForLane(lane: number, z: number): boolean {
    const x = LANE_CENTERS[lane];
    for (const t of this.traffic) {
      if (Math.abs(t.x - x) < 2.1 && Math.abs(t.z - z) < 20) return false;
    }
    let blockedNearZ = 0;
    for (const b of this.barriers) {
      if (Math.abs(b.z - z) < 18) {
        if (Math.abs(b.x - x) < 2.0) return false;
        blockedNearZ++;
      }
    }
    return blockedNearZ < 2;
  }

  private spawnBarrier(): void {
    if (this.barriers.length >= 6) return;
    const lane = Math.floor(Math.random() * 4);
    const z = -230;
    if (!this.isSliceSafeForLane(lane, z)) return;
    const x = LANE_CENTERS[lane];
    const group = createHazardBarrier(this.textures);
    group.position.set(x, 0, z);
    this.scene.add(group);
    this.barriers.push({ group, x, z, halfWidth: 1.35, hitCooldown: 0 });
  }

  private spawnCones(): void {
    if (this.barriers.length >= 6) return;
    const lane = Math.floor(Math.random() * 4);
    const z = -228;
    if (!this.isSliceSafeForLane(lane, z)) return;
    const x = LANE_CENTERS[lane];
    const group = createTrafficConeCluster(this.textures);
    group.position.set(x, 0, z);
    this.scene.add(group);
    this.barriers.push({ group, x, z, halfWidth: 1.15, hitCooldown: 0 });
  }

  private spawnChicane(): void {
    if (this.barriers.length >= 5) return;
    const z = -235;
    // Place two concrete dividers on non-adjacent or edge lanes, always keeping 2 lanes open
    const patterns = [
      [0, 2],
      [1, 3],
      [0, 3],
    ];
    const chosen = patterns[Math.floor(Math.random() * patterns.length)];
    for (const lane of chosen) {
      if (!this.isSliceSafeForLane(lane, z)) continue;
      const x = LANE_CENTERS[lane];
      const group = createConcreteDivider(this.textures);
      group.position.set(x, 0, z);
      this.scene.add(group);
      this.barriers.push({ group, x, z, halfWidth: 1.4, hitCooldown: 0 });
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updateStep(dt, elapsed);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateStep(dt: number, elapsed: number): void {
    if (this.phase === 'paused' || this.phase === 'gameover' || this.phase === 'levelComplete') {
      return;
    }

    const isPlaying = this.phase === 'playing';
    const carSpec = CAR_SPECS[this.carModelId];

    const steerInput =
      isPlaying
        ? (this.keys['ArrowRight'] || this.keys['KeyD'] || this.touch.right ? 1 : 0) -
          (this.keys['ArrowLeft'] || this.keys['KeyA'] || this.touch.left ? 1 : 0)
        : 0;
    const accelPressed = isPlaying && (this.keys['ArrowUp'] || this.keys['KeyW'] || this.touch.accelerate);
    const brakePressed = isPlaying && (this.keys['ArrowDown'] || this.keys['KeyS'] || this.touch.brake);
    const wantBoost =
      isPlaying &&
      (this.keys['Space'] || this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touch.boost);

    if (this.padBoostTimer > 0) this.padBoostTimer = Math.max(0, this.padBoostTimer - dt);
    const canNitro = wantBoost && this.nitro > 4;
    const isBoosting = canNitro || this.padBoostTimer > 0;

    if (canNitro) {
      this.nitro = Math.max(0, this.nitro - dt * 26);
    } else if (isPlaying) {
      this.nitro = Math.min(100, this.nitro + dt * 5);
    }

    if (isPlaying) {
      this.raceElapsedSec += dt;
      const rampRate = this.activeLevel.speedRampRate ?? 0.65;
      const maxRamp = this.activeLevel.id <= 0 ? 115 : 55;
      this.speedRampKmh = Math.min(maxRamp, this.raceElapsedSec * rampRate);
    }

    // Target forward speed in m/s based on car stats, progressive speed ramp, and Gas / Brake / Nitro
    const maxNormalMs = (carSpec.maxSpeedKmh + (isPlaying ? this.speedRampKmh : 0)) / 3.6;
    const maxBoostMs = maxNormalMs + 18;
    const cruiseMs = (carSpec.maxSpeedKmh * 0.58 + (isPlaying ? this.speedRampKmh * 0.85 : 0)) / 3.6;
    let targetSpeed = 30; // menu showcase cruise

    if (isPlaying) {
      if (brakePressed) {
        targetSpeed = 12; // ~43 km/h firm brake
      } else if (isBoosting) {
        targetSpeed = maxBoostMs;
      } else if (accelPressed) {
        targetSpeed = maxNormalMs;
      } else {
        targetSpeed = cruiseMs;
      }
    }

    const accelFactor = 0.7 + carSpec.accelRate * 0.12;
    const lambda = brakePressed ? 6.0 : isBoosting ? 4.8 * accelFactor : accelPressed ? 2.4 * accelFactor : 1.15;
    this.forwardSpeed = THREE.MathUtils.damp(this.forwardSpeed, targetSpeed, lambda, dt);

    // Steering physics scaled by car handling rating
    if (!isPlaying) {
      const targetMenuX = Math.sin(elapsed * 0.42) * 3.2;
      this.playerX = THREE.MathUtils.damp(this.playerX, targetMenuX, 2.2, dt);
      this.lateralVel = (targetMenuX - this.playerX) * 2.5;
    } else {
      const steerMaxSpeed = 10.5 + carSpec.handling * 0.55;
      const targetLatVel = steerInput * steerMaxSpeed;
      this.lateralVel = THREE.MathUtils.damp(this.lateralVel, targetLatVel, 12, dt);
      this.playerX += this.lateralVel * dt;

      if (this.playerX < -ROAD_HALF_LIMIT) {
        this.playerX = -ROAD_HALF_LIMIT;
        this.lateralVel = Math.max(0, this.lateralVel * -0.2);
      } else if (this.playerX > ROAD_HALF_LIMIT) {
        this.playerX = ROAD_HALF_LIMIT;
        this.lateralVel = Math.min(0, this.lateralVel * -0.2);
      }
    }

    // Car chassis animation
    this.playerRig.root.position.x = this.playerX;
    this.playerRig.root.rotation.y = THREE.MathUtils.damp(
      this.playerRig.root.rotation.y,
      -this.lateralVel * 0.016,
      10,
      dt
    );
    this.playerRig.chassisGroup.rotation.z = THREE.MathUtils.damp(
      this.playerRig.chassisGroup.rotation.z,
      -this.lateralVel * 0.011,
      10,
      dt
    );
    const targetPitch = brakePressed ? -0.032 : isBoosting || accelPressed ? 0.022 : 0;
    this.playerRig.chassisGroup.rotation.x = THREE.MathUtils.damp(
      this.playerRig.chassisGroup.rotation.x,
      targetPitch,
      8,
      dt
    );

    // Wheels
    const wheelSpinDelta = (this.forwardSpeed / 0.36) * dt;
    this.playerRig.wheelSpinGroups.forEach((wg) => {
      wg.rotation.x -= wheelSpinDelta;
    });
    const steerAngle = THREE.MathUtils.clamp(-this.lateralVel * 0.024, -0.34, 0.34);
    this.playerRig.frontSteerPivots.forEach((sp) => {
      sp.rotation.y = steerAngle;
    });

    this.playerRig.brakeLightMaterial.emissiveIntensity = brakePressed ? 4.8 : 1.8;
    this.playerRig.flameLeft.visible = isBoosting;
    this.playerRig.flameRight.visible = isBoosting;
    this.playerRig.flameCoreLeft.visible = isBoosting;
    this.playerRig.flameCoreRight.visible = isBoosting;
    if (isBoosting) {
      const flicker = 0.85 + Math.sin(elapsed * 55) * 0.28;
      this.playerRig.flameLeft.scale.set(1, 1, flicker);
      this.playerRig.flameRight.scale.set(1, 1, flicker * 0.96);
      this.playerRig.flameCoreLeft.scale.set(1, 1, flicker * 1.06);
      this.playerRig.flameCoreRight.scale.set(1, 1, flicker);
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.playerRig.root.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.playerRig.root.visible = true;
    }

    // Scroll textures seamlessly
    this.textures.asphaltAlbedo.offset.y -= (this.forwardSpeed * dt) / 30;
    this.textures.asphaltRoughness.offset.y -= (this.forwardSpeed * dt) / (420 / 18);
    this.textures.parkGrassAlbedo.offset.y -= (this.forwardSpeed * dt) / (520 / 32);

    // Scroll instanced city towers, crowns, mountains, trees, streetlamps, gantries
    const worldAdvance = this.forwardSpeed * dt;
    for (let i = 0; i < this.cityTransforms.length; i++) {
      this.cityTransforms[i].z += worldAdvance;
      if (this.cityTransforms[i].z > 35) {
        this.cityTransforms[i].z -= 340;
      }
    }
    this.syncInstancedTransforms(this.cityTowerInstanced, this.cityTransforms);
    if (this.cityCrownInstanced.visible) {
      this.syncInstancedTransforms(this.cityCrownInstanced, this.cityTransforms);
    }

    for (let i = 0; i < this.mountainTransforms.length; i++) {
      this.mountainTransforms[i].z += worldAdvance * 0.45;
      if (this.mountainTransforms[i].z > 55) {
        this.mountainTransforms[i].z -= 360;
      }
    }
    this.syncInstancedTransforms(this.mountainInstanced, this.mountainTransforms);

    for (let i = 0; i < this.treeTransforms.length; i++) {
      this.treeTransforms[i].z += worldAdvance;
      if (this.treeTransforms[i].z > 30) {
        this.treeTransforms[i].z -= 330;
      }
    }
    this.syncTreeInstances();

    for (let i = 0; i < this.lampTransforms.length; i++) {
      this.lampTransforms[i].z += worldAdvance;
      if (this.lampTransforms[i].z > 25) {
        this.lampTransforms[i].z -= 336;
      }
    }
    this.syncLampInstances();

    for (const g of this.gantries) {
      g.position.z += worldAdvance;
      if (g.position.z > 25) {
        g.position.z -= 340;
      }
    }

    this.speedLinesInstanced.visible = isBoosting && isPlaying;
    if (this.speedLinesInstanced.visible) {
      for (let i = 0; i < this.speedLinesData.length; i++) {
        const s = this.speedLinesData[i];
        s.z += (this.forwardSpeed + s.speed) * dt;
        if (s.z > 12) {
          s.z = -90 - Math.random() * 40;
          s.x = (Math.random() - 0.5) * 18;
          s.y = 0.8 + Math.random() * 4.5;
        }
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        this.speedLinesInstanced.setMatrixAt(i, _dummy.matrix);
      }
      this.speedLinesInstanced.instanceMatrix.needsUpdate = true;
    }

    // Rain Streak Particle Animation
    if (this.rainInstanced.visible) {
      for (let i = 0; i < this.rainData.length; i++) {
        const r = this.rainData[i];
        r.y -= r.vy * dt;
        r.z += worldAdvance * 0.65;
        if (r.y < 0 || r.z > 14) {
          r.y = 11 + Math.random() * 5;
          r.z = 8 - Math.random() * 68;
          r.x = this.playerX + (Math.random() - 0.5) * 24;
        }
        _dummy.position.set(r.x, r.y, r.z);
        _dummy.rotation.set(0.24, 0, -0.06);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        this.rainInstanced.setMatrixAt(i, _dummy.matrix);
      }
      this.rainInstanced.instanceMatrix.needsUpdate = true;
    }

    // Crash Spark Burst Animation
    if (this.sparkInstanced.visible) {
      let anyAlive = false;
      for (let i = 0; i < this.sparkParticles.length; i++) {
        const sp = this.sparkParticles[i];
        if (sp.life > 0) {
          anyAlive = true;
          sp.life = Math.max(0, sp.life - dt);
          sp.vy -= 18 * dt;
          sp.x += sp.vx * dt;
          sp.y = Math.max(0.06, sp.y + sp.vy * dt);
          sp.z += sp.vz * dt;
          const sc = sp.life / 0.55;
          _dummy.position.set(sp.x, sp.y, sp.z);
          _dummy.rotation.set(sp.vy * 0.08, Math.atan2(sp.vx, sp.vz), 0);
          _dummy.scale.set(sc, sc, sc * 1.4);
        } else {
          _dummy.position.set(0, -20, 0);
          _dummy.scale.set(0.01, 0.01, 0.01);
        }
        _dummy.updateMatrix();
        this.sparkInstanced.setMatrixAt(i, _dummy.matrix);
      }
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
      if (!anyAlive) this.sparkInstanced.visible = false;
    }

    // Gameplay Updates
    if (isPlaying) {
      const distDelta = this.forwardSpeed * dt;
      this.distanceM += distDelta;
      const speedKmh = this.forwardSpeed * 3.6;
      if (speedKmh > this.topSpeedKmh) this.topSpeedKmh = speedKmh;

      const modeMult = this.activeLevel.scoreMultiplier ?? 1;
      this.score += distDelta * 1.8 * modeMult * this.combo * (isBoosting ? 1.5 : 1);

      // Award coins for distance travelled (every 100 m)
      const coinPer100m = this.activeLevel.distanceCoinRate ?? 2;
      while (this.distanceM >= this.nextCoinMilestoneM) {
        this.distanceCoins += coinPer100m;
        this.progress.coins += coinPer100m;
        if (this.nextCoinMilestoneM % 500 === 0) {
          this.triggerEvent(`${this.nextCoinMilestoneM.toLocaleString()}m Milestone · +${coinPer100m}c`, 'amber', 1.3);
        }
        this.nextCoinMilestoneM += 100;
        saveProgress(this.progress);
      }

      // Challenge Bonus Milestones
      if (this.nearMisses >= 5) {
        this.grantChallengeBonus('weave5', '5 Near Misses', 15);
      }
      if (this.nearMisses >= 15) {
        this.grantChallengeBonus('weave15', '15 Traffic Weaves', 40);
      }
      if (speedKmh >= 290) {
        this.grantChallengeBonus('speed290', '290+ km/h Velocity', 20);
      }
      if (this.distanceM >= 2500) {
        this.grantChallengeBonus('dist2500', '2.5 km Endurance', 30);
      }
      if (this.distanceM >= 5000) {
        this.grantChallengeBonus('dist5000', '5.0 km Marathon', 60);
      }
      if (this.activeLevel.id === -1 && this.distanceM >= 1500) {
        this.grantChallengeBonus('extreme1500', 'Extreme Survivor', 50);
      }
      if (this.activeLevel.id === -1 && this.distanceM >= 3000) {
        this.grantChallengeBonus('extreme3000', 'Extreme Champion', 100);
      }

      // Live Personal Record-Breaking Detection
      const intScore = Math.floor(this.score);
      const intDist = Math.floor(this.distanceM);
      if (intScore > this.progress.bestScore) {
        this.isNewBest = true;
        this.progress.bestScore = intScore;
      }
      if (intDist > this.progress.bestDistanceM) {
        this.isNewDistanceRecord = true;
        this.progress.bestDistanceM = intDist;
      }

      if (this.runBaselineBestScore > 0 && !this.scoreRecordCelebrated && intScore > this.runBaselineBestScore) {
        this.scoreRecordCelebrated = true;
        this.recordBannerText = 'NEW HIGH SCORE RECORD!';
        this.recordBannerTimer = 2.6;
        this.audio.playRecordFanfare();
        saveProgress(this.progress);
      } else if (
        this.runBaselineBestDistance > 0 &&
        !this.distRecordCelebrated &&
        intDist > this.runBaselineBestDistance
      ) {
        this.distRecordCelebrated = true;
        this.recordBannerText = 'NEW DISTANCE RECORD!';
        this.recordBannerTimer = 2.6;
        this.audio.playRecordFanfare();
        saveProgress(this.progress);
      }

      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - dt * 0.24);
        if (this.comboTimer === 0) this.combo = 1;
      }

      if (this.eventTimer > 0) {
        this.eventTimer = Math.max(0, this.eventTimer - dt);
        if (this.eventTimer === 0) {
          this.eventText = null;
          this.eventAccent = null;
        }
      }

      if (this.recordBannerTimer > 0) {
        this.recordBannerTimer = Math.max(0, this.recordBannerTimer - dt);
        if (this.recordBannerTimer === 0) {
          this.recordBannerText = null;
        }
      }

      // Check Level Target Completion
      if (this.activeLevel.targetDistanceM > 0 && this.distanceM >= this.activeLevel.targetDistanceM) {
        this.completeLevel();
        return;
      }

      // Spawn Traffic, Boost Pads, Barriers, Cones, and Chicane Dividers
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.activeLevel.trafficDensity * (0.72 + Math.random() * 0.55);
        this.spawnTraffic();
      }

      this.padSpawnTimer -= dt;
      if (this.padSpawnTimer <= 0) {
        this.padSpawnTimer = 6.5 + Math.random() * 4.5;
        this.spawnBoostPad();
      }

      if (this.activeLevel.barrierInterval > 0) {
        this.barrierSpawnTimer -= dt;
        if (this.barrierSpawnTimer <= 0) {
          this.barrierSpawnTimer = this.activeLevel.barrierInterval * (0.82 + Math.random() * 0.36);
          this.spawnBarrier();
        }
      }

      if (this.activeLevel.coneInterval > 0) {
        this.coneSpawnTimer -= dt;
        if (this.coneSpawnTimer <= 0) {
          this.coneSpawnTimer = this.activeLevel.coneInterval * (0.8 + Math.random() * 0.4);
          this.spawnCones();
        }
      }

      if (this.activeLevel.chicaneInterval > 0) {
        this.chicaneSpawnTimer -= dt;
        if (this.chicaneSpawnTimer <= 0) {
          this.chicaneSpawnTimer = this.activeLevel.chicaneInterval * (0.85 + Math.random() * 0.3);
          this.spawnChicane();
        }
      }

      // Update Gold Coins
      for (let i = 0; i < this.coins.length; i++) {
        const coin = this.coins[i];
        coin.z += worldAdvance;
        coin.spinBody.rotation.y += dt * 3.2;
        coin.spinBody.position.y = 0.92 + Math.sin(elapsed * 3.6 + coin.phaseOffset) * 0.14;

        if (coin.active && Math.abs(coin.z) < 2.3 && Math.abs(coin.x - this.playerX) < 1.65) {
          coin.active = false;
          coin.group.visible = false;
          this.runCoins += 1;
          this.progress.coins += 1;
          saveProgress(this.progress);
          this.nitro = Math.min(100, this.nitro + 12);
          this.combo = Math.min(8, this.combo + 1);
          this.comboTimer = 1.0;
          this.score += 120 * this.combo;
          this.audio.playOrbPickup(this.combo);
          this.triggerEvent(`+1 Coin · ${120 * this.combo} pts`, 'amber', 1.0);
        }

        if (coin.z > 22) {
          coin.z = -195 - Math.random() * 55;
          coin.x = LANE_CENTERS[Math.floor(Math.random() * 4)];
          coin.active = true;
          coin.group.visible = true;
        }
        coin.group.position.set(coin.x, 0, coin.z);
      }

      // Update Boost Pads
      for (let i = this.pads.length - 1; i >= 0; i--) {
        const pad = this.pads[i];
        pad.z += worldAdvance;
        pad.group.position.z = pad.z;

        if (!pad.triggered && Math.abs(pad.z) < 2.8 && Math.abs(pad.x - this.playerX) < 1.7) {
          pad.triggered = true;
          this.padBoostTimer = 1.6;
          this.nitro = Math.min(100, this.nitro + 25);
          this.score += 300 * this.combo;
          this.audio.playBoostPad();
          this.triggerEvent(`Turbo Pad +${300 * this.combo}`, 'cyan', 1.2);
        }

        if (pad.z > 22) {
          this.scene.remove(pad.group);
          this.pads.splice(i, 1);
        }
      }

      // Update Hazard Barriers
      for (let i = this.barriers.length - 1; i >= 0; i--) {
        const bar = this.barriers[i];
        bar.z += worldAdvance;
        bar.group.position.z = bar.z;
        if (bar.hitCooldown > 0) bar.hitCooldown -= dt;

        if (
          bar.hitCooldown <= 0 &&
          this.invulnTimer <= 0 &&
          Math.abs(bar.z) < 2.1 &&
          Math.abs(bar.x - this.playerX) < bar.halfWidth + 0.4
        ) {
          bar.hitCooldown = 1.0;
          this.handleImpact();
          if ((this.phase as GamePhase) === 'gameover') return;
        }

        if (bar.z > 22) {
          this.scene.remove(bar.group);
          this.barriers.splice(i, 1);
        }
      }

      // Update Traffic Vehicles (with smooth lane-weaving AI in higher levels)
      for (let i = this.traffic.length - 1; i >= 0; i--) {
        const t = this.traffic[i];
        const relZSpeed = this.forwardSpeed - t.speed;
        t.z += relZSpeed * dt;

        if (t.canShiftLane && !t.hasShifted && t.z > -105 && t.z < -48) {
          t.hasShifted = true;
          const dir = t.lane === 0 ? 1 : t.lane === 3 ? -1 : Math.random() < 0.5 ? -1 : 1;
          const nextLane = t.lane + dir;
          let laneClear = true;
          for (const other of this.traffic) {
            if (other !== t && other.targetLane === nextLane && Math.abs(other.z - t.z) < 20) {
              laneClear = false;
              break;
            }
          }
          if (laneClear) {
            t.targetLane = nextLane;
          }
        }

        const prevX = t.x;
        t.x = THREE.MathUtils.damp(t.x, LANE_CENTERS[t.targetLane], 3.2, dt);
        t.group.position.set(t.x, 0, t.z);
        t.group.rotation.y = THREE.MathUtils.clamp((prevX - t.x) * 2.2, -0.22, 0.22);
        if (t.hitCooldown > 0) t.hitCooldown -= dt;

        const dz = Math.abs(t.z);
        const dx = Math.abs(t.x - this.playerX);

        if (
          t.hitCooldown <= 0 &&
          this.invulnTimer <= 0 &&
          dz < t.halfLength + 1.85 &&
          dx < t.halfWidth + 0.82
        ) {
          t.hitCooldown = 1.2;
          t.z -= 4.5;
          this.handleImpact();
          if ((this.phase as GamePhase) === 'gameover') return;
        } else if (
          !t.nearMissed &&
          t.z > 0.5 &&
          t.z < 4.5 &&
          dx >= t.halfWidth + 0.82 &&
          dx < t.halfWidth + 1.95 &&
          this.forwardSpeed > 36
        ) {
          t.nearMissed = true;
          this.nearMisses += 1;
          this.combo = Math.min(8, this.combo + 1);
          this.comboTimer = 1.0;
          const pts = 250 * this.combo;
          this.score += pts;
          this.nitro = Math.min(100, this.nitro + 12);
          this.audio.playNearMiss();
          this.triggerEvent(`Near Miss +${pts} · ${this.combo}x`, 'amber', 1.2);
        }

        if (t.z > 28 || t.z < -280) {
          this.scene.remove(t.group);
          this.traffic.splice(i, 1);
        }
      }
    }

    this.audio.updateEngine(this.forwardSpeed / 70, isBoosting, isPlaying);
    this.updateCamera(dt, isBoosting, isPlaying);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitTelemetry();
    }
  }

  private spawnCrashSparks(): void {
    this.sparkInstanced.visible = true;
    for (let i = 0; i < this.sparkParticles.length; i++) {
      const sp = this.sparkParticles[i];
      const angle = (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 7 + Math.random() * 14;
      sp.x = this.playerX + (Math.random() - 0.5) * 1.2;
      sp.y = 0.5 + Math.random() * 0.6;
      sp.z = -1.2 + Math.random() * 1.4;
      sp.vx = Math.sin(angle) * speed;
      sp.vy = 4 + Math.random() * 7;
      sp.vz = 4 + Math.random() * 10;
      sp.life = 0.35 + Math.random() * 0.25;
    }
  }

  private handleImpact(): void {
    this.tookDamage = true;
    this.audio.playCollision();
    this.spawnCrashSparks();
    this.forwardSpeed = Math.max(16, this.forwardSpeed * 0.45);
    this.combo = 1;
    this.comboTimer = 0;
    this.invulnTimer = 1.5;
    this.shakeTimer = 0.46;
    this.shakeIntensity = 0.4;

    this.shields -= 1;
    if (this.shields <= 0) {
      this.shields = 0;
      this.triggerEvent('Car Wrecked', 'red', 2.0);
      this.finishGameOver();
      return;
    }
    this.triggerEvent(`Crash · ${this.shields} Shield${this.shields > 1 ? 's' : ''} Left`, 'red', 1.4);
    this.emitTelemetry();
  }

  private updateCamera(dt: number, isBoosting: boolean, isPlaying: boolean): void {
    if (!isPlaying) {
      this.menuOrbitAngle += dt * 0.28;
      const radius = 6.2;
      _camPos.set(
        this.playerX + Math.sin(this.menuOrbitAngle) * radius * 0.62,
        2.15 + Math.sin(this.menuOrbitAngle * 0.7) * 0.28,
        5.5 + Math.cos(this.menuOrbitAngle) * 1.4
      );
      _camTarget.set(this.playerX, 0.88, -3.5);
      this.camera.position.lerp(_camPos, 1 - Math.exp(-4.5 * dt));
      this.camera.lookAt(_camTarget);
      this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, 0, 8, dt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 56, 5, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    let desiredFov = isBoosting ? 78 : 62;
    if (this.cameraPreset === 'hood') {
      _camPos.set(this.playerX, 1.32, -0.45);
      _camTarget.set(this.playerX + this.lateralVel * 0.14, 1.05, -24);
      desiredFov = isBoosting ? 84 : 68;
    } else if (this.cameraPreset === 'cinematic') {
      _camPos.set(this.playerX * 0.72, 4.3, 9.2);
      _camTarget.set(this.playerX * 0.85, 0.9, -16);
      desiredFov = isBoosting ? 74 : 58;
    } else {
      _camPos.set(this.playerX * 0.88, 2.52, 6.15 + (isBoosting ? 0.55 : 0));
      _camTarget.set(this.playerX * 0.94, 1.05, -15);
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / 0.46;
      _camPos.x += (Math.random() - 0.5) * this.shakeIntensity * decay;
      _camPos.y += (Math.random() - 0.5) * this.shakeIntensity * decay;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, 10, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, 10, dt);

    _vec3.copy(_camTarget);
    this.camera.lookAt(_vec3);

    // Subtle racing horizon bank when carving corners
    const targetBank = THREE.MathUtils.clamp(-this.lateralVel * 0.0028, -0.045, 0.045);
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, targetBank, 8, dt);

    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 6, dt);
    this.camera.updateProjectionMatrix();
  }

  private emitTelemetry(): void {
    const speedKmh = Math.round(this.forwardSpeed * 3.6);
    const gear = Math.min(6, Math.max(1, Math.ceil(speedKmh / 52)));
    const isPlaying = this.phase === 'playing';
    const isAccelerating = isPlaying && !!(this.keys['ArrowUp'] || this.keys['KeyW'] || this.touch.accelerate);
    const isBraking = isPlaying && !!(this.keys['ArrowDown'] || this.keys['KeyS'] || this.touch.brake);
    const isBoosting =
      isPlaying &&
      (this.padBoostTimer > 0 ||
        (!!(this.keys['Space'] || this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touch.boost) &&
          this.nitro > 4));
    const tod: TimeOfDay = this.activeLevel.timeOfDay ?? (this.activeLevel.isNight ? 'night' : 'day');

    this.onTelemetry({
      phase: this.phase,
      levelId: this.activeLevel.id,
      levelName: this.activeLevel.name,
      challengeTag: this.activeLevel.challengeTag,
      targetDistanceM: this.activeLevel.targetDistanceM,
      speedKmh,
      speedRampKmh: Math.round(this.speedRampKmh),
      gear,
      nitro: Math.round(this.nitro),
      isBoosting,
      isBraking,
      isAccelerating,
      score: Math.floor(this.score),
      bestScore: Math.max(this.progress.bestScore, Math.floor(this.score)),
      distanceM: Math.floor(this.distanceM),
      bestDistanceM: Math.max(this.progress.bestDistanceM, Math.floor(this.distanceM)),
      coins: this.progress.coins,
      runCoins: this.runCoins,
      distanceCoins: this.distanceCoins,
      bonusCoins: this.bonusCoins,
      rewardCoins: this.activeLevel.rewardCoins,
      challengeBonuses: [...this.challengeBonuses],
      shields: this.shields,
      maxShields: this.maxShields,
      combo: this.combo,
      nearMisses: this.nearMisses,
      topSpeedKmh: Math.round(this.topSpeedKmh),
      eventText: this.eventText,
      eventAccent: this.eventAccent,
      recordBannerText: this.recordBannerText,
      isNewBest: this.isNewBest,
      isNewDistanceRecord: this.isNewDistanceRecord,
      leaderboardRank: this.leaderboardRank,
      rainActive: this.rainActive,
      timeOfDay: tod,
      weatherMode: this.weatherMode,
      webglLost: this.webglLost,
    });
  }

  public dispose(): void {
    this.checkpointRunProgress();
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pagehide', this.handlePageSave);
    document.removeEventListener('visibilitychange', this.handleVisibilitySave);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    this.textures.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
