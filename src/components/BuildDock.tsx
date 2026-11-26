import type { RefObject } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Film,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FINISH_LIST, type FinishId } from '../rifle/finishes';
import {
  BUILD_CHAPTERS,
  CAMERA_PRESETS,
  TOTAL_FILM_DURATION_SEC,
  formatTimecode,
  type CameraPresetId,
} from '../rifle/timeline';

export interface BuildDockProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  progress: number;
  onSeek: (progress: number) => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  cameraPreset: CameraPresetId;
  onCameraPresetChange: (preset: CameraPresetId) => void;
  finishId: FinishId;
  onFinishChange: (finishId: FinishId) => void;
  explodeAmount: number;
  onExplodeChange: (val: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  exportState: { active: boolean; progress: number; error: string | null };
  onStartExport: () => void;
  onCancelExport: () => void;
  timecodeRef: RefObject<HTMLSpanElement | null>;
}

const SPEED_OPTIONS = [0.5, 1, 2];

export function BuildDock({
  isCollapsed,
  onToggleCollapse,
  isPlaying,
  onTogglePlay,
  onRestart,
  progress,
  onSeek,
  playbackSpeed,
  onSpeedChange,
  cameraPreset,
  onCameraPresetChange,
  finishId,
  onFinishChange,
  explodeAmount,
  onExplodeChange,
  isMuted,
  onToggleMute,
  exportState,
  onStartExport,
  onCancelExport,
  timecodeRef,
}: BuildDockProps) {
  const isFinished = progress >= 0.999 && !isPlaying;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ width: 'min(940px, 94vw)' }}
    >
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!isCollapsed}
        aria-label={isCollapsed ? 'Show Controls' : 'Hide Controls'}
        className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#12151a]/95 border border-b-0 border-white/10 text-[11px] font-medium text-[#b5bcc7] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e59a3c]"
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Panel (solid rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`w-full rounded-lg bg-[#12151a]/95 border border-white/10 shadow-2xl transition-all duration-200 ease-out overflow-hidden ${
          isCollapsed
            ? 'max-h-0 opacity-0 border-transparent pointer-events-none translate-y-3'
            : 'max-h-[260px] opacity-100 pointer-events-auto translate-y-0 px-4 py-3'
        }`}
      >
        {/* Row 1: Film Transport & Timeline Scrubber */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={exportState.active}
              aria-label={isPlaying ? 'Pause Build Video' : isFinished ? 'Replay Build Video' : 'Play Build Video'}
              className="flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-md bg-[#e59a3c] text-[#0d0f12] text-xs font-semibold hover:bg-[#eeaa52] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : isFinished ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Replay</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              disabled={exportState.active}
              aria-label="Restart Assembly"
              title="Restart from Chapter 01"
              className="flex items-center justify-center w-9 h-9 rounded-md bg-white/[0.06] text-[#d5dbe3] hover:bg-white/[0.12] hover:text-white disabled:opacity-40 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#e59a3c]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrubber + Chapter Markers */}
          <div className="flex-1 min-w-[180px] flex flex-col gap-1">
            <div className="relative flex items-center h-5">
              <input
                type="range"
                min={0}
                max={1000}
                step={1}
                value={Math.round(progress * 1000)}
                disabled={exportState.active}
                onChange={(e) => onSeek(Number(e.target.value) / 1000)}
                aria-label="Assembly timeline progress"
                className="armory-slider w-full z-10"
              />
              {/* Progress fill track overlay */}
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-[#e59a3c] pointer-events-none"
                style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
              />
            </div>

            {/* Chapter jump markers */}
            <div className="flex items-center justify-between gap-1">
              {BUILD_CHAPTERS.map((ch) => {
                const isActive =
                  progress >= ch.startProgress &&
                  (progress < ch.endProgress || (ch.index === BUILD_CHAPTERS.length - 1 && progress >= 0.999));
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={exportState.active}
                    onClick={() => onSeek(ch.startProgress + 0.005)}
                    title={ch.title}
                    aria-label={`Jump to ${ch.title}`}
                    className={`flex-1 h-1.5 rounded-sm transition-colors ${
                      isActive
                        ? 'bg-[#e59a3c]'
                        : progress >= ch.endProgress
                          ? 'bg-white/35 hover:bg-white/55'
                          : 'bg-white/10 hover:bg-white/25'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Tabular timecode & playback speed */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs text-[#cdd3dc] whitespace-nowrap">
              <span ref={timecodeRef}>{formatTimecode(progress)}</span>
              <span className="text-[#697280]"> / {formatTimecode(1, TOTAL_FILM_DURATION_SEC)}</span>
            </span>

            <div
              className="flex items-center rounded-md bg-white/[0.05] p-0.5 border border-white/[0.07]"
              role="group"
              aria-label="Playback speed"
            >
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSpeedChange(spd)}
                  className={`px-2 py-1 text-[11px] font-mono-tabular rounded transition-colors whitespace-nowrap shrink-0 ${
                    playbackSpeed === spd
                      ? 'bg-white/15 text-white font-medium'
                      : 'text-[#8c95a4] hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Hairline separator */}
        <div className="my-2.5 h-px bg-white/[0.07]" />

        {/* Row 2: Camera Presets, Exploded Slider, Finishes, Audio & Video Export */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {/* Camera presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] text-[#7c8594] mr-0.5 whitespace-nowrap">Camera</span>
            <button
              type="button"
              onClick={() => onCameraPresetChange('auto')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                cameraPreset === 'auto'
                  ? 'bg-[#e59a3c]/20 text-[#f5b461] border border-[#e59a3c]/40'
                  : 'bg-white/[0.04] text-[#9aa3b2] border border-transparent hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              Auto Film
            </button>
            {(Object.keys(CAMERA_PRESETS) as Array<Exclude<CameraPresetId, 'auto'>>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onCameraPresetChange(key)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  cameraPreset === key
                    ? 'bg-white/15 text-white border border-white/20'
                    : 'bg-white/[0.04] text-[#9aa3b2] border border-transparent hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
          </div>

          {/* Explode Slider + Finish Swatches + Audio + Export Video */}
          <div className="flex items-center gap-3 ml-auto">
            <label className="flex items-center gap-2 text-[11px] text-[#9aa3b2] whitespace-nowrap">
              <span>Explode</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeAmount * 100)}
                onChange={(e) => onExplodeChange(Number(e.target.value) / 100)}
                aria-label="Exploded view separation"
                className="armory-slider w-20"
              />
            </label>

            <div className="h-4 w-px bg-white/10" aria-hidden="true" />

            {/* Finish swatches */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Rifle finish">
              {FINISH_LIST.map((finish) => {
                const selected = finishId === finish.id;
                return (
                  <button
                    key={finish.id}
                    type="button"
                    onClick={() => onFinishChange(finish.id)}
                    title={finish.name}
                    aria-label={`Select ${finish.name} finish`}
                    aria-pressed={selected}
                    className={`w-5 h-5 rounded-full transition-transform ${
                      selected
                        ? 'ring-2 ring-[#e59a3c] ring-offset-2 ring-offset-[#12151a] scale-110'
                        : 'ring-1 ring-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: finish.swatchHex }}
                  />
                );
              })}
            </div>

            <div className="h-4 w-px bg-white/10" aria-hidden="true" />

            {/* Audio toggle */}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute mechanical audio' : 'Mute mechanical audio'}
              title={isMuted ? 'Unmute mechanical audio' : 'Mute mechanical audio'}
              className="flex items-center justify-center w-8 h-8 rounded bg-white/[0.05] text-[#cdd3dc] hover:bg-white/[0.12] hover:text-white transition-colors shrink-0"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-[#7c8594]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            {/* Export WebM Build Video */}
            {exportState.active ? (
              <button
                type="button"
                onClick={onCancelExport}
                className="flex items-center gap-1.5 h-8 px-3 rounded bg-[#b9382c] text-white text-[11px] font-medium hover:bg-[#cf4234] transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                <span className="font-mono-tabular">
                  Recording {Math.round(exportState.progress * 100)}%
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartExport}
                className="flex items-center gap-1.5 h-8 px-3 rounded bg-white/[0.08] border border-white/10 text-[#e4e8ee] text-[11px] font-medium hover:bg-white/[0.15] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Film className="w-3.5 h-3.5 text-[#e59a3c]" aria-hidden="true" />
                <span>Export Video</span>
              </button>
            )}
          </div>
        </div>

        {exportState.error && (
          <p className="mt-2 text-[11px] text-[#f87171]">{exportState.error}</p>
        )}
      </div>
    </div>
  );
}
