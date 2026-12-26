// Pietro in 3D: modello, pelo a strati, stanza, uovo, accessori, resa LCD.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const std = (color, roughness = .8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const HASH = `float h3(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

function furMaterial(h) { // h: altezza dello strato, 0 = pelle
  const m = std('#fff', .95, { vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uH = { value: h };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uH;varying vec3 vR;varying float vF;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vR=position;vF=color.a;vec3 cg=vec3(0.,-.55,-1.);cg-=normal*dot(cg,normal);
        transformed+=(normal*uH+cg*uH*uH*1.3)*.021*vF;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uH;varying vec3 vR;varying float vF;' + HASH)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wq=vR+.006*vec3(n3(vR*38.),n3(vR*38.+9.),n3(vR*38.+21.));
        vec3 q=wq*vec3(210.,190.,120.);vec3 ic=floor(q);float r=h3(ic);
        if(uH>0.){if(vF<.06||r<uH*.92||length(q-ic-.5)>.72*(1.-uH*.7))discard;}
        float cl=n3(vR*vec3(46.,40.,24.));
        diffuseColor.rgb*=mix(1.,mix(.60,1.16,uH)*(.80+.40*h3(ic+7.)),smoothstep(.0,.3,vF))*(.86+.28*cl);
        diffuseColor.a=1.;`);
  };
  m.customProgramCacheKey = () => 'fur';
  return m;
}
function leather(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;' + HASH)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lz=n3(vR*230.);diffuseColor.rgb*=.7+.7*lz;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.30,.72,lz);');
  };
  return m;
}

export function terrazzo(size, n, seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let a = seed; const R = () => (a = (a * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#6f4745'; g.fillRect(0, 0, size, size);
  const cols = ['#d8cdc1', '#c0ada0', '#a58579', '#8b615b', '#573636', '#e6ddd2', '#94706a', '#b59a8d'];
  for (let i = 0; i < n; i++) {
    const x = R() * size, y = R() * size, r = (i < n * .25 ? 9 + R() * 13 : 2 + R() * 7) * size / 1024, k = 5 + (R() * 3 | 0), t = R() * 6; g.fillStyle = cols[R() * cols.length | 0];
    const pts = Array.from({ length: k }, (_, j) => [Math.cos(t + j / k * 2 * PI) * r * (.65 + R() * .5), Math.sin(t + j / k * 2 * PI) * r * (.5 + R() * .4)]);
    for (const dx of [0, -size, size]) for (const dy of [0, -size, size]) { if (Math.abs(x + dx - size / 2) > size / 2 + r * 2 || Math.abs(y + dy - size / 2) > size / 2 + r * 2) continue; g.beginPath(); pts.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](x + dx + p[0], y + dy + p[1])); g.fill(); }
  }
  return c;
}
function eggTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f3ece2'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9; i++) { g.fillStyle = ['#8a5a35', '#6d4329', '#a8713f'][i % 3]; g.beginPath(); g.ellipse((i * 211) % 1024, 90 + (i * 137) % 330, 50 + i * 6, 34 + (i % 4) * 9, i, 0, 7); g.fill(); }
  g.fillStyle = '#1f59bd'; g.fillRect(0, 215, 1024, 92); g.fillStyle = '#cf2c33'; g.fillRect(0, 207, 1024, 10); g.fillRect(0, 305, 1024, 10);
  g.fillStyle = '#fff'; for (let i = 0; i < 22; i++) { const x = i * 46.5 + 20, y = 245 + (i % 2) * 34; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 12; g[k ? 'lineTo' : 'moveTo'](x + Math.sin(k * PI / 5) * r, y - Math.cos(k * PI / 5) * r); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas = canvas; this.scene = new THREE.Scene(); this.clock = new THREE.Clock(); this.mode = 'game'; this.lcd = false; this.night = 0; this.shake = 0;
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    this.cam = new THREE.PerspectiveCamera(26, 1, .1, 60);
    this.orbit = new OrbitControls(this.cam, canvas); Object.assign(this.orbit, { enabled: false, enableDamping: true, enablePan: false, minDistance: 1.6, maxDistance: 8, maxPolarAngle: 1.62 });
    this.hemi = new THREE.HemisphereLight('#fff4ea', '#7a5650', .5); this.scene.add(this.hemi);
    const k = this.key = new THREE.DirectionalLight('#fff0dc', 2.9); k.position.set(2.2, 4.2, 3.2); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 5; k.shadow.bias = -.0006; k.shadow.normalBias = .02;
    Object.assign(k.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -1.6, near: 1, far: 11 }); this.scene.add(k);
    const rim = new THREE.DirectionalLight('#bcd4ff', 1.1); rim.position.set(-3, 2.6, -3); this.scene.add(rim); this.rim = rim;
    this.room(); this.lcdSetup();
    this.dog = new THREE.Group(); this.scene.add(this.dog); this.x = 0; this.heading = 0; this.goal = null; this.offsets = {}; this.scale = 1; this.head = 1; this.fat = 1;
  }
  room() {
    const R = this.roomG = new THREE.Group(); this.scene.add(R);
    const t = new THREE.CanvasTexture(terrazzo(1024, 2600)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8;
    const f = this.floor = mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: t, roughness: .34, envMapIntensity: .7 })); f.rotation.x = -PI / 2; f.castShadow = false; this.scene.add(f);
    const wall = mesh(new THREE.PlaneGeometry(12, 6), std('#e9d9c4', .95), 0, 3, -2.1); wall.castShadow = false; R.add(wall);
    R.add(mesh(new THREE.BoxGeometry(12, .22, .06), std('#6b3420', .5), 0, .11, -2.07));
    R.add(mesh(new THREE.BoxGeometry(1.5, 4, .05), std('#c1262b', .8), 1.95, 2, -2.08));
    // cuccia, ciotola, gnomo rosso
    const bed = new THREE.Group(); const ring = mesh(new THREE.TorusGeometry(.62, .16, 18, 48), std('#1f4fa8', .95)); ring.rotation.x = PI / 2; ring.position.y = .14; ring.scale.set(1, 1, .9); bed.add(ring, mesh(new THREE.CylinderGeometry(.6, .6, .1, 40), std('#efe4d6', 1), 0, .07, 0)); bed.position.set(-1.25, 0, -1.3); R.add(bed);
    const bowl = this.bowl = new THREE.Group(); bowl.add(mesh(new THREE.CylinderGeometry(.19, .24, .12, 36, 1, true), std('#c9282d', .35, { side: 2 }), 0, .06, 0), mesh(new THREE.CylinderGeometry(.2, .2, .03, 30), std('#8f1d21', .5), 0, .03, 0));
    this.kibble = new THREE.Group(); for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * .165; this.kibble.add(mesh(new THREE.SphereGeometry(.024, 8, 6), std(i % 3 ? '#8a5530' : '#a86b3a', .8), Math.cos(a) * q, .09 + (1 - q / .17) * .03, Math.sin(a) * q)); } bowl.add(this.kibble); this.scene.add(bowl); bowl.visible = false;
    const bone = this.biscuit = new THREE.Group(), bm = std('#d79a55', .8); const bar = mesh(new THREE.CapsuleGeometry(.035, .14, 6, 14), bm); bar.rotation.z = PI / 2; bone.add(bar); for (const x of [-1, 1]) for (const y of [-1, 1]) bone.add(mesh(new THREE.SphereGeometry(.045, 16, 12), bm, x * .095, y * .032, 0)); bone.visible = false; this.scene.add(bone);
    const gn = new THREE.Group(); gn.add(mesh(new THREE.CylinderGeometry(.15, .2, .36, 26), std('#c4161f', 1), 0, .18, 0)); const hat = mesh(new THREE.ConeGeometry(.2, .55, 26), std('#d01a24', 1), 0, .68, 0); hat.rotation.z = -.12; const beard = mesh(new THREE.ConeGeometry(.15, .3, 22), std('#f4f1ec', 1), 0, .3, .11); beard.rotation.x = PI + .15; gn.add(hat, beard, mesh(new THREE.SphereGeometry(.04, 14, 10), std('#eab194', .7), 0, .46, .19), mesh(new THREE.TorusGeometry(.165, .04, 12, 28).rotateX(PI / 2), std('#f7f4ef', 1), 0, .46, .0)); gn.position.set(1.42, 0, -1.55); R.add(gn);
    this.poops = [0, 1, 2, 3].map(i => { const g = new THREE.Group(), m = std('#5d3a22', .55);[[.085, .035, 0], [.062, .09, .01], [.036, .135, 0]].forEach(([q, y, z]) => { const o = mesh(new THREE.TorusGeometry(q * .62, q * .5, 12, 22), m, 0, y, z); o.rotation.x = PI / 2; g.add(o); }); g.add(mesh(new THREE.ConeGeometry(.022, .06, 12), m, .004, .178, 0)); g.position.set([.95, -.95, 1.2, -1.25][i], 0, [.55, .75, .05, .25][i]); g.visible = false; this.scene.add(g); return g; });
    const egg = this.egg = new THREE.Group(), pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI; pts.push(new THREE.Vector2(Math.max(0, Math.sin(a) * .40 * (1 + .13 * Math.cos(a))), -Math.cos(a) * .52 + .52)); }
    egg.add(mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshPhysicalMaterial({ map: eggTexture(), roughness: .45, clearcoat: .3 }))); egg.visible = false; this.scene.add(egg);
    this.bits = Array.from({ length: 26 }, (_, i) => { const m = mesh(i % 2 ? new THREE.SphereGeometry(.035, 8, 6) : new THREE.TetrahedronGeometry(.06), std(['#f3ece2', '#1f59bd', '#cf2c33', '#8a5a35'][i % 4], .7)); m.visible = false; m.v = V(); this.scene.add(m); return m; });
    // malattia: nuvoletta; notte: Zzz; angelo: aureola
    const sp = (txt, col, w = 128) => { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.font = `900 ${w * .8}px Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = w * .1; g.strokeStyle = '#fff'; g.fillStyle = col; g.strokeText(txt, w / 2, w / 2); g.fillText(txt, w / 2, w / 2); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.visible = false; this.scene.add(s); return s; };
    this.z = [0, 1, 2].map(() => sp('Z', '#1f59bd')); this.hearts = [0, 1, 2, 3].map(() => sp('♥', '#d3202b')); this.excl = sp('!', '#d3202b');
    const halo = this.halo = mesh(new THREE.TorusGeometry(.2, .02, 12, 40), std('#ffe08a', .3, { emissive: '#ffcf4a', emissiveIntensity: 1.4 })); halo.rotation.x = PI / 2; halo.castShadow = false; halo.visible = false; this.scene.add(halo);
  }
  lcdSetup() {
    this.rt = new THREE.WebGLRenderTarget(72, 72, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.qm = new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, s: { value: new THREE.Vector2(72, 72) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false,
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 s;float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
      void main(){vec2 p=u*s,c=floor(p);vec3 k=texture2D(t,(c+.5)/s).rgb;float l=pow(clamp(dot(k,vec3(.3,.59,.11)),0.,1.),.4545);
      float d=b2(c*.5)*.25+b2(c);l=floor(clamp(l*1.25-.12,0.,.999)*3.+d*.8)/3.;l=clamp(l,0.,1.);vec2 f=fract(p);float g=step(.09,f.x)*step(.09,f.y);
      vec3 hi=vec3(.76,.80,.62),lo=vec3(.13,.17,.14);gl_FragColor=vec4(mix(hi,mix(lo,hi,l),mix(.72,1.,g)),1.);}` });
    this.qs = new THREE.Scene(); this.qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.qm)); this.qc = new THREE.Camera();
  }
  async load(url, total, onp) {
    const res = await fetch(url); if (!res.ok) throw Error('modello ' + res.status);
    let txt; if (res.body?.getReader) { const rd = res.body.getReader(), ch = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; onp(Math.min(1, n / total)); } txt = await new Blob(ch).text(); } else txt = await res.text();
    const bin = atob(JSON.parse(txt).glb), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++)u[i] = bin.charCodeAt(i); this.glb = u;
    const g = await new GLTFLoader().parseAsync(u.buffer, ''); this.model = g.scene; this.clips = Object.fromEntries(g.animations.map(a => [a.name, a])); this.names = g.animations.map(a => a.name);
    this.B = {}; this.shells = []; const sk = [];
    g.scene.traverse(o => { if (o.isBone) this.B[o.name] = o; if (o.isSkinnedMesh) sk.push(o); });
    for (const o of sk) {
      o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const n = o.material.name;
      if (n === 'pelo' && o.geometry.attributes.position.count > 9000) { this.coat = o; o.material = furMaterial(0); }
      else if (n === 'naso') leather(o.material); else if (n === 'occhi') o.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, clearcoat: 1, clearcoatRoughness: .03 });
    }
    this.dog.add(g.scene); this.mix = new THREE.AnimationMixer(g.scene); this.act = {}; this.setFur(14);
    this.accessories(); this.mix.addEventListener('finished', e => { const f = this.onEnd; this.onEnd = null; this.once = null; f && f(); this.loop(this.base || 'fermo'); });
    this.loop('fermo'); return this;
  }
  setFur(n) {
    this.shells.forEach(s => { s.parent.remove(s); s.material.dispose(); }); this.shells = []; this.nFur = n; if (!this.coat) return;
    for (let i = 1; i <= n; i++) { const s = new THREE.SkinnedMesh(this.coat.geometry, furMaterial(i / n)); s.bind(this.coat.skeleton, this.coat.bindMatrix); s.frustumCulled = false; s.receiveShadow = true; this.coat.parent.add(s); this.shells.push(s); }
  }
  accessories() {
    const head = this.B.testa, neck = this.B.collo, wp = b => { const p = V(); this.model.updateWorldMatrix(true, true); return b.getWorldPosition(p); };
    this.dog.scale.setScalar(1); const h0 = wp(head), n0 = wp(neck), A = this.acc = {}; const at = (n, bone, o0, fn) => { const g = new THREE.Group(); fn(g); g.position.sub(o0); bone.add(g); g.visible = false; A[n] = g; };
    const gold = std('#e8b531', .25, { metalness: .9 }), black = std('#17181c', .35);
    at('corona', head, h0, g => { const w = new THREE.Group(); w.add(mesh(new THREE.CylinderGeometry(.13, .115, .07, 36, 1, true), Object.assign(gold.clone(), { side: 2 }))); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; w.add(mesh(new THREE.ConeGeometry(.034, .09, 4), gold, Math.cos(a) * .128, .075, Math.sin(a) * .128), mesh(new THREE.SphereGeometry(.016, 12, 10), std(i % 2 ? '#c9282d' : '#1f59bd', .15), Math.cos(a) * .13, .128, Math.sin(a) * .13)); } w.position.set(0, 1.345, .72); w.rotation.x = -.08; g.add(w); });
    at('medaglia', neck, n0, g => { const m = mesh(new THREE.CylinderGeometry(.075, .075, .016, 36), gold, 0, .56, .69); m.rotation.x = PI / 2 - .35; const s = mesh(new THREE.CylinderGeometry(.045, .045, .02, 5), std('#fff3c4', .3, { metalness: .6 }), 0, .56, .694); s.rotation.x = PI / 2 - .35; g.add(m, s); });
    at('occhiali_sole', head, h0, g => { for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(.078, .07, .014, 30), black, s * .118, 1.095, .998); l.rotation.set(PI / 2, 0, -s * .12); l.scale.set(1, 1, .8); g.add(l); const a = mesh(new THREE.BoxGeometry(.012, .02, .3), black, s * .235, 1.11, .86); a.rotation.y = -s * .22; g.add(a); } g.add(mesh(new THREE.BoxGeometry(.1, .016, .014), black, 0, 1.115, 1.0)); });
    at('cappello_cuoco', head, h0, g => { const w = std('#fbfaf6', .95); g.add(mesh(new THREE.CylinderGeometry(.13, .125, .13, 32), w, 0, 1.37, .72)); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(.085, 20, 16), w, Math.cos(i * PI / 3) * .085, 1.47, .72 + Math.sin(i * PI / 3) * .085)); g.add(mesh(new THREE.SphereGeometry(.11, 20, 16), w, 0, 1.51, .72)); });
    at('berretto_notte', head, h0, g => { const b = std('#2a5fbf', 1); const pts = [[0, 1.27, .72], [0, 1.42, .69], [.09, 1.49, .62], [.23, 1.42, .55], [.30, 1.28, .53]].map(p => V(...p)); const cu = new THREE.CatmullRomCurve3(pts); for (let i = 0; i < 22; i++) { const t = i / 21, p = cu.getPoint(t); const q = mesh(new THREE.SphereGeometry(.145 * (1 - t * .82), 20, 14), b); q.position.copy(p); g.add(q); } g.add(mesh(new THREE.SphereGeometry(.05, 18, 14), std('#fff', 1), .31, 1.24, .53)); const r = mesh(new THREE.TorusGeometry(.148, .035, 12, 36), std('#fff', 1), 0, 1.30, .72); r.rotation.x = PI / 2; g.add(r); });
    at('collare_borchie', neck, n0, g => { const w = new THREE.Group(); w.add(mesh(new THREE.TorusGeometry(.262, .034, 12, 44), black)); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, c = mesh(new THREE.ConeGeometry(.024, .075, 12), std('#d7dbe2', .2, { metalness: 1 }), Math.cos(a) * .315, Math.sin(a) * .315, 0); c.rotation.z = a - PI / 2; w.add(c); } w.position.set(0, .90, .60); w.rotation.x = .80; w.scale.set(1.16, 1.12, 1.1); g.add(w); });
    at('mantello', neck, n0, g => { const geo = new THREE.PlaneGeometry(.62, .95, 14, 18), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = .475 - p.getY(i); const w = 1 + v * .25; p.setXYZ(i, u * w, 1.035 - v * .02 - u * u * 1.1 * w + Math.sin(v * 9) * .012, .38 - v); } geo.computeVertexNormals(); g.add(mesh(geo, std('#cf2027', .7, { side: 2 }))); });
    at('occhiali_nonno', head, h0, g => { for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(.066, .008, 10, 36), gold, s * .118, 1.09, 1.0); g.add(l); const a = mesh(new THREE.BoxGeometry(.008, .01, .3), gold, s * .225, 1.10, .86); a.rotation.y = -s * .24; g.add(a); } const b = mesh(new THREE.TorusGeometry(.055, .008, 8, 20, PI), gold, 0, 1.09, 1.0); g.add(b); });
  }
  wear(list) { for (const k in this.acc || {}) this.acc[k].visible = list.includes(k); }
  look(o) { Object.assign(this, { tScale: o.scale, tHead: o.head, tFat: o.fat }); if (o.now || this.scale === undefined) { this.scale = o.scale; this.head = o.head; this.fat = o.fat; } if (this.acc) this.wear(o.wear || []); }
  action(n) { return this.act[n] ||= this.mix.clipAction(this.clips[n]); }
  fade(n, once) { const a = this.action(n); if (this.cur === a && !once) return a; a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!once; a.enabled = true; a.setEffectiveWeight(1).play(); if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, .32, false); this.cur = a; this.curName = n; return a; }
  loop(n) { this.base = n; if (!this.once && this.mix) this.fade(n); }
  play(n, end) { if (!this.mix) return end && end(); const long = { mangia: 2, coccole: 2, salta_felice: 2, balla: 2 }[n] || 1; this.goal = null; this.once = n; this.onEnd = end; const a = this.fade(n, true); a.setLoop(long > 1 ? THREE.LoopRepeat : THREE.LoopOnce, long); }
  stopOnce() { this.once = null; this.onEnd = null; if (this.base) this.fade(this.base); }
  burst() { this.bits.forEach(b => { b.visible = true; b.position.set(0, .5, 0); b.v.set((Math.random() - .5) * 2.6, 1.5 + Math.random() * 2, (Math.random() - .3) * 2); }); }
  love() { this.loveT = 1.8; }
  setMode(m) { this.mode = m; this.orbit.enabled = m === 'studio'; this.canvas.style.touchAction = m === 'studio' ? 'none' : 'auto'; if (m === 'studio') { this.cam.position.set(2.3, 1.25, 4.2); this.orbit.target.set(0, .62, .1); this.dog.rotation.y = 0; this.dog.position.set(0, 0, 0); this.goal = null; } }
  resize() { const p = this.canvas.parentElement; const w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.slow ? 1.25 : 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  // passeggiata: x in mondo; heading 0 = verso chi guarda
  wander(on) { this.free = on; if (!on) { this.goal = null; } }
  frame() {
    const dt = Math.min(this.clock.getDelta(), .1), t = this.clock.elapsedTime; this.resize(); const g = this.mode === 'game';
    // qualita' adattiva
    this.fa = (this.fa || .016) * .97 + dt * .03; if (!this.lockFur && t > 6 && this.fa > .042 && this.nFur > 5 && (this.fq = (this.fq || 0) + 1) > 50) { this.fq = 0; this.setFur(this.nFur > 9 ? 8 : 5); this.slow = true; this.w = 0; }
    for (const k of ['Scale', 'Head', 'Fat']) { const q = k.toLowerCase(); if (this['t' + k]) this[q] += (this['t' + k] - this[q]) * Math.min(1, dt * 3); }
    if (g && this.model) {
      if (this.free && !this.once && !calm) {
        if (this.goal == null) { this.wait = (this.wait ?? 3) - dt; if (this.wait < 0) { this.goal = (Math.random() - .5) * .9 * (this.zoom || 1); this.wait = 4 + Math.random() * 7; } }
        else { const d = this.goal - this.x; if (Math.abs(d) < .04) { this.goal = null; this.loop(this.rest || 'fermo'); } else { this.loop('cammina'); const th = Math.sign(d) * 1.25; this.heading += (th - this.heading) * Math.min(1, dt * 5); this.x += Math.sign(d) * dt * .30 * Math.min(1, Math.abs(this.heading)); } }
      }
      if (this.goal == null) { const th = this.face ?? .42; this.heading += (th - this.heading) * Math.min(1, dt * 4); if (this.home) this.x += (0 - this.x) * Math.min(1, dt * 4); }
      this.dog.position.set(this.x, this.float ? .35 + Math.sin(t * 1.4) * .06 : 0, 0); this.dog.rotation.y = this.heading;
    }
    if (this.model) {
      this.mix.update(dt * (this.speed ?? 1)); this.dog.scale.setScalar(this.scale || 1);
      this.B.testa.scale.setScalar(this.head || 1); const f = this.fat || 1, b = this.B.pancia.scale; b.set(b.x * f, b.y * (1 + (f - 1) * .55), b.z);
      for (const n in this.offsets) { const o = this.offsets[n]; if (this.B[n]) this.B[n].quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(o[0], o[1], o[2], 'YXZ'))); }
    }
    if (this.skel) this.skel.updateMatrixWorld?.(true);
    if (this.egg.visible) { this.egg.rotation.z = Math.sin(t * 9) * (.02 + this.shake * .22) * (Math.sin(t * 1.7) > .2 || this.shake > .3 ? 1 : .1); this.egg.rotation.y = t * .25; this.shake *= Math.pow(.2, dt); }
    this.bits.forEach(b => { if (!b.visible) return; b.v.y -= 6 * dt; b.position.addScaledVector(b.v, dt); b.rotation.x += dt * 7; b.rotation.z += dt * 5; if (b.position.y < -.3) b.visible = false; });
    const hp = V(0, 1.2, .5); if (this.B) this.B.testa.getWorldPosition(hp); const sc = this.scale || 1;
    this.z.forEach((z, i) => { z.visible = !!this.zz; const q = (t * .35 + i / 3) % 1; z.position.set(hp.x + .28 * sc + q * .3, hp.y + .3 * sc + q * .6, hp.z + .3); z.scale.setScalar(.08 + q * .13); z.material.opacity = Math.sin(q * PI); });
    this.loveT = Math.max(0, (this.loveT || 0) - dt); this.hearts.forEach((z, i) => { const q = ((t * .8 + i / 4) % 1); z.visible = this.loveT > 0; z.position.set(hp.x + (i - 1.5) * .22, hp.y + .25 * sc + q * .5, hp.z + .2); z.scale.setScalar(.17); z.material.opacity = Math.sin(q * PI) * Math.min(1, this.loveT); });
    this.excl.visible = !!this.alert && g; this.excl.position.set(hp.x, hp.y + .62 * sc + Math.abs(Math.sin(t * 4)) * .06, hp.z); this.excl.scale.setScalar(.26);
    this.halo.visible = !!this.float; this.halo.position.set(hp.x, hp.y + .42 * sc, hp.z + .12);
    if (this.biscuit.visible) { this.biscuit.position.set(hp.x + Math.sin(this.heading) * .34 * sc, hp.y - .22 * sc, hp.z + Math.cos(this.heading) * .4 * sc); this.biscuit.rotation.z = Math.sin(t * 8) * .1; }
    this.night += ((this.dark && g ? 1 : 0) - this.night) * Math.min(1, dt * 4); const n = this.night;
    this.key.intensity = 2.9 * (1 - n * .95); this.hemi.intensity = .5 * (1 - n * .75); this.rim.intensity = 1.1 - n * .2; this.r.toneMappingExposure = .95 * (1 - n * .60); this.scene.background = this.bg ||= new THREE.Color('#cdb9a8');
    if (g) { const z = this.zoom = (this.zoom || 1) + ((.44 + .56 * (this.egg.visible ? .72 : sc)) - (this.zoom || 1)) * Math.min(1, dt * 2.5); this.cam.position.set(0, .95 * z + .18, 4.7 * z + .1); this.cam.lookAt(0, .63 * z, 0); } else this.orbit.update();
    const px = this.lcd && g; this.roomG.visible = this.floor.visible = !px; if (px) this.scene.background = this.bgw ||= new THREE.Color('#ffffff');
    if (px) { const a = this.w / this.h, H = 84, W = Math.round(H * a); if (this.rt.width !== W) { this.rt.setSize(W, H); this.qm.uniforms.s.value.set(W, H); } this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); this.r.render(this.qs, this.qc); } else this.r.render(this.scene, this.cam);
  }
  skeleton(on) { if (this.skel) { this.scene.remove(this.skel); this.joints.forEach(m => m.removeFromParent()); this.skel = null; } if (on) { this.skel = new THREE.SkeletonHelper(this.model); this.skel.material.depthTest = false; this.skel.material.vertexColors = false; this.skel.material.color.set('#ffe14a'); const jm = this.jm ||= new THREE.MeshBasicMaterial({ color: '#c4242b', depthTest: false, transparent: true }), jg = this.jg ||= new THREE.SphereGeometry(.018, 12, 10); this.joints = Object.values(this.B).map(b => { const m = new THREE.Mesh(jg, jm); m.renderOrder = 9; b.add(m); return m; }); this.skel.renderOrder = 8; this.scene.add(this.skel); } }
}
