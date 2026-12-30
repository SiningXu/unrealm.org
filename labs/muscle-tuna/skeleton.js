// 示意的金枪鱼骨架：39 节椎骨、棘突、肋骨、头骨、鳍条。形状是按体形画的，不是解剖扫描。
// 每一节身体一块，物理把那一节转到哪，骨头就跟到哪。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY, NB } from './creature.js';

// 体形：模型坐标 x → 半高、半宽
const OUT = [[1, .02, .02], [.95, .066, .047], [.85, .111, .112], [.7, .174, .166], [.55, .221, .191], [.42, .249, .194], [.24, .261, .193], [.14, .256, .186], [.05, .244, .176], [-.05, .224, .163], [-.14, .196, .146], [-.24, .163, .123], [-.33, .128, .099], [-.43, .093, .075], [-.53, .055, .05], [-.7, .035, .03], [-1, .03, .01]];
const shape = (x, c) => { let i = 1; while (i < OUT.length - 1 && OUT[i][0] > x) i++; const [a, b] = [OUT[i - 1], OUT[i]], t = Math.min(1, Math.max(0, (a[0] - x) / (a[0] - b[0]))); return a[c] + (b[c] - a[c]) * t; };
const H = x => shape(x, 1), W = x => shape(x, 2), UP = new THREE.Vector3(0, 1, 0);
const bodyAt = x => { for (let k = NB - 1; k > 0; k--) if (x <= BODY[k][1] + 1e-6) return k; return 0; };

function stick(a, b, r0, r1 = r0, n = 6) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n).translate(0, l / 2, 0);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l))).translate(A.x, A.y, A.z);
}
const chain = (pts, r0, r1) => pts.slice(1).map((p, i) => { const n = pts.length - 1, r = u => r0 + (r1 - r0) * u; return stick(pts[i], p, r(i / n), r((i + 1) / n)); });

