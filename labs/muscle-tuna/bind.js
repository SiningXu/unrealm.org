// 把物理算出的关节角度交给模型里的同名骨头。模型文件不用改，外皮和贴图照旧。
import { Quaternion, Vector3 } from 'three';
import { BODY } from './creature.js';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const JOINT0 = BODY[0][1];

// root：GLTFLoader 载入的 bluefin-tuna 场景，要在播放任何动画之前调用。返回一个函数，每帧传入 fish 即可。
export function bindBones(root) {
  root.updateMatrixWorld(true);
  const q = new Quaternion(), joints = new Map();
  // 将模型坐标轴转换到每根骨头自己的静止坐标系。每帧从静止姿态算，避免累积转角。
  function axis(name, direction, angle) {
    const bone = root.getObjectByName(name);
    if (!bone) throw new Error('模型里没有这根骨头：' + name);
    if (!joints.has(name)) joints.set(name, { bone, rest: bone.quaternion.clone(), axes: [] });
    const local = direction.clone().applyQuaternion(bone.getWorldQuaternion(new Quaternion()).invert()).normalize();
    joints.get(name).axes.push({ local, angle });
  }
  const fin = (name, direction, angle) => axis(name, direction, f => f.fins ? angle(f.fins) : 0);

  for (let k = 1; k < BODY.length - 1; k++) {
    axis(BODY[k][0], Y, f => f.th[k] - f.th[k - 1]);
  }
  for (const [name, lobe] of [['cauU', 1], ['cauM', 0], ['cauD', -1]]) {
    axis(name, Y, f => f.th[13] - f.th[12]);
    // 尾柄带动整个尾鳍，中央和上下叶在受力时产生弧度，鳍叶可小幅收展。
    fin(name, Y, s => (lobe ? -0.45 : 0.7) * s.cup + lobe * 0.035 * (s.tendonR - s.tendonL));
    if (lobe) fin(name, Z, s => -lobe * 0.18 * (s.fan - 0.5));
  }

  for (const [suffix, side, key] of [['_L', 1, 'left'], ['_R', -1, 'right']]) {
    for (const rootName of ['pec', 'pecb']) {
      fin(rootName + suffix, Y, s => side * (0.31 - 0.8 * s[key]));
      fin(rootName + suffix, X, s => side * (0.13 * s[key] - 0.05));
    }
    // 胸鳍前缘与后缘扭转量不同，末端保留少量弯曲。
    for (const [ray, factor] of [['A', 1], ['B', 0.55], ['C', -0.35]]) {
      fin('pec' + ray + '1' + suffix, Z, s => factor * (0.11 - 0.21 * s[key]));
      fin('pec' + ray + '2' + suffix, Y, s => side * factor * 0.12 * (1 - s[key]));
    }
    fin('pelv' + suffix, Z, s => -0.47 * (1 - s.pelvic));
    fin('pelvB' + suffix, Z, s => -0.16 * (1 - s.pelvic));
    fin('pelvT' + suffix, Y, s => side * (0.15 - 0.3 * s.pelvic));
  }
  for (let i = 1; i <= 13; i++) {
    fin('dor' + i, Z, s => (0.74 - 0.034 * i) * (1 - s.dorsal));
  }
  for (const [prefix, sign] of [['sd', 1], ['an', -1]]) {
    for (let i = 1; i <= 4; i++) fin(prefix + 'j' + i, Z, s => sign * 0.19 * (0.75 - s.median));
    fin(prefix + '2', Z, s => sign * 0.1 * (0.75 - s.median));
    fin(prefix + '3', Z, s => sign * 0.06 * (0.75 - s.median));
  }
  // 小离鳍读取各自附着节的水流，沿用模型原本的父骨分布。
  for (const [prefix, segments] of [['fu', [8, 9, 9, 10, 10, 10, 11, 11, 11]], ['fd', [9, 9, 10, 10, 11, 11, 11, 11]]]) {
    segments.forEach((k, i) => fin(prefix + (i + 1), Y, s => (0.6 + i * 0.05) * s.flow[k]));
  }

  return fish => {
    root.rotation.y = fish.th[0];
    root.position.set(fish.x - JOINT0 * fish.cos[0], root.position.y, -(fish.y - JOINT0 * fish.sin[0]));
    for (const { bone, rest, axes } of joints.values()) {
      bone.quaternion.copy(rest);
      for (const { local, angle } of axes) bone.quaternion.multiply(q.setFromAxisAngle(local, angle(fish)));
    }
  };
}
