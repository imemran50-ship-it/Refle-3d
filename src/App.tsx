import { useCallback, useEffect, useRef, useState } from 'react';
import { BuildDock } from './components/BuildDock';
import { RifleViewport, type RifleViewportHandle } from './components/RifleViewport';
import { RIFLE_FINISHES, type FinishId } from './rifle/finishes';
import {
  PART_SPECS,
  formatTimecode,
  getActiveChapter,
  type CameraPresetId,
  type RiflePartId,
} from './rifle/timeline';

export default function App() {
  const viewportRef = useRef<RifleViewportHandle | null>(null);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);

  const initialAutoStart = (() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('paused') === '1') return false;
    return true;
  })();

  const initialProgress = (() => {
    if (typeof window === 'undefined') return 0;
    const params = new URLSearchParams(window.location.search);
    const p = Number(params.get('p'));
    return Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0;
  })();

  const [isPlaying, setIsPlaying] = useState<boolean>(initialAutoStart);
  const [progress, setProgress] = useState<number>(initialProgress);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('auto');
  const [finishId, setFinishId] = useState<FinishId>('obsidian');
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [hoveredPart, setHoveredPart] = useState<RiflePartId | null>(null);
  const [exportState, setExportState] = useState<{
    active: boolean;
    progress: number;
    error: string | null;
  }>({ active: false, progress: 0, error: null });

  const activeChapter = getActiveChapter(progress);
  const hoveredSpec = hoveredPart ? PART_SPECS[hoveredPart] : null;
  const activeFinish = RIFLE_FINISHES[finishId];

  const handleTimecodeSync = useCallback((p: number) => {
    if (timecodeRef.current) {
      timecodeRef.current.textContent = formatTimecode(p);
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && progress >= 0.999) {
        viewportRef.current?.seekTo(0);
        setProgress(0);
      }
      if (!prev && explodeAmount > 0.01) {
        setExplodeAmount(0);
      }
      return !prev;
    });
  }, [progress, explodeAmount]);

  const handleRestart = useCallback(() => {
    setExplodeAmount(0);
    setCameraPreset('auto');
    viewportRef.current?.seekTo(0);
    setProgress(0);
    setIsPlaying(true);
  }, []);

  const handleSeek = useCallback((next: number) => {
    setIsPlaying(false);
    setProgress(next);
    viewportRef.current?.seekTo(next);
  }, []);

  const handlePlaybackEnd = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleUserOrbitStart = useCallback(() => {
    setCameraPreset('hero');
  }, []);

  const handleCameraPresetChange = useCallback((next: CameraPresetId) => {
    setCameraPreset(next);
  }, []);

  const handleStartExport = useCallback(() => {
    setExplodeAmount(0);
    setCameraPreset('auto');
    setIsPlaying(false);
    viewportRef.current?.startVideoExport();
  }, []);

  const handleCancelExport = useCallback(() => {
    viewportRef.current?.cancelVideoExport();
  }, []);

  // Keyboard shortcuts: Space (play/pause), H (hide/show controls), ArrowLeft/Right (scrub)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'h' || e.key === 'H') {
        setIsCollapsed((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(1, progress + 0.04));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, progress - 0.04));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleSeek, progress]);

  return (
    <main
      className="relative w-screen h-screen overflow-hidden bg-[#0d0f12]"
      data-playing={isPlaying ? 'true' : 'false'}
      data-chapter={activeChapter.id}
      data-finish={finishId}
    >
      {/* Full-bleed 3D WebGL Viewport */}
      <RifleViewport
        ref={viewportRef}
        isPlaying={isPlaying}
        playbackSpeed={playbackSpeed}
        finishId={finishId}
        cameraPreset={cameraPreset}
        explodeAmount={explodeAmount}
        isMuted={isMuted}
        initialProgress={initialProgress}
        onProgressChange={setProgress}
        onPlaybackEnd={handlePlaybackEnd}
        onUserOrbitStart={handleUserOrbitStart}
        onHoverPartChange={setHoveredPart}
        onExportStateChange={setExportState}
        onTimecodeDomSync={handleTimecodeSync}
      />

      {/* Minimal Top-Left Chapter & Title Overlay (unboxed typography, zero pill clutter) */}
      <header className="fixed top-5 left-6 z-10 pointer-events-none max-w-md">
        <div className="flex items-center gap-2 text-xs text-[#9aa3b2] tracking-wide">
          <span className="text-[#e59a3c] font-medium">5.56 × 45 mm NATO</span>
          <span aria-hidden="true">·</span>
          <span>{activeFinish.name}</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white mt-0.5 leading-tight">
          Mk-18 Carbine Assembly
        </h1>

        <div className="mt-2 pt-2 border-t border-white/10">
          <p className="text-sm font-medium text-[#e7ebf1]" data-testid="chapter-title">
            {activeChapter.title}
          </p>
          <p className="text-xs text-[#8f98a7] mt-0.5">{activeChapter.subtitle}</p>
        </div>

        {hoveredSpec && (
          <div className="mt-2.5 pt-2 border-t border-white/10">
            <p className="text-xs font-medium text-[#f5b461]">{hoveredSpec.label}</p>
            <p className="text-[11px] text-[#9aa3b2]">{hoveredSpec.specDetail}</p>
          </div>
        )}
      </header>

      {/* Subtle Bottom-Left / Top-Right Orbit Hint (quiet single line) */}
      <div className="fixed top-5 right-6 z-10 pointer-events-none hidden md:block text-right">
        <p className="text-[11px] text-[#7c8594]">
          Drag to orbit · Scroll to zoom · Space to play · H to hide HUD
        </p>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <BuildDock
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((c) => !c)}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onRestart={handleRestart}
        progress={progress}
        onSeek={handleSeek}
        playbackSpeed={playbackSpeed}
        onSpeedChange={setPlaybackSpeed}
        cameraPreset={cameraPreset}
        onCameraPresetChange={handleCameraPresetChange}
        finishId={finishId}
        onFinishChange={setFinishId}
        explodeAmount={explodeAmount}
        onExplodeChange={setExplodeAmount}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted((m) => !m)}
        exportState={exportState}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        timecodeRef={timecodeRef}
      />
    </main>
  );
}
