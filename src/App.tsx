import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioCalibrationScreen } from './components/AudioCalibrationScreen';
import { GameHud } from './components/GameHud';
import { HangarScreen } from './components/HangarScreen';
import { Menus } from './components/Menus';
import { NebulaCanvas } from './components/NebulaCanvas';
import { SettingsScreen } from './components/SettingsScreen';
import { TutorialTip, type ActiveTutorialTip } from './components/TutorialTip';
import { WebcamPanel } from './components/WebcamPanel';
import { AUDIO_SLOT_LABELS, POWERS, getLevelById, getUpgradeCost } from './data/gameData';
import { useAudioCommands } from './hooks/useAudioCommands';
import { useTracking } from './hooks/useTracking';
import { useUnifiedCommands } from './hooks/useUnifiedCommands';
import type {
  AudioCommandSlot,
  AudioDetectedKind,
  AudioSettings,
  GameSettings,
  HudSnapshot,
  LevelResult,
  PlayerProgress,
  PowerId,
  RecognitionSource,
  ScreenState,
  ShipCosmetics,
  ShipUpgrades,
  WeaponId,
} from './types/game';
import { soundEngine } from './utils/sound';
import {
  loadProgress,
  loadSettings,
  resetProgress,
  saveProgress,
  saveSettings,
} from './utils/storage';

