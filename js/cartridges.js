// LOOM 層カートリッジ。1層＝1件。距離は1m単位、at はマス（1マス＝metersPerCell）
// マスから世界座標へ: x = 列×metersPerCell、y = (start の行 − 行)×metersPerCell
export const CARTRIDGES = {
  loom_01_foothills: {
    layerId: 'loom_01_foothills', part: 4, name: '第1層：麓の観測跡', baseMeters: 0, altitudeMeters: 120, biome: 'alpine_foothills',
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
    layerId: 'loom_02_mist_ridge', part: 4, name: '第2層：霧の岩稜', baseMeters: 120, altitudeMeters: 260, biome: 'alpine_ridge',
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
    layerId: 'loom_03_ice_terraces', part: 4, name: '第3層：氷の棚田', baseMeters: 260, altitudeMeters: 400, biome: 'ice_terraces',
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
  loom_04_root_corridor: {
    layerId: 'loom_04_root_corridor', part: 4, name: '第4層：根の回廊', baseMeters: 400, altitudeMeters: 540, biome: 'root_corridor',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    // 分岐で二手に分かれる。下＝岩の道（リト・ユイ）、上＝根の道（nono）
    split: { at: [12, 14], high: ['nono'], low: ['rito', 'yui'], start: [53, 14], join: [101, 111, 14] },
    relayLocks: [
      { id: 'relay_root_01', requiresRole: 'nono', anchorId: 'anc_h1', unlocksGate: 'root_door' },
      { id: 'relay_root_02', requiresRole: 'rito', anchorId: 'anc_r1', unlocksGate: 'root_bridge' },
      { id: 'relay_root_03', requiresRole: 'nono', anchorId: 'anc_lift', unlocksGate: 'lift', lower: 15.5 },
    ],
    gates: [{ id: 'root_door', from: 58, to: 60, height: 9 }],
    grid: { width: 40, height: 18 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [2, 14], facing: 'east' },
    // 木の脈：この秒数で樹液がにじみ、引く。にじむ間（後ろの wet の割合）は節に掛からない
    pulse: { periodSec: 6, wet: .42 },
    terrain: {
      span: [-16, 162],
      floor: [[-16, 14, 0], [14, 22, 1], [22, 30, 0], [44, 70, 0], [84, 100, 0], [100, 112, 14], [126, 132, 14], [132, 142, 28], [142, 162, 40]],
      // 上を通る巨きな根。下からは通り抜け、上から乗れる
      ledges: [{ x0: 50, x1: 62, y: 14 }, { x0: 74, x1: 86, y: 14 }, { x0: 85, x1: 100.5, y: 14, gate: 'root_bridge' }],
      chasm: -34,
      backdrop: [
        [-16, 5, -20, -10, 10], [10, 20, -20, -12, 7], [24, 29, -18, -11, 12], [34, 40, -20, -16, 6], [45, 56, -20, -13, 6], [62, 70, -20, -11, 8],
        [86, 96, -20, -12, 9], [103, 111, -20, -11, 22], [127, 131, -20, -11, 23], [134, 141, -20, -12, 37], [146, 162, -20, -13, 47],
        [-16, -9, -20, 0, 9], [156, 162, -20, 0, 48],
      ],
    },
    // bark は木の節。pulse:true は脈に合わせて樹液がにじむ。sap:true はいつも濡れていて掛からない
    anchors: [
      { id: 'anc_01', at: [9.25, 11.5], surface: 'bark', permanent: true, pulse: true },
      { id: 'anc_h1', at: [15, 8.5], surface: 'bark', permanent: true, pulse: true },
      { id: 'anc_h2', at: [17, 8.25], surface: 'bark', permanent: true, pulse: true },
      { id: 'anc_02', at: [19.25, 11.5], surface: 'hard_rock', permanent: true },
      { id: 'anc_r1', at: [23, 11.625], surface: 'timber_post', permanent: true },
      { id: 'anc_lift', at: [24.65, 9.5], surface: 'bark', permanent: true, land: [101.8, 14], needs: 'lift' },
      { id: 'anc_03', at: [29.75, 7.875], surface: 'bark', permanent: true, pulse: true, needs: 'join' },
      { id: 'anc_04', at: [32.65, 6.25], surface: 'bark', permanent: true, pulse: true, land: [133.8, 28] },
      { id: 'anc_05s', at: [34.4, 4], surface: 'bark', permanent: true, sap: true },
      { id: 'anc_05', at: [35.15, 3.125], surface: 'bark', permanent: true, pulse: true, land: [143.8, 40] },
    ],
    ropeGates: [{ id: 'gate_04', at: [14.5, 14], requiresMeters: 0, mode: 'relay', hint: '上の道から、根の扉をほどく' }],
    windZones: [{ id: 'gust_01', bounds: [15, 18, 6, 11], dir: [-0.8, -0.2], periodSec: 6, phase: 1.5, strength: 0.35 }],
    relicsAvailable: ['rainbow_rope', 'echo_piton'], relicPickups: [],
    records: [
      { id: 'rec_04', at: [11.375, 14], kind: 'field_note', title: '分岐の節', summary: '540mで岩盤から木質へ遷移。二股の根道は同一の幹基部へ収束する。' },
      { id: 'rec_04b', at: [20.25, 10.5], kind: 'folk_tale', title: '双子の根', summary: '根が分かれる場所で迷ったら、息の長い方を選べ。木は自分の名を忘れない。' },
    ],
    exit: { toLayer: 'loom_05_bark_wall', at: [37.5, 4] },
  },
  // 縦の層。at の行は24段目が地面（y=0）、1段＝4m
  loom_05_bark_wall: {
    layerId: 'loom_05_bark_wall', part: 5, name: '第5層：樹皮の縦壁', baseMeters: 540, altitudeMeters: 690, biome: 'bark_wall',
    party: { lead: 'nono', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 24, height: 26 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [1, 24], facing: 'east' },
    pulse: { periodSec: 7, wet: .4 },
    fallBack: 13,                         // 最後に立った棚からこれだけ落ちたら、その棚へ戻す
    terrain: {
      span: [-16, 98],
      floor: [[-16, 16, 0]],
      // 幹から張り出した棚
      ledges: [{ x0: 19, x1: 29, y: 22 }, { x0: 26.6, x1: 37, y: 32 }, { x0: 48, x1: 59, y: 29 }, { x0: 69, x1: 79, y: 46 }, { x0: 45.5, x1: 57, y: 62 }, { x0: 23, x1: 33.5, y: 74 }, { x0: 27.6, x1: 47, y: 84 }],
      chasm: -34,
      backdrop: [[-16, -6, -20, -9, 9], [-16, -9, -20, 0, 8]],
    },
    // peel は、横へ揺らすと剥がれる樹皮の節。真下から掛けて、まっすぐ登る
    anchors: [
      { id: 'anc_a1', at: [3.75, 20.75], surface: 'bark', permanent: true },
      { id: 'anc_a2', at: [4.4, 17.5], surface: 'bark', permanent: true, land: [20.4, 22] },
      { id: 'anc_b1', at: [6.3, 15.125], surface: 'bark', permanent: true, peel: true, land: [27.8, 32] },
      { id: 'anc_d1', at: [16, 9.5], surface: 'bark', permanent: true, pulse: true },
      { id: 'anc_d2', at: [14.6, 7.5], surface: 'bark', permanent: true, land: [56, 62] },
      { id: 'anc_e1', at: [6.55, 2.125], surface: 'bark', permanent: true, peel: true, land: [28.8, 84] },
    ],
    ropeGates: [{ id: 'gate_05', at: [12, 16], requiresMeters: 0, mode: 'sail', hint: '木の吐く息に、帆を張る' }],
    // up は昇る風。duty は、吹いている時間の割合
    windZones: [
      { id: 'breath_01', bounds: [15, 16.25, 11, 17], dir: [0, -1], periodSec: 7, duty: .62, strength: 1, up: true },
      { id: 'breath_02', bounds: [8.375, 10.25, 3.5, 9.5], dir: [0, -1], periodSec: 7, duty: .62, phase: 3, strength: 1, up: true },
      { id: 'gust_01', bounds: [4.5, 7, 16, 18], dir: [1, -0.1], periodSec: 7, phase: 1, strength: 0.22 },
      { id: 'gust_02', bounds: [5, 7, 3, 5.5], dir: [-1, -0.1], periodSec: 6, strength: 0.26 },
    ],
    relicsAvailable: ['rainbow_rope', 'echo_piton', 'wind_sail'],
    relicPickups: [{ id: 'wind_sail', at: [8.5, 16], label: '風張りの帆' }],
    records: [
      { id: 'rec_05', at: [7.6, 16], kind: 'field_note', title: '皮目の測り', summary: '亀裂の深さは60cm。繊維は縦に通り、横へ引く力に弱い。' },
      { id: 'rec_05b', at: [19, 12.5], kind: 'folk_tale', title: '縦の皮', summary: '縦の皮を剥がさぬ者だけが、上へ届く。木は、静かに登る者を落とさない。' },
    ],
    exit: { toLayer: 'loom_06_hollow', at: [10.25, 3] },
  },
  loom_06_hollow: {
    layerId: 'loom_06_hollow', part: 5, name: '第6層：虚の空洞', baseMeters: 690, altitudeMeters: 830, biome: 'hollow',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 20, height: 26 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [2, 24], facing: 'east' },
    pulse: { periodSec: 7, wet: .4 },
    fallBack: 13,
    // 薄い空気。息のゲージが出る。数字は減り方の倍率（上の層ほど大きくする）
    thin: 1,
    // 光の差す所。息が早く戻る [x始まり, x終わり, 下, 上, 柱の傾き]
    lights: [[45, 49.5, 12, 20, -15], [17, 21.5, 47.5, 55, -10], [53, 57.5, 75.5, 83, 12]],
    ringSec: 10,                          // 響き棚が出ている秒数
    terrain: {
      span: [-6, 80],
      floor: [[-6, 23, 0]],
      // ring は響き棚。杭の波が組のどれかに届くと、組が順に鳴ってせり出す
      ledges: [
        { x0: 24.5, x1: 28, y: 2.5, ring: 'A' }, { x0: 29.5, x1: 33, y: 5, ring: 'A' }, { x0: 34.5, x1: 38, y: 7.5, ring: 'A' }, { x0: 39.5, x1: 43, y: 10, ring: 'A' },
        { x0: 44.5, x1: 56, y: 12.5 }, { x0: 46, x1: 57, y: 30 }, { x0: 16, x1: 28.4, y: 48 },
        { x0: 11, x1: 14.5, y: 50.5, ring: 'B' }, { x0: 6, x1: 9.5, y: 53, ring: 'B' }, { x0: 11, x1: 14.5, y: 55.5, ring: 'B' }, { x0: 16, x1: 19.5, y: 58, ring: 'B' },
        { x0: 21, x1: 33, y: 60.5 }, { x0: 47, x1: 58, y: 76 },
        { x0: 59.5, x1: 63, y: 78.5, ring: 'C' }, { x0: 64.5, x1: 68, y: 81, ring: 'C' }, { x0: 59.5, x1: 63, y: 83.5, ring: 'C' }, { x0: 54.5, x1: 58, y: 86, ring: 'C' },
        { x0: 36, x1: 53, y: 88.5 },
      ],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'anc_c1', at: [9.5, 13.5], surface: 'bark', permanent: true, pulse: true },
      { id: 'anc_c2', at: [7.65, 11], surface: 'bark', permanent: true, land: [27.2, 48] },
    ],
    ropeGates: [{ id: 'gate_06', at: [6, 24], requiresMeters: 0, mode: 'ring', hint: '刻みの前で、杭を打つ' }],
    windZones: [
      { id: 'breath_01', bounds: [14.5, 15.5, 15, 21.5], dir: [0, -1], periodSec: 7, duty: .62, strength: 1, up: true },
      { id: 'breath_02', bounds: [8.75, 10.25, 3.5, 9.5], dir: [0, -1], periodSec: 7, duty: .62, phase: 2, strength: 1, up: true },
    ],
    relicsAvailable: ['rainbow_rope', 'echo_piton', 'wind_sail'], relicPickups: [],
    records: [
      { id: 'rec_06', at: [13.25, 16.5], kind: 'field_note', title: '壁の刻線', summary: '刻線の寸法は、地下遺構の規格に近い。同じ設計の折り返しか。断定はしない。' },
      { id: 'rec_06b', at: [7.6, 8.875], kind: 'folk_tale', title: '下の闇', summary: '虚の奥では、下の闇が上を映す。降りた者は、登った者と同じ顔をしている。', hidden: true },
    ],
    exit: { toLayer: 'loom_07_branch_crown', at: [10.25, 1.875] },
  },
  loom_07_branch_crown: {
    layerId: 'loom_07_branch_crown', part: 6, name: '第7層：枝渡りの冠', baseMeters: 830, altitudeMeters: 980, biome: 'crown',
    party: { lead: 'yui', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    // 二手：上＝細い枝（nono が鏡を持つ）、下＝太い枝（リト・ユイ）
    split: { at: [18.25, 18.125], high: ['nono'], low: ['rito', 'yui'], start: [84, 37.5], join: [39, 50, 42.5] },
    relayLocks: [{ id: 'relay_crown_01', requiresRole: 'rito', anchorId: 'anc_r1', unlocksGate: 'limb' }],
    grid: { width: 28, height: 26 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [2, 24], facing: 'east' },
    fallBack: 13,
    thin: 1.15,
    lights: [[70, 75, 23.5, 31, -11], [41.5, 46.5, 42.5, 50, 9], [51.5, 56.5, 72.5, 80, -8]],
    // 影写しの鏡：かざしていられる秒数と、届く距離
    lens: { sec: 8, reach: 32 },
    terrain: {
      span: [-6, 112],
      floor: [[-6, 22, 0]],
      // past は昔の足場（鏡の中だけにある）。now は後から伸びた若い枝（鏡の中には、まだない）
      ledges: [
        { x0: 34, x1: 46, y: 1 },
        { x0: 47.5, x1: 51, y: 3.5, past: 1 }, { x0: 52.5, x1: 56, y: 6, past: 1 }, { x0: 57.5, x1: 61, y: 8.5, past: 1 },
        { x0: 62.5, x1: 74, y: 11 },
        { x0: 57.5, x1: 61, y: 13.5, now: 1 }, { x0: 52.5, x1: 56, y: 16, past: 1 }, { x0: 57.5, x1: 61, y: 18.5, now: 1 }, { x0: 62.5, x1: 66, y: 21, past: 1 },
        { x0: 67.5, x1: 80, y: 23.5 }, { x0: 92, x1: 101, y: 24 },
        { x0: 44, x1: 55, y: 25 },
        { x0: 39, x1: 42.5, y: 27.5, past: 1 }, { x0: 34, x1: 37.5, y: 30, past: 1 }, { x0: 29, x1: 32.5, y: 32.5, past: 1 },
        { x0: 18, x1: 27.5, y: 35 },
        { x0: 29, x1: 32.5, y: 37.5, now: 1 }, { x0: 34, x1: 37.5, y: 40, now: 1 },
        { x0: 39, x1: 50, y: 42.5 },
        { x0: 78, x1: 88, y: 37.5 }, { x0: 56.5, x1: 67, y: 37.5 }, { x0: 51.5, x1: 55, y: 40, gate: 'limb' },
        { x0: 17, x1: 28.5, y: 60 },
        { x0: 30, x1: 33.5, y: 62.5, past: 1 }, { x0: 35, x1: 38.5, y: 65, now: 1 }, { x0: 40, x1: 43.5, y: 67.5, past: 1 }, { x0: 45, x1: 48.5, y: 70, now: 1 },
        { x0: 50, x1: 62, y: 72.5 }, { x0: 61, x1: 78, y: 88 },
      ],
      chasm: -34, backdrop: [],
    },
    // team は、二手に分かれている間に使える組
    anchors: [
      { id: 'anc_01', at: [7, 21.75], surface: 'bark', permanent: true },
      { id: 'anc_e1', at: [21.5, 15.75], surface: 'bark', permanent: true },
      { id: 'anc_02', at: [15.375, 15.25], surface: 'bark', permanent: true, team: 'low' },
      { id: 'anc_h1', at: [18.125, 12.375], surface: 'bark', permanent: true, team: 'high' },
      { id: 'anc_r1', at: [13.25, 11.25], surface: 'bark', permanent: true, team: 'low' },
      { id: 'anc_t1', at: [15, 2.25], surface: 'bark', permanent: true, land: [62.2, 88] },
    ],
    // 影：前に登った誰かの、帰り道。pts は歩いた順（上から下へ）。rope は綱で渡った区間の番号
    traces: [
      { id: 'tr_1', pts: [[66, 11], [59.2, 8.5], [54.2, 6], [49.2, 3.5], [43.5, 1]] },
      { id: 'tr_2', pts: [[71, 23.5], [64.2, 21], [54.2, 16], [64.5, 11]], rope: [1, 2] },
      { id: 'tr_3', pts: [[24, 35], [30.7, 32.5], [35.7, 30], [40.7, 27.5], [47, 25], [53, 25], [70, 23.5]], rope: [5] },
      { id: 'tr_4', pts: [[56, 72.5], [41.7, 67.5], [31.7, 62.5], [24, 60]], rope: [0, 1], sit: 1 },
    ],
    ropeGates: [{ id: 'gate_07', at: [11.5, 23.75], requiresMeters: 0, mode: 'lens', hint: '切れた綱の前で、鏡をかざす' }],
    // needs が解けるまで、風は通らない
    windZones: [
      { id: 'breath_01', bounds: [7.25, 8.25, 8.5, 14], dir: [0, -1], periodSec: 7, duty: .62, strength: 1, up: true, needs: 'join' },
      { id: 'gust_01', bounds: [17, 18.5, 12.5, 15], dir: [1, -0.1], periodSec: 6, strength: 0.24 },
    ],
    relicsAvailable: ['rainbow_rope', 'echo_piton', 'wind_sail', 'shadow_lens'],
    relicPickups: [{ id: 'shadow_lens', at: [10.5, 23.75], label: '影写しの鏡' }],
    records: [
      { id: 'rec_07', at: [24.25, 18], kind: 'field_note', title: '枝上の杭列', summary: '杭は11本で折り返す。最後の1本だけ、抜いて持ち帰った穴が残る。' },
      { id: 'rec_07b', at: [14, 5.875], kind: 'folk_tale', title: '帰り道の影', summary: '鏡に映った影は、帰る道だけを教える。行く道は、まだ誰にも映らない。', hidden: 'lens' },
    ],
    exit: { toLayer: 'loom_08_frost_canopy', at: [18, 2] },
  },
  loom_08_frost_canopy: {
    layerId: 'loom_08_frost_canopy', part: 7, name: '第8層：霜の樹冠', baseMeters: 980, altitudeMeters: 1120, biome: 'frost',
    party: { lead: 'nono', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    // 二手：その場で二組に分かれ、待つ人の重さで、相手の枝を支える
    split: { at: [22.5, 16], high: ['yui'], low: ['rito', 'nono'], start: [92.5, 32], join: [72, 84.5, 44.5] },
    relayLocks: [],
    gates: [{ id: 'curtain', from: 15, to: 16, height: 9, ice: true }],
    grid: { width: 28, height: 26 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [1.5, 24], facing: 'east' },
    fallBack: 13,
    // rest は、立ち止まったときの息の戻り方の倍率。上の層ほど遅い
    thin: 1.4, rest: .6,
    lights: [[51, 56, 9.5, 17, -10], [84, 88, 32, 39, 9], [76, 81, 44.5, 52, -9], [57, 62, 58, 66, 9], [66, 71, 74, 82, -8]],
    // 待つ人が立つ所。立っている間だけ、同じ名前の hold の枝が持ち上がる
    seats: [{ id: 'sC', x0: 90, x1: 95, y: 32 }, { id: 'sD', x0: 67, x1: 71.5, y: 37 }, { id: 'sE', x0: 82.5, x1: 87, y: 39.5 }, { id: 'sJ', x0: 72, x1: 77, y: 44.5 }],
    terrain: {
      span: [-6, 112],
      floor: [[-6, 26, 0]],
      // frail は霜の枝。動くとひびが入り、止まると結び直す。slick は滑る枝
      ledges: [
        { x0: 27.5, x1: 33.5, y: 2, frail: 1 }, { x0: 35, x1: 38.5, y: 4.5, frail: 1 }, { x0: 40, x1: 46, y: 7, frail: 1 },
        { x0: 47.5, x1: 58, y: 9.5 }, { x0: 56, x1: 67, y: 24.5 },
        { x0: 68.5, x1: 74.5, y: 27, frail: 1 }, { x0: 76, x1: 82, y: 29.5, frail: 1, slick: 1 },
        { x0: 83.5, x1: 95, y: 32 },
        { x0: 78.5, x1: 82, y: 34.5, hold: 'sC' }, { x0: 67, x1: 77, y: 37 },
        { x0: 96.5, x1: 100, y: 34.5, hold: 'sD' }, { x0: 91.5, x1: 95, y: 37, hold: 'sD' }, { x0: 82.5, x1: 90, y: 39.5 },
        { x0: 62, x1: 65.5, y: 39.5, hold: 'sE' }, { x0: 67, x1: 70.5, y: 42, hold: 'sE' }, { x0: 72, x1: 84.5, y: 44.5 },
        { x0: 91.5, x1: 95, y: 42, hold: 'sJ' }, { x0: 86, x1: 90, y: 44.5, hold: 'sJ' },
        { x0: 47, x1: 59.5, y: 45.5 },
        { x0: 41.5, x1: 45.5, y: 48, frail: 1 }, { x0: 34, x1: 40, y: 50.5, frail: 1, slick: 1 }, { x0: 41.5, x1: 45.5, y: 53, frail: 1 }, { x0: 47, x1: 52, y: 55.5, frail: 1 },
        { x0: 53.5, x1: 66, y: 58 }, { x0: 62, x1: 75, y: 74 }, { x0: 86, x1: 101, y: 88 },
      ],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'anc_a', at: [13.7, 18.25], surface: 'hard_rock', permanent: true, hidden: true, land: [57.2, 24.5] },
      { id: 'anc_i', at: [16.375, 10.25], surface: 'ice', permanent: false, holdSec: 9, needs: 'join' },
      { id: 'anc_b', at: [15.2, 5.875], surface: 'hard_rock', permanent: true, hidden: true, land: [63.2, 74] },
    ],
    ropeGates: [{ id: 'gate_08', at: [3.5, 24], requiresMeters: 0, mode: 'echo', hint: '氷の幕の前で、杭を打つ' }],
    windZones: [
      { id: 'gust_01', bounds: [19, 20.25, 13, 17.5], dir: [-1, -0.1], periodSec: 6, strength: 0.42 },
      { id: 'gust_02', bounds: [8.5, 12.25, 9.5, 12.5], dir: [-1, -0.1], periodSec: 6, phase: 2, strength: 0.42 },
      { id: 'breath_01', bounds: [19, 20.25, 1.5, 6], dir: [0, -1], periodSec: 7, duty: .62, strength: 1, up: true },
    ],
    relicsAvailable: ['rainbow_rope', 'echo_piton', 'wind_sail', 'shadow_lens'], relicPickups: [],
    records: [
      { id: 'rec_08', at: [19.75, 12.875], kind: 'field_note', title: '霜結の測り', summary: '霜の付いた枝は、よく滑る。静かに荷を掛ければ、折れずにたわんで戻る。' },
      { id: 'rec_08b', at: [14, 9.5], kind: 'folk_tale', title: '白い枝', summary: '白い枝は折れない。待つ者の重さだけを、支えてくれる。', hidden: true },
    ],
    exit: { toLayer: 'loom_09_knotted_trunk', at: [24, 2] },
  },
  loom_09_knotted_trunk: {
    layerId: 'loom_09_knotted_trunk', part: 8, name: '第9層：結び目の幹', baseMeters: 1120, altitudeMeters: 1250, biome: 'knotted',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 28, height: 26 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [1.5, 24], facing: 'east' },
    fallBack: 13,
    thin: 1.5, rest: .5,
    // 幹がひと息つく秒数。膨らんだ時に結ぶと保ち、縮んだ時に結ぶと、次の息で弾ける
    breathSec: 7,
    // 切れた帯。a と b の間を自分の綱で継ぐと、同じ色の段がぜんぶ張る。cost は、その間あずける長さ。tails は、上の足場にある同じ帯の手繰り口（締める・ゆるめる）
    bands: [
      { id: 'red', name: '赤', cost: 28, a: [12, 0], b: [39, 5], tails: [[64.5, 40], [40, 50], [27.5, 65], [60, 75]] },
      { id: 'gold', name: '金', cost: 39, a: [26, 30], b: [64.5, 30], tails: [[33, 65], [65, 75]] },
      { id: 'blue', name: '青', cost: 54, a: [70, 40], b: [17.2, 50], tails: [[38, 65], [70, 75]] },
    ],
    // 大結び：ここで三色がそろうと、幹が根づき、綱が返ってくる
    great: [56.5, 76, 75],
    lights: [[31, 36, 15, 23, -9], [67, 72, 30, 38, 9], [35, 40, 50, 58, -9], [28.5, 32, 65, 73, 9], [66, 71, 75, 83, -8]],
    terrain: {
      span: [-6, 112],
      floor: [[-6, 24, 0]],
      // band は、その色の帯が張っている間だけ乗れる段。all は、幹が根づいてからの段
      ledges: [
        { x0: 25.5, x1: 29, y: 2.5 }, { x0: 30.5, x1: 42, y: 5 },
        { x0: 43.5, x1: 47, y: 7.5, band: 'red' }, { x0: 48.5, x1: 52, y: 10, band: 'red' }, { x0: 43.5, x1: 47, y: 12.5, band: 'red' },
        { x0: 30.5, x1: 42, y: 15 }, { x0: 24, x1: 42, y: 30 }, { x0: 56, x1: 76, y: 30 },
        { x0: 77.5, x1: 81, y: 32.5, band: 'gold' }, { x0: 82.5, x1: 86, y: 35, band: 'gold' }, { x0: 77.5, x1: 81, y: 37.5, band: 'gold' },
        { x0: 62, x1: 76, y: 40 },
        { x0: 57, x1: 60.5, y: 42.5, band: 'gold' }, { x0: 52, x1: 55.5, y: 45, band: 'gold' }, { x0: 47, x1: 50.5, y: 47.5, band: 'gold' },
        { x0: 32, x1: 45.5, y: 50 }, { x0: 6, x1: 18, y: 50 },
        { x0: 19.5, x1: 23, y: 52.5, band: 'blue' }, { x0: 14.5, x1: 18, y: 55, band: 'blue' }, { x0: 9.5, x1: 13, y: 57.5, band: 'blue' }, { x0: 14.5, x1: 18, y: 60, band: 'blue' }, { x0: 19.5, x1: 23, y: 62.5, band: 'blue' },
        { x0: 24.5, x1: 40, y: 65 },
        { x0: 41.5, x1: 45, y: 67.5, band: 'red' }, { x0: 46.5, x1: 50, y: 70, band: 'gold' }, { x0: 51.5, x1: 55, y: 72.5, band: 'red' },
        { x0: 56.5, x1: 76, y: 75 },
        { x0: 77.5, x1: 81, y: 77.5, band: 'all' }, { x0: 82.5, x1: 86, y: 80, band: 'all' }, { x0: 77.5, x1: 81, y: 82.5, band: 'all' }, { x0: 82.5, x1: 86, y: 85, band: 'all' },
        { x0: 87.5, x1: 101, y: 87.5 },
      ],
      chasm: -34, backdrop: [],
    },
    // この幹は、掛けた綱を手放すと返してくれる（permanent: false）。結んだ所だけが残る
    anchors: [
      { id: 'anc_01', at: [10.825, 16.875], surface: 'fibre', permanent: false, land: [40.8, 30] },
      { id: 'anc_02', at: [12.25, 13.375], surface: 'fibre', permanent: false },
      { id: 'anc_03', at: [6.25, 8.375], surface: 'fibre', permanent: false },
    ],
    ropeGates: [{ id: 'gate_09', at: [15, 5.25], requiresMeters: 121, mode: 'tie_all', hint: 'あと1m。長く引き出せる人がいる' }],
    windZones: [
      { id: 'gust_01', bounds: [10.5, 13.5, 13.5, 16.5], dir: [-1, -0.1], periodSec: 6, strength: 0.2 },
      { id: 'gust_02', bounds: [4.5, 7, 8.5, 11.5], dir: [1, -0.1], periodSec: 6, phase: 3, strength: 0.2 },
    ],
    relicsAvailable: ['rainbow_rope', 'echo_piton', 'wind_sail', 'shadow_lens'], relicPickups: [],
    records: [
      { id: 'rec_09', at: [18.4, 16.5], kind: 'field_note', title: '幹周の繊維', summary: '幹を巻く繊維は、索道の綱、氷の溝の綱と同じ組み方。三つとも、手元の綱と同じ材でできている。' },
      { id: 'rec_09b', at: [8.25, 20.25], kind: 'folk_tale', title: '天の根の結び', summary: '天の根は、縛るものではない。息の余りを残して、結んでおくもの。' },
    ],
    exit: { toLayer: 'loom_10_observatory', at: [24, 2.125] },
  },
  loom_10_observatory: {
    layerId: 'loom_10_observatory', part: 8, name: '第10層：雲の上の観測点', baseMeters: 1250, altitudeMeters: 1350, biome: 'summit',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 30, height: 26 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [1.5, 24], facing: 'east' },
    fallBack: 19,
    thin: 1.5, rest: .5, lens: { sec: 10, reach: 32 },
    // 台。遺物を返すと、その道具は使えなくなり、かわりにその場が応える。控えは、ほかの3つのあと
    stands: [
      { id: 'echo_piton', name: '響きの杭', at: [60, 68.5] },
      { id: 'wind_sail', name: '風張りの帆', at: [97, 70] },
      { id: 'shadow_lens', name: '影写しの鏡', at: [26, 66] },
      { id: 'notes', name: '結びの控え', at: [64, 56] },
    ],
    // 地底の拍の間隔（秒）
    beatSec: 4,
    lights: [[26, 31, 2.5, 11, 9], [82, 87, 14, 22, -8], [36, 41, 44, 52, -9], [54, 60, 56, 64, -8]],
    terrain: {
      span: [-6, 116],
      floor: [[-6, 20, 0]],
      ledges: [
        { x0: 21.5, x1: 34.5, y: 2.5 }, { x0: 48, x1: 60, y: 4 },
        { x0: 61.5, x1: 65, y: 6.5, past: 1 }, { x0: 66.5, x1: 70, y: 9, past: 1 }, { x0: 71.5, x1: 75, y: 11.5, past: 1 },
        { x0: 76.5, x1: 90, y: 14 }, { x0: 60, x1: 74, y: 28 }, { x0: 30, x1: 46.5, y: 44 },
        { x0: 49.5, x1: 78, y: 56 },
        { x0: 44.5, x1: 48, y: 58.5, past: 1 }, { x0: 39.5, x1: 43, y: 61, past: 1 }, { x0: 34.5, x1: 38, y: 63.5, past: 1 }, { x0: 20, x1: 33, y: 66 },
        { x0: 73.5, x1: 77, y: 58.5, past: 1 }, { x0: 68.5, x1: 72, y: 61, past: 1 }, { x0: 73.5, x1: 77, y: 63.5, past: 1 }, { x0: 68.5, x1: 72, y: 66, past: 1 }, { x0: 54, x1: 67, y: 68.5 },
        { x0: 90, x1: 103, y: 70 },
      ],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'anc_01', at: [10.25, 20.125], surface: 'fibre', permanent: false },
      { id: 'anc_02', at: [18.825, 17.375], surface: 'fibre', permanent: false, land: [73, 28] },
      { id: 'anc_03', at: [12.05, 10.375], surface: 'fibre', permanent: false, land: [50.8, 56] },
      { id: 'anc_e', at: [20, 4], surface: 'hard_rock', permanent: false, hidden: true },
    ],
    traces: [],
    ropeGates: [{ id: 'gate_10', at: [16, 10], requiresMeters: 0, mode: 'return', hint: '借りた物を、台に返す' }],
    // until の遺物を返すと、その風は止む
    windZones: [
      { id: 'gust_01', bounds: [9, 11, 20, 23.5], dir: [-1, -0.1], periodSec: 6, strength: 0.18 },
      { id: 'breath_01', bounds: [12, 13, 12.5, 17], dir: [0, -1], periodSec: 7, duty: .62, strength: 1, up: true },
      { id: 'gust_02', bounds: [8, 11, 8, 10], dir: [1, -0.1], periodSec: 6, phase: 2, strength: 0.16, until: 'wind_sail' },
      { id: 'breath_02', bounds: [20, 21, 6, 10], dir: [0, -1], periodSec: 7, duty: .62, strength: 1, up: true },
    ],
    relicsAvailable: ['rainbow_rope', 'echo_piton', 'wind_sail', 'shadow_lens'], relicPickups: [],
    records: [
      { id: 'rec_10a', at: [18.5, 10], kind: 'field_note', title: '上方の観測点', summary: '真鍮の筒は、真下を向いている。麓の筒と、向かい合わせに据えてある。' },
      { id: 'rec_10b', at: [7.6, 7.5], kind: 'folk_tale', title: '山の眠り', summary: '根と空が同じ呼吸を刻むとき、山は眠る。' },
      { id: 'rec_10', at: [16, 10], kind: 'field_note', title: '四点の同期', summary: '杭、帆、鏡、控え。四点の拍、そろう。破損なし。', hidden: 'sync' },
    ],
    exit: { toLayer: 'loom_11_underside', at: [16, 10] },
  },
  // ---- 第二部 ----
  loom_11_underside: {
    layerId: 'loom_11_underside', part: 9, name: '第11層：根の裏側', baseMeters: 1350, altitudeMeters: 1450, biome: 'underside',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 25, height: 20 }, metersPerCell: 4,
    ropeInHand: 120,
    start: { pos: [1.5, 18], facing: 'east' },
    fallBack: 17, thin: 1.2, rest: .7,
    turns: true,                          // 根の裏にも立てる層の印。t のある足場は、厚さ t の根で、裏も歩ける
    // 結びの輪。宙でくぐると、落ちる向きが入れ替わる
    rings: [[61.5, 44], [43.5, 68]],
    // 糸を返す所。返すと全長が cost だけ短くなり、返した色が道になる
    give: { id: 'red', name: '赤', at: [34, 70], cost: 18 },
    terrain: {
      span: [-6, 100],
      floor: [[-6, 18, 0]],
      ledges: [
        { x0: 21.5, x1: 40, y: 1.5, t: 2.4 }, { x0: 8, x1: 30, y: 14, t: 2.4 }, { x0: 44, x1: 62, y: 14.5, t: 2.4 },
        { x0: 52, x1: 74, y: 29, t: 2.4 }, { x0: 28, x1: 48, y: 42, t: 2.4 }, { x0: 5, x1: 16.3, y: 42.4, t: 2.8 },
        { x0: 19.1, x1: 23, y: 44.9 }, { x0: 25.8, x1: 30, y: 47.4 }, { x0: 32.8, x1: 56, y: 49.9, t: 2.4 },
        { x0: 48, x1: 78, y: 64, t: 2.5 }, { x0: 14, x1: 40, y: 70, t: 2.4 },
        { x0: 40, x1: 79.5, y: 70, thread: 1 }, { x0: 79, x1: 95, y: 70 },
      ],
      chasm: -34, backdrop: [],
    },
    // side は、掛けられる側（1 表、-1 裏）。flip は、登り切ると天井に立つ節
    anchors: [
      { id: 'anc_01', at: [9.25, 12], surface: 'fibre', permanent: false, side: 1 },
      { id: 'anc_02', at: [14.25, 11.4], surface: 'fibre', permanent: false, side: 1, flip: 1 },
      { id: 'anc_03', at: [5.5, 10.5], surface: 'fibre', permanent: false, side: -1 },
    ],
    traces: [],
    ropeGates: [{ id: 'gate_11', at: [10, 17.6], requiresMeters: 0, mode: 'turn', hint: '根の端から、裏へ回る' }],
    windZones: [{ id: 'gust_01', side: -1, bounds: [4, 6, 7, 10], dir: [1, 0], periodSec: 6, strength: 0.16 }],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_11', at: [4, 15.1], kind: 'field_note', title: '結び目の列', summary: '表の結び目は二十三。裏にも、同じ数だけある。両側から、歩いた人がいる。' },
      { id: 'rec_11b', at: [15.5, 10.75], kind: 'folk_tale', title: '落ちる先', summary: '根の裏を歩く者は、空へ落ちる。空は、まだ受け止めてくれない。' },
    ],
    exit: { toLayer: 'loom_12_isles', at: [22.5, 0.5] },
  },
  loom_12_isles: {
    layerId: 'loom_12_isles', part: 9, name: '第12層：浮き島の群れ', baseMeters: 1450, altitudeMeters: 1600, biome: 'isles',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 36, height: 22 }, metersPerCell: 4,
    ropeInHand: 102,
    start: { pos: [1, 18], facing: 'east' },
    fallBack: 17, thin: 1.2, rest: .7,
    // 軽い島。home は根に抱えられている場所（上面の中央）、w 幅、t 厚さ、wt 重さ（大きいほど、たぐるのが遅い）、gold は金を返した後の並び
    isles: [
      { id: 'isle_a', home: [31, 3], w: 6, t: 1.8, wt: 1, gold: [30, 56] },
      { id: 'isle_b', home: [60, 5], w: 6, t: 1.8, wt: 1, gold: [38.5, 53.6] },
      { id: 'isle_c', home: [94, 9], w: 6, t: 1.8, wt: 1, gold: [47, 51.2] },
      { id: 'isle_d', home: [105, 10], w: 6, t: 1.8, wt: 1, gold: [55.5, 48.8] },
      { id: 'isle_e', home: [105, 32], w: 6, t: 1.8, wt: 1.1, gold: [64, 46.4] },
      { id: 'isle_f', home: [95, 35], w: 6, t: 1.8, wt: 1.1, gold: [21.5, 58.4] },
    ],
    give: { id: 'gold', name: '金', at: [79, 44], cost: 18 },
    terrain: {
      span: [-16, 142],
      floor: [[-16, 18, 0]],
      // 重い島。t は下へ続く岩の深さ
      ledges: [
        { x0: 37, x1: 54, y: 4, t: 7 }, { x0: 64, x1: 84, y: 20, t: 17 }, { x0: 110, x1: 130, y: 26, t: 17 },
        { x0: 114, x1: 130, y: 44, t: 8 }, { x0: 70, x1: 98, y: 44, t: 5 }, { x0: -4, x1: 16, y: 60.8, t: 9 },
      ],
      chasm: -34, backdrop: [],
    },
    // below：島ごと昇るための杭。この高さより下からだけ掛けられる
    anchors: [
      { id: 'anc_01', at: [16.15, 12.35], surface: 'fibre', permanent: false, below: 3 },
      { id: 'anc_02', at: [27.65, 10.875], surface: 'fibre', permanent: false, below: 3 },
      { id: 'anc_03', at: [28.3, 7.125], surface: 'fibre', permanent: false, land: [115.2, 44] },
    ],
    traces: [],
    ropeGates: [{ id: 'gate_12', at: [4.5, 18], requiresMeters: 0, mode: 'haul', hint: '軽い島を、たぐり寄せる' }],
    windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    // 先人の野営跡。上へ行くほど、書かれた字が減っていく
    records: [
      { id: 'rec_12a', at: [12, 17], kind: 'field_note', title: '野営の跡、一つめ', summary: '島は七つ見える。綱を掛ければ寄り、離せば戻る。明日は東の大きい島へ移る。水は、あと三日。' },
      { id: 'rec_12b', at: [18.8, 13], kind: 'field_note', title: '野営の跡、二つめ', summary: '島が動く。距離は、書いても合わない。綱を、一本残す。' },
      { id: 'rec_12c', at: [31, 11.5], kind: 'field_note', title: '野営の跡、三つめ', summary: '根は、下から来ていない。' },
      { id: 'rec_12d', at: [23.5, 7], kind: 'folk_tale', title: '野営の跡、四つめ', summary: '（字は無い。島をつなぐ線が、五本だけ引いてある）' },
    ],
    exit: { toLayer: 'loom_13_cloud_river', at: [1, 2.8] },
  },
  loom_13_cloud_river: {
    layerId: 'loom_13_cloud_river', part: 9, name: '第13層：雲の川', baseMeters: 1600, altitudeMeters: 1700, biome: 'river',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 36, height: 22 }, metersPerCell: 4,
    ropeInHand: 84,
    start: { pos: [1, 18], facing: 'east' },
    fallBack: 17, thin: 1.2, rest: .7,
    // 雲の川。path は流れの道筋（島の上面の中央）、speed は秒速、count は流れている島の数。dry は、緑を返すまで流れない川
    rivers: [
      { id: 'r1', speed: 2.6, count: 5, path: [[21.4, -20], [21.4, -2.6], [22.4, -.6], [26, -.6], [55, -.6], [60.2, -.6], [61.6, -2.6], [61.7, -20]] },
      { id: 'r2', speed: 3.2, count: 4, path: [[100, -20], [100, -2], [98.6, .2], [95, .2], [86, .2], [84, .2], [83.4, .2], [83.2, .2], [83.1, .1], [83, -2], [82.9, -20]] },
      { id: 'r3', speed: 3.0, count: 5, path: [[99, 27], [99.2, 16.6], [100.6, 13.5], [105, 13.5], [122, 13.5], [127.4, 13.7], [129, 18], [129, 32], [127.6, 36], [123, 36], [113, 36], [109.4, 36], [108.4, 35.6], [107.9, 33], [107.9, 20]] },
      { id: 'r4', speed: 2.8, count: 5, path: [[84.6, 15], [84.6, 32], [83.2, 34.6], [79, 34.6], [48, 34.6], [44, 34.4], [42.2, 31], [42, 16]] },
      { id: 'r5', speed: 2.8, count: 6, w: 5.6, path: [[42.4, 62], [42.5, 47], [43.6, 44.2], [47, 44.2], [78, 44.2], [82.6, 44.6], [84, 48], [84, 64]] },
      { id: 'r6', speed: 2.6, count: 5, dry: 1, path: [[10.4, 28], [10.4, 41], [9.4, 43.8], [5, 44], [-1.6, 44.6], [-3.4, 49], [-3.2, 57], [-1, 61.4], [4, 61.8], [9.4, 61.8], [11, 64], [11.2, 80]] },
    ],
    give: { id: 'green', name: '緑', at: [24, 44], cost: 18 },
    terrain: {
      span: [-16, 142],
      floor: [[-16, 18, 0]],
      ledges: [
        { x0: 64.5, x1: 80, y: 0, t: 14 }, { x0: 104, x1: 122, y: 1.5, t: 15 }, { x0: 88, x1: 104.6, y: 36, t: 6 },
        { x0: 14.2, x1: 38.6, y: 44, t: 9 }, { x0: 14.6, x1: 33, y: 62, t: 6 },
      ],
      chasm: -34, backdrop: [],
    },
    // 動かない支点は、ひとつも無い
    anchors: [], traces: [],
    ropeGates: [{ id: 'gate_13', at: [20, 18], requiresMeters: 0, mode: 'moor', hint: '島を結んで止め、流れに並べさせる' }],
    windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    // on は、流れる島に載っている記録
    records: [
      { id: 'rec_13a', at: [18, 18], kind: 'field_note', title: '岸に刻まれた線', summary: '流れに沿って、短い線が並んでいる。五本ごとに、ひとつ長い。……島が通るのを、数えていた人がいる。' },
      { id: 'rec_13b', at: [0, 0], on: 'r3_1', dx: -1.3, kind: 'field_note', title: '流れてきた、索道の金具', summary: '鉄の滑車と、支柱の頭。刻印は「麓・一号」。麓の観測跡にあったものと、同じ型。錆びていない。' },
      { id: 'rec_13c', at: [24.5, 9], kind: 'field_note', title: '結び目の跡がある岩', summary: '岩の角が、綱で擦れて丸くなっている。跡は、いくつも重なっている。ひとりが通った数ではない。' },
      { id: 'rec_13d', at: [7.4, 7], kind: 'folk_tale', title: '川の言い伝え', summary: '空の川に、源は無い。織る手が筬を打つたび、押された雲が流れる。手が止まれば、川も止まる。' },
    ],
    exit: { toLayer: 'loom_14_calm_garden', at: [6.75, 2.5] },
  },
  loom_14_calm_garden: {
    layerId: 'loom_14_calm_garden', part: 9, name: '第14層：凪の庭', baseMeters: 1700, altitudeMeters: 1800, biome: 'calm',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 38, height: 22 }, metersPerCell: 4,
    ropeInHand: 66,
    start: { pos: [1, 18], facing: 'east' },
    fallBack: 17, thin: 1.2, rest: .7,
    // 釣り合いの組。k は重さ1の差で動く高さ、lo〜hi は動ける幅、counter は人の乗れない重り、stone は島に積まれた石、gold は青を返した後の並び、post は杭の位置
    balance: [
      { id: 's1', k: 5, lo: 0, hi: 5, isles: [{ id: 'a1', home: [21.9, 0], post: -1.2, gold: [59.4, 39.4] }, { id: 'a2', home: [28.1, 0], post: -1.2, gold: [67, 36.9] }] },
      { id: 's2', k: 5, lo: -2.5, hi: 5, counter: 2, isles: [{ id: 'b1', home: [49.4, 10], gold: [74.6, 34.4] }] },
      { id: 's3', k: 5, lo: 0, hi: 5, isles: [{ id: 'c1', home: [64, 14], gold: [82.4, 31.9] }, { id: 'c2', home: [84, 14], w: 16, stone: 3, post: 6.6, gold: [94.6, 29.4] }] },
      { id: 's4', k: 2.8, lo: -5.6, hi: 5.6, isles: [{ id: 'd1', home: [112, 14], gold: [108.2, 26.9] }, { id: 'd2', home: [118.2, 14], gold: [116, 24.4] }, { id: 'd3', home: [124.4, 14], gold: [123.8, 21.9] }] },
    ],
    give: { id: 'blue', name: '青', at: [135, 19.5], cost: 18 },
    terrain: {
      span: [-16, 156],
      floor: [[-16, 18, 0]],
      ledges: [
        { x0: 27.4, x1: 45.6, y: 7.5, t: 3 }, { x0: 53.2, x1: 60, y: 14, t: 8 }, { x0: 68, x1: 74.4, y: 14, t: 9 }, { x0: 93.6, x1: 108, y: 14, t: 11 },
        { x0: 128.4, x1: 146, y: 19.5, t: 9 }, { x0: 37, x1: 55.4, y: 41.5, t: 6 },
      ],
      chasm: -34, backdrop: [],
    },
    // tie：島の上から結ぶためだけの杭
    anchors: [{ id: 'peg_14', at: [32, 12.6], surface: 'fibre', permanent: false, tie: 1 }], traces: [],
    ropeGates: [{ id: 'gate_14', at: [6, 18], requiresMeters: 0, mode: 'weight', hint: '3人の重さで、島の高さを合わせる' }],
    windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_14a', at: [2.6, 18], kind: 'field_note', title: '庭の手入れ帳', summary: '「風ノ日ハ、島ガ勝手ニ動ク。凪ノ日ダケ、重サヲ量レル。」……日付の欄に、凪の日はひとつも無い。' },
      { id: 'rec_14b', at: [9.5, 16.125], kind: 'field_note', title: '三つの足跡', summary: '石の上に、大きさの違う足跡が三つ。横に、三本・二本・一本の線が刻んである。' },
      { id: 'rec_14c', at: [25.4, 14.5], kind: 'field_note', title: '帆の形をした影', summary: '壁に、帆の形の白い跡。長いあいだ、ここに何かが掛けてあった。私たちが返した帆と、同じ大きさ。' },
      { id: 'rec_14d', at: [35.4, 13.125], kind: 'folk_tale', title: '庭の言い伝え', summary: '織り手は、風を借りて織る。帆が戻れば、手を休める。手が休めば、庭は凪ぐ。' },
    ],
    exit: { toLayer: 'loom_15_sky_loom', at: [10.5, 7.625] },
  },
  loom_15_sky_loom: {
    layerId: 'loom_15_sky_loom', part: 9, name: '第15層：空の織り場', baseMeters: 1800, altitudeMeters: 1900, biome: 'loom',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 30, height: 22 }, metersPerCell: 4,
    ropeInHand: 48,
    start: { pos: [1, 18], facing: 'east' },
    fallBack: 17, thin: 1.2, rest: .7,
    // 踏み木。立って踏むか、ここで待つ仲間へ合図を送ると、たて糸の表と裏が入れ替わる
    shed: { treadles: [{ id: 'ta', x0: 11.6, x1: 14.6, y: 0 }, { id: 'tb', x0: 44, x1: 47, y: 3.6 }, { id: 'tc', x0: 50, x1: 53, y: 26 }, { id: 'td', x0: 3.4, x1: 6.4, y: 26 }, { id: 'te', x0: 8.6, x1: 11.6, y: 39 }] },
    balance: [{ id: 's5', k: 5, lo: -5, hi: 8, counter: 4, isles: [{ id: 'u1', home: [-4.2, 32], gold: [-4.2, 38.8] }] }],
    // 最後のよこ糸。a で端を結び、b まで通す。結ぶのは by
    weft: { id: 'violet', name: '紫', a: [13.6, 39], b: [31.9, 39], cost: 18, by: 'rito' },
    give: { id: 'violet', name: '紫', at: [31.9, 39], cost: 18 },
    terrain: {
      span: [-16, 90],
      floor: [[-16, 18, 0]],
      // shed：0 と 1 で、入れ替わりに表へ出る糸。belt：流れる帯（0 の時に右へ、の速さ）。hue：返した色
      ledges: [
        { x0: 20.2, x1: 24.8, y: 0, shed: 0, hue: 'red' }, { x0: 27, x1: 31.6, y: 1.2, shed: 1, hue: 'red' }, { x0: 33.8, x1: 38.4, y: 2.4, shed: 0, hue: 'red' },
        { x0: 41, x1: 57, y: 3.6, t: 12 }, { x0: 60, x1: 67, y: 14, t: 6 }, { x0: 40.4, x1: 56, y: 26, t: 5 },
        { x0: 26.4, x1: 38, y: 26, belt: 7, hue: 'green' }, { x0: 12.2, x1: 24, y: 26, belt: -7, hue: 'green' },
        { x0: 0, x1: 10, y: 26, t: 7 }, { x0: .6, x1: 15, y: 39, t: 4 },
        { x0: 17, x1: 19.8, y: 39, shed: 0, hue: 'violet' }, { x0: 21.7, x1: 24.5, y: 39, shed: 1, hue: 'violet' }, { x0: 26.4, x1: 29.2, y: 39, shed: 0, hue: 'violet' },
        { x0: 31, x1: 44, y: 39, t: 6 },
      ],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'gold_a', at: [14.825, 13.925], surface: 'fibre', permanent: false, shed: 1, land: [60.9, 14] },
      { id: 'gold_b', at: [14.2, 10.925], surface: 'fibre', permanent: false, shed: 0, land: [55.1, 26] },
    ], traces: [],
    ropeGates: [{ id: 'gate_15', at: [5, 18], requiresMeters: 0, mode: 'shed', hint: '合図で、糸の表と裏を入れ替える' }],
    windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_15a', at: [1.8, 18], kind: 'field_note', title: '織り場の札', summary: '「踏ム者ト、通ス者。一人デハ織レナイ。」……札は一枚きり。踏む者の名も、通す者の名も、書かれていない。' },
      { id: 'rec_15b', at: [13, 17.1], kind: 'field_note', title: '滑車の木型', summary: '索道の滑車と、同じ形の木型。裏に、麓の工房の印。……印は、彫られたのではなく、写されている。ここで見た人が、持ち帰ったらしい。' },
      { id: 'rec_15c', at: [11, 11.5], kind: 'field_note', title: '五本の線', summary: '柱に、五本の線。野営の跡にあったものと同じ手だ。四本目までは浅く、五本目だけ、途中で止まっている。' },
      { id: 'rec_15d', at: [1.2, 8.25], kind: 'folk_tale', title: '織り場の言い伝え', summary: '空は、織りかけがよい。織り終えた空には、風が吹き、糸は誰のものでもなくなる。' },
    ],
    exit: { toLayer: 'loom_16_water_mirror', at: [8.6, 8.25] },
  },
  // ======== 第三部（地上の旅） ========
  loom_16_water_mirror: {
    layerId: 'loom_16_water_mirror', part: 10, name: '第16層：水鏡の里', baseMeters: 620, altitudeMeters: 760, biome: 'paddy',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 42, height: 22 }, metersPerCell: 4,
    ropeInHand: 30,
    start: { pos: [1, 18], facing: 'east' },
    // 編み台と、素材の束。1束で each メートル伸びる
    braid: { bench: [50, 9], each: 5, strokes: 6, fibre: '麻', bundles: [{ id: 'hemp_a', at: [38, 9], label: '稲架の麻束' }, { id: 'hemp_b', at: [77.6, 20], label: '蔵の麻束' }, { id: 'hemp_c', at: [98, 20], label: '桜の下の麻束' }] },
    // 水面。needs は、水口を開けるまで乾いている田
    water: [{ id: 'wa', x0: 9, x1: 27, y: 0 }, { id: 'wb', x0: 61.5, x1: 73, y: 9, needs: 'sluice' }, { id: 'wc', x0: 139, x1: 154.5, y: 9 }],
    sluice: { id: 'sluice', at: [57.6, 9] },
    terrain: {
      span: [-16, 178],
      floor: [[-16, 30, 0], [30, 92, 9], [132, 158, 9], [158, 178, 24]],
      ledges: [{ x0: 70, x1: 80, y: 20, t: 3.4 }, { x0: 91, x1: 102, y: 20, t: 4 }],
      chasm: -34, backdrop: [[-16, 26, -20, -14, 1.4], [-16, 22, -20, -17.5, 2.8], [60, 86, -20, -16, 15], [166, 178, -20, -9, 30]],
    },
    // hidden: 'mirror' は、水に映るまで見つからない
    anchors: [
      { id: 'm1', at: [7.35, 14.85], surface: 'fibre', permanent: false, hidden: 'mirror', land: [31.5, 9] },
      { id: 'm2', at: [17.3, 12.1], surface: 'fibre', permanent: false, hidden: 'mirror', land: [71.2, 20] },
      { id: 's1', at: [21.4, 10.3], surface: 'fibre', permanent: false },
      { id: 'br_a', at: [22.6, 15.1], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'br_b' },
      { id: 'br_b', at: [33.4, 15.1], surface: 'timber_post', permanent: true, post: 1, land: [134.8, 9] },
      { id: 'm3', at: [39.3, 11.1], surface: 'fibre', permanent: false, hidden: 'mirror', land: [159.6, 24] },
    ], traces: [],
    ropeGates: [{ id: 'gate_16', at: [22.6, 15.75], requiresMeters: 44, mode: 'bridge', hint: '編み足した綱で、切れた吊り橋を継ぐ' }],
    windZones: [{ bounds: [33.5, 38.8, 11, 16.2], dir: [-1, 0], strength: .04, periodSec: 7, duty: .48 }],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_16a', at: [1.6, 18], kind: 'field_note', title: '里の水番帳', summary: '「水ハ、入レテ、静マルノヲ待ツ。急グ者ニハ、何モ映ラヌ。」……当番の名が並ぶ中に、三本の線だけの行がある。' },
      { id: 'rec_16b', at: [13.7, 15.75], kind: 'field_note', title: '古い滑車', summary: '梁に掛かったままの、木の滑車。裏に、三つ編みの形の印。リトの工房の刻印と、位置も深さも同じ。……ただ、工房の名は、どこにも無い。' },
      { id: 'rec_16c', at: [23.9, 13], kind: 'field_note', title: '橋の普請帳', summary: '「橋ノ綱、短クナレバ編ミ足ス。古イ所モ、捨テズニ使ウ。」……編み手の名の欄は、空いている。' },
      { id: 'rec_16d', at: [35.9, 15.75], glint: [146.5, 25], hidden: 'mirror', kind: 'folk_tale', title: '池に映る言い伝え', summary: '岩の庇の裏に、逆さに彫られた文字。水に映った時だけ、読める。「虹ノ足ハ、追エバ逃ゲル。逃ゲタ跡ガ、道ニナル。」' },
    ],
    exit: { toLayer: 'loom_17_red_roof', at: [41.8, 12] },
  },
  loom_17_red_roof: {
    layerId: 'loom_17_red_roof', part: 10, name: '第17層：赤い屋根の稜線', baseMeters: 780, altitudeMeters: 1240, biome: 'crest',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 54, height: 24 }, metersPerCell: 4,
    ropeInHand: 45,
    start: { pos: [1, 20], facing: 'east' },
    // 尾根の手前（1）と奥（-1）。風は片側にだけ吹き、periodSec の半分ごとに入れ替わる。手前は東向き、奥は西向き。calm は、小屋の陰
    ridge: { periodSec: 13, strength: 1.2, calm: [[71, 91]], slide: 1 },
    braid: { bench: [79, 12], each: 5, strokes: 6, fibre: '麻', bundles: [{ id: 'hemp_a', at: [74, 12], label: '荷揚げの麻袋' }, { id: 'hemp_b', at: [98, 5], flank: 1, label: '雪渓の麻束' }, { id: 'hemp_c', at: [118, 12], label: '離れ岩の麻束' }] },
    terrain: {
      span: [-16, 232],
      // 4つめの値：1 は手前だけ、-1 は奥だけ。無ければ両方
      floor: [[-16, 22, 0, 1], [33, 38, 0, 1], [44, 62, 0, 1], [62, 94, 12, 1], [94, 104, 5, 1], [104, 108, 12, 1], [-16, 36, 0, -1], [36, 47, 6, -1], [47, 62, 0, -1], [62, 108, 12, -1], [114, 122, 12], [122, 131, 26], [131, 140, 38], [193, 232, 22]],
      slick: [[94, 104, 1]],
      chasm: -34, backdrop: [[68, 93, -20, -5.4, 12]],
    },
    anchors: [
      { id: 'r1', at: [15.15, 16.35], surface: 'fibre', permanent: false, flank: -1, land: [63.4, 12] },
      { id: 'r2', at: [23.9, 16.25], surface: 'fibre', permanent: false, flank: 1, land: [92.6, 12] },
      { id: 'r3', at: [30.15, 12.85], surface: 'fibre', permanent: false, flank: 1, land: [123.4, 26] },
      { id: 'r4', at: [32.4, 9.85], surface: 'fibre', permanent: false, flank: -1, land: [132.4, 38] },
      { id: 'br_a', at: [34.625, 9.95], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'br_b' },
      { id: 'br_b', at: [48.55, 13.9], surface: 'timber_post', permanent: true, post: 1, land: [198, 22] },
    ], traces: [],
    ropeGates: [{ id: 'gate_17', at: [34.625, 10.5], requiresMeters: 59, mode: 'bridge', hint: '編み足した綱を隣の峰へ張り、滑車で渡る' }],
    windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_17a', at: [3, 20], kind: 'field_note', title: '尾根の道しるべ', summary: '「風ハ、片側ニシカ居ラレヌ。強イ日ハ、尾根ヲ一本、マタゲ。」……矢印の代わりに、線が三本、彫ってある。' },
      { id: 'rec_17b', at: [21.2, 17], kind: 'field_note', title: '山小屋の宿帳', summary: '古い宿帳の、いちばん初めの頁。「宿代、編ミ仕事ニテ受取。」……名前の欄に、名前は無い。小さな線が、三本だけ引いてある。' },
      { id: 'rec_17c', at: [25.4, 18.75], flank: 1, kind: 'field_note', title: '雪から出た滑車', summary: '解けかけた雪の下に、木の滑車がひとつ。裏に、三つ編みの印。……縄の溝の片側だけが、深く減っている。同じ側へ、何度も滑った跡だ。' },
      { id: 'rec_17d', at: [33.6, 10.5], flank: -1, kind: 'folk_tale', title: '小屋番の言い伝え', summary: '向かいの峰へ、綱を張った者がいた。渡り終えると、綱はほどいて持って行った。「残セバ、次ノ者ガ編マナクナル」と。' },
    ],
    exit: { toLayer: 'loom_18_brocade_cirque', at: [53, 14.5] },
  },
  loom_18_brocade_cirque: {
    layerId: 'loom_18_brocade_cirque', part: 10, name: '第18層：錦のカール', baseMeters: 1240, altitudeMeters: 1860, biome: 'cirque',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 66, height: 24 }, metersPerCell: 4,
    ropeInHand: 60,
    start: { pos: [1, 20], facing: 'east' },
    // balance が空でも、仲間を残して離れて動ける（第14層と同じ仕組み）
    balance: [],
    // ガレ場。乗った重さが石の hold をこえると、すぐ崩れる。hold 以内でも、old でない石は、止まっているとずり落ちる。lines の綱を張ると、その間の石は落ち着く
    screes: [[34, 47, 0, 2], [100, 124, 16, 22], [150, 186, 22, 27], [206, 226, 27, 27]],
    lines: [
      { id: 'g1', a: [32.6, 0], b: [48.4, 2], cost: 17 },
      { id: 'g2', a: [98.6, 16], b: [125.5, 22], cost: 28 },
      { id: 'g3', a: [148.6, 22], b: [187.4, 27], cost: 73, twice: 1 },
    ],
    braid: { bench: [137, 22], each: 5, strokes: 6, fibre: '麻', bundles: [{ id: 'hemp_a', at: [60, 2], label: '木の下の麻束' }, { id: 'hemp_b', at: [112.6, 19], label: '離れ岩の麻束' }, { id: 'hemp_c', at: [146.4, 31], label: '岩棚の麻束' }] },
    terrain: {
      span: [-16, 270],
      floor: [[-16, 34, 0], [47, 72, 2], [72, 100, 16], [110, 115, 19], [124, 150, 22], [186, 206, 27], [226, 232, 27], [232, 270, 39]],
      ledges: [{ x0: 141, x1: 149, y: 31, t: 3 }, { x0: 198.5, x1: 205, y: 33, t: 2.4 }, { x0: 200, x1: 205, y: 39, t: 2.4 }, { x0: 226, x1: 232, y: 33, t: 2.4 }, { x0: 226, x1: 233, y: 39, t: 2.4 },
        { x0: 35.45, x1: 37.35, y: 0.5, t: 1.6, scree: 'g1', hold: 1 }, { x0: 38.45, x1: 40.35, y: 0.9, t: 1.6, scree: 'g1', hold: 1 }, { x0: 41.45, x1: 43.35, y: 1.4, t: 1.6, scree: 'g1', hold: 1 }, { x0: 44.25, x1: 46.15, y: 1.8, t: 1.6, scree: 'g1', hold: 1 }, { x0: 101.05, x1: 102.95, y: 16.9, t: 1.6, scree: 'g2', hold: 1 }, { x0: 103.95, x1: 105.85, y: 17.7, t: 1.6, scree: 'g2', hold: 1 }, { x0: 106.85, x1: 108.75, y: 18.5, t: 1.6, scree: 'g2', hold: 1 }, { x0: 116.15, x1: 118.05, y: 19.8, t: 1.6, scree: 'g2', hold: 1 }, { x0: 119.05, x1: 120.95, y: 20.6, t: 1.6, scree: 'g2', hold: 1 }, { x0: 121.75, x1: 123.65, y: 21.4, t: 1.6, scree: 'g2', hold: 1 }, { x0: 151.25, x1: 153.15, y: 22.4, t: 1.6, scree: 'g3', hold: 1 }, { x0: 154.40, x1: 156.30, y: 22.82, t: 1.6, scree: 'g3', hold: 1 }, { x0: 157.55, x1: 159.45, y: 23.24, t: 1.6, scree: 'g3', hold: 1 }, { x0: 160.70, x1: 162.60, y: 23.66, t: 1.6, scree: 'g3', hold: 1 }, { x0: 163.85, x1: 165.75, y: 24.08, t: 1.6, scree: 'g3', hold: 1 }, { x0: 167.00, x1: 168.90, y: 24.5, t: 1.6, scree: 'g3', hold: 1 }, { x0: 170.15, x1: 172.05, y: 24.92, t: 1.6, scree: 'g3', hold: 1 }, { x0: 173.30, x1: 175.20, y: 25.34, t: 1.6, scree: 'g3', hold: 1 }, { x0: 176.45, x1: 178.35, y: 25.76, t: 1.6, scree: 'g3', hold: 1 }, { x0: 179.60, x1: 181.50, y: 26.18, t: 1.6, scree: 'g3', hold: 1 }, { x0: 182.75, x1: 184.65, y: 26.6, t: 1.6, scree: 'g3', hold: 1 }, { x0: 207.90, x1: 210.50, y: 27, t: 1.6, scree: 'low', hold: 3, old: 1 }, { x0: 212.30, x1: 214.90, y: 27, t: 1.6, scree: 'low', hold: 3, old: 1 }, { x0: 216.70, x1: 219.30, y: 27, t: 1.6, scree: 'low', hold: 3, old: 1 }, { x0: 221.10, x1: 223.70, y: 27, t: 1.6, scree: 'low', hold: 3, old: 1 }, { x0: 207.45, x1: 209.15, y: 33, t: 1.6, scree: 'mid', hold: 2, old: 1 }, { x0: 210.75, x1: 212.45, y: 33, t: 1.6, scree: 'mid', hold: 2, old: 1 }, { x0: 214.05, x1: 215.75, y: 33, t: 1.6, scree: 'mid', hold: 2, old: 1 }, { x0: 217.35, x1: 219.05, y: 33, t: 1.6, scree: 'mid', hold: 2, old: 1 }, { x0: 220.65, x1: 222.35, y: 33, t: 1.6, scree: 'mid', hold: 2, old: 1 }, { x0: 223.55, x1: 225.25, y: 33, t: 1.6, scree: 'mid', hold: 2, old: 1 }, { x0: 206.83, x1: 207.97, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }, { x0: 209.53, x1: 210.67, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }, { x0: 212.23, x1: 213.38, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }, { x0: 214.93, x1: 216.07, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }, { x0: 217.62, x1: 218.77, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }, { x0: 220.33, x1: 221.47, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }, { x0: 223.03, x1: 224.17, y: 39, t: 1.6, scree: 'high', hold: 1, old: 1 }],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'k1', at: [17.55, 15.3], surface: 'fibre', permanent: false, land: [73.6, 16] },
      { id: 'k2', at: [34.8, 11.6], surface: 'fibre', permanent: false, land: [142.4, 31] },
      { id: 'k3', at: [49.25, 11.1], surface: 'fibre', permanent: false, land: [200, 33] },
      { id: 'k4', at: [49.65, 9.6], surface: 'fibre', permanent: false, land: [201.4, 39] },
    ], traces: [],
    ropeGates: [], windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_18a', at: [3.4, 20], kind: 'field_note', title: '谷の番人の札', summary: '「落チタ石ハ、マタ下デ道ニナル。急ガズ、軽イ者カラ行ケ。」……板の裏に、三本の線。' },
      { id: 'rec_18b', at: [32.4, 14.5], kind: 'field_note', title: '岩小屋の石組み', summary: '大岩の下に、石を積んで風をよけた跡。寝床は三つ。……いちばん小さい寝床だけ、入口から遠い、暖かい側にある。' },
      { id: 'rec_18c', at: [48.2, 13.25], kind: 'field_note', title: '三通りの足あと', summary: '崩れずに残った足場が、三列。石の大きさも、間の広さも、列ごとに違う。……一人の足では、こうは残らない。' },
      { id: 'rec_18d', at: [60, 10.25], kind: 'folk_tale', title: '峠の言い伝え', summary: '山は、葉を落としてから雪を待つ。身を軽くした者だけが、冬の刃を渡れる。' },
    ],
    exit: { toLayer: 'loom_19_winter_blade', at: [63.5, 10.25] },
  },
  loom_19_winter_blade: {
    layerId: 'loom_19_winter_blade', part: 10, name: '第19層：冬の大刃', baseMeters: 1860, altitudeMeters: 2640, peakY: 57, biome: 'blade',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 66, height: 24 }, metersPerCell: 4,
    ropeInHand: 75,
    start: { pos: [1, 20], facing: 'east' },
    // balance が空でも、仲間を残して離れて動ける（第14層と同じ仕組み）
    balance: [],
    // zones 風に飛ばされる刃の上、calm 風の来ない所、bollards 綱を回して止まれる岩、edges 綱が擦れる岩の角 [x, y, 1m動くごとに減る長さ]
    blade: {
      periodSec: 8, duty: .32, maxFall: 15,
      zones: [[27, 52], [61, 83.6], [93, 117.9], [135, 153], [158, 166]],
      calm: [[-16, 26.8], [52.4, 60.6], [84, 92.8], [118, 134.8], [153.2, 157.8], [166.2, 172.4], [182.8, 198], [219, 264]],
      bollards: [{ id: 'b0', at: [23, 0] }, { id: 'b1', at: [56.5, 2] }, { id: 'b2', at: [87.6, 16] }, { id: 'b3', at: [121.4, 30] }, { id: 'b4', at: [131.4, 30] }, { id: 'b5', at: [155.4, 31] }, { id: 'b6', at: [169, 31] }, { id: 'b7', at: [186.2, 31] }, { id: 'b8', at: [202, 43] }, { id: 'b9', at: [208.6, 57] }],
      edges: [[84, 16, .22], [118, 30, .22], [150, 30, .2]],
    },
    ladders: [{ id: 'l1', x: 117.2, y0: 17, y1: 30, gap: [22.2, 24.6] }],
    abseil: { at: [212.4, 57], ring: 'abs', cost: 70 },
    // 麻の束は無い。擦れた分だけを、編み直す（一手で mend m）
    braid: { bench: [126.6, 30], benches: [[126.6, 30], [191, 31]], each: 0, strokes: 6, mend: .7, fibre: '麻', bundles: [] },
    terrain: {
      span: [-16, 272],
      floor: [[-16, 38, 0], [38, 52, 1], [52, 60, 2], [84, 104, 16], [104, 118, 17], [118, 150, 30], [153, 172, 31], [183, 198, 31], [198, 206, 43], [206, 214, 57], [214, 272, 23]],
      ledges: [], ramps: [[60, 84, 2, 16]],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 's1', at: [44.4, 8.5], surface: 'hard_rock', permanent: false, rough: 1 },
      { id: 'k1', at: [49.15, 8.6], surface: 'hard_rock', permanent: false, rough: 1, land: [199.4, 43] },
      { id: 'k2', at: [51.15, 5.1], surface: 'hard_rock', permanent: false, rough: 1, land: [207.4, 57] },
      { id: 'abs', at: [54.1, 5.4], surface: 'hard_rock', permanent: false, post: 1 },
    ], traces: [],
    ropeGates: [], windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_19a', at: [3, 20], kind: 'field_note', title: '峠の杭の文字', summary: '「一人ガ動ク間、二人ハ岩ニ綱ヲ回シテ止マレ。三人イッショニ動クナ。」……杭の根もとに、綱のこすれた跡が、ぐるりと残っている。' },
      { id: 'rec_19b', at: [31.1, 12.5], kind: 'field_note', title: '岩陰の三つの環', summary: '岩に打った古い鉄の環が、三つ。高さが、少しずつ違う。……いちばん低い環だけ、角が丸く磨いてある。小さな手でも、切らないように。' },
      { id: 'rec_19c', at: [52.55, 5.75], kind: 'field_note', title: '塔の頂の、綱の切れ端', summary: '麻の綱の傷んだ所へ、見たことのない白くて硬い筋を継いで編んである。……葉を裂いて採った繊維だ。この山には、こんな葉の草は生えていない。' },
      { id: 'rec_19d', at: [59.5, 14.25], kind: 'folk_tale', title: '鞍部の言い伝え', summary: '刃を渡った者は、南の乾いた谷へ下りた。日に灼けた赤い岩の国では、麻は長くもたない。葉を編む者だけが、谷を渡る。' },
    ],
    exit: { toLayer: 'loom_20_red_rim', at: [64.5, 14.25] },
  },
  loom_20_red_rim: {
    layerId: 'loom_20_red_rim', part: 11, name: '第20層：赤い縁', baseMeters: 1980, altitudeMeters: 2120, peakY: 28, biome: 'redrim',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 100, height: 24 }, metersPerCell: 4,
    ropeInHand: 75,
    start: { pos: [1, 20], facing: 'east' },
    // 岩の角。綱が角に当たる所が麻だと擦り切れる。葉の繊維を編み込んだ所なら切れない
    // 綱は、向こう岸に結ぶ端から順に「先・中ほど・手元」の3つに分ける（いまの全長の三等分）。wear は、麻のまま角を一つ越える時の擦れ方。1で切れる
    rim: { zones: ['tip', 'mid', 'hand'], names: { tip: '先', mid: '中ほど', hand: '手元' }, wear: { rito: 1.6, yui: 1.25, nono: .85 }, lose: 2.6, climb: 13, sway: 34, speed: 4.7 },
    // 葉の繊維の束。編み台で、入れる場所を選んで編む。束が余っていなければ、ほどいて入れ直せる。麻の擦れは mend m ずつ編み直す
    braid: { bench: [29, 0], benches: [[29, 0], [124.5, 18], [201, 14], [252.5, 28]], each: 5, strokes: 6, mend: .8, leaf: 1, fibre: '葉の繊維', bundles: [{ id: 'leaf_a', at: [20, 0], label: '枯れ葉の束' }, { id: 'leaf_b', at: [120, 18], label: '岩陰の葉の束' }, { id: 'leaf_c', at: [246.4, 28], label: '塔の上の葉の束' }] },
    terrain: {
      span: [-16, 402],
      floor: [[-16, 42, 0], [76, 88, 3], [91, 94, 4], [97, 100, 5], [104, 114, 4], [114, 134, 18], [192, 208, 14], [222, 242, 14], [242, 262, 28], [343, 402, 24]],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'p1a', at: [9.85, 19.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'p1b', via: [[62, 1.9]] },
      { id: 'p1b', at: [19.5, 18.85], surface: 'timber_post', permanent: true, post: 1, land: [79.6, 3] },
      { id: 'k1', at: [28.2, 14.9], surface: 'hard_rock', permanent: false, over: 1, land: [115.6, 18] },
      { id: 'p2a', at: [32.85, 15.1], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'p2b', via: [[134, 19.1], [160, 16.6]] },
      { id: 'p2b', at: [48.6, 16.1], surface: 'timber_post', permanent: true, post: 1, land: [196, 14] },
      { id: 's1', at: [53.75, 13.4], surface: 'hard_rock', permanent: false, over: 1 },
      { id: 'k2', at: [60.2, 12.4], surface: 'hard_rock', permanent: false, over: 1, land: [243.6, 28] },
      { id: 'p3a', at: [64.85, 12.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'p3b', via: [[262, 29.1], [291, 26.4], [310, 25.4]] },
      { id: 'p3b', at: [86.45, 13.6], surface: 'timber_post', permanent: true, post: 1, land: [348.4, 24] },
    ], traces: [],
    ropeGates: [], windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_20a', at: [2.75, 20.0], kind: 'field_note', title: '縁の杭の文字', summary: '「谷ノ角ハ、刃ト同ジ。麻ヲ当テルナ、葉ヲ当テヨ。」……杭の根もとに、裂いたあとの葉の芯が、三つの山に分けて積んである。' },
      { id: 'rec_20b', at: [29.4, 15.5], kind: 'field_note', title: '葉を裂いた石', summary: '平たい石に、溝が三本。葉をこすりつけて、繊維だけを残した跡だ。……溝の深さが、三本とも違う。力の強さの違う手が、並んで座っていた。' },
      { id: 'rec_20c', at: [62.35, 13.0], kind: 'field_note', title: '結び目の残る杭', summary: '杭に、古い綱の結び目が残っている。右に締めた結びと、左に締めた結びが、入り混じっている。……一人の手なら、どちらかに揃うはずだ。' },
      { id: 'rec_20d', at: [90.0, 14.0], kind: 'folk_tale', title: '谷の綱の言い伝え', summary: '葉の綱は、角には負けない。けれど、日には負ける。昼の谷を渡る者は、影の中に綱を掛け、日が当たる前に渡りきれ。' },
    ],
    exit: { toLayer: 'loom_21_shadow_ferry', at: [95.0, 14.0] },
  },
  loom_21_shadow_ferry: {
    layerId: 'loom_21_shadow_ferry', part: 11, name: '第21層：影の渡し', baseMeters: 1420, altitudeMeters: 1660, peakY: 57, biome: 'shadowferry',
    party: { lead: 'yui', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 110, height: 24 }, metersPerCell: 4,
    ropeInHand: 90,
    start: { pos: [1, 20], facing: 'east' },
    // 日なたと日かげ。open より手前は岩の回廊で、光の柱（beams）の中だけが日なた。先は夕方の谷で、影の帯（shades）の中だけが日かげ。night から先は、もう日が沈んでいる
    // 光と影は x0 から x1 へ、period 秒のうち run の割合をかけて動く。w は幅、lean は傾き、n は続く本数、ease は速くなり方。lift は、縮む綱が人を引き上げる速さ
    sun: {
      open: 104, night: 384, lift: { rito: 2.4, yui: 2.8, nono: 3.3 }, slack: .9, speed: 4.7,
      beams: [
        { x0: 15, x1: 33, w: 8, period: 15, run: .86, y0: -3, y1: 23, yr: 8, lean: .14 },
        { x0: 41, x1: 72, w: 8.4, period: 22, run: .90, y0: 6, y1: 41, yr: 22, lean: .14 },
        { x0: 97, x1: 77, w: 8.4, period: 16, run: .86, y0: 26, y1: 62, yr: 40, lean: -.14 },
      ],
      shades: [
        { x0: 104, x1: 240, w: 23, period: 34, run: .90, n: 2, ease: 1.25, y0: -99, y1: 99, yr: 45 },
        { x0: 240, x1: 282, w: 11, period: 17, run: .86, y0: -99, y1: 99, yr: 45 },
        { x0: 414, x1: 278, w: 25, period: 29, run: .94, n: 4, y0: -99, y1: 99, yr: 45 },
      ],
    },
    braid: { bench: [112, 47], benches: [[112, 47], [277, 57]], each: 5, strokes: 6, fibre: '葉の繊維', bundles: [{ id: 'leaf_d', at: [33, 11], label: '流れ着いた葉の束' }, { id: 'leaf_e', at: [78, 38], label: '岩棚の葉の束' }, { id: 'leaf_f', at: [270, 57], label: '岩山の葉の束' }] },
    terrain: {
      span: [-16, 444],
      floor: [[-16, 26, 0], [26, 44, 11], [66, 90, 27], [90, 128, 47], [218, 262, 44], [262, 292, 57], [386, 444, 50]],
      ledges: [{ x0: 75, x1: 82.5, y: 38, t: 1.6 }],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'c1', at: [6.2, 16.65], surface: 'hard_rock', permanent: false, land: [27.6, 11] },
      { id: 'c2', at: [12.125, 14.5], surface: 'hard_rock', permanent: false },
      { id: 'c3', at: [14.0, 12.5], surface: 'hard_rock', permanent: false },
      { id: 'c4', at: [16.2, 12.65], surface: 'hard_rock', permanent: false, land: [67.6, 27] },
      { id: 'c5', at: [21.5, 9.0], surface: 'hard_rock', permanent: false },
      { id: 'c6', at: [22.2, 7.65], surface: 'hard_rock', permanent: false, land: [91.6, 47] },
      { id: 'q1a', at: [31.25, 7.85], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'q1b', via: [] },
      { id: 'q1b', at: [55.0, 8.6], surface: 'timber_post', permanent: true, post: 1, land: [221.6, 44] },
      { id: 'c7', at: [65.2, 5.15], surface: 'hard_rock', permanent: false, land: [263.6, 57] },
      { id: 'q2a', at: [72.0, 5.35], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'q2b', via: [] },
      { id: 'q2b', at: [96.975, 7.1], surface: 'timber_post', permanent: true, post: 1, land: [389.6, 50] },
    ], traces: [],
    ropeGates: [], windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_21a', at: [2.75, 20.0], kind: 'field_note', title: '回廊の入口の文字', summary: '「影ノウチニ掛ケ、日ニ引カセヨ。」……岩の、日の当たらない側にだけ書いてある。書いた人も、涼しい所で休んでいたらしい。' },
      { id: 'rec_21b', at: [17.75, 13.25], kind: 'field_note', title: '高さの違う掛け跡', summary: '岩の割れ目に、荷を掛けた木の釘が三本。高さが、三つとも違う。……背の高さの違う人が、同じ所で足を止めている。' },
      { id: 'rec_21c', at: [61.25, 9.0], kind: 'field_note', title: '影の長さを刻んだ岩', summary: '岩の影の先に、一本ずつ線が刻んである。間隔は、だんだん広い。……線を引いた人、線の横に数を書いた人、余白に小さな丸を並べた人。字も道具も、三つとも別だ。' },
      { id: 'rec_21d', at: [101.0, 7.5], kind: 'folk_tale', title: '川を二度渡る話', summary: '川がひと回りする岩山では、影も岩山を回る。急ぐ者は影を追い越して、日に捕まる。影と歩いた者だけが、夜の岸に着いて、三つの火を一つに集めた。' },
    ],
    exit: { toLayer: 'loom_22_cloud_table', at: [106.0, 7.5] },
  },
  loom_22_cloud_table: {
    layerId: 'loom_22_cloud_table', part: 12, name: '第22層：雲の卓の壁', baseMeters: 1180, altitudeMeters: 2080, peakY: 96, biome: 'cloudtable',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 180, height: 110 }, metersPerCell: 1,
    ropeInHand: 105, fallBack: 15,
    start: { pos: [4, 0], facing: 'east' },
    // しぶき（sprays）の中では綱が濡れ、日で温まった岩（warms）の上では乾く。clouds は、壁の前を流れる雲の帯（動き方は第21層の光の柱と同じ）
    // over は、いっぱいまでためて跳ねた時に、足が支点よりどれだけ高く届くか。charge は、ためきるまでの秒数。beat は、大きな綱がゆれる周期。rim は卓の縁の高さ
    mist: {
      over: { rito: 4.8, yui: 4.1, nono: 3.7 }, charge: { rito: .75, yui: .85, nono: 1.0 }, beat: 1.9, rim: 96,
      sprays: [{ x0: 57, x1: 67, y0: 6, y1: 34 }, { x0: 100, x1: 131.5, y0: 8, y1: 90 }, { x0: 156, x1: 170, y0: 50, y1: 80 }],
      warms: [{ x0: 77, x1: 84.5, y: 28.5 }, { x0: 141, x1: 148, y: 46 }],
      clouds: [
        { x0: 52, x1: 126, w: 23, period: 21, run: .96, y0: 36, y1: 48, yr: 42 },
        { x0: 196, x1: 118, w: 24, period: 23, run: .96, y0: 80, y1: 94, yr: 88 },
      ],
    },
    braid: { bench: [37, 0], benches: [[37, 0], [93.5, 40], [152, 46], [141, 73]], each: 5, strokes: 6, fibre: 'つる', bundles: [{ id: 'vine_a', at: [29, 0], label: '麓のつるの束' }, { id: 'vine_b', at: [110.5, 20], label: 'しぶきの棚のつるの束' }, { id: 'vine_c', at: [121.5, 31], label: '滝の中の岩のつるの束' }] },
    terrain: {
      span: [-20, 181],
      floor: [[-20, 62, 0]],
      ledges: [
        { x0: 46.5, x1: 62, y: 13, t: 2.2 }, { x0: 69, x1: 84.5, y: 28.5, t: 2.2 }, { x0: 88.5, x1: 104, y: 40, t: 2.4 },
        { x0: 105, x1: 113.5, y: 20, t: 2 }, { x0: 115.5, x1: 124.5, y: 31, t: 3 },
        { x0: 137, x1: 158, y: 46, t: 2.4 }, { x0: 148.5, x1: 160, y: 58, t: 2.2 }, { x0: 131, x1: 150, y: 73, t: 2.4 },
        { x0: 111, x1: 181, y: 96, t: 3 },
      ],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'w1', at: [45.8, -15], surface: 'hard_rock', permanent: false, round: 1, land: [47.8, 13] },
      { id: 'w2', at: [66, -27], surface: 'hard_rock', permanent: false },
      { id: 'w3', at: [87.5, -42], surface: 'hard_rock', permanent: false, round: 1, land: [89.7, 40] },
      { id: 'w4', at: [107.8, -45.5], surface: 'hard_rock', permanent: false },
      { id: 'w5', at: [147.6, -60], surface: 'hard_rock', permanent: false, round: 1, land: [149.8, 58] },
      { id: 'w6', at: [164.5, -70], surface: 'hard_rock', permanent: false },
      { id: 'w7', at: [154, -88], surface: 'hard_rock', permanent: false },
      { id: 'v1a', at: [102.4, -41.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'v1b', via: [], need: 113 },
      { id: 'v1b', at: [138.4, -47.6], surface: 'timber_post', permanent: true, post: 1, land: [139.8, 46] },
      { id: 'v2a', at: [133, -74.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'v2b', via: [], need: 118, sling: 1 },
      { id: 'v2b', at: [99, -74.6], surface: 'timber_post', permanent: true, post: 1, land: [98, 73] },
    ], traces: [],
    ropeGates: [], windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_22a', at: [14, 0], kind: 'field_note', title: '麓の書きつけ', summary: '「濡レタラ、逆ラウナ。沈ンデ、跳ネヨ。」……その下に、つるの絵。編み目のあいだを、丸い雫が三つ落ちている。' },
      { id: 'rec_22b', at: [73, -28.5], kind: 'field_note', title: '岩に寄せた三つの座', summary: '平たい石が三つ、壁に寄せてある。真ん中の石だけ、滝のほうを向いていない。……雲の流れるほうを、見ていたらしい。' },
      { id: 'rec_22c', at: [97.5, -40], kind: 'field_note', title: '締め方の違う三本の束', summary: '木の杭に、短い綱の束が三本。一本は固く、一本は等しい間隔で、一本はゆるく、結び目が歌うように並ぶ。……締めた手が、三つとも違う。三本とも、端は編みかけのまま残してある。' },
      { id: 'rec_22d', at: [148, -96], kind: 'folk_tale', title: '雲に跳んだ三人の話', summary: '滝の前に綱を張り、一人目が沈め、二人目が数え、三人目が「今」と言った。雲を抜けた時、下から見ていた鳥は、人が落ちてきたのだと思ったそうだ。' },
    ],
    exit: { toLayer: 'loom_23_first_knot', at: [160, -96] },
  },
  loom_23_first_knot: {
    layerId: 'loom_23_first_knot', part: 12, name: '第23層：最初の結び目', baseMeters: 2080, altitudeMeters: 2120, peakY: 24, biome: 'firstknot',
    party: { lead: 'rito', available: ['rito', 'yui', 'nono'], allowMidLayerSwitch: true },
    relayLocks: [],
    grid: { width: 420, height: 60 }, metersPerCell: 1,
    ropeInHand: 120, fallBack: 22,
    start: { pos: [4, 0], facing: 'east' },
    // 綱は15mずつの8つの部分でできている。order は、綱の先（支点や向こう岸に掛かる側）から手元へ。麻5・葉の繊維2・つる1
    // 渡りの綱：角（via）には葉、霧（fogs）にはつるが当たっていないと、切れるか、すべる。支点に掛けるのは、いちばん先の部分
    // fogs は霧の柱。b があるものは、a と b のあいだを行き来する。breath は、大穴の底からの息
    knot: {
      seg: 15, order: ['hemp', 'hemp', 'hemp', 'hemp', 'hemp', 'leaf', 'leaf', 'vine'], names: { hemp: '麻', leaf: '葉', vine: 'つる' },
      climb: 4.4, sway: 26, speed: 4.6, wear: { rito: 1, yui: .92, nono: .8 }, lose: 0, slip: 34,
      fogs: [{ a: 241.3, w: 9.4, y0: 6, y1: 34 }, { a: 316.4, w: 10, y0: -30, y1: 44 }, { a: 331.2, b: 346, w: 10, y0: -30, y1: 44, period: 19 }],
      breath: { period: 12, dur: 2.7, warn: 1.3, x0: 268, x1: 381 },
      seat: [396, 24], strokes: 12,
    },
    mist: { over: { rito: 4.8, yui: 4.1, nono: 3.7 }, charge: { rito: .75, yui: .85, nono: 1.0 }, beat: 1.9, rim: 999, sprays: [{ x0: 154, x1: 166.5, y0: 2, y1: 27 }], warms: [], clouds: [] },
    braid: { bench: [20, 0], benches: [[20, 0], [139, 4], [257, 23]], each: 0, strokes: 6, fibre: '', bundles: [] },
    terrain: {
      span: [-20, 422],
      floor: [[-20, 36, 0], [112, 129, 14], [129, 167, 4], [247, 268, 23], [380, 422, 24]],
      ledges: [{ x0: 40, x1: 61, y: 12, t: 3 }, { x0: 167.6, x1: 187, y: 24, t: 3 }],
      chasm: -34, backdrop: [],
    },
    anchors: [
      { id: 'k1', at: [38.6, -14.6], surface: 'hard_rock', permanent: false, over: 1, land: [41.6, 12] },
      { id: 'k2', at: [165.6, -20], surface: 'hard_rock', permanent: false },
      { id: 'q1a', at: [58, -13.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'q1b', via: [[78.5, 18]] },
      { id: 'q1b', at: [114.8, -15.6], surface: 'timber_post', permanent: true, post: 1, land: [116.4, 14] },
      { id: 'q2a', at: [184, -25.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'q2b', via: [[198, 28.6], [228, 27.6]] },
      { id: 'q2b', at: [249.5, -24.6], surface: 'timber_post', permanent: true, post: 1, land: [251, 23] },
      { id: 'q3a', at: [265.5, -24.6], surface: 'timber_post', permanent: true, post: 1, bridgeTo: 'q3b', via: [[287.7, 30], [360.5, 29.6]], need: 120, great: 1 },
      { id: 'q3b', at: [382.5, -25.6], surface: 'timber_post', permanent: true, post: 1, land: [384.2, 24] },
    ], traces: [],
    ropeGates: [], windZones: [],
    relicsAvailable: ['rainbow_rope'], relicPickups: [],
    records: [
      { id: 'rec_23a', at: [12, 0], kind: 'field_note', title: '黒い岩の書きつけ', summary: '「岩ノ角ニハ葉。霧ノ中ニハ蔓。張リ切ル所ニハ麻。」……その下に、小さく。「足リナイノデハナイ。並ベ方ダ。」' },
      { id: 'rec_23b', at: [147, -4], kind: 'folk_tale', title: '底で息をするものの話', summary: '卓の上の大穴には、底が無い。底の代わりに、何かが眠っていて、日に何度も、長い息をする。綱を張る者は、その息が止むのを待つ。……聞こえる者が、ひとりいればいい。' },
      { id: 'rec_23c', at: [260.5, -23], kind: 'field_note', title: '縁に残る溝', summary: '縁の岩に、綱の擦れた溝が三本。どれも、まっすぐ向こう岸を向いている。……戻ってきた溝は、一本も無い。' },
      { id: 'rec_23d', at: [390, -24], kind: 'field_note', title: '石に刻んだ三つの印', summary: '線がひとつ、数がひとつ、丸がひとつ。その横の岩肌だけ、苔がていねいに削ってある。……まだ何も、刻まれていない。' },
    ],
    exit: { toLayer: null, at: [396, -24] },
  },
};
export const CAST = {
  rito: { name: 'リト', heft: 3, weight: 1.0, moveSpeed: 1.0, windResist: 1.0, castStability: 1.15, ropeBonusMeters: 0 },
  yui: { name: 'ユイ', heft: 2, weight: 0.92, moveSpeed: 1.08, windResist: 0.95, castStability: 1.0, ropeBonusMeters: 2 },
  nono: { name: 'nono', heft: 1, weight: 0.8, moveSpeed: 1.12, windResist: 1.6, castStability: 0.9, ropeBonusMeters: 0 },
};
/** 旧形式（protagonist だけ）も受け取れるようにそろえる */
export function normalize(c) {
  if (c.party) return c;
  const p = c.protagonist || 'rito';
  return { ...c, party: { lead: p, available: [p], allowMidLayerSwitch: false } };
}
