export type RiflePartId =
  | 'lower'
  | 'grip'
  | 'stock'
  | 'upper'
  | 'bcg'
  | 'chargingHandle'
  | 'barrel'
  | 'handguard'
  | 'muzzle'
  | 'optic'
  | 'foregrip'
  | 'magazine';

export type CameraPresetId = 'auto' | 'hero' | 'receiver' | 'optic' | 'side' | 'muzzle';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface PartSpec {
  id: RiflePartId;
  label: string;
  specDetail: string;
  chapterIndex: number;
  /** Normalized progress [0..1] when this part begins sliding into place */
  startProgress: number;
  /** Normalized progress [0..1] when this part seats flush */
  endProgress: number;
  /** Offset from assembled origin when exploded or staged */
  explodedOffset: Vec3Tuple;
  /** Initial subtle rotation offset (radians) when exploded/staged */
  explodedRotation: Vec3Tuple;
}

export interface BuildChapter {
  index: number;
  id: string;
  title: string;
  subtitle: string;
  startProgress: number;
  endProgress: number;
}

export interface CameraKeyframe {
  progress: number;
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export const TOTAL_FILM_DURATION_SEC = 24;

export const BUILD_CHAPTERS: BuildChapter[] = [
  {
    index: 0,
    id: 'lower',
    title: '01. Lower Receiver & Fire Control',
    subtitle: '7075-T6 forged chassis mounted on armorer vise block',
    startProgress: 0.0,
    endProgress: 0.13,
  },
  {
    index: 1,
    id: 'stock',
    title: '02. Grip & Carbine Buffer Stock',
    subtitle: 'Stippled ergonomic grip and 6-position buffer assembly',
    startProgress: 0.13,
    endProgress: 0.27,
  },
  {
    index: 2,
    id: 'upper',
    title: '03. Upper Receiver & Bolt Carrier',
    subtitle: 'DLC bolt carrier group and ambidextrous charging handle',
    startProgress: 0.27,
    endProgress: 0.43,
  },
  {
    index: 3,
    id: 'barrel',
    title: '04. Barrel & Low-Profile Gas System',
    subtitle: '10.3-inch cold hammer-forged barrel and carbine gas tube',
    startProgress: 0.43,
    endProgress: 0.56,
  },
  {
    index: 4,
    id: 'handguard',
    title: '05. M-LOK Free-Float Handguard',
    subtitle: 'CNC octagonal rail shroud with continuous Picatinny top',
    startProgress: 0.56,
    endProgress: 0.68,
  },
  {
    index: 5,
    id: 'optic',
    title: '06. 1-8x LPVO Optic & Mount',
    subtitle: 'Cantilevered dual-ring mount with multi-coated sapphire glass',
    startProgress: 0.68,
    endProgress: 0.79,
  },
  {
    index: 6,
    id: 'muzzle',
    title: '07. QD Suppressor & Angled Foregrip',
    subtitle: 'Three-prong flash hider, baffled suppressor, and handstop',
    startProgress: 0.79,
    endProgress: 0.89,
  },
  {
    index: 7,
    id: 'chamber',
    title: '08. Magazine Seating & Bolt Cycle',
    subtitle: '5.56 NATO magazine lockup and final charging handle rack',
    startProgress: 0.89,
    endProgress: 1.0,
  },
];

export const PART_SPECS: Record<RiflePartId, PartSpec> = {
  lower: {
    id: 'lower',
    label: 'Forged Lower Receiver',
    specDetail: '7075-T6 billet aluminum · match trigger & ambidextrous selector',
    chapterIndex: 0,
    startProgress: 0.01,
    endProgress: 0.11,
    explodedOffset: { x: 0, y: 0.55, z: 0 },
    explodedRotation: { x: 0, y: 0.06, z: 0.03 },
  },
  grip: {
    id: 'grip',
    label: 'Stippled Pistol Grip',
    specDetail: '15-degree reduced-angle polymer grip with palm swell',
    chapterIndex: 1,
    startProgress: 0.12,
    endProgress: 0.2,
    explodedOffset: { x: -0.25, y: -0.15, z: 0.78 },
    explodedRotation: { x: 0.12, y: 0, z: -0.08 },
  },
  stock: {
    id: 'stock',
    label: 'Buffer Tube & Buttstock',
    specDetail: 'Mil-spec 6-position buffer tube, castle nut & recoil pad',
    chapterIndex: 1,
    startProgress: 0.17,
    endProgress: 0.27,
    explodedOffset: { x: -1.75, y: 0.18, z: 0 },
    explodedRotation: { x: 0, y: 0, z: 0.03 },
  },
  upper: {
    id: 'upper',
    label: 'Forged Upper Receiver',
    specDetail: 'M4 feed ramps, brass deflector, forward assist & dust cover',
    chapterIndex: 2,
    startProgress: 0.27,
    endProgress: 0.36,
    explodedOffset: { x: 0, y: 1.05, z: 0 },
    explodedRotation: { x: 0.03, y: 0, z: 0 },
  },
  bcg: {
    id: 'bcg',
    label: 'Bolt Carrier Group',
    specDetail: 'Machined M16 carrier with staked gas key & multi-lug bolt',
    chapterIndex: 2,
    startProgress: 0.34,
    endProgress: 0.42,
    explodedOffset: { x: -1.65, y: 0.42, z: 0.48 },
    explodedRotation: { x: 0, y: 0.06, z: 0 },
  },
  chargingHandle: {
    id: 'chargingHandle',
    label: 'Ambidextrous Charging Handle',
    specDetail: 'Extended dual-latch 7075-T6 charging handle',
    chapterIndex: 2,
    startProgress: 0.36,
    endProgress: 0.43,
    explodedOffset: { x: -1.85, y: 0.65, z: -0.22 },
    explodedRotation: { x: 0, y: -0.04, z: 0 },
  },
  barrel: {
    id: 'barrel',
    label: 'Cold Hammer-Forged Barrel',
    specDetail: '10.3" 1:7 twist fluted barrel with low-profile gas block',
    chapterIndex: 3,
    startProgress: 0.43,
    endProgress: 0.56,
    explodedOffset: { x: 1.95, y: 0.42, z: 0 },
    explodedRotation: { x: 0, y: 0, z: -0.02 },
  },
  handguard: {
    id: 'handguard',
    label: 'M-LOK Free-Float Handguard',
    specDetail: '9.5" CNC octagonal rail with anti-rotation locking tabs',
    chapterIndex: 4,
    startProgress: 0.56,
    endProgress: 0.68,
    explodedOffset: { x: 2.1, y: 0.16, z: 0.58 },
    explodedRotation: { x: 0.06, y: 0, z: 0 },
  },
  optic: {
    id: 'optic',
    label: '1-8x LPVO Tactical Scope',
    specDetail: '30mm cantilevered mount with illuminated reticle & turrets',
    chapterIndex: 5,
    startProgress: 0.68,
    endProgress: 0.79,
    explodedOffset: { x: 0.05, y: 1.25, z: 0 },
    explodedRotation: { x: 0, y: 0.08, z: 0 },
  },
  muzzle: {
    id: 'muzzle',
    label: 'QD Suppressor Assembly',
    specDetail: 'Baffled titanium suppressor with knurled QD locking collar',
    chapterIndex: 6,
    startProgress: 0.79,
    endProgress: 0.87,
    explodedOffset: { x: 1.65, y: 0.1, z: 0 },
    explodedRotation: { x: 0, y: 0, z: 0 },
  },
  foregrip: {
    id: 'foregrip',
    label: 'Angled Tactical Foregrip',
    specDetail: 'Direct M-LOK machined aluminum barricade handstop',
    chapterIndex: 6,
    startProgress: 0.82,
    endProgress: 0.89,
    explodedOffset: { x: 0.32, y: -0.32, z: 0.65 },
    explodedRotation: { x: 0.08, y: 0, z: 0.06 },
  },
  magazine: {
    id: 'magazine',
    label: '30-Round 5.56 NATO Magazine',
    specDetail: 'Ribbed polymer body loaded with 5.56×45mm brass FMJ',
    chapterIndex: 7,
    startProgress: 0.89,
    endProgress: 0.945,
    explodedOffset: { x: 0.12, y: 0.04, z: 0.92 },
    explodedRotation: { x: 0.12, y: 0, z: -0.04 },
  },
};

export const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  { progress: 0.0, position: { x: 3.4, y: 2.75, z: 6.8 }, target: { x: 0.15, y: 1.45, z: 0 } },
  { progress: 0.12, position: { x: 1.7, y: 2.1, z: 4.5 }, target: { x: -0.05, y: 1.25, z: 0 } },
  { progress: 0.25, position: { x: -3.2, y: 2.35, z: 5.2 }, target: { x: -1.1, y: 1.45, z: 0 } },
  { progress: 0.4, position: { x: -0.8, y: 2.3, z: 4.6 }, target: { x: -0.1, y: 1.6, z: 0 } },
  { progress: 0.54, position: { x: 3.6, y: 2.35, z: 5.4 }, target: { x: 1.4, y: 1.55, z: 0 } },
  { progress: 0.67, position: { x: 4.2, y: 2.1, z: 5.0 }, target: { x: 1.7, y: 1.55, z: 0 } },
  { progress: 0.78, position: { x: 1.1, y: 2.85, z: 4.2 }, target: { x: 0.25, y: 1.95, z: 0 } },
  { progress: 0.88, position: { x: 5.5, y: 2.15, z: 5.4 }, target: { x: 2.6, y: 1.55, z: 0 } },
  { progress: 0.95, position: { x: 1.8, y: 2.0, z: 5.2 }, target: { x: 0.35, y: 1.38, z: 0 } },
  { progress: 1.0, position: { x: 4.6, y: 2.55, z: 9.2 }, target: { x: 1.05, y: 1.42, z: 0 } },
];

