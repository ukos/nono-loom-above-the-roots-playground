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
  loom_02_mist_ridge: {
    layerId: 'loom_02_mist_ridge', part: 4, name: '第2層：霧の岩稜', altitudeMeters: 260, biome: 'alpine_ridge',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    // 出口の跳ね橋は、nono が anc_03 に綱を掛けると下りる
    relayLocks: [{ id: 'relay_ridge_01', requiresRole: 'nono', anchorId: 'anc_03', unlocksGate: 'gate_upper_exit' }],
    gates: [{ id: 'gate_upper_exit', from: 101, to: 103, height: 9 }],
    grid: { width: 28, height: 16 }, metersPerCell: 4,
    ropeInHand: 120,                      // 第1層で絡みがほどけ、全長が使える
    start: { pos: [2, 12], facing: 'east' },
    terrain: {
      span: [-16, 122],
      floor: [[-16, 26, 0], [40, 50, 0], [50, 57, 8], [77, 86, 8], [86, 122, 20]],
      chasm: -34,
      backdrop: [
        [-16, 2, -20, -10, 10], [6, 9, -16, -11, 13], [13, 22, -20, -12, 5], [27, 29, -15, -12, 9], [42, 47, -20, -9, 9],
        [52, 55, -18, -11, 20], [59, 61, -19, -15, 14], [73, 75, -17, -13, 18], [79, 84, -20, -10, 15],
        [88, 94, -20, -11, 28], [106, 122, -20, -12, 25], [-16, -9, -20, 0, 8], [116, 122, -20, 0, 27],
      ],
    },
    anchors: [
      { id: 'anc_01', at: [8.25, 9.125], surface: 'hard_rock', permanent: true },
      { id: 'anc_01b', at: [12.2, 8.75], surface: 'timber_post', permanent: true, land: [51.4, 8] },
      { id: 'anc_02', at: [16.75, 7], surface: 'hard_rock', permanent: false },
      { id: 'anc_02b', at: [21.15, 5.75], surface: 'timber_post', permanent: true, land: [87.6, 20] },
      { id: 'anc_03', at: [24.25, 5], surface: 'hard_rock', permanent: true },
    ],
    ropeGates: [{ id: 'gate_02', at: [17, 7], requiresMeters: 35, mode: 'swing_traverse', hint: '風が止む間を狙う' }],
    windZones: [
      { id: 'gust_01', bounds: [9, 16, 3, 12], dir: [-1, 0], periodSec: 5, strength: 0.65 },
      // 企画書は4秒。記録の「五秒ごとに下から上がる風」と合わせて5秒にし、1つ目と交互に吹かせる
      { id: 'gust_02', bounds: [17, 23, 2, 10], dir: [0.8, -0.3], periodSec: 5, phase: 2.5, strength: 0.5 },
    ],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_02', at: [11, 12], kind: 'weather_log', title: '風見の刻み', summary: '五秒ごとに、下から上がってくる風がある。山が息をしているようだ。' },
      { id: 'rec_02b', at: [20, 10], kind: 'folk_tale', title: '橋番の話', summary: '上の橋は、風と話せる者が綱を結ぶと、ひとりでに下りる。' },
    ],
    exit: { toLayer: 'loom_03_ice_terraces', at: [27.5, 7] },
  },
  loom_03_ice_terraces: {
    layerId: 'loom_03_ice_terraces', part: 4, name: '第3層：氷の棚田', altitudeMeters: 400, biome: 'ice_terraces',
    party: { lead: 'yui', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 30, height: 18 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [2, 14], facing: 'east' },
    terrain: {
      span: [-16, 126],
      floor: [[-16, 11, 0], [11, 18, 1], [18, 29, 2], [43, 46, 2], [46, 49, 4], [49, 52, 6], [52, 61, 8], [61, 73, 20], [73, 77, 22], [77, 80, 24], [80, 84, 26], [98, 105, 26], [105, 126, 40]],
      // 氷の張った床（足が滑る）
      slick: [[11, 29], [43, 58], [73, 84], [98, 103]],
      chasm: -34,
      backdrop: [
        [-16, 4, -20, -11, 8], [9, 24, -20, -13, 6], [31, 40, -20, -16, 4], [44, 50, -20, -10, 10], [53, 59, -20, -10, 17],
        [62, 73, -20, -12, 26], [76, 83, -20, -12, 32], [88, 94, -20, -16, 28], [99, 103, -20, -10, 35], [107, 126, -20, -13, 46],
        [-16, -9, -20, 0, 8], [120, 126, -20, 0, 47],
      ],
    },
    // ice の支点は holdSec 秒ぶら下がると滑って外れる。hidden は響きの杭で見つかる
    anchors: [
      { id: 'anc_01', at: [9, 11], surface: 'ice', permanent: false, holdSec: 8 },
      { id: 'anc_02', at: [14.9, 8], surface: 'hard_rock', permanent: true, land: [62.6, 20] },
      { id: 'anc_03', at: [23.2, 5.5], surface: 'ice', permanent: false, holdSec: 1.6 },
      { id: 'anc_03b', at: [22.5, 4.75], surface: 'hard_rock', permanent: true, hidden: true },
      { id: 'anc_04', at: [25.9, 3.25], surface: 'hard_rock', permanent: true, hidden: true, land: [106.6, 40] },
    ],
    ropeGates: [{ id: 'gate_03', at: [24, 5], requiresMeters: 45, mode: 'ascend_or_swing', hint: '氷の奥で音が返る所を探す' }],
    windZones: [{ id: 'gust_01', bounds: [10, 22, 4, 14], dir: [0, 0.5], periodSec: 7, strength: 0.4 }],
    relicsAvailable: ['rainbow_rope', 'echo_piton'],
    relicPickups: [{ id: 'echo_piton', at: [16.75, 9], label: '響きの杭' }],
    records: [
      { id: 'rec_03', at: [16, 9], kind: 'field_note', title: '氷の中の輪', summary: '金具の溝が、虹のロープと同じ編み目になっている。' },
      { id: 'rec_03b', at: [17.75, 9], kind: 'folk_tale', title: '氷の返事', summary: '氷を打つと、山が返事をする。早く返る所には、道がある。', hidden: true },
    ],
    exit: { toLayer: 'loom_04_root_corridor', at: [28, 4] },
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
