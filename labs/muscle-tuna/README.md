# 肌肉驱动的金枪鱼

按 Unrealm 的 `bluefin-tuna-v3-lod2.glb` 做的一条鱼。外皮、贴图、骨架都没改，只是不再播放动画片段：大脑给信号，脊髓变成节奏，22 条肌肉拉动脊柱，身体推水前进。

## 先看效果

在仓库根目录运行（three 用仓库已有的 0.180.0）：

```sh
npm ci
node labs/muscle-tuna/fetch-model.mjs   # 从 unrealm-assets 取模型并核对 SHA-256
npx serve .                             # 打开 /labs/muscle-tuna/
```

上面（宽屏是左边）是原来的动画，下面（右边）是肌肉驱动的版本。

## 接到自己的 three.js 场景

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MuscleFish, brain } from './creature.js';
import { bindBones } from './bind.js';

const { scene: tuna } = await new GLTFLoader().loadAsync('bluefin-tuna-v3-lod2.glb');
const apply = bindBones(tuna);            // 要在播放任何动画之前调用
const fish = new MuscleFish();
let signal = { drive: 1, turn: 0 }, acc = 0, think = 0;

function update(dt, prey) {               // 每帧调用；prey = { x, y }
  acc += Math.min(dt, 0.05);
  while (acc >= 0.002) {                  // 物理固定 2 毫秒一步
    if ((think -= 0.002) <= 0) { think = 0.05; signal = brain(fish, prey); }
    fish.step(0.002, signal.drive, signal.turn);
    acc -= 0.002;
  }
  apply(fish);
}
```

- 坐标：`fish.x` 对应 three 的 x，`fish.y` 对应 −z，单位米。高度由你设 `tuna.position.y`。
- 不想用自带的大脑，直接传两个数就行：`drive`（0 到 1，快慢）和 `turn`（−1 到 1，左为正）。
- `fish.poke(节, 方向)` 推它一下，方向 1 往左，−1 往右。

## 文件

| 文件 | 内容 |
| --- | --- |
| `creature.js` | 骨骼、肌肉、脊髓、大脑、水。不依赖任何库 |
| `bind.js` | 把关节角度交给模型里的同名骨头 |
| `skeleton.js` | 示意的椎骨、肋骨和头骨，只为了好看 |
| `puppet.js`、`main.js`、`index.html` | 对比页：原动画的播放程序、画面、按钮 |
| `fetch-model.mjs` | 取回模型；模型文件不进这个仓库 |

## 换进网站之前还缺什么

1. **只会在水平面里游**，不会上浮、下潜、侧滚。
2. **只做了这一种鱼。** 换鱼种要重新量 `BODY`（每节的位置、长度、半高、半宽），再调 `TUNED`；`test/measure.mjs` 会算出速度和每个关节的摆幅，方便对着原动画调。靠身体和尾巴游的鱼可以照这个办法做，鳐、海马、水母、螃蟹不行。
3. **没有冲刺、滑行、张嘴、眨眼**，鳍也不会动。
4. **大鱼群**不必每条都算，远处的继续播动画更划算。

## 哪些数字是真的

- 量自模型：关节位置、每节长度、体形、尾鳍面积。
- 调出来的：肌肉力量、关节硬度、水的系数。目标是直游时的摆幅接近 `CruiseFast`，不是真实金枪鱼的测量值。

## 测过什么

- 和 MuJoCo 4.2 对比（`npm i --no-save @mujoco/mujoco@4.2.0`，再运行 `node labs/muscle-tuna/test/crosscheck.mjs`）：同样的骨骼、肌肉、神经信号和水，游 6 秒，位置最多差 11.4 毫米。对比时关掉了大角度变硬的那一项，因为 MuJoCo 的关节弹簧是线性的。
- 追猎物（`node labs/muscle-tuna/test/hunt.mjs`）：两组随机位置，各 8 个全抓到；关掉大脑，80 秒一个都抓不到。
- 直游：每秒 1.14 个体长，尾鳍摆幅 0.16 个体长（`CruiseFast` 是 0.17）。

## 顺便发现

`TurnLeft` 片段里，尾巴平均偏在鱼的右边 0.109 米，头朝左 2°；`TurnRight` 相反（偏左 0.114 米）。鱼稳定左转时身体一般朝左弯，尾巴也偏左，所以这两段可能标反了。如果是有意的，忽略这条。

## 许可

模型：Pacific bluefin tuna v3，Unrealm，CC BY-NC 4.0。three.js r180：MIT。
