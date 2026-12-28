// 描画。rules.js の World を読んで絵を作るだけで、遊びの値は書き換えない
import * as THREE from 'three';
import { SPRITES } from './sprites.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 5) * .15;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();

// 場所ごとの見た目の設定表（層を足すときは、ここへ1件足す）
const LOOK = {
  alpine_foothills: {
    top: [1.12, 1.1, .86], side: [1.36, 1.36, 1.38], dirt: [.52, .43, .33], mist: 0xb4c1c9, fog: [44, 150],
    sun: { color: 0xffdfb0, power: 3.3, dir: [.62, .72, .52] }, sky: 0xc3d8ee, bounce: 0x8d8262, amb: 2.1, vista: 'vista.jpg',
    props: 'station', pines: 46, grass: 5200, haze: 0,
  },
  // 霧の岩稜：草木が減り、岩が青灰色になり、霧が濃い
  alpine_ridge: {
    top: [.9, 1.0, .9], side: [1.16, 1.24, 1.36], dirt: [.45, .41, .36], mist: 0xbcc6cc, fog: [28, 92],
    sun: { color: 0xfff0d6, power: 2.7, dir: [.5, .76, .48] }, sky: 0xd2e0ec, bounce: 0x7c8088, amb: 2.35, vista: 'vista.jpg',
    props: 'ridge', pines: 9, grass: 2000, haze: 26,
  },
  // 氷の棚田：岩に雪と氷がかぶさる。follow は、霧と雲を登った高さに合わせて上げる印
  ice_terraces: {
    top: [1.0, 1.06, 1.16], side: [1.02, 1.16, 1.38], dirt: [.6, .68, .76], mist: 0xc3d3e0, fog: [40, 120],
    sun: { color: 0xffe6c4, power: 2.9, dir: [.66, .56, .5] }, sky: 0xcfe2f6, bounce: 0x7f97b2, amb: 1.95, vista: 'vista.jpg',
    props: 'terraces', pines: 7, grass: 0, haze: 8, snow: 1, follow: 1, tint: [.86, .97, 1.12], frost: 260, motes: { color: 0xffffff, size: .16, fall: .035 },
  },
  // 根の回廊：岩山が、進むほど巨木の樹皮に置き換わる。bark は樹皮と樹液の材質を使う印
  root_corridor: {
    top: [.98, 1.12, .78], side: [1.2, 1.18, 1.16], dirt: [.46, .36, .26], mist: 0xb9c4b4, fog: [36, 116],
    sun: { color: 0xffe2ae, power: 3.1, dir: [.5, .78, .5] }, sky: 0xcddcc8, bounce: 0x8a6f48, amb: 1.9, vista: 'vista.jpg',
    props: 'corridor', pines: 5, grass: 3600, haze: 14, bark: 1, follow: 1, tint: [1.0, 1.05, .92], frost: 130, motes: { color: 0xffe9a8, size: .13, fall: .012 },
  },
  // 樹皮の縦壁：幹の正面を、下から上へ。tall は、霧と雲を登った高さに合わせる縦の層の印
  bark_wall: {
    top: [.96, 1.1, .8], side: [1.2, 1.16, 1.12], dirt: [.44, .34, .25], mist: 0xc2cfd4, fog: [44, 140],
    sun: { color: 0xffe0b4, power: 3.0, dir: [.55, .62, .66] }, sky: 0xd3e2ee, bounce: 0x86725a, amb: 2.0, vista: 'vista.jpg',
    props: 'wall', pines: 3, grass: 900, haze: 10, bark: 1, tall: 1, breath: 1, tint: [.98, 1.02, 1.04], frost: 110, motes: { color: 0xfff0c4, size: .12, fall: .012 },
  },
  // 虚の空洞：巨木の内側。inner は、壁が両わきで手前へ回り込む内側の層の印
  hollow: {
    top: [.8, .95, .72], side: [1.1, 1.06, 1.0], dirt: [.4, .32, .25], mist: 0x3a2f28, fog: [34, 118],
    sun: { color: 0xffd9a0, power: 2.5, dir: [.30, .86, .42] }, sky: 0xc9b390, bounce: 0x4a5560, amb: 1.25, vista: 'vista.jpg',
    props: 'hollowRoom', pines: 0, grass: 260, haze: 6, bark: 1, tall: 1, inner: 1, breath: 1, tint: [.6, .5, .4], frost: 230, motes: { color: 0xffe0a0, size: .13, fall: .010 },
  },
  // 枝渡りの冠：葉のあいだから雲海を見下ろす。crown は、幹が左奥に立つ外の層の印
  crown: {
    top: [1.0, 1.14, .74], side: [1.24, 1.18, 1.1], dirt: [.46, .37, .26], mist: 0xc9dbe6, fog: [46, 170],
    sun: { color: 0xffe3b0, power: 3.3, dir: [.58, .66, .56] }, sky: 0xd6e8f6, bounce: 0x93a060, amb: 2.0, vista: 'vista.jpg',
    props: 'crown', pines: 0, grass: 1500, haze: 8, bark: 1, tall: 1, crown: 1, breath: 1, tint: [.96, 1.04, 1.12], frost: 120, motes: { color: 0xfff2bc, size: .13, fall: .014 },
  },
  // 霜の樹冠：雲のずっと上。濃い空と、白く凍った枝
  frost: {
    top: [1.0, 1.05, 1.14], side: [1.06, 1.14, 1.28], dirt: [.6, .68, .76], mist: 0xb4cbe6, fog: [50, 190],
    sun: { color: 0xffe2bc, power: 3.2, dir: [.62, .5, .58] }, sky: 0xb9d4f8, bounce: 0x8fa6cc, amb: 1.75, vista: 'vista.jpg',
    props: 'frostCrown', pines: 0, grass: 0, haze: 6, bark: 1, snow: 1, tall: 1, crown: 1, trunkX: 78, breath: 1, tint: [.62, .82, 1.28], frost: 300, motes: { color: 0xffffff, size: .11, fall: .02 },
  },
  // 結び目の幹：夕映えの空。5色の繊維が幹に巻きつく。sparse は葉の少ない梢、gold は色づいた葉の印
  knotted: {
    top: [1.12, 1.02, .74], side: [1.28, 1.12, 1.0], dirt: [.5, .38, .26], mist: 0xe2b9a4, fog: [50, 185],
    sun: { color: 0xffc27a, power: 3.5, dir: [.74, .42, .56] }, sky: 0xe7c6d2, bounce: 0x8a6a72, amb: 1.75, vista: 'vista.jpg',
    props: 'knotted', pines: 0, grass: 700, haze: 5, bark: 1, tall: 1, crown: 1, trunkX: 52, sparse: 1, gold: 1, breath: 1, tint: [1.22, .84, .80], frost: 150, motes: { color: 0xffd9a0, size: .13, fall: .010 },
  },
  // 雲の上の観測点：夜明け前の星空。isles は浮き島、night は夜の印。拍がそろうと dawn の色へ移る
  summit: {
    top: [.86, .98, 1.0], side: [1.05, 1.08, 1.26], dirt: [.46, .44, .5], mist: 0x303f7c, fog: [55, 230],
    sun: { color: 0xc4d4ff, power: 3.1, dir: [.62, .56, .55] }, sky: 0x93a8ec, bounce: 0x5a588e, amb: 2.2, vista: 'vista.jpg',
    props: 'summit', pines: 0, grass: 260, haze: 4, bark: 1, tall: 1, crown: 1, trunkX: -60, isles: 1, night: 1, breath: 1, tint: [.20, .28, .72], frost: 170, motes: { color: 0xbfd4ff, size: .12, fall: -.008 },
    dawn: { mist: 0xf0c6b0, sun: 0xffd29a, power: 3.2, sky: 0xffe0d2, bounce: 0x96727e, amb: 1.75, tint: [1.12, .84, .82] },
  },
  // 根の裏側：雲海は下、織り目の透ける青空は上。weave は空の色 [下, 中, 上]。裏へ回ると、これごと回る
  underside: {
    top: [1.02, 1.16, .78], side: [1.26, 1.18, 1.1], dirt: [.48, .38, .28], mist: 0xe6b9b0, fog: [52, 190],
    sun: { color: 0xffe0b8, power: 3.3, dir: [.58, .66, .56] }, sky: 0xd9e4ff, bounce: 0xa98a86, amb: 2.0, vista: 'vista.jpg',
    props: 'underside', pines: 0, grass: 420, haze: 5, bark: 1, tall: 1, crown: 1, trunkX: -60, isles: 1, pale: 1, tint: [1, 1, 1], frost: 170, motes: { color: 0xfff4d8, size: .12, fall: .012 },
    weave: [[.74, .36, .36], [1.0, .74, .58], [.10, .25, .66]],
  },
  // 浮き島の群れ：根を抜けた先の、澄んだ高い空。seaC は雲海の色 [手前, 奥]
  isles: {
    top: [1.0, 1.22, .74], side: [1.34, 1.24, 1.10], dirt: [.52, .42, .30], mist: 0xb4d3e2, fog: [54, 200],
    sun: { color: 0xfff0cf, power: 3.7, dir: [.52, .72, .56] }, sky: 0xcfe4ff, bounce: 0x9aa88e, amb: 2.0, vista: 'vista.jpg',
    props: 'floats', pines: 0, grass: 520, haze: 5, bark: 1, tall: 1, crown: 1, trunkX: -60, tint: [1, 1, 1], frost: 170, motes: { color: 0xfff6d0, size: .12, fall: .010 }, seaC: [[.66, .86, .98], [1.22, 1.34, 1.36]],
    weave: [[.36, .64, .84], [1.0, .84, .58], [.03, .20, .58]],
  },
  // 雲の川：織り場に近い、翡翠色の空。cloud は川の色 [光, 影]
  river: {
    top: [.94, 1.26, .78], side: [1.26, 1.26, 1.14], dirt: [.50, .44, .32], mist: 0xb9dcd2, fog: [54, 200],
    sun: { color: 0xfff3d2, power: 3.6, dir: [-.50, .74, .56] }, sky: 0xd2f2ea, bounce: 0x8fa898, amb: 2.0, vista: 'vista.jpg',
    props: 'river', pines: 0, grass: 520, haze: 3, bark: 1, tall: 1, crown: 1, trunkX: -60, tint: [1, 1, 1], frost: 170, motes: { color: 0xf4ffd8, size: .12, fall: .010 }, seaC: [[.60, .86, .84], [1.24, 1.38, 1.30]],
    weave: [[.42, .76, .72], [1.0, .95, .70], [.02, .26, .40]], cloud: [[1.02, 1.03, .97], [.36, .62, .66]],
  },
};
export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(28, 2, 1, 400); this.cx = 8; this.cy = 3; this.cz = 30; this.time = 0; this.scale = 1; this.slow = 0;
  }
  async load(on = () => { }) {
    const L = new THREE.TextureLoader(), names = ['rock.jpg', 'grass.jpg', 'wood.jpg', 'cloud.webp', 'vista.jpg', ...Object.keys(SPRITES).flatMap(k => [k + '.webp', k + '_n.webp'])]; let n = 0;
    this.tex = {}; await Promise.all(names.map(async f => { const t = await L.loadAsync('assets/' + f); t.colorSpace = f.includes('_n.') ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; if (/rock|grass|wood|rope/.test(f)) t.wrapS = t.wrapT = THREE.RepeatWrapping; this.tex[f.split('.')[0]] = t; on(++n / names.length); }));
    const N = 256, d = new Uint8Array(N * N * 4), per = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j), h = (a, b) => hash((a % p + p) % p + p * 3, (b % p + p) % p + p); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; let a = 0, w = .5; for (let k = 8; k <= 64; k *= 2) { a += w * per(x / N * k, y / N * k, k); w *= .5; } d[o] = a * 255 / .94; d[o + 1] = per(x / N * 6, y / N * 6, 6) * 255; d[o + 2] = per(x / N * 90, y / N * 90, 90) * 255; d[o + 3] = 255; }
    const t = this.tex.noise = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  }

  // ---------- 地形：高さのマス目 → 1枚の曲面 ----------
  /** その場所の高さ（マス目の値）。奥行き -3〜2 は歩く帯なので、必ずルールの高さを使う */
  cell(x, z) {
    const T = this.w.c.terrain, i = Math.floor(x), k = z; let f = this.w.floorAt(clamp(i + .5, this.w.x0 + .5, this.w.x1 - .5));
    if (k < -3 || i < this.w.x0 + 8 || i > this.w.x1 - 9) for (const b of T.backdrop) { const ex = Math.max(b[0] - x, x - b[1], 0), ez = Math.max(k - b[3], 0), e = Math.hypot(ex, ez); if (e > 5) continue; const n = fbm(x * .55 + b[0], k * .55), r = e * (4.5 + 7 * n), st = 2.6; f = Math.max(f, b[4] - (Math.floor(r / st) + ss(.25, 1, r / st % 1)) * st - (e > 0 ? n * .8 : 0)); }
    return f;
  }
  height(x, z) {
    const T = this.w.c.terrain, n = noise(x * .9 + 3, z * .9), n2 = noise(x * .33, z * .33 + 40), band = z > -2.6 && z < 1.7, m = band ? .3 : 1.7;
    const jx = x + (n - .5) * m + (band ? 0 : (n2 - .5) * 2), jz = band ? 0 : z + (noise(x * .7 + 40, z * .7 + 40) - .5) * 1.8; let s = 0;
    for (const a of [-.09, 0, .09]) for (const b of [-.09, 0, .09]) {
      let h = this.cell(jx + a, jz + b);
      if (h < -1) { // 谷：いちばん近い縁から、壁を垂らす
        h = Math.max(T.chasm, h); for (const o of [-3, -2, -1, -.4, .4, 1, 2, 3]) { const e = this.w.floorAt(clamp(jx + a + o, this.w.x0 + .5, this.w.x1 - .5)); if (e > -99) { const D = Math.abs(o) * .8 + fbm(z * .7 + x * .1, o * .2 + 3) * .75 - .2; h = Math.max(h, e - 1.2 - (Math.floor(D * 3.2) + ss(.2, 1, D * 3.2 % 1)) * 3.1); } }
      } s += h / 9;
    }
    if (z > 1.5) { const e = z - 1.5 - noise(x * .55, 3) * .9 - noise(x * 1.7, 8) * .35, d = Math.max(0, e); s = Math.max(T.chasm, s - (d < .7 ? d * 7 : 4.9 + (d - .7) * 8 + fbm(x * .4, z) * 3 * Math.min(1, d - .7))); }
    const walk = z > -1.3 && z < 1.1; return s + (fbm(x * .8, z * .8) - .5) * (walk ? .05 : band ? .16 : z < -8 ? 2.4 : 1.1) + (walk ? 0 : (noise(x * 2.6, z * 2.6) - .5) * .22);
  }
  terrain() {
    const w = this.w, R = 4, nx = (w.x1 - w.x0) * R + 1, zs = []; for (let z = -20; z < -3; z += .55) zs.push(z); for (let z = -3; z <= 5.2; z += .27) zs.push(z);
    const nz = zs.length, P = new Float32Array(nx * nz * 3), I = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = w.x0 + i / R, z = zs[j], o = (j * nx + i) * 3, y = this.height(x, z); P[o] = x; P[o + 1] = y; P[o + 2] = z; }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const s = j * nx + i; I.push(s, s + nx, s + 1, s + 1, s + nx, s + nx + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    // 周りが高い所ほど暗くする（くぼみの影）
    const ao = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const y = P[(j * nx + i) * 3 + 1]; let s = 0; for (const [a, b] of [[-6, 0], [6, 0], [0, -4], [0, 4], [-3, -3], [3, -3], [12, 0], [-12, 0]]) { const q = P[(clamp(j + b, 0, nz - 1) * nx + clamp(i + a, 0, nx - 1)) * 3 + 1]; s += clamp((q - y) / 3, 0, 1); } ao[j * nx + i] = 1 - s / 8 * .62; }
    g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    const ice = new Float32Array(nx * nz); for (const [a, b] of w.c.terrain.slick || []) for (let i = 0; i < nx; i++) { const x = w.x0 + i / R, e = 1 - ss(0, 1.1, Math.max(a - .5 - x, x - b)); if (e > 0) for (let j = 0; j < nz; j++) ice[j * nx + i] = Math.max(ice[j * nx + i], e * (zs[j] < -8 ? .45 : 1)); }
    if (this.L.bark) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ice[j * nx + i] = this.barkAt(w.x0 + i / R, zs[j]);
    g.setAttribute('ice', new THREE.BufferAttribute(ice, 1)); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = m.castShadow = true; this.add(m); this.ground = m;
  }
  /** 岩と草の材質。上面は上から、側面は横から模様を貼る */
  rockMat(L, ao = true, ice = 0) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); const U = this.U;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tR: { value: this.tex.rock }, tG: { value: this.tex.grass }, tN: { value: this.tex.noise }, cT: { value: new V3(...L.top) }, cS: { value: new V3(...L.side) }, cD: { value: new V3(...L.dirt) }, cM: { value: this.mistC }, uMoss: { value: ao || L.snow ? 1 : .5 }, uMy: this.my, uSunD: { value: this.sdv }, uSap: this.sapU, uInv: m.userData.inv || this.inv, uFw: this.fw, uLift: m.userData.lift || { value: 0 } });
      s.vertexShader = `uniform mat4 uInv;varying vec3 vP,vW;varying float vA,vI;${ao ? 'attribute float ao,ice;' : ''}\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wp=vec4(transformed,1.);mat3 nm=mat3(modelMatrix);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;nm=nm*mat3(instanceMatrix);\n#endif\nvP=(uInv*modelMatrix*wp).xyz;vW=normalize(mat3(uInv)*nm*objectNormal);vA=${ao ? 'ao' : '1.'};vI=${ao ? 'ice' : ice.toFixed(1)};`);
      s.fragmentShader = 'varying vec3 vP,vW;varying float vA,vI;uniform sampler2D tR,tG,tN;uniform mat3 uFw;uniform vec3 cT,cS,cD,cM,uSunD;uniform float uMoss,uMy,uSap,uLift;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `
        vec3 N=normalize(vW);vec4 n1=texture2D(tN,vP.xz*.045+vP.y*.02),n2=texture2D(tN,vec2(vP.x+vP.z*.6,vP.y)*.11);
        vec2 px=dFdx(vP.xz),py=dFdy(vP.xz);
        float g=smoothstep(.60,.80,N.y+(n2.r-.5)*.34+(n1.r-.5)*.2)*uMoss;
        g=max(g,smoothstep(.62,.8,n2.r+N.y*.45)*.55*uMoss*step(0.,N.y));
        vec3 A=abs(N);vec2 q=A.x>A.z*1.05?vec2(vP.z*1.02,vP.y):vec2(vP.x,vP.y);q+=(n1.rg-.5)*.7;
        vec2 qx=A.x>A.z*1.05?dFdx(vP.zy):dFdx(vP.xy),qy=A.x>A.z*1.05?dFdy(vP.zy):dFdy(vP.xy);
        vec3 col=vec3(0.);
        if(g<.99){vec3 r=textureGrad(tR,q*.155,qx*.155,qy*.155).rgb,r2=textureGrad(tR,q.yx*.047+.3,qx.yx*.047,qy.yx*.047).rgb;
          if(N.y>.55){r=textureGrad(tR,vP.xz*.2,px*.2,py*.2).rgb;}
          vec3 c=r*(.55+r2*1.15)*cS;float st=.5+.5*sin(vP.y*1.15+n1.r*7.+vP.x*.06);c*=mix(.86,1.1,st);c=mix(c,c*vec3(1.24,1.02,.76),smoothstep(.42,.7,n1.g)*.75);col+=(1.-g)*c;}
        ${L.snow ? `// 雪：上を向いた面。氷：滑る床と、その段の側面
        vec3 V=normalize(cameraPosition-vP);
        if(g>.01){vec3 t=vec3(.80,.88,.98)*(.86+n1.r*.2+(n2.b-.5)*.06)*cT;float path=smoothstep(1.2,.3,abs(vP.z-.1+(n1.r-.5)*1.5))*step(.8,N.y);t=mix(t,t*vec3(.80,.87,.95),path*smoothstep(.35,.6,n2.b*.5+n1.r*.6)*.6);col+=g*t;}
        float ic=${L.bark ? '0.' : 'smoothstep(.35,.65,vI+(n1.r-.5)*.5)'};
        if(ic>.01){float up=smoothstep(.5,.9,N.y),u=vP.x+vP.z*.8;
          float fold=texture2D(tN,vec2(u*.30,vP.y*.035)).r,fine=texture2D(tN,vec2(u*.95,vP.y*.06+.4)).g;
          vec3 wall=mix(vec3(.16,.40,.60),vec3(.72,.90,1.02),smoothstep(.22,.78,fold*.7+fine*.45));wall*=.82+.3*smoothstep(-.4,1.,N.y);
          float cr=texture2D(tN,vP.xz*.16).r,ck=smoothstep(.035,.0,abs(cr-.5))+.6*smoothstep(.02,.0,abs(texture2D(tN,vP.zx*.31+.2).r-.48));
          vec3 pan=mix(vec3(.34,.62,.78),vec3(.70,.88,.98),smoothstep(.3,.75,n1.r+(n2.g-.5)*.3));pan=mix(pan,vec3(.93,.98,1.),clamp(ck,0.,1.)*.55);
          pan=mix(pan,vec3(.86,.93,1.),smoothstep(.56,.72,n2.r)*.75);
          float fr=pow(1.-max(dot(N,V),0.),3.);vec3 k=mix(wall,pan,up)+fr*vec3(.26,.30,.32);
          float sp=pow(max(dot(N,normalize(V+uSunD)),0.),70.)*(.35+n2.b);k+=sp*vec3(1.,.92,.75)*.8;
          col=mix(col,k,ic*.94);g=max(g,ic);}` : ''}
        ${L.bark ? `// 樹皮：縦に深く割れた皮。脈に合わせて、割れ目に樹液が光る
        float bk=smoothstep(.38,.62,vI+(n1.r-.5)*.55);vec3 glow=vec3(0.);
        if(bk>.01){float u=A.x>A.z*1.05?vP.z:vP.x;float wob=texture2D(tN,vec2(u*.05,vP.y*.035)).r;float uu=u+wob*1.6;
          vec2 fb=vec2(uu*.42,vP.y*.075+vP.z*.04);vec3 ph=textureGrad(tR,fb,vec2(dFdx(u)*.42,dFdx(vP.y)*.075),vec2(dFdy(u)*.42,dFdy(vP.y)*.075)).rgb;
          float f1=texture2D(tN,vec2(uu*.17,vP.y*.022)).r,f2=texture2D(tN,vec2(uu*.62,vP.y*.05+.3)).g,f3=texture2D(tN,vec2(uu*1.7,vP.y*.13)).r;
          float plate=f1*.45+f2*.35+f3*.2,lum=dot(ph,vec3(.4,.4,.2));
          vec3 b=mix(vec3(.17,.105,.065),vec3(.50,.355,.235),smoothstep(.22,.72,plate*.62+lum*.62));
          float crack=smoothstep(.055,.0,abs(f2-.47))*.6+smoothstep(.035,.0,abs(f1-.5))*.7;b*=1.-clamp(crack,0.,1.)*.62;b*=.80+f3*.42;
          float moss=smoothstep(.52,.74,n1.g*.55+n2.r*.35+max(N.y,0.)*.3);${L.snow ? 'b=mix(b,vec3(dot(b,vec3(.34,.45,.21)))*vec3(1.02,1.04,1.12),.58);b=mix(b,vec3(.62,.72,.84)*(.6+lum),moss*.55);' : 'b=mix(b,vec3(.20,.27,.10)*(.6+lum),moss*.6);'}
          col=mix(col,b*vec3(1.22,1.10,1.02),bk*(1.-g*.85));
          float vein=smoothstep(.026,.0,abs(f1-.5))*smoothstep(.42,.6,n2.g);glow=vec3(1.,.50,.10)*vein*bk*(1.-g)*uSap*1.3;}` : ''}
        if(g>.01&&${L.snow ? 'false' : 'true'}){vec3 t=textureGrad(tG,vP.xz*.24,px*.24,py*.24).rgb;t*=(.72+n1.r*.75)*cT;t=mix(t,t*vec3(1.35,1.12,.6),smoothstep(.45,.8,n1.g)*.6);
          float path=smoothstep(1.25,.35,abs(vP.z-.1+(n1.r-.5)*1.6))*smoothstep(.36,.62,n2.b*.5+n1.r*.62)*step(.8,N.y);t=mix(t,cD*(.55+.8*textureGrad(tR,vP.xz*.5,px*.5,py*.5).r),path*.75);col+=g*t;}
        col*=mix(vec3(.5,.56,.66),vec3(1.),vA);diffuseColor.rgb*=col;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(g<.95){float e=.022;float h0=textureGrad(tR,q*.155,qx*.155,qy*.155).g,h1=textureGrad(tR,q*.155+vec2(e*.4,0.),qx*.155,qy*.155).g,h2=textureGrad(tR,q*.155+vec2(0.,e*.4),qx*.155,qy*.155).g;vec2 dh=(vec2(h1,h2)-h0)*2.6*(1.-g);bool sx=A.x>A.z*1.05;vec3 T1=sx?vec3(0.,0.,1.):vec3(1.,0.,0.);vec3 wn=normalize(N-T1*dh.x-vec3(0.,1.,0.)*dh.y);normal=normalize((viewMatrix*vec4(uFw*wn,0.)).xyz);}`)
        .replace('#include <opaque_fragment>', `${L.bark ? 'outgoingLight+=glow;' : ''}\n#include <opaque_fragment>`)
        .replace('#include <fog_fragment>', `#include <fog_fragment>\nfloat mh=smoothstep(uMy-3.,uMy-25.,vP.y+uLift+(n1.r-.5)*7.);gl_FragColor.rgb=mix(gl_FragColor.rgb,cM,mh*.93);`);
    }; m.customProgramCacheKey = () => 'rock' + ao + ice + (L.snow || 0) + (L.bark ? 'b' : ''); return m;
  }
  add(o) { this.root.add(o); return o; }
  mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return this.add(o); }
  /** ごつごつした岩。高さの網目では作れない張り出しは、これで足す */
  rock(x, y, z, sx, sy, sz, sd = 1, rot = 0) { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.round(v.x * 2.4 + sd) + Math.round(v.y * 2.1) * 7 + Math.round(v.z * 2.4) * 13, k = .74 + hash(a, sd) * .16 + fbm(v.x * 2 + sd * 5, v.y * 2 + v.z * 2) * .4; v.multiplyScalar(k); v.set(Math.sign(v.x) * Math.abs(v.x) ** .8 * sx, Math.sign(v.y) * Math.abs(v.y) ** .78 * sy, Math.sign(v.z) * Math.abs(v.z) ** .8 * sz); p.setXYZ(i, v.x, v.y, v.z); } const q = mergeVerts(g); q.computeVertexNormals(); const m = this.mesh(q, this.mat2, x, y, z); m.rotation.z = rot; return m; }
  beam(a, b, t = .2, mat = this.wood) { const d = a.distanceTo(b), g = new THREE.BoxGeometry(t, d, t); const uv = g.attributes.uv, o = rnd(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .3 + o, uv.getY(i) * d * .22 + o); const m = this.mesh(g, mat); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()); return m; }
  bm(x0, y0, z0, x1, y1, z1, t, mat) { return this.beam(new V3(x0, y0, z0), new V3(x1, y1, z1), t, mat); }
  wire(a, b, sag, t = .035) { const p = []; for (let i = 0; i <= 24; i++) { const u = i / 24; p.push(new V3(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 4 * sag * u * (1 - u), lerp(a[2], b[2], u))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, t, 5), this.iron); m.castShadow = true; return this.add(m); }

  build(world) {
    const s0 = world.s; if (world.F) world.frame(1);
    this.w = world; if (this.root) this.scene.remove(this.root); this.root = new THREE.Group(); this.scene.add(this.root); this.inv = { value: new THREE.Matrix4() }; this.fw = { value: new THREE.Matrix3() }; this.earth = null; this.flip = null; this.flown = world.flip; seed = 7; const L = this.L = LOOK[world.c.biome];
    this.mistC = new THREE.Color(L.mist); this.isles = this.loops = this.floatL = this.streams = null; this.dn = undefined; this.mirK = 0; this.scene.background = new THREE.Color(L.mist); this.scene.fog = new THREE.Fog(L.mist, ...L.fog);
    this.U = { t: { value: 0 }, g: { value: 0 } }; this.my = { value: 0 }; this.sapU = { value: 0 }; this.sdv = new V3(...L.sun.dir).normalize(); this.iceM = L.snow || L.bark ? this.rockMat(L, false, 1) : null; this.door = this.span = this.hollow = this.knots = this.sailM = this.columns = this.puffs = this.plates = this.slabs = this.past = this.sea = this.frail = this.steps = null; this.rt = undefined; this.pitId = 'echo_piton'; this.follow = L.follow ? this.floorLine() : null; this.pit = null; this.wave = []; this.frost = null; this.mat = this.rockMat(L, true); this.mat2 = this.rockMat(L, false); this.matS = this.rockMat({ ...L, side: [1.75, 1.62, 1.38], top: [1.3, 1.25, 1] }, false);
    this.wood = new THREE.MeshLambertMaterial({ map: this.tex.wood, color: 0xd8c7ae }); this.iron = new THREE.MeshLambertMaterial({ color: 0x4a4038 }); this.rust = new THREE.MeshLambertMaterial({ map: this.tex.rock, color: 0xb0714a });
    if (this.sun) this.scene.remove(this.sun, this.sun.target, this.hemi);
    this.vanes = []; this.wheels = []; this.car = null; this.drawbridge = null;
    this.hemi = new THREE.HemisphereLight(L.sky, L.bounce, L.amb); this.sun = new THREE.DirectionalLight(L.sun.color, L.sun.power); this.sd = new V3(...L.sun.dir).normalize(); const c = this.sun.shadow.camera; Object.assign(c, { left: -24, right: 24, top: 20, bottom: -20, near: 5, far: 110 }); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .06; this.scene.add(this.hemi, this.sun, this.sun.target);
    const top = this.root; if (world.F) { this.earth = this.root = new THREE.Group(); top.add(this.earth); }   // earth：裏へ回る時に、まとめて回す景色
    this.vista(); this.terrain(); this[L.props](); this.rings(); this.root = top; if (L.motes) this.waves(); this.root = this.earth || top; this.plants(); this.clouds(); this.root = top; this.streaks(); this.ropes = Array.from({ length: 9 }, () => this.ropeMesh()); this.actor(); this.camp(); this.shot = null; this.cast3 = [];
    if (world.F) { world.frame(s0); this.tumble(0); }
  }
  /** 織りかけの空。光の糸が、上のほうで格子になって透ける */
  woven() { const [a, b, c] = this.L.weave.map(v => new V3(...v)), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { r: { value: new THREE.Vector4(1, 0, 2, 0) }, p: { value: new THREE.Vector2() }, a: { value: a }, b: { value: b }, c: { value: c }, n: { value: this.tex.noise } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,.999,1.);}', fragmentShader: `uniform vec4 r;uniform vec2 p;uniform vec3 a,b,c;uniform sampler2D n;varying vec2 u;
    void main(){vec2 q=(u-.5)*vec2(r.z,1.);q=vec2(r.x*q.x+r.y*q.y,-r.y*q.x+r.x*q.y);float h=q.y+.5;vec3 k=mix(a,b,smoothstep(-.1,.38,h));k=mix(k,c,smoothstep(.34,1.12,h));
    float f=texture2D(n,q*vec2(.16,.42)+p*.02).r*.6+texture2D(n,q*vec2(.5,1.1)+p*.03+.4).r*.4;k=mix(k,vec3(1.,.93,.88),smoothstep(.52,.72,f)*.42*smoothstep(1.15,.35,h));
    float z=1./max(.16,h*1.15-.28);vec2 g=vec2((q.x-p.x*.004)*z*6.,z*8.);g+=(texture2D(n,g*vec2(.021,.034)).rg-.5)*2.6+(texture2D(n,g*.11).rg-.5)*.35;vec2 w=fwidth(g)+.001,d=abs(fract(g)-.5);vec2 l=smoothstep(w*1.3+.02,vec2(.0),d);float ov=step(.5,fract((floor(g.x)+floor(g.y))*.5)),pa=smoothstep(.40,.66,texture2D(n,g*.017+.2).r);
    vec3 th=mix(vec3(1.,.84,.62),vec3(1.,.72,.80),step(.5,fract(g.x*.25)));k+=th*(l.x*mix(1.,.3,ov)+l.y*mix(.3,1.,ov))*.13*smoothstep(.46,.9,h)*pa;gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}` }); const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = -100; this.back = q; this.add(q); }
  /** 景色全体の向き。裏へ回っている間は、足もとを軸に半回転する */
  tumble(dt) {
    const w = this.w, T = this.flip; let e = 0, x = 0, y = 0; if (T) { T.t += dt; const u = T.t / .82; if (u >= 1) this.flip = null; else { e = T.e * (1 - ss(0, 1, u)); x = T.x; y = T.y; } }
    const f = (w.s < 0 ? Math.PI : 0) + e, c = Math.cos(e), q = Math.sin(e), g = this.earth; g.rotation.z = f; g.position.set(x - (c * x - q * y), y - (q * x + c * y), 0); g.updateMatrixWorld(true);
    this.inv.value.copy(g.matrixWorld).invert(); this.fw.value.setFromMatrix4(g.matrixWorld); const v = this._v ||= new V3(); v.set(this.cx, this.cy, 0).applyMatrix4(this.inv.value); this.sx = v.x; this.sy = v.y; this.back.material.uniforms.r.value.set(Math.cos(f), Math.sin(f), this.W / this.H || 2, 0); this.back.material.uniforms.p.value.set(v.x, v.y);
  }
  vista() { if (this.L.weave) return this.woven(); const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: this.tex.vista }, o: { value: new THREE.Vector4() }, c: { value: this.mistC }, tn: { value: new V3(...(this.L.tint || [1, 1, 1])) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,.999,1.);}', fragmentShader: `uniform sampler2D t;uniform vec4 o;uniform vec3 c,tn;varying vec2 u;void main(){vec3 k=texture2D(t,o.xy+u*o.zw).rgb;float h=smoothstep(.42,.0,u.y);k=pow(k,vec3(.86))*vec3(1.08,1.06,1.02)*tn;k=mix(k,c,.10+h*.5);gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}` }); const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = -100; this.back = q; this.add(q); }
  /** 支点の輪（どの層も共通） */
  rings() {
    const ring = new THREE.MeshLambertMaterial({ color: 0xc9a45c, emissive: 0x2a1c06 }); for (const o of this.w.anchors) { const t = new THREE.Mesh(new THREE.TorusGeometry(.17, .045, 8, 18), ring); t.position.set(o.x, o.y, o.id === 'anc_02' && o.surface === 'timber_post' ? .12 : 0); t.castShadow = true; this.add(t); this.ringOf ||= new Map(); this.ringOf.set(o.id, t); if (o.hidden) { t.material = ring.clone(); t.visible = false; } if (o.surface === 'hard_rock' && !o.hidden) this.bm(o.x, o.y + .12, -.02, o.x + (o.land ? .5 : 0), o.y + .3, -.8, .07, this.iron); }
  }
  wheel(x, y, z, r = .8) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(r, .09, 6, 26), this.rust)); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.07, r * 2, .07), this.rust); s.rotation.z = i * Math.PI / 3; g.add(s); } g.position.set(x, y, z); g.traverse(o => o.castShadow = true); this.add(g); return g; }
  /** 風見。前ぶれで回り始め、吹くと速く回る */
  vane(x, z, h) { const b = this.height(x, z) - .2; this.bm(x, b, z, x, b + h, z, .11); const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.2, .7, .03), this.wood); s.geometry.translate(0, .45, 0); s.rotation.set(0, 0, i * Math.PI / 2); s.castShadow = true; g.add(s); } g.position.set(x, b + h, z + .15); this.add(g); g.userData.x = x; this.vanes.push(g); }
  /** 索道の柱と腕木。垂らした綱を登って岩棚へ上がる所 */
  post(a) { const x = a.landAt.x + .2, base = a.landAt.y, top = a.y + 1.3; this.bm(x, base - .4, -.75, x, top, -.75, .3); this.bm(x + .8, top - .75, -.75, a.x - .3, a.y + .2, -.45, .24); this.bm(x, top - 2.4, -.75, a.x + 1.4, a.y + .25, -.6, .16); this.bm(x, top - .1, -.75, a.x + .4, a.y + .35, -.5, .05, this.iron); this.wheels.push(this.wheel(a.x, a.y, -.25, .24)); }
  /** 角ばった岩峰。高さごとの段と割れ目を、頂点をずらして作る */
  spire(x, z, y0, y1, r, sd) {
    const h = y1 - y0, g = new THREE.CylinderGeometry(r * .16, r * 1.25, h, 11, Math.ceil(h * .9)), p = g.attributes.position, v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const rad = Math.hypot(v.x, v.z); if (rad < .01) continue; const an = Math.atan2(v.z, v.x), c = Math.cos(an) * 2.2, q = Math.sin(an) * 2.2, yy = v.y + y0 + h / 2, step = hash(Math.floor(yy / 2.3 + noise(c + sd, q) * 1.4), sd), k = .66 + fbm(c + sd, yy * .22) * .55 + noise(q * 2 + sd, yy * .7) * .22 + step * .26;
      p.setXYZ(i, v.x * k + noise(yy * .16, sd) * r * .8 - r * .4, v.y + (noise(c * 2, yy) - .5) * .5, v.z * k); }
    const q = g.toNonIndexed(); q.computeVertexNormals(); return this.mesh(q, this.mat2, x, y0 + h / 2, z);
  }
  /** 第2層：尖った岩の連なりと、風の目印と、跳ね橋 */
  ridge() {
    const W = this.w, y = (x, z) => this.height(x, z);
    for (const o of W.anchors) if (o.landAt) this.post(o);
    // 奥に立つ岩峰。根もとは谷の霧の中
    for (const [x, z, top, r] of [[-9, -11, 13, 3.2], [8, -13.5, 16, 2.6], [27.8, -13, 12, 2.3], [33, -17, 19, 3], [60, -15, 18, 2.6], [66, -19, 24, 3.6], [73.8, -14, 20, 2.1], [99, -13, 33, 2.6], [113, -12, 31, 3]]) { this.spire(x, z, -20, top, r, x); this.spire(x + r * 1.1, z - .8, -20, top - 5 - r, r * .7, x + 7); this.spire(x - r, z + .6, -20, top - 9, r * .6, x + 13); }
    // 谷の中の低い岩柱（霧の中に見え隠れする）
    for (const [x, z, top] of [[31, -7, -2], [36, -10.5, 4], [63, -8.5, 2], [72, -11, 8], [69, -6.5, -6]]) this.spire(x, z, -30, top, 1.9, x * 3);
    // 浅い支点の岩：奥の岩峰から張り出した庇
    const a = W.anc; for (const [o, d] of [[a.anc_01, 71], [a.anc_02, 73]]) { this.spire(o.x + .4, -6.4, -28, o.y + 4.5, 2.2, d); this.rock(o.x + .2, o.y + 1.55, -3.2, 1.25, .95, 3.4, d); this.rock(o.x + .5, o.y + 2.2, -5.2, 1.9, 1.6, 2.2, d + 1); }
    for (const [x, z, s, d] of [[-5, -2.6, 1.3, 2], [12, -3.4, 1.6, 4], [20.5, -2.9, 1, 6], [23.6, 1.4, .4, 7], [42, -3.2, 1.2, 9], [48, 1.5, .4, 10], [54.5, -3, 1.4, 11], [80, -3.4, 1.2, 13], [91, -3.1, 1.5, 14], [106, -3, 1.3, 15], [114, -2.6, 2.2, 16]]) this.rock(x, y(x, z) + s * .32, z, s * 1.1, s, s, d, rr(-.25, .25));
    for (const [x, z, h] of [[21, -2.4, 3.4], [44, -2.5, 2.8], [52.5, -2.6, 3], [81, -2.4, 3.2], [93, -2.6, 3.6]]) this.vane(x, z, h);
    // 積み石（道しるべ）と、記録の立て札
    for (const [x, z] of [[10, -2], [43.5, -2.2], [78.5, -2.1], [90, -2.3]]) { let yy = y(x, z); for (let i = 0; i < 5; i++) { const s = .48 - i * .07; this.rock(x + rr(-.06, .06), yy + s * .5, z, s, s * .55, s * .8, 120 + i + x); yy += s * .9; } }
    for (const r of W.records) { this.bm(r.x, r.y, -.9, r.x, r.y + 1.5, -.9, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.4, -.8).rotation.z = .06; }
    // 跳ね橋：閉じている間は、板が立って道をふさぐ
    const g = W.c.gates[0], base = W.floorAt(g.from), h = g.height, d = new THREE.Group(); d.position.set(g.from + .3, base, 0);
    for (let i = 0; i < h / .55; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.32, .5, 2.4), this.wood); p.position.set(0, .3 + i * .55, 0); p.castShadow = p.receiveShadow = true; d.add(p); }
    for (const z of [-1.25, 1.25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.2, h, .16), this.iron); r.position.set(0, h / 2, z); r.castShadow = true; d.add(r); }
    this.add(d); this.drawbridge = d; d.userData.a = W.open.has(g.id) ? 1 : 0; d.rotation.z = -d.userData.a * Math.PI / 2;
    for (const z of [-1.7, 1.7]) { this.bm(g.from - .2, base - .3, z, g.from - .2, base + h + 1.4, z, .34); } this.bm(g.from - .2, base + h + 1.4, -1.9, g.from - .2, base + h + 1.4, 1.9, .3);
    const o = a.anc_03; this.bm(o.x, o.y + .2, -1.4, o.x, W.floorAt(o.x), -1.4, .3); this.bm(o.x, o.y + .2, -1.4, o.x, o.y + .05, -.1, .14); this.wheels.push(this.wheel(o.x, o.y + 1, -1.2, .9)); this.wire([o.x, o.y + 1.9, -1.2], [g.from - .2, base + h + 1.5, -1.7], .5);
    // 出口の先：雲の上へ続く石段の碑
    const ex = W.exit; this.rock(ex.x + 1.6, ex.y + .5, -1.6, 1.2, 1, .9, 41); this.bm(ex.x + 1, ex.y, -1.2, ex.x + 1, ex.y + 3, -1.2, .4); this.mesh(new THREE.TorusGeometry(.42, .1, 8, 20), this.rust, ex.x + 1, ex.y + 3.4, -1.2);
  }
  /** 歩く床の高さを横にならした線。雲を、登った高さに合わせて置くために使う */
  floorLine() { const w = this.w, n = w.x1 - w.x0, a = []; let last = 0; for (let i = 0; i < n; i++) { const f = w.cells[i]; if (f !== null) last = f; a.push(last); } return a.map((_, i) => { let s = 1e9; for (let k = -9; k <= 9; k++) s = Math.min(s, a[clamp(i + k, 0, n - 1)]); return s; }); }
  baseAt(x) { if (!this.follow) return 0; const i = clamp(x - this.w.x0, 0, this.follow.length - 1.01), k = Math.floor(i); return lerp(this.follow[k], this.follow[k + 1], i - k); }
  /** 棚田の皿：凍った水面と、つららの垂れた縁 */
  dish(x, y, z, r, d, sd) {
    const N = 44, M = 12, P = [], I = []; P.push(0, 0, 0);
    // 縁は少し盛り上がり、側面は垂れた氷の筋で波打ちながら、ゆるくすぼむ
    const prof = [[.55, 0], [.86, .01], [.93, .13], [1, .1], [1.03, -.08], [.99, -.28], [.95, -.45], [.93, -.6], [.9, -.74], [.86, -.86], [.8, -.95], [.7, -1]];
    for (const [k, t] of prof) for (let i = 0; i < N; i++) { const a = i / N * 6.2832, c = Math.cos(a), q = Math.sin(a), out = r * (.82 + noise(c * 1.6 + sd, q * 1.6 + sd) * .4), dn = t < -.05, f = dn ? (noise(i * .8 + sd, 3) - .5) * .16 * Math.min(1, -t * 3) + (noise(c * 3 + sd, t * 4) - .5) * .12 : 0; P.push(c * out * (k + f), t > 0 ? t : t * d * (dn ? .7 + noise(i * .55 + sd, 7) * .6 : 1), q * out * (k + f) * .62); }
    for (let i = 0; i < N; i++) I.push(0, 1 + (i + 1) % N, 1 + i); for (let m = 0; m < M - 1; m++) for (let i = 0; i < N; i++) { const a = 1 + m * N + i, b = 1 + m * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.mesh(g, this.iceM, x, y, z);
  }
  /** つらら。まとめて一度に描く */
  icicles(L) { const g = new THREE.ConeGeometry(.11, 1, 6); g.rotateX(Math.PI); g.translate(0, -.5, 0); const m = new THREE.InstancedMesh(g, this.iceM, L.length), O = new THREE.Object3D(); L.forEach(([x, y, z, h], i) => { O.position.set(x, y, z); O.rotation.set(rr(-.04, .04), rr(0, 6), rr(-.04, .04)); O.scale.set(.6 + h * .5, h, .6 + h * .5); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.add(m); }
  /** 第3層：百枚の皿が、上へ向かって重なる氷の棚田 */
  terraces() {
    const W = this.w, y = (x, z) => this.height(x, z), a = W.anc, ic = [];
    // 奥の皿の連なり。床の線に沿って、右上へ登っていく
    for (const [x0, x1, n] of [[2, 28, 9], [30, 43, 6], [44, 60, 9], [62, 83, 11], [85, 98, 6], [99, 118, 8]]) for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, (i + .5) / n) + rr(-.8, .8), row = i % 3, z = -4.6 - row * 3.1 - rr(0, .8), gap = W.cells[clamp(Math.floor(x - W.x0), 0, W.cells.length - 1)] === null, h = gap ? this.baseAt(x) - 7 + row * 4 + rr(-1, 1) : Math.max(y(x, z) + .25, this.baseAt(x) + .5 + row * 1.7), r = rr(2, 3.3) + row * .3;
      this.dish(x, h, z, r, gap ? rr(9, 14) : rr(2.2, 3.4), i * 3.7 + x); for (let k = 0; k < 9; k++) { const t = rr(.15, 2.99); ic.push([x + Math.cos(t) * r * .86, h - rr(.2, .5), z + Math.sin(t) * r * .54, rr(.35, 1.5)]); }
    }
    // 谷に残った岩峰
    for (const [x, z, top, r] of [[35.5, -13, 9, 2.6], [40, -17, 16, 3], [88, -14, 31, 2.6], [95, -18, 41, 3.4], [-7, -14, 15, 3.2], [57, -18, 32, 3], [80, -18, 44, 3.4], [116, -17, 58, 4]]) { const b = this.baseAt(x) - 26; this.spire(x, z, b, top, r, x); this.spire(x + r, z + .5, b, top - 6, r * .65, x + 5); }
    // 支点を抱く、張り出した氷と岩
    const hang = (o, mat, sx, d) => { const q = this.rock(o.x + .25, o.y + 1.35, -2.6, sx, .95, 3.1, d); q.material = mat; const b = this.rock(o.x + .5, o.y + 1.9, -5, sx * 1.5, 1.7, 2.4, d + 1); b.material = mat; for (let k = 0; k < 9; k++) ic.push([o.x + rr(-sx, sx) * .85, o.y + .75, rr(-2.6, -.3), rr(.3, 1.2)]); };
    hang(a.anc_01, this.iceM, 1.3, 61); this.spire(a.anc_01.x + .6, -7.2, -26, 17.5, 2.3, 61); hang(a.anc_03, this.iceM, 1, 63); this.spire(a.anc_03.x + 1.4, -7.4, 0, 39, 2.2, 63);
    // 杭で見つかる岩は、曇った氷の中にある
    for (const o of [a.anc_03b, a.anc_04]) { const q = this.rock(o.x - .1, o.y + .5, -1.5, 1.15, 1.25, 1.25, 80 + o.x); q.material = this.iceM; this.rock(o.x + (o.land ? 1.6 : -.4), o.y + 1.3, -3, 1.9, 1.5, 2, 90 + o.x); for (let k = 0; k < 7; k++) ic.push([o.x + rr(-.9, .9), o.y - .45, rr(-1.9, -.7), rr(.3, .9)]); }
    this.spire(a.anc_03b.x - 1.2, -7.6, 0, 42.5, 2.4, 67);
    this.rock(106.4, 42.2, -4.2, 2.3, 3.4, 2, 91); this.rock(108.2, 41.4, -5.4, 2.2, 2.6, 1.8, 92); this.rock(105, 38.6, -2.8, 1.5, 3, 1.5, 93);
    this.rock(a.anc_02.x + 1.1, a.anc_02.y + .35, -1.5, 1.8, 1.05, 1.5, 65); this.rock(a.anc_02.x + 2.4, a.anc_02.y - 1.3, -2.6, 1.7, 2.8, 1.6, 66);
    // 手前の縁と、段の角から垂れるつらら
    for (let x = W.x0 + 2; x < W.x1 - 2; x += rr(.22, .6)) { const f = W.floorAt(x); if (f < -9 || !W.slickAt(x) && rnd() < .72) continue; ic.push([x, f - .12, rr(1.75, 2.05), rr(.25, W.slickAt(x) ? 1.5 : .7)]); }
    this.icicles(ic);
    // 雪をかぶった岩と、道しるべの積み石
    for (const [x, z, s, d] of [[-4, -2.8, 1.4, 2], [7, -3.2, 1.1, 4], [21, -3.3, 1, 6], [55.5, -3.2, 1.2, 9], [70, -3, 1.3, 11], [100, -3.1, .9, 13], [109, -3, 1.4, 14], [4, 1.6, .35, 7], [64, 1.6, .4, 10]]) this.rock(x, y(x, z) + s * .3, z, s * 1.1, s, s, d, rr(-.2, .2));
    for (const [x, z] of [[10, -2.1], [44.6, -2], [81.5, -2.1], [108, -2.1]]) { let yy = y(x, z); for (let i = 0; i < 5; i++) { const s = .48 - i * .07; this.rock(x + rr(-.06, .06), yy + s * .5, z, s, s * .55, s * .8, 120 + i + x); yy += s * .9; } }
    // 記録：氷に閉じた輪。隠れた記録は、うろの奥の刻み
    const r = W.records[0], br = new THREE.MeshLambertMaterial({ color: 0xc49a4d, emissive: 0x2c1b05 }); const ri = this.mesh(new THREE.TorusGeometry(.42, .1, 8, 24), br, r.x, r.y + 1.15, -.55); ri.rotation.y = .3; const sl = this.rock(r.x, r.y + .95, -1.35, 1.15, 1.25, .75, 75); sl.material = this.iceM;
    const h = W.records[1]; this.hollow = new THREE.Group(); const dk = new THREE.Mesh(new THREE.CircleGeometry(.62, 20), new THREE.MeshBasicMaterial({ color: 0x173247 })), ed = new THREE.Mesh(new THREE.TorusGeometry(.64, .06, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); this.hollow.add(dk, ed); this.hollow.position.set(h.x, h.y + 1.15, -1.2); this.hollow.visible = false; this.add(this.hollow); const hr = this.rock(h.x, h.y + .9, -2.35, 1.5, 1.6, 1.05, 77); hr.material = this.iceM;
    // 響きの杭：氷の台に刺さっている
    const k = W.pickups[0], g = this.pit = new THREE.Group(), m1 = new THREE.MeshLambertMaterial({ color: 0xd8dfe6, emissive: 0x20303c }); const add = (geo, m, X, Y, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(X, Y, 0); o.rotation.z = rz; o.castShadow = true; g.add(o); }; add(new THREE.CylinderGeometry(.075, .02, 1.25, 8), m1, 0, .55); add(new THREE.CylinderGeometry(.16, .16, .16, 10), br, 0, 1.2); add(new THREE.TorusGeometry(.15, .035, 6, 18), br, 0, 1.44); g.position.set(k.x, k.y + .5, -.75); g.rotation.z = -.22; this.add(g); const bs = this.rock(k.x, k.y + .2, -.95, .85, .5, .6, 79); bs.material = this.iceM;
    // 出口の先：岩を割って下りてきた、巨きな根（第4層の前ぶれ）
    const bark = this.rockMat({ ...this.L, side: [1.34, 1.08, .86] }, false); bark.color.set(0xffffff);
    const root = (P, t) => { const c = new THREE.CatmullRomCurve3(P.map(q => new V3(...q))), S = 90, R = 18, fr = c.computeFrenetFrames(S), A = [], I = []; for (let i = 0; i <= S; i++) { const u = i / S, o = c.getPointAt(u), th = t * (1.25 - u * .85); for (let j = 0; j < R; j++) { const b = j / R * 6.2832, k = th * (.82 + Math.abs(Math.sin(b * 3 + u * 9 + P[0][0])) * .24 + (fbm(Math.cos(b) * 2 + u * 7, Math.sin(b) * 2) - .5) * .5), n = fr.normals[i], m = fr.binormals[i], cs = Math.cos(b) * k, sn = Math.sin(b) * k; A.push(o.x + n.x * cs + m.x * sn, o.y + n.y * cs + m.y * sn, o.z + n.z * cs + m.z * sn); } } for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; I.push(a, b, a + R, b, b + R, a + R); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); G.setIndex(I); G.computeVertexNormals(); const m = this.mesh(G, bark); m.material.side = THREE.DoubleSide; };
    root([[136, 74, -16], [125, 60, -11], [118.5, 49.5, -6.5], [115.8, 43, -4], [112.6, 40.6, -3], [108.5, 39.4, -2.6]], 2.9); root([[138, 66, -9], [126, 53, -6], [120.5, 45, -4], [118, 40.6, -2.4], [114.5, 39.3, -1.9]], 1.9); root([[126, 70, -19], [116, 59, -14], [110.5, 50, -10], [108.5, 43, -7.5], [104.8, 36, -5.8]], 2.2);
    root([[119.5, 50, -7], [113.5, 47.5, -5.6], [110.6, 43.5, -5], [109.6, 39.5, -4.4]], .8); root([[121, 46, -4.2], [118.6, 42.4, -1.8], [119.4, 39.4, -.9]], .6);
  }
  /** その場所が、どれだけ木に置き換わっているか */
  barkAt(x, z) { if (this.L.tall) return clamp(.35 + ss(-10, 8, x) * .6 + (noise(x * .2, z * .3) - .5) * .5, 0, 1); return clamp(ss(18, 112, x) * 1.15 + (z < -8 ? .12 : 0) + (noise(x * .16, z * .3) - .5) * .5, 0, 1); }
  /** 太い根。P は中心の通り道、t は太さ、end は先の細り */
  root3(P, t, end = .4, seg = 80) {
    const c = new THREE.CatmullRomCurve3(P.map(q => new V3(...q))), S = seg, R = 20, fr = c.computeFrenetFrames(S), A = [], I = [];
    for (let i = 0; i <= S; i++) { const u = i / S, o = c.getPointAt(u), th = t * lerp(1, end, u) * Math.sqrt(Math.max(0, 1 - ss(.9, 1, u) ** 2 * .995)); for (let j = 0; j < R; j++) { const b = j / R * 6.2832, k = th * (.84 + Math.abs(Math.sin(b * 3 + u * 7 + P[0][0])) * .2 + (fbm(Math.cos(b) * 2 + u * 9, Math.sin(b) * 2 + P[0][1]) - .5) * .45), n = fr.normals[i], m = fr.binormals[i], cs = Math.cos(b) * k, sn = Math.sin(b) * k; A.push(o.x + n.x * cs + m.x * sn, o.y + n.y * cs + m.y * sn, o.z + n.z * cs + m.z * sn); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; I.push(a, b, a + R, b, b + R, a + R); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); G.setIndex(I); G.computeVertexNormals(); const m = this.mesh(G, this.iceM); this.iceM.side = THREE.DoubleSide; return m;
  }
  /** 上を歩ける根。x0〜x1 の間は上面を平らにし、両端は奥へ曲がって消える */
  walkRoot(x0, x1, y, t, ends = [1, 1]) {
    const S = 120, R = 22, A = [], I = [], L0 = 8, a = x0 - L0 * ends[0], b = x1 + L0 * ends[1];
    for (let i = 0; i <= S; i++) { const x = lerp(a, b, i / S), o = Math.max(x0 - x, x - x1, 0), side = x < x0 ? -1 : 1, bend = o * o * .16, cz = -bend * 1.1, cy = y - .05 * o * o, th = t * (.92 + noise(x * .35, y) * .3) * (o > 0 ? 1 + o * .05 : 1), flat = 1 - ss(0, 2.2, o), cap = Math.sqrt(Math.max(.0004, 1 - (1 - Math.min(1, Math.min(x - a, b - x) / 1.1)) ** 2));
      for (let j = 0; j < R; j++) { const w = j / R * 6.2832, c = Math.cos(w), s = Math.sin(w), k = th * cap * (.86 + Math.abs(Math.sin(w * 2.5 + x * .22)) * .18 + (fbm(c * 2 + x * .3, s * 2) - .5) * .4); let yy = cy - th * .72 + s * k * .95; const top = y + (noise(x * 1.4, c * 3) - .5) * .06 - Math.max(0, Math.abs(c * k) - 1.1) * .5; if (s > 0) yy = lerp(yy, Math.min(yy + .35, top), flat); A.push(x, yy, cz + c * k * 1.12); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const p = i * R + j, q = i * R + (j + 1) % R; I.push(p, p + R, q, q, p + R, q + R); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); G.setIndex(I); G.computeVertexNormals(); const m = this.mesh(G, this.iceM); this.iceM.side = THREE.DoubleSide; return m;
  }
  /** 木の節。綱を掛ける瘤 */
  knot(o, z = -.9) { const k = this.rock(o.x, o.y + .2, z, .95, .85, .8, 40 + o.x); k.material = this.iceM; const s = new THREE.Mesh(new THREE.TorusGeometry(.52, .12, 8, 22), new THREE.MeshBasicMaterial({ color: 0xffa12e, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(o.x, o.y, -.08); s.renderOrder = 4; this.add(s); const g = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xff9a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.position.set(o.x, o.y, .05); g.renderOrder = 4; this.add(g); this.knots.push([o, s, g]); }
  /** 第4層：岩山を割って下りる巨木の根。上下二本の道 */
  corridor() {
    const W = this.w, y = (x, z) => this.height(x, z), a = W.anc; this.knots = [];
    // 奥にそびえる幹。右へ行くほど近づく
    { const g = new THREE.CylinderGeometry(24, 33, 190, 72, 60, true, Math.PI * .55, Math.PI * .95), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const an = Math.atan2(v.x, v.z), k = 1 + (Math.abs(Math.sin(an * 11 + noise(an * 4, v.y * .03) * 3)) - .5) * .09 + (fbm(an * 7, v.y * .05) - .5) * .1; p.setXYZ(i, v.x * k, v.y, v.z * k); } g.computeVertexNormals(); const m = this.mesh(g, this.iceM, 168, 60, -52); m.rotation.y = Math.PI; m.castShadow = false; this.iceM.side = THREE.DoubleSide; }
    // 背景を渡る太い根。左は細く、右は太い
    for (const [P, t, e] of [
      [[[40, 34, -17], [26, 20, -15], [12, 12, -13], [0, 7, -12], [-10, -4, -12]], 1.5, .45], [[[62, 44, -18], [50, 26, -15], [38, 14, -13], [30, 2, -11], [27, -14, -10]], 2, .5],
      [[[88, 52, -19], [76, 34, -16], [68, 23, -13], [62, 8, -11], [60, -8, -10]], 2.3, .55], [[[112, 58, -20], [98, 40, -16], [88, 26, -14], [79, 10, -12], [74, -12, -11]], 2.8, .55],
      [[[138, 74, -24], [124, 52, -18], [114, 36, -14], [106, 24, -12], [97, 12, -13], [90, 1, -14]], 3.2, .5], [[[158, 90, -26], [148, 66, -20], [138, 48, -16], [124, 34, -14], [117, 6, -12]], 3.6, .5],
      [[[168, 78, -20], [160, 58, -15], [152, 47, -11], [146, 41, -8], [139, 34, -7]], 2.8, .4]]) this.root3(P, t, e);
    // 歩ける根
    const [l1, l2, l3] = W.c.terrain.ledges; this.walkRoot(l1.x0, l1.x1, l1.y, 1.5, [1, .35]); this.walkRoot(l2.x0, l2.x1, l2.y, 1.6, [.35, .1]);
    // 根の橋：片側で折れ上がっていて、リトが結ぶと下りる
    { const m = this.walkRoot(l3.x0 + 1, l3.x1, l3.y, 1.05, [.05, .05]), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) - l3.x1); p.setY(i, p.getY(i) - l3.y); } p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.position.set(l3.x1, l3.y, 0); this.span = m; m.userData.a = W.open.has(l3.gate) ? 1 : 0; }
    // 下の道の、根の扉（編んだ根の格子）
    const g = W.c.gates[0], base = W.floorAt(g.from), D = this.door = new THREE.Group(), up = this.root; this.root = D; for (let i = 0; i < 7; i++) { const z = -1.5 + i * .5; this.root3([[g.from + 1 + rr(-1, 1), g.height + 1, z], [g.from + 1 + rr(-1.2, 1.2), g.height * .66, z + rr(-.3, .3)], [g.from + 1 + rr(-1.2, 1.2), g.height * .33, z + rr(-.3, .3)], [g.from + 1 + rr(-1.1, 1.1), -.8, z]], .36, .9, 24); } for (const h of [2, 4.4, 6.8]) this.root3([[g.from - .6, h, -1.2], [g.from + .4, h + .7, .9], [g.from + 1.6, h - .3, 1.2], [g.from + 2.8, h + .5, -.8]], .26, .8, 20); this.root = up; D.position.y = base; D.userData.a = W.open.has(g.id) ? 1 : 0; this.add(D);
    for (const z of [-2.3]) this.root3([[g.from - .2, 13, z - 1.6], [g.from + .6, 10, z], [g.from + .3, 4, z], [g.from + (z < 0 ? -1 : .4), -1.5, z]], .62, 1.5, 30);
    // 支点
    for (const o of W.anchors) if (o.surface === 'bark') this.knot(o, o.id === 'anc_lift' ? -.7 : -.9);
    this.root3([[52, 40, -12], [45, 28, -7], [39.5, 17, -3.4], [37.2, 11.2, -1.4], [37.6, 8, -2.6]], 1.3, .45); this.root3([[74, 40, -12], [68, 30, -6], [63, 24.5, -2.6], [60, 22.6, -1.2], [57, 23.5, -2.5]], 1.1, .45); this.root3([[84, 46, -13], [76, 34, -7], [70.5, 26, -3], [68, 23.6, -1.4], [66, 20.5, -3]], 1.2, .45);
    this.root3([[136, 52, -13], [126, 38, -7], [121, 28, -3], [119, 25.2, -1.4], [116.5, 24, -3.2]], 1.4, .4); this.root3([[112, 30, -9], [105, 23.5, -4], [101, 19.8, -1.6], [98.6, 18.6, -1], [96, 19.6, -2.6]], 1, .5);
    this.root3([[141, 46, -9], [136, 38, -5], [132.8, 33, -2], [130.6, 31.7, -1], [128, 32.6, -3]], 1.1, .5); this.root3([[152, 60, -10], [146, 51, -5], [142.6, 45, -2], [140.4, 43.9, -1], [137.6, 40.9, -1.1], [135, 41.5, -3]], 1.2, .5);
    this.spire(a.anc_02.x + .4, -6, -28, 15, 2.2, 71); this.rock(a.anc_02.x + .2, a.anc_02.y + 1.5, -3, 1.25, .95, 3.2, 72); this.rock(a.anc_02.x + .4, a.anc_02.y + 2.1, -5, 1.8, 1.6, 2.1, 73);
    // リトの支点：根の橋を引く、古い観測杭と滑車
    { const o = a.anc_r1, b = W.floorAt(o.x); this.bm(o.x, b - .3, -1.3, o.x, o.y + 1.3, -1.3, .34); this.bm(o.x, o.y + .9, -1.3, o.x, o.y + .1, -.1, .16); this.wheels.push(this.wheel(o.x, o.y + 1.5, -1.1, .7)); this.wire([o.x, o.y + 2.1, -1.1], [l3.x0 + 1.4, 24, -1.6], .4); }
    // 分岐のしるし：節に巻いた綱と、二つの矢じり
    { const f = W.toW(W.c.split.at); this.root3([[f.x - 5, 17, -6], [f.x - 2, 10, -3.6], [f.x - .4, 5, -2.2], [f.x + .4, 1.5, -1.9], [f.x + 1.6, -1.4, -2.2]], 1.15, 1.1, 40); this.bm(f.x + 1.5, -.2, -.55, f.x + 1.5, 3, -.55, .14); const q = this.mesh(new THREE.TorusGeometry(1.0, .1, 8, 26), this.rust, f.x + .2, 3, -2); q.rotation.set(Math.PI / 2 - .2, .2, 0); for (const [dy, r] of [[2.6, .5], [1.2, -.4]]) { const b = this.mesh(new THREE.BoxGeometry(1.3, .36, .08), this.wood, f.x + 2.05, dy + .2, -.45); b.rotation.z = r; } }
    // 岩と、羊歯の株
    for (const [x, z, s, d] of [[-4, -2.8, 1.3, 2], [9, -3.2, 1.2, 4], [25, -3, 1.1, 6], [47, 1.6, .4, 7], [54, -3.2, 1.2, 9], [66, -3, 1, 11], [87, -3.1, 1.2, 13], [96, -3.2, 1, 14], [109, -3, 1.3, 15]]) this.rock(x, y(x, z) + s * .3, z, s * 1.1, s, s, d, rr(-.2, .2));
    { const F = new THREE.PlaneGeometry(.34, 1.25, 1, 5); F.translate(0, .62, 0); const p = F.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 1.25; p.setX(i, p.getX(i) * Math.sin(Math.min(1, h * 1.05 + .12) * 3.0)); p.setZ(i, h * h * .85); p.setY(i, p.getY(i) * (1 - h * .32)); } F.computeVertexNormals(); const L = []; for (let n = 0; n < 130; n++) { const x = rr(14, W.x1 - 4), z = rnd() < .6 ? rr(-6, -1.9) : rr(1.35, 1.8), yy = y(x, z); if (yy < -3 || Math.abs(y(x + .4, z) - yy) > .5) continue; for (let k = 0; k < 8; k++) L.push([x, yy - .05, z, k / 8 * 6.28 + rr(-.3, .3), rr(.55, 1.05)]); } const M = new THREE.InstancedMesh(F, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), L.length), O = new THREE.Object3D(), c = new THREE.Color(); L.forEach(([x, yy, z, r, s], i) => { O.position.set(x, yy, z); O.rotation.set(0, r, 0); O.scale.setScalar(s); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.setColorAt(i, c.setRGB(rr(.16, .3), rr(.34, .5), rr(.1, .18))); }); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; this.add(M); }
    // 記録の立て札
    for (const r of W.records) { this.bm(r.x, r.y - .2, -.9, r.x, r.y + 1.5, -.9, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.4, -.8).rotation.z = .06; }
    // 出口：幹へ続く、根の門
    const e = W.exit; for (const s of [-1, 1]) this.root3([[e.x + 6, e.y + 12, -4 + s * .6], [e.x + 4.6 + s * .8, e.y + 7, -2.6 + s * 1.2], [e.x + 3.6 + s * .7, e.y + 2.6, -.6 + s * 1.9], [e.x + 3.4 + s * .8, e.y - 1.4, s * 2.3]], .85, 1.2, 40);
  }
  // ---------- 第5層：樹皮の縦壁 ----------
  /** 幹の正面の奥行き。中ほどは平らで、両端は奥へ回り込む */
  trunkZ(x) { if (this.L.crown) return -20 + Math.sqrt(Math.max(0, 196 - (x - (this.L.trunkX ?? 30)) ** 2)); if (this.L.inner) { const t = Math.abs((x - 37) / 40); return Math.min(3.5, -13 + 13.5 * t ** 3.4); } const t = Math.min(1, Math.abs((x - 44) / 40)); return -4 - 32 * (1 - (1 - t ** 5) ** .2); }
  /** 幹から張り出した棚。fungus なら茸、そうでなければ木の瘤 */
  shelf(x0, x1, y, fungus, sd) {
    const c = (x0 + x1) / 2, a = (x1 - x0) / 2 + .25, zb = this.trunkZ(c) - 1.5, D = 1.55 - zb, N = 60, P = [], C = [], I = [], k = [[0, 0], [.35, 0], [.62, 0], [.82, 0], [.94, .0], [1, -.12], [1.01, -.32], [.97, -.5], [.8, -.75], [.55, -1.35], [.25, -2.3], [0, -3]];
    const col = fungus ? [[.23, .11, .055], [.30, .145, .065], [.40, .20, .08], [.27, .125, .055], [.50, .29, .12], [.86, .68, .44], [.90, .76, .54], [.92, .82, .64], [.82, .70, .52], [.72, .60, .44], [.6, .48, .36], [.5, .4, .3]] : null;
    k.forEach(([r, h], m) => { for (let i = 0; i <= N; i++) { const w = i / N * Math.PI, cs = Math.cos(w), sn = Math.sin(w), wob = 1 + (noise(cs * 2.4 + sd, sn * 2.4) - .5) * .10 * (r > .9 ? 1 : 0), x = c + Math.sign(cs) * Math.abs(cs) ** .5 * a * r * wob, z = zb + Math.abs(sn) ** .42 * D * (h < -.6 ? r ** .6 : r > 0 ? Math.max(r, .001) : 0) * (r > .9 ? wob : 1); P.push(x, y + h + (h === 0 ? (noise(x * 1.1 + sd, z * 1.1) - .5) * .07 : (noise(x * .8, z + sd) - .5) * .3), z); if (col) { const v = .82 + noise(x * 2.2, z * 2.2 + sd) * .4, q = col[m]; C.push(q[0] * v, q[1] * v, q[2] * v); } } });
    for (let m = 0; m < k.length - 1; m++) for (let i = 0; i < N; i++) { const p = m * (N + 1) + i; I.push(p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (col) G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); this.mesh(G, fungus ? this.capM : this.iceM);
  }
  wall() {
    const W = this.w, T = W.c.terrain; this.knots = []; this.plates = []; this.capM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.iceM.side = THREE.DoubleSide;
    // 幹の壁
    { const nx = 150, ny = 150, P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = 44 + 40 * Math.sin((i / nx - .5) * Math.PI), y = lerp(-42, 142, j / ny), t = Math.abs((x - 44) / 40), groove = Math.abs(noise(x * .42 + noise(x * .2, y * .04) * 2.4, y * .035) - .5) * 2, big = fbm(x * .11 + 7, y * .05); const z = this.trunkZ(x) + (groove - .62) * 2.5 + (big - .52) * 6 + (noise(x * .09, y * .02 + 5) - .5) * 3 + (noise(x * 1.5, y * .22) - .5) * .5 - 1.1 + Math.max(0, 14 - y) * .02 * (1 - t); P.push(x, y, z > -2.6 ? -2.6 + (z + 2.6) * .12 : z); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i; I.push(p, p + 1, p + nx + 1, p + 1, p + nx + 2, p + nx + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); const M = this.rockMat(this.L, false, 1); M.color.setRGB(.60, .56, .55); M.side = THREE.DoubleSide; const m = this.mesh(G, M); m.castShadow = false; }
    T.ledges.forEach((l, i) => this.shelf(l.x0, l.x1, l.y, [1, 0, 1, 1, 0, 1, 0][i], i * 3.7 + 2));
    // 飾りの小さな茸。踏めない所（奥の壁）にだけ付ける
    for (let i = 0; i < 46; i++) { const x = rr(9, 79), y = rr(4, 118); if (T.ledges.some(l => x > l.x0 - 3 && x < l.x1 + 3 && y > l.y - 4 && y < l.y + 6)) continue; const n = 1 + Math.floor(rr(0, 3.9)); for (let k = 0; k < n; k++) { const r = rr(.35, 1.0) * (1 - k * .15), g = new THREE.SphereGeometry(r, 16, 6, 0, 6.283, 0, 1.5); g.scale(1, .34, .9); const q = g.attributes.position, C = []; for (let v = 0; v < q.count; v++) { const e = Math.hypot(q.getX(v), q.getZ(v) / .9) / r, b = .7 + .3 * Math.sin(e * 16); C.push(lerp(.55, 1, e ** 4) * b, lerp(.33, .86, e ** 4) * b, lerp(.18, .62, e ** 4) * b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); this.mesh(g, this.capM, x + rr(-.7, .7), y - k * rr(.6, .9), this.trunkZ(x) + .35); } }
    // 節と、剥がれかけの樹皮
    for (const o of W.anchors) {
      const tz = this.trunkZ(o.x); if (o.peel) { const g = new THREE.CylinderGeometry(1.5, 1.5, 4.6, 14, 10, true, -.62, 1.24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), e = .82 + noise(p.getX(i) * 3 + o.x, y * 1.4) * .34; p.setX(i, p.getX(i) * e); p.setZ(i, p.getZ(i) - 1.5 + (y < 0 ? y * y * .06 : 0)); } g.computeVertexNormals(); g.translate(0, -2.3, 0); const m = this.mesh(g, this.iceM, o.x, o.y + 2.4, -.35); this.plates.push([o, m]); this.root3([[o.x + .5, o.y + 3.4, tz], [o.x + .2, o.y + 2.7, -2.4], [o.x, o.y + 1.9, -.8]], .55, .5, 20); }
      else { this.knot(o); this.root3([[o.x + 1.4, o.y + 3.2, tz], [o.x + .8, o.y + 1.6, Math.min(-2.6, tz * .6)], [o.x, o.y + .4, -1], [o.x - 1.2, o.y - .5, -2.4]], .75, .5, 30); }
    }
    // 幹の両わきから空へ伸びる枝
    for (const [P, t, e] of [[[[10, 30, -14], [0, 38, -12], [-12, 41, -13], [-24, 50, -15]], 2.2, .35], [[[78, 56, -14], [90, 63, -12], [102, 65, -13], [118, 74, -16]], 2.6, .35], [[[12, 70, -14], [-2, 78, -13], [-18, 80, -16]], 1.8, .3], [[[76, 88, -14], [92, 98, -14], [112, 100, -18]], 2.4, .3], [[[16, 9, -6], [9, 4, -3.4], [2, .8, -3], [-6, -1.6, -4]], 1.7, .5], [[[24, 6, -4], [18, 0, -1.6], [15, -7, .2], [14, -20, 1]], 1.6, .8]]) this.root3(P, t, e);
    this.hangMoss(T.ledges); this.breathHoles();
    for (const r of W.records) { this.bm(r.x, r.y - .2, -.9, r.x, r.y + 1.5, -.9, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.4, -.8).rotation.z = .06; }
    // 帆：棚に立てかけてあるものと、手に持って張るもの
    this.sailM = this.sailMesh(); this.sailM.visible = false; const k = W.pickups[0]; this.pitId = k.id; this.pit = this.sailMesh(); this.pit.position.set(k.x, k.y + .9, -1); this.pit.rotation.set(.25, 0, 1.25); this.pit.scale.setScalar(.7);
    // 出口：幹に開いた、虚の入口
    const e = W.exit, x = e.x + 1.2, tz = this.trunkZ(x) + 1.3; const m = new THREE.ShaderMaterial({ uniforms: {}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){vec2 q=u-vec2(.5,.46);float d=length(q*vec2(1.,1.1))*2.;vec3 c=mix(vec3(1.,.82,.48),vec3(.36,.17,.06),smoothstep(0.,.62,d));c=mix(c,vec3(.05,.025,.015),smoothstep(.5,1.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }); const o = new THREE.Mesh(new THREE.CircleGeometry(1, 40), m); o.position.set(x, e.y + 3, tz); o.scale.set(2.7, 3.7, 1); this.add(o);
    for (const s of [-1, 1]) { this.root3([[x + s * .2, e.y + 7.6, tz - .4], [x + s * 2.7, e.y + 5.8, tz + .5], [x + s * 3.2, e.y + 2.4, tz + .9], [x + s * 2.9, e.y - 1, tz + 1.3]], .8, 1.2, 40); this.root3([[x + s * 5, e.y + 9, tz - 1], [x + s * 4.3, e.y + 5, tz + .2], [x + s * 4.6, e.y + 1, tz + 1.1], [x + s * 6, e.y - 1, tz + 1]], .6, 1.1, 40); }
    this.mkPuffs();
  }
  /** 棚から垂れる苔 */
  hangMoss(ledges) {
    { const g = new THREE.PlaneGeometry(.09, 1, 1, 10); g.translate(0, -.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = -p.getY(i); p.setX(i, p.getX(i) * (.55 + Math.abs(Math.sin(h * 17)) * .75) * (1 - h * h * .7) + Math.sin(h * 5) * .05 * h); } const L = []; for (const l of ledges) for (let i = 0; i < 46; i++) L.push([rr(l.x0, l.x1), l.y - rr(.35, .7), rr(-.6, 1.4), rr(.4, 1) * rr(.5, 3.4)]); const M = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), L.length), O = new THREE.Object3D(), c = new THREE.Color(); L.forEach(([x, y, z, h], i) => { O.position.set(x, y, z); O.rotation.set(0, rr(-.8, .8), rr(-.05, .05)); O.scale.set(rr(.7, 1.8), h, 1); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.setColorAt(i, c.setRGB(rr(.10, .2), rr(.17, .27), rr(.05, .1))); }); M.castShadow = true; M.frustumCulled = false; this.add(M); }
  }
  /** 吐く息の穴と、昇る風の筋 */
  breathHoles() { const W = this.w;
    this.columns = W.winds.filter(z => z.up).map(z => { const x = (z.x0 + z.x1) / 2, y = z.y0 + 1, tz = this.trunkZ(x); if (!this.L.isles) { const h = this.mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x140c08 }), x, y + 1.5, tz + .7); h.scale.set(1.5, 2.3, 1); h.castShadow = false; for (const s of [-1, 1]) this.root3([[x, y + 4.4, tz + .3], [x + s * 1.9, y + 3, tz + .9], [x + s * 1.9, y, tz + .9], [x, y - 1.4, tz + .3]], .5, 1, 30); } const n = 70, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfffbe6, transparent: true, opacity: 0, depthWrite: false, fog: false }), n); m.frustumCulled = false; m.renderOrder = 6; this.add(m); return { z, m, p: Array.from({ length: n }, () => [rnd(), rnd(), rr(-1.8, 1.6), rr(.7, 1.3), rr(1.2, 3.6), rr(0, 6)]) }; });
  }
  mkPuffs() { this.puffs = Array.from({ length: 5 }, () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false })); q.renderOrder = 9; this.add(q); return { q, t: 9 }; }); this.puffT = 0; }
  // ---------- 第6層：虚の空洞 ----------
  /** 刻みの模様。線と輪だけで作った、読めない文字 */
  glyphs(cols, rows, sd) {
    const c = document.createElement('canvas'), z = 64; c.width = cols * z; c.height = rows * z; const x = c.getContext('2d'); let r = sd; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { x.save(); x.translate((i + .5) * z, (j + .5) * z); x.lineWidth = 4.5; const k = Math.floor(R() * 5), q = 19; x.beginPath(); if (k === 0) { x.arc(0, 0, q * .7, 0, 6.3); x.moveTo(0, -q); x.lineTo(0, q); } else if (k === 1) { x.moveTo(-q, q); x.lineTo(-q, -q); x.lineTo(q, -q); x.moveTo(0, -q * .2); x.lineTo(q, -q * .2); x.lineTo(q, q); } else if (k === 2) { x.moveTo(-q, -q); x.lineTo(0, 0); x.lineTo(q, -q); x.moveTo(0, 0); x.lineTo(0, q); x.moveTo(-q * .6, q); x.lineTo(q * .6, q); } else if (k === 3) { x.arc(0, q * .3, q * .75, 3.14, 6.28); x.moveTo(-q, q * .3); x.lineTo(q, q * .3); x.moveTo(0, q * .3); x.lineTo(0, q); } else { x.rect(-q * .75, -q * .75, q * 1.5, q * 1.5); x.moveTo(-q * .75, q * .75); x.lineTo(q * .75, -q * .75); } if (R() < .5) { x.moveTo(q * .9, q); x.arc(q * .75, q, 2, 0, 6.3); } x.stroke(); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  glowMat(t, color = 0xffb450) { return new THREE.MeshBasicMaterial({ map: t, alphaMap: null, color, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); }
  /** 光の柱。休むと息が早く戻る所に立てる */
  shafts() { const W = this.w; const mk = (x, y0, y1, w, o, lean, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: this.U.t, o: { value: o }, n: { value: this.tex.noise } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,o;uniform sampler2D n;varying vec2 u;void main(){float a=smoothstep(0.,.32,u.x)*smoothstep(1.,.68,u.x)*smoothstep(0.,.10,u.y)*smoothstep(1.,.7,u.y);float k=texture2D(n,vec2(u.x*.9+t*.004,u.y*.12-t*.006)).r;gl_FragColor=vec4(' + (this.L.night ? 'vec3(.42,.58,1.)' : 'vec3(1.,.83,.52)') + '*a*(.45+k*.8)*o,1.);}' })); const p = m.geometry.attributes.position; p.setXYZ(0, x - w * .38 + lean, y1, z); p.setXYZ(1, x + w * .38 + lean, y1, z); p.setXYZ(2, x - w / 2, y0, z); p.setXYZ(3, x + w / 2, y0, z); m.frustumCulled = false; m.renderOrder = 5; this.add(m); }; this.beams = 1; for (const [a, b, y0, , ln] of W.c.lights) { const y = W.ledgeAt((a + b) / 2, y0 + 3); mk((a + b) / 2, y - .2, y + 46, b - a + 1.5, this.L.crown ? .2 : .55, ln, -1.6); mk((a + b) / 2 + .6, y - .2, y + 46, (b - a) * .55, this.L.crown ? .16 : .42, ln * 1.05, .4); const g = new THREE.Mesh(new THREE.PlaneGeometry(b - a + 2.4, 3.6), new THREE.MeshBasicMaterial({ map: this.dot(), color: this.L.night ? 0x7f9cff : 0xffcf85, transparent: true, opacity: this.L.crown ? .4 : .75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.rotation.x = -Math.PI / 2; g.position.set((a + b) / 2, y + .06, -.2); g.renderOrder = 3; this.add(g); } return mk; }
  hollowRoom() {
    const W = this.w, T = W.c.terrain; this.knots = []; this.plates = []; this.capM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.iceM.side = THREE.DoubleSide; this.sailM = this.sailMesh(); this.sailM.visible = false; this.mkPuffs();
    // 内壁。縦に波打ち、ところどころに外の光が漏れる
    { const nx = 150, ny = 140, P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-14, 90, i / nx), y = lerp(-46, 132, j / ny), g = Math.abs(noise(x * .30 + noise(x * .2, y * .04) * 2, y * .03) - .5) * 2; P.push(x + (noise(y * .06, 3) - .5) * 5, y, this.trunkZ(x) + (g - .6) * 3 + (fbm(x * .1 + 3, y * .05) - .5) * 5 - 1.4); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i; I.push(p, p + 1, p + nx + 1, p + 1, p + nx + 2, p + nx + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); const M = this.rockMat(this.L, false, 1); M.color.setRGB(.62, .56, .54); M.side = THREE.DoubleSide; const m = this.mesh(G, M); m.castShadow = false; }
    const solid = T.ledges.filter(l => !l.ring); solid.forEach((l, i) => this.shelf(l.x0, l.x1, l.y, [0, 1, 0, 0, 1, 0][i], i * 5.1 + 4)); this.hangMoss(solid); this.breathHoles();
    // 響き棚：壁の奥から、刻みのある石がせり出す
    const stone = this.matS, top = this.glyphs(6, 2, 77), face = this.glyphs(6, 1, 31); this.slabs = T.ledges.filter(l => l.ring).map((l, i) => {
      const c = (l.x0 + l.x1) / 2, w = l.x1 - l.x0, zb = Math.min(-3.2, this.trunkZ(c)) - .2, D = 1.5 - zb, g = new THREE.Group(); g.position.set(c, l.y, 0); const b = new THREE.Mesh(new THREE.BoxGeometry(w, .62, D, 6, 1, 10), stone); b.position.set(0, -.31, 1.5 - D / 2); b.castShadow = b.receiveShadow = true; g.add(b); const rim = new THREE.Mesh(new THREE.BoxGeometry(w + .22, .2, .3), stone); rim.position.set(0, -.52, 1.42); rim.castShadow = true; g.add(rim);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w * .96, .52), this.glowMat(face)); f.position.set(0, -.27, 1.53); g.add(f); const t = new THREE.Mesh(new THREE.PlaneGeometry(w * .94, w * .32), this.glowMat(top)); t.rotation.x = -Math.PI / 2; t.position.set(0, .03, .55); g.add(t); this.add(g);
      // 石が収まる枠。引っ込んでいる間も、場所が分かる
      const fr = new THREE.Group(); fr.position.set(c, l.y - .31, zb + .55); for (const [x, y, a, h] of [[0, .62, w + 1, .42], [0, -.62, w + 1, .42], [-w / 2 - .3, 0, .42, 1.6], [w / 2 + .3, 0, .42, 1.6]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(a, h, 1.1), stone); q.position.set(x, y, 0); q.castShadow = q.receiveShadow = true; fr.add(q); } const e = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.02, .62), this.glowMat(face)); e.position.set(0, 0, .75); fr.add(e); this.add(fr); return { l, g, f, t, e, D };
    });
    // 壁の大きな刻みの帯。波が触れると明るくなる
    this.bands = []; for (const [x, y, w, h, c, r, sd] of [[13, 7, 11, 3.6, 6, 2, 11], [30, 15, 13, 3.2, 8, 2, 23], [60, 22, 5, 14, 2, 6, 41], [51, 37, 12, 5, 7, 3, 53], [14, 40, 9, 3, 6, 2, 61], [27, 67, 13, 5, 8, 3, 71], [52, 66, 11, 3.4, 7, 2, 83], [44, 95, 15, 3.6, 9, 2, 97]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 12, 4), this.glowMat(this.glyphs(c, r, sd), 0xe0a85c)); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, this.trunkZ(x + p.getX(i)) + 1.35); m.position.set(x, y, 0); m.renderOrder = 1; this.add(m); this.bands.push({ m, x, y }); }
    // 垂れた根と支点
    for (const o of W.anchors) { this.knot(o); this.root3([[o.x + 2.6, o.y + 34, -9], [o.x + 1.4, o.y + 18, -5], [o.x + .3, o.y + 6, -2], [o.x, o.y + .5, -1], [o.x - .7, o.y - 1.6, -1.6]], .9, .5, 50); }
    for (const [P, t, e] of [[[[6, 70, -4], [14, 50, -8], [10, 28, -5], [4, 8, -3], [6, -10, -6]], 1.7, .8], [[[66, 60, -3], [58, 44, -9], [66, 26, -5], [70, 6, -3], [64, -14, -5]], 1.9, .8], [[[20, 118, -9], [30, 100, -11], [24, 84, -10], [10, 72, -5], [3, 62, -1]], 1.6, .5], [[[62, 120, -6], [70, 104, -2.5], [66, 92, -4], [71, 74, -1.5]], 1.3, .6], [[[-4, 13, -2], [3, 7, -3], [9, 3.5, -3.4], [15, .4, -3.4], [20, -3, -4]], 1.3, .6]]) this.root3(P, t, e);
    // 光る茸
    { const L = []; const spots = []; for (let i = 0; i < 40; i++) { const x = rr(3, 71), y = rr(1, 100); spots.push([x, y, this.trunkZ(x) + .8]); } for (const l of solid) for (let i = 0; i < 3; i++) spots.push([rr(l.x0 + .5, l.x1 - .5), l.y - .05, rr(-3.4, -1.9)]); for (let i = 0; i < 5; i++) spots.push([rr(3, 22), 0, rr(-3.6, -2)]); for (const [x, y, z] of spots) for (let k = 0; k < 4; k++) L.push([x + rr(-.6, .6), y + (z < -4 || z > -1 ? rr(-.8, .8) : 0), z + rr(-.3, .3), rr(.1, .27)]); const G = new THREE.SphereGeometry(1, 12, 6, 0, 6.283, 0, 1.6); G.scale(1, .75, 1); const M = new THREE.InstancedMesh(G, new THREE.MeshLambertMaterial({ color: 0x8fe6d2, emissive: 0x2f9c92 }), L.length), S = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .22, 1, 6), new THREE.MeshLambertMaterial({ color: 0xcfe8dc, emissive: 0x1a4a48 }), L.length), O = new THREE.Object3D(); L.forEach(([x, y, z, r], i) => { O.position.set(x, y + r * 1.5, z); O.scale.setScalar(r); O.updateMatrix(); M.setMatrixAt(i, O.matrix); O.position.y = y + r * .7; O.scale.set(r, r * 1.7, r); O.updateMatrix(); S.setMatrixAt(i, O.matrix); }); M.frustumCulled = S.frustumCulled = false; this.add(M); this.add(S); const gm = new THREE.MeshBasicMaterial({ map: this.dot(), color: 0x3fd6c0, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); for (const [x, y, z] of spots) { const g = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), gm); g.position.set(x, y + .3, z + .5); this.add(g); } }
    // 光の柱：頭上の割れ目から、斜めに
    { const mk = this.shafts(); mk(38, -26, 118, 22, .16, 7, -9); mk(27, 4, 122, 7, .16, 15, -8); }
    // 記録：刻みのある石板
    W.records.forEach((r, i) => { const b = this.mesh(new THREE.BoxGeometry(1.5, 1.9, .34), stone, r.x, r.y + .9, -1.05); b.rotation.z = i ? -.05 : .04; const g = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), this.glowMat(this.glyphs(3, 4, 7 + i * 9), 0xffc878)); g.position.set(r.x, r.y + .95, -.86); this.add(g); g.material.opacity = .75; if (i) { this.hollow = new THREE.Group(); this.root.remove(b, g); this.hollow.add(b, g); this.add(this.hollow); } });
    // 出口：外の光が入る割れ目
    const e = W.exit, x = e.x - 1.5, tz = this.trunkZ(x) + 2.4; { const m = new THREE.ShaderMaterial({ uniforms: {}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){vec2 q=u-vec2(.5,.42);float d=length(q*vec2(1.,.9))*2.;vec3 c=mix(vec3(.86,.90,.84),vec3(.36,.60,.80),smoothstep(0.,.8,d));c*=.86+.14*u.y;c=mix(c,vec3(.70,.50,.26),smoothstep(.74,1.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }); const o = new THREE.Mesh(new THREE.CircleGeometry(1, 40), m); o.position.set(x, e.y + 5, tz); o.scale.set(3.6, 6.4, 1); o.rotation.z = -.12; this.add(o); const g = new THREE.Mesh(new THREE.PlaneGeometry(22, 26), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xfff0cf, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.position.set(x, e.y + 5, tz + 1.6); g.renderOrder = 4; this.add(g); }
    for (const s of [-1, 1]) this.root3([[x + s * .5, e.y + 12.6, tz - .4], [x + s * 3.8, e.y + 9, tz + .6], [x + s * 4.3, e.y + 4, tz + 1], [x + s * 4, e.y - 1.4, tz + 1.4]], 1.2, 1.2, 40);
  }
  // ---------- 第7層：枝渡りの冠 ----------
  /** 葉の形。中ほどで折れた、先の細い一枚 */
  leafGeo() { const g = new THREE.PlaneGeometry(.62, 1, 2, 3); g.translate(0, .5, 0); const p = g.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const h = p.getY(i), x = p.getX(i); p.setX(i, x * Math.sin(Math.min(1, h * .92 + .07) * Math.PI) ** .7); p.setZ(i, Math.abs(x) * .45 - h * h * .28); const v = x ? 1 : .72; C.push(v, v, v); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
  /** 葉の束をまとめて植える。L: [x, y, z, 大きさ, 色の組]。風と時間でゆれる */
  leaves(L, parent) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), U = this.U; m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.uniforms.uG = U.g; s.vertexShader = 'uniform float uT,uG;varying float vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 q0=instanceMatrix*vec4(0.,0.,0.,1.);float k=position.y*(sin(uT*1.7+q0.x*.9+q0.y*.7)*.10+sin(uT*4.3+q0.x*3.)*.04*(1.+uG*5.)+uG*.3);transformed.x+=k;transformed.z+=k*.5;vL=position.y;'); s.fragmentShader = 'varying float vL;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*${this.L.snow ? 'vec3(.16,.20,.26)' : this.L.gold ? 'vec3(.42,.26,.08)' : 'vec3(.34,.36,.10)'}*(.35+vL*.8);\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'leaf' + (this.L.snow || 0) + (this.L.gold || 0); const M = new THREE.InstancedMesh(this.leafG ||= this.leafGeo(), m, L.length), O = new THREE.Object3D(), c = new THREE.Color(); L.forEach(([x, y, z, s, k = 0, side, dx], i) => { O.position.set(x, y, z); if (side === undefined) O.rotation.set(rr(-1.2, .9), rr(-1.3, 1.3), rr(-2.4, 2.4)); else O.rotation.set(rr(-.5, .5), rr(-.6, .6), -Math.sign(dx) * (1.75 + side * rr(.55, 1.0))); O.scale.setScalar(s); O.updateMatrix(); M.setMatrixAt(i, O.matrix); const v = rr(.7, 1.15), t = noise(x * .12 + 4, y * .12); M.setColorAt(i, this.L.snow ? (k === 1 ? c.setRGB(.30 * v, .42 * v, .56 * v) : k === 4 ? c.setRGB(.62 * v, .40 * v, .22 * v) : c.setRGB((.62 + t * .2) * v, (.76 + t * .1) * v, .90 * v)) : this.L.gold ? (k === 1 ? c.setRGB(.34 * v, .17 * v, .10 * v) : c.setRGB((.66 + t * .2) * v, (.26 + t * .30) * v, .09 * v)) : k === 3 ? c.setRGB(.74 * v, .84 * v, .92 * v) : k === 2 ? c.setRGB(.44 * v, .72 * v, .20 * v) : k === 1 ? c.setRGB(.10 * v, .20 * v, .10 * v) : c.setRGB((.17 + t * .36) * v, (.36 + t * .16) * v, .11 * v)); }); M.castShadow = M.receiveShadow = true; (parent || this.root).add(M); return M;
  }
  /** 頭巾をかぶった、顔の見えない人影。歩く4コマと、座る1コマ */
  shadeTex() {
    const c = document.createElement('canvas'), Z = 128; c.width = Z * 5; c.height = 160; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#fff';
    for (let i = 0; i < 5; i++) { x.save(); x.translate(i * Z + 60, 0); const sit = i === 4, w = [.9, .25, -.9, -.25][i] || 0, by = sit ? 34 : i % 2 ? 2 : 0; x.lineWidth = 11;
      const leg = (a, k) => { x.beginPath(); x.moveTo(0, 100 + by); x.lineTo(a * 13 + 4, 126 + by * .5); x.lineTo(a * 25 - k * 8, 152); x.lineTo(a * 25 - k * 8 + 8, 153); x.stroke(); }; if (sit) { x.beginPath(); x.moveTo(-4, 138); x.lineTo(26, 128); x.lineTo(30, 152); x.lineTo(38, 153); x.stroke(); } else { leg(w, w < 0 ? 1 : 0); leg(-w, w > 0 ? 1 : 0); }
      x.translate(0, by); if (sit) x.rotate(.16); x.beginPath(); x.moveTo(-6, 44); x.quadraticCurveTo(-26, 74, -24 - w * 3, 116); x.quadraticCurveTo(-4, 122, 19, 113); x.quadraticCurveTo(20, 76, 12, 46); x.closePath(); x.fill(); x.beginPath(); x.ellipse(4, 32, 15, 17, .1, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(-9, 26); x.quadraticCurveTo(-22, 34, -13, 50); x.lineTo(8, 50); x.closePath(); x.fill();
      x.beginPath(); x.ellipse(-24, 72, 12, 19, .1, 0, 6.3); x.fill(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .4; x.beginPath(); x.ellipse(11, 33, 6, 9, .1, 0, 6.3); x.fill(); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.repeat.set(1 / 5, 1); return t;
  }
  /** 小枝。先へ垂れながら、葉を左右に付ける。p は付け根、d は伸びる向き */
  spray(Lf, Tw, x, y, z, dx, len, big, k) {
    const n = Math.round(len * 6 / big) + 3, up = rr(.05, .55), dz = rr(-.35, .5); let px = x, py = y, pz = z; for (let i = 1; i <= 5; i++) { const u = i / 5, qx = x + dx * len * u, qy = y + (up * u - u * u * .75) * len * .8, qz = z + dz * len * u; Tw.push([px, py, pz, qx, qy, qz, .075 * big * (1.15 - u)]); px = qx; py = qy; pz = qz; }
    for (let i = 0; i < n; i++) { const u = .12 + .88 * i / (n - 1); Lf.push([x + dx * len * u, y + (up * u - u * u * .75) * len * .8, z + dz * len * u, big * rr(.6, .95) * (1.15 - u * .4), k, i === n - 1 ? 0 : i % 2 ? 1 : -1, dx]); }
  }
  twigs(Tw) { const M = new THREE.InstancedMesh(new THREE.CylinderGeometry(.8, 1, 1, 5), new THREE.MeshLambertMaterial({ color: 0x4a3520 }), Tw.length), O = new THREE.Object3D(), Y = new V3(0, 1, 0), d = new V3(); Tw.forEach(([a, b, c, e, f, g, t], i) => { d.set(e - a, f - b, g - c); const l = d.length(); O.position.set((a + e) / 2, (b + f) / 2, (c + g) / 2); O.quaternion.setFromUnitVectors(Y, d.normalize()); O.scale.set(t, l * 1.06, t); O.updateMatrix(); M.setMatrixAt(i, O.matrix); }); M.castShadow = true; return this.add(M); }
  /** 場所ごとの区切りに分ける。画面の外の区切りは描かれない */
  tiles(L) { const m = new Map(); for (const q of L) { const k = Math.floor(q[0] / 18) + ',' + Math.floor(q[1] / 14); (m.get(k) || m.set(k, []).get(k)).push(q); } return [...m.values()]; }
  /** 樹冠の土台。幹、歩ける枝、葉、奥の枝、雲海（第7・8層で共通） */
  boughs(solid) {
    const X = this.L.trunkX ?? 30, dn = this.L.sparse ? .4 : this.L.snow ? .5 : 1, Lf = [], Tw = []; this.leafG = null;
    // 幹
    { const g = new THREE.CylinderGeometry(11.6, 16.4, 190, 80, 90, true, -Math.PI * .56, Math.PI * 1.12), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const an = Math.atan2(v.x, v.z), k = 1 + (Math.abs(Math.sin(an * 9 + noise(an * 4, v.y * .04) * 4)) - .6) * .10 + (fbm(an * 6 + 9, v.y * .07) - .5) * .16; p.setXYZ(i, v.x * k, v.y, v.z * k); } g.computeVertexNormals(); const M = this.rockMat(this.L, false, 1); M.color.setRGB(.66, .63, .62); M.side = THREE.DoubleSide; const m = this.mesh(g, M, X, 48, -20); m.castShadow = false; this.trunkM = m; }
    // 歩ける枝と、幹へつながる付け根
    solid.forEach((l, i) => {
      const c = (l.x0 + l.x1) / 2, right = c > X, t = 1.05 + (l.x1 - l.x0) * .035, near = [.95, .45]; this.walkRoot(l.x0, l.x1, l.y, t, right ? near : [.45, .95]);
      const bx = right ? l.x0 - 7.2 : l.x1 + 7.2, s = right ? 1 : -1, tx = clamp(bx - s * 14, X - 10, X + 10); this.root3([[bx + s * 1.2, l.y - 2.6, -8.6], [bx - s * 1.6, l.y - 3.8, -11], [lerp(bx, tx, .55), l.y - 6.5, -13.5], [tx, l.y - 11, -13]], t * 1.15, 1.6, 46);
      // 葉：枝の奥と先、足もとの下
      for (let k = 0; k < 15 * dn; k++) { const x = rr(l.x0 - 1, l.x1 + 1); this.spray(Lf, Tw, x, l.y - .3, -1.5, rnd() < .5 ? -1 : 1, rr(1.6, 3.4), rr(.7, 1), 0); }
      for (let k = 0; k < (this.L.sparse ? 2 : dn < 1 ? 4 : 5); k++) { // 枝の奥から立ち上がる中枝。葉の小枝は、必ずこれに付ける
        const d = rnd() < .5 ? 1 : -1; let x = lerp(l.x0 + .5, l.x1 - .5, (k + rr(.2, .8)) / 5), y = l.y - .7, z = -1.7, vx = d * rr(.15, .5), vy = 1; const n = 7, st = rr(.75, 1.15); for (let j = 0; j < n; j++) { const nx = x + vx * st, ny = y + vy * st, nz = z - rr(.35, .8); Tw.push([x, y, z, nx, ny, nz, .20 * (1.1 - j / n)]); x = nx; y = ny; z = nz; vx = clamp(vx + d * rr(.05, .3), -1.2, 1.2); vy = Math.max(.12, vy - rr(.05, .2)); if (j > 1) for (const q of [-1, 1]) this.spray(Lf, Tw, x, y, z, q * d, rr(1.6, 3.2), rr(.8, 1.25), z < -4 ? 1 : 0); }
        this.spray(Lf, Tw, x, y, z, d, 3, 1.2, 1); }
      for (let k = 0; k < 6; k++) this.spray(Lf, Tw, rr(l.x0, l.x1), l.y - 1.5, .7, rnd() < .5 ? -1 : 1, rr(1.2, 2.2), rr(.55, .85), 0);
      { const tip = right ? l.x1 : l.x0; for (let k = 0; k < 7; k++) this.spray(Lf, Tw, tip + rr(-.6, .6), l.y - rr(.4, 1.3), rr(-1.6, .4), s, rr(1.4, 2.8), rr(.7, 1), k % 3 ? 0 : 2); }
      for (let k = 0; k < 26; k++) Lf.push([rr(l.x0, l.x1), l.y - .08, rnd() < .7 ? rr(-1.9, -1.1) : rr(.95, 1.25), rr(.16, .4), 2]);
    });
    // 奥を渡る枝。どれも道に見えて、つながっていない
    for (const [P, t, e] of [[[[44, 4, -15], [60, 10, -17], [82, 9, -16], [112, 17, -19]], 2.1, .3], [[[42, 30, -15], [62, 33, -18], [86, 45, -17], [116, 49, -20]], 2.3, .3], [[[42, 54, -14], [58, 60, -16], [78, 58, -17], [108, 69, -20]], 2.0, .25], [[[18, 26, -14], [4, 30, -15], [-10, 27, -15], [-30, 36, -18]], 2.0, .3], [[[18, 66, -13], [4, 73, -14], [-14, 72, -15], [-32, 82, -18]], 1.9, .3], [[[40, 82, -14], [56, 93, -15], [80, 104, -14], [104, 108, -18]], 2.0, .3], [[[20, 90, -14], [6, 98, -13], [-14, 101, -16]], 1.7, .3], [[[88, 45, -16], [90, 53, -14], [96, 60, -14], [97, 70, -15]], .9, .3]]) { if (X !== 30) for (const q of P) q[0] = X + 30 - q[0]; this.root3(P, t, e, 60); const c = new THREE.CatmullRomCurve3(P.map(q => new V3(...q))); for (let k = 0; k < (this.L.sparse ? 14 : 34); k++) { const q = c.getPoint(rr(.15, 1)); this.spray(Lf, Tw, q.x, q.y + rr(-1, 1.6), q.z + rr(0, 2), rnd() < .5 ? -1 : 1, rr(3, 6), rr(1.3, 2.1), k % 3 ? 1 : 0); } }
    for (const q of this.tiles(Lf)) this.leaves(q).computeBoundingSphere(); for (const q of this.tiles(Tw)) this.twigs(q).computeBoundingSphere(); if (!this.L.snow && !this.L.sparse) this.hangMoss(solid); this.breathHoles(); this.shafts();
    this.cloudSea();
  }
  /** 同じ材質の部品を1つの形にまとめて、描く回数を減らす */
  fuse(list, parent) {
    const by = new Map(); for (const o of list) if (o.isMesh && !o.isInstancedMesh) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o);
    for (const [mat, L] of by) { if (L.length < 2) continue; const uv = L.every(o => o.geometry.attributes.uv), P = [], N = [], U = [], I = [], v = new V3(), nm = new THREE.Matrix3(); for (const o of L) { o.updateMatrix(); nm.getNormalMatrix(o.matrix); const g = o.geometry, a = g.attributes, b = P.length / 3; for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); if (uv) U.push(a.uv.getX(i), a.uv.getY(i)); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < a.position.count; i++) I.push(b + i); o.parent.remove(o); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (uv) G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); const m = new THREE.Mesh(G, mat); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; m.renderOrder = L[0].renderOrder; parent.add(m); }
  }
  /** 昔の足場。鏡に映る間だけ見える */
  oldSteps() {
    // 昔の足場：丸太に板を渡して、綱で縛ったもの。折れた付け根と綱の切れ端は、いまも残る
    const mk = c => new THREE.MeshLambertMaterial({ map: this.tex.wood, color: c, emissive: 0x9db6d2, emissiveMap: this.tex.wood, transparent: true, opacity: 0 }); this.pastM = [mk(0xffffff), mk(0xffffff)]; this.pastM[0].color.setRGB(2.5, 2.55, 2.7); this.pastM[1].color.setRGB(1.7, 1.75, 1.9); this.pastM.forEach((m, i) => m.emissiveIntensity = i ? 1.1 : 1.9); const edge = this.pastE = new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xd8ecff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const bark = this.iceM, rope = new THREE.MeshLambertMaterial({ color: 0xb9a57c }); this.past = this.w.c.terrain.ledges.filter(l => l.past).map((l, n) => {
      const g = new THREE.Group(), w = l.x1 - l.x0, c = (l.x0 + l.x1) / 2, up = this.root; this.root = g; for (let i = 0; i < 6; i++) this.bm(l.x0 + rr(-.12, .1), l.y - .07, -1.35 + i * .46, l.x1 + rr(-.1, .12), l.y - .07, -1.35 + i * .46 + rr(-.04, .04), .4, this.pastM[i % 2]).scale.z = .3; for (const s of [-1, 1]) { this.bm(c + s * w * .36, l.y - .27, -4.6, c + s * w * .36, l.y - .27, 1.35, .24, this.pastM[1]); this.bm(c + s * w * .36, l.y - .3, 1.0, c + s * w * .20, l.y - 1.9, -3.2, .16, this.pastM[1]); for (const z of [-1.1, .9]) this.mesh(new THREE.TorusGeometry(.2, .05, 6, 12), this.pastM[0], c + s * w * .36, l.y - .16, z).rotation.y = Math.PI / 2; } for (const [h, o] of [[.26, 0], [1.5, .1]]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.2 + h, h), edge); e.position.set(c, l.y - .06, 1.32 + o); g.add(e); } this.root = up; g.traverse(o => { o.renderOrder = 1; }); this.add(g);
      this.fuse([...g.children], g); if (this.L.isles) return { l, g };
      const z0 = Math.max(-9, this.trunkZ(c)); this.root3([[c + rr(-2, 2), l.y - 2.4, z0 - 1], [c + rr(-1, 1), l.y - 1.2, -5.4], [c, l.y - .5, -3.4]], .52, .8, 18).material = bark; for (const s of [-1, 1]) this.bm(c + s * w * .36, l.y - .3, -4.8, c + s * w * .36 + rr(-.1, .1), l.y - .24, -2.9 + rr(-.5, .5), .22); { const x = c + rr(-.9, .9), P = []; for (let i = 0; i < 7; i++) P.push(new V3(x + Math.sin(i * 1.3 + n) * .1, l.y - .4 - i * .22, -3.1)); this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, .045, 5), rope); }
      return { l, g };
    });
  }
  makeGlass() { const br = new THREE.MeshLambertMaterial({ color: 0xc9a45c, emissive: 0x2c1c06 }), g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(.27, .05, 8, 28), br), b = new THREE.Mesh(new THREE.CircleGeometry(.26, 28), new THREE.MeshBasicMaterial({ color: 0xc4dcf0 })), h = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .3, 8), br); h.position.y = -.42; b.position.z = .01; g.add(a, b, h); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xbfe0ff, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.position.z = .05; g.add(q); this.add(g); return g; }
  /** 雲海：見下ろす高さに、奥まで重なる */
  cloudSea() {
    this.sea = Array.from({ length: 34 }, (_, i) => { const far = i / 34, s = rr(20, 32), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ map: this.tex.cloud, transparent: true, depthWrite: false, fog: false, opacity: rr(.75, .98), color: this.L.night ? new THREE.Color().setRGB(lerp(.20, .62, far), lerp(.25, .62, far), lerp(.50, .98, far)) : this.L.seaC ? new THREE.Color().setRGB(...[0, 1, 2].map(k => lerp(this.L.seaC[0][k], this.L.seaC[1][k], far))) : this.L.pale ? new THREE.Color().setRGB(lerp(1.0, 1.7, far), lerp(.80, 1.36, far), lerp(.78, 1.18, far)) : this.L.gold ? new THREE.Color().setRGB(lerp(.98, 1.5, far), lerp(.78, 1.16, far), lerp(.86, .92, far)) : new THREE.Color().setRGB(lerp(1.0, 1.42, far), lerp(1.12, 1.38, far), lerp(1.28, 1.30, far)), side: THREE.DoubleSide })); o.position.set(rr(-50, 150), 0, lerp(-44, -22, i / 34)); o.scale.set(s * (rnd() < .5 ? -1 : 1), s * .62, 1); o.renderOrder = -50 + i; o.userData = { y: lerp(-4.5, -9.5, i / 34) + rr(-1, 1), v: rr(.1, .35), far }; this.add(o); return o; });
  }
  crown() {
    const W = this.w, T = W.c.terrain, solid = T.ledges.filter(l => !l.past && !l.now && !l.gate); this.knots = []; this.plates = []; this.iceM.side = THREE.DoubleSide; this.sailM = this.sailMesh(); this.sailM.visible = false; this.mkPuffs(); this.boughs(solid);
    // 支点：上の枝から下がる、曲がった小枝の節
    for (const o of W.anchors) { this.knot(o); this.root3([[o.x + 3.4, o.y + 6.5, -8.5], [o.x + 1.6, o.y + 3.2, -4.4], [o.x + .2, o.y + .9, -1.7], [o.x - .9, o.y - .4, -1.5], [o.x - 1.6, o.y + .5, -2.4]], .62, .45, 40); }
    // 綱で吊り上げられた枝：リトが結ぶと下りる
    { const l = T.ledges.find(l => l.gate), px = l.x1 + 1.1, m = this.walkRoot(l.x0, l.x1 + 1, l.y, .72, [.08, .12]), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) - px); p.setY(i, p.getY(i) - l.y); } p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.position.set(px, l.y, 0); m.userData.a = W.open.has(l.gate) ? 1 : 0; m.userData.id = l.gate; this.span = m; { const L = []; for (let i = 0; i < 46; i++) L.push([rr(-4.6, -.6), rr(-.2, .5), rnd() < .5 ? rr(-1.3, -.7) : rr(.7, 1), rr(.35, .7), i % 3 ? 0 : 2]); this.leaves(L, m); } const r = W.anc.anc_r1; this.wheels.push(this.wheel(r.x, r.y + 1.1, -1, .55)); this.wire([r.x, r.y + 1.6, -1], [px - 1.4, l.y + 4.2, -.5], .3); }
    this.oldSteps(); const bark = this.iceM, rope = new THREE.MeshLambertMaterial({ color: 0xb9a57c });
    // 切れた綱を巻いた杭：鏡をかざす場所の目印
    for (const [x, y] of [[45.4, 1], [63.1, 11], [44.6, 25], [27.9, 60]]) { this.bm(x, y - .3, -.85, x + .05, y + 1.05, -.85, .15); for (let i = 0; i < 4; i++) this.mesh(new THREE.TorusGeometry(.13, .035, 6, 14), rope, x + .03, y + .62 + i * .07, -.85).rotation.x = Math.PI / 2 + rr(-.15, .15); this.wire([x + .1, y + .8, -.75], [x + .55, y + .06, -.5], .1, .035).material = rope; }
    // 若い枝：かざすと、芽まで縮む
    this.young = T.ledges.filter(l => l.now).map(l => { const c = (l.x0 + l.x1) / 2, g = new THREE.Group(), up = this.root, m = new THREE.MeshLambertMaterial({ color: 0x687a3a }); this.root = g; const a = this.walkRoot(l.x0, l.x1, l.y, .42, [.1, .12]); a.material = m; this.root3([[c, l.y - 3, -7.5], [c - .4, l.y - 1.8, -4.4], [c, l.y - .7, -1.6], [c, l.y - .35, -.2]], .4, .6, 24).material = m; const L = []; for (let i = 0; i < 70; i++) { const x = rr(l.x0 - .3, l.x1 + .3), f = rnd() < .35; L.push([x, l.y + (f ? -rr(.1, .5) : rr(-.3, .9)), f ? rr(.8, 1.3) : rr(-2.2, -.9), rr(.35, .75), 2]); } this.leaves(L, g); this.root = up; const pv = new THREE.Group(), o = [c, l.y - 2.4, -6]; g.position.set(-o[0], -o[1], -o[2]); pv.position.set(...o); pv.add(g); this.add(pv); return { l, g: pv }; });
    // 影と、その動線
    const st = this.shadeTex(), pathOf = tr => { const P = []; tr.pts.forEach((a, i) => { const b = tr.pts[i + 1]; if (!b) return; const by = tr.rope?.includes(i), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4); for (let k = 0; k < n; k++) { const u = k / n, e = by ? u : ss(.34, .66, u); P.push([lerp(a[0], b[0], u), by ? lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 1.1 : lerp(a[1], b[1], e) + (u > .34 && u < .66 ? Math.sin((u - .34) / .32 * Math.PI) * .7 : 0), by ? 1 : 0, Math.sign(b[0] - a[0])]); } }); return P; };
    this.shades = W.c.traces.map(tr => { const P = pathOf(tr), t = st.clone(); t.needsUpdate = true; t.repeat.set(1 / 5, 1); const mk = o => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 2.15), new THREE.MeshBasicMaterial({ map: t, color: 0xd6e8ff, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.renderOrder = 4; m.userData.o = o; this.add(m); return m; }; const men = [.82, .26, .14].map(mk), n = Math.floor(P.length / 3), dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xe2f0ff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), n); dots.frustumCulled = false; dots.renderOrder = 3; this.add(dots);
      const ropes = (tr.rope || []).map(i => { const a = tr.pts[i], b = tr.pts[i + 1], C = []; for (let k = 0; k <= 16; k++) { const u = k / 16; C.push(new V3(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 2.0 - Math.sin(u * Math.PI) * 1.1, -.15)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C), 40, .04, 5), new THREE.MeshBasicMaterial({ color: 0xcfe2f6, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.renderOrder = 3; this.add(m); return m; }); return { tr, P, t, men, dots, n, ropes, u: 0 }; });
    // 鏡：台の上のものと、かざしている間に手もとで光るもの
    const glass = () => this.makeGlass();

    const k = W.pickups[0]; this.pitId = k.id; this.pit = glass(); this.pit.position.set(k.x, k.y + .95, -.85); this.pit.rotation.z = .3; this.rock(k.x, k.y + .12, -.95, .55, .42, .4, 61).material = bark; this.glassM = glass(); this.glassM.visible = false;
    // 記録：折り返す杭列（11本と、抜いた穴）と、鏡にだけ映る座った跡
    { const r = W.records[0]; for (let i = 0; i < 11; i++) { const x = 93.2 + i * .66; this.bm(x, r.y - .2, -.95, x + rr(-.03, .03), r.y + .62 + rr(-.05, .05), -.95, .085, this.iron); } this.wire([93.2, r.y + .55, -.95], [99.8, r.y + .55, -.95], .12, .022); const h = this.mesh(new THREE.CircleGeometry(.1, 14), new THREE.MeshBasicMaterial({ color: 0x120c08 }), 100.45, r.y + .05, -.7); h.rotation.x = -1.2; const q = W.records[1], g = this.hollow = new THREE.Group(), up = this.root; this.root = g; this.rock(q.x, q.y + .1, -.8, .5, .3, .35, 88).material = this.pastM[1]; this.bm(q.x + .7, q.y - .1, -.9, q.x + .7, q.y + .8, -.9, .085, this.iron); this.root = up; this.add(g); }
    // 出口：霜の光る枝先
    { const e = W.exit, w = new THREE.MeshLambertMaterial({ color: 0xa9b7bf, emissive: 0x10161a, side: THREE.DoubleSide }); const L = []; for (let i = 0; i < 90; i++) L.push([rr(e.x + 3, e.x + 16), e.y + rr(-1, 9), rr(-7, -2.4), rr(.4, .9), 3]); this.leaves(L); this.root3([[e.x + 2, e.y - 1, -5], [e.x + 8, e.y + 3, -5], [e.x + 14, e.y + 9, -6], [e.x + 24, e.y + 13, -9]], 1.2, .4, 40).material = w; const g = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xeaf6ff, transparent: true, opacity: .5, depthWrite: false, fog: false })); g.position.set(e.x + 13, e.y + 5, -13); this.add(g); }
  }
  crownDraw(dt) {
    const w = this.w, m = w.lens, T = this.time, p = w.p, L = this.L, MK = this.mirK = Math.max(m.k, clamp((this.mirK || 0) + (w.placed.has('shadow_lens') ? dt : -dt) * 1.2, 0, 1)), near = l => w.placed.has('shadow_lens') || w.lensNear(l) ? 1 : 0, C = this._c ||= [new THREE.Color(), new THREE.Color()];
    this.sun.color.copy(C[0].set(L.sun.color)).lerp(C[1].set(0xc6dcff), m.k * .75); this.sun.intensity = L.sun.power * (1 - m.k * .22); this.hemi.color.copy(C[0].set(L.sky)).lerp(C[1].set(0xaec4e0), m.k);
    this.pastM[0].opacity = this.pastM[1].opacity = MK * .94; this.pastE.opacity = MK * (.42 + Math.sin(T * 2.4) * .08); for (const q of this.past) { q.v = clamp((q.v || 0) + (near(q.l) ? dt : -dt) * 4, 0, 1); q.g.visible = MK > .02 && q.v > .02; q.g.position.y = -(1 - ss(0, .4, MK)) * .25; }
    for (const q of this.young) { const k = near(q.l) * m.k; q.v = lerp(q.v ?? 0, k, Math.min(1, dt * 14)); q.g.scale.setScalar(Math.max(.04, 1 - ss(.05, 1, q.v))); }
    const O = this._o ||= new THREE.Object3D(), foc = w.lensMan;
    for (const s of this.shades) { const D = Math.min(...s.tr.pts.map(q => Math.hypot(q[0] - foc.x, q[1] - foc.y))), a = m.k * clamp((22 - D) / 5, 0, 1), on = a > .01; s.dots.visible = on; s.ropes.forEach(r => { r.visible = on; r.material.opacity = a * .75; }); s.men.forEach(q => q.visible = on); if (!on) { s.u = 0; continue; }
      s.u += dt; const sit = s.tr.sit ? 2.6 : 0, tt = s.u % (s.P.length / 12 + sit + 1.6), i = (tt - sit) * 12; s.dots.material.opacity = a * .55; for (let j = 0; j < s.n; j++) { const q = s.P[j * 3], f = .5 + .5 * Math.sin(j * .55 - T * 4.2); O.position.set(q[0], q[1] + (q[2] ? .9 : .25), .25); O.rotation.set(0, 0, 0); O.scale.setScalar(.10 + f * f * .17); O.updateMatrix(); s.dots.setMatrixAt(j, O.matrix); } s.dots.instanceMatrix.needsUpdate = true;
      s.men.forEach((q, n) => { const k = clamp(i - n * 4.5, 0, s.P.length - 1), a0 = s.P[Math.floor(k)], a1 = s.P[Math.min(s.P.length - 1, Math.floor(k) + 1)], f = k % 1, still = i < 0; q.position.set(lerp(a0[0], a1[0], f), lerp(a0[1], a1[1], f) + 1.02 + (a0[2] ? .15 : 0), .2 - n * .03); q.scale.x = a0[3]; q.material.opacity = a * q.userData.o * (still && n ? 0 : 1) * clamp((s.P.length + 10 - i) / 10, 0, 1) * clamp(tt * 2, 0, 1); if (!n) s.t.offset.x = (still ? 4 : a0[2] ? 1 : Math.floor(i * .55) % 4) / 5; }); }
    const o = w.lensMan, g = this.glassM; g.visible = m.on && !this.shot; if (g.visible) { g.position.set(o.x + o.face * .55, o.y + 1.62 + Math.sin(T * 2) * .02, .28); g.rotation.z = -o.face * .12; g.scale.setScalar(.62); }
  }
  // ---------- 第8層：霜の樹冠 ----------
  /** 氷柱をまとめて下げる。L: [x, y, z, 長さ] */
  drips(L, mat, parent) { const g = new THREE.ConeGeometry(.1, 1, 6); g.rotateX(Math.PI); g.translate(0, -.5, 0); const m = new THREE.InstancedMesh(g, mat, L.length), O = new THREE.Object3D(); L.forEach(([x, y, z, h], i) => { O.position.set(x, y, z); O.rotation.set(rr(-.05, .05), rr(0, 6), rr(-.05, .05)); O.scale.set(.5 + h * .55, h, .5 + h * .55); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = true; m.computeBoundingSphere(); (parent || this.root).add(m); return m; }
  frostCrown() {
    const W = this.w, T = W.c.terrain, solid = T.ledges.filter(l => !l.frail && !l.hold); this.knots = []; this.plates = []; this.iceM.side = THREE.DoubleSide; this.sailM = this.sailMesh(); this.sailM.visible = false; this.mkPuffs(); this.boughs(solid);
    const ice = this.crystal = new THREE.MeshPhongMaterial({ color: 0xbfe0f6, emissive: 0x24425c, specular: 0xffffff, shininess: 90, transparent: true, opacity: .82, side: THREE.DoubleSide }), white = c => new THREE.MeshPhongMaterial({ color: c, emissive: 0x2c4258, specular: 0xdff0ff, shininess: 60 });
    { const L = []; for (const l of solid) for (let i = 0; i < 34; i++) L.push([rr(l.x0, l.x1), l.y - rr(1.1, 1.6), rr(.2, 1.1), rr(.3, 1) * rr(.5, 2.2)]); for (let i = 0; i < 40; i++) L.push([rr(-4, 25), rr(-1.6, -.8), rr(1.75, 2.2), rr(.4, 1.8)]); this.drips(L, ice); }
    // 霜の枝：細い白い枝。ひびが光り、折れると散る
    this.frail = T.ledges.filter(l => l.frail).map((l, n) => { const c = (l.x0 + l.x1) / 2, w = l.x1 - l.x0, g = new THREE.Group(), up = this.root, m = white(0xe6f2fc); this.root = g; this.walkRoot(l.x0, l.x1, l.y, .34, [.12, .14]).material = m; this.root3([[c + rr(-1, 1), l.y - 2.6, -7], [c - .5, l.y - 1.5, -4], [c, l.y - .55, -1.4], [c, l.y - .3, -.2]], .3, .7, 24).material = m;
      for (let i = 0; i < 5; i++) { const x = lerp(l.x0 + .4, l.x1 - .4, i / 4), s = i % 2 ? 1 : -1; this.root3([[x, l.y - .25, -.5], [x + s * .5, l.y + rr(.1, .4), -1.5], [x + s * rr(.8, 1.4), l.y + rr(.5, 1.5), -2.6]], .10, .4, 10).material = m; }
      const L = []; for (let i = 0; i < 34; i++) L.push([rr(l.x0 - .2, l.x1 + .2), l.y + rr(-.2, .8), rr(-2.6, -.9), rr(.25, .5), 0]); this.leaves(L, g); const D = []; for (let i = 0; i < 16; i++) D.push([rr(l.x0, l.x1), l.y - .35, rr(-.2, .6), rr(.2, .9)]); this.drips(D, ice, g);
      const K = new THREE.Group(); for (let i = 0; i < 9; i++) { const x = lerp(l.x0 + .3, l.x1 - .3, (i + .5) / 9), P = []; for (let k = 0; k < 5; k++) P.push(new V3(x + rr(-.28, .28), l.y + .03 - k * .13, .1 + k * .13)); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 8, .028, 4), new THREE.MeshBasicMaterial({ color: 0x2f6fa8, transparent: true, opacity: 0, fog: false })); t.userData.at = (i * 5 % 9) / 9; K.add(t); } g.add(K);
      if (l.slick) { const q = new THREE.Mesh(new THREE.BoxGeometry(w, .07, 1.7), ice); q.position.set(c, l.y - .01, -.1); g.add(q); }
      this.root = up; const pv = new THREE.Group(); g.position.set(-c, -l.y + .6, 1.5); pv.position.set(c, l.y - .6, -1.5); pv.add(g); this.add(pv); return { l, g: pv, K, m, s: 1 }; });
    // 支える枝：待つ人の重さで持ち上がる。太い綱で、待つ所とつながる
    const cord = new THREE.MeshLambertMaterial({ color: 0xd8c08a }), amber = new THREE.MeshLambertMaterial({ color: 0x9a7a52 }); this.bent = T.ledges.filter(l => l.hold).map(l => { const c = (l.x0 + l.x1) / 2, g = new THREE.Group(), up = this.root, s = W.c.seats.find(s => s.id === l.hold), d = c < (s.x0 + s.x1) / 2 ? -1 : 1; this.root = g; this.walkRoot(l.x0, l.x1, l.y, .52, [.14, .14]); this.root3([[c, l.y - 2.2, -7.5], [c, l.y - 1.4, -4], [c, l.y - .5, -1.2]], .48, .7, 22); for (const q of [-.8, 0, .8]) this.mesh(new THREE.TorusGeometry(.52, .07, 6, 16), cord, c + q, l.y - .42, -.1).rotation.y = Math.PI / 2; const L = []; for (let i = 0; i < 26; i++) L.push([rr(l.x0, l.x1), l.y + rr(-.3, .6), rr(-2.4, -1), rr(.3, .55), i % 4 ? 0 : 4]); this.leaves(L, g); this.root = up; const pv = new THREE.Group(); g.position.set(-c, -l.y, 6); pv.position.set(c, l.y, -6); pv.add(g); this.add(pv); return { l, g: pv, d }; });
    this.seatsM = W.c.seats.map(s => { const c = (s.x0 + s.x1) / 2; const g = new THREE.Mesh(new THREE.PlaneGeometry(s.x1 - s.x0 + .8, 2.2), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xff9a2e, transparent: true, opacity: 0, depthWrite: false, fog: false })); g.rotation.x = -Math.PI / 2; g.position.set(c, s.y + .07, .2); g.renderOrder = 3; this.add(g); this.bm(c, s.y - .4, -1.15, c, s.y + 1.7, -1.15, .22, amber); for (let i = 0; i < 6; i++) this.mesh(new THREE.TorusGeometry(.18, .05, 6, 14), cord, c, s.y + .9 + i * .1, -1.15).rotation.x = Math.PI / 2; for (const q of this.bent.filter(q => q.l.hold === s.id)) { const m = this.wire([c, s.y + 1.5, -1.15], [(q.l.x0 + q.l.x1) / 2, q.l.y + .2, -1.6], .5, .05); m.material = cord; } return { s, g }; });
    // 氷の幕
    { const q = W.c.gates[0], g = this.curtain = new THREE.Group(), L = []; for (let i = 0; i < 46; i++) L.push([q.from + .5 + rr(-.5, .5), q.height + rr(-.6, .8), rr(-3, 1.8), rr(4.5, 9.4)]); this.drips(L, ice, g).scale.x = 1; for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.ConeGeometry(rr(.25, .5), rr(2, 5), 6), ice); o.position.set(q.from + .5 + rr(-.4, .4), 1.4, rr(-2.4, 1.5)); g.add(o); } this.add(g); g.visible = !W.open.has(q.id); this.root3([[q.from - 9, 12, -7], [q.from - 3, 10.4, -3.4], [q.from + .6, 9.6, -.8], [q.from + 5, 10.6, -3], [q.from + 11, 14, -8]], 1.15, .7, 50); }
    // 支点。氷の下に隠れた岩の輪は、杭で見つかる
    for (const o of W.anchors) { if (o.surface === 'ice') { this.rock(o.x, o.y + .5, -.7, .8, .9, .7, 23).material = ice; } this.root3([[o.x + 3.6, o.y + 6.5, -8.5], [o.x + 1.8, o.y + 3.4, -4.4], [o.x + .4, o.y + 1.2, -1.6], [o.x - .9, o.y + .5, -1.7], [o.x - 1.9, o.y + 1.2, -2.8]], .6, .4, 40); const D = []; for (let i = 0; i < 8; i++) D.push([o.x + rr(-1, 1), o.y + rr(.4, .9), rr(-1.8, -1), rr(.4, 1.4)]); this.drips(D, ice); }
    // 散る氷のかけら
    this.shard = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.16), ice, 60); this.shard.frustumCulled = false; this.shP = Array.from({ length: 60 }, () => ({ t: 9 })); this.shI = 0; this.add(this.shard);
    { const r = W.records[0]; this.bm(r.x, r.y - .2, -.9, r.x, r.y + 1.5, -.9, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.4, -.8).rotation.z = .06; const q = W.records[1], g = this.hollow = new THREE.Group(), up = this.root; this.root = g; this.rock(q.x, q.y + .7, -1.1, .6, .95, .4, 88); this.root = up; this.add(g); }
    // 出口：幹に、色のついた繊維が巻きついている
    { const e = W.exit; [0xc9704a, 0xc9a24a, 0x5a9a6a, 0x4a7ab8, 0x8a62b0].forEach((col, i) => { const P = []; for (let k = 0; k <= 10; k++) P.push([e.x + 2 + k * 1.3, e.y + 1 + k * .9 + Math.sin(k * .9 + i) * .7 + i * .35, -4.2 - Math.cos(k * .7 + i * .6) * .9]); this.root3(P, .26, .9, 50).material = new THREE.MeshLambertMaterial({ color: col, emissive: new THREE.Color(col).multiplyScalar(.18) }); }); this.root3([[e.x + 1, e.y - 3, -6], [e.x + 8, e.y + 4, -5.6], [e.x + 14, e.y + 9, -6], [e.x + 22, e.y + 17, -8]], 1.9, .8, 40); }
  }
  // ---------- 第9層：結び目の幹 ----------
  /** 撚った綱を何本でも1つの形にまとめる。L: [[通り道の点], 太さ, 色]。色を省くと白（材質の色で塗る） */
  cords(L, seg = 24, R = 6) {
    const A = [], C = [], I = []; for (const [P, r, col] of L) { const c = new THREE.CatmullRomCurve3(P.map(q => new V3(...q))), len = c.getLength(), fr = c.computeFrenetFrames(seg), b0 = A.length / 3;
      for (let i = 0; i <= seg; i++) { const u = i / seg, o = c.getPointAt(u), n = fr.normals[i], m = fr.binormals[i]; for (let j = 0; j < R; j++) { const b = j / R * 6.2832, cs = Math.cos(b) * r, sn = Math.sin(b) * r, v = .74 + .34 * (.5 + .5 * Math.sin(b * 2 + u * len * 3.2)); A.push(o.x + n.x * cs + m.x * sn, o.y + n.y * cs + m.y * sn, o.z + n.z * cs + m.z * sn); C.push(...(col || [1, 1, 1]).map(k => k * v)); } }
      for (let i = 0; i < seg; i++) for (let j = 0; j < R; j++) { const a = b0 + i * R + j, b = b0 + i * R + (j + 1) % R; I.push(a, b, a + R, b, b + R, a + R); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); return G;
  }
  knotted() {
    const W = this.w, X = this.L.trunkX, T = W.c.terrain, solid = T.ledges.filter(l => !l.band); this.knots = []; this.plates = []; this.sailM = this.sailMesh(); this.sailM.visible = false; this.mkPuffs(); this.boughs(solid);
    // 色ごとの材質。張ると色と光が戻る
    const HUE = this.hue = { red: [.78, .16, .13], gold: [.86, .52, .10], green: [.20, .52, .22], blue: [.13, .33, .82], violet: [.44, .22, .74] }; this.cm = {}; for (const k in HUE) this.cm[k] = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color().setRGB(...HUE[k]) }); this.cmR = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x221510 });
    // 幹に巻きつく5色。奥は見えないので、手前の半周だけ作る
    this.coil = new THREE.Group(); this.coil.position.set(X, 0, -20); this.add(this.coil); const P0 = 34, rad = y => lerp(16.4, 11.6, (y + 47) / 190) * 1.052 + .27;
    Object.keys(HUE).forEach((k, i) => { const L = []; for (let t = -2; t < 5; t++) for (let s = 0; s < 4; s++) { const P = []; for (let j = 0; j <= 14; j++) { const a = lerp(-2.35, 2.35, j / 14), y = t * P0 + i * P0 / 5 + a / 6.283 * P0 + (s - 1.5) * .56 + Math.sin(a * 5 + s * 1.7) * .16, r = rad(y) + Math.sin(a * 5 + s * 1.7 + 1.5) * .16; P.push([Math.sin(a) * r, y, Math.cos(a) * r]); } L.push([P, .33]); } const m = new THREE.Mesh(this.cords(L, 34, 6), this.cm[k]); m.receiveShadow = true; m.frustumCulled = false; this.coil.add(m); });
    // 帯の段：編んだ綱の踏み板。ゆるむと、だらりと下がる
    this.steps = T.ledges.filter(l => l.band).map((l, n) => {
      const c = (l.x0 + l.x1) / 2, L = [], all = l.band === 'all', cols = Object.values(HUE).map(q => q.map(v => v * 1.15)); for (let s = 0; s < 7; s++) { const P = []; for (let i = 0; i <= 8; i++) { const x = lerp(l.x0 - .15, l.x1 + .15, i / 8), e = i === 0 || i === 8 ? .12 : 0; P.push([x, l.y - .2 - e + Math.sin(i * 1.6 + s * 2.1) * .035, lerp(-1.25, 1.0, s / 6) + Math.sin(i * 1.6 + s) * .06]); } L.push([P, .205, all && cols[s % 5]]); }
      for (let i = 0; i < 4; i++) { const x = lerp(l.x0 + .35, l.x1 - .35, i / 3); L.push([[[x, l.y - .25, -1.42], [x, l.y + .05, -1.1], [x + .05, l.y + .05, .8], [x, l.y - .2, 1.22], [x, l.y - .46, .7], [x, l.y - .46, -1.1]], .075, all ? cols[i] : [.85, .8, .7]]); }
      const d = Math.sign(X - c) || 1, near = Math.abs(X - c) < 12, tx = near ? c + d * 1.5 : X - d * 11, tz = this.trunkZ(tx) + .8; for (const s of [-1, 1]) { const x = c + s * (l.x1 - l.x0) * .36; L.push([[[x, l.y - .2, -1], [lerp(x, tx, .2), l.y - .1, -2.6], [lerp(x, tx, .6), l.y + 1.4, lerp(-3, tz, .6)], [tx + s * .7, l.y + 3.6, tz]], .17, all && cols[(s + 3) % 5]]); }
      const g = new THREE.Group(), m = new THREE.Mesh(this.cords(L, 20, 6), all ? this.cmR : this.cm[l.band]); m.castShadow = m.receiveShadow = true; m.position.set(-c, -l.y - 1, 5); g.position.set(c, l.y + 1, -5); g.add(m); this.add(g); return { l, g, s: n }; });
    // 結び目：端と手繰り口。膨らむと光の輪が広がる
    const TK = new THREE.TorusKnotGeometry(.30, .105, 60, 7, 2, 3); TK.setAttribute('color', new THREE.Float32BufferAttribute(new Array(TK.attributes.position.count * 3).fill(1), 3)); this.ties = [];
    for (const b of W.c.bands) [b.a, b.b, ...b.tails].forEach((q, i) => { const [x, y] = q; this.root3([[x + .5, y - .8, -2.2], [x + .25, y + .2, -1.5], [x, y + 1.1, -.9], [x - .1, y + 1.9, -.95]], .24, .5, 16); const k = new THREE.Mesh(TK, this.cm[b.id]); k.position.set(x, y + 1.35, -.55); k.scale.setScalar(i < 2 ? 1.25 : 1); k.castShadow = true; this.add(k);
      const L = []; for (let s = 0; s < 4; s++) { const z = -.6 + rr(-.1, .2), dx = rr(-.5, .5); L.push([[[x, y + 1.2, z], [x + dx * .5, y + .8, z + .12], [x + dx, y + rr(.15, .4), z + .15]], .05]); } this.mesh(this.cords(L, 8, 5), this.cm[b.id]); const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.dot(), color: new THREE.Color().setRGB(...HUE[b.id]).lerp(new THREE.Color(1, .8, .5), .35), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.position.set(x, y + 1.35, -.35); g.renderOrder = 4; this.add(g); this.ties.push({ b, q, end: i < 2, g }); });
    // 大結び：三色と、切れていない二色が集まる所
    { const L = []; Object.values(HUE).forEach((col, i) => { const P = []; for (let j = 0; j <= 40; j++) { const a = j / 40 * 12.566, r = 1.5 + .72 * Math.cos(a * 1.5 + i * .13); P.push([Math.cos(a + i * .10) * r, Math.sin(a + i * .10) * r, Math.sin(a * 1.5 + i * .13) * .75 + i * .05]); } L.push([P.map(([x, y, z]) => { const q = 1 + (i - 2) * .17; return [x * q, y * q, z]; }), .17, col.map(v => v * .8)]); }); const m = this.big = new THREE.Mesh(this.cords(L, 90, 7), this.cmB = this.cmR.clone()); m.position.set(61.5, 79.4, -7.2); m.scale.setScalar(1.5); m.castShadow = true; this.add(m); const g = this.bigG = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.position.set(61.5, 79.4, -5.6); g.renderOrder = 4; this.add(g); }
    // 掛ける支点：張り出した枝に、繊維が巻いてある
    for (const o of W.anchors) { this.root3([[o.x + 3.6, o.y + 6.5, -8.5], [o.x + 1.8, o.y + 3.4, -4.4], [o.x + .4, o.y + 1.2, -1.6], [o.x - .9, o.y + .5, -1.7], [o.x - 1.9, o.y + 1.2, -2.8]], .6, .4, 40); const L = []; Object.values(HUE).forEach((col, i) => { const P = [], x = o.x - .5 + i * .24; for (let j = 0; j <= 10; j++) { const a = j / 10 * 6.283; P.push([x, o.y + .62 + Math.sin(a) * .62, -1.45 + Math.cos(a) * .66]); } L.push([P, .11, col]); }); L.push([[[o.x, o.y + .4, -.85], [o.x, o.y + .2, -.3], [o.x, o.y, 0]], .06, [.8, .7, .5]]); this.mesh(this.cords(L, 16, 6), this.cmR); }
    for (const r of W.records) { this.bm(r.x, r.y - .2, -.9, r.x, r.y + 1.5, -.9, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.4, -.8).rotation.z = .06; }
    // 出口：梢の先、平たい岩へ続く綱の手すり
    { const e = W.exit, L = []; Object.values(HUE).forEach((col, i) => L.push([[[e.x - 5, e.y + .1, -2.1 - i * .1], [e.x - 1, e.y + 1.5 + i * .07, -1.9], [e.x + 3, e.y + 2.6 + i * .08, -2.3], [e.x + 9, e.y + 7 + i * .1, -4], [e.x + 18, e.y + 15 + i * .1, -7]], .10, col])); this.mesh(this.cords(L, 40, 6), this.cmR); this.rock(e.x + 21, e.y + 17, -11, 13, 3.4, 5, 61); }
  }
  knottedDraw(dt) {
    const w = this.w, p = w.p, T = this.time, s = w.swell(), R = w.rooted ? 1 : 0; this.rt = lerp(this.rt ?? R, R, Math.min(1, dt * .8)); const b = 1 + s * .035; this.trunkM.scale.set(b, 1, b); this.coil.scale.set(b, 1, b);
    for (const k in this.cm) { const q = w.band[k], lit = q ? (q.tight ? q.k * (.45 + .25 * Math.sin(T * 22)) : q.k) : .8, h = this.hue[k], m = this.cm[k], e = lit * (.05 + s * .13) + this.rt * (.05 + .06 * Math.sin(T * 1.8 + h[0] * 5)); m.color.setRGB(lerp(.30 + h[0] * .10, h[0], lit), lerp(.25 + h[1] * .10, h[1], lit), lerp(.22 + h[2] * .10, h[2], lit)); m.emissive.setRGB(h[0] * e * 1.6, h[1] * e * 1.6, h[2] * e * 1.6); }
    for (const q of this.steps) { const all = q.l.band === 'all', k = ss(0, .75, all ? this.rt * 1.1 : w.band[q.l.band].k), wob = Math.sin(T * 1.1 + q.s) * .02 * (1 - k * .7); q.g.rotation.x = (1 - k) * 1.05 + wob; q.g.position.y = q.l.y + 1 - (1 - k) * .8 - (p.mode === 'ground' && p.y === q.l.y && p.x > q.l.x0 - .4 && p.x < q.l.x1 + .4 ? .05 : 0); q.g.visible = !all || this.rt > .02; }
    const act = w.tieSpot(); for (const q of this.ties) { const st = w.band[q.b.id], want = act?.at === q.q ? 1 : (q.end && !st.done) || w.line?.b === q.b ? .7 : st.on ? .3 : .15; q.g.material.opacity = lerp(q.g.material.opacity, w.rooted ? .14 : want * (.12 + s * .36), Math.min(1, dt * 6)); q.g.scale.setScalar(1.4 + s * 1.5 * (want > .5 ? 1 : .4)); }
    this.cmB.emissive.setRGB(.05 + this.rt * .06 * s, .035 + this.rt * .04 * s, .025); this.bigG.material.opacity = (w.rooted ? 0 : clamp(w.rootT / 1.8, 0, 1) * .30) + this.rt * (.05 + s * .07); this.big.scale.setScalar(1.5 * (1 + s * .05));
  }
  // ---------- 第10層：雲の上の観測点 ----------
  /** 浮いた岩の島。上は平ら、下はすぼまる */
  isle(l, sd, D = 0, hold = 1) {
    const c = (l.x0 + l.x1) / 2, a = (l.x1 - l.x0) / 2 + .35; D ||= 2.4 + a * .62; const N = 64, K = [[0, 0], [.45, 0], [.78, 0], [.95, 0], [1, -.16], [1.03, -.6], [1.0, -1.3], [.90, -.34 * D], [.68, -.56 * D], [.40, -.80 * D], [0, -D]], P = [], I = [];
    K.forEach(([q, h], m) => { for (let i = 0; i <= N; i++) { const w = i / N * 6.2832, cs = Math.cos(w), sn = Math.sin(w), j = m > 4 ? 1 : 0, f = 1 + j * ((noise(cs * 2.6 + sd, sn * 2.6 + m * .7) - .5) * .30 + (noise(cs * 7 + sd, sn * 7 + m * 2) - .5) * .12), x = c + Math.sign(cs) * Math.abs(cs) ** .62 * a * q * f, z = -1.6 + Math.sign(sn) * Math.abs(sn) ** .62 * 3.3 * q * f; P.push(x, l.y + h * (1 + j * (noise(x * .5 + sd, z * .6) - .5) * .5) + (h === 0 ? (noise(x * 1.1, z * 1.1 + sd) - .5) * (Math.abs(z) < 1.2 ? .05 : .22) : 0), z); } });
    for (let m = 0; m < K.length - 1; m++) for (let i = 0; i < N; i++) { const p = m * (N + 1) + i; I.push(p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); this.mesh(G, this.isleM);
    { const R = []; for (let i = 0; i < a * .9; i++) { const m = this.rock(rr(l.x0 + .5, l.x1 - .5), l.y + .05, rr(-4.2, -2.4), rr(.25, .8), rr(.2, .7), rr(.25, .6), sd * 9 + i); m.material = this.isleM; R.push(m); } this.fuse(R, this.root); }
    if (!hold) return;
    // 天の根：空から下りてきて、島を下から抱える
    const HUE = [[.78, .16, .13], [.86, .52, .10], [.20, .52, .22], [.13, .33, .82], [.44, .22, .74]], L = [], X = 64; [-1, 1].forEach((s, i) => { const x = c + s * a * .58, tx = lerp(x, X, .55) + s * 3; const R = [[x - s * .6, l.y - D * .42, 1.5], [x + s * .3, l.y - D * .60, -.6], [x + s * 1.2, l.y - D * .36, -4.6], [x + s * 1.4, l.y + 3, -7.6], [lerp(x, tx, .5) + s, l.y + 14, -11], [tx, l.y + 34, -17], [lerp(tx, X, .5), Math.max(l.y + 70, 128), -27], [X + s * 3, 172, -33]]; this.root3(R, .30, 5.5, 80); L.push([R.map(([p, q, z], k) => [p + .38 * Math.sin(k * 2.2), q + .1, z + .42 + k * .16]), .10, HUE[(sd + i * 2) % 5]]); }); this.mesh(this.cords(L, 80, 5), this.skyM);
  }
  summit() {
    const W = this.w, T = W.c.terrain, solid = T.ledges.filter(l => !l.past), S = W.c.stands; this.knots = []; this.plates = []; this.sailM = this.sailMesh(); this.sailM.visible = false; this.mkPuffs(); this.isleM = this.rockMat(this.L, false); this.isleM.side = THREE.DoubleSide; this.skyM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x20202c });
    this.isles = solid; solid.forEach((l, i) => this.isle(l, i + 1)); this.breathHoles(); this.shafts(); this.cloudSea(); this.oldSteps(); this.young = []; this.shades = []; this.glassM = this.makeGlass(); this.glassM.visible = false;
    // 空から下りる太い根。先が枝分かれして、島々へ向かう
    for (const [P, t, e] of [[[[66, 176, -34], [62, 140, -32], [66, 112, -30], [62, 92, -27], [65, 80, -24]], 7.5, .16], [[[65, 130, -32], [48, 112, -30], [30, 100, -27], [16, 84, -22], [12, 70, -19]], 3.4, .14], [[[65, 124, -32], [84, 110, -30], [100, 98, -27], [110, 84, -22], [112, 66, -20]], 3.4, .14], [[[60, 106, -29], [46, 92, -27], [38, 74, -23], [35, 56, -19], [37, 42, -16]], 2.2, .16], [[[68, 104, -29], [80, 90, -27], [88, 72, -24], [90, 46, -19], [84, 26, -16]], 2.2, .16], [[[30, 100, -27], [10, 98, -28], [-10, 88, -27], [-22, 70, -26]], 1.8, .2], [[[100, 98, -27], [118, 98, -28], [134, 86, -28], [142, 66, -28]], 1.8, .2]]) this.root3(P, t, e, 70);
    { const L = [], H = [[.78, .16, .13], [.86, .52, .10], [.20, .52, .22], [.13, .33, .82], [.44, .22, .74]]; H.forEach((col, i) => { const P = []; for (let k = 0; k <= 26; k++) { const u = k / 26, y = lerp(168, 82, u), r = lerp(8, 2, u), a = u * 15 + i * .42; P.push([64 + Math.sin(y * .06) * 2 + Math.cos(a) * r, y, lerp(-33, -24.5, u) + Math.sin(a) * r]); } L.push([P, .42, col]); L.push([[[-6, .5 + i * .22, -2.2 - i * .1], [2, 1.2 + i * .2, -2.4], [12, .5 + i * .16, -2.3], [21, -1.5 + i * .1, -3], [30, -7, -6]], .10, col]); }); this.mesh(this.cords(L, 90, 6), this.skyM).castShadow = false; }
    // 足場の下の、幹の梢
    this.root3([[2, -46, -12], [5, -26, -10], [8, -12, -7], [10, -3, -4]], 9, .55, 50);
    // 支点
    for (const o of W.anchors) { const g = new THREE.Group(), up = this.root; this.root = g; this.root3([[o.x + 1.6, o.y + 15, -9], [o.x + .9, o.y + 7, -5.4], [o.x + .3, o.y + 2.2, -2], [o.x, o.y + .3, -.9]], .62, .55, 36); this.rock(o.x, o.y + .3, -.9, .6, .55, .5, 30 + o.x).material = this.isleM; this.root = up; this.add(g); if (o.hidden) this.farRock = [o, g]; }
    for (const r of W.records) if (!r.hidden) { this.bm(r.x, r.y - .2, -.9, r.x, r.y + 1.5, -.9, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.4, -.8).rotation.z = .06; }
    // 下を向いた真鍮の筒
    { const br = new THREE.MeshPhongMaterial({ color: 0xc99a4a, emissive: 0x2a1a06, specular: 0xffe2a8, shininess: 50 }), x = 69, y = 56, z = -2.6; this.mesh(new THREE.CylinderGeometry(.42, .62, 4.2, 24, 1, true), br, x, y + 2.3, z); br.side = THREE.DoubleSide; for (const h of [.4, 1.7, 3.0, 4.3]) this.mesh(new THREE.TorusGeometry(lerp(.63, .43, (h - .2) / 4.2), .07, 8, 28), br, x, y + h, z).rotation.x = Math.PI / 2; this.mesh(new THREE.CylinderGeometry(.24, .34, .5, 18), br, x, y + 4.7, z); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + .5; this.bm(x + Math.cos(a) * .4, y + 2.9, z + Math.sin(a) * .4, x + Math.cos(a) * 1.5, y - .1, z + Math.sin(a) * 1.2, .12, br); } const e = this.eye = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xffc36a, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); e.position.set(x, y + .4, z + .8); e.renderOrder = 4; this.add(e); }
    // 台と、返した遺物
    const stone = this.matS, gold = new THREE.MeshLambertMaterial({ color: 0xc9a45c, emissive: 0x2c1c06 }), LIT = { echo_piton: 0xffc98a, wind_sail: 0x9fe0c0, shadow_lens: 0xa8ccff, notes: 0xf2b0d8 };
    this.altars = S.map((q, i) => { const [x, y] = q.at, z = -1.35, g = new THREE.Group(); this.mesh(new THREE.CylinderGeometry(.66, .84, .62, 9), stone, x, y + .26, z); this.mesh(new THREE.CylinderGeometry(.78, .70, .16, 9), stone, x, y + .62, z); this.mesh(new THREE.TorusGeometry(.40, .045, 8, 26), gold, x, y + .71, z).rotation.x = Math.PI / 2; const up = this.root; this.root = g;
      if (q.id === 'echo_piton') { const c = this.mesh(new THREE.ConeGeometry(.13, .95, 8), this.iron, 0, .42, 0); c.rotation.x = Math.PI; this.mesh(new THREE.TorusGeometry(.2, .05, 8, 20), gold, 0, 1.04, 0); }
      if (q.id === 'wind_sail') { const m = this.sailS = this.sailMesh(); m.scale.setScalar(.72); m.position.set(0, .35, 0); m.rotation.set(.35, .25, 0); }
      if (q.id === 'shadow_lens') { const m = this.makeGlass(); m.scale.setScalar(1.35); m.position.y = .82; }
      if (q.id === 'notes') { const pg = new THREE.MeshLambertMaterial({ color: 0xf1e6cb, emissive: 0x2c271c }), cv = new THREE.MeshLambertMaterial({ color: 0x7a4a2a }); for (const s of [-1, 1]) { const b = this.mesh(new THREE.BoxGeometry(.44, .05, .56), pg, s * .22, .10, 0); b.rotation.z = s * .12; const d = this.mesh(new THREE.BoxGeometry(.48, .03, .60), cv, s * .23, .06, 0); d.rotation.z = s * .12; for (let k = 0; k < 4; k++) this.mesh(new THREE.BoxGeometry(.32, .006, .025), cv, s * .22, .13 + Math.abs(.02), -.18 + k * .12).rotation.z = s * .12; } const P = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * 6.283; P.push([Math.cos(a) * .52, .05 + Math.sin(a * 2) * .04, Math.sin(a) * .40]); } this.mesh(this.cords([[P, .05, [.86, .52, .3]]], 32, 6), this.skyM); }
      this.root = up; g.position.set(x, y + .70, z); this.add(g); const mk = (w, h, yy, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.dot(), color: LIT[q.id], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, y + yy, z + o); m.renderOrder = 4; this.add(m); return m; }; return { q, g, halo: mk(4, 3, 1.1, .5), beam: mk(1.5, 34, 10, -.6), ring: (() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .018, 6, 60), new THREE.MeshBasicMaterial({ color: LIT[q.id], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.rotation.x = Math.PI / 2; m.position.set(x, y + .75, z); m.renderOrder = 5; this.add(m); return m; })(), off: [.9, 1.9, 2.7, 3.4][i] }; });
    // 地底から昇る光の輪
    this.deep = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 90), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.rotation.x = Math.PI / 2; m.renderOrder = 6; m.frustumCulled = false; this.add(m); return m; });
    // 星と、夜明けの光
    { const n = 620, P = new Float32Array(n * 3), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = rr(-150, 150); P[i * 3 + 1] = rr(-14, 90) ; P[i * 3 + 2] = rr(-4, 4); const v = rnd() ** 2.2 * .85 + .15, k = rnd(); C.set([v * lerp(.8, 1, k), v * .92, v * lerp(1, .8, k)], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); this.stars = new THREE.Points(g, new THREE.PointsMaterial({ map: this.dot(), size: 4.2, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); this.stars.frustumCulled = false; this.stars.renderOrder = -90; this.add(this.stars); const m = this.sunUp = new THREE.Mesh(new THREE.PlaneGeometry(190, 90), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xffb070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.renderOrder = -80; m.frustumCulled = false; this.add(m); }
  }
  summitDraw(dt) {
    const w = this.w, T = this.time, L = this.L, D = L.dawn, C = this._k ||= [new THREE.Color(), new THREE.Color()], to = w.done ? 1 : w.sync ? .06 + w.sync.n * .09 : 0; this.dn = this.dn === undefined ? to : this.dn + clamp(to - this.dn, -dt * .5, dt * (w.done ? .22 : .10)); const d = this.dn, e = ss(0, 1, d);
    this.mistC.copy(C[0].set(L.mist)).lerp(C[1].set(D.mist), e); this.scene.fog.color.copy(this.mistC); this.scene.background.copy(this.mistC); this.back.material.uniforms.tn.value.set(...L.tint.map((v, i) => lerp(v, D.tint[i], e)));
    this.sun.color.copy(C[0].set(L.sun.color)).lerp(C[1].set(D.sun), e); this.sun.intensity = lerp(L.sun.power, D.power, e); this.hemi.color.copy(C[0].set(L.sky)).lerp(C[1].set(D.sky), e); this.hemi.groundColor.copy(C[0].set(L.bounce)).lerp(C[1].set(D.bounce), e); this.hemi.intensity = lerp(L.amb, D.amb, e);
    for (const o of this.sea) { const f = o.userData.far; o.material.color.setRGB(lerp(lerp(.20, .62, f), lerp(1.0, 1.55, f), e), lerp(lerp(.25, .62, f), lerp(.80, 1.18, f), e), lerp(lerp(.50, .98, f), lerp(.86, .98, f), e)); } for (const o of this.cl) o.material.color.copy(C[0].set(0x4f5f9c)).lerp(C[1].set(0xffe6d8), e);
    this.stars.position.set(this.cx * .9, this.cy * .93 - 4, -130); this.stars.material.opacity = (1 - e) * (.86 + Math.sin(T * 1.7) * .1); this.sunUp.position.set(this.cx + 62, this.cy - 10, -125); this.sunUp.material.opacity = e * .42 + .08;
    const q = w.c.stands && w.beatNow(), B = w.c.beatSec, on = !!w.sync; for (const [i, a] of this.altars.entries()) { const has = w.placed.has(a.q.id), okd = w.done || (on && w.sync.n > i), off = okd ? 0 : a.off, f = ((w.t - off) % B + B) % B, pu = Math.exp(-f * 2.4); a.g.visible = has; a.k = clamp((a.k || 0) + (has ? dt : -dt) * 1.4, 0, 1); a.g.scale.setScalar(.6 + .4 * ss(0, 1, a.k)); const near = w.nearStand() === a.q ? 1 : 0; a.halo.material.opacity = has ? .12 + pu * .20 : .10 + near * .26 * (.7 + .3 * Math.sin(T * 3)); a.beam.material.opacity = a.k * (.07 + pu * (okd ? .20 : .14)); a.ring.material.opacity = has ? Math.max(0, 1 - f / 1.5) * .85 : 0; a.ring.scale.setScalar(.5 + f * 2.6); }
    if (this.altars[0].g.visible) this.altars[0].g.rotation.z = Math.sin(T * 38) * .012; this.shapeSail(this.sailS, T, .5);
    if (this.farRock) this.farRock[1].visible = true;
    { const f = ((w.t % B) + B) % B, a = this.deep[0], b = this.deep[1], show = on || w.done; const u = (f - (B - 2.4)) / 2.4; a.visible = show && u > 0; if (a.visible) { a.position.set(64, 56 - (1 - u) * 21 + .1, -.6); a.scale.set(lerp(4, 13, u), lerp(2, 4.4, u), 6); a.material.opacity = .25 + u * .75; } b.visible = show && f < .9; if (b.visible) { b.position.set(64, 56.12, -.6); b.scale.set(13 + f * (w.done ? 60 : 9), 4.4 + f * 5, 6); b.material.opacity = (1 - f / .9); } this.eye.material.opacity = (show ? .25 : .12) + (show ? Math.exp(-f * 3) * .6 : 0); }
  }
  // ---------- 第11層：根の裏側 ----------
  /** 表も裏も歩ける根。上下は平ら、両端は丸い */
  loopRoot(l, sd) {
    const h = l.t / 2, cy = l.y - h, a = l.x0 - .35, b = l.x1 + .35, S = Math.round((b - a) * 2.4), R = 24, A = [], I = [], sp = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i <= S; i++) { const u = i / S, x = lerp(a, b, .5 - .5 * Math.cos(u * Math.PI) * lerp(1, .5, 1) - (u - .5) * -.5), d = Math.min(x - a, b - x), k = Math.sqrt(Math.max(.0006, 1 - (1 - Math.min(1, d / 1.15)) ** 2));
      for (let j = 0; j < R; j++) { const w = j / R * 6.2832, c = Math.cos(w), s = Math.sin(w), side = Math.abs(c) ** 2, n = (fbm(x * .5 + sd * 3, w * 1.4 + sd) - .5); A.push(x, cy + sp(s, .40) * h * k + (noise(x * 1.3, c * 3 + sd) - .5) * .07 + n * .5 * side, -.25 + sp(c, .8) * (1.75 + n * 1.1 + Math.sin(w * 3 + x * .3) * .12) * (.25 + .75 * k)); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const p = i * R + j, q = i * R + (j + 1) % R; I.push(p, p + R, q, q, p + R, q + R); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); G.setIndex(I); G.computeVertexNormals(); this.iceM.side = THREE.DoubleSide; return this.mesh(G, this.iceM);
  }
  /** 細い草。dir が 1 なら上へ、-1 なら根の裏から下へ伸びる */
  fuzz(L, dir, cols, glow) {
    const P = [], C = []; for (let i = 0; i < 7; i++) { const a = rr(0, 6.3), r = rr(0, .15), x = Math.cos(a) * r, z = Math.sin(a) * r, h = rr(.18, .46), b = rr(-.14, .14); P.push(x - .022, 0, z, x + .022, 0, z, x + b, h * dir, z + b * .5); C.push(.5, .5, .5, .5, .5, .5, 1.2, 1.2, 1.1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? dir : 0), 3));
    const M = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: glow || 0 }), L.length), O = new THREE.Object3D(), c = new THREE.Color(); L.forEach(([x, y, z], i) => { O.position.set(x, y, z); O.rotation.set(0, rr(0, 6), 0); O.scale.setScalar(rr(.6, 1.4)); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.setColorAt(i, c.setRGB(...cols[i % cols.length].map(v => v * rr(.8, 1.2)))); }); M.frustumCulled = false; M.receiveShadow = true; this.add(M);
  }
  underside() {
    const W = this.w, T = W.c.terrain, HUE = [[.78, .16, .13], [.86, .52, .10], [.20, .52, .22], [.13, .33, .82], [.44, .22, .74]]; this.knots = []; this.isleM = this.rockMat(this.L, false); this.isleM.side = THREE.DoubleSide; this.skyM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1c1614 }); this.cloudSea();
    const glow = (w, h, col, o = 0) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.dot(), color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), roots = T.ledges.filter(l => l.t);
    // 歩ける根と、奥の大きな根へつながる付け根
    roots.forEach((l, i) => { this.loopRoot(l, i + 1);
      // 表面を這う細い根。まっすぐな丸太に見えないように、前へ絡ませる
      for (let k = 0; k < 3; k++) { const n = Math.max(4, Math.round((l.x1 - l.x0) / 3)), a = rr(l.x0 + .5, l.x0 + 3), b = rr(l.x1 - 3, l.x1 - .5), f = rr(0, 6), P = []; for (let j = 0; j <= n; j++) { const u = j / n, v = Math.sin(u * (5 + k * 2) + f) * .5; P.push([lerp(a, b, u), l.y - l.t * (.5 + v * .62), 1.18 + (1 - v * v * 3) * .28 + rr(0, .12)]); } this.root3(k % 2 ? P.reverse() : P, rr(.20, .34), .45, 34); }
      for (let k = 0; k < 5; k++) { const x = rr(l.x0 + 1.5, l.x1 - 1.5), q = rnd() < .5 ? 1 : -1, z = rr(-1.9, -1.4), H = rr(1.2, 3.4); this.root3([[x, l.y - l.t / 2, z + .3], [x + rr(-.4, .4), l.y - l.t / 2 - q * (l.t / 2 + .3), z - .3], [x + rr(-1, 1), l.y - l.t / 2 - q * (l.t / 2 + H), z - .6]], .2, .15, 9); } const c = lerp(l.x0, l.x1, .5 + .16 * (i % 2 ? 1 : -1)), y = l.y - l.t / 2, d = i % 2 ? 1 : -1; this.root3([[c, y, -.6], [c + d * 1.4, y + .5, -4], [c + d * 4, y + 3.4, -9], [c + d * 5, y + 11, -16], [lerp(c, 40, .6), y + 24, -28], [40, y + 40, -42]], 1.0, 3.0, 50); this.root3([[c - d * 5, y, -.8], [c - d * 6, y - .8, -3.6], [c - d * 8, y - 4, -8], [c - d * 8.5, y - 11, -12]], .55, .25, 30); });
    T.ledges.filter(l => !l.t && !l.thread && l.x1 - l.x0 < 8).forEach(l => this.walkRoot(l.x0 + .2, l.x1 - .2, l.y, .75, [.35, .35]));
    // 奥で空から下りてくる、太い根
    for (const [P, t, e] of [[[[40, 150, -46], [36, 112, -44], [42, 78, -40], [34, 44, -38], [28, 8, -40], [16, -30, -44]], 8.5, .42], [[[74, 140, -44], [78, 100, -42], [70, 66, -36], [76, 34, -33], [88, 2, -36]], 5, .3], [[[4, 130, -42], [0, 92, -38], [8, 60, -33], [-2, 30, -31], [-12, 0, -34]], 4.4, .3], [[[40, 92, -40], [60, 84, -36], [84, 88, -33], [108, 76, -36]], 2.8, .3], [[[34, 48, -38], [12, 40, -33], [-14, 46, -33], [-36, 34, -38]], 2.8, .25], [[[72, 62, -36], [92, 50, -32], [104, 28, -32], [122, 16, -38]], 2.2, .25]]) this.root3(P, t, e, 70);
    { const L = []; HUE.forEach((col, i) => { const P = []; for (let k = 0; k <= 30; k++) { const u = k / 30, y = lerp(140, -20, u), a = u * 13 + i * .5; P.push([38 + Math.sin(y * .05) * 4 + Math.cos(a) * 7.6, y, -41 + Math.sin(a) * 7.6]); } L.push([P, .38, col]); }); this.mesh(this.cords(L, 90, 6), this.skyM).castShadow = false; }
    // 遠くの浮き島
    for (let i = 0; i < 9; i++) { const m = this.rock(rr(-24, 118), rr(4, 96), rr(-34, -20), rr(2, 4.6), rr(1.4, 2.6), 2.4, 70 + i); m.material = this.isleM; }
    this.isle(T.ledges.at(-1), 3); this.fuse([...this.root.children].filter(o => o.isMesh && (o.material === this.iceM || o.material === this.isleM)), this.root);
    // 古い結び目：表も裏も、ひと巻きにしている
    { const L = []; roots.forEach((l, n) => { const c = l.y - l.t / 2; for (let x = l.x0 + 3.2, k = 0; x < l.x1 - 2; x += 3.7, k++) { const col = HUE[(k + n) % 5].map(v => v * .75 + .12), P = []; for (let j = 0; j <= 16; j++) { const a = j / 16 * 6.2832 + .4, q = Math.abs(Math.sin(a)) ** .4 * Math.sign(Math.sin(a)); P.push([x + Math.sin(a * 2 + k) * .07, c + q * (l.t / 2 + .05), -.25 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .8 * 2.0]); } L.push([P, .085, col]); for (const s of [-1, 1]) L.push([[[x, c + s * (l.t / 2 + .04), 1.0], [x + .22, c + s * (l.t / 2 + .2), 1.2], [x - .1, c + s * (l.t / 2 + .1), 1.45], [x + .2, c + s * (l.t / 2 - .5), 1.8]], .06, col]); } }); this.mesh(this.cords(L, 24, 5), this.skyM); }
    // 端の巻き綱。近づくと光る
    this.tips = []; { const L = []; for (const l of roots) for (const [e, d] of [[l.x0, -1], [l.x1, 1]]) { const c = l.y - l.t / 2; HUE.forEach((col, i) => { const P = []; for (let j = 0; j <= 14; j++) { const a = lerp(-1.75, 1.75, j / 14); P.push([e + d * (.45 + Math.cos(a) * 1.0 - 1.1), c + Math.sin(a) * (l.t / 2 + .10), -.95 + i * .36]); } L.push([P, .10, col.map(v => v * 1.1)]); }); const g = glow(3.4, 4.6, 0xffdf9a); g.position.set(e + d * .2, c, 1.3); g.renderOrder = 4; this.add(g); this.tips.push({ e, d, y: l.y, t: l.t, g }); } this.mesh(this.cords(L, 20, 6), this.skyM); }
    { const A = [], B = []; for (const l of roots) { for (let i = 0; i < (l.x1 - l.x0) * 5; i++) A.push([rr(l.x0 + .4, l.x1 - .4), l.y - .03, rnd() < .6 ? rr(-1.7, -.8) : rr(.5, 1.05)]); for (let i = 0; i < (l.x1 - l.x0) * 4; i++) B.push([rr(l.x0 + .4, l.x1 - .4), l.y - l.t + .04, rnd() < .6 ? rr(-1.7, -.7) : rr(.5, 1.05)]); } this.fuzz(A, 1, [[.36, .46, .16], [.44, .5, .18], [.30, .40, .16]]); this.fuzz(B, -1, [[.62, .80, .92], [.80, .84, .96], [.60, .88, .84]], 0x2c3c48); }
    // 支点。細い根が、その側から見て上へ伸びている
    for (const o of W.anchors) { const u = o.side; if (o.flip) { this.rock(o.x, o.y + .5, -.5, .8, .55, .7, 31).material = this.isleM; } else { this.root3([[o.x + 3, o.y + u * 17, -11], [o.x + 1.4, o.y + u * 8, -6], [o.x + .4, o.y + u * 2.4, -2], [o.x, o.y + u * .3, -.8]], .62, .55, 36); this.rock(o.x, o.y + u * .3, -.85, .6, .55, .5, 30 + o.x).material = this.isleM; } const L = []; HUE.forEach((col, i) => { const P = []; for (let j = 0; j <= 10; j++) { const a = j / 10 * 6.283; P.push([o.x - .3 + i * .15, o.y + u * .32 + Math.sin(a) * .62, -.85 + Math.cos(a) * .62]); } L.push([P, .07, col]); }); this.mesh(this.cords(L, 16, 5), this.skyM); }
    // 結びの輪
    this.loops = W.rings.map((r, n) => { const g = new THREE.Group(), L = []; HUE.forEach((col, i) => { const P = []; for (let j = 0; j <= 48; j++) { const a = j / 48 * 6.2832, k = a * 5 + i * 1.2566; P.push([Math.cos(a) * (1.95 + Math.cos(k) * .16), Math.sin(a) * (1.95 + Math.cos(k) * .16), Math.sin(k) * .16]); } L.push([P, .10, col.map(v => v * 1.2)]); }); const m = new THREE.Mesh(this.cords(L, 110, 6), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x30261c })); m.castShadow = true; g.add(m); g.position.set(r.x, r.y, -.1); this.add(g);
      const h = glow(7.4, 7.4, 0xffb870, .1); h.position.set(r.x, r.y, -.5); h.renderOrder = 4; this.add(h); const K = []; for (const [dx, dy, z] of [[-9, 13, -13], [10, 12, -14], [-8, -12, -12], [9, -13, -13]]) { const q = Math.hypot(dx, dy); K.push([[[r.x + dx / q * 2, r.y + dy / q * 2, -.2], [r.x + dx * .5, r.y + dy * .52, z * .4], [r.x + dx, r.y + dy, z]], .045, HUE[(n + K.length) % 5]]); } this.mesh(this.cords(K, 14, 5), this.skyM); return { r, g, h, k: 0 }; });
    // 輪のあいだを、上と下へ流れる光の粒
    { const n = 90, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xffe9b8, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), n); m.frustumCulled = false; m.renderOrder = 6; this.add(m); this.flow = { m, p: Array.from({ length: n }, (_, i) => [i % 2, rnd(), rr(-1.5, 1.5), rr(-1, 1), rr(.12, .3)]) }; }
    for (const r of W.records) { const d = r.y > 28 ? 1 : -1; this.bm(r.x, r.y - .2 * d, -.95, r.x, r.y + 1.5 * d, -.95, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.35 * d, -.85).rotation.z = .06; }
    // 赤を返す織り枠と、返した赤が張る道
    { const [x, y] = W.c.give.at, z = -1.25; for (const s of [-1, 1]) this.bm(x + s * 1.05, y - .1, z, x + s * .9, y + 2.7, z, .2); this.bm(x - 1.25, y + 2.55, z, x + 1.25, y + 2.55, z, .2); this.bm(x - 1.2, y + .5, z, x + 1.2, y + .5, z, .17); const L = []; for (let i = 0; i < 5; i++) for (const o of [-.07, .07]) if (i) L.push([[[x - .72 + i * .36 + o, y + .5, z + .04], [x - .72 + i * .36 + o, y + 2.55, z + .04]], .028, HUE[i].map(v => v * .35 + .28)]); this.mesh(this.cords(L, 4, 5), this.skyM);
      const R = [.70, .055, .04], K = []; for (const o of [-.07, .07]) K.push([[[x - .72 + o, y + .5, z + .05], [x - .72 + o, y + 2.55, z + .05]], .045, R]); this.redM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a0a06 }); this.redIn = this.mesh(this.cords(K, 4, 6), this.redM); this.giveG = glow(4.6, 4.6, 0xff8a70, 0); this.giveG.position.set(x, y + 1.4, z + .5); this.giveG.renderOrder = 4; this.add(this.giveG);
      const l = T.ledges.find(l => l.thread), len = l.x1 - l.x0 + 1, B = []; for (let i = 0; i < 9; i++) { const P = []; for (let j = 0; j <= 20; j++) P.push([len * j / 20, -.16 + Math.sin(j * 1.9 + i * 2.2) * .04, lerp(-1.15, .95, i / 8) + Math.sin(j * 1.3 + i) * .05]); B.push([P, .14, R.map(v => v * rr(.8, 1.15))]); } for (let x = 1.2; x < len; x += 1.9) B.push([[[x, -.3, -1.3], [x, .02, -1.0], [x + .06, .02, .8], [x, -.3, 1.15]], .07, [.80, .30, .18]]); for (const z of [-1.5, 1.3]) { const P = []; for (let j = 0; j <= 24; j++) P.push([len * j / 24, .0 + Math.sin(j * .9) * .25, z + Math.cos(j * .9) * .25]); B.push([P, .05, R]); }
      const g = this.red = new THREE.Group(); g.position.set(l.x0 - .5, l.y, 0); const m = new THREE.Mesh(this.cords(B, 60, 6), this.redM); m.castShadow = m.receiveShadow = true; g.add(m); this.add(g); }
  }
  undersideDraw(dt) {
    const w = this.w, p = w.p, T = this.time, O = this._o ||= new THREE.Object3D(), end = w.nearEnd(), wx = end ? end.l.root[(end.d > 0) === (w.s > 0) ? 'x1' : 'x0'] : null;
    for (const q of this.tips) { const on = end && q.e === wx && q.y === end.l.root.y; q.g.material.opacity = lerp(q.g.material.opacity, on ? .24 + Math.sin(T * 4) * .07 : .04, Math.min(1, dt * 6)); }
    for (const q of this.loops) { const used = p.hoop === q.r; q.k = clamp(q.k + (used ? dt * 5 : -dt), 0, 1); q.g.rotation.z += dt * (.25 + q.k * 6); q.g.rotation.y = Math.sin(T * .7) * .22; q.g.scale.setScalar(1 + Math.sin(T * 2) * .02 + q.k * .22); q.h.material.opacity = .10 + Math.sin(T * 2) * .03 + q.k * .2; }
    this.flow.p.forEach((s, i) => { const r = w.rings[s[0]]; s[1] = (s[1] + dt * s[4]) % 1; const u = s[1], y = r.wy + lerp(-6, s[0] ? 9 : 17, u), e = Math.sin(u * Math.PI); O.position.set(r.wx + s[2] * (.4 + Math.abs(u - .28) * 1.6), y, s[3]); O.rotation.set(0, 0, 0); O.scale.set(.13 * e, .42 * e, 1); O.updateMatrix(); this.flow.m.setMatrixAt(i, O.matrix); }); this.flow.m.instanceMatrix.needsUpdate = true;
    const k = w.given ? ss(0, 1, (w.givenT - .5) / 1.7) : 0; this.red.visible = k > 0; this.red.scale.x = Math.max(.001, k); this.redIn.visible = w.given; const pulse = w.given ? Math.exp(-w.givenT * .7) : 0; this.redM.emissive.setRGB(.10 + pulse * .5 + Math.sin(T * 1.6) * .02, .025 + pulse * .12, .018 + pulse * .08); this.giveG.material.opacity = w.given ? pulse * .7 + .06 : (w.nearGive() ? .4 : .2) + Math.sin(T * 3) * .06;
  }
  // ---------- 第12層：浮き島の群れ ----------
  /** 根もとの曲がった小さな木。葉は spray でまとめて付ける */
  bush(x, y, z, h, d, Lf, Tw, L) {
    const P = [[x, y - .3, z], [x + d * h * .10, y + h * .3, z + .05], [x + d * h * .04, y + h * .6, z - .1], [x + d * h * .3, y + h, z]]; L.push([P, .13 * h / 3 + .06, [.30, .21, .14]]);
    for (const [u, s] of [[.62, -1], [.74, 1], [.86, -1], [.95, 1], [1, d]]) { const k = Math.min(3, Math.floor(u * 3)), f = u * 3 - k, a = P[k], b = P[Math.min(3, k + 1)]; for (const e of [0, 1]) this.spray(Lf, Tw, lerp(a[0], b[0], f), lerp(a[1], b[1], f), z + rr(-.3, .3), (s + rr(-.3, .3)) * (e ? 1 : .7), h * rr(.38, .55), .62, e ? 0 : 1); }
  }
  /** 軽い島ひとつ。原点が上面の中央 */
  lightIsle(q, i, [hx, hy], HUE, glow) {
    const top = this.root, g = new THREE.Group(), off = { value: new THREE.Matrix4() }, dy = { value: 0 }; const m = this.rockMat({ ...this.L, side: this.L.side.map(v => v * 1.08) }, false); m.side = THREE.DoubleSide; Object.assign(m.userData, { inv: off, lift: dy }); const keep = this.isleM; this.isleM = m; this.root = g; this.isle({ x0: -q.w / 2, x1: q.w / 2, y: 0 }, 40 + i, 2.9, 0); this.isleM = keep; this.fuse([...g.children], g);
      const L = [], G = [], F = [], K = []; L.push([[[-.5, -.4, -.75], [-.62, .7, -.75], [-.3, 1.5, -.7], [0, 2.05, -.3]], .14, [.46, .33, .21]]); HUE.forEach((col, j) => { const P = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * 6.283; P.push([-.30 + j * .07 + Math.cos(a) * .19, 1.42 + j * .13, -.68 + j * .07 + Math.sin(a) * .19]); } L.push([P, .05, col]); });
      for (let k = 0; k < 12; k++) { const x = rr(-2.4, 2.4), z = rr(-3.2, .9), H = rr(1.2, 3.6), y0 = -2.6 + Math.abs(x) * .5; L.push([[[x, y0 + .4, z], [x + rr(-.2, .2), y0 - H * .3, z], [x + rr(-.5, .5), y0 - H * .7, z + rr(-.3, .3)], [x + rr(-.7, .7), y0 - H, z]], rr(.03, .075), k % 4 ? [.36, .26, .17] : [.44, .48, .22]]); }
      for (let k = 0; k < 46; k++) G.push([rr(.2 - q.w / 2, q.w / 2 - .2), -.03, rnd() < .72 ? rr(-4, -.8) : rr(.5, 1.2)]); this.bush((i % 2 ? 1 : -1) * rr(1.5, 2), 0, -3.2, rr(1.7, 2.5), i % 2 ? -1 : 1, F, K, L); this.mesh(this.cords(L, 12, 5), this.skyM); this.fuzz(G, 1, [[.44, .60, .20], [.54, .64, .24], [.70, .66, .28]]); this.leaves(F); this.twigs(K); this.root = top;
      const h = glow(3, 3, 0xffe0a0, 0); h.position.set(0, 2, -.1); h.renderOrder = 4; g.add(h); this.add(g); return { q, g, m, off, dy, hx, hy, h, dust: 0 }; 
  }
  floats() {
    const W = this.w, T = W.c.terrain, HUE = [[.78, .16, .13], [.86, .52, .10], [.20, .52, .22], [.13, .33, .82], [.44, .22, .74]], heavy = T.ledges.filter(l => !l.isle), top = this.root; this.knots = []; this.isleM = this.rockMat(this.L, false); this.isleM.side = THREE.DoubleSide; this.skyM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x141820 }); this.cloudSea();
    const glow = (w, h, col, o = 0) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.dot(), color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const C = [], Lf = [], Tw = [], A = [];
    // 重い島：下へ深い岩。奥から太い根が抱えている
    heavy.forEach((l, i) => { this.isle(l, i + 1, l.t + (l.t > 10 ? 1 : .6), 1); const c = (l.x0 + l.x1) / 2, a = (l.x1 - l.x0) / 2; for (let k = 0; k < (l.x1 - l.x0) * 6; k++) A.push([rr(l.x0 + .1, l.x1 - .1), l.y - .03, rnd() < .7 ? rr(-4.4, -.9) : rr(.5, 1.2)]); for (let k = 0; k < 6; k++) { const x = c + rr(-.8, .8) * a, H = rr(1.5, 5); C.push([[[x, l.y - l.t * .45, .5], [x + rr(-.4, .4), l.y - l.t * .7, 1.0], [x + rr(-.8, .8), l.y - l.t - H * .3, .4], [x + rr(-1, 1), l.y - l.t - H, 0]], rr(.05, .11), [.34, .24, .16]]); }
      const n = 1 + (l.x1 - l.x0 > 17); for (let k = 0; k < n; k++) this.bush(lerp(l.x0, l.x1, [.2, .76][(i + k) % 2]) + rr(-1, 1), l.y, rr(-4, -3.2), rr(3, 4.6), k ? -1 : 1, Lf, Tw, C); });
    for (const x of [-9, 5]) this.bush(x, 0, -4.2, rr(3.4, 4.6), 1, Lf, Tw, C);
    // 空から下りる根。枝先が、軽い島の帰る場所まで来ている
    for (const [P, t, e] of [[[[58, 170, -48], [54, 120, -46], [62, 82, -42], [52, 44, -40], [58, 10, -42], [48, -30, -46]], 8.5, .42], [[[118, 150, -46], [122, 100, -43], [112, 66, -38], [120, 30, -35], [130, -10, -38]], 5, .35], [[[-14, 150, -44], [-10, 100, -40], [-20, 60, -36], [-8, 26, -34], [-18, -14, -36]], 4.6, .3], [[[54, 100, -42], [78, 92, -38], [104, 96, -34], [136, 82, -38]], 2.8, .3], [[[54, 52, -40], [30, 46, -35], [4, 52, -34], [-24, 42, -40]], 2.8, .25], [[[114, 60, -37], [96, 62, -33], [72, 74, -32], [44, 70, -36]], 2.0, .25]]) this.root3(P, t, e, 70);
    this.tendon = W.isles.map((q, i) => { const [x, y] = q.home, s = i % 2 ? 1 : -1, B = [x + s * 2.4, y - 5.2, -7.5]; this.root3([[lerp(x, 58, .5) + s * 8, y - 16, -40], [x + s * 9, y - 12, -24], [x + s * 5, y - 9, -13], B], 1.5, .22, 40); return B; });
    { const L = []; HUE.forEach((col, i) => { const P = []; for (let k = 0; k <= 30; k++) { const u = k / 30, y = lerp(150, -20, u), a = u * 13 + i * .5; P.push([56 + Math.sin(y * .05) * 4 + Math.cos(a) * 7.6, y, -43 + Math.sin(a) * 7.6]); } L.push([P, .38, col]); }); this.mesh(this.cords(L, 90, 6), this.skyM).castShadow = false; }
    this.fuse([...top.children].filter(o => o.isMesh && (o.material === this.iceM || o.material === this.isleM)), top);
    // 遠くの浮き島。奥ほど霞む
    for (let i = 0; i < 11; i++) { const g = new THREE.Group(), w = rr(3, 7); this.root = g; this.isle({ x0: -w, x1: w, y: 0 }, 20 + i, rr(4, 9), 0); this.root = top; this.fuse([...g.children], g); g.children.forEach(o => o.castShadow = o.receiveShadow = false); g.position.set(-22 + i * 15 + rr(-4, 4), rr(-4, 74), rr(-34, -18)); this.add(g); }
    this.fuzz(A, 1, [[.36, .52, .18], [.46, .58, .20], [.28, .42, .18], [.62, .60, .24]]);
    // 麓側の岸：第11層で返した赤が、ここまで来ている
    for (let i = 0; i < 6; i++) { const P = []; for (let k = 0; k <= 14; k++) { const u = k / 14; P.push([lerp(-30, -3 + i * .5, u), .10 + Math.sin(u * 19 + i) * .05 + (1 - u) * 1.2, lerp(-1.5, -.7, i / 5) + Math.sin(u * 11 + i) * .1]); } C.push([P, .10, [.70, .08, .05]]); }
    // 支点：岩の縁に立つ古い杭。五色の巻き
    for (const o of W.anchors) { if (o.isle) continue; const l = heavy.find(l => Math.abs(o.x - l.x0) < 2 && Math.abs(o.y - l.y) < 5), y = l.y; if (o.y > y) { C.push([[[o.x + 1.6, y - .5, -.8], [o.x + 1.3, y + 1.4, -.8], [o.x + .7, o.y - .1, -.6], [o.x - .1, o.y + .3, -.3]], .20, [.44, .31, .20]]); } else this.rock(o.x + .3, o.y + .3, -.8, .7, .55, .6, 30 + o.x).material = this.isleM; HUE.forEach((col, i) => { const P = []; for (let j = 0; j <= 10; j++) { const a = j / 10 * 6.283, x = o.x + .28 + i * .13; P.push([x, (o.y > y ? o.y + .12 - i * .10 : o.y + .3) + Math.sin(a) * .27, -.42 - i * .04 + Math.cos(a) * .27]); } C.push([P, .055, col]); }); }
    // 先人の野営跡。上の島ほど、残っている物が少ない
    { const cloth = new THREE.MeshLambertMaterial({ color: 0xb7a27c, emissive: 0x1c160c, side: THREE.DoubleSide }), camp = (x, y, k) => { const z = -2.7; if (k > 1) { for (const [a, b] of [[-1.7, 0], [1.7, 0]]) { this.bm(x + a, y - .1, z - .8, x + a * .92, y + 2.1, z, .1); this.bm(x + a, y - .1, z + .9, x + a * .92, y + 2.1, z, .1); } this.bm(x - 1.9, y + 2.05, z, x + 1.9, y + 2.05, z, .09);
        const g = new THREE.PlaneGeometry(3.3, 2.5, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) / 2.5 + .5; p.setXYZ(i, u, .1 + v * 1.98 - Math.sin(v * 3.14) * .28 + (v < .12 ? noise(u * 2.3, 4) * .45 : 0), 1.05 * (1 - v) + Math.sin(u * 3) * .05); } g.computeVertexNormals(); this.mesh(g, cloth, x, y, z); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; this.rock(x + 3 + Math.cos(a) * .55, y + .05, -1.75 + Math.sin(a) * .42, .17, .13, .15, 60 + i).material = this.isleM; } for (let i = 0; i < 3; i++) this.bm(x + 2.7 + i * .2, y + .06, -1.9 + i * .1, x + 3.2 - i * .1, y + .16, -1.6 - i * .05, .07); if (k > 0) for (let i = 0; i < 4; i++) { const P = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * 6.283; P.push([x - 2.6 + Math.cos(a) * (.42 - i * .03), y + .07 + i * .08, -1.7 + Math.sin(a) * (.32 - i * .02)]); } C.push([P, .055, [.52, .44, .32]]); } }; const R = W.records; camp(R[0].x - 3, 0, 2); camp(R[1].x - 3.5, 20, 2); camp(R[2].x - 3, 26, 1); camp(R[3].x - 4, 44, 0);
      for (const r of R) { this.bm(r.x, r.y - .2, -.95, r.x, r.y + 1.5, -.95, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.35, -.85).rotation.z = .06; } HUE.forEach((col, i) => C.push([[[R[3].x - .45, R[3].y + 1.14 + i * .1, -.78], [R[3].x + .05, R[3].y + 1.16 + i * .1, -.78], [R[3].x + .55, R[3].y + 1.20 + i * .1, -.78]], .022, col])); }
    // 金を返す織り枠。赤はもう通っている
    { const [x, y] = W.c.give.at, z = -1.25; for (const s of [-1, 1]) this.bm(x + s * 1.05, y - .1, z, x + s * .9, y + 2.7, z, .2); this.bm(x - 1.25, y + 2.55, z, x + 1.25, y + 2.55, z, .2); this.bm(x - 1.2, y + .5, z, x + 1.2, y + .5, z, .17); for (let i = 0; i < 5; i++) for (const o of [-.07, .07]) if (i !== 1) C.push([[[x - .72 + i * .36 + o, y + .5, z + .04], [x - .72 + i * .36 + o, y + 2.55, z + .04]], i ? .028 : .045, i ? HUE[i].map(v => v * .35 + .28) : [.74, .10, .07]]);
      this.goldM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a2606 }); const K = []; for (const o of [-.07, .07]) K.push([[[x - .36 + o, y + .5, z + .05], [x - .36 + o, y + 2.55, z + .05]], .045, [.92, .60, .12]]); this.goldIn = this.mesh(this.cords(K, 4, 6), this.goldM); this.giveG = glow(4.6, 4.6, 0xffcf6a, 0); this.giveG.position.set(x, y + 1.4, z + .5); this.giveG.renderOrder = 4; this.add(this.giveG);
      // 返した金が、並んだ島を縫っていく。縁の前と後ろを通る
      const S = [...W.isles].sort((a, b) => a.gold[1] - b.gold[1]), end = heavy.at(-1); this.goldL = [-1.9, -1.55, 1.25, 1.5].map((dz, i) => { const P = [[x - .3, y + 1.2, z], [70.6, 44.5, dz * .9]]; for (const q of S) { const [gx, gy] = q.gold; P.push([gx + 2.9, gy - .12, dz * 1.06], [gx, gy - .30 + (i % 2) * .16, dz * 1.2], [gx - 2.9, gy - .12, dz * 1.06]); } P.push([end.x1 + .1, end.y - .1, dz], [end.x1 - 3, end.y + .1, dz * .8]); const m = new THREE.Mesh(this.cords([[P, .085, [.86, .44, .04]]], 220, 6), this.goldM); m.castShadow = true; m.frustumCulled = false; this.add(m); return m; }); }
    this.mesh(this.cords(C, 14, 5), this.skyM); this.tiles(Lf).forEach(L => this.leaves(L)); this.twigs(Tw);
    // 軽い島：動くので、ひとつずつ組にする。模様が岩の上を滑らないように、動いた分を引いて描く
    this.floatL = W.isles.map((q, i) => this.lightIsle(q, i, q.home, HUE, glow));
    // 島と根をつなぐ、細い蔓
    this.vine = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshLambertMaterial({ color: 0x6b5236 }), W.isles.length * 24); this.vine.frustumCulled = false; this.add(this.vine);
  }
  // ---- 雲の川（第13層） ----
  /** 流れる雲の帯。道筋に沿った面を、奥行きを変えて重ねる */
  stream(T, L, ph, z, o) {
    const n = Math.ceil(L), P = [], U = [], I = [], K = [], M = 6; for (let i = 0; i <= n; i++) {
      const at = k => T[clamp(Math.round(k / n * (T.length - 1)), 0, T.length - 1)], a = at(i), b = at(i + 1.5), c = at(i - 1.5), dx = b[0] - c[0], dy = b[1] - c[1], d = Math.hypot(dx, dy) || 1, tx = dx / d, ty = dy / d, s = tx < 0 ? -1 : 1, fl = Math.abs(tx), w = lerp(o.w * 1.15, o.w, fl);
      for (let j = 0; j <= M; j++) { const v = j / M * 2 - 1; P.push(a[0] - ty * s * v * w, a[1] + Math.abs(tx) * v * w - (o.drop || 0) * fl + (1 - fl) * 0, z); U.push(i / n * L, v); K.push(o.front ? .10 + .90 * ss(.35, .95, fl) : 1); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j; I.push(p, p + M + 1, p + 1, p + 1, p + M + 1, p + M + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('see', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); const [A, B] = this.L.cloud;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { n: { value: this.tex.noise }, p: ph.p, k: ph.k, gr: ph.g, L: { value: L }, a: { value: new V3(...A) }, b: { value: new V3(...B) }, al: { value: o.a }, sd: { value: o.sd }, far: { value: o.far || 0 }, mc: { value: this.mistC } },
      vertexShader: 'attribute float see;varying float vs;varying vec2 u;void main(){u=uv;vs=see;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D n;uniform float p,k,gr,L,al,sd,far;uniform vec3 a,b,mc;varying vec2 u;varying float vs;
      float F(vec2 q){return texture2D(n,q*vec2(.022,.17)+sd).r*.62+texture2D(n,q*vec2(.055,.40)+sd*1.7).r*.38;}
      void main(){float x=u.x-p,bend=(texture2D(n,vec2(x*.013+sd,sd)).g-.5)*.7;vec2 q=vec2(x*.8,u.y*1.2+bend);float d=F(q),hi=F(q+vec2(.35,.34));
      float e=1.-abs(u.y),body=smoothstep(.0,.62,e+(d-.5)*1.15);float c=body*smoothstep(.16,.52,d+e*.35);c*=smoothstep(0.,6.,u.x)*smoothstep(L,L-6.,u.x);
      float li=clamp(.52+(d-hi)*3.4+u.y*.40,0.,1.);vec3 col=mix(b,a,li);float s=texture2D(n,vec2(x*.028+sd,u.y*1.35+bend)).b*texture2D(n,vec2(x*.05,u.y*2.1+sd)).r;col+=vec3(.9,1.,.86)*smoothstep(.34,.62,s)*.22;
      float th=smoothstep(.09,.0,abs(u.y-.18+sin(x*.34+sd*9.)*.22+bend))*gr;col=mix(col,vec3(.34,.92,.40),th*.75);col=mix(col,mc,far);gl_FragColor=vec4(col,clamp(c*al*k*vs,0.,1.));\n#include <colorspace_fragment>\n}` });
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o.order; this.add(q); return q;
  }
  river() {
    const W = this.w, T = W.c.terrain, HUE = [[.78, .16, .13], [.86, .52, .10], [.20, .52, .22], [.13, .33, .82], [.44, .22, .74]], heavy = T.ledges.filter(l => !l.isle), top = this.root; this.knots = []; this.isleM = this.rockMat(this.L, false); this.isleM.side = THREE.DoubleSide; this.skyM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x141c1a }); this.cloudSea();
    const glow = (w, h, col, o = 0) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.dot(), color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), C = [], Lf = [], Tw = [], A = [];
    heavy.forEach((l, i) => { this.isle(l, i + 7, l.t + (l.t > 10 ? 1 : .6), 1); const c = (l.x0 + l.x1) / 2, a = (l.x1 - l.x0) / 2; for (let k = 0; k < (l.x1 - l.x0) * 6; k++) A.push([rr(l.x0 + .1, l.x1 - .1), l.y - .03, rnd() < .7 ? rr(-4.4, -.9) : rr(.5, 1.2)]); for (let k = 0; k < 6; k++) { const x = c + rr(-.8, .8) * a, H = rr(1.5, 5); C.push([[[x, l.y - l.t * .45, .5], [x + rr(-.4, .4), l.y - l.t * .7, 1.0], [x + rr(-.8, .8), l.y - l.t - H * .3, .4], [x + rr(-1, 1), l.y - l.t - H, 0]], rr(.05, .11), [.34, .26, .16]]); }
      const n = 1 + (l.x1 - l.x0 > 17); for (let k = 0; k < n; k++) this.bush(lerp(l.x0, l.x1, [.24, .78][(i + k) % 2]) + rr(-1, 1), l.y, rr(-4, -3.2), rr(3, 4.4), k ? -1 : 1, Lf, Tw, C); });
    for (const x of [-9, 4]) this.bush(x, 0, -4.2, rr(3.4, 4.6), 1, Lf, Tw, C);
    // 奥の太い根。川は、この根の間を縫って流れる
    for (const [P, t, e] of [[[[70, 170, -50], [74, 120, -47], [66, 82, -44], [76, 40, -42], [68, 6, -44], [78, -30, -48]], 8, .4], [[[132, 150, -46], [126, 104, -43], [136, 60, -39], [128, 24, -37], [138, -14, -39]], 5, .35], [[[-8, 150, -46], [-14, 104, -41], [-4, 60, -38], [-14, 24, -36], [-6, -14, -38]], 5, .3], [[[70, 104, -43], [44, 92, -38], [16, 98, -35], [-18, 86, -38]], 2.8, .3], [[[72, 58, -41], [98, 66, -36], [122, 58, -35], [150, 66, -40]], 2.6, .25]]) this.root3(P, t, e, 70);
    { const L = []; HUE.forEach((col, i) => { const P = []; for (let k = 0; k <= 30; k++) { const u = k / 30, y = lerp(150, -20, u), a = u * 13 + i * .5; P.push([71 + Math.sin(y * .05) * 4 + Math.cos(a) * 7.6, y, -45 + Math.sin(a) * 7.6]); } L.push([P, .38, col]); }); this.mesh(this.cords(L, 90, 6), this.skyM).castShadow = false; }
    this.fuse([...top.children].filter(o => o.isMesh && (o.material === this.iceM || o.material === this.isleM)), top);
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(), w = rr(3, 6.5); this.root = g; this.isle({ x0: -w, x1: w, y: 0 }, 30 + i, rr(4, 9), 0); this.root = top; this.fuse([...g.children], g); g.children.forEach(o => o.castShadow = o.receiveShadow = false); g.position.set(-18 + i * 18 + rr(-5, 5), rr(-2, 76), rr(-36, -20)); this.add(g); }
    this.fuzz(A, 1, [[.34, .54, .22], [.42, .60, .24], [.26, .44, .20], [.60, .64, .30]]);
    // 川：奥に2枚、手前に2枚。島は、その間を流れる
    this.streams = W.rivers.map((r, i) => { const ph = { p: { value: 0 }, k: { value: r.dry ? .3 : 1 }, g: { value: 0 } }; this.stream(r.T, r.L, ph, -5.6, { w: 3.1, a: .95, sd: i * .37 + .1, order: 1, drop: .3 }); this.stream(r.T, r.L, ph, -3.6, { w: 2.4, a: .85, sd: i * .37 + .3, order: 2, drop: 1.0 }); this.stream(r.T, r.L, ph, 1.9, { w: 1.7, a: .92, sd: i * .37 + .5, order: 6, drop: 2.5, front: 1 }); this.stream(r.T, r.L, ph, 2.9, { w: 1.5, a: .7, sd: i * .37 + .7, order: 7, drop: 3.5, front: 1 }); return { r, ph }; });
    // 遠くを流れる、大きな川
    this.farS = [[[[-60, 20], [-10, 30], [40, 22], [90, 34], [150, 26], [210, 36]], -30, 3.4, .5], [[[210, 66], [150, 58], [100, 70], [50, 60], [0, 72], [-60, 62]], -34, 3.8, .55], [[[-60, -6], [0, 2], [60, -6], [120, 4], [210, -4]], -27, 3.0, .42]].map(([P, z, w, f], i) => { const c = new THREE.CatmullRomCurve3(P.map(q => new V3(q[0], q[1], 0))), L = c.getLength(), ph = { p: { value: i * 40 }, k: { value: .8 }, g: { value: 0 } }; this.stream(c.getSpacedPoints(300).map(v => [v.x, v.y]), L, ph, z, { w, a: .85, sd: i * .29 + .05, order: -20 + i, far: f }); return { ph, v: [3, 2.4, 3.4][i] }; });
    // 雲の出入り口：わき立つ雲
    this.spoutL = W.rivers.flatMap((r, i) => [0, 1].flatMap(e => Array.from({ length: 3 }, (_, k) => { const [x, y] = r.T[e ? r.T.length - 1 : 0], o = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ map: this.tex.cloud, transparent: true, depthWrite: false, fog: false, opacity: .8, color: 0xe6f4ee, side: THREE.DoubleSide })); o.scale.set(rr(5, 7) * (rnd() < .5 ? -1 : 1), rr(4, 6), 1); o.position.set(x + rr(-2, 2), y + rr(-1.4, 1.4), [-4.4, 2.2, 3.2][k]); o.renderOrder = k ? 8 : 3; o.userData = { x: o.position.x, y: o.position.y, p: rr(0, 6), dry: r.dry }; this.add(o); return o; })));
    // 麓側の岸：返した赤と金が、ここまで来ている
    for (let i = 0; i < 6; i++) { const P = []; for (let k = 0; k <= 14; k++) { const u = k / 14; P.push([lerp(-30, -3 + i * .5, u), .10 + Math.sin(u * 19 + i) * .05 + (1 - u) * 1.2, lerp(-1.5, -.7, i / 5) + Math.sin(u * 11 + i) * .1]); } C.push([P, .10, i % 2 ? [.80, .48, .06] : [.70, .08, .05]]); }
    // 記録：刻まれた岩、擦れた岩、言い伝えの札
    { const R = Object.fromEntries(W.records.map(r => [r.id.slice(-1), r])), slab = (r, sx, sy, sd) => { const m = this.rock(r.x, r.y + sy * .55, -1.7, sx, sy, .5, sd); m.material = this.isleM; }; slab(R.a, 1.3, 1.1, 71); for (let i = 0; i < 11; i++) { const x = R.a.x - .8 + i * .16, h = i % 5 === 4 ? .5 : .28; C.push([[[x, R.a.y + .55, -1.12], [x + .02, R.a.y + .55 + h * .5, -1.10], [x, R.a.y + .55 + h, -1.12]], .022, [.96, .94, .80]]); }
      slab(R.c, 1.0, 1.2, 74); for (let i = 0; i < 5; i++) { const P = []; for (let j = 0; j <= 12; j++) { const a = j / 12 * 6.283; P.push([R.c.x + Math.cos(a) * (.98 - i * .02), R.c.y + .5 + i * .13 + Math.sin(a * 2) * .03, -1.7 + Math.sin(a) * .66]); } C.push([P, .035, [.30, .24, .17]]); }
      const r = R.d; this.bm(r.x, r.y - .2, -.95, r.x, r.y + 1.5, -.95, .13); this.mesh(new THREE.BoxGeometry(1.2, .7, .07), this.wood, r.x + .05, r.y + 1.35, -.85).rotation.z = .06; }
    // 緑を返す織り枠。赤と金は、もう通っている
    { const [x, y] = W.c.give.at, z = -1.25; for (const s of [-1, 1]) this.bm(x + s * 1.05, y - .1, z, x + s * .9, y + 2.7, z, .2); this.bm(x - 1.25, y + 2.55, z, x + 1.25, y + 2.55, z, .2); this.bm(x - 1.2, y + .5, z, x + 1.2, y + .5, z, .17); for (let i = 0; i < 5; i++) for (const o of [-.07, .07]) if (i !== 2) C.push([[[x - .72 + i * .36 + o, y + .5, z + .04], [x - .72 + i * .36 + o, y + 2.55, z + .04]], i > 2 ? .028 : .045, i > 2 ? HUE[i].map(v => v * .35 + .28) : [[.74, .10, .07], [.88, .56, .10]][i]]);
      this.goldM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x0a3010 }); const K = []; for (const o of [-.07, .07]) K.push([[[x + o, y + .5, z + .05], [x + o, y + 2.55, z + .05]], .045, [.16, .74, .24]]); this.goldIn = this.mesh(this.cords(K, 4, 6), this.goldM); this.giveG = glow(4.6, 4.6, 0x9cffa8, 0); this.giveG.position.set(x, y + 1.4, z + .5); this.giveG.renderOrder = 4; this.add(this.giveG);
      // 返した緑が岸を這い、奥の川へ流れ込む
      const r6 = W.rivers.find(r => r.dry), S = r6.T.filter((_, i) => i % 10 === 0 && i > 66); this.goldL = [-1.9, -1.4, 1.3].map((dz, i) => { const P = [[x - .2, y + 1.2, z], [x - 2, y + .1, dz * .8], [16.5, y + .06, dz * .8], [14.4, y - .1, dz]]; for (const [k, q] of S.entries()) P.push([q[0] + Math.sin(k * .8 + i * 2) * .5, q[1] - 1.3 + Math.cos(k * .7 + i) * .5, dz * 1.4]); const m = new THREE.Mesh(this.cords([[P, .085, [.10, .56, .18]]], 260, 6), this.goldM); m.castShadow = true; m.frustumCulled = false; this.add(m); return m; }); }
    this.mesh(this.cords(C, 14, 5), this.skyM); this.tiles(Lf).forEach(L => this.leaves(L)); this.twigs(Tw);
    this.floatL = W.isles.map((q, i) => this.lightIsle(q, i, [0, 0], HUE, glow));
    // 索道の金具を載せて流れる島
    { const r = W.records.find(r => r.isle), f = this.floatL.find(f => f.q === r.isle), x = r.dx; this.root = f.g; this.bm(x - .7, -.2, -1.5, x - .45, 2.3, -1.5, .2); this.bm(x + .75, -.2, -1.5, x + .5, 2.3, -1.5, .2); this.bm(x - .9, 2.25, -1.5, x + .9, 2.25, -1.5, .2); this.bm(x - .62, 1.0, -1.5, x + .62, 1.5, -1.5, .12, this.rust); this.wheel(x, 1.7, -1.25, .62); this.wire([x - .6, 1.75, -1.2], [x - 1.9, .1, -1.1], -.2, .04); this.wire([x + .6, 1.75, -1.2], [x + 1.5, .06, -.9], .1, .04); this.root = top; }
  }
  riverDraw(dt) {
    const w = this.w, T = this.time, on = w.aboard(), tg = w.targets();
    for (const f of this.floatL) { const { q } = f, k = ss(0, 1, w.shownIsle(q)), y = q.y; f.g.visible = k > .02; f.g.scale.setScalar(Math.max(.02, k)); f.g.position.set(q.x, y, 0); f.off.value.makeTranslation(-q.x, -y, 0); f.dy.value = y; const r = this.ringOf.get(q.id); if (r) r.position.set(q.x, y + 2, 0); f.h.material.opacity = lerp(f.h.material.opacity, w.tether?.anchor === q.anchor ? .20 : tg.some(t => t.a.isle === q && t.ok) ? .16 + Math.sin(T * 3) * .05 : 0, Math.min(1, dt * 6)); }
    for (const s of this.streams) { const run = !s.r.dry || w.given; s.v = lerp(s.v || 0, run ? s.r.speed : 0, Math.min(1, dt)); s.ph.p.value += s.v * dt; s.ph.k.value = lerp(s.ph.k.value, run ? 1 : .26, Math.min(1, dt * .8)); s.ph.g.value = lerp(s.ph.g.value, w.given ? s.r.dry ? 1 : .35 : 0, Math.min(1, dt * .5)); }
    for (const s of this.farS) s.ph.p.value += s.v * dt; for (const o of this.spoutL) { const u = o.userData; o.position.set(u.x + Math.sin(T * .5 + u.p) * .5, u.y + Math.sin(T * .37 + u.p) * .4, o.position.z); o.material.opacity = u.dry && !w.given ? .35 : .8; }
    const k = w.given ? ss(0, 1, (w.givenT - .8) / 6) : 0; for (const [i, m] of this.goldL.entries()) { const N = m.geometry.index.count, c = Math.floor(N * clamp(k * 1.12 - i * .04, 0, 1) / 36) * 36; m.visible = c > 0; m.geometry.setDrawRange(0, c); } this.goldIn.visible = w.given; const pulse = w.given ? Math.exp(-w.givenT * .5) : 0; this.goldM.emissive.setRGB(.01 + pulse * .1, .10 + pulse * .45 + Math.sin(T * 1.6) * .02, .03 + pulse * .12); this.giveG.material.opacity = w.given ? pulse * .7 + .06 : (w.nearGive() ? .4 : .2) + Math.sin(T * 3) * .06;
  }
  floatsDraw(dt) {
    const w = this.w, T = this.time, O = this._o ||= new THREE.Object3D(), on = w.aboard(), tg = w.targets().filter(t => t.a.isle), V = this._w ||= [new V3(), new V3(), new V3(0, 1, 0)]; let n = 0;
    this.floatL.forEach((f, i) => { const { q } = f, dx = q.x - f.hx, dy = q.y - f.hy; f.g.position.set(q.x, q.y, 0); f.off.value.makeTranslation(-dx, -dy, 0); f.dy.value = dy; const r = this.ringOf.get(q.id); if (r) r.position.set(q.x, q.y + 2, 0); f.h.material.opacity = lerp(f.h.material.opacity, w.tether?.anchor === q.anchor ? .20 : tg.some(t => t.a.isle === q) ? .16 + Math.sin(T * 3) * .05 : 0, Math.min(1, dt * 6));
      // 蔓は、島が遠いほど張る。金を返したあとは、ほどける
      const B = this.tendon[i], k = w.given ? 1 - ss(.3, 1.2, w.givenT) : 1, sag = 2.6 * clamp(1 - q.away / 12, .1, 1), S = 12; for (let s = 0; s < 2; s++) { const ex = q.x + (s ? 1.4 : -1.4), ey = q.y - 2.1, ez = -2.2; for (let j = 0; j < S; j++) { const P = u => [lerp(B[0], ex, u), lerp(B[1], ey, u) - 4 * sag * u * (1 - u) * (s ? .7 : 1), lerp(B[2], ez, u)], a = P(j / S), b = P((j + 1) / S); V[0].set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = V[0].length(); O.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); O.quaternion.setFromUnitVectors(V[2], V[0].normalize()); const t = lerp(.15, .055, j / S) * k; O.scale.set(t, k ? len * 1.05 : 0, t); O.updateMatrix(); this.vine.setMatrixAt(n++, O.matrix); } } }); O.rotation.set(0, 0, 0); this.vine.instanceMatrix.needsUpdate = true;
    const k = w.given ? ss(0, 1, (w.givenT - 1.2) / 5) : 0; for (const [i, m] of this.goldL.entries()) { const N = m.geometry.index.count, c = Math.floor(N * clamp(k * 1.12 - i * .04, 0, 1) / 36) * 36; m.visible = c > 0; m.geometry.setDrawRange(0, c); } this.goldIn.visible = w.given; const pulse = w.given ? Math.exp(-w.givenT * .5) : 0; this.goldM.emissive.setRGB(.10 + pulse * .45 + Math.sin(T * 1.6) * .02, .045 + pulse * .24, .004 + pulse * .03); this.giveG.material.opacity = w.given ? pulse * .7 + .06 : (w.nearGive() ? .4 : .2) + Math.sin(T * 3) * .06;
  }
  /** 拍を合わせる間、ほかの二人も頂の岩に立つ */
  drawMates() {
    const w = this.w, P = View.PARTS; if (this.extraRoot !== this.root) { this.extra = {}; this.extraRoot = this.root; } const list = w.sync ? w.c.party.available.filter(id => id !== w.who) : [], keep = P.map(k => this[k]); for (const id in this.extra) { this.extra[id][0].visible = false; this.extra[id][3].forEach(b => b.visible = false); }
    list.forEach((id, i) => { if (!this.extra[id]) { this.actor(); this.setMan(id); this.extra[id] = P.map(k => this[k]); } P.forEach((k, j) => this[k] = this.extra[id][j]); this.man.visible = true; this.mu.uFeet.value = 1; const x = [60.2, 66.4][i]; this.pose(w.done ? 'gaze' : 'idle', this.time * 3.4 + 2 * i, x, 56, !!i); for (const b of this.blob) { b.visible = true; b.position.set(x, 56.06, .14); b.material.opacity = b.userData.o; } }); P.forEach((k, j) => this[k] = keep[j]);
  }
  /** 氷のかけらを散らす */
  burst(x, y, w, h, n) { for (let i = 0; i < n; i++) { const s = this.shP[this.shI++ % 60]; Object.assign(s, { t: 0, x: x + rr(-w, w) / 2, y: y + rr(0, h), z: rr(-1.4, 1.2), vx: rr(-2, 2), vy: rr(-1, 3), r: rr(0, 6), k: rr(.5, 1.6) }); } }
  frostDraw(dt) {
    const w = this.w, T = this.time, O = this._o ||= new THREE.Object3D();
    for (const q of this.frail) { const c = w.crack.get(q.l), off = c?.off > 0, v = c?.v || 0; if (off && !q.off) this.burst((q.l.x0 + q.l.x1) / 2, q.l.y - .4, q.l.x1 - q.l.x0, .6, 26); q.off = off; const to = off ? clamp(1 - c.off / 1.2, 0, 1) * .8 : 1; q.s = off ? to : Math.min(1, q.s + dt * 2); q.g.visible = q.s > .02; q.g.scale.setScalar(Math.max(.02, q.s)); q.g.rotation.z = v > .5 ? Math.sin(T * 46) * .008 * v : 0; q.g.position.y = q.l.y - .6 - (w.frailAt() === q.l ? .05 + v * .07 : 0) * 1; for (const t of q.K.children) t.material.opacity = clamp((v - t.userData.at * .85) * 5, 0, 1); }
    for (const q of this.bent) { const k = ss(0, .75, w.held[q.l.hold] || 0); q.g.rotation.x = (1 - k) * .78; q.g.rotation.z = (1 - k) * q.d * .34; }
    for (const { s, g } of this.seatsM) g.material.opacity = w.split === 1 ? .5 + (w.held[s.id] || 0) * .4 + Math.sin(T * 2.4) * .1 : (w.held[s.id] || 0) * .5;
    if (this.curtain.visible && w.open.has(w.c.gates[0].id)) { this.curtain.visible = false; const q = w.c.gates[0]; this.burst(q.from + .5, .5, 1.4, 7, 60); }
    this.shP.forEach((s, i) => { if (s.t < 1.4) { s.t += dt; s.vy -= 12 * dt; s.x += s.vx * dt; s.y += s.vy * dt; O.position.set(s.x, s.y, s.z); O.rotation.set(s.r + s.t * 5, s.r + s.t * 3, 0); O.scale.setScalar(s.k * (1 - s.t / 1.5)); } else { O.position.set(0, -99, 0); O.scale.setScalar(.001); } O.updateMatrix(); this.shard.setMatrixAt(i, O.matrix); }); this.shard.instanceMatrix.needsUpdate = true;
  }
  hollowDraw(dt) {
    const w = this.w, T = this.time, e = w.echo;
    for (const s of this.slabs) { const k = w.ringOut(s.l), left = w.ringLeft(s.l.ring), warn = left > 0 && left < .28 ? .55 + .45 * Math.sin(T * 22) : 1, u = 1 - (1 - k) ** 3; s.g.position.z = -(1 - u) * (s.D - .9); s.g.visible = k > .01; s.f.material.opacity = s.t.material.opacity = k * (.35 + left * .65) * warn; s.e.material.opacity = lerp(.2 + Math.sin(T * 1.3 + s.l.x0) * .06, .9, k); }
    for (const b of this.bands) { const d = e ? Math.abs(Math.hypot(b.x - e.x, b.y - e.y) - e.r) : 9; b.v = Math.max((b.v || 0) - dt * .7, d < 3 ? 1 : 0); b.m.material.opacity = .13 + Math.sin(T * .8 + b.x) * .03 + b.v * .75; }
  }
  /** 帆。木の骨に、薄い膜。u は横、v は前後 */
  sailMesh() {
    const g = new THREE.Group(), G = new THREE.PlaneGeometry(2, 2, 22, 8), p = G.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), rib = Math.abs(((u + 1) * 3) % 1 - .5) > .44 ? .55 : 1, h = u * .5 + .5; C.push(lerp(.84, .62, h) * rib, lerp(.66, .70, h) * rib, lerp(.46, .72, h) * rib); } G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.userData.b = p.array.slice(); const m = new THREE.Mesh(G, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1c1710, transparent: true, opacity: .95 })); m.castShadow = true; g.add(m); g.userData.m = m;
    const up = this.root; this.root = g; for (const s of [-1, 1]) this.bm(0, .02, .05, s * 1.86, .38, .05, .06); this.bm(-.45, .02, .06, .45, .02, .06, .08); this.bm(0, 0, .04, 0, 1.12, .02, .06); this.root = up; this.shapeSail(g, 0, 0); this.add(g); return g;
  }
  shapeSail(g, T, k) { const G = g.userData.m.geometry, b = G.userData.b, p = G.attributes.position; for (let i = 0; i < p.count; i++) { const u = b[i * 3], v = b[i * 3 + 1], q = Math.sin(T * 7 + u * 4 + v * 2) * .05 * (.4 + k) * (Math.abs(u) + .3); p.setXYZ(i, u * (1.98 - v * v * .16), 1.2 - u * u * .86 - v * v * .16 + q, v * .95 * (1 - u * u * .45)); } p.needsUpdate = true; G.computeVertexNormals(); }
  wallDraw(dt) {
    const w = this.w, p = w.p, T = this.time, O = this._o ||= new THREE.Object3D();
    for (const c of this.columns) { const { g, warn } = w.gust(c.z), z = c.z, H = z.y1 - z.y0; c.m.material.opacity = lerp(c.m.material.opacity, g * .8 + warn * .2 + .04, Math.min(1, dt * 6)); c.p.forEach((s, i) => { s[1] = (s[1] + dt * s[3] * (.05 + g * .55) * 20 / H) % 1; const e = Math.sin(s[1] * Math.PI); O.position.set(z.x0 + s[0] * (z.x1 - z.x0) + Math.sin(T * 1.4 + s[5] + s[1] * 7) * .35, z.y0 + s[1] * H, s[2]); O.rotation.set(0, 0, 0); O.scale.set(.075 * e, s[4] * (.3 + g) * e, 1); O.updateMatrix(); c.m.setMatrixAt(i, O.matrix); }); c.m.instanceMatrix.needsUpdate = true; }
    for (const [a, m] of this.plates) { const r = w.tether?.anchor === a ? w.tether.slip || 0 : 0; m.rotation.x = lerp(m.rotation.x, r * .5 + (r > .4 ? Math.sin(T * 40) * .03 : 0), Math.min(1, dt * 8)); }
    this.sailM.visible = !!p.sail && !this.shot; if (p.sail) { const k = Math.min(1, Math.max(0, p.vy + 2) / 6); this.sailM.position.set(p.x, p.y + 2.12, .05); this.sailM.rotation.x = .62 - k * .12; this.sailM.scale.setScalar(1.18); this.sailM.rotation.z = lerp(this.sailM.rotation.z, -p.vx * .035 + Math.sin(T * 2.2) * .04, Math.min(1, dt * 6)); this.shapeSail(this.sailM, T, k); }
    // 白い息。高い所ほど、疲れているほど、間が短い
    this.puffT -= dt; if (this.puffT <= 0 && p.y > 18 && !this.shot && p.mode !== 'fall') { const f = this.puffs.reduce((a, b) => b.t > a.t ? b : a); f.t = 0; f.x = p.x + p.face * .34; f.y = p.y + 1.52; f.d = p.face; this.puffT = w.c.thin ? lerp(.55, 2.6, p.breath / 100) : p.grip < 60 ? 1.1 : 2.7; }
    for (const f of this.puffs) { f.t += dt; const u = f.t / 1.2; f.q.visible = u < 1; if (u < 1) { f.q.position.set(f.x + f.d * u * .55, f.y + u * .22, .3); f.q.scale.setScalar(.14 + u * .5); f.q.material.opacity = (1 - u) * .5; } }
  }
  corridorDraw(dt) {
    const w = this.w, T = this.time, s = w.sap(); this.sapU.value = s * (this.L.inner ? .22 : 1); if (!this.knots) return;
    for (const [a, r, g] of this.knots) { const k = a.sap ? .9 + Math.sin(T * 2) * .1 : a.pulse ? s : 0; r.material.opacity = k * .85; g.material.opacity = k * .55; r.visible = g.visible = k > .02; }
    const go = (o, id, sp) => { const to = w.open.has(id) ? 1 : 0; o.userData.a += clamp(to - o.userData.a, -dt * sp, dt * sp); return ss(0, 1, o.userData.a); };
    if (this.door) { const k = go(this.door, w.c.gates[0].id, .6); this.door.position.y = w.floorAt(w.c.gates[0].from) + k * 8.6; } if (this.span) this.span.rotation.z = -(1 - go(this.span, this.span.userData.id || 'root_bridge', .55)) * 1.12;
  }
  /** 二手に分かれている間、もう一方の組を、待っている場所に立たせる */
  drawOther() {
    const o = this.w.other, P = View.PARTS; if (this.extraRoot !== this.root) { this.extra = {}; this.extraRoot = this.root; } if (this.otherId && this.otherId !== o?.who && this.extra[this.otherId]) { this.extra[this.otherId][0].visible = false; this.extra[this.otherId][3].forEach(b => b.visible = false); } this.otherId = o?.who; if (!o) return;
    const keep = P.map(k => this[k]); if (!this.extra[o.who]) { this.actor(); this.setMan(o.who); this.extra[o.who] = P.map(k => this[k]); } P.forEach((k, j) => this[k] = this.extra[o.who][j]);
    this.man.visible = true; this.mu.uFeet.value = 1; this.manMat.color.setRGB(1, 1, 1); this.pose('idle', this.time * 3.4 + 2, o.p.x, o.p.y, o.p.face < 0); for (const b of this.blob) { b.visible = true; b.position.set(o.p.x, o.p.y + .06, .14); b.material.opacity = b.userData.o; } P.forEach((k, j) => this[k] = keep[j]);
  }
  /** 響きの波の輪と、舞う氷の粒 */
  waves() {
    const mk = c => { const m = new THREE.Mesh(new THREE.RingGeometry(.955, 1, 72), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 7; m.frustumCulled = false; this.add(m); return m; };
    this.wave = [0xfff0c8, 0xd8ecff, 0xbfe0ff].map(mk); this.reply = Array.from({ length: 3 }, () => ({ m: mk(0xffd890), t: 9 }));
    const n = this.L.frost, P = new Float32Array(n * 3); this.fs = Array.from({ length: n }, () => [rnd(), rnd(), rr(-6, 5), rr(.4, 1), rr(0, 6)]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.frost = new THREE.Points(g, new THREE.PointsMaterial({ map: this.dot(), color: this.L.motes.color, size: this.L.motes.size, transparent: true, opacity: .85, depthWrite: false, fog: false })); this.frost.frustumCulled = false; this.frost.renderOrder = 6; this.add(this.frost);
  }
  dot() { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.4, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
  /** 返事のあった支点から、輪をひとつ広げる */
  answer(o) { this.look = { x: o.x, y: o.y, t: 2.6 }; const r = this.reply?.find(r => r.t > 1.4); if (r) { r.t = 0; r.x = o.x; r.y = o.y + (o.summary ? 1.1 : 0); } }
  echoDraw(dt) {
    const w = this.w, T = this.time; if (!this.frost) return;
    const e = w.echo; this.wave.forEach((m, i) => { const r = e ? e.r - i * 1.3 : 0; m.visible = r > .1; if (m.visible) { m.position.set(e.x, e.y, .3); m.scale.setScalar(r); m.material.opacity = (1 - r / e.max) * (.95 - i * .28); } });
    for (const r of this.reply) { r.t += dt; const u = r.t / 1.3; r.m.visible = u < 1; if (u < 1) { r.m.position.set(r.x, r.y, .4); r.m.scale.setScalar(.2 + u * 3.4); r.m.material.opacity = 1 - u; } }
    for (const a of w.anchors) if (a.hidden) { const t = this.ringOf.get(a.id); t.visible = !w.isHidden(a); if (t.visible) t.material.emissive.setRGB(.5 + Math.sin(T * 3) * .15, .33 + Math.sin(T * 3) * .1, .1); }
    if (this.hollow) this.hollow.visible = !w.isHidden(w.records[1]); if (this.pit) this.pit.visible = !w.relics.has(this.pitId);
    const g = this.gs || 0, P = this.frost.geometry.attributes.position; this.fs.forEach((s, i) => { s[1] -= dt * s[3] * (this.L.motes.fall + g * .12); s[0] += dt * .01 * s[3]; if (s[1] < 0) s[1] += 1; if (s[1] > 1) s[1] -= 1; if (s[0] > 1) s[0] -= 1; const X = (s[0] * 40 - this.cx) % 40, Y = (s[1] * 24 - this.cy) % 24; P.setXYZ(i, this.cx - 20 + (X + 40) % 40 + Math.sin(T * .8 + s[4]) * .5, this.cy - 11 + (Y + 24) % 24, s[2]); }); P.needsUpdate = true;
  }
  /** 第1層：崩れた索道駅 */
  station() {
    const W = this.w, y = (x, z) => this.height(x, z);
    // 石積みの索道駅（崩れた壁）。石をひとつずつ積む
    const G = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), stones = []; const wall = (x0, z0, x1, z1, top, holes = []) => { const n = Math.hypot(x1 - x0, z1 - z0), rows = 14; for (let r = 0; r < rows; r++) { let s = (r % 2) * .35; while (s < n) { const l = rr(.55, .95), u = (s + l / 2) / n, yy = r * .4, x = lerp(x0, x1, u); if (yy < top(u) + rnd() * .35 && !holes.some(h => s + l / 2 > h[0] && s + l / 2 < h[1] && yy < h[2] && yy >= h[3])) stones.push([x, yy + .2, lerp(z0, z1, u), l - .03, .385, rr(.5, .62), Math.atan2(-(z1 - z0), x1 - x0)]); s += l; } } };
    wall(-3, -7.6, 8.5, -7.6, u => 4.6 - 3.2 * ss(.55, 1, u) + Math.sin(u * 9) * .3, [[2, 3.1, 3.2, 1.6], [5, 6.1, 3.2, 1.6]]); wall(-3, -7.6, -3, -3.6, u => 4.8 - u * 1.6); wall(8.5, -7.6, 8.5, -4.2, u => 1.6 - u * .7); wall(-3, -3.6, .4, -3.6, u => 3 - 2.2 * u);
    for (let i = 0; i < 26; i++) stones.push([rr(5, 14), .1, rr(-6.8, -3), rr(.4, .8), rr(.3, .42), rr(.4, .6), rr(0, 3)]);
    for (const [x, yy, s] of [[18.45, .27, 1.05], [19.5, .27, 1.05], [20.5, .27, .95], [18.8, .76, 1.1], [19.9, .76, 1.1]]) for (const z of [-1.2, -.5, .25, 1]) stones.push([x + rr(-.05, .05), yy, z, s, .48, .7, rr(-.05, .05)]);
    const im = new THREE.InstancedMesh(G, this.matS, stones.length), O = new THREE.Object3D(), cl = new THREE.Color(); stones.forEach((s, i) => { O.position.set(s[0], s[1] + (s[0] > 17 || s[1] > .15 ? 0 : 0), s[2]); O.rotation.set(rr(-.02, .02), s[6], rr(-.03, .03)); O.scale.set(s[3], s[4], s[5]); O.updateMatrix(); im.setMatrixAt(i, O.matrix); const v = rr(.72, 1.18); im.setColorAt(i, cl.setRGB(v * 1.08, v, v * .9)); }); im.castShadow = im.receiveShadow = true; this.add(im);
    // 屋根の骨と、落ちた板
    for (const x of [-2.6, .4, 3.4]) { this.bm(x, 4.6, -7.4, x, 5.9, -5.5, .2); this.bm(x, 3.2, -3.7, x, 5.9, -5.5, .2); this.bm(x, 0, -3.8, x, 3.3, -3.8, .22); } this.bm(-3.3, 5.9, -5.5, 4.4, 5.9, -5.5, .22); for (let i = 0; i < 9; i++) this.bm(-3 + i * .55 + rr(-.04, .04), 4.75, -7.5, -3 + i * .55, 5.95, -5.5 - (i > 6 ? -.8 : 0), .3).scale.z = .22; this.bm(6, .3, -5.6, 8.6, 1.9, -6.8, .24); this.bm(9, .15, -3.8, 12, .32, -4.6, .22);
    // 索道：鉄塔と滑車とワイヤー
    const tower = (x, z, h) => { const b = y(x, z) - .4; for (const s of [-1, 1]) for (const q of [-1, 1]) this.bm(x + s * .95, b, z + q * .95, x + s * .38, b + h, z + q * .38, .2); for (let i = 0; i < 3; i++) { const a = i / 3, c = (i + 1) / 3, w = lerp(.95, .38, a), v = lerp(.95, .38, c); for (const s of [-1, 1]) { this.bm(x - w * s, b + h * a, z + w, x + v * s, b + h * c, z + v, .1); } this.bm(x - v, b + h * c, z + v, x + v, b + h * c, z + v, .14); } this.bm(x, b + h, z - 1.7, x, b + h, z + 1.7, .26); return [x, b + h + .3]; };
    const wheel = (...a) => this.wheel(...a);
    const A = tower(12.6, -5.2, 7.4), B = tower(54, -6, 9), C = tower(66.8, -6.2, 8.5), D = tower(97, -6.4, 7.5); this.wheels.push(wheel(A[0], A[1] + .35, -4), wheel(C[0], C[1] + .2, -4.7, .6));
    for (const [p, q, s] of [[A, B, 3], [B, C, .6], [C, D, 2.6]]) { this.wire([p[0], p[1], -6.8], [q[0], q[1], -7.5], s); this.wire([p[0], p[1], -3.7], [q[0], q[1], -4.5], s * 1.15); }
    this.wire([A[0], A[1], -4], [-3, 5.6, -5.6], .5);
    // 搬器：ひとつは宙に、ひとつは地面に
    const car = (x, yy, z, tilt) => { const g = new THREE.Group(), b = (w, h, d, X, Y, Z, m = this.wood) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(X, Y, Z); o.castShadow = o.receiveShadow = true; g.add(o); }; b(1.8, .14, 1.2, 0, 0, 0); for (const s of [-1, 1]) { b(1.8, .62, .08, 0, .36, s * .58); b(.08, .62, 1.2, s * .88, .36, 0); for (const q of [-1, 1]) b(.08, 1.5, .08, s * .84, .8, q * .54); } b(2, .1, 1.4, 0, 1.58, 0, this.rust); b(.07, 1.3, .07, 0, 2.25, 0, this.iron); g.position.set(x, yy, z); g.rotation.z = tilt; this.add(g); return g; };
    this.car = car(31.5, 3.35, -4.1, .05); this.car.userData.y = 3.35; car(52.6, y(52.6, -4) + .25, -4.1, -.32);
    // 支点まわりの岩と、腕木
    const a = W.anc; this.rock(40, 9.1, -3.3, 1.7, 1.25, 4.3, 3); this.rock(39.4, 6.5, -4.6, 2.7, 3.2, 2.6, 8); this.rock(79, 21.7, -3, 1.9, 1.3, 4.1, 5); this.rock(78.5, 18.4, -4.8, 3, 3.6, 2.4, 12);
    this.rock(63, 11.9, -.75, .72, 1.15, .62, 21); this.rock(88.6, 20.7, -.95, 1.9, 1.15, .95, 31, .12); this.rock(88.9, 20.2, -2.6, 1.3, 1.3, 1.1, 33);
    this.bm(62.2, 10.6, -.75, 62.2, 14.5, -.75, .3); this.bm(63, 13.75, -.75, 58.3, 13.4, -.45, .24); this.bm(62.2, 12, -.75, 60, 13.45, -.6, .16); this.bm(62.2, 14.4, -.75, 59, 13.55, -.5, .05, this.iron); this.wheels.push(wheel(58.6, 13.2, -.25, .24));
    for (const [x, yy, z, a1, b1, d1] of [[61, 2.6, .5, 1.25, 1.7, 51], [61.1, 6.2, -.8, 1.3, 1.9, 52], [61, 8.7, .7, 1.2, 1.3, 53], [89, 11.5, .3, 1.3, 2, 54], [89.1, 15.5, -.7, 1.4, 2.2, 55], [89, 18.2, .8, 1.2, 1.2, 56]]) this.rock(x, yy, z, a1, b1, 1.3, d1);
    // 大小の岩、箱、風見
    for (const [x, z, s, d] of [[-5, -2.6, 1, 2], [15.8, -2.8, .8, 4], [16.8, -4.5, 1.5, 6], [25, -4.2, 1.7, 7], [27.4, 1.5, .4, 9], [31.6, -2.9, .9, 10], [48.6, -3, 1, 11], [58.6, -3.4, 1.3, 13], [55, 1.5, .35, 14], [68.8, -3.1, .9, 15], [85.4, -2, .7, 16], [92.4, -3.4, 1.1, 17], [104, -3, 1.6, 18], [110, -2.6, 2, 19]]) this.rock(x, y(x, z) + s * .32, z, s * 1.15, s * .8, s, d, rr(-.2, .2));
    for (const [x, z, s, r] of [[1.6, -2.3, .8, .2], [2.5, -2.6, .62, -.3], [50.2, -2.7, .75, .5], [65, -3, .7, .15]]) { const b = this.mesh(new THREE.BoxGeometry(s, s, s), this.wood, x, y(x, z) + s / 2, z); b.rotation.y = r; }
    this.vanes = [[29.7, -2.4, 3.2], [57.2, -2.5, 3.2], [69.2, -2.2, 2.8], [90.6, -2.4, 3.2]].map(([x, z, h]) => { const b = y(x, z) - .2; this.bm(x, b, z, x, b + h, z, .11); const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.2, .7, .03), this.wood); s.geometry.translate(0, .45, 0); s.rotation.set(0, 0, i * Math.PI / 2); s.castShadow = true; g.add(s); } g.position.set(x, b + h, z + .15); this.add(g); g.userData.x = x; g.userData.y = b + h; return g; });
    // 手帳に写せるもの：立て札と柱
    this.bm(27.9, 0, -.9, 27.9, 1.5, -.9, .13); const sg = this.mesh(new THREE.BoxGeometry(1.25, .72, .07), this.wood, 27.95, 1.4, -.8); sg.rotation.z = -.05; this.mesh(new THREE.PlaneGeometry(.8, .46), new THREE.MeshLambertMaterial({ color: 0xd9cba5 }), 27.95, 1.4, -.755).rotation.z = -.04; this.bm(67, 10.8, -1, 67, 12.9, -1, .42);
    // 上の観測跡：石の台と、空を向いた真鍮の筒
    const ex = W.exit; this.rock(ex.x + .7, ex.y + .35, -1.2, 1, .6, .8, 41); const br = new THREE.MeshLambertMaterial({ color: 0xc49a4d, emissive: 0x241603 }); this.bm(ex.x + .7, ex.y + .6, -1.1, ex.x + .7, ex.y + 1.5, -1.1, .12, br); const tb = this.mesh(new THREE.CylinderGeometry(.17, .11, 1.7, 14), br, ex.x + .85, ex.y + 1.85, -1.1); tb.rotation.z = -.62; const lz = this.mesh(new THREE.TorusGeometry(.19, .04, 6, 18), br, ex.x + 1.35, ex.y + 2.54, -1.1); lz.rotation.set(Math.PI / 2, .62, 0);
  }
  plants() {
    // 草：上を向いた面だけに植える
    const g = new THREE.BufferGeometry(), P = [], C = []; for (let i = 0; i < 9; i++) { const a = rr(0, 6.3), r = rr(0, .16), x = Math.cos(a) * r, z = Math.sin(a) * r, h = rr(.22, .5), b = rr(-.16, .16), w = .022, q = rr(0, 3.1), c = Math.cos(q) * w, s = Math.sin(q) * w; P.push(x - c, 0, z - s, x + c, 0, z + s, x + b, h, z + b * .5); C.push(.42, .42, .42, .42, .42, .42, 1.25, 1.2, .95); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), U = this.U; m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.uniforms.uG = U.g; s.vertexShader = 'uniform float uT,uG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 q0=instanceMatrix*vec4(0.,0.,0.,1.);float k=position.y*(sin(uT*2.2+q0.x*.8+q0.z)*.16+uG*(.75+.3*sin(uT*17.+q0.x*2.)));transformed.x+=k;transformed.y-=k*k*.5;').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection=1.;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    const N = this.L.grass, im = new THREE.InstancedMesh(g, m, N), O = new THREE.Object3D(), c = new THREE.Color(), fl = []; let n = 0; for (let t = 0; t < 26000 && n < N; t++) { const x = rr(this.w.x0 + 1, this.w.x1 - 1), z = rnd() < .5 ? rr(-3.2, 2.2) : rr(-13, -2), y = this.height(x, z); if (y < -2 || Math.abs(this.height(x + .3, z) - y) > .22 || Math.abs(this.height(x, z + .3) - y) > .22) continue; const k = fbm(x * .5, z * .6 + 20), path = Math.abs(z - .1) < .8; if (k < (path ? .56 : .40)) continue; if (this.L.props === 'station' && x > -3 && x < 8.5 && z < -3.6 && z > -7.6) continue; O.position.set(x, y - .03, z); O.rotation.set(0, rr(0, 6), 0); O.scale.setScalar(rr(.65, 1.35) * (path ? .7 : 1.1)); O.updateMatrix(); im.setMatrixAt(n, O.matrix); const v = rr(.75, 1.15), d = noise(x * .3, z * .3 + 7); im.setColorAt(n++, c.setRGB(.34 * v + d * .2, .42 * v + d * .07, .13 * v)); if (rnd() < .03) fl.push([x, y + .28, z]); } im.count = n; im.receiveShadow = true; im.frustumCulled = false; this.add(im);
    const F = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.055), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555550 }), fl.length); fl.forEach((f, i) => { O.position.set(...f); O.scale.setScalar(rr(.7, 1.3)); O.updateMatrix(); F.setMatrixAt(i, O.matrix); F.setColorAt(i, c.set(rnd() < .6 ? 0xf6f3ea : 0xe9cf6a)); }); this.add(F);
    // 針葉樹：枝の段を重ねた立体
    const T = [], K = [], tri = (a, b, d, s) => { T.push(...a, ...b, ...d); K.push(...s, ...s, ...s.map(v => v * 1.0)); }; for (let l = 0; l < 9; l++) { const b = .9 + l * .56, r = 1.32 * (1 - l / 9.6), n = 13; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + l, e = (i + 1) / n * 6.283 + l, R = r * rr(.72, 1.15), dy = rr(-.22, .06), mid = (a + e) / 2, s = .55 + l * .05 + rr(-.1, .1); tri([Math.cos(a) * R * .45, b + .28, Math.sin(a) * R * .45], [0, b + .95, 0], [Math.cos(mid) * R, b + dy, Math.sin(mid) * R], [s * .9, s, s * .8]); tri([Math.cos(mid) * R, b + dy, Math.sin(mid) * R], [0, b + .95, 0], [Math.cos(e) * R * .45, b + .28, Math.sin(e) * R * .45], [s * .75, s * .85, s * .7]); } }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); pg.computeVertexNormals(); const spots = []; for (let t = 0; t < 900 && spots.length < this.L.pines; t++) { const x = rr(-14, this.w.x1 - 2), z = rr(-18, -8.5), y = this.height(x, z); if (y < 0 || Math.abs(this.height(x + .5, z) - y) > .9 || (x > -4 && x < 15 && z > -9)) continue; if (spots.some(s => Math.hypot(s[0] - x, s[2] - z) < 1.6)) continue; spots.push([x, y, z]); } const pm = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), spots.length), tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08, .15, 1.6, 6), this.wood, spots.length); spots.forEach((s, i) => { O.position.set(...s); O.rotation.set(rr(-.04, .04), rr(0, 6), rr(-.04, .04)); O.scale.setScalar(rr(.6, 1.15)); O.scale.y *= rr(1, 1.35); O.updateMatrix(); pm.setMatrixAt(i, O.matrix); pm.setColorAt(i, c.setRGB(...(this.L.snow ? [rr(.5, .62), rr(.62, .72), rr(.66, .78)] : [rr(.2, .27), rr(.33, .4), rr(.17, .22)]))); O.position.y += .5; O.updateMatrix(); tk.setMatrixAt(i, O.matrix); }); pm.castShadow = pm.receiveShadow = tk.castShadow = true; this.add(pm); this.add(tk);
  }
  clouds() { this.cl = []; const g = new THREE.PlaneGeometry(2, 1), H = this.L.haze; for (let i = 0; i < 46 + H; i++) { const haze = i >= 46, low = i < 34, m = new THREE.MeshBasicMaterial({ map: this.tex.cloud, transparent: true, depthWrite: false, fog: false, opacity: low ? rr(.55, .9) : rr(.18, .4), color: low ? 0xe6ebee : 0xf4efe6 }), o = new THREE.Mesh(g, m), s = low ? rr(9, 17) : rr(8, 15); o.position.set(rr(-20, this.w.x1 + 4), low ? rr(-17, -7.5) : rr(9, 30), low ? rr(-16, 7) : rr(-19, -12)); o.scale.set(s * (rnd() < .5 ? -1 : 1), s * .8, 1); m.side = THREE.DoubleSide; if (haze) { o.position.set(rr(-20, this.w.x1 + 4), rr(-10, 16), rr(-11, -5.5)); m.opacity = rr(.28, .52); m.color.set(0xe4eaee); } if (this.L.tall && (haze || !low)) { o.position.set(rr(-20, this.w.x1 + 4), rr(4, 104), rnd() < .3 ? rr(3, 6) : rr(-3.2, -1.5)); m.opacity = rr(.07, .2); } if (this.L.tall && low) o.position.y -= 3; if (this.L.inner) { m.opacity *= low ? .28 : .7; m.color.set(0xc9b08c); } if (this.L.night) { m.color.set(0x4f5f9c); m.opacity *= .8; } o.userData = { v: rr(.15, .5), y: o.position.y, p: rr(0, 6) }; o.renderOrder = 3; this.cl.push(o); this.add(o); } }
  streaks() { const g = new THREE.PlaneGeometry(1, 1); this.st = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .0, depthWrite: false, fog: false }), 90); this.st.frustumCulled = false; this.st.renderOrder = 8; this.sp = Array.from({ length: 90 }, () => [rnd(), rnd(), rr(-2, 3), rr(.6, 1.3), rr(1.2, 3.6)]); this.add(this.st); }
  ropeMesh() { const S = 72, R = 6, g = new THREE.BufferGeometry(), n = (S + 1) * R, I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; I.push(a, a + R, b, b, a + R, b + R); } g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false })), h = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })); m.frustumCulled = h.frustumCulled = false; m.castShadow = true; h.renderOrder = 5; this.add(m); this.add(h); return { m, h, S, R }; }
  setRope(r, pts, shown = 1, z = 0) { r.m.position.z = r.h.position.z = z; r.m.visible = r.h.visible = !!pts; if (!pts) return; const { S, R } = r, P = []; for (let i = 0; i <= S; i++) { const u = i / S * (pts.length - 1) * shown, k = Math.min(pts.length - 2, Math.floor(u)), f = u - k; P.push([lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)]); } for (const [o, w] of [[r.m, .06], [r.h, .17]]) { const a = o.geometry.attributes.position, uv = o.geometry.attributes.color, K = [[.95, .60, .16], [.28, .72, .27], [.15, .45, .95], [.46, .24, .90], [.95, .21, .36]]; let L = 0; for (let i = 0; i <= S; i++) { const p = P[i], q = P[Math.min(S, i + 1)], b = P[Math.max(0, i - 1)]; let dx = q[0] - b[0], dy = q[1] - b[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; if (i) L += Math.hypot(p[0] - b[0], p[1] - b[1]); for (let j = 0; j < R; j++) { const t = j / R * 6.283, c = Math.cos(t) * w; a.setXYZ(i * R + j, p[0] - dy * c, p[1] + dx * c, -.03 + Math.sin(t) * w); const q = (L * .55 + (o === r.m ? j / R * .9 : 0) - this.time * .12) % 5, u = (q + 5) % 5, a0 = K[Math.floor(u)], a1 = K[(Math.floor(u) + 1) % 5], f = u % 1, sh = o === r.m ? .78 + .32 * Math.max(0, Math.cos(t - .7)) : 1; uv.setXYZ(i * R + j, lerp(a0[0], a1[0], f) * sh, lerp(a0[1], a1[1], f) * sh, lerp(a0[2], a1[2], f) * sh); } } a.needsUpdate = uv.needsUpdate = true; } }

  // ---------- 人物：馴染ませの標準（場の光・足元・形の影・縁の光） ----------
  actor() {
    const g = new THREE.PlaneGeometry(1, 1), m = this.manMat = new THREE.MeshLambertMaterial({ map: this.tex.rito, alphaTest: .5, side: THREE.DoubleSide }), sun = new THREE.Vector2(this.sd.x, this.sd.y).normalize();
    this.mu = { uF: { value: 1 }, tNm: { value: this.tex.rito_n }, uPx: { value: new THREE.Vector2(1 / 1536, 1 / 1536) }, uSun: { value: sun }, uFeet: { value: 1 } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.mu); s.vertexShader = 'varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y+.5;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);');
      s.fragmentShader = 'varying float vH;uniform float uF,uFeet;uniform sampler2D tNm;uniform vec2 uPx,uSun;float rim,form;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec2 sd=vec2(uSun.x*uF,uSun.y);rim=1.-texture2D(map,vMapUv+sd*uPx*4.).a;
        vec2 fn=(texture2D(tNm,vMapUv).rg-.5)*2.;form=dot(fn,sd);
        diffuseColor.rgb*=mix(1.,mix(.66,1.,smoothstep(.02,.36,vH)),uFeet);
        diffuseColor.rgb*=1.+clamp(form,-.75,.75)*.34;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.02,.86),clamp(form,0.,.7)*.5);`).replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        .replace('#include <opaque_fragment>', `float bl=dot(outgoingLight,vec3(.3,.59,.11))/max(.001,dot(diffuseColor.rgb,vec3(.3,.59,.11)));outgoingLight*=clamp(bl,${this.L.night ? '.80' : '.55'},.92)/max(bl,.001);outgoingLight+=vec3(1.,.82,.55)*rim*.26*smoothstep(.6,1.,bl)*step(.5,diffuseColor.a);\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'man' + (this.L.night || 0); this.man = new THREE.Mesh(g, m); this.man.castShadow = this.man.receiveShadow = true; this.man.renderOrder = 2; this.man.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex.rito, alphaTest: .5 }); this.add(this.man); this.setMan(this.w.who);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.5, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const ct = new THREE.CanvasTexture(c); this.blob = [[1.0, .42, .75], [1.8, .9, .42]].map(([w, d, o]) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: ct, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; b.userData.o = o; this.add(b); return b; });
  }
  // ---------- 会話の場面：3人を同じ立体の場面に立たせる ----------
  static PARTS = ['man', 'manMat', 'mu', 'blob', 'sp1', 'manId'];
  /** 焚き火。薪と、ゆれる炎と、地面の照り */
  camp() {
    const g = this.fire = new THREE.Group(); const up = this.root; this.root = g; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .3; this.bm(Math.cos(a) * .5, .06, Math.sin(a) * .34, -Math.cos(a) * .06, .42, 0, .11); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; this.rock(Math.cos(a) * .72, .06, Math.sin(a) * .5, .17, .13, .15, 140 + i); } this.root = up;
    const f = this.flame = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, n: { value: this.tex.noise } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;uniform sampler2D n;varying vec2 u;void main(){float a=texture2D(n,vec2(u.x*.35,u.y*.28-t*.42)).r,b=texture2D(n,vec2(u.x*.8+.3,u.y*.5-t*.75)).g;float x=abs(u.x-.5+(a-.5)*.42*u.y)*2.;float w=(1.-u.y)*.72*smoothstep(0.,.16,u.y);float k=smoothstep(w,w*.25,x+(b-.5)*.34);k*=smoothstep(1.,.55,u.y);vec3 c=mix(vec3(1.,.28,.05),vec3(1.,.86,.42),smoothstep(.15,.85,k*(1.15-u.y)));gl_FragColor=vec4(c*k*1.25,k);}` });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.7), f); fl.position.set(0, .86, .12); fl.renderOrder = 4; g.add(fl);
    const glow = (w, h, y, z, o, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.dot(), color: 0xff9a45, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(0, y, z); m.rotation.x = rx; m.renderOrder = 3; m.userData.o = o; g.add(m); return m; }; this.glows = [glow(5.6, 3, .07, .1, .5, -Math.PI / 2), glow(3.4, 3.2, .9, -.4, .3, 0)]; g.visible = false; this.root.add(g);
  }
  /** 並べる人を決める。list: [{ id, x, y, anim, left }] */
  stage(list, fire, shot) {
    const P = View.PARTS, keep = P.map(k => this[k]); this.extra ||= {}; if (this.extraRoot !== this.root) { this.extra = {}; this.extraRoot = this.root; }
    for (const c of list) if (!this.extra[c.id]) { this.actor(); this.setMan(c.id); this.extra[c.id] = P.map(k => this[k]); }
    P.forEach((k, i) => this[k] = keep[i]); for (const id in this.extra) { this.extra[id][0].visible = false; this.extra[id][3].forEach(b => b.visible = false); }
    this.cast3 = list; this.shot = shot; this.fire.visible = !!fire; if (fire) this.fire.position.set(fire[0], fire[1], .15); if (shot) { this.cx = shot.x; this.cy = shot.y; this.cz = shot.z; }
  }
  drawCast(dt) {
    const T = this.time, P = View.PARTS, keep = P.map(k => this[k]); if (this.fire.visible) { this.flame.uniforms.t.value = T; const k = .85 + Math.sin(T * 9) * .06 + Math.sin(T * 23) * .05; this.glows.forEach(g => g.material.opacity = g.userData.o * k); }
    this.man.visible = false; this.blob.forEach(b => b.visible = false);
    this.cast3.forEach((c, i) => { P.forEach((k, j) => this[k] = this.extra[c.id][j]); this.man.visible = true; this.mu.uFeet.value = 1; if (this.fire.visible) this.manMat.color.setRGB(1.08, .98, .88); else this.manMat.color.setRGB(1, 1, 1); this.pose(c.anim || 'idle', T * 3.4 + i * 1.7, c.x, c.y, !!c.left); this.man.position.z = c.z || .1; for (const b of this.blob) { b.visible = true; b.position.set(c.x, c.y + .06, (c.z || .1) + .04); b.material.opacity = b.userData.o; } }); P.forEach((k, j) => this[k] = keep[j]);
  }
  setMan(id) { this.sp1 = SPRITES[id]; this.manId = id; this.manMat.map = this.man.customDepthMaterial.map = this.tex[id]; this.mu.tNm.value = this.tex[id + '_n']; this.mu.uPx.value.set(1 / this.sp1.w, 1 / this.sp1.h); }
  /** 動きの名前と番号から、絵の1コマを板に貼る。ox, oy は基準点（足の裏か、握った手）を置く場所 */
  pose(name, i, ox, oy, flip, rot = 0) {
    const S = this.sp1, L = S.anims[name], f = S.frames[L[Math.floor(i) % L.length]], [x, y, w, h, ax, ay] = f, k = 1 / S.ppm, W = w * k, H = h * k, s = flip ? -1 : 1, uv = this.man.geometry.attributes.uv, a = x / S.w, b = (x + w) / S.w, t = 1 - y / S.h, d = 1 - (y + h) / S.h, l = flip ? b : a, r = flip ? a : b;
    uv.setXY(0, l, t); uv.setXY(1, r, t); uv.setXY(2, l, d); uv.setXY(3, r, d); uv.needsUpdate = true; this.mu.uF.value = s;
    const dx = (w / 2 - ax) * k * s, dy = (ay - h / 2) * k, c = Math.cos(rot), q = Math.sin(rot); this.man.position.set(ox + dx * c - dy * q, oy + dx * q + dy * c, .1); this.man.scale.set(W, H, 1); this.man.rotation.set(0, 0, rot);
  }
  drawMan(dt) {
    const w = this.w, p = w.p, T = this.time, hang = p.mode === 'swing' || p.mode === 'bridge', L = p.face < 0; if (w.who !== this.manId) { this.setMan(w.who); this.pop = .22; } this.mu.uFeet.value = hang ? .35 : 1;
    if (hang) {
      const g = w.windAt(p.hx, p.hy).g;
      if (p.mode === 'swing') {
        const a = w.tether.anchor, th = Math.atan2(p.hx - a.x, a.y - p.hy), v = Math.hypot(p.vx, p.vy), lenV = w.tether.len - (this.oldLen ?? w.tether.len); this.oldLen = w.tether.len; if (Math.abs(lenV) > 1e-4) this.climbT = .15; else this.climbT = (this.climbT || 0) - dt; this.climbP = (this.climbP || 0) + Math.abs(lenV) * 2.6;
        if (p.lock) this.pose('lock', 0, p.hx, p.hy - .35, L, th * .8 + Math.sin(T * 3) * .02);
        else if (this.climbT > 0 && v < 3) this.pose('climb', this.climbP, p.hx, p.hy, L, th * .7);
        else { const s = p.vx * (L ? -1 : 1); this.sw = lerp(this.sw || 0, clamp(s / 3.5, -1, 1), Math.min(1, dt * 9)); this.pose('swing', this.sw > .4 ? 2 : this.sw < -.35 ? 0 : 1, p.hx, p.hy, L, th * .7); }
      } else { this.oldLen = undefined; if (p.lock) this.pose('lock', 0, p.hx, p.hy - .35, L, Math.sin(T * 5) * .03 + g * .14); else this.pose('bridge', p.walk * 1.5, p.hx, p.hy - (Math.abs(p.vx) > .2 ? Math.abs(Math.sin(p.walk * 4.7)) * .06 : 0), L, Math.sin(p.walk * 4.7) * .05 + Math.sin(T * 2.4) * .03 + g * .42); }
    } else {
      this.oldLen = undefined; const v = Math.abs(p.vx), k = w.act?.k, g = w.windAt(p.x, p.y + 1).g; this.still = p.mode === 'ground' && v < .3 && !k && !w.cast ? (this.still || 0) + dt : 0; let n = 'idle', i = T * 4.2, y = p.y;
      if (p.sail) { this.sw = lerp(this.sw || 0, clamp(p.vx * (L ? -1 : 1) / 4, -1, 1), Math.min(1, dt * 7)); this.mu.uFeet.value = .35; this.pose('swing', this.sw > .4 ? 2 : this.sw < -.35 ? 0 : 1, p.x, p.y + 2.15, L, -p.vx * .03); n = null; } else if (p.mode === 'fall') { n = 'fall'; i = T * 6; } else if (p.mode === 'air') n = p.vy > 3.5 ? 'jump' : p.vy > -2 ? 'apex' : p.vy > -11 ? 'drop' : 'fall', i = n === 'jump' ? (p.vy > 6.2 ? 0 : 1) : T * 6;
      else if (w.done) { n = 'cheer'; i = T * 2.2; } else if (k === 'mantle') { n = 'mantle'; y -= Math.max(0, w.act.t - .08) * 2.4; i = 0; } else if (k === 'look' || k === 'echo') { n = 'look'; i = 0; } else if (k === 'turn') { const q = w.flip?.how === 'ceil'; n = q ? 'land' : 'walk'; i = q ? 0 : T * 9; } else if (k === 'recall') { n = 'recall'; i = (.45 - w.act.t) * 9; } else if (w.hauling) { n = 'recall'; i = T * 6; } else if (w.cast) { n = 'cast'; i = w.cast.t > .3 ? 1 : 0; }
      else if (v > 2.6) { n = 'run'; i = p.walk * 1.62; y += (Math.floor(i) % 2) * .07; } else if (v > .3) { n = 'walk'; i = p.walk * 2.4; }
      else if (w.t - (p.landT ?? -9) < .16) { n = 'land'; i = 0; } else if (g > .25) { n = 'brace'; i = T * 3; } else if (p.grip < 55) { n = 'tired'; i = 0; } else if (this.still > 7 && this.still % 11 > 7) { n = 'gaze'; i = 0; }
      if (n) this.pose(n, i, p.x, y, L);
    }
    if (this.pop > 0) { this.pop -= dt; const s = 1 - Math.max(0, this.pop) * .9; this.man.scale.y *= s; this.man.position.y -= (1 - s) * 1; }
    this.man.visible = p.mode !== 'fall' || p.ft < .8;
    const f = w.surf(p.x, p.y), hgt = p.y - f, on = f > -99 && hgt < 3; for (const b of this.blob) { b.visible = on; if (on) { b.position.set(p.x, f + .06, .14); b.material.opacity = b.userData.o * clamp(1 - hgt / 2.2, 0, 1); } }
  }
  /** 顔の絵（切り替えボタン用） */
  face(id, cv) { const S = SPRITES[id], [x, y, w, h, ax] = S.frames[S.anims.idle[0]], c = cv.getContext('2d'), z = 128; cv.width = cv.height = 96; c.imageSmoothingQuality = 'high'; c.drawImage(this.tex[id].image, x + ax - z * .46, y - 6, z, z, 0, 0, 96, 96); }
  resize(W, H, dpr) { this.W = W; this.H = H; this.dpr = dpr; this.r.setPixelRatio(Math.min(dpr, 2) * this.scale); this.r.setSize(W, H, false); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); }
  project(x, y) { const v = new V3(x, y, 0).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H, Math.abs(v.x) < 1 && Math.abs(v.y) < 1]; }
  draw(dt, title = false) {
    const w = this.w, p = w.p; this.time += dt;  const T = this.time; this.U.t.value = T;
    if (w.F && w.flip !== this.flown) { const q = this.flown = w.flip; if (q) { const x = q.to.x - q.from.x, y = q.to.y - q.from.y; this.look = null; this.cx += x; this.cy += y; if (q.how === 'back') { this.flip = null; this.cx = q.to.x; this.cy = q.to.y + 2; } else this.flip = { t: 0, x: x / 2, y: y / 2, e: -Math.PI * (q.d || 1) }; } }
    // カメラ
    const hang = p.mode === 'swing' || p.mode === 'bridge'; let tx = p.x + p.face * 2.2, ty = Math.max(p.y, w.safeY - (w.F ? 16 : 7)) + 3.1, tz = 26; if (w.F && !this.shot) { const h = w.rings.find(r => Math.abs(r.x - p.x) < 9 && p.y - r.y > 0 && p.y - r.y < 13); if (w.s < 0 || h) { tz = 36; ty -= h ? 1.6 : 3; } if (h) tx = lerp(p.x, h.x, .5); if (p.mode === 'air' && p.vy < -9) { tz = 40; ty -= 2.5; } } if (hang) { tz = p.mode === 'bridge' ? 37 : 35; if (p.mode === 'swing') { const a = w.tether.anchor; tx = lerp(p.x, a.x, .45) + 1; ty = lerp(p.y, a.y, .4) + 1; } else tx = p.x + 2; } if (p.sail) { tz = 36; ty = p.y + 2; tx = p.x + p.face * 3; } if (p.mode === 'fall') { tx = this.cx; ty = this.cy; tz = this.cz; }
    if (w.isles && !this.shot && !hang && p.mode !== 'fall') { let a = w.tether?.anchor; if (w.rivers && !a) { const q = w.aboard(); a = q && w.left.find(r => r.moor?.isle === q)?.anchor; } tz = 31; ty += .6; if (w.rivers) { const q = w.aboard(); tz = 35; if (q) { tx = p.x + clamp(q.vx, -3, 3) * 1.7; ty = p.y + 3.4 + clamp(q.vy, -3, 3) * 1.4; } } if (a) { tx = lerp(p.x, a.x, .45); ty = lerp(p.y + 2, a.y, .42) + .8; tz = clamp(26 + Math.hypot(a.x - p.x, a.y - p.y) * .8, 31, 40); } }
    if (this.look && (this.look.t -= dt) > 0 && p.mode === 'ground') { const o = this.look; tx = lerp(p.x, o.x, .5); ty = lerp(p.y + 1, o.y, .5); tz = clamp(Math.abs(o.y - p.y) * 2.5 + 8, 26, 48); }
    if (this.shot) { const s = this.shot; s.t = (s.t || 0) + dt; tx = s.x + (s.dx || 0) * s.t; ty = s.y + (s.dy || 0) * s.t; tz = s.z; }
    if (title) { tx = 14; ty = 4; tz = 32; } const k = 1 - Math.exp(-dt * (p.mode === 'air' ? 4 : 2.6)); this.cx += (tx - this.cx) * k; this.cy += (ty - this.cy) * k; this.cz += (tz - this.cz) * (1 - Math.exp(-dt * 1.6)); this.cam.position.set(this.cx, this.cy + 2.6, this.cz); this.cam.lookAt(this.cx, this.cy, 0); this.cam.updateMatrixWorld(); if (this.earth) this.tumble(dt); else { this.sx = this.cx; this.sy = this.cy; if (this.L.weave) { this.back.material.uniforms.r.value.set(1, 0, this.W / this.H || 2, 0); this.back.material.uniforms.p.value.set(this.cx, this.cy); } }
    this.sun.target.position.set(Math.round(this.cx / 2) * 2, Math.round(this.cy / 2) * 2, -3); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sd, 55);
    if (!this.L.weave) { const as = this.W / this.H, va = 2048 / 526, h = .88, wd = Math.min(1, h * as / va), u = (1 - wd) * lerp(.34, .98, clamp((this.cx - 4) / (w.x1 - 26), 0, 1)), v = clamp(.02 + (this.cy) / 32 * .1, 0, .12); this.back.material.uniforms.o.value.set(u, v, wd, h); }
    if (this.L.tall) this.my.value += (Math.max(0, this.sy - 6) - this.my.value) * Math.min(1, dt * 1.6); if (this.follow) this.my.value += (this.baseAt(this.cx) - this.my.value) * Math.min(1, dt * 1.2);
    const wd = w.windAt(p.x, p.y + 1), g = wd.g; this.gs = lerp(this.gs || 0, g, Math.min(1, dt * 5)); this.U.g.value = this.gs;
    for (const v of this.vanes) { const z0 = w.winds.reduce((a, b) => Math.abs((b.x0 + b.x1) / 2 - v.userData.x) < Math.abs((a.x0 + a.x1) / 2 - v.userData.x) ? b : a), q = w.gust(z0); v.rotation.z -= dt * (1 + q.warn * 5 + q.g * 15); } if (this.wheels[0]) this.wheels[0].rotation.z += dt * .06; if (this.car) this.car.rotation.z = .05 + Math.sin(T * .7) * .03 + this.gs * .1;
    if (this.drawbridge) { const d = this.drawbridge, to = w.open.has(w.c.gates[0].id) ? 1 : 0; if (d.userData.a < to) { d.userData.a = Math.min(to, d.userData.a + dt * .7); this.wheels.at(-1).rotation.z -= dt * 5; } d.rotation.z = -ss(0, 1, d.userData.a) * Math.PI / 2; }
    for (const c of this.cl) { c.position.x += c.userData.v * dt * (1 + this.gs * 3); if (c.position.x > (w.F ? w.F[1].x1 : w.x1) + 10) c.position.x = -24; c.position.y = c.userData.y + this.baseAt(c.position.x) + Math.sin(T * .2 + c.userData.p) * .4; }
    // 風の筋（前ぶれで薄く、吹く間は濃く）
    const S = this.st, z = wd.z, al = wd.warn * .10 + g * .42; S.material.opacity = lerp(S.material.opacity, z ? al : 0, Math.min(1, dt * 6)); S.visible = S.material.opacity > .01; if (S.visible) { const O = this._o ||= new THREE.Object3D(); this.sp.forEach((s, i) => { s[0] = (s[0] + dt * s[3] * (.25 + g * 1.1)) % 1; O.position.set(this.cx - 20 + s[0] * 40, this.cy - 8 + s[1] * 17 + s[0] * 2.4 + Math.sin(s[0] * 9 + i) * .4, s[2]); O.rotation.z = z && Math.abs(z.dir[1]) > Math.abs(z.dir[0]) ? 1.45 : .1; if (O.rotation.z > 1) O.position.set(this.cx - 18 + s[1] * 36, this.cy + 10 - s[0] * 20, s[2]); O.scale.set(s[4] * (.4 + g), .028, 1); O.updateMatrix(); S.setMatrixAt(i, O.matrix); }); S.instanceMatrix.needsUpdate = true; }
    // 綱
    let n = 0; const sway = (a, len) => { const P = []; for (let i = 0; i <= 10; i++) { const u = i / 10, q = w.windAt(a.x, a.y - len * u); let yy = a.y - len * u; const xx = a.x + Math.sin(T * 1.3 + u * 2 + a.x) * .16 * u + q.g * 1.5 * u * u, f = w.floorAt(xx); if (f > -99 && yy < f + .05) { P.push([xx + (f - yy) * .35, f + .06]); } else P.push([xx, yy]); } return P; }, hd = w.hand;
    const line = (a, b, len) => { const d = Math.hypot(a.x - b.x, a.y - b.y), s = len > d ? Math.min(2.2, Math.sqrt(.375 * d * (len - d))) : 0, P = []; for (let i = 0; i <= 14; i++) { const u = i / 14; P.push([lerp(a.x, b.x, u), lerp(a.y, b.y, u) - 4 * s * u * (1 - u)]); } return P; };
    const ph = hang ? (p.lock ? { x: hd.x, y: hd.y - .35 } : hd) : w.cast ? { x: p.x + p.face * .85, y: p.y + 1.45 } : { x: p.x + p.face * .5, y: p.y + .85 };
    if (w.tether) { const P = line(w.tether.anchor, ph, w.tether.len + (hang ? 0 : .15)); if (hang) for (let i = 1; i <= 5; i++) P.push([ph.x + Math.sin(T * 2 + i) * .05 * i - p.vx * .02 * i, ph.y - i * .5]); this.setRope(this.ropes[n++], P); }
    for (const r of w.left) if (n < (w.isles ? 8 : 4)) { if (r.moor) { const m = w.moorAt(r); this.setRope(this.ropes[n++], line(r.anchor, { x: m.x, y: m.y + .3 }, r.len * 1.01)); } else this.setRope(this.ropes[n++], sway(r.anchor, r.len)); }
    if (w.bridge) { const u = clamp((w.t - w.bridge.born) / .45, 0, 1), P = []; for (let i = 0; i <= 20; i++) { const q = w.bridgePoint(i / 20); let s = 0; if (p.mode === 'bridge') { const e = Math.abs(i / 20 - p.bt); s = Math.max(0, .35 - e) * .5; } P.push([q.x, q.y - s * 0 + Math.sin(T * 6 + i) * .05 * this.gs]); } this.setRope(this.ropes[n++], P, u); }
    if (w.cast) { const c = w.cast, u = Math.min(1, c.t), q = { x: lerp(ph.x, c.a.x, u), y: lerp(ph.y, c.a.y, u) + Math.sin(u * 3.14) * .8 }; this.setRope(this.ropes[n++], line(ph, q, Math.hypot(q.x - ph.x, q.y - ph.y) * 1.03)); }
    if (w.c.bands) { const Z = 1.35, end = q => ({ x: q[0], y: q[1] + 1.35 }); if (!w.rooted) for (const b of w.c.bands) { const s = w.band[b.id]; if (s.on) { const A = end(b.a), B = end(b.b), d = Math.hypot(A.x - B.x, A.y - B.y); this.setRope(this.ropes[n++], line(A, B, d * (s.tight ? 1.0005 : 1.004 - .002 * w.swell())), ss(0, .6, s.k), Z); } } if (w.line) { const A = end(w.line.b[w.line.e]), d = Math.hypot(A.x - ph.x, A.y - ph.y); this.setRope(this.ropes[n++], line(A, { x: ph.x - p.face * .7, y: ph.y - .1 }, d * 1.006 + .1), 1, .5); } }
    while (n < this.ropes.length) this.setRope(this.ropes[n++], null);
    this.echoDraw(dt); if (this.L.bark) this.corridorDraw(dt); if (this.columns) this.wallDraw(dt); if (this.slabs) this.hollowDraw(dt); if (this.sea) for (const o of this.sea) { o.position.x += o.userData.v * dt; if (o.position.x > 160) o.position.x = -60; o.position.y = this.sy + o.userData.y; } if (this.past) this.crownDraw(dt); if (this.frail) this.frostDraw(dt); if (this.steps) this.knottedDraw(dt); if (this.isles) this.summitDraw(dt); if (this.loops) this.undersideDraw(dt); if (this.streams) this.riverDraw(dt); else if (this.floatL) this.floatsDraw(dt); if (this.shot) this.drawCast(dt); else { this.drawMan(dt); if (this.w.c.split) this.drawOther(); if (this.isles) this.drawMates(); } this.r.render(this.scene, this.cam);
  }
  /** 遅い端末では、描く細かさを段階的に下げる */
  pace(ms) { this.slow = lerp(this.slow || ms, ms, .04); if (this.slow > 30 && this.scale > .55 && this.time > (this.nx || 3)) { this.scale -= .15; this.nx = this.time + 3; this.resize(this.W, this.H, this.dpr); } }
}
function mergeVerts(g) { const p = g.attributes.position, M = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e3)).join(); let j = M.get(k); if (j === undefined) { j = P.length / 3; M.set(k, j); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(j); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); return o; }