const INITIAL_HUD: HudSnapshot = {
  hp: 105,
  maxHp: 105,
  shield: 100,
  maxShield: 100,
  energy: 100,
  maxEnergy: 100,
  score: 0,
  levelId: 1,
  shipGen: 1,
  asteroidsDestroyed: 0,
  targetAsteroids: 12,
  enemiesDestroyed: 0,
  targetEnemies: 0,
  activeWeapon: 'laser',
  missileAmmo: 18,
  shieldActive: false,
  shieldTimeLeft: 0,
  overdriveActive: false,
  boostActive: false,
  cooldowns: {
    shield: 0,
    plasmaBarrage: 0,
    overdrive: 0,
    missiles: 0,
    shockwave: 0,
    nova: 0,
  },
  boss: null,
  bossIntroActive: false,
  activeNotice: null,
};

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('MAIN_MENU');
  const [levelId, setLevelId] = useState(1);
  const [pendingLevelId, setPendingLevelId] = useState<number | null>(null);
  const [runId, setRunId] = useState(0);
  const [activeWeapon, setActiveWeapon] = useState<WeaponId>('laser');
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastResult, setLastResult] = useState<LevelResult | null>(null);
  const [upgradeGen, setUpgradeGen] = useState<number | null>(null);
  const [gameOverInfo, setGameOverInfo] = useState({ score: 0, levelId: 1 });
  const [audioToast, setAudioToast] = useState<string | null>(null);
  const [settingsReturnTo, setSettingsReturnTo] = useState<ScreenState>('MAIN_MENU');
  const [settingsSection, setSettingsSection] = useState<'controls' | 'general'>('controls');

  const actionQueueRef = useRef<{ activatePower: PowerId | null }>({
    activatePower: null,
  });
  const screenRef = useRef<ScreenState>(screen);
  const audioSettingsRef = useRef<AudioSettings>(settings.audio);
  const progressRef = useRef<PlayerProgress>(progress);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  useEffect(() => {
    audioSettingsRef.current = settings.audio;
  }, [settings.audio]);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const showAudioToast = useCallback((msg: string) => {
    setAudioToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setAudioToast(null);
      toastTimerRef.current = null;
    }, 2000);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleUpdateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setSettings((prev) => {
      const next: GameSettings = {
        ...prev,
        audio: {
          ...prev.audio,
          ...patch,
          commands: patch.commands
            ? { ...prev.audio.commands, ...patch.commands }
            : prev.audio.commands,
        },
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleDispatchCommand = useCallback(
    (slot: AudioCommandSlot, _kind: AudioDetectedKind, source: RecognitionSource) => {
      const curScreen = screenRef.current;
      const aCfg = audioSettingsRef.current;
      const cfg = aCfg.commands[slot];
      if (!cfg?.enabled) return;
      const isClap = slot === 'singleClap' || slot === 'doubleClap';
      if (isClap && !aCfg.clapsEnabled) return;
      if (!isClap && !aCfg.snapsEnabled) return;
      if (curScreen === 'AUDIO_CALIBRATION') {
        soundEngine.playCommandConfirm();
        return;
      }
      if (curScreen !== 'PLAYING') return;
      const srcLabel = source === 'GESTURE' ? 'HAND GESTURE' : 'AUDIO';
      const def = POWERS[cfg.action];
      if (!progressRef.current.unlockedPowers.includes(cfg.action)) {
        showAudioToast(`${AUDIO_SLOT_LABELS[slot].gesture} (${srcLabel}): ${def.name} locked (${def.unlockHint})`);
        actionQueueRef.current.activatePower = cfg.action;
        return;
      }
      soundEngine.playCommandConfirm();
      showAudioToast(`${AUDIO_SLOT_LABELS[slot].gesture} (${srcLabel}) → ${def.shortName}`);
      actionQueueRef.current.activatePower = cfg.action;
    },
    [showAudioToast]
  );

  const { ingestCommand, lastTrigger: lastUnifiedTrigger } = useUnifiedCommands({
    onDispatch: handleDispatchCommand,
  });

  const handleAudioCommand = useCallback(
    (slot: AudioCommandSlot, kind: AudioDetectedKind) => {
      ingestCommand(slot, kind, 'AUDIO', 1.0);
    },
    [ingestCommand]
  );

  const handleVisualGesture = useCallback(
    (slot: AudioCommandSlot, kind: 'CLAP' | 'SNAP', confidence: number) => {
      if (!audioSettingsRef.current.gestureEnabled) return;
      ingestCommand(slot, kind, 'GESTURE', confidence);
    },
    [ingestCommand]
  );

  const handlePreviewMicBlocked = useCallback(() => {
    handleUpdateAudioSettings({ gestureEnabled: true });
    showAudioToast('Preview blocked mic — AI hand-gesture clap/snap enabled');
  }, [handleUpdateAudioSettings, showAudioToast]);

  const {
    monitorState: audioMonitor,
    isCalibratingQuiet,
    enableMic,
    disableMic,
    resumeAudio,
    calibrateQuietSample,
    setCalibrationMode,
    getAnalyserData,
  } = useAudioCommands({
    audioSettings: settings.audio,
    onCommand: handleAudioCommand,
    onNoiseCalibrated: handleUpdateAudioSettings,
    onPreviewBlocked: handlePreviewMicBlocked,
  });

  useEffect(() => {
    setCalibrationMode(screen === 'AUDIO_CALIBRATION');
  }, [screen, setCalibrationMode]);

  const {
    videoRef,
    previewCanvasRef,
    trackingRef,
    trackingStatus,
    cameraStatus,
    errorMessage,
    enableCamera,
  } = useTracking(settings, handleVisualGesture);

  useEffect(() => {
    soundEngine.configure(settings.muted, settings.sfxVolume);
  }, [settings.muted, settings.sfxVolume]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        setScreen((cur) => {
          if (cur === 'PLAYING') return 'PAUSED';
          if (cur === 'PAUSED') return 'PLAYING';
          return cur;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const launchLevelNow = useCallback(
    (targetLevelId: number) => {
      setPendingLevelId(null);
      setLevelId(targetLevelId);
      setActiveWeapon('laser');
      setLastResult(null);
      setRunId((id) => id + 1);
      setScreen('PLAYING');
      if (settings.controlMode === 'GESTURE' && cameraStatus === 'idle') {
        void enableCamera();
      }
    },
    [cameraStatus, enableCamera, settings.controlMode]
  );

  const handleStartLevel = useCallback(
    (targetLevelId: number) => {
      launchLevelNow(targetLevelId);
    },
    [launchLevelNow]
  );

  const handleSkipAudioControls = useCallback(() => {
    handleUpdateAudioSettings({ skipped: true });
    disableMic();
    if (pendingLevelId !== null) {
      launchLevelNow(pendingLevelId);
    } else {
      setScreen('MAIN_MENU');
    }
  }, [disableMic, handleUpdateAudioSettings, launchLevelNow, pendingLevelId]);

  const handleFinishAudioCalibration = useCallback(() => {
    const target = pendingLevelId ?? progressRef.current.highestUnlockedLevel;
    launchLevelNow(target);
  }, [launchLevelNow, pendingLevelId]);

  const handleExitAudioCalibration = useCallback(() => {
    setPendingLevelId(null);
    if (!settings.audio.enabled || settings.audio.skipped) {
      disableMic();
    }
    setScreen(settingsReturnTo === 'PAUSED' ? 'SETTINGS' : 'MAIN_MENU');
  }, [disableMic, settings.audio.enabled, settings.audio.skipped, settingsReturnTo]);

  const handleRestartLevel = useCallback(() => {
    setRunId((id) => id + 1);
    setScreen('PLAYING');
  }, []);

  const handleLevelComplete = useCallback((result: LevelResult) => {
    setLastResult(result);
    setUpgradeGen(result.newlyUnlockedShipGen);
    setScreen('LEVEL_COMPLETE');
    setProgress((prev) => {
      const levelDef = getLevelById(result.levelId);
      const nextCompleted = Array.from(
        new Set([...prev.completedLevels, result.levelId])
      );
      const nextWeapons = Array.from(
        new Set([...prev.unlockedWeapons, ...levelDef.unlockWeapons])
      );
      const nextPowers = Array.from(
        new Set([...prev.unlockedPowers, ...levelDef.unlockPowers])
      );
      const nextBest = { ...prev.bestScores };
      nextBest[result.levelId] = Math.max(
        nextBest[result.levelId] ?? 0,
        result.score
      );
      const next: PlayerProgress = {
        ...prev,
        highestUnlockedLevel: Math.min(
          10,
          Math.max(prev.highestUnlockedLevel, result.levelId + 1)
        ),
        completedLevels: nextCompleted,
        unlockedShipGen: Math.min(10, Math.max(prev.unlockedShipGen, levelDef.unlockShipGen)),
        unlockedWeapons: nextWeapons,
        unlockedPowers: nextPowers,
        energyCores: prev.energyCores + result.coresEarned,
        bestScores: nextBest,
        totalKills: prev.totalKills + result.enemiesDestroyed,
        totalAsteroids: prev.totalAsteroids + result.asteroidsDestroyed,
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleGameOver = useCallback((score: number, reachedLevel: number) => {
    setGameOverInfo({ score, levelId: reachedLevel });
    setScreen('GAME_OVER');
    setProgress((prev) => {
      const nextBest = { ...prev.bestScores };
      nextBest[reachedLevel] = Math.max(nextBest[reachedLevel] ?? 0, score);
      const next = { ...prev, bestScores: nextBest };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleUpgradeWeapon = useCallback(() => {
    setProgress((prev) => {
      const cost = 40 + prev.weaponTier * 45;
      if (prev.weaponTier >= 3 || prev.energyCores < cost) return prev;
      const next = {
        ...prev,
        weaponTier: prev.weaponTier + 1,
        energyCores: prev.energyCores - cost,
      };
      saveProgress(next);
      soundEngine.playPickup();
      return next;
    });
  }, []);

  const handleUpgradeShield = useCallback(() => {
    setProgress((prev) => {
      const cost = 40 + prev.shieldTier * 45;
      if (prev.shieldTier >= 3 || prev.energyCores < cost) return prev;
      const next = {
        ...prev,
        shieldTier: prev.shieldTier + 1,
        energyCores: prev.energyCores - cost,
      };
      saveProgress(next);
      soundEngine.playPickup();
      return next;
    });
  }, []);

  const handleEquipShip = useCallback((gen: number) => {
    setProgress((prev) => {
      if (gen < 1 || gen > prev.unlockedShipGen) return prev;
      const next = { ...prev, equippedShipGen: gen };
      saveProgress(next);
      soundEngine.playCommandConfirm();
      return next;
    });
  }, []);

  const handleUpgradeStat = useCallback((key: keyof ShipUpgrades) => {
    setProgress((prev) => {
      const current = prev.shipUpgrades[key] ?? 0;
      const cost = getUpgradeCost(key, current);
      if (current >= 3 || prev.energyCores < cost) return prev;
      const nextUpgrades: ShipUpgrades = { ...prev.shipUpgrades, [key]: current + 1 };
      const next: PlayerProgress = {
        ...prev,
        shipUpgrades: nextUpgrades,
        weaponTier: key === 'weapon' ? nextUpgrades.weapon : prev.weaponTier,
        shieldTier: key === 'shield' ? nextUpgrades.shield : prev.shieldTier,
        energyCores: prev.energyCores - cost,
      };
      saveProgress(next);
      soundEngine.playPickup();
      return next;
    });
  }, []);

  const handleUpdateCosmetics = useCallback((patch: Partial<ShipCosmetics>) => {
    setProgress((prev) => {
      const next: PlayerProgress = {
        ...prev,
        cosmetics: { ...prev.cosmetics, ...patch },
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleDismissTip = useCallback((tipId: string) => {
    setProgress((prev) => {
      if (prev.seenTips.includes(tipId)) return prev;
      const next: PlayerProgress = {
        ...prev,
        seenTips: [...prev.seenTips, tipId],
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleSkipAllTutorials = useCallback(() => {
    handleUpdateSettings({ showTutorials: false });
  }, [handleUpdateSettings]);

  const handleResetTutorials = useCallback(() => {
    handleUpdateSettings({ showTutorials: true });
    setProgress((prev) => {
      const next: PlayerProgress = { ...prev, seenTips: [] };
      saveProgress(next);
      return next;
    });
  }, [handleUpdateSettings]);

  const handleOpenSettings = useCallback((from: ScreenState, section: 'controls' | 'general') => {
    setSettingsReturnTo(from);
    setSettingsSection(section);
    setScreen('SETTINGS');
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetProgress();
    setProgress(fresh);
    setLevelId(1);
    setActiveWeapon('laser');
  }, []);

  const handleTriggerPower = useCallback((power: PowerId) => {
    actionQueueRef.current.activatePower = power;
  }, []);

  const handleProceedAfterUpgrade = useCallback(() => {
    if (lastResult && !lastResult.campaignComplete) {
      handleStartLevel(Math.min(10, lastResult.levelId + 1));
    } else {
      setScreen('ARMORY');
    }
  }, [handleStartLevel, lastResult]);

  // Progressive contextual tip — at most ONE calm tip on screen at any time
  let activeTip: ActiveTutorialTip | null = null;
  if (screen === 'PLAYING' && settings.showTutorials) {
    const seen = new Set(progress.seenTips);
    if (hud.boss && !seen.has('first_boss')) {
      activeTip = {
        id: 'first_boss',
        title: 'Boss Encounter',
        instruction: 'Watch the firing pattern and use your shield when attacks close in.',
        visual: 'boss',
      };
    } else if (!seen.has('first_launch')) {
      activeTip =
        settings.controlMode === 'GESTURE'
          ? {
              id: 'first_launch',
              title: 'Move & Fire',
              instruction: 'Slide your left hand to steer. Pinch your right hand to fire.',
              visual: 'move_fire_hand',
            }
          : {
              id: 'first_launch',
              title: 'Move & Fire',
              instruction: 'Move your mouse or arrow keys to steer. Click or hold Space to fire.',
              visual: 'move_fire_mouse',
            };
    } else if (progress.unlockedPowers.includes('shield') && !seen.has('unlock_shield')) {
      activeTip = {
        id: 'unlock_shield',
        title: 'Energy Shield Unlocked',
        instruction: 'Tap Shield, press Q, or clap once to protect your ship.',
        visual: 'shield',
      };
    } else if (progress.unlockedPowers.includes('plasmaBarrage') && !seen.has('unlock_barrage')) {
      activeTip = {
        id: 'unlock_barrage',
        title: 'Plasma Barrage Unlocked',
        instruction: 'Fires a wide five-shot volley. Tap it or clap twice.',
        visual: 'barrage',
      };
    } else if (progress.unlockedPowers.includes('shockwave') && !seen.has('unlock_shockwave')) {
      activeTip = {
        id: 'unlock_shockwave',
        title: 'Sonic Shockwave Unlocked',
        instruction: 'Clears nearby threats and incoming shots. Tap it or snap once.',
        visual: 'shockwave',
      };
    } else if (progress.unlockedPowers.includes('nova') && !seen.has('unlock_nova')) {
      activeTip = {
        id: 'unlock_nova',
        title: 'Nova Burst Unlocked',
        instruction: 'Releases a powerful wide blast. Tap it or snap twice.',
        visual: 'nova',
      };
    } else if (progress.unlockedShipGen >= 2 && !seen.has('first_new_ship')) {
      activeTip = {
        id: 'first_new_ship',
        title: 'New Spacecraft Ready',
        instruction: 'Visit the Hangar anytime to switch between unlocked ships and upgrade them.',
        visual: 'ship',
      };
    }
  }

  const showHud = screen === 'PLAYING' || screen === 'PAUSED';
  const isAudioCalibration = screen === 'AUDIO_CALIBRATION';
  const isHangar = screen === 'ARMORY';
  const isSettings = screen === 'SETTINGS';
  const micLive =
    audioMonitor.status === 'CONNECTED' &&
    audioMonitor.streamActive &&
    settings.audio.enabled &&
    !settings.audio.skipped;
  const gestureCmdLive = settings.audio.gestureEnabled && cameraStatus === 'ready';
  const recognitionSourceLabel =
    micLive && gestureCmdLive
      ? 'AUDIO + GESTURE'
      : micLive
        ? 'AUDIO'
        : gestureCmdLive
          ? 'HAND GESTURE'
          : 'OFF';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#03050d] text-slate-100">
      <video ref={videoRef} playsInline muted className="hidden" aria-hidden="true" />

      {/* Keep gameplay rendering completely separated from the dedicated Audio Calibration Control Room */}
      {!isAudioCalibration && (
        <>
          <NebulaCanvas
            screen={screen}
            levelId={levelId}
            runId={runId}
            activeWeapon={activeWeapon}
            onSelectWeapon={setActiveWeapon}
            settings={settings}
            progress={progress}
            trackingRef={trackingRef}
            actionQueueRef={actionQueueRef}
            onHudUpdate={setHud}
            onLevelComplete={handleLevelComplete}
            onGameOver={handleGameOver}
          />

          <div className="pointer-events-none fixed inset-0 z-10 holo-scanline opacity-35" />
        </>
      )}

      {isAudioCalibration && (
        <AudioCalibrationScreen
          audioSettings={settings.audio}
          audioMonitor={audioMonitor}
          isCalibratingQuiet={isCalibratingQuiet}
          pendingMission={pendingLevelId}
          getAnalyserData={getAnalyserData}
          onUpdateAudioSettings={handleUpdateAudioSettings}
          onEnableMic={() => {
            const requestPromise = enableMic();
            handleUpdateAudioSettings({ enabled: true, skipped: false });
            return requestPromise;
          }}
          onDisableMic={disableMic}
          onResumeAudio={resumeAudio}
          onCalibrateQuiet={calibrateQuietSample}
          onSaveSettings={() => saveSettings(settings)}
          onStartMission={handleFinishAudioCalibration}
          onSkipAudio={handleSkipAudioControls}
          onExit={handleExitAudioCalibration}
        />
      )}

      {showHud && (
        <GameHud
          hud={hud}
          progress={progress}
          audioSettings={settings.audio}
          audioMonitor={audioMonitor}
          recognitionSourceLabel={recognitionSourceLabel}
          lastCommandSource={
            lastUnifiedTrigger && performance.now() - lastUnifiedTrigger.at < 1800
              ? lastUnifiedTrigger.source
              : null
          }
          muted={settings.muted}
          onToggleMute={() => handleUpdateSettings({ muted: !settings.muted })}
          onPause={() =>
            setScreen((cur) => (cur === 'PLAYING' ? 'PAUSED' : 'PLAYING'))
          }
          onSelectWeapon={setActiveWeapon}
          onTriggerPower={handleTriggerPower}
          onOpenAudioCalibration={() => handleOpenSettings('PAUSED', 'controls')}
        />
      )}

      {showHud && audioToast && (
        <div className="pointer-events-none fixed top-20 inset-x-0 z-30 flex justify-center px-4">
          <div className="px-3.5 py-1.5 rounded-lg bg-[#071122]/90 border border-sky-400/35 text-xs font-medium text-sky-100 backdrop-blur-sm">
            {audioToast}
          </div>
        </div>
      )}

      {showHud && activeTip && screen === 'PLAYING' && (
        <TutorialTip
          tip={activeTip}
          onDismiss={handleDismissTip}
          onSkipAll={handleSkipAllTutorials}
        />
      )}

      {isHangar && (
        <HangarScreen
          progress={progress}
          onEquipShip={handleEquipShip}
          onUpgradeStat={handleUpgradeStat}
          onUpdateCosmetics={handleUpdateCosmetics}
          onLaunchMission={() => handleStartLevel(progress.highestUnlockedLevel)}
          onBack={() => setScreen('MAIN_MENU')}
        />
      )}

      {isSettings && (
        <SettingsScreen
          settings={settings}
          cameraReady={cameraStatus === 'ready'}
          audioMonitor={audioMonitor}
          initialSection={settingsSection}
          returnLabel={settingsReturnTo === 'PAUSED' ? 'Back to Pause' : 'Back'}
          onBack={() => setScreen(settingsReturnTo)}
          onUpdateSettings={handleUpdateSettings}
          onUpdateAudioSettings={handleUpdateAudioSettings}
          onOpenHandCalibration={() => {
            setScreen('CALIBRATION');
            if (cameraStatus !== 'ready') void enableCamera();
          }}
          onOpenAudioTest={() => setScreen('AUDIO_CALIBRATION')}
          onResetTutorials={handleResetTutorials}
          onResetProgress={handleResetProgress}
        />
      )}

      {!isAudioCalibration && !isHangar && !isSettings && (
        <Menus
          screen={screen}
          progress={progress}
          settings={settings}
          trackingStatus={trackingStatus}
          cameraReady={cameraStatus === 'ready'}
          audioStatus={audioMonitor.status}
          lastResult={lastResult}
          upgradeGen={upgradeGen}
          gameOverInfo={gameOverInfo}
          onNavigate={(next) => {
            if (next === 'SETTINGS') {
              handleOpenSettings('MAIN_MENU', 'controls');
            } else {
              setScreen(next);
            }
          }}
          onStartLevel={handleStartLevel}
          onResume={() => setScreen('PLAYING')}
          onRestartLevel={handleRestartLevel}
          onUpdateSettings={handleUpdateSettings}
          onUpdateAudioSettings={handleUpdateAudioSettings}
          onEquipShip={handleEquipShip}
          onUpgradeWeapon={handleUpgradeWeapon}
          onUpgradeShield={handleUpgradeShield}
          onResetProgress={handleResetProgress}
          onEnableCamera={() => void enableCamera()}
          onProceedAfterUpgrade={handleProceedAfterUpgrade}
          onOpenControlsFromPause={() => handleOpenSettings('PAUSED', 'controls')}
          onOpenSettingsFromPause={() => handleOpenSettings('PAUSED', 'general')}
        />
      )}

      {!isAudioCalibration && !isHangar && !isSettings && (
        <WebcamPanel
          previewCanvasRef={previewCanvasRef}
          cameraStatus={cameraStatus}
          errorMessage={errorMessage}
          trackingStatus={trackingStatus}
          controlMode={settings.controlMode}
          gestureCommandsEnabled={settings.audio.gestureEnabled}
          forceShow={screen === 'CALIBRATION'}
          onEnableCamera={() => void enableCamera()}
          onOpenCalibration={() => {
            setScreen('CALIBRATION');
            if (cameraStatus !== 'ready') void enableCamera();
          }}
          compact={showHud}
        />
      )}
    </div>
  );
}
