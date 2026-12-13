export type GamePhase = 'menu' | 'playing' | 'paused' | 'levelComplete' | 'gameover';

export type CarModelId = 'apex_gtr' | 'valkyrie_lmp' | 'hyperion_f1';

export type CarLivery = 'vermilion' | 'cobalt' | 'emerald' | 'obsidian';

export type CameraPreset = 'chase' | 'hood' | 'cinematic';

export type TrackTheme = 'city' | 'coastal' | 'desert' | 'neonGrid';

export type TimeOfDay = 'sunrise' | 'day' | 'sunset' | 'night';

export type WeatherMode = 'auto' | 'rain' | 'clear';

export interface CarSpec {
  id: CarModelId;
  name: string;
  tagline: string;
  costCoins: number;
  maxSpeedKmh: number;
  accelRate: number; // 1..10
  handling: number; // 1..10
  statsLabel: string;
}

export const CAR_SPECS: Record<CarModelId, CarSpec> = {
  apex_gtr: {
    id: 'apex_gtr',
    name: 'Apex GT-R',
    tagline: 'Balanced twin-turbo street racer',
    costCoins: 0,
    maxSpeedKmh: 245,
    accelRate: 7,
    handling: 8,
    statsLabel: 'Top 245 km/h',
  },
  valkyrie_lmp: {
    id: 'valkyrie_lmp',
    name: 'Valkyrie LMP',
    tagline: 'Endurance prototype with high downforce',
    costCoins: 35,
    maxSpeedKmh: 275,
    accelRate: 8,
    handling: 9,
    statsLabel: 'Top 275 km/h',
  },
  hyperion_f1: {
    id: 'hyperion_f1',
    name: 'Hyperion F1-X',
    tagline: 'Track formula missile with razor steering',
    costCoins: 75,
    maxSpeedKmh: 305,
    accelRate: 10,
    handling: 10,
    statsLabel: 'Top 305 km/h',
  },
};

export interface LiverySpec {
  id: CarLivery;
  label: string;
  primaryHex: number;
  swatchCss: string;
  caliperHex: number;
}

export const CAR_LIVERIES: Record<CarLivery, LiverySpec> = {
  vermilion: {
    id: 'vermilion',
    label: 'Red',
    primaryHex: 0xe63926,
    swatchCss: '#e63926',
    caliperHex: 0xf59e0b,
  },
  cobalt: {
    id: 'cobalt',
    label: 'Blue',
    primaryHex: 0x1d6ff2,
    swatchCss: '#1d6ff2',
    caliperHex: 0x38bdf8,
  },
  emerald: {
    id: 'emerald',
    label: 'Green',
    primaryHex: 0x10b981,
    swatchCss: '#10b981',
    caliperHex: 0xfbbf24,
  },
  obsidian: {
    id: 'obsidian',
    label: 'Black',
    primaryHex: 0x1e2430,
    swatchCss: '#1e2430',
    caliperHex: 0xef4444,
  },
};

export interface LevelSpec {
  id: number; // 1..20, or 0 for Endless
  name: string;
  subtitle: string;
  challengeTag: string;
  trackTheme: TrackTheme;
  targetDistanceM: number; // 0 = endless
  rewardCoins: number;
  trafficDensity: number; // lower = denser spawns (seconds)
  trafficSpeedMin: number;
  trafficSpeedMax: number;
  laneChangeChance: number; // 0..0.65 probability traffic switches lanes
  barrierInterval: number; // 0 = off, else seconds
  coneInterval: number; // 0 = off, else seconds
  chicaneInterval: number; // 0 = off, else seconds
  skyTopColor: number;
  skyHorizonColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  isNight: boolean;
  timeOfDay?: TimeOfDay;
  isRainy?: boolean;
  lampEmissiveIntensity: number;
  scoreMultiplier?: number;
  distanceCoinRate?: number; // coins awarded every 100m
  speedRampRate?: number; // extra km/h per second of race time
  maxShields?: number;
}

