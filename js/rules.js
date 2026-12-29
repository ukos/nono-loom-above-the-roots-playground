// 遊びのルール。描画を一切参照しない。step(入力, 秒) で進む
import { CARTRIDGES, CAST, normalize } from './cartridges.js';
export const HAND = 2.0, HANG = 2.15, REACH = 18, RECALL = 14, G = 20, HALF = 0.32, ECHO = 20, WAVE = 15;
const m3 = 3;   // 踏み込む回数（第22層）。3人で、1度ずつ
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class World {
  constructor(id = 'loom_01_foothills', who) {
    const c = this.c = normalize(CARTRIDGES[id]), m = c.metersPerCell, r0 = c.start.pos[1];
    this.toW = ([x, y]) => ({ x: x * m, y: (r0 - y) * m });
    // 高さのマス目：1mごとの歩く高さ。null は谷
    const [a, b] = c.terrain.span; this.x0 = a; this.x1 = b;
    const mk = s => Array.from({ length: b - a }, (_, i) => { const f = c.terrain.floor.find(f => a + i >= f[0] && a + i < f[1] && (!f[3] || f[3] === s)); return f ? f[2] : null; });
    this.cells = mk(1); this.flank = 1; this.cellsF = c.ridge ? { 1: this.cells, [-1]: mk(-1) } : null;   // flank 尾根の手前 1、奥 -1（第17層）
    this.anchors = c.anchors.map(o => ({ ...o, ...this.toW(o.at), landAt: o.land && { x: o.land[0], y: o.land[1] } }));
    this.anc = Object.fromEntries(this.anchors.map(o => [o.id, o]));
    this.records = c.records.map(o => ({ ...o, ...this.toW(o.at) })); this.exit = this.toW(c.exit.at); this.pickups = c.relicPickups.map(o => ({ ...o, ...this.toW(o.at) }));
    this.winds = c.windZones.map(z => ({ ...z, x0: z.bounds[0] * m, x1: (z.bounds[1] + 1) * m, y1: (r0 - z.bounds[2]) * m + 2, y0: (r0 - z.bounds[3]) * m - 2 }));
    this.s = 1; if (c.turns) this.sides(); if (c.isles) this.float(); if (c.rivers) this.course(); if (c.balance) this.hang14();
    this.who = who || c.party.lead; this.k = CAST[this.who]; this.given = false; this.total = this.full();
    const s = this.toW(c.start.pos);
    this.p = { x: s.x, y: s.y, vx: 0, vy: 0, face: 1, mode: 'ground', grip: 100, breath: 100, lock: false, hx: s.x, hy: s.y + HAND, walk: 0 };
    this.safe = { ...s }; this.tether = null;           // 手にしている綱 {anchor, len}
    this.left = [];                                      // 掛けたままの綱 {anchor, len}
    this.bridge = null; this.open = new Set(); this.found = []; this.relics = new Set(); this.shown = new Set(); this.echo = null; this.sel = null; this.cast = null; this.t = 0; this.done = false; this.falls = 0; this.ev = []; this.act = null; this.rung = {};   // rung 響き棚の組ごとの {t: 鳴ってからの秒数}
    this.crack = new Map(); this.held = {};              // crack 霜の枝ごとの {v: ひび 0〜1, off: 折れてから戻るまでの秒数}、held 待つ人がいる所 0〜1
    this.band = Object.fromEntries((c.bands || []).map(b => [b.id, { on: false, done: false, tight: false, fresh: false, k: 0 }])); this.line = null; this.rooted = false; this.rootT = 0;   // band 色の帯ごとの {on: 張れている, done: 一度は継いだ, tight: 縮んだ時に結んだ, k: 張り具合 0〜1}、line 運んでいる綱 {b, e: 結んだ側}
    this.placed = new Set(); this.sync = null;   // placed 台に返した遺物、sync 拍合わせ {n: そろった数, last: 最後に刻んだ拍の番号}
    this.lens = { on: false, k: 0, fog: 0 };   // 影写しの鏡：k は映り具合 0〜1、fog は曇り 0〜100
    this.crew = [...c.party.available]; this.mates = [];   // crew いま一緒に動いている人、mates 別の場所で待っている組 {ids, p, safe, near}
    this.split = 0; this.team = null; this.other = null;   // 0 いっしょ／1 二手に分かれている／2 合流した。other は、もう一方の組 {who, p, safe}
    this.shed = c.shed ? { s: 0, k: 0, cd: 0 } : null;   // たて糸の上げ下げ：s 0か1、k 入れ替わりの具合 0〜1
    this.fix = new Set();   // 張ってあるガレ場の綱（第18層）
    this.got = new Set(); this.wound = 0; this.plait = null; this.calm = 0; this.glint = null; this.fillT = 0;   // got 拾った束、wound 編んだ手数、plait 編んでいる最中、calm 水面の静まり 0〜1、glint 水に映っている物 {o, x, y}
    this.slots = { tip: 0, mid: 0, hand: 0 }; this.seen = new Set(); this.fray = 0; this.worn = 0; this.rubT = 0; this.belay = null; this.coming = null; this.sway19 = 0; this.saves = 0; this.taut = 0; this.warm = false; this.soak = 0; this.loft = 0; this.segs = c.knot ? [...c.knot.order] : null; this.edit = null; this.seated = false;   // worn 擦り減った長さ、belay 岩に綱を回して止まっている2人 {id, x, y, pts}、coming 呼ばれて渡ってくる途中、sway19 風によろめく度合い 0〜1（第19層）
    if (this.sets) this.settle();
  }
  // ---- 浮き島（第12層） ----
  // 軽い島は、綱をたぐると寄ってくる。自分が軽い島に乗っていて相手が動かないなら、乗っている島のほうが動く。どちらも軽ければ、両方が半分ずつ寄る。
  // 綱を離すと、根に抱えられた元の場所（home）へ、乗せた人ごと帰る。結んで残した綱がある間は、その場に留まる
  float() {
    const c = this.c = { ...this.c, terrain: { ...this.c.terrain, ledges: [...this.c.terrain.ledges] } };
    this.isles = c.isles.map(o => { const [x, y] = o.home, q = { ...o, x, y, vx: 0, vy: 0, stuck: 0, away: 0 }; q.led = { x0: x - q.w / 2, x1: x + q.w / 2, y, t: q.t, isle: q }; c.terrain.ledges.push(q.led); q.anchor = { id: o.id, x, y: y + 2, surface: 'fibre', permanent: false, isle: q }; this.anchors.push(q.anchor); this.anc[o.id] = q.anchor; return q; });
    this.solids = [...c.terrain.floor.map(f => ({ x0: f[0], x1: f[1], y: f[2], t: 60 })), ...this.c.terrain.ledges.filter(l => !l.isle)];
  }
  // ---- 釣り合いの島（第14層） ----
  // 組になった島は、一本の綱で吊られている。重い島は下がり、軽い島は上がる。重さは リト3・ユイ2・nono1。どれか一つを綱で結んで留めると、組ごと止まる
  hang14() {
    const c = this.c = { ...this.c, terrain: { ...this.c.terrain, ledges: [...this.c.terrain.ledges] } };
    this.sets = c.balance.map(o => { const S = { ...o, off: 0 }; S.isles = o.isles.map((i, k) => { const [x, y] = i.home, q = { stone: 0, w: 5, t: 1.8, ...i, x, y, S, o: 0, vx: 0, vy: 0, load: 0, away: 0 }; q.led = { x0: x - q.w / 2, x1: x + q.w / 2, y, t: q.t, isle: q }; c.terrain.ledges.push(q.led); q.anchor = { id: q.id, x: x + (q.post || 0), y: y + 2, surface: 'fibre', permanent: false, isle: q, landAt: { x: x + (q.post || 0) * .6, y } }; this.anchors.push(q.anchor); this.anc[q.id] = q.anchor; return q; }); return S; });
    this.isles = this.sets.flatMap(S => S.isles); this.friends = c.party.available.map(id => { const a = { id: 'mate_' + id, x: 0, y: -999, surface: 'fibre', permanent: false, mate: id, off: 1, landAt: { x: 0, y: 0 } }; this.anchors.push(a); this.anc[a.id] = a; return a; });
  }
  heft(ids) { return ids.reduce((n, id) => n + CAST[id].heft, 0); }
  /** その組（人）の重さが、いま、どの島にかかっているか。跳んでいる間は、離れた島に残す */
  bears(p, tether) { if (p.mode === 'ground') p.on = this.aboard(p); else if (p.mode === 'swing' && tether) { const a = tether.anchor, m = a.mate && this.mates.find(m => m.ids[0] === a.mate); p.on = a.isle || (m && m.p.on) || null; } else if (p.mode === 'fall') p.on = null; return p.on || null; }
  /** 重さから決まる、組の島それぞれの高さ */
  want(S) { const W = S.isles.map(q => q.load + q.stone), all = [...W, ...(S.counter !== undefined ? [S.counter] : [])], m = all.reduce((a, b) => a + b, 0) / all.length, o = W.map(w => clamp(-S.k * (w - m), S.lo, S.hi)); if (S.isles.length === 2) o[1] = -o[0]; return o; }
  /** 結んで留められている組か */
  stuck(S) { return S.isles.some(q => this.moored(q)); }
  settle() { for (const S of this.sets || []) { const o = this.want(S); S.isles.forEach((q, i) => { this.shove(q, 0, q.home[1] + o[i] - q.y, 1); q.o = o[i]; }); } this.befriend(); }
  /** 待っている仲間は、支点になる。足場の端の近くに立っている時だけ */
  befriend() {
    for (const a of this.friends) { const m = this.mates.find(m => m.ids[0] === a.mate); a.off = 1; if (!m || m.p.mode !== 'ground') continue; const l = this.c.terrain.ledges.find(l => l.y === m.p.y && m.p.x > l.x0 - HALF && m.p.x < l.x1 + HALF); if (!l) continue; const L = m.p.x - l.x0, R = l.x1 - m.p.x; if (Math.min(L, R) > 3) continue; const d = L < R ? -1 : 1, e = d < 0 ? l.x0 : l.x1; a.off = 0; a.x = e + d * .7; a.y = m.p.y + 2; a.landAt.x = e - d * .9; a.landAt.y = m.p.y; }
  }
  sway(dt, up) {
    const p = this.p, t = this.tether, on = this.aboard(), was = this.ridden; this.hauling = 0; if (p.mode === 'ground') this.ridden = on;
    if (on && t?.anchor.isle === on) { this.tether = null; this.emit('board', { q: on }); } else if (on && on !== was && p.mode === 'ground') this.emit('step', { q: on });
    if (up && t && p.mode === 'ground' && !this.hangs(t.anchor) && t.anchor.isle && !this.tugged) this.emit('heavy14'); this.tugged = up && !!t;
    if (this.given) { for (const q of this.isles) { const [gx, gy] = q.gold, dx = gx - q.x, dy = gy - q.y, d = Math.hypot(dx, dy); if (this.givenT > .8 && d > 0) this.shove(q, ...(d < .02 ? [dx, dy] : [dx, dy].map(v => v / d * Math.min(d, (2 + d * .5) * dt))), 1); q.vx = q.vy = 0; q.away = d; } this.befriend(); return; }
    for (const q of this.isles) q.load = 0; const g = this.bears(p, t); if (g) g.load += this.heft(this.crew); for (const m of this.mates) { const q = this.bears(m.p); if (q) q.load += this.heft(m.ids); }
    for (const S of this.sets) { const o = this.want(S), hold = this.stuck(S); let run = 0; S.isles.forEach((q, i) => { const to = hold ? 0 : clamp((o[i] - q.o) * 1.6, -2.4, 2.4); q.vy += (to - q.vy) * Math.min(1, dt * 4); let dy = q.vy * dt; if (Math.abs(dy) > Math.abs(o[i] - q.o) && !hold) dy = o[i] - q.o; if (hold) { dy = 0; q.vy = 0; } q.o += dy; const y0 = q.y, ride = this.mates.filter(m => m.p.on === q && m.p.mode === 'ground'); this.shove(q, 0, q.home[1] + q.o - q.y, 1); for (const m of ride) { m.p.y = q.y; m.p.hy = q.y + HAND; } run = Math.max(run, Math.abs(q.y - y0) / dt); q.anchor.landAt.y = q.y; }); if (run > .6 && !S.run) this.emit('tilt', { S }); S.run = run > .12 ? run : 0; }
    this.befriend(); if (p.mode === 'ground' && this.tether) this.tether.len = Math.max(1, dist(this.hand, this.tether.anchor));
  }
  /** いまの人を、ここに残せるか */
  canWait() { return !!this.sets && !this.c.screes && !this.c.blade && !this.given && !this.line && !this.c.terrain.ledges.some(l => (l.shed !== undefined || l.belt) && l.y === this.p.y && this.p.x > l.x0 - HALF && this.p.x < l.x1 + HALF) && this.crew.length > 1 && this.p.mode === 'ground' && !this.tether && !this.cast && !this.act && !this.done && (!!this.aboard() || this.surf(this.p.x, this.p.y) === this.p.y); }
  stayHere() { if (!this.canWait()) return; const p = this.p, id = this.who; this.mates.push({ ids: [id], p: { ...p, vx: 0, vy: 0 }, safe: { ...this.safe }, near: true }); this.crew = this.crew.filter(i => i !== id); this.p = { ...p, vx: 0 }; this.who = this.crew[0]; this.k = CAST[this.who]; this.total = this.full(); this.act = { k: 'look', t: .3 }; this.emit('wait', { id }); }
  /** 離れてから戻ってきた仲間と、また一緒になる */
  gather() { const p = this.p; if (!this.mates.length || p.mode !== 'ground' || this.act) return; for (const m of [...this.mates]) { const d = Math.hypot(m.p.x - p.x, m.p.y - p.y); if (m.near && d > 2.6) m.near = false; if (!m.near && Math.abs(m.p.x - p.x) < 1.5 && Math.abs(m.p.y - p.y) < .4) { this.mates = this.mates.filter(n => n !== m); this.crew = [...this.crew, ...m.ids]; if (this.belay) { this.belay = null; this.emit('unbelay'); } else this.emit('join14', { all: !this.mates.length }); } } }
  // ---- たて糸の上げ下げ（第15層） ----
  // 踏み木を踏むと、表のたて糸と裏のたて糸が入れ替わる。shed が 0 の足場と支点は s=0 の間、1 は s=1 の間だけ表に出る。入れ替わる一瞬は、両方に乗れる
  out(o) { const k = this.shed.k; return o.shed ? k : 1 - k; }
  treadleAt(p) { return p.mode === 'ground' ? this.c.shed.treadles.find(t => p.y === t.y && p.x > t.x0 && p.x < t.x1) || null : null; }
  /** だれが踏めるか：self 自分の足もと／mate 踏み木で待つ仲間へ合図 */
  canSignal() { if (!this.shed || this.done || this.act || this.p.mode === 'fall') return null; if (this.treadleAt(this.p)) return { self: 1 }; const m = this.mates.find(m => this.treadleAt(m.p)); return m ? { m } : null; }
  signal() { const q = this.canSignal(); if (!q || this.shed.cd > 0) return; this.shed.s = 1 - this.shed.s; this.shed.cd = .5; this.emit('shed', { s: this.shed.s, by: q.self ? this.who : q.m.ids[0], self: !!q.self }); }
  /** 帯の流れる速さ。上げ下げで、向きが入れ替わる */
  beltAt(p = this.p) { if (!this.shed || p.mode !== 'ground') return 0; const l = this.c.terrain.ledges.find(l => l.belt && l.y === p.y && p.x > l.x0 - HALF && p.x < l.x1 + HALF); return l ? l.belt * (1 - 2 * this.shed.k) : 0; }
  heddle(dt) {
    const h = this.shed, p = this.p; if (!h) return; h.cd = Math.max(0, h.cd - dt); h.k = clamp(h.k + (h.s ? dt : -dt) / .45, 0, 1);
    const a = this.tether?.anchor; if (a && a.shed !== undefined && this.out(a) < .15) { if (p.mode === 'swing') { const v = [p.vx, p.vy]; this.toAir(); [p.vx, p.vy] = v; } this.tether = null; this.emit('unshed'); } if (this.cast && this.cast.a.shed !== undefined && this.out(this.cast.a) < .15) this.cast = null;
    for (const m of this.mates) if (m.p.mode === 'ground' && this.surf(m.p.x, m.p.y) < m.p.y - .05) { Object.assign(m.p, { x: m.safe.x, y: m.safe.y, on: null }); m.near = false; this.emit('farfall', { id: m.ids[0] }); }
  }
  /** 紫のよこ糸：左の柱で端を結び、右の柱へ通す */
  weftJob() { const f = this.c.weft, p = this.p; if (!f || this.given || p.mode !== 'ground' || this.act || this.cast) return null; const near = q => Math.abs(q[0] - p.x) < 1.8 && Math.abs(q[1] - p.y) < .6; if (!this.line && near(f.a)) return { k: 'start' }; if (this.line && near(f.b)) return { k: 'join' }; return null; }
  passWeft() {
    const j = this.weftJob(), f = this.c.weft, p = this.p; if (!j) return; if (this.who !== f.by) return this.emit('notby'); p.vx = 0; this.act = { k: 'look', t: .6 }; this.letGoFree();
    if (j.k === 'start') { this.left = []; this.line = { b: f, e: 'a' }; return this.emit('weftA'); }
    this.line = null; this.left = []; this.given = true; this.givenT = 0; this.total = this.full(); this.act = null; this.done = true; this.emit('woven');
  }
  // ---- 雲の川（第13層） ----
  // 川は、決まった道筋（path）を流れ続け、端まで行くと雲に沈んで、はじめへ戻る。島は道筋の上だけを動く（u は、はじめからの距離）。
  // 綱を掛けた島は、綱が張るまで流れて、張った所で止まる。止まった島の後ろに、次の島がつかえて並ぶ
  course() {
    const c = this.c = { ...this.c, terrain: { ...this.c.terrain, ledges: [...this.c.terrain.ledges] } }; this.isles = [];
    this.rivers = c.rivers.map(o => {
      let P = o.path; for (let k = 0; k < 4; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], m = v => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; Q.push(m(.25), m(.75)); } Q.push(P.at(-1)); P = Q; }
      const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = S.at(-1), n = Math.ceil(L * 4), T = []; for (let i = 0, k = 0; i <= n; i++) { const u = i / n * L; while (k < S.length - 2 && S[k + 1] < u) k++; const f = (u - S[k]) / (S[k + 1] - S[k]); T.push([P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f]); }
      const r = { ...o, L, T, n }; r.isles = Array.from({ length: o.count }, (_, i) => { const u = ((i + .35) / o.count) * L, [x, y] = this.along(r, u), q = { id: `${o.id}_${i}`, r, u, v: 0, vx: 0, vy: 0, w: o.w || 5, t: 1.8, x, y }; q.led = { x0: x - q.w / 2, x1: x + q.w / 2, y, t: 1.8, isle: q }; c.terrain.ledges.push(q.led); q.anchor = { id: q.id, x, y: y + 2, surface: 'fibre', permanent: false, isle: q, landAt: { x: x + 1.1, y } }; this.anchors.push(q.anchor); this.anc[q.id] = q.anchor; this.isles.push(q); return q; }); return r;
    });
    for (const r of this.records) if (r.on) r.isle = this.isles.find(q => q.id === r.on); this.tail();
  }
  along(r, u) { const k = clamp(u / r.L, 0, 1) * r.n, i = Math.min(r.n - 1, Math.floor(k)), f = k - i, a = r.T[i], b = r.T[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  /** 島に載っている記録を、島と一緒に動かす */
  tail() { for (const r of this.records) if (r.isle) { r.x = r.isle.x + r.dx; r.y = r.isle.y; } }
  /** 雲から出ている度合い 0〜1。端では雲に沈んでいる */
  shownIsle(q) { return clamp(Math.min(q.u, q.r.L - q.u) / 4, 0, 1); }
  /** その支点には、ぶら下がって登るのか（そうでなければ、島をたぐる） */
  hangs(a) { return !a.tie && (!a.isle || (!!(this.rivers || this.sets) && a.y > this.p.y + 3)); }
  /** その島をつないでいる綱：反対の端と、長さ */
  bonds(q) {
    const B = [], t = this.tether, p = this.p; for (const r of this.left) if (r.moor) { const e = () => { const m = this.moorAt(r); return { x: m.x, y: m.y + HAND }; }; if (r.anchor.isle === q) B.push([() => q.anchor, e, r]); else if (r.moor.isle === q) B.push([e, () => r.anchor, r]); }
    if (t && p.mode === 'ground') { const on = this.aboard(); if (t.anchor.isle === q || on === q) B.push([() => t.anchor, () => this.hand, t]); } return B;
  }
  /** 道筋に沿って島を動かす。乗っている人も運ぶ */
  slide(q, u) { const [x, y] = this.along(q.r, u); q.u = u; this.shove(q, x - q.x, y - q.y, 1); q.anchor.landAt.x = q.x + 1.1; q.anchor.landAt.y = q.y; }
  flow(dt, up) {
    const p = this.p, t = this.tether, ground = p.mode === 'ground', on = this.aboard(), was = this.ridden; if (ground) this.ridden = on; this.hauling = 0;
    if (on && t?.anchor.isle === on) { this.tether = null; this.emit('board', { q: on }); } else if (on && on !== was) this.emit('step', { q: on });
    if (up && this.tether && ground && !this.hangs(t.anchor)) { const M = this.movers(), d = dist(this.hand, t.anchor); if (M.length) { const v = 2.6 * (p.winded ? .45 : 1) * dt, q = M[0], u0 = q.u, D = u => { this.slide(q, clamp(u, 0, q.r.L)); return dist(this.hand, t.anchor); }, a = D(u0 + v), b = D(u0 - v); D(a < b ? a < d ? u0 + v : u0 : b < d ? u0 - v : u0); t.len = Math.max(1, dist(this.hand, t.anchor)); if (d - t.len > v * .12) this.hauling = 1; } }
    if (this.hauling) p.face = Math.sign(t.anchor.x - p.x) || p.face; if (this.hauling && !this.hauled) this.emit('haul', {}); this.hauled = this.hauling;
    for (const r of this.rivers) {
      const Q = [...r.isles].sort((a, b) => b.u - a.u), N = Q.length, even = r.L / N, run = !r.dry || this.given, far = N > 1 ? Q[N - 1].u + r.L : 1e9; let next = far;
      Q.forEach((q, i) => {
        const ahead = next - q.u, gap = q.w + .5; q.v += ((run ? r.speed * (1 + .3 * clamp((ahead - even) / even, -1, 1)) : 0) - q.v) * Math.min(1, dt * 3);
        let u = q.u + q.v * dt, held = 0; const B = this.bonds(q); if (u > next - gap) { u = i ? next - gap : Math.max(q.u, next - gap); held = 2; } if (B.length && u > r.L - 1) u = Math.min(q.u, r.L - 1);
        if (B.length && !(this.hauling && B.some(b => b[2] === t))) { const u0 = q.u, D = B.map(b => dist(b[0](), b[1]())); this.slide(q, u); if (B.some((b, k) => { const d = dist(b[0](), b[1]()); return d > b[2].len && d > D[k]; })) { this.slide(q, u0); held = 1; u = u0; } } else if (this.hauling && B.length) { u = q.u; held = 1; }
        if (held === 1 && !q.held) this.emit('taut13', { q }); q.held = held; if (held) q.v = Math.min(q.v, .3);
        next = q.u = Math.max(0, u); if (u >= r.L) { if (this.aboard() === q || (p.mode === 'swing' && t?.anchor.isle === q)) this.drop(); if (this.tether?.anchor.isle === q) this.tether = null; const [x, y] = this.along(r, u -= r.L); q.u = u; q.vx = q.vy = 0; q.x = q.px = x; q.y = q.py = y; this.slide(q, u); return; }
        const x = q.px ?? q.x, y = q.py ?? q.y; this.slide(q, Math.max(0, u)); q.px = q.x; q.py = q.y; const k = Math.min(1, dt * 12); q.vx += ((q.x - x) / dt - q.vx) * k; q.vy += ((q.y - y) / dt - q.vy) * k;
      });
    }
    this.tail();
  }
  /** いま立っている軽い島 */
  aboard(p = this.p) { return this.isles && p.mode === 'ground' ? this.isles.find(q => q.y === p.y && Math.abs(p.x - q.x) < q.w / 2 + HALF) || null : null; }
  /** 結んで残した綱で、留まっているか */
  moored(q) { return this.left.some(r => r.moor && (r.anchor.isle === q || r.moor.isle === q)); }
  /** 手の綱をたぐった時に動く島。heavy なら自分が寄る（ふつうの登り） */
  movers() { const t = this.tether, on = this.aboard(); if (!t || !this.isles || this.p.mode !== 'ground') return []; return [t.anchor.isle, on].filter(q => q && (this.rivers || !this.given) && !(this.sets ? this.stuck(q.S) : this.moored(q))); }
  /** その場所に、島が収まるか。留めた島の真下へは、もぐり込まない */
  fits(q, x, y) { const g = .25, a = x - q.w / 2 - g, b = x + q.w / 2 + g, hit = (x0, x1, top, bot) => b > x0 && a < x1 && y - q.t < top && y > bot; return !this.solids.some(l => hit(l.x0, l.x1, l.y, l.y - (l.t || 1.2))) && !this.isles.some(o => o !== q && hit(o.x - o.w / 2, o.x + o.w / 2, o.y, o.y - (this.moored(o) && Math.abs(o.x - q.x) >= (o.w + q.w) / 2 ? 17 : o.t))); }
  /** 島をずらす。当たれば、面に沿って滑る。乗っている人も運ぶ */
  shove(q, dx, dy, ghost) {
    let x = q.x, y = q.y; const on = this.aboard() === q, p = this.p; if (ghost || this.fits(q, x + dx, y + dy)) { x += dx; y += dy; } else { const d = Math.hypot(dx, dy), sl = (v, k) => Math.sign(v) * Math.min(Math.abs(v) * 3, d, k); const sy = sl(dy, 1), sx = sl(dx, 1); if (Math.abs(dy) > 1e-5 && this.fits(q, x, y + sy)) y += sy; else if (Math.abs(dx) > 1e-5 && this.fits(q, x + sx, y)) x += sx; }
    const mx = x - q.x, my = y - q.y; q.x = x; q.y = y; Object.assign(q.led, { x0: x - q.w / 2, x1: x + q.w / 2, y }); q.anchor.x = x; q.anchor.y = y + 2; if (on) { p.x += mx; p.y = y; p.hx = p.x; p.hy = p.y + HAND; } return Math.hypot(mx, my);
  }
  drift(dt, up) {
    if (!this.isles) return; if (this.rivers) return this.flow(dt, up); if (this.sets) return this.sway(dt, up); const p = this.p, t = this.tether, on = this.aboard(), M = up ? this.movers() : []; this.hauling = 0; const wasOn = this.ridden; if (p.mode === 'ground') this.ridden = on;
    if (!on && wasOn && p.mode === 'ground' && t && !t.anchor.isle) this.tether = null;   // 島ごと昇って岸へ移ったら、綱は手に戻る
    if (on && t?.anchor.isle === on) { this.tether = null; this.emit('board', { q: on }); } else if (on && on !== wasOn) this.emit('step', { q: on });
    for (const q of this.isles) {
      if (this.given) { const [gx, gy] = q.gold, dx = gx - q.x, dy = gy - q.y, d = Math.hypot(dx, dy); if (this.givenT > .8 && d > 0) this.shove(q, ...(d < .02 ? [dx, dy] : [dx, dy].map(v => v / d * Math.min(d, (2 + d * .9) * dt))), 1); q.vx = q.vy = 0; q.away = d; continue; }
      const [hx, hy] = q.home; let vx = 0, vy = 0;
      if (M.includes(q)) { const a = q === t.anchor.isle ? q.anchor : this.hand, b = q === t.anchor.isle ? this.hand : t.anchor, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, v = 3.6 / q.wt / M.length * (p.winded ? .45 : 1) * (d < .4 ? 0 : 1); vx = dx / d * v; vy = dy / d * v; }
      else if (!this.moored(q) && !(t && p.mode !== 'swing' && (t.anchor.isle === q || on === q))) { const dx = hx - q.x, dy = hy + Math.sin(this.t * .8 + hx) * .1 - q.y, d = Math.hypot(dx, dy) || 1, v = Math.min(2.2, d * 1.2); vx = dx / d * v; vy = dy / d * v; }
      const k = Math.min(1, dt * 5); q.vx += (vx - q.vx) * k; q.vy += (vy - q.vy) * k; const want = Math.hypot(q.vx, q.vy) * dt, got = want > 1e-6 ? this.shove(q, q.vx * dt, q.vy * dt, q.stuck > 2) : 0; if (M.includes(q) && got > want * .15) this.hauling = 1;
      q.away = Math.hypot(q.x - hx, q.y - hy); q.stuck = !M.includes(q) && q.away > .6 && want > dt * .5 && got < want * .1 ? q.stuck + dt : q.stuck > 2 && !this.fits(q, q.x, q.y) ? q.stuck : 0;
    }
    if (this.hauling) p.face = Math.sign(t.anchor.x - p.x) || p.face; if (this.hauling && !this.hauled) this.emit('haul', { raft: on && M.includes(on) }); this.hauled = this.hauling; if (this.tether && p.mode === 'ground') t.len = Math.max(1, dist(this.hand, t.anchor));
  }
  /** 手の綱を、結んで残せるか */
  canMoor() { return !!this.tether && this.movers().length > 0 && !this.act; }
  moor() { if (!this.canMoor()) return; const p = this.p, t = this.tether, on = this.aboard(); this.left = this.left.filter(r => r.anchor !== t.anchor); const r = { anchor: t.anchor, len: this.rivers ? t.len : dist(this.hand, t.anchor), moor: { x: p.x, y: p.y, isle: on, dx: on ? p.x - on.x : 0 } }; this.left.push(r); this.tether = null; this.act = { k: 'look', t: .5 }; p.vx = 0; this.emit('moor', { r }); }
  /** 結んだ端の、いまの場所 */
  moorAt(r) { const m = r.moor; return m.isle ? { x: m.isle.x + m.dx, y: m.isle.y } : m; }
  /** ロープの全長。返した糸の分だけ短く、編んだ分だけ長い */
  full(k = this.k) { return this.c.ropeInHand - (this.given ? this.c.give.cost : 0) + this.braided + k.ropeBonusMeters - Math.round((this.worn || 0) * 10) / 10; }
  // ---- 編んで足す（第三部） ----
  /** 編み上がった長さ。一束ぶん編むごとに伸びる */
  get braided() { const b = this.c.braid; if (b?.leaf) return this.woven * b.each; return b && !b.mend ? Math.floor((this.wound || 0) / b.strokes) * b.each : 0; }
  /** 手もとにあって、まだ編んでいない手数 */
  get toWind() { const b = this.c.braid; if (b?.leaf) return this.plait ? this.plait.need - this.plait.done : this.spare * b.strokes; return b?.mend ? Math.ceil(this.worn / b.mend - .3) : b ? this.got.size * b.strokes - this.wound : 0; }
  nearBundle() { const b = this.c.braid, p = this.p; return b && p.mode === 'ground' ? b.bundles.find(q => !this.got.has(q.id) && this.here(q) && Math.abs(q.at[0] - p.x) < 1.7 && Math.abs(q.at[1] - p.y) < .6) || null : null; }
  nearBench() { const b = this.c.braid, p = this.p; return !!b && p.mode === 'ground' && !this.tether && !this.cast && !this.act && !this.done && (!b.mend || b.leaf || (this.crew.length === 3 && !this.belay)) && (b.benches || [b.bench]).some(q => Math.abs(q[0] - p.x) < 2 && Math.abs(q[1] - p.y) < .6); }
  nearSluice() { const s = this.c.sluice, p = this.p; return !!s && !this.open.has(s.id) && p.mode === 'ground' && Math.abs(s.at[0] - p.x) < 1.6 && Math.abs(s.at[1] - p.y) < .6; }
  /** 次に、真ん中へ運ぶ側。-1 左、1 右 */
  get nextStrand() { return (this.plait?.need ? this.plait.done : this.wound) % 2 ? 1 : -1; }
  takeStrand(side) {
    const q = this.plait, b = this.c.braid; if (!q || q.miss > 0 || q.t - q.last < .13) return; if (side !== this.nextStrand) { q.miss = .4; return this.emit('tangle'); }
    if (q.last23) return this.lastStrand(side); if (b.leaf) return this.leafStrand(side);
    const gap = q.t - q.last; q.even = q.last > -1 && Math.abs(gap - q.gap) < .16; q.gap = q.last > -1 ? gap : .5; q.last = q.t; q.neat = q.even ? q.neat + 1 : 0; this.wound++; this.emit('strand', { n: this.wound, side, neat: q.neat });
    if (b.mend) { this.worn = Math.max(0, this.worn - b.mend); if (this.toWind < 1) this.worn = 0; this.total = this.full(); if (!this.toWind) { q.end = .9; this.emit('mended'); } return; }
    if (this.wound % b.strokes === 0) { this.total = this.full(); this.emit('bundle', { n: this.wound / b.strokes, left: this.toWind }); if (!this.toWind) q.end = .9; }
  }
  braidOn() { if (this.plait?.last23) return; if (this.c.knot) return this.editOn(); if (this.c.braid?.leaf) return this.leafOn(); if (this.plait) { this.plait = null; return this.emit('rested'); } if (!this.nearBench()) return; if (!this.toWind) return this.emit(this.c.braid.mend ? 'sound19' : 'nohemp', { all: this.got.size === this.c.braid.bundles.length }); this.p.vx = 0; this.plait = { t: 0, last: -9, gap: .5, neat: 0, miss: 0, ix: 0, end: 0 }; this.emit('braid'); }
  weaveOn(ix, dt) { const q = this.plait; q.t += dt; q.miss = Math.max(0, q.miss - dt); if (q.end) { if ((q.end -= dt) <= 0) { this.plait = null; if (q.last23) { this.done = true; return this.emit('knot23'); } this.emit('braided', { m: this.braided, z: q.zone, mend: q.mend }); } return; } if (ix && ix !== q.ix) this.takeStrand(ix); q.ix = ix; }
  // ---- 赤い縁（第20層） ----
  /** 編み込んである葉の束の数 */
  get woven() { const s = this.slots; return !s ? 0 : s.tip + s.mid + s.hand; }
  /** 手もとに余っている葉の束 */
  get spare() { return this.got.size - this.woven; }
  /** 編み台で、その場所にできること：in 束を編み込む／out ほどく */
  slotJob(z) { if (!this.c.braid?.leaf || this.plait || this.bridge || !this.nearBench()) return null; return this.spare > 0 ? 'in' : this.slots[z] ? 'out' : null; }
  weaveAt(z) {
    const k = this.slotJob(z); if (!k) return this.bridge && this.nearBench() ? this.emit('strung20') : undefined; this.p.vx = 0;
    if (k === 'out') { this.slots[z]--; this.total = this.full(); this.act = { k: 'recall', t: .4 }; return this.emit('unwoven', { z }); }
    this.plait = { t: 0, last: -9, gap: .5, neat: 0, miss: 0, ix: 0, end: 0, zone: z, need: this.c.braid.strokes, done: 0 }; this.emit('braid');
  }
  /** 編み台の決まったボタン（T）：擦れていれば直す */
  leafOn() { if (this.plait) { this.plait = null; return this.emit('rested'); } if (!this.nearBench()) return; if (this.bridge) return this.emit('strung20'); if (this.worn < .3) return this.emit(this.got.size ? 'pick20' : 'nohemp', { all: 0 }); this.p.vx = 0; this.plait = { t: 0, last: -9, gap: .5, neat: 0, miss: 0, ix: 0, end: 0, mend: 1, need: Math.ceil(this.worn / this.c.braid.mend), done: 0 }; this.emit('braid'); }
  leafStrand(side) {
    const q = this.plait, b = this.c.braid, gap = q.t - q.last; q.even = q.last > -1 && Math.abs(gap - q.gap) < .16; q.gap = q.last > -1 ? gap : .5; q.last = q.t; q.neat = q.even ? q.neat + 1 : 0; q.done++; this.emit('strand', { n: q.done, side, neat: q.neat });
    if (q.mend) { this.worn = Math.max(0, this.worn - b.mend); if (q.done >= q.need) this.worn = 0; this.total = this.full(); if (q.done >= q.need) { q.end = .9; this.emit('mended'); } return; }
    if (q.done >= q.need) { this.slots[q.zone]++; this.total = this.full(); q.end = .9; this.emit('bundle', { n: this.woven, left: this.spare * b.strokes, z: q.zone }); }
  }
  /** 渡りの綱が通る道：杭から、岩の角を順に越えて、向こうの杭まで。綱の先（向こう岸の端）からの距離 d もつける */
  spanOf(a) { if (a.span) return a.span; const b = this.anc[a.bridgeTo], P = [[a.x, a.y], ...a.via, [b.x, b.y]], S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) * 1.012); const L = S.at(-1); return a.span = { a, b, P, S, L, need: a.need || L + 1, corners: a.via.map(([x, y], i) => ({ x, y, s: S[i + 1], d: L - S[i + 1] + .5 })) }; }
  zoneOf(d) { const T = this.total; return d < T / 3 ? 'tip' : d < T * 2 / 3 ? 'mid' : 'hand'; }
  /** 角ごとに、綱のどこが当たるか。その場所の葉の束が足りなければ、麻のまま当たる（bare） */
  corners(a) { if (this.c.knot) return this.spanOf(a).corners.map(c => ({ ...c, bare: this.matAt(c.d) !== 'leaf' })); const n = { ...this.slots }; return this.spanOf(a).corners.map(c => { const z = this.zoneOf(c.d), bare = !(n[z]-- > 0); return { ...c, z, bare }; }); }
  /** これから渡る所。角は、杭のそばで一度見れば分かる（ユイは遠くから測れる） */
  ahead() { if (!(this.c.rim || this.c.knot) || this.bridge) return null; return this.anchors.find(a => a.bridgeTo && a.x > this.p.x - 3 && a.x < this.p.x + 60 && Math.abs(a.y - 1.6 - (this.c.knot ? this.p.y : this.floorAt(this.p.x))) < 16) || null; }
  measure() { const a = (this.c.rim || this.c.knot) && this.p.mode === 'ground' && this.ahead(); if (!a || this.seen.has(a.id) || Math.abs(a.y - 1.6 - this.p.y) > .6 || Math.abs(a.x - this.p.x) > (this.who === 'yui' ? 12 : 3)) return; this.seen.add(a.id); this.emit('measure', { a, n: a.via.length }); }
  chafe(m, k) { this.fray += m * k; if (this.c.knot) this.rubT = .35; else this.rub(m * k / this.c.rim.wear[this.who] * this.c.rim.lose); if (this.fray >= 1) { this.fray = 0; if (!this.c.knot) this.rub(1.5); if (this.p.mode === 'bridge') this.toAir(); this.bridge = null; this.tether = null; this.emit('snap20'); this.drop(); return true; } return false; }
  /** 渡りの綱を、滑車にぶら下がって進む。角では滑車が止まるので、持ち上げて越す */
  shuttle(dir, dt) {
    const p = this.p, b = this.bridge, q = this.c.rim, s0 = p.bs; dir = p.lock ? 0 : Math.sign(dir); if (dir) p.face = dir;
    p.grip -= (p.lock ? -3 : 1.9 + (dir ? 1.5 : 0)) * dt; p.grip = Math.min(100, p.grip); if (p.grip <= 0) { p.grip = 0; this.toAir(); p.vx = p.vy = 0; this.emit('slip'); return; }
    if (p.hop) { p.hop.t += dt / .4; const u = Math.min(1, p.hop.t); p.bs = p.hop.a + (p.hop.b - p.hop.a) * u; if (u >= 1) p.hop = null; p.vx = 0; }
    else { const v = dir * q.speed * this.k.moveSpeed ** .5; p.vx += (v - p.vx) * Math.min(1, dt * 5); let s = p.bs + p.vx * dt; const c = b.corners.find(c => (p.bs <= c.s - .8 && s > c.s - .8) || (p.bs >= c.s + .8 && s < c.s + .8)); if (c) { s = p.bs < c.s ? c.s - .8 : c.s + .8; p.vx = 0; if (p.at !== c) { p.at = c; this.emit('corner20', { c }); } } else if (Math.abs(s - s0) > 1e-4) p.at = null; p.bs = s; p.walk += Math.abs(s - s0); }
    const mv = Math.abs(p.bs - s0); for (const c of b.corners) if (c.bare) { const i = b.S.findIndex(v => Math.abs(v - c.s) < .01), x0 = b.S[i - 1], x1 = b.S[i + 1]; if (p.bs > x0 && p.bs < x1 && mv && this.chafe(mv / (x1 - x0), q.wear[this.who])) return; }
    if (p.bs <= .5 || p.bs >= b.L - .5) { const e = p.bs > 1, l = e ? b.b.landAt : { x: b.a.x - .6, y: this.floorAt(b.a.x - .6) }; p.x = l.x; p.y = l.y; p.vx = p.vy = 0; p.mode = 'ground'; p.at = p.hop = null; this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); if (e) this.emit('over20', { b }); return; }
    const w = this.spanPoint(b, p.bs, 1); p.hx = w.x; p.hy = w.y; p.x = w.x; p.y = w.y - HANG;
  }
  /** 綱の上の点。乗っている人の重みで、その間だけたわむ */
  spanPoint(b, s, rider) { const S = b.S; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const f = clamp((s - S[i - 1]) / (S[i] - S[i - 1]), 0, 1), A = b.P[i - 1], B = b.P[i], L = S[i] - S[i - 1], u = p => p.mode === 'bridge' && p.bs > S[i - 1] && p.bs < S[i] ? clamp((p.bs - S[i - 1]) / L, .02, .98) : 0, r = u(this.p); const tk = 1 - .72 * (this.taut || 0); let sag = 4 * .018 * L * f * (1 - f) * tk; if (r) sag += tk * .045 * L * 4 * r * (1 - r) * (f < r ? f / r : (1 - f) / (1 - r)); if (this.c.knot) sag += 0; else if (this.c.mist) sag += 4 * f * (1 - f) * ((b.a.sling ? 2.5 + 9 * (b.soak || 0) : 9 * (b.soak || 0)) + (b.osc ? b.osc.A * Math.sin(b.osc.ph) : 0)); return { x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f - sag }; }
  // ---- 影の渡し（第21層） ----
  // 葉を編み込んだ綱は、日なたで縮み、日かげで伸びて戻る。
  // 登り：日かげでは、たぐっても伸びて上がれない。日が綱に当たると縮んで、人を引き上げる。日なたの支点へは、縮んでいて届かない
  // 渡り：日かげでは滑車が走り、日なたでは綱が締まって滑車が止まる。影と一緒に進むか、次の影を待つ
  /** 光の柱・影の帯の、いまの場所と濃さ。n 本が、同じ間をあけて続く */
  bandNow(q, k = 0, t = this.t) { const u = ((t + (q.phase || 0)) / q.period + k / (q.n || 1)) % 1 / q.run; return u >= 1 ? null : { c: q.x0 + (q.x1 - q.x0) * u ** (q.ease || 1), i: clamp(Math.min(u, 1 - u) / .05, 0, 1) }; }
  covers(q, x, y, t) { if (y < q.y0 || y > q.y1) return false; for (let k = 0; k < (q.n || 1); k++) { const b = this.bandNow(q, k, t); if (b && b.i > .5 && Math.abs(x - b.c - (q.lean || 0) * (y - q.yr)) < q.w / 2) return true; } return false; }
  /** その点に、日が当たっているか。回廊の中は光の柱だけ、外は影の帯のほか全部。日が沈んだ岸には当たらない */
  litAt(x, y, t = this.t) { const q = this.c.sun; if (!q || x >= q.night) return false; return x < q.open ? q.beams.some(b => this.covers(b, x, y, t)) : !q.shades.some(b => this.covers(b, x, y, t)); }
  /** 綱の半分近くが日なたにあるか */
  ropeLit(a, h, t = this.t) { let n = 0; for (let i = 0; i < 6; i++) { const u = (i + .5) / 6; if (this.litAt(a.x + (h.x - a.x) * u, a.y + (h.y - a.y) * u, t)) n++; } return n >= 3; }
  /** あと何秒で、日なたと日かげが入れ替わるか */
  turnIn(at) { const now = at(this.t); for (let d = .25; d < 32; d += .25) if (at(this.t + d) !== now) return d; return 32; }
  /** 綱を張れる杭の前が、日なたか */
  sunPost(a) { return !!this.c.sun && this.litAt(a.x + 1, a.y); }
  /** 地面で握っている綱に日が当たったら、そのまま持ち上がる */
  sunPull(dt) { const p = this.p, r = this.tether; if (!this.c.sun) return; this.taut += ((p.mode === 'bridge' && this.litAt(p.hx, p.hy) ? 1 : 0) - this.taut) * Math.min(1, dt * 6); if (!r) { this.warm = false; return; } const lit = this.ropeLit(r.anchor, this.hand); if (lit && !this.warm) this.emit('warm21', { a: r.anchor }); if (!lit && this.warm && p.mode === 'swing') this.emit('cool21'); this.warm = lit; if (lit && p.mode === 'ground' && !this.act && r.anchor.y > p.y + 3) { this.startSwing(); r.base = r.len; p.vx = p.vy = 0; } }
  /** 渡りの綱を、滑車で進む。日かげに入った瞬間は、綱がゆるむ勢いで滑り出せる */
  ferry(dir, dt) {
    const p = this.p, b = this.bridge, q = this.c.sun, lit = this.litAt(p.hx, p.hy); dir = p.lock ? 0 : Math.sign(dir); if (dir) p.face = dir;
    if (p.wasLit && !lit) { p.loose = .7; this.emit('loose21'); } if (!p.wasLit && lit) this.emit('jam21'); p.wasLit = lit; p.loose = Math.max(0, (p.loose || 0) - dt);
    p.grip = Math.min(100, p.grip - (p.lock ? -7 : 1.3 + (dir && !lit ? 1.5 : 0) + (dir && lit && this.who === 'rito' ? 2 : 0)) * dt); if (p.grip <= 0) { p.grip = 0; this.toAir(); p.vx = p.vy = 0; this.emit('slip'); return; }
    const v = lit ? (this.who === 'rito' ? dir * 1.1 : 0) : dir * q.speed * this.k.moveSpeed ** .5, fast = !lit && p.vx * dir > Math.abs(v); p.vx += (v - p.vx) * Math.min(1, dt * (lit ? 9 : fast ? .9 : 5)); p.bs += p.vx * dt; p.walk += Math.abs(p.vx) * dt; p.at = null;
    if (p.bs <= .5 || p.bs >= b.L - .5) { const e = p.bs > 1, l = e ? b.b.landAt : { x: b.a.x - .6, y: this.floorAt(b.a.x - .6) }; Object.assign(p, { x: l.x, y: l.y, vx: 0, vy: 0, mode: 'ground', loose: 0 }); this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); if (e) this.emit('over21', { b }); return; }
    const w = this.spanPoint(b, p.bs, 1); p.hx = w.x; p.hy = w.y; p.x = w.x; p.y = w.y - HANG;
  }
  // ---- 雲の卓の壁（第22層） ----
  // つるを編み込んだ綱は、滝のしぶきで濡れると伸びて、ばねのように弾む。温かい岩の上では乾いて締まる。soak は濡れ具合 0〜1
  // 乾いた綱：たぐって登れる。まるい岩にも掛かる。濡れた綱：たぐってものびるだけ。そのかわり、低い足場まで届き、ためて離すと支点より高く跳ねる
  // 雲の帯に入った支点は見えない（nono は音で分かる）
  /** つるが編み込んであるか */
  get vined() { return this.segs ? this.segs[0] === 'vine' : !!this.c.mist && this.braided >= this.c.braid.each; }
  /** 弾むほど濡れているか */
  get springy() { return this.vined && this.soak > .45; }
  get slackness() { return this.vined ? 1 + .4 * this.soak : 1; }
  /** 綱を掛けられる遠さ。濡れた綱は、投げても伸びる */
  get far() { return REACH + (this.vined ? 8 * this.soak : 0); }
  inSpray(x, y) { return !!this.c.mist?.sprays.some(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1); }
  inWarm(x, y) { return !!this.c.mist?.warms.some(q => x > q.x0 && x < q.x1 && Math.abs(y - q.y) < 1.2); }
  veiled(x, y, t = this.t) { return !!this.c.mist && this.c.mist.clouds.some(q => this.covers(q, x, y, t)); }
  /** 届くのに、雲に隠れている支点 */
  veilNear() { const p = this.p, h = this.hand; return this.c.mist && (p.mode === 'ground' || p.mode === 'swing') && !this.cast ? this.anchors.find(a => !a.post && a.id !== this.tether?.anchor.id && !(a.landAt && p.y > a.landAt.y - .5) && a.y > h.y + 2 && dist(h, a) <= this.far && this.veiled(a.x, a.y)) || null : null; }
  /** 濡れる・乾く、地面でためて跳ねる。引き受けたら true */
  misty(dt, inp) {
    const m = this.c.mist, p = this.p, h = this.hand, r = this.tether; if (!m) return false; const was = this.soak, b = this.bridge;
    const wet = this.inSpray(h.x, h.y) || (r && p.mode === 'swing' && this.inSpray((h.x + r.anchor.x) / 2, (h.y + r.anchor.y) / 2)), warm = !wet && this.inWarm(p.x, p.y); this.damp = wet ? 1 : warm ? -1 : 0;
    this.soak = clamp(this.soak + (wet ? .5 : warm ? -.4 : -.010) * dt, 0, 1); if (this.vined) { if (was <= .45 && this.soak > .45) this.emit('wet22'); if (was > .45 && this.soak <= .45) this.emit('dry22'); }
    if (b && this.c.knot) { } else if (b) { b.soak = Math.min(1, (b.soak ?? this.soak) + .13 * dt); this.bsoak = b.soak; if (b.a.sling) { b.osc ||= { A: .5, ph: 0, n: 0, amp: .5 }; b.osc.ph += dt * Math.PI * 2 / m.beat; b.osc.A += ((p.mode === 'bridge' ? b.osc.amp : .2) - b.osc.A) * Math.min(1, dt * 5); } } else if (this.bsoak !== undefined) { this.soak = Math.max(this.soak, this.bsoak); this.bsoak = undefined; }
    if (p.mode === 'air' && p.big && p.vy < 0 && p.y < 90) p.big = 0;
    if (p.mode !== 'ground') { if (p.mode !== 'swing') p.ch = 0; return false; }
    p.big = 0; if (!r || !this.springy || this.act || this.cast || r.anchor.y < p.y + 3) { p.ch = 0; return false; }
    if (inp.lock) { p.vx = 0; p.ch = Math.min(1, (p.ch || 0) + dt / m.charge[this.who]); p.face = Math.sign(r.anchor.x - p.x) || p.face; return true; }
    if (p.ch > .25) { this.spring(); return true; } p.ch = 0; return false;
  }
  /** ためた綱を離して、跳ね上がる。いっぱいまでためると、支点より over だけ高く足が届く */
  spring() {
    const p = this.p, r = this.tether, a = r.anchor, m = this.c.mist, feet = p.mode === 'swing' ? p.hy - HANG : p.y, top = a.y - 7 + (7 + m.over[this.who]) * p.ch, v = Math.sqrt(2 * G * Math.max(1, top - feet)); if (p.mode !== 'swing') { p.mode = 'swing'; p.hx = p.x; p.hy = p.y + HANG; }
    r.len = clamp(dist({ x: p.hx, y: p.hy }, a) / this.slackness, 1, REACH); r.ext = undefined; r.fly = 1; p.vy = v; p.vx = clamp((a.x - p.hx) / (v / G), -8, 8); p.grip = Math.min(100, p.grip + 10); this.emit('bounce22', { v: p.ch }); p.ch = 0;
  }
  /** 濡れた綱にぶら下がる：のびちぢみする振り子 */
  vine(ix, iy, dt, inp) {
    const p = this.p, r = this.tether, a = r.anchor, m = this.c.mist; let nx, ny; const was = p.hy - HANG; if (a.over && this.chafe(dt / 1.4, 1)) return;
    if (r.fly) { p.vy -= G * dt; p.vx += (ix * 5.6 - p.vx) * Math.min(1, dt * (ix ? 4.6 : .5)); if (ix) p.face = ix; nx = p.hx + p.vx * dt; ny = p.hy + p.vy * dt; const d = Math.hypot(nx - a.x, ny - a.y), out = d ? (p.vx * (nx - a.x) + p.vy * (ny - a.y)) / d : 0; if (p.vy < 0 && out > 0 && d > r.len * this.slackness) { r.fly = 0; r.ext = d; r.ev = out * .55; this.emit('catch22'); } }
    else {
      if (r.ext === undefined) { r.ext = Math.max(1, dist({ x: p.hx, y: p.hy }, a)); r.ev = 0; }
      p.grip = Math.min(100, p.grip - (p.lock ? .8 : 1.4) * dt); if (p.grip <= 0) { p.grip = 0; this.toAir(); this.letGo(); this.emit('slip'); return; }
      if (p.lock) { ix = 0; p.ch = Math.min(1, (p.ch || 0) + dt / m.charge[this.who]); } else if (p.ch > .25) return this.spring(); else p.ch = 0;
      if (iy > 0) { r.len = Math.max(1, r.len - .8 * dt); if (this.t - (this.upT ?? -9) > 4) { this.upT = this.t; this.emit('yield22'); } } if (iy < 0 && r.len < REACH && this.inHand > .1) r.len += 5 * dt;
      const to = r.len * this.slackness + p.ch * 3.6; r.ev += ((to - r.ext) * 15 - r.ev * 2.6) * dt; r.ext = Math.max(1, r.ext + r.ev * dt);
      const dx = p.hx - a.x, dy = p.hy - a.y, d = Math.hypot(dx, dy) || 1, tx = -dy / d, ty = dx / d, s = tx >= 0 ? 1 : -1, vt0 = p.vx * tx + p.vy * ty; let vt = vt0 + (ix * s * 5.5 * clamp((-dy / d - .25) * 2, 0, 1) - G * ty) * dt; vt *= Math.exp(-(p.lock ? 2.4 : ix ? .08 : .4) * dt); if (ix) p.face = ix;
      const th = Math.atan2(dx, -dy) + vt * (tx >= 0 ? 1 : 1) * dt / Math.max(1, d) ; nx = a.x + Math.sin(th) * r.ext; ny = a.y - Math.cos(th) * r.ext; p.vx = tx * vt + dx / d * r.ev; p.vy = ty * vt + dy / d * r.ev;
    }
    const feet = ny - HANG; if (p.vy <= .5) { const l = Math.max(this.ledgeAt(nx, was), this.floorSpan(nx) <= was + .35 ? this.floorSpan(nx) : -Infinity); if (l > feet && was >= l - .35) { p.x = nx; const fly = r.fly; r.fly = 0; this.ground(l); if (fly || a.y < l + 3) this.tether = null; else { r.ext = undefined; r.len = Math.max(1, dist({ x: nx, y: l + HAND }, a)); } return; } }
    if (Math.abs(p.vx) > .3 && this.edge(p.hx, nx, feet)) return; if (this.floorSpan(nx) > feet + .4) { nx = p.hx; p.vx *= -.25; }
    p.hx = nx; p.hy = ny; p.x = nx; p.y = ny - HANG; if (p.y < this.safe.y - 28 && this.floorSpan(p.x) < -99) this.drop();
  }
  /** 渡りの綱が、下から手の届く高さまで、垂れているか */
  midGrab() { const b = this.bridge, p = this.p; if (!this.c.mist || this.c.knot || !b?.P || b.a.sling || p.mode !== 'ground' || this.nearBridge() !== null) return null; const s = clamp((p.x - b.P[0][0]) / (b.P.at(-1)[0] - b.P[0][0]), 0, 1) * b.L, q = this.spanPoint(b, s); if (s <= 1.3 || s >= b.L - 1.3 || q.y < p.y + 1) return null; return { s, up: q.y - p.y - 4.8, ok: q.y - p.y <= 4.8 }; }
  /** 滝の前に張った綱を、ぶら下がって渡る。濡れるほど、深くたわんで遅くなる */
  strand(dir, dt) {
    const p = this.p, b = this.bridge, k = b.soak || 0; dir = p.lock ? 0 : Math.sign(dir); if (dir) p.face = dir;
    p.grip = Math.min(100, p.grip - (p.lock ? -4 : 1.2 + (dir ? 1.2 : 0)) * dt); if (p.grip <= 0) { p.grip = 0; this.toAir(); p.vx = p.vy = 0; this.emit('slip'); return; }
    const A = this.spanPoint(b, Math.max(0, p.bs - .3), 1), B = this.spanPoint(b, Math.min(b.L, p.bs + .3), 1), sl = (B.y - A.y) / .6 * dir, v = dir * 4.8 * (1 - .3 * k) * clamp(1 - sl * .8, .5, 1.3) * this.k.moveSpeed ** .5; p.vx += (v - p.vx) * Math.min(1, dt * 5); p.bs += p.vx * dt; p.walk += Math.abs(p.vx) * dt; p.at = null;
    if (b.a.sling) p.bs = Math.min(p.bs, b.L - 6);
    if (p.bs <= .5 || p.bs >= b.L - .5) { const e = p.bs > 1, l = e ? b.b.landAt : { x: b.a.x + (b.b.x > b.a.x ? -.6 : .6), y: b.a.y - 1.6 }; Object.assign(p, { x: l.x, y: l.y, vx: 0, vy: 0, mode: 'ground' }); this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); if (e) this.emit('over22', { b }); return; }
    const w = this.spanPoint(b, p.bs, 1), l = this.ledgeAt(w.x, p.y + .3); p.hx = w.x; p.hy = w.y; p.x = w.x; p.y = Math.max(w.y - HANG, l); p.skim = l > w.y - HANG - .05;
    if (b.a.sling && b.osc.n >= m3 && Math.sin(b.osc.ph) > .96) this.loose22();
  }
  /** 三人で踏み込む所か */
  get mid22() { const b = this.bridge, p = this.p; return !!b?.a.sling && p.mode === 'bridge' && Math.abs(p.bs - b.L / 2) < 3; }
  /** 沈む時に合わせて踏み込むと、綱が深くたわむ。三度そろうと、雲の上へ跳ね上がる */
  tread() { const o = this.bridge.osc; if (!this.mid22) return this.emit('center22'); if (this.bridge.soak < .7) return this.emit('stiff22'); if (o.n >= m3) return; const c = Math.cos(o.ph); if (this.t - (o.last ?? -9) < this.c.mist.beat * .6) return; if (c < 0) return this.emit('off22'); o.last = this.t; o.n++; o.amp = .5 + o.n * 1.25; this.emit('tread22', { n: o.n }); }
  loose22() { const p = this.p, b = this.bridge, top = this.c.mist.rim + 2.6; this.toAir(); p.vx = 0; p.vy = Math.sqrt(2 * G * (top - p.y)); p.big = 1; this.bridge = null; this.emit('loft22'); }
  // ---- 最初の結び目（第23層） ----
  // 120mの綱を、15mずつの8つの部分（segs）として、編み台で並べ替える。0 が綱の先、7 が手元
  // 支点に掛けるのは先の部分。渡りの綱では、先が向こう岸に掛かるので、手前の杭から s 進んだ所には、先から L−s の部分が当たる
  segAt(d) { return clamp(Math.floor(d / this.c.knot.seg), 0, this.segs.length - 1); }
  matAt(d) { return this.segs[this.segAt(d)]; }
  /** 霧の柱の、いまの場所。b のあるものは、行き来する（半分ずつ、それぞれの場所にいる） */
  fogX(q, t = this.t) { if (q.b === undefined) return q.a; const u = (t % q.period) / q.period, e = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }; return q.a + (q.b - q.a) * (e((u - .40) / .10) - e((u - .90) / .10)); }
  inFog(x, y, t = this.t) { return !!this.c.knot && this.c.knot.fogs.some(q => y > q.y0 && y < q.y1 && Math.abs(x - this.fogX(q, t)) < q.w / 2); }
  /** 大穴の息。g は強さ、warn は前ぶれ、wait は次の息までの秒数 */
  exhale(t = this.t) { const q = this.c.knot?.breath; if (!q) return { g: 0, warn: 0, wait: 99 }; const u = t % q.period, a = q.period - q.dur; return { g: clamp((u - a) / .35, 0, 1) * clamp((q.period - u) / .4, 0, 1), warn: u > a - q.warn && u < a ? 1 : 0, wait: Math.max(0, a - u) }; }
  overPit(x) { const q = this.c.knot?.breath; return !!q && x > q.x0 && x < q.x1; }
  /** 渡りの綱で気をつける所：角と霧。d は綱の先からの距離、ok はいまの並びで合っているか */
  hazards(a) {
    if (a.hz) return a.hz.map(h => ({ ...h, ok: !h.m || this.matAt(h.d) === h.m })); const b = this.spanOf(a), L = b.need - .5, at = x => { let i = 1; while (i < b.P.length - 1 && b.P[i][0] < x) i++; const f = (x - b.P[i - 1][0]) / (b.P[i][0] - b.P[i - 1][0]); return b.S[i - 1] + (b.S[i] - b.S[i - 1]) * f; };
    const x0 = b.P[0][0], x1 = b.P.at(-1)[0]; a.hz = [...b.corners.map(c => ({ k: 'corner', d: c.d, w: 0, m: 'leaf' })), ...this.c.knot.fogs.filter(q => q.a > x0 && q.a < x1).map(q => ({ k: q.b ? 'drift' : 'fog', d: L - at(q.a) + .5, d2: q.b && L - at(q.b) + .5, w: q.w, m: q.b ? null : 'vine', q }))]; return this.hazards(a);
  }
  /** 次に渡る綱。杭の前で一度測ると、角と霧の場所が分かる */
  nextSpan() { return this.bridge?.P ? this.bridge.a : this.anchors.find(a => a.bridgeTo && this.anc[a.bridgeTo].x > this.p.x + 4) || null; }
  /** 編み台で、並べ替えを始める・終える */
  editOn() { if (this.edit) { const n = this.edit.n; this.edit = null; return this.emit('knit23', { n }); } if (!this.nearBench()) return; if (this.bridge) return this.emit('strung20'); this.p.vx = 0; this.edit = { cur: 0, pick: null, n: 0, ix: 0 }; this.emit('edit23'); }
  /** 部分を選ぶ。二つ選ぶと、入れ替わる */
  pickSeg(i) { const e = this.edit; if (!e || i < 0 || i >= this.segs.length) return; e.cur = i; if (e.pick === null) { e.pick = i; return this.emit('pick23'); } const j = e.pick; e.pick = null; if (j === i) return this.emit('pick23'); [this.segs[i], this.segs[j]] = [this.segs[j], this.segs[i]]; e.n++; this.emit('swap23', { i, j }); }
  /** 渡りの綱を、滑車で進む。合わない素材が角に当たれば切れ、霧の中ではすべる。大穴の息が吹く間は、止まってこらえる */
  traverse(dir, dt) {
    const p = this.p, b = this.bridge, q = this.c.knot, s0 = p.bs, d = b.L - p.bs + .5, m = this.matAt(d), fog = this.inFog(p.hx, p.hy), slip = fog && m !== 'vine', g = b.a.great ? this.exhale().g : 0; dir = p.lock ? 0 : Math.sign(dir); if (dir) p.face = dir;
    if (fog && !p.inFog) this.emit('fog23', { slip }); p.inFog = fog; p.slip = slip; if (g > .3 && !p.blow) this.emit('breath23', { held: p.lock }); p.blow = g > .3;
    p.grip = Math.min(100, p.grip - ((p.lock ? slip ? 0 : -9 : 1.1 + (dir ? 1.1 : 0)) + (slip ? q.slip : 0) + (p.lock ? g * 10 : g * 44 / this.k.windResist)) * dt); if (p.grip <= 0) { p.grip = 0; this.toAir(); p.vx = p.vy = 0; this.emit(slip ? 'slip23' : g > .3 ? 'blown23' : 'slip'); return; }
    if (p.hop) { p.hop.t += dt / .4; const u = Math.min(1, p.hop.t); p.bs = p.hop.a + (p.hop.b - p.hop.a) * u; if (u >= 1) p.hop = null; p.vx = 0; }
    else { const v = dir * q.speed * this.k.moveSpeed ** .5 * (slip ? .6 : 1) * (1 - g * .8); p.vx += (v - p.vx) * Math.min(1, dt * 5); let s = p.bs + p.vx * dt; const c = b.corners.find(c => (p.bs <= c.s - .8 && s > c.s - .8) || (p.bs >= c.s + .8 && s < c.s + .8)); if (c) { s = p.bs < c.s ? c.s - .8 : c.s + .8; p.vx = 0; if (p.at !== c) { p.at = c; this.emit('corner20', { c }); } } else if (Math.abs(s - s0) > 1e-4) p.at = null; p.bs = s; p.walk += Math.abs(s - s0); }
    const mv = Math.abs(p.bs - s0); for (const c of b.corners) if (c.bare && Math.abs(p.bs - c.s) < 12 && mv && this.chafe(mv / 12, q.wear[this.who])) return;
    if (p.bs <= .5 || p.bs >= b.L - .5) { const e = p.bs > 1, l = e ? b.b.landAt : { x: b.a.x - .6, y: b.a.y - 1.6 }; Object.assign(p, { x: l.x, y: l.y, vx: 0, vy: 0, mode: 'ground', at: null, hop: null, inFog: false, slip: false }); this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); if (e) this.emit('over23', { b }); return; }
    const w = this.spanPoint(b, p.bs, 1); p.hx = w.x; p.hy = w.y; p.x = w.x; p.y = w.y - HANG;
  }
  /** 三つの石のそばか */
  nearSeat() { const q = this.c.knot, p = this.p; return !!q && !this.done && !this.plait && p.mode === 'ground' && Math.abs(p.x - q.seat[0]) < 2.2 && Math.abs(p.y - q.seat[1]) < .6; }
  /** 石に座って、編みかけの綱の続きを編む。最後までは編まない */
  lastBraid() { this.letGoFree(); this.p.vx = 0; this.act = null; this.plait = { t: 0, last: -9, gap: .5, neat: 0, miss: 0, ix: 0, end: 0, need: this.c.knot.strokes, done: 0, last23: 1 }; }
  lastStrand(side) { const q = this.plait, gap = q.t - q.last; q.even = q.last > -1 && Math.abs(gap - q.gap) < .16; q.gap = q.last > -1 ? gap : .5; q.last = q.t; q.neat = q.even ? q.neat + 1 : 0; q.done++; this.emit('strand', { n: q.done, side, neat: q.neat }); if (q.done >= q.need) { q.end = 1.6; this.emit('stop23'); } }
  // ---- 冬の大刃（第19層） ----
  // 3人は一本の綱でつながっている。刃の上で風が吹くと、動いている人はよろめき、飛ばされる。
  // 2人が岩に綱を回して止まっていれば（belay）、落ちても綱が受け止める。止める人がいない3人いっしょの時は、立ち止まっていても飛ばされる。
  // 繰り出した綱が岩の角（edges）を越えていると、動くたびに擦り減る。落ちた時も、ざらつく支点で振れた時も減る。減った分は、風の来ない所で編み直せる
  bladeGust(t = this.t) { const q = this.c.blade, u = (t % q.periodSec) / q.periodSec, a = 1 - q.duty; return { g: clamp((u - a) / .05, 0, 1) * clamp((1 - u) / .04, 0, 1), warn: u > a - .15 && u < .97 ? 1 : 0, wait: Math.max(0, (a - u) * q.periodSec) }; }
  bladeWind(x) { const q = this.c.blade; if (q.calm.some(c => x > c[0] && x < c[1])) return { x: 0, y: 0, g: 0, warn: 0, z: null }; const { g, warn } = this.bladeGust(); return { x: this.p.mode === 'swing' ? .42 * g : 0, y: 0, g, warn, z: { dir: [1, 0] } }; }
  onBlade(p = this.p) { const q = this.c.blade; return !!q && (p.mode === 'ladder' || ((p.mode === 'ground' || p.mode === 'air') && q.zones.some(z => p.x > z[0] && p.x < z[1]))); }
  rub(m) { if (!(m > 0)) return; const was = this.worn; this.worn = Math.min(40, was + m); this.rubT = .35; this.total = this.full(); if (Math.floor(was / 2) < Math.floor(this.worn / 2)) this.emit('worn', { m: this.worn }); }
  bollardAt() { const b = this.c.blade, p = this.p; return b && p.mode === 'ground' ? b.bollards.find(q => Math.abs(q.at[0] - p.x) < 1.9 && Math.abs(q.at[1] - p.y) < .6) || null : null; }
  /** 岩の角の前でできること：belay 2人が綱を回して止まる／undo 解く／call 2人を呼ぶ */
  belayJob() {
    if (!this.c.blade || this.p.mode !== 'ground' || this.tether || this.cast || this.act || this.plait || this.coming || this.done) return null; const b = this.bollardAt(); if (!b) return null;
    if (!this.belay) return this.crew.length === 3 ? { k: 'belay', b } : null; return this.belay.id === b.id ? { k: 'undo', b } : { k: 'call', b };
  }
  belayOn() {
    const j = this.belayJob(), p = this.p; if (!j) return; p.vx = 0;
    if (j.k === 'belay') { const ids = this.crew.filter(i => i !== this.who), x = j.b.at[0], y = j.b.at[1]; this.mates.push({ ids, p: { ...p, x, y, hx: x, hy: y + HAND, vx: 0, vy: 0, face: 1 }, safe: { ...this.safe, x, y }, near: true }); this.crew = [this.who]; this.belay = { id: j.b.id, x, y, pts: [[x, y, 'ground', 0]], len: 1 }; this.act = { k: 'look', t: .35 }; return this.emit('belay', { ids }); }
    if (j.k === 'undo') { const m = this.mates[0]; this.mates = []; this.crew = [this.who, ...m.ids]; this.belay = null; return this.emit('unbelay'); }
    this.coming = { s: 0, pts: [...this.belay.pts, [p.x, p.y, 'ground', this.belay.len - 1]], L: this.belay.len - 1 }; this.emit('call19');
  }
  /** 繰り出した綱。通った道をたどって延び、戻れば縮む */
  payout(dt) {
    const B = this.belay, p = this.p; this.rubT = Math.max(0, this.rubT - dt); if (!this.c.blade) return; if (p.mode !== 'air') p.top = p.y; else p.top = Math.max(p.top ?? p.y, p.y);
    if (!B) return;
    if (this.coming) { const q = this.coming, m = this.mates[0]; q.s += 8.5 * dt; const to = q.L - .9; let i = 1; while (i < q.pts.length - 1 && q.pts[i][3] < q.s) i++; const a = q.pts[i - 1], b = q.pts[i] || a, f = clamp((q.s - a[3]) / Math.max(.01, b[3] - a[3]), 0, 1), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; if (m) { m.p.face = Math.sign(x - m.p.x) || m.p.face; m.p.vx = (x - m.p.x) / dt; m.p.x = m.p.hx = x; m.p.y = y; m.p.hy = y + HAND; m.p.walk = (m.p.walk || 0) + 8.5 * dt; m.p.mode = b[2] === 'ground' ? 'ground' : b[2] === 'ladder' ? 'ladder' : 'air'; } B.len = Math.max(1, q.L - q.s + 1); if (q.s >= to) { this.mates = []; this.crew = [this.who, ...m.ids]; this.belay = this.coming = null; this.safe = { x: p.x, y: p.y, s: this.s, f: this.flank }; this.emit('join19'); } return; }
    if (p.mode === 'fall' || p.mode === 'caught') return; const P = B.pts; while (P.length > 1 && Math.hypot(P.at(-2)[0] - p.x, P.at(-2)[1] - p.y) < 1.05) P.pop(); let l = P.at(-1), d = Math.hypot(l[0] - p.x, l[1] - p.y); if (d > 1) { P.push([p.x, p.y, p.mode, l[3] + d]); l = P.at(-1); d = 0; } if (p.mode === 'ground') B.last = { x: p.x, y: p.y };
    const was = B.len; B.len = l[3] + d + 1; const e = this.c.blade.edges.find(e => B.x < e[0] && p.x > e[0] && B.y < e[1] + 1); this.edgeOn = e || null; if (e) this.rub(Math.min(.4, Math.abs(B.len - was)) * e[2]);
  }
  /** 風によろめく。動いていると早く、止まっていれば（受け止める人がいれば）持ちこたえる */
  buffet(dt) {
    if (!this.c.blade) return; const p = this.p, on = this.onBlade() && !this.coming && !this.act, g = this.bladeGust().g, was = this.sway19; const move = p.mode === 'air' || Math.abs(p.vx) > .9 || (p.mode === 'ladder' && p.cv);
    const v = on && g > .5 ? (move ? 1 / .55 : this.belay ? -1.6 : 1 / 1.3) : -1.6; this.sway19 = clamp(was + v * (v > 0 ? g / this.k.windResist : 1) * dt, 0, 1); if (was < .35 && this.sway19 >= .35) this.emit('teeter', { move });
    if (this.sway19 >= 1) { this.sway19 = 0; this.emit('blown19', { held: !!this.belay }); this.drop(); }
  }
  /** 落ちた人を、綱が受け止める */
  catchFall() { const p = this.p, l = p.mode === 'ladder' || p.lad ? { x: p.x, y: p.y, lad: p.lad } : this.belay.last || this.belay, h = this.heft(this.mates.flatMap(m => m.ids)), m = h > 4 ? 1.2 : h > 3 ? 1.8 : 2.4; const P = this.belay.pts; while (P.length > 1 && (P.at(-1)[1] < l.y - 1 || Math.hypot(P.at(-1)[0] - l.x, P.at(-1)[1] - l.y) > 2.5)) P.pop(); this.belay.len = P.at(-1)[3] + Math.hypot(P.at(-1)[0] - l.x, P.at(-1)[1] - l.y) + 1; this.tether = null; this.cast = null; this.act = null; this.saves++; Object.assign(p, { mode: 'caught', c: l, cd: 4, vx: 0, vy: 0, x: l.x, hx: l.x, lad: null }); this.rub(m); this.emit('caught', { m }); }
  /** 刃の上だけの動き：受け止められてぶら下がる／鉄ばしご。引き受けたら true */
  knife(iy, dt, inp) {
    const p = this.p, c = this.c; if (!c.blade) return false; if (this.coming) { p.vx = 0; return true; }
    if (p.mode === 'caught') { p.cd -= (this.heft(this.mates.flatMap(m => m.ids)) * .26 + (iy > 0 ? 2.4 : 0)) * dt; p.y = p.c.y - Math.max(0, p.cd); p.hx = p.x; p.hy = p.y + HAND; if (p.cd <= 0) { p.y = p.c.y; if (p.c.lad) { p.mode = 'ladder'; p.lad = p.c.lad; } else { p.mode = 'ground'; this.act = { k: 'mantle', t: .3 }; } this.emit('back19'); } return true; }
    if (p.mode === 'ladder') { const l = p.lad, [a, b] = l.gap; let v = inp.lock ? 0 : iy * 2.4; if (p.hop) { p.hop.t += dt / .42; const u = Math.min(1, p.hop.t); p.y = p.hop.a + (p.hop.b - p.hop.a) * (1 - (1 - u) ** 2); if (u >= 1) p.hop = null; v = 0; p.cv = 1; } else { let y = p.y + v * dt; if (v > 0 && p.y <= a && y > a) { y = a; v = 0; if (!p.rung) this.emit('rung19'); p.rung = 1; } else if (v < 0 && p.y >= b && y < b) { p.hop = { t: 0, a: b, b: a }; y = b; } else if (Math.abs(p.y - a) > .1) p.rung = 0; p.y = y; p.cv = v; p.walk += Math.abs(v) * dt; }
      p.vx = 0; p.x = p.hx = l.x; p.hy = p.y + HAND; if (p.y >= l.y1) { Object.assign(p, { x: l.x + 1.4, y: l.y1, mode: 'ground', lad: null, cv: 0, face: 1 }); this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); } else if (p.y <= l.y0) Object.assign(p, { y: l.y0, mode: 'ground', lad: null, cv: 0 }); return true; }
    if (p.mode === 'ground' && iy && !this.tether && !this.cast) { const l = c.ladders.find(l => iy > 0 ? Math.abs(p.x - l.x) < 1 && Math.abs(p.y - l.y0) < .5 : p.x > l.x && p.x < l.x + 2 && p.y === l.y1); if (l) { if (this.crew.length > 1) { if (this.t - (this.creakT ?? -9) > 2.5) { this.creakT = this.t; this.emit('creak19'); } return false; } Object.assign(p, { mode: 'ladder', lad: l, x: l.x, vx: 0, y: iy > 0 ? p.y + .02 : l.y1 - .05, rung: 0, hop: null }); this.emit('ladder19'); return true; } }
    return false;
  }
  /** 綱を二重に掛けて下りる所 */
  absSpot() { const q = this.c.abseil, p = this.p; return q && p.mode === 'ground' && !this.act && !this.cast && !this.done && Math.abs(q.at[0] - p.x) < 2.2 && Math.abs(q.at[1] - p.y) < .6 ? { q, crew: this.crew.length === 3, ok: this.crew.length === 3 && this.inHand + (this.tether?.len || 0) >= q.cost, short: Math.max(0, q.cost - this.inHand - (this.tether?.len || 0)) } : null; }
  abseil() { const j = this.absSpot(); if (!j) return; if (!j.crew) return this.emit('three19'); if (!j.ok) return this.emit('short', { need: j.short, abseil: 1 }); const p = this.p, a = this.anc[j.q.ring]; this.left = []; this.tether = { anchor: a, len: 2.4, dbl: j.q.cost }; Object.assign(p, { mode: 'swing', hx: a.x, hy: a.y - 2.4, vx: 0, vy: 0, face: 1 }); p.x = p.hx; p.y = p.hy - HANG; this.emit('abseil'); }
  // ---- 崩れるガレ場（第18層） ----
  /** いま乗っている、ガレ場の石 */
  screeAt(p = this.p) { return p.mode === 'ground' ? this.c.terrain.ledges.find(l => l.scree && l.y === p.y && p.x > l.x0 - HALF && p.x < l.x1 + HALF && this.ledgeOn(l)) || null : null; }
  /** 綱が張ってあって、落ち着いている石か */
  calmed(l) { return this.fix.has(l.scree); }
  /** 石にかかる重さで、ずり落ちる。落ちた跡には、しばらくすると上から次の石が下りてくる */
  crumble(dt, land = 0) {
    const c = this.c, p = this.p; if (!c.screes) return; const on = this.screeAt();
    if (!land) for (const [l, q] of this.crack) if (q.off > 0) q.off -= dt; else if (l !== on) q.v = Math.max(0, q.v - .6 * dt);
    if (on && !this.calmed(on)) { const over = this.heft(this.crew) > on.hold, q = this.crack.get(on) || this.crack.set(on, { v: 0, off: 0 }).get(on), was = q.v; if (over || !on.old) q.v += land ? (over ? 1 : .10) : (over ? 3.2 : .48) * dt; if (was < .45 && q.v >= .45) this.emit('shift', { l: on, over }); if (q.v >= 1) { q.v = 0; q.off = 3.4; this.emit('crumble', { l: on, over }); } }
    if (p.mode === 'air' && p.vy < 0) { const s = c.screes.find(s => p.x > s[0] - .2 && p.x < s[1] + .2); if (s && p.y < s[2] + (s[3] - s[2]) * clamp((p.x - s[0]) / (s[1] - s[0]), 0, 1) - 2.2) { this.emit('slidedown'); this.drop(); } }
  }
  /** 2人をここに残して、ひとりで先へ行けるか */
  canSolo() { return !!this.c.screes && this.crew.length > 1 && this.p.mode === 'ground' && !this.tether && !this.cast && !this.act && !this.plait && !this.done && !this.screeAt() && this.surf(this.p.x, this.p.y) === this.p.y; }
  solo() { if (!this.canSolo()) return; const p = this.p, ids = this.crew.filter(i => i !== this.who); this.mates.push({ ids, p: { ...p, vx: 0, vy: 0 }, safe: { ...this.safe, x: p.x, y: p.y }, near: true }); this.crew = [this.who]; this.act = { k: 'look', t: .3 }; p.vx = 0; this.emit('solo', { ids }); }
  /** 綱を張る杭の前か。張るには、反対側の杭に仲間がいること */
  lineSpot() {
    const p = this.p; if (!this.c.lines || p.mode !== 'ground' || this.act || this.cast || this.done) return null; const at = (q, x, y, r) => Math.abs(q[0] - x) < r && Math.abs(q[1] - y) < .6;
    for (const l of this.c.lines) { const e = at(l.a, p.x, p.y, 1.9) ? 'a' : at(l.b, p.x, p.y, 1.9) ? 'b' : null; if (!e) continue; if (this.fix.has(l.id)) return { l, e, on: 1 }; const o = l[e === 'a' ? 'b' : 'a'], mate = this.mates.find(m => m.p.mode === 'ground' && at(o, m.p.x, m.p.y, 4)); return { l, e, mate, ok: !!mate && l.cost <= this.inHand + (this.tether?.len || 0), short: Math.max(0, l.cost - this.inHand - (this.tether?.len || 0)) }; } return null;
  }
  stretch() { const q = this.lineSpot(); if (!q || q.on) return; if (!q.mate) return this.emit('nomate', { l: q.l }); if (!q.ok) return this.emit('short', { need: q.short, line: q.l }); this.tether = null; this.fix.add(q.l.id); for (const [s, k] of this.crack) if (s.scree === q.l.id) { k.v = 0; k.off = Math.min(k.off, .3); } this.act = { k: 'recall', t: .5 }; this.p.vx = 0; this.emit('stretch', { l: q.l }); }
  // ---- 尾根の手前と奥（第17層） ----
  /** 同じ物が、いまいる側にあるか */
  here(o) { return !o.flank || o.flank === this.flank; }
  /** 尾根をまたいで、反対側へ移れるか */
  canCross() { const p = this.p; if (!this.cellsF || p.mode !== 'ground' || this.tether || this.cast || this.act || this.plait || this.done) return false; const C = this.cellsF[-this.flank], at = x => C[Math.floor(x - this.x0)] ?? -Infinity; return at(p.x - HALF - .15) === p.y && at(p.x + HALF + .15) === p.y; }
  astride() { if (!this.canCross()) return; this.setFlank(-this.flank); this.p.vx = 0; this.sel = null; this.act = { k: 'over', t: .42 }; this.emit('over', { flank: this.flank }); }
  setFlank(s) { if (!this.cellsF) return; this.flank = s; this.cells = this.cellsF[s]; }
  /** その側に、いま吹いている風 0〜1。半周期ごとに、手前と奥が入れ替わる */
  crestGust(s) { const u = ((this.t / this.c.ridge.periodSec) + (s > 0 ? 0 : .5)) % 1; return { g: clamp((u - .03) / .04, 0, 1) * clamp((.47 - u) / .04, 0, 1), warn: clamp((u - .87) / .06, 0, 1) || (u < .44 ? 1 : 0), left: u < .47 ? (.47 - u) * this.c.ridge.periodSec : 0 }; }
  crestWind(x) {
    const q = this.c.ridge, z = this.zR ||= { dir: [1, 0] }; if (q.calm.some(c => x >= c[0] && x < c[1])) return { x: 0, y: 0, g: 0, warn: 0, z: null };
    if (this.p.mode === 'bridge') { const a = this.crestGust(1), b = this.crestGust(-1); return { x: (a.g - b.g) * q.strength, y: 0, g: Math.max(a.g, b.g), warn: 1, z }; }   // 峰と峰のあいだには、陰が無い
    const { g, warn } = this.crestGust(this.flank); return { x: this.flank * q.strength * g, y: 0, g, warn, z };
  }
  /** 張った綱を、滑車で滑る。追い風で速く、向かい風で遅い */
  glide(dir, dt) {
    const p = this.p, b = this.bridge, w = this.windAt(p.hx, p.hy), tail = Math.max(0, w.x), head = Math.max(0, -w.x); b.v = b.v || 0;
    p.grip -= (3.2 + (p.lock ? 1 : 0) + head * 5 / this.k.windResist) * dt; if (p.grip <= 0) { p.grip = 0; this.toAir(); p.vx = b.v; p.vy = 0; b.v = 0; this.emit('slip'); return; }
    b.v = Math.max(0, b.v + (3.4 + tail * 2.2 - head * 1.9 / this.k.windResist + (dir > 0 && b.v < 3 ? 2 : 0) - (dir < 0 ? 4 : 0) - b.v * .40) * dt); if (p.lock) b.v *= Math.exp(-3 * dt);
    p.bt += b.v * dt / b.len; p.vx = b.v; p.face = 1; if (p.bt >= .985) { const l = b.b.landAt; b.v = 0; p.x = l.x; p.y = l.y; p.vx = p.vy = 0; p.mode = 'ground'; this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); this.emit('slid'); return; }
    const q = this.bridgePoint(p.bt); p.hx = q.x; p.hy = q.y; p.x = q.x; p.y = q.y - HANG;
  }
  // ---- 水鏡（第16層） ----
  filled(r) { return !r.needs || (this.open.has(r.needs) && this.fillT >= 2.6); }
  /** 目の高さから見て、その物が水面のどこに映るか */
  castsAt(o, p = this.p) { const [gx, gy] = o.glint || [o.x, o.y], h = gy - p.y + .3; return h > 3 && Math.abs(gx - p.x) < 14 ? p.x + (gx - p.x) * 1.9 / (1.9 + h) : null; }
  /** 立ち止まると水が静まり、岩の裏の物が映る。歩くか、風が吹くと、乱れて消える */
  still(dt) {
    const W = this.c.water, p = this.p; if (!W) return; if (this.c.sluice && this.open.has(this.c.sluice.id)) this.fillT += dt; const rest = p.mode === 'ground' && Math.abs(p.vx) < .3 && !this.cast, r = p.mode === 'ground' && W.find(r => r.y === p.y && this.filled(r) && p.x > r.x0 - 5 && p.x < r.x1 + 5);
    this.calm = clamp(this.calm + (rest && this.windAt(p.x, p.y + 1).g < .12 ? dt / 1.2 : -dt / .3), 0, 1); this.glint = null; if (!r) return;
    const gap = o => Math.abs((o.glint?.[0] ?? o.x) - p.x); for (const o of [...this.anchors, ...this.records].filter(o => o.hidden === 'mirror' && this.isHidden(o)).sort((a, b) => gap(a) - gap(b))) { const x = this.castsAt(o); if (x !== null && x > r.x0 && x < r.x1) { this.glint = { o, x, y: r.y }; if (this.calm >= 1) { this.shown.add(o.id); this.calm = 0; this.emit('reflect', { o, x, y: r.y }); } break; } }
  }
  // ---- 根の表と裏（第11層） ----
  // 裏側では、世界を180度回した座標で同じ計算をする。s は 1 が表、-1 が裏。世界の座標 = s × 手元の座標
  sides() {
    const c = this.c = { ...this.c, terrain: { ...this.c.terrain } }, top = c.terrain.ledges, bare = this.cells.map(() => null);
    const dn = top.filter(l => l.t).map(l => ({ x0: -l.x1, x1: -l.x0, y: l.t - l.y, root: l })); for (const l of top) if (l.t) l.root = l;
    const turn = o => ({ ...o, x: -o.x, y: -o.y }), W = this.winds.map(z => ({ ...z, dir: [-z.dir[0], -z.dir[1]], x0: -z.x1, x1: -z.x0, y0: -z.y1, y1: -z.y0 }));
    for (const a of [...this.anchors, ...this.records]) { a.wx = a.x; a.wy = a.y; }
    this.F = { 1: { ledges: top, cells: this.cells, x0: this.x0, x1: this.x1, winds: this.winds, exit: this.exit }, [-1]: { ledges: dn, cells: bare, x0: -this.x1, x1: -this.x0, winds: W, exit: turn(this.exit) } };
    this.rings = c.rings.map(([x, y]) => ({ wx: x, wy: y, x, y }));
  }
  /** 見る側を切り替える（人の位置は変えない） */
  frame(s) { this.s = s; const f = this.F[s]; this.c.terrain.ledges = f.ledges; this.cells = f.cells; this.x0 = f.x0; this.x1 = f.x1; this.winds = f.winds; this.exit = f.exit; for (const a of [...this.anchors, ...this.records, ...this.rings]) { a.x = a.wx * s; a.y = a.wy * s; } }
  /** 世界で見た、足もとの高さと横の位置 */
  get wy() { return this.p.y * this.s; }
  get wx() { return this.p.x * this.s; }
  /** 最後の足場の高さを、いまの側の座標で */
  get safeY() { return this.safe.y * (this.safe.s || 1) * this.s; }
  /** 裏返る。x, y は新しい側での足の位置 */
  over(x, y, how) { const p = this.p, from = { x: p.x, y: p.y }; this.letGoFree(); this.frame(-this.s); p.x = x; p.y = y; p.hx = x; p.hy = y + HAND; p.face = how === 'end' ? p.face : -p.face; this.sel = null; this.flip = { from, to: { x, y }, how, d: how === 'end' ? p.face : Math.sign(p.vx) || p.face }; this.emit('turn', { how }); }
  /** 根の端で、反対側へ回り込めるか */
  nearEnd() { const p = this.p; if (!this.F || p.mode !== 'ground' || this.done || this.act || this.cast) return null; const l = this.c.terrain.ledges.find(l => l.root && l.y === p.y && p.x > l.x0 - HALF && p.x < l.x1 + HALF); if (!l) return null; const d = p.x > (l.x0 + l.x1) / 2 ? 1 : -1, e = d > 0 ? l.x1 : l.x0; return Math.abs(p.x - e) < 1.9 ? { l, e, d } : null; }
  round() { const q = this.nearEnd(); if (!q) return; const r = q.l.root; this.p.vx = 0; this.p.face = q.d; this.over(-(q.e - q.d * .9), this.s > 0 ? r.t - r.y : r.y, 'end'); this.p.vy = 0; this.safe = { x: this.p.x, y: this.p.y, s: this.s }; this.act = { k: 'turn', t: .8 }; }
  /** 結びの輪：宙でくぐると、落ちる向きが入れ替わる。次に足がつくまで、同じ輪は効かない */
  hoop(ix) {
    const p = this.p; if (!this.rings || p.mode !== 'air') return ix; const r = this.rings.find(r => r !== p.hoop && Math.hypot(p.x - r.x, p.y + 1 - r.y) < 2);
    if (r) { const v = [p.vx, p.vy]; this.over(-p.x, -p.y - 2, 'ring'); p.vx = -v[0]; p.vy = -v[1]; p.hoop = r; p.keep = ix; }
    if (p.keep && ix !== p.keep) p.keep = 0; return p.keep ? -ix : ix;   // 倒したままなら、勢いの向きへ進み続ける
  }
  /** 糸を返せる場所か */
  /** 糸を返すには、3人そろっていること */
  get apart() { return !!this.sets && this.mates.length > 0; }
  nearGive() { const g = this.c.give, p = this.p; return !!g && !this.c.weft && !this.given && !this.apart && this.s > 0 && p.mode === 'ground' && Math.abs(p.x - g.at[0]) < 1.8 && Math.abs(p.y - g.at[1]) < .6; }
  giveThread() { if (!this.nearGive()) return; const p = this.p; this.letGoFree(); this.left = []; this.given = true; this.givenT = 0; this.total = this.full(); this.act = { k: 'look', t: 1.2 }; p.vx = 0; this.emit('give', { g: this.c.give }); }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  floorAt(x) { const r = this.c.terrain.ramps?.find(r => x >= r[0] && x < r[1]); if (r) return r[2] + (r[3] - r[2]) * (x - r[0]) / (r[1] - r[0]); const i = Math.floor(x - this.x0); return i < 0 || i >= this.cells.length ? 99 : this.cells[i] ?? -Infinity; }
  /** 体の幅で見た、足元のいちばん高い床 */
  floorSpan(x) { return Math.max(this.solidAt(x - HALF), this.solidAt(x + HALF)); }
  /** 地形に、まだ下りていない跳ね橋を足した高さ */
  solidAt(x) { const f = this.floorAt(x), g = this.c.gates?.find(g => x >= g.from && x < g.to && !this.open.has(g.id)); return g ? f + g.height : f; }
  /** その足場が、いま乗れる状態か */
  ledgeOn(l) { if (l.shed !== undefined) return this.out(l) > .15; if (l.thread) return this.given && this.givenT > 1.4; if (l.band) return (l.band === 'all' ? this.rootT > 1 : this.band[l.band].k > .6); if (l.frail || l.scree) return !(this.crack.get(l)?.off > 0); if (l.hold) return (this.held[l.hold] || 0) > .6; if (l.past && this.placed.has('shadow_lens')) return true; if (l.past || l.now) { const k = this.lensNear(l) ? this.lens.k : 0; return l.past ? k > .15 : k < .85; } return l.ring ? this.ringOut(l) > .6 : !l.gate || this.open.has(l.gate); }
  /** いま乗っている霜の枝 */
  frailAt(p = this.p) { return p.mode === 'ground' ? this.c.terrain.ledges?.find(l => l.frail && l.y === p.y && p.x > l.x0 - HALF && p.x < l.x1 + HALF) : null; }
  strain(l, d) { if (!l) return; const q = this.crack.get(l) || this.crack.set(l, { v: 0, off: 0 }).get(l), was = q.v; if (q.off > 0) return; q.v = clamp(q.v + d, 0, 1); if (was < .5 && q.v >= .5) this.emit('frost', { l }); if (q.v >= 1) { q.v = 0; q.off = 4.5; this.emit('snap', { l }); } }
  /** 霜の枝：動いた分だけひびが入り、止まると結び直す。待つ人の枝：誰かが立ち止まっている間だけ持ち上がる */
  frosty(dt) {
    const c = this.c, p = this.p; if (!c.seats) return; const on = this.frailAt(), v = Math.abs(p.vx);
    for (const [l, q] of this.crack) if (q.off > 0) q.off -= dt; else if (l !== on) q.v = Math.max(0, q.v - .25 * dt);
    if (on) this.strain(on, v > .5 ? 1.25 * v / 5.2 * this.k.weight * dt : -.5 * dt);
    const who = [p, this.split === 1 && this.other.p]; for (const s of c.seats) { const sit = who.some(q => q && q.mode === 'ground' && q.y === s.y && q.x > s.x0 - .3 && q.x < s.x1 + .3 && Math.abs(q.vx) < .8), h = this.held[s.id] || 0, to = clamp(h + (sit ? dt / .7 : -dt / .9), 0, 1); if (sit && h < .6 && to >= .6) this.emit('lift', { s }); this.held[s.id] = to; }
  }
  // ---- 遺物を返す、拍を合わせる（第10層） ----
  nearStand() { const p = this.p; return this.c.stands && p.mode === 'ground' && !this.sync && !this.done ? this.c.stands.find(s => Math.abs(s.at[0] - p.x) < 1.7 && Math.abs(s.at[1] - p.y) < .6) || null : null; }
  /** 台の前でできること：place 返す／take 持ち直す／wait 控えはまだ置けない */
  standJob() { const s = this.nearStand(); if (!s) return null; if (s.id === 'notes') return { s, k: this.c.stands.every(q => q === s || this.placed.has(q.id)) ? 'place' : 'wait' }; return this.placed.has(s.id) ? { s, k: 'take' } : this.relics.has(s.id) ? { s, k: 'place' } : null; }
  giveBack() {
    const j = this.standJob(); if (!j) return; if (j.k === 'wait') return this.emit('notyet'); const { s } = j, p = this.p; this.act = { k: 'look', t: .8 }; p.vx = 0; this.letGoFree();
    if (j.k === 'take') { this.placed.delete(s.id); this.relics.add(s.id); return this.emit('take', { s }); }
    this.lower('hand'); this.placed.add(s.id); this.relics.delete(s.id); if (s.id === 'echo_piton') this.echo = { x: s.at[0], y: s.at[1] + 1, r: 0, max: 60, hits: 0 }; if (s.id === 'notes') this.sync = { n: 0, last: -1 }; this.emit('place', { s });
  }
  /** 地底の拍。at は、いちばん近い拍とのずれ（秒）、i はその番号 */
  beatNow() { const T = this.c.beatSec, i = Math.round(this.t / T); return { i, at: this.t - i * T }; }
  beat() { if (!this.sync || this.done || this.p.mode !== 'ground') return; const q = this.beatNow(), s = this.sync; if (Math.abs(q.at) > .5) return this.emit('offbeat', { late: q.at > 0 }); if (q.i === s.last) return; s.last = q.i; s.n++; this.emit('beat', { n: s.n }); if (s.n >= this.c.stands.length) { this.done = true; this.p.vx = 0; for (const r of this.records) if (r.hidden === 'sync') { this.shown.add(r.id); if (!this.found.includes(r.id)) this.found.push(r.id); } this.emit('sync'); } }
  // ---- 帯を継ぐ（第9層） ----
  /** 幹の息。1 がいちばん膨らんだ時 */
  swell(t = this.t) { const T = this.c.breathSec; return T ? .5 - .5 * Math.cos((t % T) / T * Math.PI * 2) : 0; }
  get roomy() { return this.swell() > .5; }
  /** 運んでいる綱の、いまの長さ */
  get lineLen() { const l = this.line; return l ? dist({ x: l.b[l.e][0], y: l.b[l.e][1] + 1.6 }, this.hand) : 0; }
  /** 結び目の前で、いまできること */
  tieSpot() {
    const c = this.c, p = this.p; if (!c.bands || this.rooted || p.mode !== 'ground' || this.done) return null; const near = q => Math.abs(q[0] - p.x) < 1.8 && Math.abs(q[1] - p.y) < .6, L = this.line, free = this.inHand + (this.tether?.len || 0);
    for (const b of c.bands) { const s = this.band[b.id], e = near(b.a) ? 'a' : near(b.b) ? 'b' : null; if (!s.done && !s.on) { if (!e || (L?.b === b && L.e === e)) continue; const at = b[e]; return L?.b === b ? { kind: 'join', b, e, at, need: b.cost, short: b.cost - free - this.lineLen } : { kind: 'start', b, e, at, need: b.cost, short: b.cost - free - this.lineLen }; }
      const at = e ? b[e] : b.tails.find(near); if (at) return s.on ? { kind: 'loosen', b, at, need: b.cost, short: 0 } : { kind: 'tighten', b, at, need: b.cost, short: b.cost - free - this.lineLen }; }
    return null;
  }
  tie() {
    const q = this.tieSpot(); if (!q) return; const s = this.band[q.b.id], p = this.p, L = this.line; if (q.kind !== 'start' && q.kind !== 'loosen' && q.short > .001) return this.emit('lack', { b: q.b, need: q.short });
    this.act = { k: 'look', t: .5 }; p.vx = 0;
    if (q.kind === 'start') { this.line = { b: q.b, e: q.e }; return this.emit('tieA', { b: q.b }); }
    if (q.kind === 'loosen') { s.on = s.tight = s.fresh = false; return this.emit('loosen', { b: q.b }); }
    this.letGoFree(); if (q.kind === 'join') { this.line = null; s.fresh = true; s.from = L.e; s.done = true; } s.on = true; s.tight = !this.roomy; this.emit('tie', { b: q.b, tight: s.tight });
  }
  letGoFree() { if (this.tether) this.letGo(); }
  /** 帯の張り。縮んだ時に結んだ所は、次に幹が膨らむと弾ける。三色そろうと、幹が根づく */
  weave(dt) {
    const c = this.c, p = this.p; if (!c.bands) return; const w = this.swell(), up = this.swell(this.t + .02) > w; let all = true;
    for (const b of c.bands) { const s = this.band[b.id]; if (s.on && up && w > .55) { if (s.tight) { s.on = s.tight = false; if (s.fresh) { s.done = false; const e = s.from === 'a' ? b.b : b.a; if (!this.line && Math.hypot(p.x - e[0], p.y - e[1]) < 14) this.line = { b, e: s.from }; } s.fresh = false; this.emit('burst', { b, kept: this.line?.b === b }); } else s.fresh = false; }
      s.k = clamp(s.k + ((s.on || this.rooted) ? dt : -dt) / .8, 0, 1); if (!s.on || s.tight || s.k < 1) all = false; }
    if (this.line && this.inHand < -.05) { const b = this.line.b; this.line = null; this.emit('taut', { b }); }
    const g = c.great; if (!this.rooted && all && p.mode === 'ground' && p.y === g[2] && p.x > g[0] && p.x < g[1]) { this.rootT += dt; if (this.rootT > 1.8) { this.rooted = true; this.line = null; this.emit('root'); } } else if (!this.rooted) this.rootT = 0; if (this.rooted) this.rootT = Math.max(1.1, this.rootT);
  }
  /** 鏡を持つ人。二手の間は、上の組が持つ */
  get lensMan() { return this.split === 1 && this.team === 'low' ? this.other.p : this.p; }
  get lensMine() { return !(this.split === 1 && this.team === 'low'); }
  lensNear(l) { const p = this.lensMan; return Math.hypot(clamp(p.x, l.x0, l.x1) - p.x, l.y - p.y) < this.c.lens.reach; }
  get canLens() { return !!this.c.lens && this.relics.has('shadow_lens') && this.lensMine && (this.p.mode === 'ground' || this.p.mode === 'air') && !this.cast && !this.done; }
  lower(why) { if (this.lens.on) { this.lens.on = false; this.emit('lens', { on: false, why }); } }
  /** 鏡。映りは0.45秒かけて入れ替わり、その間は昔の足場も今の枝も踏める。息で曇ると下ろす */
  mirror(dt) {
    const q = this.c.lens, m = this.lens, p = this.p; if (!q) return; const mine = this.lensMine;
    if (mine && (p.mode === 'swing' || p.mode === 'fall' || p.sail || this.cast)) this.lower('hands');
    if (m.on && mine) { m.fog += 100 / (q.sec * this.k.windResist ** .9) * (p.breath < 40 ? 1.4 : 1) * dt; if (m.fog >= 100) { m.fog = 100; this.lower('fog'); } } else m.fog = Math.max(0, m.fog - 45 * dt);
    m.k = clamp(m.k + (m.on ? dt : -dt) / .45, 0, 1);
    if (m.on && m.k > .5) for (const r of this.records) if (r.hidden === 'lens' && this.isHidden(r) && dist(r, this.lensMan) < 14) { this.shown.add(r.id); this.emit('reply', { o: r, lens: 1 }); }
  }
  /** 待っている人の足場が消えたら、最後のしっかりした足場へ戻す */
  minder() {
    const o = this.split === 1 && this.other; if (o && this.surf(o.p.x, o.p.y) < o.p.y - .05) { Object.assign(o.p, { x: o.safe.x, y: o.safe.y, vx: 0, vy: 0, mode: 'ground' }); this.emit('farfall', { id: o.who }); }
  }
  /** 響き棚が、どれだけせり出しているか 0〜1。組の中で順に鳴る */
  ringOut(l) { const r = this.rung[l.ring]; if (!r) return 0; const i = this.c.terrain.ledges.filter(q => q.ring === l.ring).indexOf(l), t = r.t - i * .22, T = this.c.ringSec; return clamp(t / .3, 0, 1) * clamp((T - t) / .35, 0, 1); }
  ringLeft(g) { const r = this.rung[g]; return r ? Math.max(0, 1 - r.t / this.c.ringSec) : 0; }
  /** 光の差す所にいるか */
  inLight(p = this.p) { return !!this.c.lights?.some(l => p.x > l[0] && p.x < l[1] && p.y > l[2] - .6 && p.y < l[3]); }
  /** 息。動くと減り、止まると戻る。切れると、しばらく重くなる（winded） */
  breathe(dt, ix, iy) {
    const p = this.p, q = this.c.thin; if (!q) return; const save = this.k.windResist ** .9; let d = 0;
    if (p.mode === 'swing') d = p.lock ? 5 : -(1.2 + (iy > 0 ? 8 : 0) + (ix ? 2.6 : 0)) * q / save; else if (p.mode === 'air') d = (p.sail ? -4.5 : 0) * q / save;
    else if (p.mode === 'ground') { const still = !ix && Math.abs(p.vx) < .6; d = this.hauling ? -5 * q / save : still ? (this.inLight() ? 48 : 22) * (this.c.rest || 1) : -2.6 * q / save; }
    p.breath = clamp(p.breath + d * dt, 0, 100); if (p.breath <= 0 && !p.winded) { p.winded = true; this.emit('winded'); } if (p.winded && p.breath > 38) p.winded = false;
  }
  /** 根の足場。feet より下にある、いちばん高い上面 */
  ledgeAt(x, feet) { let t = -Infinity; for (const l of this.c.terrain.ledges || []) if (x > l.x0 - HALF && x < l.x1 + HALF && l.y <= feet + (l.isle ? .28 : .05) && l.y > t && this.ledgeOn(l)) t = l.y; return t; }
  /** 足の下にある面（地形か、根の足場） */
  surf(x, feet) { return Math.max(this.floorSpan(x), this.ledgeAt(x, feet)); }
  /** 木の脈。1 なら樹液がにじんでいる */
  sap(t = this.t) { const q = this.c.pulse; if (!q) return 0; const u = (t % q.periodSec) / q.periodSec, a = 1 - q.wet; return clamp((u - a + .06) / .06, 0, 1) * clamp((1 - u) / .05, 0, 1); }
  wet(a) { return !!a.sap || (!!a.pulse && this.sap() > .5); }
  /** まだ使えない支点か（もう一方の組の仕事を待つ） */
  shut(a) { return !!a.needs && !this.open.has(a.needs) && !this.c.relayLocks.some(r => r.anchorId === a.id && r.requiresRole === this.who); }
  canSplit() { const q = this.c.split; if (!q || this.split || this.p.mode !== 'ground' || this.tether) return false; const f = this.toW(q.at); return Math.abs(this.p.x - f.x) < 2 && Math.abs(this.p.y - f.y) < 1; }
  /** 顔を押したとき、もう一方の組の人か */
  isFar(id) { if (this.sets) return this.mates.some(m => m.ids.includes(id)); return this.split === 1 && !this.c.split[this.team].includes(id); }
  /** 操作を、もう一方の組へ移す */
  hop(id) { if (this.sets) { const m = this.mates.find(m => m.ids.includes(id)); this.mates = this.mates.filter(n => n !== m); this.mates.push({ ids: [this.who, ...this.crew.filter(i => i !== this.who)], p: this.p, safe: this.safe, near: Math.hypot(m.p.x - this.p.x, m.p.y - this.p.y) < 2.6 }); this.p = m.p; this.safe = m.safe; this.crew = m.ids; this.who = id; this.sel = null; return; } const o = this.other; this.other = { who: this.who, p: this.p, safe: this.safe }; this.p = o.p; this.safe = o.safe; this.team = this.team === 'high' ? 'low' : 'high'; this.who = id; this.sel = null; }
  merge() { const q = this.c.split; if (this.split !== 1 || this.p.mode !== 'ground') return; const [a, b, y] = q.join, on = p => p.mode === 'ground' && p.x > a && p.x < b && Math.abs(p.y - y) < .5; if (on(this.p) && on(this.other.p)) { this.split = 2; this.team = null; this.other = null; this.open.add('join'); this.emit('join'); } }
  slickAt(x) { if (this.c.terrain.ledges?.some(l => l.slick && l.y === this.p.y && x > l.x0 - HALF && x < l.x1 + HALF)) return true; return !!this.c.terrain.slick?.some(s => x >= s[0] && x < s[1] && (!s[2] || s[2] === this.flank)); }
  /** 響きの杭で見つけるまで、隠れているか */
  isHidden(o) { return !!o.hidden && !this.shown.has(o.id); }
  /** 氷の支点が滑るまでの長さ。風に強い人ほど、揺らさずに長くもたせる */
  /** 帆を使えるか */
  get canSail() { return this.relics.has('wind_sail') && this.p.mode === 'air' && !this.done; }
  holdMax(a) { return a.surface === 'ice' ? a.holdSec * (.6 + .4 * this.k.windResist) : Infinity; }
  nearPickup() { return this.p.mode === 'ground' ? this.pickups.find(r => !this.relics.has(r.id) && Math.abs(r.x - this.p.x) < 1.6 && Math.abs(r.y - this.p.y) < 1.5) : null; }
  /** 響きの波。届いた所の、隠れた支点と記録を見えるようにする */
  ripple(dt) { for (const g in this.rung) if ((this.rung[g].t += dt) > this.c.ringSec + 1.4) delete this.rung[g]; const e = this.echo; if (!e) return; for (const l of this.c.terrain.ledges || []) if (l.ring && !this.rung[l.ring]) { const d = Math.hypot(clamp(e.x, l.x0, l.x1) - e.x, l.y - e.y); if (d <= e.r && d <= e.max) { this.rung[l.ring] = { t: 0 }; e.hits++; this.emit('ring', { g: l.ring }); } } for (const g of this.c.gates || []) if (g.ice && !this.open.has(g.id) && Math.abs(g.from - e.x) <= Math.min(e.r, 11)) { this.open.add(g.id); e.hits++; this.emit('shatter', { g }); } e.r += WAVE * dt; for (const o of [...this.anchors, ...this.records]) { const d = dist(e, o); if (o.hidden !== 'lens' && o.hidden !== 'sync' && this.isHidden(o) && d <= e.r && d <= e.max) { this.shown.add(o.id); e.hits++; this.emit('reply', { o, d }); } } if (e.r >= e.max) { this.emit('quiet', { hits: e.hits }); this.echo = null; } }
  /** 結んだ支点が中継錠なら、合う人かを確かめる */
  relay(a) { const r = this.c.relayLocks.find(r => r.anchorId === a.id); if (!r || this.open.has(r.unlocksGate)) return; const ok = this.who === r.requiresRole; if (ok) this.open.add(r.unlocksGate); if (ok && r.lower) { this.tether = null; this.left = this.left.filter(q => q.anchor !== a); this.left.push({ anchor: a, len: r.lower }); } this.emit('relay', { ok, need: r.requiresRole, id: r.unlocksGate, a }); }
  get locked() { return this.c.relayLocks.filter(r => !this.open.has(r.unlocksGate)); }
  blocked(a, b) { const n = Math.ceil(dist(a, b) * 3); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; if (this.floorAt(x) > y + 0.1) return true; } return false; }
  get hand() { const p = this.p; return p.mode === 'swing' || p.mode === 'bridge' ? { x: p.hx, y: p.hy } : { x: p.x, y: p.y + HAND }; }
  get used() { return (this.c.lines || []).reduce((s, l) => s + (this.fix.has(l.id) ? l.cost : 0), 0) + this.left.reduce((s, r) => s + r.len, 0) + (this.tether?.dbl || this.tether?.len || 0) + (this.belay?.len || 0) + (this.bridge?.len || 0) + this.lineLen + (this.rooted ? 0 : (this.c.bands || []).reduce((s, b) => s + (this.band[b.id].on ? b.cost : 0), 0)); }
  get inHand() { return this.total - this.used; }
  altitude() { const c = this.c, k = this.F ? clamp(this.wy / Math.abs(this.exit.y), 0, 1) : this.c.peakY ? clamp(this.p.y / this.c.peakY, 0, 1) : this.p.y / this.exit.y; return c.baseMeters + (c.altitudeMeters - c.baseMeters) * (c.stands ? Math.min(1, k) : k); }
  /** 風の強さ 0〜1。前ぶれは warn に入る */
  gust(z) { const u = ((this.t + (z.phase || 0)) % z.periodSec) / z.periodSec; if (z.duty) { const a = 1 - z.duty; return { g: clamp((u - a) / .07, 0, 1) * clamp((1 - u) / .07, 0, 1), warn: clamp((u - a + .16) / .1, 0, 1) * (u < .97 ? 1 : 0) }; } const s = clamp((u - .55) / .08, 0, 1) * clamp((1 - u) / .08, 0, 1); return { g: s, warn: clamp((u - .40) / .12, 0, 1) * (u < .97 ? 1 : 0) }; }
  windAt(x, y) { if (this.c.ridge) return this.crestWind(x); if (this.c.blade) return this.bladeWind(x); const z = this.winds.find(z => !(z.side && z.side !== this.s) && (!z.needs || this.open.has(z.needs)) && !(z.until && this.placed.has(z.until)) && x >= z.x0 && x < z.x1 && y >= z.y0 && y <= z.y1); if (!z) return { x: 0, y: 0, g: 0, warn: 0, z: null }; const { g, warn } = this.gust(z), f = z.strength * g; return { x: z.dir[0] * f, y: -z.dir[1] * f, g, warn, z }; }
  /** 綱を掛けられる支点の一覧 */
  targets() {
    const h = this.hand, p = this.p; if (this.cast || p.mode === 'bridge' || this.done) return [];
    const on = this.isles && this.aboard(); return this.anchors.filter(a => !a.post && this.here(a) && !(this.c.braid && a.landAt && p.y > a.landAt.y - .5) && !(a.shed !== undefined && this.out(a) < .6) && !(a.mate && (a.off || a.y < p.y + 3.4)) && !(a.isle && (this.sets ? a.isle === on || this.given || (a.y < p.y + 3.4 && (p.mode !== 'ground' || this.stuck(a.isle.S))) : this.rivers ? a.isle === on || this.shownIsle(a.isle) < 1 || (this.moored(a.isle) && a.y < p.y + 3) || (p.mode !== 'ground' && a.y < h.y - .5) : p.mode !== 'ground' || a.isle === on || this.given || this.moored(a.isle))) && !(a.below && a.y - p.y < a.below) && (!a.side || a.side === this.s) && !this.isHidden(a) && !this.shut(a) && !(a.team && (this.split !== 1 || a.team !== this.team)) && a.id !== this.tether?.anchor.id && !(a.tie && (p.mode !== 'ground' || !on || this.stuck(on.S))) && (a.isle || a.y > h.y - .5)).map(a => {
      const d = dist(h, a), old = this.left.find(r => r.anchor === a)?.len || 0, have = this.inHand + old + (this.tether && p.mode !== 'swing' ? this.tether.len : 0);
      const wet = this.wet(a), q = this.line, grow = q ? Math.max(0, dist({ x: q.b[q.e][0], y: q.b[q.e][1] + 1.6 }, { x: 2 * a.x - h.x, y: h.y }) - this.lineLen) : 0, all = d + (a.land ? 0 : grow);   // 端を運んでいる間は、向こう岸まで延びるぶんも要る
      const sun = this.litAt(a.x, a.y), far = this.far, slick = !!a.round && this.springy; return { a, d, wet, sun, slick, ok: d <= far && all <= have && !wet && !sun && !slick, short: d <= far ? Math.max(0, all - have) : 0, vis: d <= far && !this.blocked(h, a) && !(this.who !== 'nono' && this.veiled(a.x, a.y)) };
    }).filter(t => t.vis && (t.d > 3.2 || t.a.landAt || t.a.flip));
  }
  target(ts = this.targets()) {
    const s = ts.find(t => t.a.id === this.sel); if (s) return s;
    return ts.map(t => ({ t, s: t.d - (Math.sign(t.a.x - this.p.x) === this.p.face ? 8 : 0) + (t.ok ? 0 : 6) + (t.a.surface === 'ice' ? 4 : 0) })).sort((a, b) => a.s - b.s)[0]?.t || null;
  }
  nearBridge() { const b = this.bridge, p = this.p; if (!b || p.mode !== 'ground') return null; if (b.P) return Math.abs(p.y + 1.6 - b.a.y) < .6 && Math.abs(p.x - b.a.x) < 2.4 ? 0 : Math.abs(p.y + 1.6 - b.b.y) < .6 && Math.abs(p.x - b.b.x) < 4 ? 1 : null; if (Math.abs(p.x - b.a.x) < 3 && Math.abs(p.y + 1.6 - b.a.y) < 2.5) return 0; if (Math.abs(p.x - b.b.x) < 4.5 && Math.abs(p.y + 1.4 - b.b.y) < 2.5) return 1; return null; }
  bridgeSpot() { if (this.bridge || this.p.mode !== 'ground') return null; const a = this.anchors.find(a => a.bridgeTo && Math.abs(a.x - this.p.x) < 2.6 && Math.abs(a.y - this.p.y) < 3); if (!a) return null; const b = this.anc[a.bridgeTo], need = a.via ? this.spanOf(a).need : dist(a, b) + .6; return { a, b, need, ok: need <= this.inHand + (this.tether?.len || 0) }; }
  recallable() {
    if (this.p.mode !== 'ground') return null; const h = this.hand; if (this.tether) return { kind: 'tether', r: this.tether }; { const q = this.lineSpot(); if (q?.on) return { kind: 'line18', r: { len: q.l.cost, l: q.l, b: { x: q.l.a[0], y: q.l.a[1] } } }; }
    if (this.isles) { const L = this.left.map(r => ({ r, d: Math.min(dist(h, r.anchor), dist(h, this.moorAt(r))) })).sort((a, b) => a.d - b.d)[0]; return L && (L.d <= RECALL || this.inHand < REACH + 2) ? { kind: 'left', r: L.r } : null; }   // 手元が足りない時は、遠くの結び目もほどける
    const r = this.left.filter(r => dist(h, r.anchor) <= RECALL).sort((a, b) => dist(h, a.anchor) - dist(h, b.anchor))[0]; if (r) return { kind: 'left', r };
    if (this.line) return { kind: 'line', r: { len: this.lineLen, b: { x: this.line.b[this.line.e][0], y: this.line.b[this.line.e][1] } } };
    return this.nearBridge() !== null || (this.bridge?.P && this.p.x > this.bridge.b.x - 3) ? { kind: 'bridge', r: this.bridge } : null;
  }
  nearRecord() { return this.p.mode === 'ground' ? this.records.find(r => !this.isHidden(r) && this.here(r) && !this.found.includes(r.id) && Math.abs(r.x - this.p.x) < 1.8 && Math.abs(r.y - this.p.y) < 1.5) : null; }
  letGo() { if (!this.tether) return; const { anchor, len } = this.tether; if (anchor.permanent === false) { this.tether = null; return; } this.left = this.left.filter(r => r.anchor !== anchor); this.left.push({ anchor, len }); this.tether = null; }
  bridgePoint(t) { if (this.bridge.P) return this.spanPoint(this.bridge, t * this.bridge.L); const { a, b } = this.bridge; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * .9 * t * (1 - t) }; }

  // ---- 押した瞬間の操作 ----
  press(k) {
    const p = this.p; if (this.done || p.mode === 'fall' || this.act || this.coming || p.mode === 'caught') return; if (p.mode === 'ladder') { if (k === 'jump' && !p.hop && Math.abs(p.y - p.lad.gap[0]) < .7) { p.hop = { t: 0, a: p.y, b: p.lad.gap[1] + .05 }; this.emit('jump'); } return; }
    if (this.c.blade && !this.plait) { if (k === 'solo' || k === 'split' || k === 'belay') return this.belayOn(); if (k === 'bridge' || k === 'abseil') return this.absSpot() ? this.abseil() : this.belayOn(); }
    if (this.edit) return k === 'jump' ? this.pickSeg(this.edit.cur) : k === 'braid' || k === 'place' ? this.editOn() : typeof k === 'number' ? this.pickSeg(k) : undefined;
    if (this.plait) return k === 'pl' ? this.takeStrand(-1) : k === 'pr' ? this.takeStrand(1) : k === 'braid' ? this.braidOn() : undefined; if (k === 'braid' || (k === 'place' && this.nearBench())) return this.braidOn();
    if (k === 'tip' || k === 'mid' || k === 'hand') return this.weaveAt(k);
    if (k === 'jump') {
      if (p.mode === 'ground') { const q = this.rivers && this.aboard(); p.vy = 8.3; p.mode = 'air'; if (q) { p.vx += q.vx; p.vy += q.vy; } p.vx += this.carry || 0; if (this.c.thin) p.breath = Math.max(0, p.breath - 3 * this.c.thin / this.k.windResist); this.emit('jump'); if (this.tether && this.hangs(this.tether.anchor)) this.startSwing(); }
      else if (p.mode === 'swing') { const v = { x: p.vx, y: p.vy }; this.toAir(); const fly = this.tether.fly || p.ch > 0; p.vx = v.x * 1.05; p.vy = v.y + (fly ? 0 : 4); p.ch = 0; this.letGo(); this.emit('jump'); }
      else if (p.mode === 'bridge') { if (this.c.knot) { if (p.at && !p.hop) { const d = p.bs < p.at.s ? 1 : -1; p.hop = { t: 0, a: p.bs, b: p.at.s + d * .82 }; p.at = null; this.emit('hop20'); } return; } if (this.c.sun) { if (p.loose > 0) { p.loose = 0; p.vx = p.face * 11; this.emit('kick21'); } return; } if (this.c.rim) { if (p.at && !p.hop) { const d = p.bs < p.at.s ? 1 : -1; p.hop = { t: 0, a: p.bs, b: p.at.s + d * .82 }; p.at = null; this.emit('hop20'); } return; } if (this.bridge?.a.sling) return this.tread(); this.toAir(); p.vx = 0; p.vy = 0; }
      else if (this.canSail && (p.sail || p.grip > 4)) { p.sail = !p.sail; if (p.sail && this.lensMine) this.lower('hands'); this.emit(p.sail ? 'sail' : 'furl'); }
    } else if (k === 'rope') {
      if (this.c.ridge && p.mode === 'ground' && this.windAt(p.x, p.y).g > .35 && this.target()) { this.act = { k: 'look', t: .3 }; p.vx = 0; return this.emit('blown'); }   // 風の当たる側では、綱が流される
      const t = this.target(); if (!t && this.veilNear()) return this.emit('veil22'); if (!t) return this.tether && this.isles ? undefined : this.emit('say', { m: 'nothing' });
      if (t.wet) return this.emit('sap', { a: t.a }); if (t.sun) return this.emit('sunny21', { a: t.a }); if (t.slick) return this.emit('slick22', { a: t.a });
      if (!t.ok) return this.emit('short', { need: t.short, a: t.a });
      if (p.mode !== 'swing') this.letGo();   // ぶら下がっている間は、新しい支点に届くまで元の綱を握っている
      this.cast = { a: t.a, t: 0, dur: (.16 + t.d * .016) / this.k.castStability, from: this.hand }; if (p.mode === 'ground') p.face = Math.sign(t.a.x - p.x) || p.face; this.emit('cast');
    } else if (k === 'solo' || (k === 'split' && this.c.screes)) this.solo(); else if (this.c.lines && (k === 'stretch' || (k === 'bridge'))) this.stretch(); else if (k === 'turn') this.c.ridge ? this.astride() : this.round(); else if (k === 'place') this.c.give ? this.giveThread() : this.giveBack(); else if (k === 'beat') this.beat();
    else if (k === 'signal' || (k === 'echo' && this.shed)) this.signal(); else if (this.c.weft && (k === 'tie' || k === 'bridge' || k === 'place')) this.passWeft(); else if (k === 'wait' || (k === 'split' && this.sets)) this.stayHere(); else if (k === 'moor' || (k === 'bridge' && this.isles)) this.moor();
    else if (k === 'tie' || (k === 'bridge' && this.c.bands)) { this.tie();
    } else if (k === 'bridge') {
      const n = this.nearBridge(), g = this.midGrab(); if (g) { if (!g.ok) return this.emit('high22'); this.letGo(); p.mode = 'bridge'; p.bs = g.s; p.vx = p.vy = 0; p.at = p.hop = null; return this.emit('grab'); }
      if (n !== null) { if (this.c.ridge) { if (n) return this.emit('uphill'); this.setFlank(1); this.bridge.v = 1.5; } this.letGo(); p.mode = 'bridge'; p.bt = n ? .985 : .05; if (this.bridge.P) { p.bs = n ? this.bridge.L - 1.2 : 1.2; p.at = p.hop = null; p.loose = 0; p.wasLit = this.litAt(this.bridge.P[0][0] + 1, this.bridge.P[0][1]); } p.vx = p.vy = 0; p.face = n ? -1 : 1; this.emit('grab'); return; }
      const s = this.bridgeSpot(); if (!s) return;
      if (s.ok && this.sunPost(s.a)) return this.emit('sunny21', { post: 1 }); if (!s.ok) return this.emit('short', { need: s.need - this.inHand - (this.tether?.len || 0), gate: this.c.ropeGates[0] });
      this.tether = null; this.bridge = { a: s.a, b: s.b, len: s.need, born: this.t, ...(s.a.via ? { ...this.spanOf(s.a), corners: this.corners(s.a) } : {}) }; this.fray = 0; this.emit('bridge', { a: s.b });
    } else if (k === 'recall') {
      const r = this.recallable(); if (!r) return;
      if (r.kind === 'tether') this.tether = null; else if (r.kind === 'left') this.left = this.left.filter(x => x !== r.r); else if (r.kind === 'line') this.line = null; else if (r.kind === 'line18') this.fix.delete(r.r.l.id); else this.bridge = null;
      this.act = { k: 'recall', t: .45 }; p.vx = 0; this.emit('recall', { len: r.r.len, a: r.r.anchor || r.r.b });
    } else if (k === 'split') {
      if (!this.canSplit()) return; const q = this.c.split, low = q.low.includes(this.who) ? this.who : q.low[0], [x, y] = q.start;
      const hi = { ...p, x, y, vx: 0, vy: 0, face: 1, mode: 'ground', grip: 100, hx: x, hy: y + HAND }; p.vx = 0; this.other = { who: low, p, safe: { ...this.safe } }; this.p = hi; this.safe = { x, y }; this.team = 'high'; this.who = q.high[0]; this.split = 1;
      this.k = CAST[this.who]; this.total = this.full(); this.emit('split');
    } else if (k === 'echo') {
      if (p.mode !== 'ground' || !this.relics.has('echo_piton') || this.echo) return;
      this.echo = { x: p.x + p.face * .7, y: p.y + .2, r: 0, max: ECHO * this.k.castStability, hits: 0 }; this.act = { k: 'echo', t: .5 }; p.vx = 0; this.emit('echo'); this.strain(this.frailAt(), 1);
    } else if (k === 'lens') {
      if (!this.canLens) return; const m = this.lens; if (m.on) return this.lower('hand'); if (m.fog > 55) return this.emit('foggy'); m.on = true; p.sail = false; this.emit('lens', { on: true });
    } else if (k === 'look') {
      const g = this.nearPickup(); if (g) { this.relics.add(g.id); this.act = { k: 'look', t: .9 }; p.vx = 0; this.emit('pickup', { g }); return; }
      const b = this.nearBundle(); if (b) { this.got.add(b.id); this.act = { k: 'look', t: .8 }; p.vx = 0; this.emit('hemp', { b, n: this.got.size }); return; }
      if (this.nearSluice()) { this.open.add(this.c.sluice.id); this.act = { k: 'look', t: 1 }; p.vx = 0; this.emit('sluice'); return; }
      const r = this.nearRecord(); if (r) { this.found.push(r.id); this.act = { k: 'look', t: .9 }; p.vx = 0; this.emit('record', { r }); return; } if (this.nearSeat()) { p.vx = 0; this.seated = true; this.letGoFree(); this.bridge = null; this.left = []; this.act = { k: 'look', t: .6 }; this.emit('seat23'); }
    }
  }
  /** 操作する人を替える。足場の上で、綱を手にしていないときだけ */
  canSwitch(id) { const p = this.p; if (id === this.who || !this.c.party.available.includes(id) || !this.c.party.allowMidLayerSwitch || this.done || this.act || this.cast || this.plait || this.edit) return 'no'; if (this.belay && this.mates.some(m => m.ids.includes(id))) return 'belay'; if (p.mode !== 'ground' || this.tether || (this.c.weft && this.line)) return 'busy'; return this.full(CAST[id]) < this.used - .01 ? 'rope' : ''; }
  switchTo(id) { const why = this.canSwitch(id); if (why) { if (why !== 'no') this.emit('noswitch', { why }); return false; } const far = this.isFar(id); if (far) this.hop(id); this.who = id; this.k = CAST[id]; this.total = this.full(); this.p.vx = 0; this.emit('switch', { id, far }); return true; }
  startSwing() { const p = this.p, a = this.tether.anchor; p.mode = 'swing'; p.hx = p.x; p.hy = p.y + HANG; this.tether.len = Math.max(dist({ x: p.hx, y: p.hy }, a), 1); }
  toAir() { const p = this.p; p.mode = 'air'; p.x = p.hx; p.y = p.hy - HANG; }
  ground(y) { const p = this.p; if (this.tether?.dbl) { this.tether = null; this.act = { k: 'recall', t: .45 }; this.emit('pull19'); } else if (this.c.blade && (p.top ?? y) - y > this.c.blade.maxFall) { p.top = y; return this.drop(); } if (this.team === 'high' && y < this.safe.y - 6) return this.drop(); if (p.vy < -7) this.emit('land', { hard: 1 }); else this.emit('land'); p.mode = 'ground'; p.y = y; const hard = p.vy < -9; p.vy = 0; p.landT = this.t; this.strain(this.frailAt(), (hard ? .45 : .28) * this.k.weight); if (this.c.screes) this.crumble(0, 1); }
  drop() { const p = this.p; if (this.belay) return this.catchFall(); p.sail = false; this.falls++; p.mode = 'fall'; p.ft = 0; this.tether = null; this.cast = null; this.emit('fall'); }

  /** 帯の上から跳ぶ時に、乗っていた勢い */
  get carry() { return this.shed ? this.beltAt() * .7 : 0; }
  step(inp, dt) { const n = Math.max(1, Math.ceil(dt / (1 / 120))); for (let i = 0; i < n; i++) this.sub(inp, dt / n); }
  sub(inp, dt) {
    const p = this.p; this.t += dt; this.ripple(dt); this.payout(dt); this.buffet(dt); this.mirror(dt); this.frosty(dt); this.weave(dt); this.minder(); this.still(dt); this.heddle(dt); this.crumble(dt); this.measure(); this.sunPull(dt); const taken = this.misty(dt, inp); if (this.c.rim || this.c.knot) this.rubT = Math.max(0, this.rubT - dt); this.drift(dt, inp.up && !inp.down && !this.act && !this.cast); if (this.given) this.givenT += dt; let ix = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); const iy = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
    if (this.act && this.sync && !this.sync.n) p.x += (this.c.stands.at(-1).at[0] - 1.6 - p.x) * Math.min(1, dt * 5);   // 控えの脇へ一歩よける
    if (this.act) { this.act.t -= dt; if (this.act.t <= 0) this.act = null; return; } if (this.done) { p.vx = 0; return; } if (this.edit) { p.vx = 0; const e = this.edit; if (ix && ix !== e.ix) e.cur = clamp(e.cur - ix, 0, this.segs.length - 1); e.ix = ix; return; } if (this.plait) { p.vx = 0; return this.weaveOn(ix, dt); }
    if (this.cast) { this.cast.t += dt / this.cast.dur; if (this.cast.t >= 1) { const a = this.cast.a; this.cast = null; this.letGo(); this.left = this.left.filter(r => r.anchor !== a || (r.moor && this.rivers)); this.tether = { anchor: a, len: dist(this.hand, a) }; this.sel = null; this.fray = 0; this.emit('hook', { a }); this.relay(a); if (p.mode === 'air' && this.hangs(a)) { const v = [p.vx, p.vy]; this.startSwing();[p.vx, p.vy] = v; } } }
    const hanging = p.mode === 'swing' || p.mode === 'bridge'; p.lock = hanging && !!inp.lock;
    if (p.mode === 'fall') { p.ft += dt; p.vy -= G * dt; p.y += p.vy * dt; if (p.ft > 1.1) { if (this.F && (this.safe.s || 1) !== this.s) { this.over(this.safe.x, this.safe.y, 'back'); } this.setFlank(this.safe.f || 1); p.hoop = null; p.keep = 0; Object.assign(p, { x: this.safe.x, y: this.safe.y, vx: 0, vy: 0, mode: 'ground', grip: 100, breath: Math.max(p.breath, 50), winded: false }); this.emit('respawn'); } return; }

    if (taken) return; if (this.knife(iy, dt, inp)) return;
    if (p.mode !== 'air') { p.sail = false; p.hoop = null; p.keep = 0; } else ix = this.hoop(ix);
    this.breathe(dt, ix, iy); const heavy = p.winded ? .55 : 1;
    if (p.mode === 'ground') {
      p.grip = Math.min(100, p.grip + 45 * (p.winded ? .35 : 1) * dt); const w = this.windAt(p.x, p.y + 1);
      const ramp = this.c.terrain.ramps && p.y === this.floorSpan(p.x), v = ix * 5.2 * this.k.moveSpeed * heavy * (this.onBlade() ? .68 : 1); p.vx += (v - p.vx) * Math.min(1, dt * (this.slickAt(p.x) ? (this.c.ridge ? 5 : 2.8) * this.k.windResist : 14)); if (ix) p.face = ix;
      const nx = clamp(p.x + (p.vx + this.beltAt() + w.x * (this.c.ridge && !ix ? this.slickAt(p.x) ? .5 : 0 : 2) / this.k.windResist) * dt, this.x0 + 9, this.x1 - 9), f = this.floorSpan(nx);
      if (!ix && this.surf(nx, p.y) < p.y - .05) p.vx = 0; else if (this.belay && ix && this.inHand < .3 && Math.abs(nx - (this.belay.pts.at(-2) || this.belay.pts[0])[0]) > Math.abs(p.x - (this.belay.pts.at(-2) || this.belay.pts[0])[0])) { p.vx = 0; if (this.t - (this.outT ?? -9) > 3) { this.outT = this.t; this.emit('lineout'); } } else if (f <= p.y + .05 || (ramp && f - p.y < .3)) p.x = nx; else p.vx = 0; // 立ち止まっていれば、風や氷では落ちない
      p.walk += Math.abs(p.vx) * dt;
      if (this.tether) {
        const d = dist(this.hand, this.tether.anchor);
        if (this.c.sun && iy > 0 && this.t - (this.upT ?? -9) > 4) { this.upT = this.t; this.emit('yield21'); }
        if (this.springy && iy > 0 && this.t - (this.upT ?? -9) > 4) { this.upT = this.t; this.emit('yield22'); }
        if (iy > 0 && !this.c.sun && !this.springy && (this.rivers || this.sets ? this.hangs(this.tether.anchor) : !this.movers().length && !this.tether.anchor.isle) && this.tether.anchor.y > p.y + 3) { p.hold = 0; this.startSwing(); p.vx = p.vy = 0; return; }
        if (d > this.far + (this.rivers ? 2 : 0) || d - this.tether.len > this.inHand || this.blocked(this.hand, this.tether.anchor)) { this.letGo(); this.emit('letgo'); } else this.tether.len = Math.max(1, d, this.rivers ? this.tether.len : 0);
      } else if (iy > 0 && this.nearBridge() !== null) { this.press('bridge'); return; }
      const g = this.surf(p.x, p.y); if (this.isles && g !== p.y && Math.abs(g - p.y) < .3) p.y = g;   // 動く島との、わずかな段は歩いて越える
      if (ramp && Math.abs(this.floorSpan(p.x) - p.y) < .3) p.y = this.floorSpan(p.x); else if (g < p.y - .05) { p.mode = 'air'; p.vy = 0; if (this.tether && this.hangs(this.tether.anchor)) { const vx = p.vx; this.startSwing(); p.vx = vx; } return; }
      if (!this.onBlade() && !this.belay && this.surf(p.x - 1.1, p.y) === p.y && this.surf(p.x + 1.1, p.y) === p.y && !this.c.terrain.ledges?.some(l => (l.ring || l.shed !== undefined || l.belt || l.past || l.now || l.frail || l.scree || l.hold || l.band || l.isle) && l.y === p.y && p.x > l.x0 - HALF && p.x < l.x1 + HALF)) this.safe = { x: p.x, y: p.y, s: this.s, f: this.flank };
      if (this.split === 1) this.merge(); if (this.sets) this.gather();
      if (!this.locked.length && !this.c.knot && !this.c.stands && (!this.c.give || (this.given && this.s > 0)) && this.split !== 1 && !((this.c.screes || this.c.blade) && this.crew.length < 3) && Math.abs(p.x - this.exit.x) < 1.2 && Math.abs(p.y - this.exit.y) < .5) { this.done = true; p.vx = 0; this.emit('clear'); }
    } else if (p.mode === 'air') {
      const w = this.windAt(p.x, p.y + 1); p.vx += (ix * 5.2 * this.k.moveSpeed - p.vx) * Math.min(1, dt * (ix ? 4 : .8)); if (ix) p.face = ix;
      p.vx += w.x * 14 / this.k.windResist * dt;
      if (p.sail) { // 帆：ゆっくり下り、昇る風の中では運ばれる。風に強い人ほど、長くもつ
        p.grip -= 9 / this.k.windResist ** .7 * dt; if (p.grip <= 0) { p.grip = 0; p.sail = false; this.emit('slip'); }
        const up = w.z?.up ? w.g : 0; p.vx += (ix * 6.6 * this.k.moveSpeed - p.vx) * Math.min(1, dt * 2.6); p.vy += (-2 + up * 8.6 - p.vy) * Math.min(1, dt * 3.4);
      } else p.vy = Math.max(-26, p.vy - G * dt);
      const nx = p.x + p.vx * dt; if (this.edge(p.x, nx, p.y)) return; if (this.floorSpan(nx) <= p.y + .05) p.x = nx; else { if (this.tryMantle(nx, p.y)) return; p.vx = 0; }
      const ny = p.y + p.vy * dt, f = this.surf(p.x, p.y), lift = this.rivers ? this.isles.find(q => q.y === f && Math.abs(p.x - q.x) < q.w / 2 + HALF)?.vy || 0 : 0; if (p.vy <= Math.max(0, lift) && ny <= f && p.y >= f - .3) this.ground(f); else p.y = ny;
      if ((p.y < -13 && !this.F) || (this.c.fallBack && !p.big && p.y < this.safeY - this.c.fallBack) || (!this.c.fallBack && p.y < this.safe.y - 13 && this.floorSpan(p.x) < -99) || (this.belay && ((p.y < (this.belay.last || this.belay).y - 3 && this.floorSpan(p.x) < (this.belay.last || this.belay).y - 15) || this.inHand < -5))) this.drop();
    } else if (p.mode === 'swing') this.swing(ix, iy, dt);
    else if (p.mode === 'bridge') this.cross(ix || iy, dt);
    if (p.mode !== 'swing' && p.mode !== 'bridge') { p.hx = p.x; p.hy = p.y + HAND; }
  }
  /** 根の足場の端に、横から足がもう少しで届くなら、よじ登る */
  edge(x, nx, feet) { const l = this.c.terrain.ledges?.find(l => this.ledgeOn(l) && l.y - feet > .05 && l.y - feet <= 1.6 && !(x > l.x0 && x < l.x1) && nx > l.x0 - .1 && nx < l.x1 + .1); if (!l) return false; const p = this.p, d = Math.sign(nx - x) || p.face; this.letGo(); p.x = d > 0 ? l.x0 + .5 : l.x1 - .5; p.y = l.y; p.vx = p.vy = 0; p.mode = 'ground'; p.face = d; this.act = { k: 'mantle', t: .28 }; this.emit('mantle'); this.strain(this.frailAt(), .28 * this.k.weight); if (this.c.screes) this.crumble(0, 1); return true; }
  /** 足がもう少しで届く段なら、よじ登る */
  tryMantle(x, feet, lim = 1.5) {
    const p = this.p, dir = Math.sign(x - p.x) || p.face, tx = x + dir * .5, f = Math.max(this.floorSpan(x), this.floorAt(tx)); if (!isFinite(f) || f === 99 || f <= feet || f - feet > lim) return false;
    this.letGo(); p.x = x + dir * .45; if (this.floorSpan(p.x) !== f) p.x += dir * .3; p.y = f; p.vx = p.vy = 0; p.mode = 'ground'; p.face = dir; this.act = { k: 'mantle', t: .28 }; this.emit('mantle'); return true;
  }
  swing(ix, iy, dt) {
    if (this.c.mist) { const r = this.tether; if (this.springy || r.fly) return this.vine(ix, iy, dt); if (r.ext !== undefined) { r.len = r.ext; r.ext = undefined; } this.p.ch = 0; }
    const p = this.p, r = this.tether, a = r.anchor, w = { ...this.windAt(p.hx, p.hy) }; if (this.c.ridge) w.x *= .3;
    let pull = 0; const sun = this.c.sun; if (sun) { if (p.lock) ix = 0; if (r.base === undefined) r.base = r.len; if (this.warm) { pull = sun.lift[this.who] + (iy > 0 ? 1 : 0); iy = 1; } else { if (iy > 0) { if (this.t - (this.upT ?? -9) > 4) { this.upT = this.t; this.emit('yield21'); } iy = 0; } if (iy < 0) r.base = Math.max(r.base, r.len); else if (r.len < r.base) r.len = Math.min(r.base, r.len + sun.slack * dt); } }
    if (p.lock && !pull) { iy = 0; ix = 0; }
    p.grip -= (pull ? -3 : p.lock ? .6 : sun ? 1.8 : 3.2 + (iy > 0 ? 4 : 0) + w.g * 5 / this.k.windResist) * dt; p.grip = Math.min(100, p.grip); if (p.grip <= 0) { p.grip = 0; this.toAir(); this.letGo(); this.emit('slip'); return; }
    if (a.surface === 'ice') { const m = this.holdMax(a), was = r.slip || 0; r.slip = was + dt / m; if (was < .5 && r.slip >= .5) this.emit('creak', { a }); if (r.slip >= 1) { const v = [p.vx, p.vy]; this.toAir(); [p.vx, p.vy] = v; this.tether = null; this.emit('iceslip', { a }); return; } }
    if (a.peel) { const was = r.slip || 0; r.slip = Math.max(0, was + (Math.abs(p.vx) > 2.4 ? (Math.abs(p.vx) - 2.2) * .42 : -.12) * dt); if (was < .5 && r.slip >= .5) this.emit('creak', { a }); if (r.slip >= 1) { const v = [p.vx, p.vy]; this.toAir(); [p.vx, p.vy] = v; this.tether = null; this.emit('peel', { a }); return; } }
    if (iy > 0) r.len = Math.max(1, r.len - (pull || 3.2 * (p.winded ? .5 : 1)) * dt); if (iy < 0 && r.len < (r.dbl ? 36 : REACH) && (r.dbl || this.inHand > .1)) r.len += 4.2 * dt; if (a.over && (this.segs ? this.segs[0] !== 'leaf' : !this.slots.tip)) { const q = this.c.knot || this.c.rim, m = iy ? (iy > 0 ? 3.2 : 4.2) * dt / q.climb : 0; if (this.chafe(m + Math.hypot(p.vx, p.vy) * dt / q.sway, q.wear[this.who])) return; } if (a.rough) this.rub(a.rough * (Math.hypot(p.vx, p.vy) * .02 + (iy ? .11 : 0)) * dt * 3);
    const dx = p.hx - a.x, dy = p.hy - a.y, d = Math.hypot(dx, dy) || 1, tx = -dy / d, ty = dx / d;
    // 振る力は、綱に直角の向きへかける
    const push = ix * 5.5 * (d < 3 ? .4 : 1) * clamp((-dy / d - .25) * 2, 0, 1), wf = (p.lock ? .25 : 1) * 14 / this.k.windResist;
    const s = tx >= 0 ? 1 : -1; p.vx += (tx * s * push + w.x * wf) * dt; p.vy += (ty * s * push + w.y * wf - G) * dt;
    const damp = Math.exp(-(p.lock ? 2.2 : ix ? .08 : .35) * dt); p.vx *= damp; p.vy *= damp;
    let nx = p.hx + p.vx * dt, ny = p.hy + p.vy * dt; const ex = nx - a.x, ey = ny - a.y, e = Math.hypot(ex, ey);
    if (e > r.len) { const ux = ex / e, uy = ey / e, out = p.vx * ux + p.vy * uy; if (out > 0) { p.vx -= ux * out; p.vy -= uy * out; } nx = a.x + ux * r.len; ny = a.y + uy * r.len; }
    if (ix) p.face = ix;
    const feet = ny - HANG, f = this.floorSpan(nx), was = p.hy - HANG;
    if (!(iy > 0)) { const l = this.ledgeAt(nx, was); if (l > feet && p.vy <= .5) { p.x = nx; this.ground(l); r.len = Math.max(1, dist({ x: nx, y: l + HAND }, a)); return; } }
    if (Math.abs(p.vx) > .5 && this.edge(p.hx, nx, feet)) return;
    if (f > feet) {
      if (was >= f - .35 && !(iy > 0)) { if (p.vy <= 0.5) { p.x = nx; this.ground(f); r.len = Math.max(1, dist({ x: nx, y: f + HAND }, a)); return; } }
      else if (this.floorSpan(p.hx) <= feet + .05) { p.x = p.hx; if (this.tryMantle(nx, feet, 1.75)) return; if (Math.abs(p.vx) > 3) this.emit('bump'); nx = p.hx; p.vx *= -.25; }
      else if (!(iy > 0)) { p.x = nx; if (f - feet < .8) { this.ground(f); return; } }
    }
    p.hx = nx; p.hy = ny; p.x = nx; p.y = ny - HANG;
    if (iy > 0 && r.len <= 1.35 && a.flip) { const l = this.F[-this.s].ledges.find(l => -p.x > l.x0 - .5 && -p.x < l.x1 + .5 && Math.abs(-l.y - a.y) < 1); if (l) { this.over(clamp(-p.x, l.x0 + 1, l.x1 - 1), l.y, 'ceil'); p.vx = p.vy = 0; p.mode = 'ground'; this.safe = { x: p.x, y: p.y, s: this.s }; this.act = { k: 'turn', t: .8 }; return; } }
    if (iy > 0 && r.len <= 1.35 && a.landAt) { p.x = a.landAt.x; p.y = a.landAt.y; p.vx = p.vy = 0; p.mode = 'ground'; p.face = 1; this.letGo(); this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); return; }
    if (p.y < this.safe.y - (r.dbl ? 60 : 26) && this.floorSpan(p.x) < -99) this.drop();
  }
  cross(dir, dt) {
    if (this.c.knot) return this.traverse(dir, dt); if (this.c.ridge?.slide) return this.glide(dir, dt); if (this.c.rim) return this.shuttle(dir, dt); if (this.c.mist) return this.strand(dir, dt); if (this.c.sun) return this.ferry(dir, dt); const p = this.p, b = this.bridge, L = b.len, w = this.windAt(p.hx, p.hy); dir = p.lock ? 0 : Math.sign(dir); if (dir) p.face = dir;
    p.grip -= (p.lock ? .6 : 2.6 + (dir ? 2.6 : 0) + w.g * 20 / this.k.windResist) * dt; if (p.grip <= 0) { p.grip = 0; this.toAir(); p.vx = p.vy = 0; this.emit('slip'); return; }
    const v = dir * (dir > 0 ? 3.1 : 3.8) * (1 - w.g * .75); p.bt += v * dt / L; p.walk += Math.abs(v) * dt; p.vx = v;
    if (p.bt <= .03 || p.bt >= .99) { const e = p.bt >= .5; const l = e ? b.b.landAt : { x: b.a.x + 1.4, y: this.floorAt(b.a.x + 1.4) }; p.x = l.x; p.y = l.y; p.vx = p.vy = 0; p.mode = 'ground'; this.act = { k: 'mantle', t: .35 }; this.emit('mantle'); return; }
    const q = this.bridgePoint(p.bt); p.hx = q.x; p.hy = q.y; p.x = q.x; p.y = Math.max(q.y - HANG, this.floorSpan(q.x));
  }
  save() { const p = this.p, B = this.belay; return { v: 1, id: this.c.layerId, x: B ? B.x : this.safe.x, y: B ? B.y : this.safe.y, worn: (this.c.blade || this.c.rim) && this.worn, slots: this.c.rim && this.slots, seen: (this.c.rim || this.c.knot) && [...this.seen], segs: this.segs || undefined, span: this.bridge?.P && this.bridge.a.id, who: this.who, found: this.found, t: this.t, falls: this.falls, done: this.done, open: [...this.open], relics: [...this.relics], shown: [...this.shown], split: this.split, team: this.team, other: this.other && { who: this.other.who, x: this.other.safe.x, y: this.other.safe.y }, left: [...this.left, ...(this.tether ? [this.tether] : [])].filter(r => r.moor || !r.anchor.isle).map(r => r.moor ? [r.anchor.id, r.len, [r.moor.x, r.moor.y, r.moor.isle?.id || 0, r.moor.dx]] : [r.anchor.id, r.len]), shed: this.shed?.s, crew: this.sets && (B ? [this.who, ...this.mates.flatMap(m => m.ids)] : this.crew), mates: this.sets && (B ? [] : this.mates).map(m => [m.ids, m.p.x, m.p.y, m.safe.x, m.safe.y]), isles: this.isles?.map(q => this.rivers ? q.u : [q.x, q.y]), bridge: !!this.bridge, band: Object.fromEntries(Object.entries(this.band).map(([k, s]) => [k, [+s.on, +s.done]])), line: this.line && [this.line.b.id, this.line.e], rooted: this.rooted, side: this.safe.s || 1, flank: this.c.ridge && (this.safe.f || 1), given: this.given, fix: this.c.lines && [...this.fix], got: this.c.braid && [...this.got], wound: this.wound || undefined, placed: [...this.placed], sync: this.sync?.n, soak: this.c.mist && [this.soak, this.bridge?.soak] }; }
  load(s) { if (this.c.knot) { this.seen = new Set(s.seen || []); if (s.segs?.length === this.segs.length && [...s.segs].sort().join() === [...this.segs].sort().join()) this.segs = [...s.segs]; } if (this.c.mist && s.soak) this.soak = s.soak[0]; this.worn = ((this.c.blade || this.c.rim) && s.worn) || 0; if (this.c.rim) { if (s.slots) this.slots = { ...s.slots }; this.seen = new Set(s.seen || []); } this.fix = new Set(s.fix || []); if (this.c.ridge && s.flank === -1) this.setFlank(-1); if (this.F && s.side === -1) this.frame(-1); if (this.c.braid) { this.got = new Set(s.got || []); this.fillT = 9; this.wound = this.c.braid.mend ? 0 : Math.min(s.wound || 0, this.got.size * this.c.braid.strokes); this.total = this.full(); } if (this.c.give) { this.given = !!s.given; this.givenT = 9; this.total = this.full(); } this.isles?.forEach((q, i) => { if (this.rivers) { if (s.isles) { q.u = s.isles[i]; const [x, y] = this.along(q.r, q.u); q.x = x; q.y = y; this.slide(q, q.u); } return; } const [x, y] = this.given ? q.gold : s.isles?.[i] || q.home; this.shove(q, x - q.x, y - q.y, 1); }); Object.assign(this.p, { x: s.x, y: s.y }); this.safe = { x: s.x, y: s.y, s: this.s, f: this.flank }; this.found = s.found || []; this.t = s.t || 0; this.falls = s.falls || 0; this.open = new Set(s.open || []); this.relics = new Set(s.relics || []); this.shown = new Set(s.shown || []); this.split = s.split || 0; this.team = s.team || null; this.other = s.other ? { who: s.other.who, p: { ...this.p, x: s.other.x, y: s.other.y, hx: s.other.x, hy: s.other.y + HAND }, safe: { x: s.other.x, y: s.other.y } } : null; this.left = (s.left || []).filter(r => this.anc[r[0]]).map(([i, len, m]) => m ? { anchor: this.anc[i], len, moor: { x: m[0], y: m[1], isle: this.isles?.find(q => q.id === m[2]) || null, dx: m[3] } } : { anchor: this.anc[i], len }); for (const k in this.band) { const q = s.band?.[k]; if (q) Object.assign(this.band[k], { on: !!q[0], done: !!q[1], k: q[0] || s.rooted ? 1 : 0 }); } this.placed = new Set(s.placed || []); if (s.sync !== undefined && this.c.stands) this.sync = { n: s.sync, last: -1 }; this.rooted = !!s.rooted; if (this.rooted) this.rootT = 1.1; if (s.line && this.c.bands) { const b = this.c.bands.find(b => b.id === s.line[0]); this.line = b ? { b, e: s.line[1] } : null; } if (s.span && this.anc[s.span]?.via) { const a = this.anc[s.span]; this.bridge = { ...this.spanOf(a), len: this.spanOf(a).need, born: -9, corners: this.corners(a), ...(this.c.mist && { soak: s.soak?.[1] || 0 }) }; } else if (s.bridge) { const a = this.anchors.find(a => a.bridgeTo), b = this.anc[a.bridgeTo]; this.bridge = { a, b, len: dist(a, b) + .6, born: -9 }; } if (this.rivers) this.tail(); if (this.sets) { if (this.shed) { this.shed.s = this.shed.k = s.shed || 0; if (s.line && this.c.weft) this.line = { b: this.c.weft, e: 'a' }; } if (s.crew) { this.crew = s.crew; this.mates = s.mates.map(([ids, x, y, sx, sy]) => ({ ids, p: { ...this.p, x, y, hx: x, hy: y + HAND, vx: 0, vy: 0, mode: 'ground', on: null }, safe: { x: sx, y: sy, s: 1 }, near: false })); } for (const q of this.isles) q.o = q.y - q.home[1]; for (const m of this.mates) { const q = this.isles.find(q => Math.abs(m.p.x - q.x) < q.w / 2 + HALF && Math.abs(q.y - m.p.y) < .4); if (q) m.p.y = q.y; } this.befriend(); } return this; }
}