export const CAMERA_PRESETS: Record<
  Exclude<CameraPresetId, 'auto'>,
  { label: string; position: Vec3Tuple; target: Vec3Tuple }
> = {
  hero: {
    label: 'Hero 3/4',
    position: { x: 4.6, y: 2.55, z: 9.2 },
    target: { x: 1.05, y: 1.42, z: 0 },
  },
  receiver: {
    label: 'Receiver',
    position: { x: 0.8, y: 2.05, z: 3.4 },
    target: { x: 0.0, y: 1.5, z: 0 },
  },
  optic: {
    label: 'LPVO Optic',
    position: { x: -0.9, y: 2.6, z: 3.0 },
    target: { x: 0.2, y: 2.08, z: 0 },
  },
  side: {
    label: 'Profile',
    position: { x: 1.05, y: 1.65, z: 10.6 },
    target: { x: 1.05, y: 1.42, z: 0 },
  },
  muzzle: {
    label: 'Muzzle / Rail',
    position: { x: 5.6, y: 2.2, z: 4.3 },
    target: { x: 3.1, y: 1.6, z: 0 },
  },
};

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Mechanical seating curve with a subtle 2.5% overshoot before locking flush,
 * simulating metal-on-metal detents and pins snapping into place.
 */
export function easeMechanicalSeat(t: number): number {
  const x = clamp01(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x < 0.82) {
    return easeInOutCubic(x / 0.82) * 1.022;
  }
  const settle = (x - 0.82) / 0.18;
  return 1.022 - 0.022 * easeOutCubic(settle);
}