export const MAX_LEVEL = 20;

export const RACING_LEVELS: LevelSpec[] = [
  // === TIER 1: CITY EXPRESSWAY (Existing 4 Levels Preserved) ===
  {
    id: 1,
    name: 'Level 1 · Metro Parkway',
    subtitle: 'Daylight city avenue & green trees',
    challengeTag: 'Starter Cruise',
    trackTheme: 'city',
    targetDistanceM: 1200,
    rewardCoins: 25,
    trafficDensity: 1.25,
    trafficSpeedMin: 20,
    trafficSpeedMax: 28,
    laneChangeChance: 0,
    barrierInterval: 0,
    coneInterval: 0,
    chicaneInterval: 0,
    skyTopColor: 0x1d4ed8,
    skyHorizonColor: 0x93c5fd,
    fogColor: 0x93c5fd,
    fogDensity: 0.0034,
    sunColor: 0xfff5dc,
    sunIntensity: 2.3,
    hemiSkyColor: 0xbfdbfe,
    hemiGroundColor: 0x3f6212,
    hemiIntensity: 0.85,
    isNight: false,
    timeOfDay: 'day',
    isRainy: false,
    lampEmissiveIntensity: 0.35,
  },
  {
    id: 2,
    name: 'Level 2 · Sunset Boulevard',
    subtitle: 'Golden-hour skyline & faster traffic',
    challengeTag: 'Road Barriers',
    trackTheme: 'city',
    targetDistanceM: 1800,
    rewardCoins: 40,
    trafficDensity: 1.0,
    trafficSpeedMin: 23,
    trafficSpeedMax: 33,
    laneChangeChance: 0.1,
    barrierInterval: 6.5,
    coneInterval: 0,
    chicaneInterval: 0,
    skyTopColor: 0x1e2749,
    skyHorizonColor: 0xf49a4c,
    fogColor: 0xd97d4d,
    fogDensity: 0.004,
    sunColor: 0xffcf96,
    sunIntensity: 2.2,
    hemiSkyColor: 0x88b4e8,
    hemiGroundColor: 0x7c4a2d,
    hemiIntensity: 0.72,
    isNight: false,
    timeOfDay: 'sunset',
    isRainy: false,
    lampEmissiveIntensity: 1.15,
  },
  {
    id: 3,
    name: 'Level 3 · Neon Downtown',
    subtitle: 'Night city lights & dense rush hour',
    challengeTag: 'Night Rush',
    trackTheme: 'city',
    targetDistanceM: 2500,
    rewardCoins: 65,
    trafficDensity: 0.85,
    trafficSpeedMin: 25,
    trafficSpeedMax: 36,
    laneChangeChance: 0.18,
    barrierInterval: 5.5,
    coneInterval: 7.5,
    chicaneInterval: 0,
    skyTopColor: 0x050814,
    skyHorizonColor: 0x1e294a,
    fogColor: 0x131b33,
    fogDensity: 0.0048,
    sunColor: 0x93c5fd,
    sunIntensity: 1.2,
    hemiSkyColor: 0x3b82f6,
    hemiGroundColor: 0x111827,
    hemiIntensity: 0.62,
    isNight: true,
    timeOfDay: 'night',
    isRainy: false,
    lampEmissiveIntensity: 2.4,
  },
  {
    id: 4,
    name: 'Level 4 · Apex Grand Prix',
    subtitle: 'Twilight expressway at maximum speed',
    challengeTag: 'Fast Haulers',
    trackTheme: 'city',
    targetDistanceM: 3200,
    rewardCoins: 100,
    trafficDensity: 0.72,
    trafficSpeedMin: 27,
    trafficSpeedMax: 40,
    laneChangeChance: 0.24,
    barrierInterval: 5.0,
    coneInterval: 6.5,
    chicaneInterval: 0,
    skyTopColor: 0x120b24,
    skyHorizonColor: 0xc24156,
    fogColor: 0x5b2847,
    fogDensity: 0.0042,
    sunColor: 0xfda4af,
    sunIntensity: 1.85,
    hemiSkyColor: 0x818cf8,
    hemiGroundColor: 0x311d36,
    hemiIntensity: 0.68,
    isNight: true,
    timeOfDay: 'sunset',
    isRainy: false,
    lampEmissiveIntensity: 2.1,
  },

  // === TIER 2: COASTAL CAUSEWAY & HARBOR BRIDGES (Levels 5-8) ===
  {
    id: 5,
    name: 'Level 5 · Harbor Causeway',
    subtitle: 'Oceanfront highway & construction cones',
    challengeTag: 'Cone Zones',
    trackTheme: 'coastal',
    targetDistanceM: 3500,
    rewardCoins: 115,
    trafficDensity: 0.78,
    trafficSpeedMin: 26,
    trafficSpeedMax: 38,
    laneChangeChance: 0.22,
    barrierInterval: 6.0,
    coneInterval: 4.5,
    chicaneInterval: 0,
    skyTopColor: 0x0369a1,
    skyHorizonColor: 0xfde68a,
    fogColor: 0xbae6fd,
    fogDensity: 0.0033,
    sunColor: 0xfff3c4,
    sunIntensity: 2.35,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x0e7490,
    hemiIntensity: 0.88,
    isNight: false,
    timeOfDay: 'sunrise',
    isRainy: false,
    lampEmissiveIntensity: 0.45,
  },
  {
    id: 6,
    name: 'Level 6 · Coral Cliffside',
    subtitle: 'Golden coast & weaving traffic lanes',
    challengeTag: 'Lane Weavers',
    trackTheme: 'coastal',
    targetDistanceM: 3900,
    rewardCoins: 130,
    trafficDensity: 0.72,
    trafficSpeedMin: 28,
    trafficSpeedMax: 42,
    laneChangeChance: 0.32,
    barrierInterval: 5.2,
    coneInterval: 4.2,
    chicaneInterval: 9.5,
    skyTopColor: 0x1e3a5f,
    skyHorizonColor: 0xfdba74,
    fogColor: 0xea8b57,
    fogDensity: 0.0038,
    sunColor: 0xfed7aa,
    sunIntensity: 2.2,
    hemiSkyColor: 0x93c5fd,
    hemiGroundColor: 0x0f766e,
    hemiIntensity: 0.76,
    isNight: false,
    timeOfDay: 'sunset',
    isRainy: false,
    lampEmissiveIntensity: 1.1,
  },
  {
    id: 7,
    name: 'Level 7 · Midnight Bay Bridge',
    subtitle: 'Moonlit ocean span & concrete dividers',
    challengeTag: 'Dividers + Night',
    trackTheme: 'coastal',
    targetDistanceM: 4300,
    rewardCoins: 150,
    trafficDensity: 0.68,
    trafficSpeedMin: 29,
    trafficSpeedMax: 43,
    laneChangeChance: 0.36,
    barrierInterval: 4.8,
    coneInterval: 4.5,
    chicaneInterval: 7.5,
    skyTopColor: 0x040b1a,
    skyHorizonColor: 0x164e63,
    fogColor: 0x0f293d,
    fogDensity: 0.0046,
    sunColor: 0xbae6fd,
    sunIntensity: 1.25,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x082f49,
    hemiIntensity: 0.62,
    isNight: true,
    timeOfDay: 'night',
    isRainy: false,
    lampEmissiveIntensity: 2.4,
  },
  {
    id: 8,
    name: 'Level 8 · Pacific Storm Run',
    subtitle: 'Overcast storm fog & heavy truck convoys',
    challengeTag: 'Storm Visibility',
    trackTheme: 'coastal',
    targetDistanceM: 4800,
    rewardCoins: 175,
    trafficDensity: 0.62,
    trafficSpeedMin: 28,
    trafficSpeedMax: 44,
    laneChangeChance: 0.4,
    barrierInterval: 4.4,
    coneInterval: 3.8,
    chicaneInterval: 6.8,
    skyTopColor: 0x1e293b,
    skyHorizonColor: 0x475569,
    fogColor: 0x334155,
    fogDensity: 0.0062,
    sunColor: 0xcbd5e1,
    sunIntensity: 1.4,
    hemiSkyColor: 0x94a3b8,
    hemiGroundColor: 0x1e293b,
    hemiIntensity: 0.72,
    isNight: true,
    timeOfDay: 'night',
    isRainy: true,
    lampEmissiveIntensity: 2.4,
  },

  // === TIER 3: RED CANYON & DESERT HIGHWAY (Levels 9-12) ===
  {
    id: 9,
    name: 'Level 9 · Red Mesa Sprint',
    subtitle: 'Sunbaked canyon straight & rock mesas',
    challengeTag: 'High Speed',
    trackTheme: 'desert',
    targetDistanceM: 5200,
    rewardCoins: 200,
    trafficDensity: 0.64,
    trafficSpeedMin: 31,
    trafficSpeedMax: 46,
    laneChangeChance: 0.38,
    barrierInterval: 4.5,
    coneInterval: 4.2,
    chicaneInterval: 6.5,
    skyTopColor: 0x0369a1,
    skyHorizonColor: 0xfde68a,
    fogColor: 0xe7b97c,
    fogDensity: 0.0036,
    sunColor: 0xfef3c7,
    sunIntensity: 2.4,
    hemiSkyColor: 0xe0f2fe,
    hemiGroundColor: 0x9a3412,
    hemiIntensity: 0.82,
    isNight: false,
    timeOfDay: 'sunrise',
    isRainy: false,
    lampEmissiveIntensity: 0.4,
  },
  {
    id: 10,
    name: 'Level 10 · Scorched Canyon',
    subtitle: 'Sunset sandstone pass & tight chicanes',
    challengeTag: 'Chicane Gates',
    trackTheme: 'desert',
    targetDistanceM: 5600,
    rewardCoins: 225,
    trafficDensity: 0.6,
    trafficSpeedMin: 32,
    trafficSpeedMax: 48,
    laneChangeChance: 0.42,
    barrierInterval: 4.0,
    coneInterval: 3.8,
    chicaneInterval: 5.5,
    skyTopColor: 0x2c1635,
    skyHorizonColor: 0xea580c,
    fogColor: 0xc2410c,
    fogDensity: 0.0044,
    sunColor: 0xfdba74,
    sunIntensity: 2.25,
    hemiSkyColor: 0xfb923c,
    hemiGroundColor: 0x7c2d12,
    hemiIntensity: 0.74,
    isNight: false,
    timeOfDay: 'sunset',
    isRainy: false,
    lampEmissiveIntensity: 1.4,
  },
  {
    id: 11,
    name: 'Level 11 · Mirage Night Run',
    subtitle: 'Desert midnight expressway & lane darts',
    challengeTag: 'Rapid Weavers',
    trackTheme: 'desert',
    targetDistanceM: 6100,
    rewardCoins: 255,
    trafficDensity: 0.56,
    trafficSpeedMin: 34,
    trafficSpeedMax: 50,
    laneChangeChance: 0.48,
    barrierInterval: 3.8,
    coneInterval: 3.6,
    chicaneInterval: 5.2,
    skyTopColor: 0x040612,
    skyHorizonColor: 0x311833,
    fogColor: 0x1b1024,
    fogDensity: 0.005,
    sunColor: 0xa5b4fc,
    sunIntensity: 1.15,
    hemiSkyColor: 0x6366f1,
    hemiGroundColor: 0x451a03,
    hemiIntensity: 0.58,
    isNight: true,
    timeOfDay: 'night',
    isRainy: false,
    lampEmissiveIntensity: 2.5,
  },
  {
    id: 12,
    name: 'Level 12 · Sandstorm Gauntlet',
    subtitle: 'Thick desert dust & heavy obstacle waves',
    challengeTag: 'Dust Storm',
    trackTheme: 'desert',
    targetDistanceM: 6600,
    rewardCoins: 290,
    trafficDensity: 0.54,
    trafficSpeedMin: 33,
    trafficSpeedMax: 51,
    laneChangeChance: 0.5,
    barrierInterval: 3.5,
    coneInterval: 3.2,
    chicaneInterval: 4.8,
    skyTopColor: 0x78350f,
    skyHorizonColor: 0xd97706,
    fogColor: 0xb45309,
    fogDensity: 0.0072,
    sunColor: 0xfde68a,
    sunIntensity: 1.85,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x78350f,
    hemiIntensity: 0.78,
    isNight: false,
    timeOfDay: 'sunset',
    isRainy: true,
    lampEmissiveIntensity: 1.8,
  },

  // === TIER 4: NEON GRID & CYBER CIRCUIT (Levels 13-16) ===
  {
    id: 13,
    name: 'Level 13 · Cyber Ring Road',
    subtitle: 'Glowing neon circuit & precision gaps',
    challengeTag: 'Neon Circuit',
    trackTheme: 'neonGrid',
    targetDistanceM: 7100,
    rewardCoins: 320,
    trafficDensity: 0.52,
    trafficSpeedMin: 36,
    trafficSpeedMax: 54,
    laneChangeChance: 0.5,
    barrierInterval: 3.6,
    coneInterval: 3.2,
    chicaneInterval: 4.6,
    skyTopColor: 0x040312,
    skyHorizonColor: 0x0e7490,
    fogColor: 0x091c32,
    fogDensity: 0.0044,
    sunColor: 0x38bdf8,
    sunIntensity: 1.4,
    hemiSkyColor: 0x22d3ee,
    hemiGroundColor: 0x0f172a,
    hemiIntensity: 0.7,
    isNight: true,
    timeOfDay: 'night',
    isRainy: false,
    lampEmissiveIntensity: 2.8,
  },
  {
    id: 14,
    name: 'Level 14 · Overdrive Sector',
    subtitle: 'High-velocity grid & double chicanes',
    challengeTag: 'Twin Dividers',
    trackTheme: 'neonGrid',
    targetDistanceM: 7600,
    rewardCoins: 360,
    trafficDensity: 0.5,
    trafficSpeedMin: 38,
    trafficSpeedMax: 56,
    laneChangeChance: 0.54,
    barrierInterval: 3.3,
    coneInterval: 3.0,
    chicaneInterval: 4.2,
    skyTopColor: 0x090418,
    skyHorizonColor: 0x6d28d9,
    fogColor: 0x241046,
    fogDensity: 0.0046,
    sunColor: 0xc084fc,
    sunIntensity: 1.45,
    hemiSkyColor: 0xa855f7,
    hemiGroundColor: 0x0f172a,
    hemiIntensity: 0.68,
    isNight: true,
    timeOfDay: 'night',
    isRainy: false,
    lampEmissiveIntensity: 2.8,
  },
  {
    id: 15,
    name: 'Level 15 · Hyperloop Corridor',
    subtitle: 'Crimson dusk grid & relentless swerves',
    challengeTag: 'Crimson Blitz',
    trackTheme: 'neonGrid',
    targetDistanceM: 8200,
    rewardCoins: 400,
    trafficDensity: 0.47,
    trafficSpeedMin: 39,
    trafficSpeedMax: 58,
    laneChangeChance: 0.56,
    barrierInterval: 3.1,
    coneInterval: 2.9,
    chicaneInterval: 3.9,
    skyTopColor: 0x13040c,
    skyHorizonColor: 0xbe123c,
    fogColor: 0x3b0a1f,
    fogDensity: 0.0045,
    sunColor: 0xfb7185,
    sunIntensity: 1.55,
    hemiSkyColor: 0xf43f5e,
    hemiGroundColor: 0x090d16,
    hemiIntensity: 0.68,
    isNight: true,
    timeOfDay: 'sunset',
    isRainy: true,
    lampEmissiveIntensity: 2.9,
  },
  {
    id: 16,
    name: 'Level 16 · Quantum Circuit',
    subtitle: 'Emerald-cyan night track at warp speed',
    challengeTag: 'Warp Traffic',
    trackTheme: 'neonGrid',
    targetDistanceM: 8800,
    rewardCoins: 450,
    trafficDensity: 0.45,
    trafficSpeedMin: 40,
    trafficSpeedMax: 60,
    laneChangeChance: 0.58,
    barrierInterval: 2.9,
    coneInterval: 2.8,
    chicaneInterval: 3.7,
    skyTopColor: 0x020b0e,
    skyHorizonColor: 0x047857,
    fogColor: 0x052824,
    fogDensity: 0.0046,
    sunColor: 0x34d399,
    sunIntensity: 1.5,
    hemiSkyColor: 0x10b981,
    hemiGroundColor: 0x061214,
    hemiIntensity: 0.68,
    isNight: true,
    timeOfDay: 'night',
    isRainy: false,
    lampEmissiveIntensity: 2.9,
  },

  // === TIER 5: MASTER CHAMPIONSHIP FINALE (Levels 17-20) ===
  {
    id: 17,
    name: 'Level 17 · Skyline Inferno',
    subtitle: 'Blazing city dusk & triple-hazard lanes',
    challengeTag: 'Triple Hazards',
    trackTheme: 'city',
    targetDistanceM: 9400,
    rewardCoins: 500,
    trafficDensity: 0.44,
    trafficSpeedMin: 41,
    trafficSpeedMax: 62,
    laneChangeChance: 0.6,
    barrierInterval: 2.8,
    coneInterval: 2.6,
    chicaneInterval: 3.5,
    skyTopColor: 0x1f0a0a,
    skyHorizonColor: 0xdc2626,
    fogColor: 0x4c1111,
    fogDensity: 0.0048,
    sunColor: 0xfca5a5,
    sunIntensity: 1.85,
    hemiSkyColor: 0xf87171,
    hemiGroundColor: 0x1c1917,
    hemiIntensity: 0.7,
    isNight: true,
    timeOfDay: 'sunset',
    isRainy: true,
    lampEmissiveIntensity: 2.7,
  },
  {
    id: 18,
    name: 'Level 18 · Midnight Velocity',
    subtitle: 'Pitch-black coastal bridge & fast haulers',
    challengeTag: 'Blackout Bridge',
    trackTheme: 'coastal',
    targetDistanceM: 10000,
    rewardCoins: 560,
    trafficDensity: 0.42,
    trafficSpeedMin: 42,
    trafficSpeedMax: 64,
    laneChangeChance: 0.62,
    barrierInterval: 2.7,
    coneInterval: 2.5,
    chicaneInterval: 3.3,
    skyTopColor: 0x02040a,
    skyHorizonColor: 0x0f172a,
    fogColor: 0x090f1d,
    fogDensity: 0.0058,
    sunColor: 0x94a3b8,
    sunIntensity: 1.0,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x020617,
    hemiIntensity: 0.55,
    isNight: true,
    timeOfDay: 'night',
    isRainy: true,
    lampEmissiveIntensity: 3.1,
  },
  {
    id: 19,
    name: 'Level 19 · Apex Endurance',
    subtitle: 'Relentless desert canyon & non-stop weaves',
    challengeTag: 'Endurance Test',
    trackTheme: 'desert',
    targetDistanceM: 10800,
    rewardCoins: 650,
    trafficDensity: 0.4,
    trafficSpeedMin: 44,
    trafficSpeedMax: 66,
    laneChangeChance: 0.64,
    barrierInterval: 2.5,
    coneInterval: 2.4,
    chicaneInterval: 3.1,
    skyTopColor: 0x1c0d04,
    skyHorizonColor: 0xf59e0b,
    fogColor: 0x6b340a,
    fogDensity: 0.005,
    sunColor: 0xfef08a,
    sunIntensity: 2.0,
    hemiSkyColor: 0xfbbf24,
    hemiGroundColor: 0x291306,
    hemiIntensity: 0.72,
    isNight: true,
    timeOfDay: 'sunset',
    isRainy: false,
    lampEmissiveIntensity: 2.7,
  },
  {
    id: 20,
    name: 'Level 20 · Legend Finale',
    subtitle: 'Ultimate neon championship showdown',
    challengeTag: 'Final Boss Track',
    trackTheme: 'neonGrid',
    targetDistanceM: 12000,
    rewardCoins: 1000,
    trafficDensity: 0.38,
    trafficSpeedMin: 46,
    trafficSpeedMax: 70,
    laneChangeChance: 0.65,
    barrierInterval: 2.4,
    coneInterval: 2.3,
    chicaneInterval: 2.9,
    skyTopColor: 0x050214,
    skyHorizonColor: 0xf59e0b,
    fogColor: 0x1b0b2e,
    fogDensity: 0.0044,
    sunColor: 0xfde047,
    sunIntensity: 1.75,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x110722,
    hemiIntensity: 0.72,
    isNight: true,
    timeOfDay: 'night',
    isRainy: true,
    lampEmissiveIntensity: 3.2,
  },
];

