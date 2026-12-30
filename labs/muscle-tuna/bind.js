// 把物理算出的关节角度交给模型里的同名骨头。模型文件不用改，外皮和贴图照旧。
import { Quaternion, Vector3 } from 'three';
import { BODY } from './creature.js';

const UP = new Vector3(0, 1, 0), JOINT0 = BODY[0][1], TAIL = ['cauD', 'cauM', 'cauU'];

// root：GLTFLoader 载入的 bluefin-tuna 场景，要在播放任何动画之前调用。返回一个函数，每帧传入 fish 即可。
export function bindBones(root) {
  root.updateMatrixWorld(true);
  const q = new Quaternion(), joints = [];
  BODY.slice(1).forEach(([name], j) => {
    for (const n of name === 'cauM' ? TAIL : [name]) {
      const bone = root.getObjectByName(n);
      if (!bone) throw new Error('模型里没有这根骨头：' + n);
      joints.push({ bone, j, rest: bone.quaternion.clone(), up: UP.clone().applyQuaternion(bone.getWorldQuaternion(new Quaternion()).invert()) });
    }
  });
  return fish => {
    root.rotation.y = fish.th[0];
    root.position.set(fish.x - JOINT0 * fish.cos[0], root.position.y, -(fish.y - JOINT0 * fish.sin[0]));
    for (const { bone, j, rest, up } of joints) bone.quaternion.copy(rest).multiply(q.setFromAxisAngle(up, fish.th[j + 1] - fish.th[j]));
  };
}
