// 進行度と、いま遊んでいる記録を分けて持つ。画面を一切参照しない
// main：いちばん先まで進んでいる道のり（「つづきから」）／replay：遊び直し／part2・part3：前の部の途中から先に始めた、第二部・第三部
// prog：{top: 着いたことのある、いちばん先の層の番号, part2: 第二部を先に始めたことがある, p2top・p3top: その部で着いた層, notes: 見つけた記録}
import { CARTRIDGES } from './cartridges.js';
export const ORDER = []; for (let id = 'loom_01_foothills'; CARTRIDGES[id]; id = CARTRIDGES[id].exit.toLayer) ORDER.push(id);
export const FIRST2 = ORDER.findIndex(id => CARTRIDGES[id].give), FIRST3 = ORDER.findIndex(id => CARTRIDGES[id].braid), KEY = 'loom.save';
export class Progress {
  constructor(box) { this.box = box; this.slot = 'main'; }
  key(slot) { return slot === 'main' ? KEY : `${KEY}.${slot}`; }
  read(k) { try { return JSON.parse(this.box.getItem(k)); } catch { return null; } }
  write(k, v) { try { v === null ? this.box.removeItem(k) : this.box.setItem(k, JSON.stringify(v)); } catch { } }
  get(slot = 'main') { const s = this.read(this.key(slot)); return s && ORDER.includes(s.id) ? s : null; }
  /** 着いた層の番号。登り切っていれば、次の層まで */
  reach(s) { return s ? Math.min(ORDER.length - 1, ORDER.indexOf(s.id) + (s.done ? 1 : 0)) : -1; }
  get prog() {
    const p = this.read(KEY + '.prog') || {}, m = this.get(), two = this.get('part2'), tri = this.get('part3'), rep = this.get('replay');   // 進行度の無い古い記録からも、起こせる
    return { top: Math.max(p.top ?? -1, this.reach(m)), p2top: Math.max(p.p2top ?? -1, this.reach(two)), p3top: Math.max(p.p3top ?? -1, this.reach(tri)), notes: [...new Set([...(p.notes || []), ...[m, two, tri, rep].flatMap(s => s?.found || [])])] };
  }
  /** いまの記録を、遊んでいる枠へ書く。進行度は、増えることはあっても減らない */
  keep(s) { this.write(this.key(this.slot), s); this.write(KEY + '.prog', this.prog); }
  /** 何かの記録があるか */
  get any() { const p = this.prog; return p.top >= 0 || p.p2top >= 0 || p.p3top >= 0; }
  /** 着いたことのある層か */
  opened(i) { const p = this.prog; return i <= p.top || (i >= FIRST2 && i <= p.p2top) || (i >= FIRST3 && i <= p.p3top); }
  /** 層をえらんで始める時の枠。まだ始めていない先の層なら、道のりの続きになる。途中の層を選び直しても、途中の記録は残る */
  pick(i) { const p = this.prog; return i > p.top ? (i >= FIRST3 && i > p.p2top ? 'part3' : 'part2') : i > ORDER.indexOf(this.get()?.id) ? 'main' : 'replay'; }
  /** 次の層へ登る時の枠。遊び直しが道のりに追いついたら、道のりの続きになる */
  onward(i) { const m = this.get(); if (this.slot === 'replay' && (!m || i > ORDER.indexOf(m.id)) && i <= this.prog.top + 1) return 'main'; return this.slot; }
  clear() { for (const s of ['main', 'replay', 'part2', 'part3']) this.write(this.key(s), null); this.write(KEY + '.prog', null); this.slot = 'main'; }
}
/** その層を始める時の道具。前の層から持ち越した物のうち、この層で使える物と、この層より前に手に入る物 */
export function gear(c, carried = []) { return new Set(c.relicsAvailable.filter(r => r !== 'rainbow_rope' && (carried.includes(r) || !c.relicPickups.some(k => k.id === r)))); }