export const ENDLESS_LEVEL: LevelSpec = {
  id: 0,
  name: 'Never Ending Mode',
  subtitle: 'Infinite highway with rising speed over time',
  challengeTag: 'Endless Survival',
  trackTheme: 'city',
  targetDistanceM: 0,
  rewardCoins: 0,
  trafficDensity: 0.78,
  trafficSpeedMin: 24,
  trafficSpeedMax: 42,
  laneChangeChance: 0.3,
  barrierInterval: 5.0,
  coneInterval: 5.5,
  chicaneInterval: 8.5,
  skyTopColor: 0x1e2749,
  skyHorizonColor: 0xf49a4c,
  fogColor: 0xd97d4d,
  fogDensity: 0.004,
  sunColor: 0xffcf96,
  sunIntensity: 2.2,
  hemiSkyColor: 0x88b4e8,
  hemiGroundColor: 0x4d5d2b,
  hemiIntensity: 0.75,
  isNight: false,
  timeOfDay: 'sunset',
  isRainy: false,
  lampEmissiveIntensity: 1.15,
  scoreMultiplier: 1.2,
  distanceCoinRate: 2,
  speedRampRate: 0.9,
  maxShields: 3,
};

export const EXTREME_LEVEL: LevelSpec = {
  id: -1,
  name: 'Extreme Hard Mode',
  subtitle: '2 shields · wet night hyper-speed & double rewards',
  challengeTag: '2x Distance Coins',
  trackTheme: 'neonGrid',
  targetDistanceM: 0,
  rewardCoins: 0,
  trafficDensity: 0.4,
  trafficSpeedMin: 40,
  trafficSpeedMax: 66,
  laneChangeChance: 0.65,
  barrierInterval: 2.8,
  coneInterval: 2.6,
  chicaneInterval: 3.4,
  skyTopColor: 0x090212,
  skyHorizonColor: 0xe11d48,
  fogColor: 0x35091d,
  fogDensity: 0.0048,
  sunColor: 0xfb7185,
  sunIntensity: 1.65,
  hemiSkyColor: 0xf43f5e,
  hemiGroundColor: 0x090d16,
  hemiIntensity: 0.7,
  isNight: true,
  timeOfDay: 'night',
  isRainy: true,
  lampEmissiveIntensity: 3.1,
  scoreMultiplier: 1.75,
  distanceCoinRate: 4,
  speedRampRate: 1.35,
  maxShields: 2,
};

