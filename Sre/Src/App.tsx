/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { CityRacerEngine, TouchControlState } from './game/engine';
import {
  CameraPreset,
  CarLivery,
  CarModelId,
  HudTelemetry,
  loadProgress,
  MAX_LEVEL,
  RACING_LEVELS,
  SavedProgress,
  WeatherMode,
} from './game/types';

const INITIAL_PROGRESS = loadProgress();
const INITIAL_LEVEL =
  RACING_LEVELS.find((l) => l.id === INITIAL_PROGRESS.highestUnlockedLevel) || RACING_LEVELS[0];

const INITIAL_TELEMETRY: HudTelemetry = {
  phase: 'menu',
  levelId: INITIAL_LEVEL.id,
  levelName: INITIAL_LEVEL.name,
  challengeTag: INITIAL_LEVEL.challengeTag,
  targetDistanceM: INITIAL_LEVEL.targetDistanceM,
  speedKmh: 108,
  speedRampKmh: 0,
  gear: 3,
  nitro: 100,
  isBoosting: false,
  isBraking: false,
  isAccelerating: false,
  score: 0,
  bestScore: INITIAL_PROGRESS.bestScore,
  distanceM: 0,
  bestDistanceM: INITIAL_PROGRESS.bestDistanceM,
  coins: INITIAL_PROGRESS.coins,
  runCoins: 0,
  distanceCoins: 0,
  bonusCoins: 0,
  rewardCoins: INITIAL_LEVEL.rewardCoins,
  challengeBonuses: [],
  shields: 3,
  maxShields: 3,
  combo: 1,
  nearMisses: 0,
  topSpeedKmh: 108,
  eventText: null,
  eventAccent: null,
  recordBannerText: null,
  isNewBest: false,
  isNewDistanceRecord: false,
  leaderboardRank: null,
  rainActive: INITIAL_LEVEL.isRainy ?? false,
  timeOfDay: INITIAL_LEVEL.timeOfDay ?? 'day',
  weatherMode: 'auto',
  webglLost: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityRacerEngine | null>(null);

  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [progress, setProgress] = useState<SavedProgress>(INITIAL_PROGRESS);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(INITIAL_LEVEL.id);
  const [selectedCar, setSelectedCar] = useState<CarModelId>(INITIAL_PROGRESS.selectedCar);
  const [selectedLivery, setSelectedLivery] = useState<CarLivery>(INITIAL_PROGRESS.selectedLivery);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('chase');
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('auto');
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showOnScreenPedals, setShowOnScreenPedals] = useState(true);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new CityRacerEngine(mount, (nextTelemetry) => {
      setTelemetry(nextTelemetry);
      if (
        engineRef.current &&
        (nextTelemetry.phase === 'menu' ||
          nextTelemetry.phase === 'levelComplete' ||
          nextTelemetry.phase === 'gameover')
      ) {
        setProgress(engineRef.current.getProgress());
      }
    });
    engineRef.current = engine;
    if (INITIAL_LEVEL.id > 1) {
      engine.previewLevel(INITIAL_LEVEL.id);
    }
    setProgress(engine.getProgress());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && !e.repeat) {
        setDockCollapsed((prev) => !prev);
      }
      if (e.code === 'KeyC' && !e.repeat) {
        setCameraPreset((prev) => {
          const order: CameraPreset[] = ['chase', 'hood', 'cinematic'];
          return order[(order.indexOf(prev) + 1) % order.length];
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectLevel = useCallback((levelId: number) => {
    setSelectedLevelId(levelId);
    engineRef.current?.previewLevel(levelId);
  }, []);

  const handleSelectCar = useCallback((carId: CarModelId) => {
    setSelectedCar(carId);
    engineRef.current?.setCarModel(carId);
    if (engineRef.current) {
      setProgress(engineRef.current.getProgress());
    }
  }, []);

  const handleUnlockCar = useCallback((carId: CarModelId) => {
    if (engineRef.current?.unlockCar(carId)) {
      setSelectedCar(carId);
      setProgress(engineRef.current.getProgress());
    }
  }, []);

  const handleSelectLivery = useCallback((livery: CarLivery) => {
    setSelectedLivery(livery);
    engineRef.current?.setLivery(livery);
  }, []);

  const handleStartRace = useCallback(() => {
    engineRef.current?.startRace(selectedLevelId, selectedCar, selectedLivery);
  }, [selectedLevelId, selectedCar, selectedLivery]);

  const handleNextLevel = useCallback(() => {
    const nextId = Math.min(MAX_LEVEL, selectedLevelId + 1);
    setSelectedLevelId(nextId);
    engineRef.current?.startRace(nextId, selectedCar, selectedLivery);
  }, [selectedLevelId, selectedCar, selectedLivery]);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.startRace(selectedLevelId, selectedCar, selectedLivery);
  }, [selectedLevelId, selectedCar, selectedLivery]);

  const handleMainMenu = useCallback(() => {
    engineRef.current?.returnToMenu();
    if (engineRef.current) {
      setProgress(engineRef.current.getProgress());
    }
  }, []);

  const handleSetCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleCycleWeather = useCallback(() => {
    setWeatherMode((prev) => {
      const order: WeatherMode[] = ['auto', 'rain', 'clear'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      engineRef.current?.setWeatherMode(next);
      return next;
    });
  }, []);

  const handleTouchChange = useCallback((partial: Partial<TouchControlState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#0b0d13]">
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      <GameHUD
        telemetry={telemetry}
        progress={progress}
        selectedLevelId={selectedLevelId}
        selectedCar={selectedCar}
        selectedLivery={selectedLivery}
        cameraPreset={cameraPreset}
        weatherMode={weatherMode}
        muted={muted}
        dockCollapsed={dockCollapsed}
        showOnScreenPedals={showOnScreenPedals}
        onSelectLevel={handleSelectLevel}
        onSelectCar={handleSelectCar}
        onUnlockCar={handleUnlockCar}
        onSelectLivery={handleSelectLivery}
        onStartRace={handleStartRace}
        onNextLevel={handleNextLevel}
        onPause={handlePause}
        onResume={handleResume}
        onRestart={handleRestart}
        onMainMenu={handleMainMenu}
        onSetCamera={handleSetCamera}
        onCycleWeather={handleCycleWeather}
        onToggleMute={handleToggleMute}
        onToggleDock={() => setDockCollapsed((prev) => !prev)}
        onTogglePedals={() => setShowOnScreenPedals((prev) => !prev)}
        onTouchChange={handleTouchChange}
      />
    </div>
  );
}