export function getActiveChapter(progress: number): BuildChapter {
  const p = clamp01(progress);
  for (let i = BUILD_CHAPTERS.length - 1; i >= 0; i--) {
    if (p >= BUILD_CHAPTERS[i].startProgress) {
      return BUILD_CHAPTERS[i];
    }
  }
  return BUILD_CHAPTERS[0];
}

export interface PartTransformState {
  /** 0 = completely exploded/staged, 1 = seated flush */
  assemblyFactor: number;
  offset: Vec3Tuple;
  rotation: Vec3Tuple;
  /** True during the brief window right after seating */
  justSeated: boolean;
}

/**
 * Computes the exact local offset and rotation for a given rifle part
 * combining the build film progress and any manual exploded-view inspection slider.
 */
export function getPartTransformState(
  partId: RiflePartId,
  buildProgress: number,
  explodeAmount: number = 0,
): PartTransformState {
  const spec = PART_SPECS[partId];
  const p = clamp01(buildProgress);
  const raw = (p - spec.startProgress) / Math.max(0.0001, spec.endProgress - spec.startProgress);
  const clamped = clamp01(raw);
  const seatedProgress = easeMechanicalSeat(clamped);

  // If the user drags the Exploded View slider (> 0), pull seated parts back along their exploded axes.
  const explodeFactor = clamp01(explodeAmount);
  const separation = clamp01(1 - seatedProgress) * (1 - explodeFactor) + explodeFactor;

  // Bolt rack animation in final chapter (progress 0.948 .. 0.992)
  let boltCycleShiftX = 0;
  if (partId === 'bcg' || partId === 'chargingHandle') {
    if (p >= 0.948 && p <= 0.992 && explodeFactor < 0.05) {
      const cycleT = (p - 0.948) / 0.044;
      // Pulls rearward -0.58 units then snaps forward crisply
      const pull = cycleT < 0.55 ? easeOutCubic(cycleT / 0.55) : 1 - easeInOutCubic((cycleT - 0.55) / 0.45);
      boltCycleShiftX = -0.58 * pull;
    }
  }

  // Slight spin thread-on for suppressor while seating
  let suppressorSpinX = 0;
  if (partId === 'muzzle' && clamped > 0.35 && clamped < 1.0 && explodeFactor < 0.05) {
    const spinT = (clamped - 0.35) / 0.65;
    suppressorSpinX = (1 - easeOutCubic(spinT)) * Math.PI * 2;
  }

  return {
    assemblyFactor: clamped,
    offset: {
      x: spec.explodedOffset.x * separation + boltCycleShiftX,
      y: spec.explodedOffset.y * separation,
      z: spec.explodedOffset.z * separation,
    },
    rotation: {
      x: spec.explodedRotation.x * separation + suppressorSpinX,
      y: spec.explodedRotation.y * separation,
      z: spec.explodedRotation.z * separation,
    },
    justSeated: clamped >= 0.98,
  };
}

