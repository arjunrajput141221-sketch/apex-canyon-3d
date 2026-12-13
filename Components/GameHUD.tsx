import type { PointerEvent as ReactPointerEvent } from 'react';
import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudRain,
  Coins,
  Eye,
  EyeOff,
  Flame,
  Flag,
  Infinity as InfinityIcon,
  Lock,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sun,
  Sunrise,
  Sunset,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { TouchControlState } from '../game/engine';
import {
  CAR_LIVERIES,
  CAR_SPECS,
  CameraPreset,
  CarLivery,
  CarModelId,
  ENDLESS_LEVEL,
  EXTREME_LEVEL,
  HudTelemetry,
  MAX_LEVEL,
  RACING_LEVELS,
  SavedProgress,
  TimeOfDay,
  TrackTheme,
  WeatherMode,
} from '../game/types';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

const THEME_LABELS: Record<TrackTheme, string> = {
  city: 'City',
  coastal: 'Coast',
  desert: 'Desert',
  neonGrid: 'Neon',
};

const TOD_LABELS: Record<TimeOfDay, string> = {
  sunrise: 'Sunrise',
  day: 'Day',
  sunset: 'Sunset',
  night: 'Night',
};

const WEATHER_LABELS: Record<WeatherMode, string> = {
  auto: 'Weather: Auto',
  rain: 'Weather: Rain',
  clear: 'Weather: Clear',
};

function renderTimeIcon(tod: TimeOfDay) {
  if (tod === 'sunrise') return <Sunrise className="h-3.5 w-3.5 text-amber-300" />;
  if (tod === 'sunset') return <Sunset className="h-3.5 w-3.5 text-orange-400" />;
  if (tod === 'night') return <Moon className="h-3.5 w-3.5 text-sky-300" />;
  return <Sun className="h-3.5 w-3.5 text-amber-300" />;
}

function formatRunDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

interface GameHUDProps {
  telemetry: HudTelemetry;
  progress: SavedProgress;
  selectedLevelId: number;
  selectedCar: CarModelId;
  selectedLivery: CarLivery;
  cameraPreset: CameraPreset;
  weatherMode: WeatherMode;
  muted: boolean;
  dockCollapsed: boolean;
  showOnScreenPedals: boolean;
  onSelectLevel: (levelId: number) => void;
  onSelectCar: (carId: CarModelId) => void;
  onUnlockCar: (carId: CarModelId) => void;
  onSelectLivery: (livery: CarLivery) => void;
  onStartRace: () => void;
  onNextLevel: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onSetCamera: (preset: CameraPreset) => void;
  onCycleWeather: () => void;
  onToggleMute: () => void;
  onToggleDock: () => void;
  onTogglePedals: () => void;
  onTouchChange: (partial: Partial<TouchControlState>) => void;
}

function makeHoldHandlers(
  key: keyof TouchControlState,
  onTouchChange: (partial: Partial<TouchControlState>) => void
) {
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unavailable
      }
      onTouchChange({ [key]: true });
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onTouchChange({ [key]: false });
    },
    onPointerCancel: () => {
      onTouchChange({ [key]: false });
    },
    onContextMenu: (e: ReactPointerEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    },
  };
}