export interface LeaderboardEntry {
  id: string;
  score: number;
  distanceM: number;
  modeName: string;
  carName: string;
  topSpeedKmh: number;
  coinsEarned: number;
  timestamp: number;
}

export interface HudTelemetry {
  phase: GamePhase;
  levelId: number;
  levelName: string;
  challengeTag: string;
  targetDistanceM: number;
  speedKmh: number;
  speedRampKmh: number;
  gear: number;
  nitro: number;
  isBoosting: boolean;
  isBraking: boolean;
  isAccelerating: boolean;
  score: number;
  bestScore: number;
  distanceM: number;
  bestDistanceM: number;
  coins: number;
  runCoins: number;
  distanceCoins: number;
  bonusCoins: number;
  rewardCoins: number;
  challengeBonuses: string[];
  shields: number;
  maxShields: number;
  combo: number;
  nearMisses: number;
  topSpeedKmh: number;
  eventText: string | null;
  eventAccent: 'amber' | 'cyan' | 'red' | null;
  recordBannerText: string | null;
  isNewBest: boolean;
  isNewDistanceRecord: boolean;
  leaderboardRank: number | null;
  rainActive: boolean;
  timeOfDay: TimeOfDay;
  weatherMode: WeatherMode;
  webglLost: boolean;
}

