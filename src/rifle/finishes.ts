export type FinishId = 'obsidian' | 'fde' | 'tungsten' | 'ranger';

export interface RifleFinishPreset {
  id: FinishId;
  name: string;
  swatchHex: string;
  receiverColor: number;
  receiverMetalness: number;
  receiverRoughness: number;
  handguardColor: number;
  handguardRoughness: number;
  polymerColor: number;
  polymerRoughness: number;
  barrelColor: number;
  barrelMetalness: number;
  barrelRoughness: number;
  bcgColor: number;
  bcgMetalness: number;
  bcgRoughness: number;
  opticColor: number;
  accentColor: number;
}

export const RIFLE_FINISHES: Record<FinishId, RifleFinishPreset> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Anodized',
    swatchHex: '#2e333c',
    receiverColor: 0x2e333c,
    receiverMetalness: 0.72,
    receiverRoughness: 0.32,
    handguardColor: 0x363c47,
    handguardRoughness: 0.36,
    polymerColor: 0x20232a,
    polymerRoughness: 0.74,
    barrelColor: 0x353a44,
    barrelMetalness: 0.88,
    barrelRoughness: 0.25,
    bcgColor: 0xd2d7df,
    bcgMetalness: 0.94,
    bcgRoughness: 0.16,
    opticColor: 0x232730,
    accentColor: 0xd48c2e,
  },
  fde: {
    id: 'fde',
    name: 'Coyote FDE',
    swatchHex: '#9c7e54',
    receiverColor: 0x8f7249,
    receiverMetalness: 0.45,
    receiverRoughness: 0.44,
    handguardColor: 0x9c7e54,
    handguardRoughness: 0.42,
    polymerColor: 0x6f5738,
    polymerRoughness: 0.78,
    barrelColor: 0x25282e,
    barrelMetalness: 0.88,
    barrelRoughness: 0.25,
    bcgColor: 0xb89d6b,
    bcgMetalness: 0.92,
    bcgRoughness: 0.18,
    opticColor: 0x7e6440,
    accentColor: 0x1f2226,
  },
  tungsten: {
    id: 'tungsten',
    name: 'Tungsten Steel',
    swatchHex: '#636b78',
    receiverColor: 0x5c6470,
    receiverMetalness: 0.82,
    receiverRoughness: 0.28,
    handguardColor: 0x67707d,
    handguardRoughness: 0.31,
    polymerColor: 0x1c1f24,
    polymerRoughness: 0.75,
    barrelColor: 0xaab2bd,
    barrelMetalness: 0.95,
    barrelRoughness: 0.18,
    bcgColor: 0xdbe0e8,
    bcgMetalness: 0.96,
    bcgRoughness: 0.14,
    opticColor: 0x2a2f38,
    accentColor: 0xd48c2e,
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger Olive',
    swatchHex: '#4b5742',
    receiverColor: 0x45503d,
    receiverMetalness: 0.48,
    receiverRoughness: 0.45,
    handguardColor: 0x4e5a45,
    handguardRoughness: 0.43,
    polymerColor: 0x2a3026,
    polymerRoughness: 0.78,
    barrelColor: 0x24272c,
    barrelMetalness: 0.88,
    barrelRoughness: 0.26,
    bcgColor: 0xc2c8d1,
    bcgMetalness: 0.93,
    bcgRoughness: 0.17,
    opticColor: 0x2b3029,
    accentColor: 0xc29b48,
  },
};

export const FINISH_LIST: RifleFinishPreset[] = [
  RIFLE_FINISHES.obsidian,
  RIFLE_FINISHES.fde,
  RIFLE_FINISHES.tungsten,
  RIFLE_FINISHES.ranger,
];