export function GameHUD({
  telemetry,
  progress,
  selectedLevelId,
  selectedCar,
  selectedLivery,
  cameraPreset,
  weatherMode,
  muted,
  dockCollapsed,
  showOnScreenPedals,
  onSelectLevel,
  onSelectCar,
  onUnlockCar,
  onSelectLivery,
  onStartRace,
  onNextLevel,
  onPause,
  onResume,
  onRestart,
  onMainMenu,
  onSetCamera,
  onCycleWeather,
  onToggleMute,
  onToggleDock,
  onTogglePedals,
  onTouchChange,
}: GameHUDProps) {
  const { phase } = telemetry;
  const [menuTab, setMenuTab] = useState<'levels' | 'garage' | 'records'>('levels');
  const [showroomPreview, setShowroomPreview] = useState(false);

  const progressPct =
    telemetry.targetDistanceM > 0
      ? Math.min(100, Math.round((telemetry.distanceM / telemetry.targetDistanceM) * 100))
      : telemetry.bestDistanceM > 0
        ? Math.min(100, Math.round((telemetry.distanceM / telemetry.bestDistanceM) * 100))
        : 0;

  const speedRatio = Math.min(1, Math.max(0, telemetry.speedKmh / 350));
  const dialArcLength = 157; // semicircle r=50 -> pi*50 ~= 157
  const dialDashOffset = dialArcLength * (1 - speedRatio);
  const needleAngleDeg = -90 + speedRatio * 180;

  const totalRunCoins =
    telemetry.runCoins +
    telemetry.distanceCoins +
    telemetry.bonusCoins +
    (phase === 'levelComplete' ? telemetry.rewardCoins : 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between select-none">
      {/* Subtle Boost & Wet-Weather Speed Edge Vignette (no backdrop-blur) */}
      {phase === 'playing' && telemetry.isBoosting && (
        <div
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-150"
          style={{
            boxShadow: 'inset 0 0 85px rgba(56, 189, 248, 0.34)',
          }}
        />
      )}

      {/* Top Compact HUD Bar */}
      <header className="relative z-10 flex flex-wrap items-start justify-between gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
        {/* Left: Brand, Coins, Score & Live Environment Readout */}
        <div className="pointer-events-auto rounded-xl border border-white/12 bg-[#080c14]/90 px-3 py-2 shadow-xl sm:px-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:gap-2.5 sm:text-sm">
            <h1 className="font-display text-sm font-bold tracking-tight text-white sm:text-base whitespace-nowrap">
              Apex City 3D
            </h1>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="flex items-center gap-1 font-mono-tabular font-bold text-amber-400 whitespace-nowrap">
              <Coins className="h-3.5 w-3.5" />
              {telemetry.coins.toLocaleString()}
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:flex items-center gap-1 text-xs font-medium text-slate-300 whitespace-nowrap">
              {renderTimeIcon(telemetry.timeOfDay)}
              {TOD_LABELS[telemetry.timeOfDay]}
              {telemetry.rainActive && (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <CloudRain className="h-3.5 w-3.5 text-sky-400" />
                  <span className="text-sky-300">Rain</span>
                </>
              )}
            </span>
            {phase !== 'menu' && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-tabular font-semibold text-slate-100 whitespace-nowrap">
                  {telemetry.score.toLocaleString()} pts
                </span>
                {telemetry.combo > 1 && (
                  <>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono-tabular font-bold text-sky-400 whitespace-nowrap">
                      {telemetry.combo}x
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right: Showroom / Install Controls on Menu, Distance + Shields + Pause during play */}
        {phase === 'menu' && (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowroomPreview((prev) => !prev)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/14 bg-[#080c14]/90 px-3 py-1.5 text-xs font-semibold text-slate-200 shadow-lg transition-colors hover:border-amber-400/60 hover:text-white"
            >
              {showroomPreview ? <EyeOff className="h-4 w-4 text-amber-400" /> : <Eye className="h-4 w-4 text-sky-400" />}
              <span className="hidden xs:inline">{showroomPreview ? 'Show Menu' : '3D Showroom'}</span>
            </button>
            <PWAInstallButton variant="header" />
          </div>
        )}

        {phase === 'playing' && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/12 bg-[#080c14]/90 px-3 py-2 shadow-xl sm:gap-2.5 sm:px-3.5">
            {/* Current Distance & Best Distance Record */}
            <div className="flex flex-col min-w-[104px] sm:min-w-[152px]">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <span className="flex items-center gap-1 font-semibold text-slate-100">
                  <Flag className="h-3 w-3 text-emerald-400" />
                  {telemetry.distanceM.toLocaleString()} m
                </span>
                {telemetry.targetDistanceM > 0 ? (
                  <span className="text-slate-400">/ {telemetry.targetDistanceM.toLocaleString()}</span>
                ) : (
                  <span className="text-amber-300">Best {telemetry.bestDistanceM.toLocaleString()}</span>
                )}
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                <div
                  className={`h-full transition-all duration-100 ${
                    telemetry.isNewDistanceRecord ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>

            {/* Hull Shields */}
            <div className="flex items-center gap-1" aria-label={`Shields: ${telemetry.shields}`}>
              {Array.from({ length: telemetry.maxShields }).map((_, idx) => (
                <Shield
                  key={idx}
                  className={`h-4 w-4 ${
                    idx < telemetry.shields ? 'fill-amber-400/25 text-amber-400' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              onClick={onCycleWeather}
              className="rounded-md p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              aria-label={WEATHER_LABELS[weatherMode]}
              title={WEATHER_LABELS[weatherMode]}
            >
              <CloudRain className={`h-4 w-4 ${telemetry.rainActive ? 'text-sky-400' : 'text-slate-400'}`} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-md p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              className="rounded-md p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Pause game"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      {/* Upper-Center Animated Record-Breaking & Event Banners */}
      {phase === 'playing' && (telemetry.recordBannerText || telemetry.eventText) && (
        <div className="pointer-events-none relative z-10 flex flex-col items-center gap-1.5 pt-1.5">
          {telemetry.recordBannerText && (
            <div className="animate-record-pop flex items-center gap-2 rounded-xl border border-amber-300/70 bg-[#231705]/95 px-4 py-1.5 font-display text-xs font-extrabold tracking-wide text-amber-300 shadow-xl sm:text-sm">
              <Trophy className="h-4 w-4 text-amber-400 animate-record-badge" />
              <span>{telemetry.recordBannerText}</span>
            </div>
          )}
          {telemetry.eventText && (
            <div
              className={`rounded-lg border px-3 py-1 font-display text-xs font-bold tracking-wide shadow-md sm:text-sm ${
                telemetry.eventAccent === 'red'
                  ? 'border-red-500/45 bg-[#1b0b0f]/94 text-red-300'
                  : telemetry.eventAccent === 'cyan'
                    ? 'border-sky-400/45 bg-[#0a1724]/94 text-sky-300'
                    : 'border-amber-400/45 bg-[#1c1308]/94 text-amber-300'
              }`}
            >
              {telemetry.eventText}
            </div>
          )}
        </div>
      )}

      {/* Center Overlays (Start Menu, Pause, Level Complete, Game Over) */}
      <main className="relative z-10 flex flex-1 items-center justify-center overflow-y-auto px-3 py-2">
        {telemetry.webglLost && (
          <div className="pointer-events-auto max-w-md rounded-2xl border border-red-500/30 bg-[#0d111a]/95 p-6 text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold text-white">Graphics Context Paused</h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL paused temporarily. Tap reload if the 3D scene does not resume automatically.
            </p>
          </div>
        )}

        {!telemetry.webglLost && phase === 'menu' && showroomPreview && (
          <div className="pointer-events-auto mt-auto mb-4 flex items-center gap-3 rounded-xl border border-white/15 bg-[#080c14]/90 px-4 py-2.5 shadow-2xl">
            <span className="font-display text-sm font-bold text-white">
              {CAR_SPECS[selectedCar].name} · {telemetry.levelName}
            </span>
            <button
              type="button"
              onClick={onStartRace}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Race Now
            </button>
          </div>
        )}

        {!telemetry.webglLost && phase === 'menu' && !showroomPreview && (
          <section className="pointer-events-auto w-full max-w-xl rounded-2xl border border-white/15 bg-[#080c14]/88 p-4 shadow-2xl sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Apex City 3D
                </h2>
                <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                  {MAX_LEVEL} circuits · Never Ending Mode · Extreme Hard Mode
                </p>
              </div>
              <div className="text-right font-mono-tabular text-xs text-slate-300">
                <div>
                  High Score: <span className="font-bold text-amber-400">{telemetry.bestScore.toLocaleString()}</span>
                </div>
                <div>
                  Best Distance:{' '}
                  <span className="font-bold text-emerald-400">{telemetry.bestDistanceM.toLocaleString()} m</span>
                </div>
              </div>
            </div>

            {/* Segmented Tab Switcher: Levels vs Garage vs Records */}
            <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#05080f] p-1">
              <button
                type="button"
                onClick={() => setMenuTab('levels')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm whitespace-nowrap ${
                  menuTab === 'levels' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Flag className="h-4 w-4 shrink-0" />
                Levels ({progress.highestUnlockedLevel}/{MAX_LEVEL})
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('garage')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm whitespace-nowrap ${
                  menuTab === 'garage' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Car className="h-4 w-4 shrink-0" />
                Garage
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('records')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm whitespace-nowrap ${
                  menuTab === 'records' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="h-4 w-4 shrink-0" />
                Records
              </button>
            </div>

            {menuTab === 'levels' ? (
              <div className="mt-3 max-h-[40dvh] overflow-y-auto touch-pan-y overscroll-contain pr-1">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {/* Special Modes: Never Ending Mode & Extreme Hard Mode */}
                  <button
                    type="button"
                    onClick={() => onSelectLevel(ENDLESS_LEVEL.id)}
                    className={`flex min-h-[68px] flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                      selectedLevelId === 0
                        ? 'border-sky-400 bg-sky-500/18 text-white'
                        : 'border-white/12 bg-[#060911] text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-display text-sm font-bold">
                        <InfinityIcon className="h-4 w-4 text-sky-400" />
                        {ENDLESS_LEVEL.name}
                      </span>
                      <span className="font-mono-tabular text-[11px] font-semibold text-sky-400">+2c/100m</span>
                    </div>
                    <span className="mt-0.5 text-[11px] text-slate-400">{ENDLESS_LEVEL.subtitle}</span>
                    <div className="mt-1.5 flex w-full items-center gap-1.5 font-mono-tabular text-[11px] text-slate-300">
                      {renderTimeIcon('sunset')}
                      <span>Sunset</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-sky-300">{ENDLESS_LEVEL.challengeTag}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectLevel(EXTREME_LEVEL.id)}
                    className={`flex min-h-[68px] flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                      selectedLevelId === -1
                        ? 'border-rose-400 bg-rose-500/20 text-white'
                        : 'border-rose-500/30 bg-[#12070c] text-slate-200 hover:border-rose-400/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-display text-sm font-bold text-rose-300">
                        <Zap className="h-4 w-4 text-rose-400" />
                        {EXTREME_LEVEL.name}
                      </span>
                      <span className="font-mono-tabular text-[11px] font-semibold text-amber-400">+4c/100m</span>
                    </div>
                    <span className="mt-0.5 text-[11px] text-slate-400">{EXTREME_LEVEL.subtitle}</span>
                    <div className="mt-1.5 flex w-full items-center gap-1.5 font-mono-tabular text-[11px] text-slate-300">
                      {renderTimeIcon('night')}
                      <span>Night</span>
                      <span className="text-slate-600">·</span>
                      <CloudRain className="h-3.5 w-3.5 text-sky-400" />
                      <span className="text-sky-300">Wet Track</span>
                    </div>
                  </button>

                  {RACING_LEVELS.map((lvl) => {
                    const unlocked = lvl.id <= progress.highestUnlockedLevel;
                    const completed = lvl.id < progress.highestUnlockedLevel;
                    const active = selectedLevelId === lvl.id;
                    const tod = lvl.timeOfDay ?? (lvl.isNight ? 'night' : 'day');
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lvl.id)}
                        className={`flex min-h-[76px] flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/18 text-white'
                            : unlocked
                              ? 'border-white/12 bg-[#060911] text-slate-200 hover:border-white/30'
                              : 'border-white/6 bg-[#060911]/55 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold leading-snug">{lvl.name}</span>
                          {!unlocked ? (
                            <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                          ) : (
                            <span className="flex items-center gap-1 font-mono-tabular text-[11px] text-amber-400 shrink-0">
                              {completed && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                              +{lvl.rewardCoins}c
                            </span>
                          )}
                        </div>
                        <span className="mt-0.5 text-[11px] text-slate-400">{lvl.subtitle}</span>
                        <div className="mt-1.5 flex w-full items-center justify-between gap-2 font-mono-tabular text-[11px]">
                          <span className="flex items-center gap-1 text-slate-300">
                            {renderTimeIcon(tod)}
                            <span>{THEME_LABELS[lvl.trackTheme]}</span>
                            <span className="text-slate-600">·</span>
                            <span>{TOD_LABELS[tod]}</span>
                            {lvl.isRainy && <CloudRain className="ml-0.5 h-3 w-3 text-sky-400" />}
                          </span>
                          <span className={unlocked ? 'text-sky-400' : 'text-slate-500'}>
                            {lvl.targetDistanceM.toLocaleString()} m
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : menuTab === 'records' ? (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2 border-b border-white/10 pb-3 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Highest Score</div>
                    <div className="font-mono-tabular text-base font-bold text-amber-400">
                      {progress.bestScore.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Best Distance</div>
                    <div className="font-mono-tabular text-base font-bold text-emerald-400">
                      {progress.bestDistanceM.toLocaleString()} m
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Total Races</div>
                    <div className="font-mono-tabular text-base font-bold text-white">
                      {progress.totalRaces.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Career Distance</div>
                    <div className="font-mono-tabular text-base font-bold text-sky-400">
                      {(progress.totalDistanceM / 1000).toFixed(1)} km
                    </div>
                  </div>
                </div>

                <div className="max-h-[30dvh] overflow-y-auto touch-pan-y overscroll-contain pr-1">
                  {progress.leaderboard.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Complete a race or survival run to set your first Personal Best Leaderboard record.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/8">
                      {progress.leaderboard.map((entry, idx) => (
                        <div key={entry.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`w-6 shrink-0 font-mono-tabular font-bold ${
                                idx === 0
                                  ? 'text-amber-400'
                                  : idx === 1
                                    ? 'text-slate-200'
                                    : idx === 2
                                      ? 'text-orange-400'
                                      : 'text-slate-500'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-display font-semibold text-white">
                                {entry.modeName}
                              </div>
                              <div className="truncate text-[11px] text-slate-400">
                                {entry.carName} · {entry.topSpeedKmh} km/h · {formatRunDate(entry.timestamp)}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right font-mono-tabular">
                            <div className="font-bold text-amber-300">{entry.score.toLocaleString()} pts</div>
                            <div className="text-[11px] text-emerald-400">{entry.distanceM.toLocaleString()} m</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {/* Car Cards */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(Object.keys(CAR_SPECS) as CarModelId[]).map((carKey) => {
                    const spec = CAR_SPECS[carKey];
                    const unlocked = progress.unlockedCars.includes(carKey);
                    const active = selectedCar === carKey;
                    const canAfford = progress.coins >= spec.costCoins;

                    return (
                      <div
                        key={carKey}
                        className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                          active
                            ? 'border-sky-400 bg-sky-500/18'
                            : 'border-white/12 bg-[#060911]'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-white">{spec.name}</div>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{spec.tagline}</p>
                          <div className="mt-2 space-y-1 text-[10px] text-slate-300 font-mono-tabular">
                            <div>Top: {spec.maxSpeedKmh} km/h</div>
                            <div>Accel: {spec.accelRate}/10 · Steer: {spec.handling}/10</div>
                          </div>
                        </div>

                        <div className="mt-3">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onSelectCar(carKey)}
                              className={`min-h-[38px] w-full rounded-lg py-1.5 text-xs font-bold transition-colors ${
                                active
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'border border-white/15 bg-white/5 text-white hover:bg-white/15'
                              }`}
                            >
                              {active ? 'Selected' : 'Select Car'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onUnlockCar(carKey)}
                              className={`flex min-h-[38px] w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                                canAfford
                                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                  : 'border border-white/10 bg-white/5 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Coins className="h-3.5 w-3.5" />
                              Unlock {spec.costCoins}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Metallic Paint Swatches */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#060911] px-3 py-2">
                  <span className="text-xs font-medium text-slate-300">Metallic Paint</span>
                  <div className="flex items-center gap-2">
                    {(Object.keys(CAR_LIVERIES) as CarLivery[]).map((key) => {
                      const liv = CAR_LIVERIES[key];
                      const active = selectedLivery === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onSelectLivery(key)}
                          className={`flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? 'border-white/70 bg-white/15 text-white'
                              : 'border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-sm border border-white/40"
                            style={{ backgroundColor: liv.swatchCss }}
                          />
                          <span className="hidden sm:inline">{liv.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Primary Start Race + Weather + Install Row */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onStartRace}
                className="flex min-h-[46px] flex-1 min-w-[150px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-display text-base font-bold text-slate-950 shadow-lg transition-colors hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Race
              </button>
              <button
                type="button"
                onClick={onCycleWeather}
                className="flex min-h-[46px] items-center gap-1.5 rounded-xl border border-white/14 bg-[#060911] px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white"
              >
                <CloudRain className={`h-4 w-4 ${telemetry.rainActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>{WEATHER_LABELS[weatherMode]}</span>
              </button>
              <PWAInstallButton variant="menu" />
              <button
                type="button"
                onClick={onToggleMute}
                className="flex min-h-[46px] items-center justify-center rounded-xl border border-white/14 bg-[#060911] px-3.5 py-2.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
            </div>
          </section>
        )}

        {phase === 'paused' && (
          <section className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/15 bg-[#080c14]/94 p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Race Paused</h2>
            <p className="mt-1.5 font-mono-tabular text-xs text-slate-400">
              {telemetry.levelName} · {telemetry.distanceM.toLocaleString()} m
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#060911] px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Level
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
              >
                Back to Garage
              </button>
            </div>
          </section>
        )}

        {phase === 'levelComplete' && (
          <section className="pointer-events-auto w-full max-w-md rounded-2xl border border-emerald-400/40 bg-[#080c14]/95 p-5 shadow-2xl sm:p-6">
            {(telemetry.isNewBest || telemetry.isNewDistanceRecord) && (
              <div className="animate-record-pop mb-3 flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300">
                <Trophy className="h-4 w-4 shrink-0 text-amber-400 animate-record-badge" />
                <span>
                  {telemetry.isNewBest && telemetry.isNewDistanceRecord
                    ? 'New High Score & Distance Record!'
                    : telemetry.isNewBest
                      ? 'New Personal High Score!'
                      : 'New Best Distance Record!'}
                </span>
              </div>
            )}

            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl font-extrabold text-emerald-400">Level Complete!</h2>
              <span className="font-mono-tabular text-xs text-slate-400">{telemetry.levelName}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-white/10 py-4">
              <div>
                <div className="text-xs text-slate-400">Score</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-white">
                  {telemetry.score.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400 font-mono-tabular">
                  Best: {telemetry.bestScore.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Coins Earned</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono-tabular text-2xl font-bold text-amber-400">
                  <Coins className="h-5 w-5" />
                  +{totalRunCoins.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400 font-mono-tabular">
                  {telemetry.runCoins} pickup · {telemetry.distanceCoins} dist · {telemetry.bonusCoins + telemetry.rewardCoins} bonus
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Distance / Best</div>
                <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-emerald-400">
                  {telemetry.distanceM.toLocaleString()} m · Best {telemetry.bestDistanceM.toLocaleString()} m
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Top Speed / Rank</div>
                <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-sky-400">
                  {telemetry.topSpeedKmh} km/h{telemetry.leaderboardRank ? ` · #${telemetry.leaderboardRank}` : ''}
                </div>
              </div>
            </div>

            {telemetry.challengeBonuses.length > 0 && (
              <div className="mt-3 flex items-start gap-2 text-xs text-sky-300">
                <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>{telemetry.challengeBonuses.join(' · ')}</span>
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              {telemetry.levelId > 0 && telemetry.levelId < MAX_LEVEL ? (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300"
                >
                  Next Level ({telemetry.levelId + 1}/{MAX_LEVEL})
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <RotateCcw className="h-4 w-4" />
                  Replay Legend Finale
                </button>
              )}
              <button
                type="button"
                onClick={onMainMenu}
                className="min-h-[46px] rounded-xl border border-white/12 bg-[#060911] px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                Garage
              </button>
            </div>
          </section>
        )}

        {phase === 'gameover' && (
          <section className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#080c14]/95 p-5 shadow-2xl sm:p-6">
            {(telemetry.isNewBest || telemetry.isNewDistanceRecord) && (
              <div className="animate-record-pop mb-3 flex items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300">
                <Trophy className="h-4 w-4 shrink-0 text-amber-400 animate-record-badge" />
                <span>
                  {telemetry.isNewBest && telemetry.isNewDistanceRecord
                    ? 'New High Score & Distance Record!'
                    : telemetry.isNewBest
                      ? 'New Personal High Score!'
                      : 'New Best Distance Record!'}
                </span>
              </div>
            )}

            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl font-extrabold text-white">Game Over</h2>
              <span className="font-mono-tabular text-xs text-slate-400">
                {telemetry.leaderboardRank ? `Personal Rank #${telemetry.leaderboardRank}` : telemetry.levelName}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-white/10 py-4">
              <div>
                <div className="text-xs text-slate-400">Score</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-amber-400">
                  {telemetry.score.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400 font-mono-tabular">
                  High: {telemetry.bestScore.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Distance</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-white">
                  {telemetry.distanceM.toLocaleString()} m
                </div>
                <div className="text-[11px] text-emerald-400 font-mono-tabular">
                  Record: {telemetry.bestDistanceM.toLocaleString()} m
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Coins Earned</div>
                <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-amber-300">
                  +{totalRunCoins} (Total {telemetry.coins.toLocaleString()})
                </div>
                <div className="text-[10px] text-slate-400 font-mono-tabular">
                  {telemetry.runCoins} pickup · {telemetry.distanceCoins} dist · {telemetry.bonusCoins} bonus
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Top Speed &amp; Weaves</div>
                <div className="mt-0.5 font-mono-tabular text-sm font-semibold text-sky-400">
                  {telemetry.topSpeedKmh} km/h · {telemetry.nearMisses} near
                </div>
              </div>
            </div>

            {telemetry.challengeBonuses.length > 0 && (
              <div className="mt-3 flex items-start gap-2 text-xs text-sky-300">
                <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>{telemetry.challengeBonuses.join(' · ')}</span>
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Race
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="min-h-[46px] rounded-xl border border-white/12 bg-[#060911] px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                Menu
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Bottom Controls: Android Multi-Touch Steering + Analog-Digital Racing Dashboard */}
      {phase === 'playing' && (
        <footer className="relative z-10 flex flex-col items-center px-3 pb-3 sm:px-5 sm:pb-4">
          {showOnScreenPedals && (
            <div className="pointer-events-none mb-2 flex w-full max-w-6xl items-end justify-between gap-2">
              {/* Left & Right Steering Controls */}
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  {...makeHoldHandlers('left', onTouchChange)}
                  className="touch-none flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-[#080c14]/92 text-white shadow-xl active:bg-amber-500 active:text-slate-950 sm:h-16 sm:w-16"
                  aria-label="Steer Left"
                >
                  <ChevronLeft className="h-8 w-8" />
                </button>
                <button
                  type="button"
                  {...makeHoldHandlers('right', onTouchChange)}
                  className="touch-none flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-[#080c14]/92 text-white shadow-xl active:bg-amber-500 active:text-slate-950 sm:h-16 sm:w-16"
                  aria-label="Steer Right"
                >
                  <ChevronRight className="h-8 w-8" />
                </button>
              </div>

              {/* Brake, Nitro, and Accelerate Pedals */}
              <div className="pointer-events-auto flex items-end gap-2">
                <button
                  type="button"
                  {...makeHoldHandlers('brake', onTouchChange)}
                  className={`touch-none flex h-14 min-w-[60px] flex-col items-center justify-center rounded-2xl border px-3 font-display text-xs font-bold shadow-xl sm:h-16 sm:min-w-[70px] ${
                    telemetry.isBraking
                      ? 'border-red-400 bg-red-500 text-white'
                      : 'border-red-500/45 bg-[#1b0b0f]/92 text-red-300 active:bg-red-500 active:text-white'
                  }`}
                  aria-label="Brake"
                >
                  <span>BRAKE</span>
                </button>
                <button
                  type="button"
                  {...makeHoldHandlers('boost', onTouchChange)}
                  className={`touch-none flex h-12 flex-col items-center justify-center rounded-2xl border px-3 font-display text-[11px] font-bold shadow-xl sm:h-14 ${
                    telemetry.isBoosting
                      ? 'border-sky-300 bg-sky-400 text-slate-950'
                      : 'border-sky-400/45 bg-[#0a1724]/92 text-sky-300 active:bg-sky-400 active:text-slate-950'
                  }`}
                  aria-label="Nitro Boost"
                >
                  <Flame className="h-4 w-4" />
                  <span>NITRO</span>
                </button>
                <button
                  type="button"
                  {...makeHoldHandlers('accelerate', onTouchChange)}
                  className={`touch-none flex h-16 min-w-[72px] flex-col items-center justify-center rounded-2xl border px-3.5 font-display text-xs font-extrabold shadow-xl sm:h-[72px] sm:min-w-[84px] ${
                    telemetry.isAccelerating
                      ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                      : 'border-emerald-400/45 bg-[#081a14]/92 text-emerald-300 active:bg-emerald-400 active:text-slate-950'
                  }`}
                  aria-label="Accelerate"
                >
                  <span>GAS</span>
                </button>
              </div>
            </div>
          )}

          {/* Collapsible Dashboard Toggle */}
          <button
            type="button"
            onClick={onToggleDock}
            className="pointer-events-auto mb-1 flex items-center gap-1 rounded-lg border border-white/12 bg-[#080c14]/92 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 transition-colors hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show Dashboard
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Hide Dock
              </>
            )}
          </button>

          {/* Premium Analog-Digital Car Dashboard Dock */}
          <div
            className={`pointer-events-auto w-full max-w-[800px] rounded-2xl border border-white/14 bg-[#080c14]/94 px-3.5 py-2 shadow-2xl transition-transform duration-200 ${
              dockCollapsed
                ? 'translate-y-28 pointer-events-none opacity-0 h-0 py-0 overflow-hidden'
                : 'translate-y-0 opacity-100'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* SVG Tachometer Dial + Digital Readout + Gear */}
              <div className="flex items-center gap-3">
                <div className="relative flex h-[54px] w-[96px] shrink-0 items-end justify-center">
                  <svg viewBox="0 0 120 68" className="h-full w-full overflow-visible" aria-hidden="true">
                    {/* Track Arc */}
                    <path
                      d="M 10 60 A 50 50 0 0 1 110 60"
                      fill="none"
                      stroke="#1e293b"
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                    {/* Redline Zone Arc */}
                    <path
                      d="M 96 24 A 50 50 0 0 1 110 60"
                      fill="none"
                      stroke="rgba(239, 68, 68, 0.35)"
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                    {/* Active Speed Sweep Arc */}
                    <path
                      d="M 10 60 A 50 50 0 0 1 110 60"
                      fill="none"
                      stroke={telemetry.isBoosting ? '#38bdf8' : telemetry.isBraking ? '#ef4444' : '#10b981'}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={dialArcLength}
                      strokeDashoffset={dialDashOffset}
                    />
                    {/* Speedometer Needle */}
                    <g transform={`translate(60 60) rotate(${needleAngleDeg})`}>
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="-41"
                        stroke={telemetry.isBoosting ? '#7dd3fc' : '#f59e0b'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="0" cy="0" r="4" fill="#f8fafc" />
                    </g>
                  </svg>
                </div>

                <div className="flex flex-col">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-2xl font-extrabold text-white font-mono-tabular sm:text-3xl leading-none">
                      {telemetry.speedKmh}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">km/h</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] font-mono-tabular">
                    <span className="font-bold text-amber-400">GEAR {telemetry.gear}</span>
                    {telemetry.speedRampKmh > 0 && (
                      <span className="text-sky-400">+{telemetry.speedRampKmh}</span>
                    )}
                    {telemetry.isBoosting && <span className="font-bold text-sky-300">BOOST</span>}
                    {telemetry.isBraking && <span className="font-bold text-red-400">BRAKE</span>}
                  </div>
                </div>
              </div>

              {/* Nitro Charge Gauge */}
              <div className="flex min-w-[105px] flex-1 max-w-[185px] flex-col gap-1">
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Flame className={`h-3 w-3 ${telemetry.isBoosting ? 'text-sky-400' : 'text-amber-400'}`} />
                    Nitro Boost
                  </span>
                  <span className="font-mono-tabular text-slate-200">{telemetry.nitro}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-800">
                  <div
                    className={`h-full transition-all duration-75 ${
                      telemetry.isBoosting ? 'bg-sky-400' : 'bg-amber-500'
                    }`}
                    style={{ width: `${telemetry.nitro}%` }}
                  />
                </div>
              </div>

              {/* Camera Switcher + Pedals Toggle + Restart */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#05080f] p-0.5">
                  <Camera className="mx-1 h-3.5 w-3.5 text-slate-400 hidden sm:block" />
                  {(['chase', 'hood', 'cinematic'] as CameraPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onSetCamera(preset)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors whitespace-nowrap ${
                        cameraPreset === preset
                          ? 'bg-white/15 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {preset === 'cinematic' ? 'Wide' : preset}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onTogglePedals}
                  className="hidden md:inline-flex rounded-lg border border-white/10 bg-[#05080f] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  {showOnScreenPedals ? 'Hide Pedals' : 'Show Pedals'}
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="rounded-lg border border-white/10 bg-[#05080f] p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Restart level"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}
      <OfflineIndicator />
    </div>
  );
}