export function getCameraPoseAtProgress(progress: number): {
  position: Vec3Tuple;
  target: Vec3Tuple;
} {
  const p = clamp01(progress);
  const frames = CAMERA_KEYFRAMES;

  if (p <= frames[0].progress) {
    return { position: { ...frames[0].position }, target: { ...frames[0].target } };
  }
  const last = frames[frames.length - 1];
  if (p >= last.progress) {
    return { position: { ...last.position }, target: { ...last.target } };
  }

  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (p >= a.progress && p <= b.progress) {
      const span = Math.max(0.0001, b.progress - a.progress);
      const t = easeInOutCubic((p - a.progress) / span);
      return {
        position: {
          x: a.position.x + (b.position.x - a.position.x) * t,
          y: a.position.y + (b.position.y - a.position.y) * t,
          z: a.position.z + (b.position.z - a.position.z) * t,
        },
        target: {
          x: a.target.x + (b.target.x - a.target.x) * t,
          y: a.target.y + (b.target.y - a.target.y) * t,
          z: a.target.z + (b.target.z - a.target.z) * t,
        },
      };
    }
  }

  return { position: { ...last.position }, target: { ...last.target } };
}

export function formatTimecode(progress: number, durationSec: number = TOTAL_FILM_DURATION_SEC): string {
  const totalSeconds = Math.max(0, clamp01(progress) * durationSec);
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  const tenths = Math.floor((totalSeconds - Math.floor(totalSeconds)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}