export function buildSkeleton() {
  const parts = Array.from({ length: NB }, () => []), skull = [];
  const add = (k, ...g) => parts[k].push(...g);

  // 椎骨：躯干 30 节，尾柄 7 节，尾根 2 节
  const verts = [];
  for (let k = 1; k <= 10; k++) for (let i = 0; i < 3; i++) verts.push([k, (i + .5) / 3, BODY[k][2] / 3]);
  for (let i = 0; i < 7; i++) verts.push([11, (i + .5) / 7, BODY[11][2] / 7]);
  for (let i = 0; i < 2; i++) verts.push([12, (i + .5) / 3, BODY[12][2] / 3]);
  for (const [k, u, l] of verts) {
    const x = BODY[k][1] - u * BODY[k][2], h = H(x), w = W(x), r = .009 + .05 * h, back = Math.min(.5 * h, .1);
    const hour = new THREE.LatheGeometry([[.001, -.48], [1, -.48], [.62, 0], [1, .48], [.001, .48]].map(([a, b]) => new THREE.Vector2(a * r, b * l)), 10).rotateZ(Math.PI / 2).translate(x, 0, 0);
    add(k, hour, stick([x, r * .7, 0], [x - back, h * .82, 0], r * .42, r * .12));             // 上棘突
    if (x < .06) add(k, stick([x, -r * .7, 0], [x - back, -h * .82, 0], r * .42, r * .12));    // 下棘突
    else for (const s of [1, -1]) add(k, ...chain([[x, -r * .4, s * r * .6], [x - .02, -h * .2, s * w * .66], [x - .05, -h * .55, s * w * .68], [x - .075, -h * .84, s * w * .28]], r * .3, r * .1)); // 肋骨
  }

  // 头骨、眼眶、上下颌、鳃盖、肩带
  skull.push(new THREE.SphereGeometry(1, 20, 14).scale(.185, .062, .066).translate(.665, .055, 0), stick([.84, .05, 0], [.99, .005, 0], .034, .01, 8));
  for (const s of [1, -1]) {
    add(0, new THREE.TorusGeometry(.048, .0085, 8, 22).rotateY(s * .35).translate(.812, .03, s * .1));
    add(0, ...chain([[.992, -.004, 0], [.92, -.022, s * .05], [.79, -.055, s * .1]], .011, .008));
    add(0, ...chain([[.98, -.03, 0], [.9, -.062, s * .052], [.77, -.1, s * .098], [.7, -.05, s * .12]], .012, .009));
    add(0, new THREE.SphereGeometry(1, 16, 12).scale(.07, .108, .01).rotateY(s * .22).translate(.61, -.035, s * .158));
    add(0, ...chain([[.7, -.05, s * .12], [.72, .06, s * .075]], .01, .01));
    add(0, ...chain([[.5, .14, s * .05], [.485, .03, s * .165], [.5, -.1, s * .15], [.56, -.2, s * .03]], .011, .008));
  }

  // 鳍条
  for (let i = 0; i < 12; i++) { const x = .45 - i * .026, h = H(x); add(bodyAt(x), stick([x, h * .62, 0], [x - .02, h * .96, 0], .003), stick([x - .02, h * .96, 0], [x - .07, h * .96 + .15 * (1 - i / 13), 0], .0045, .0015)); }
  for (let i = 0; i < 7; i++) {
    const u = i / 6, x = -.025 - u * .08, y = H(x);
    add(bodyAt(x), stick([x, y * .6, 0], [x, y * .95, 0], .003), ...chain([[x, y * .95, 0], [x - .05 - .02 * u, y + .1 * (1 - .7 * u), 0], [x - .11 - .01 * u, y + .165 * (1 - .8 * u), 0]], .0045, .0015));
    const x2 = -.085 - u * .08, y2 = -H(x2);
    add(bodyAt(x2), stick([x2, y2 * .6, 0], [x2, y2 * .95, 0], .003), ...chain([[x2, y2 * .95, 0], [x2 - .05 - .02 * u, y2 - .09 * (1 - .7 * u), 0], [x2 - .11 - .01 * u, y2 - .15 * (1 - .8 * u), 0]], .0045, .0015));
  }
  for (const s of [1, -1]) {
    for (let i = 0; i < 8; i++) { const u = i / 7; add(1, ...chain([[.452, -.018 - .012 * u, s * .17], [.40 - .03 * u, -.01 - .02 * u, s * (.225 - .02 * u)], [.17 + .16 * u, .012 - .045 * u, s * (.345 - .1 * u)]], .0045, .0012)); }
    for (let i = 0; i < 5; i++) { const u = i / 4; add(1, stick([.405, -.235, s * .022], [.31 + .05 * u, -.33 + .03 * u, s * (.05 + .01 * u)], .004, .0012)); }
  }

  // 尾：扇形骨板 + 上下两叶的鳍条
  add(12, new THREE.SphereGeometry(1, 12, 10).scale(.05, .062, .006).translate(-.795, .004, 0));
  for (const s of [1, -1]) for (let i = 0; i < 11; i++) {
    const u = i / 10, tip = [-.995 + .1 * u ** .7, .004 + s * (.375 - .34 * u)], mid = [-.862 - .008 * u, .004 + s * (.15 - .11 * u)];
    add(12, stick([-.8, .004 + s * (.05 - .045 * u), 0], [...mid, 0], .006, .004)); add(13, stick([...mid, 0], [...tip, 0], .004, .0014));
  }

  const bone = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: .55, emissive: 0x3a372e }), group = new THREE.Group();
  const meshes = parts.map((g, k) => { const m = new THREE.Mesh(mergeGeometries(g.map(q => q.translate(-BODY[k][1], 0, 0))), bone); m.frustumCulled = false; group.add(m); return m; });
  const cranium = new THREE.Mesh(mergeGeometries(skull.map(q => q.translate(-BODY[0][1], 0, 0))), bone.clone()); meshes[0].add(cranium);
  return { group, cranium, update(f) { for (let k = 0; k < NB; k++) { meshes[k].position.set(f.px[k], 0, -f.py[k]); meshes[k].rotation.y = f.th[k]; } } };
}

// 原来那条：把模型里的控制骨画成小圆点和连线
export function buildRig(root) {
  const bones = []; root.traverse(o => { if (o.isBone) bones.push(o); });
  const links = bones.filter(b => b.parent.isBone), group = new THREE.Group();
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.013, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc23d }), bones.length);
  const lines = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5), new THREE.MeshBasicMaterial({ color: 0xf6e6bd }), links.length);
  dots.frustumCulled = lines.frustumCulled = false; group.add(dots, lines);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), s = new THREE.Vector3();
  return { group, count: bones.length, update() {
    root.updateMatrixWorld(true);
    bones.forEach((o, i) => dots.setMatrixAt(i, m.makeTranslation(a.setFromMatrixPosition(o.matrixWorld))));
    links.forEach((o, i) => { a.setFromMatrixPosition(o.parent.matrixWorld); b.setFromMatrixPosition(o.matrixWorld); d.subVectors(b, a); const l = d.length() || 1e-6; q.setFromUnitVectors(UP, d.divideScalar(l)); lines.setMatrixAt(i, m.compose(a.add(b).multiplyScalar(.5), q, s.set(.0035, l, .0035))); });
    dots.instanceMatrix.needsUpdate = lines.instanceMatrix.needsUpdate = true;
  } };
}