export interface SavedProgress {
  coins: number;
  unlockedCars: CarModelId[];
  highestUnlockedLevel: number;
  bestScore: number;
  bestDistanceM: number;
  totalDistanceM: number;
  totalRaces: number;
  selectedCar: CarModelId;
  selectedLivery: CarLivery;
  leaderboard: LeaderboardEntry[];
}

export const STORAGE_KEY = 'apex_city_racer_3d_v2';

export function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        coins: 0,
        unlockedCars: ['apex_gtr'],
        highestUnlockedLevel: 1,
        bestScore: 0,
        bestDistanceM: 0,
        totalDistanceM: 0,
        totalRaces: 0,
        selectedCar: 'apex_gtr',
        selectedLivery: 'vermilion',
        leaderboard: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const unlockedCars: CarModelId[] = Array.isArray(parsed.unlockedCars)
      ? parsed.unlockedCars.filter((c): c is CarModelId => c in CAR_SPECS)
      : ['apex_gtr'];
    if (!unlockedCars.includes('apex_gtr')) unlockedCars.unshift('apex_gtr');

    const leaderboard: LeaderboardEntry[] = Array.isArray(parsed.leaderboard)
      ? parsed.leaderboard
          .filter(
            (e): e is LeaderboardEntry =>
              Boolean(e && typeof e.score === 'number' && typeof e.distanceM === 'number')
          )
          .slice(0, 10)
      : [];

    return {
      coins: Math.max(0, Number(parsed.coins) || 0),
      unlockedCars,
      highestUnlockedLevel: Math.max(1, Math.min(MAX_LEVEL, Number(parsed.highestUnlockedLevel) || 1)),
      bestScore: Math.max(0, Number(parsed.bestScore) || 0),
      bestDistanceM: Math.max(0, Number(parsed.bestDistanceM) || 0),
      totalDistanceM: Math.max(0, Number(parsed.totalDistanceM) || 0),
      totalRaces: Math.max(0, Number(parsed.totalRaces) || 0),
      selectedCar: parsed.selectedCar && parsed.selectedCar in CAR_SPECS ? parsed.selectedCar : 'apex_gtr',
      selectedLivery:
        parsed.selectedLivery && parsed.selectedLivery in CAR_LIVERIES ? parsed.selectedLivery : 'vermilion',
      leaderboard,
    };
  } catch {
    return {
      coins: 0,
      unlockedCars: ['apex_gtr'],
      highestUnlockedLevel: 1,
      bestScore: 0,
      bestDistanceM: 0,
      totalDistanceM: 0,
      totalRaces: 0,
      selectedCar: 'apex_gtr',
      selectedLivery: 'vermilion',
      leaderboard: [],
    };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota/private mode errors
  }
}
