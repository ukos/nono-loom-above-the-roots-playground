// LOOM 層カートリッジ。1層＝1件。距離は1m単位、at はマス（1マス＝metersPerCell）
// マスから世界座標へ: x = 列×metersPerCell、y = (start の行 − 行)×metersPerCell
export const CARTRIDGES = {
  loom_01_foothills: {
    layerId: 'loom_01_foothills', part: 4, name: '第1層：麓の観測跡', altitudeMeters: 120, biome: 'alpine_foothills',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 26, height: 16 }, metersPerCell: 4,
    ropeInHand: 34,                       // この層で、ほどけている長さ（全長は120m）
    start: { pos: [2, 8], facing: 'east' },
    // 高さのマス目（1マス＝1m）。心線は歩く線（奥行き0）の高さ。区間 [始まり, 終わり, 高さ]。書いていない所は谷
    terrain: {
      span: [-16, 122],
      floor: [[-16, 18, 0], [18, 21, 1], [21, 33, 0], [47, 60, 0], [60, 70, 11], [84, 88, 8], [88, 122, 20]],
      chasm: -34,
      // 歩かない奥と手前の高さ。 [x始まり, x終わり, 奥行き始まり, 奥行き終わり, 高さ]。奥はマイナス
      backdrop: [
        [-16, 6, -20, -9, 7], [6, 16, -20, -12, 4], [16, 30, -20, -10, 2], [38, 42, -14, -6, 12],
        [50, 58, -20, -9, 5], [62, 69, -20, -10, 15], [77, 81, -14, -6, 25],
        [90, 98, -20, -11, 24], [101, 122, -20, -12, 23], [-16, -9, -20, 0, 9], [114, 122, -20, 0, 26],
      ],
    },
    anchors: [
      { id: 'anc_01', at: [10, 6], surface: 'hard_rock', permanent: true },
      { id: 'anc_02', at: [14.65, 4.7], surface: 'timber_post', permanent: true, land: [61.4, 11] },
      { id: 'anc_03', at: [15.75, 4.85], surface: 'hard_rock', permanent: true, bridgeTo: 'anc_04' },
      { id: 'anc_04', at: [21.8, 2.65], surface: 'hard_rock', permanent: true, land: [89.4, 20] },
      { id: 'anc_05', at: [19.75, 2.875], surface: 'hard_rock', permanent: true },
    ],
    ropeGates: [{ id: 'gate_01', at: [19, 4], from: 'anc_03', to: 'anc_04', requiresMeters: 25, mode: 'ascend_or_swing', hint: '別の支点があるはず' }],
    windZones: [
      { id: 'gust_01', bounds: [12, 17, 2, 10], dir: [1, -0.2], periodSec: 6, strength: 0.35 },
      { id: 'gust_02', bounds: [17, 22, 0, 8], dir: [1, -0.2], periodSec: 6, strength: 0.35 },
    ],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_01', at: [7, 8], kind: 'field_note', title: '索道駅の控え', summary: '上にも同じ結び目があった。' },
      { id: 'rec_01b', at: [16.75, 5.25], kind: 'folk_tale', title: '柱の刻み', summary: '山のてっぺんの、もっと上に、根がある。' },
    ],
    exit: { toLayer: 'loom_02_mist_ridge', at: [24, 3] },
  },
};
export const CAST = {
  rito: { name: 'リト', moveSpeed: 1.0, windResist: 1.0, castStability: 1.15, ropeBonusMeters: 0 },
  yui: { name: 'ユイ', moveSpeed: 1.08, windResist: 0.95, castStability: 1.0, ropeBonusMeters: 2 },
  nono: { name: 'nono', moveSpeed: 1.12, windResist: 1.6, castStability: 0.9, ropeBonusMeters: 0 },
};
/** 旧形式（protagonist だけ）も受け取れるようにそろえる */
export function normalize(c) {
  if (c.party) return c;
  const p = c.protagonist || 'rito';
  return { ...c, party: { lead: p, available: [p], allowMidLayerSwitch: false } };
}
