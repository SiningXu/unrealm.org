// 太平洋蓝鳍金枪鱼的等效鳍部控制。角度和力臂为这个 2 m 模型调校，
// 不是活体测量值。正转向为左；输出的力矩作用于相邻两节，单位 N·m。
const unit = x => Math.max(0, Math.min(1, x));
const approach = (x, target, dt, tau) => x + (target - x) * (1 - Math.exp(-dt / tau));

export class FinControl {
  constructor() {
    this.left = this.right = this.pelvic = this.dorsal = this.median = 0;
    this.tendonL = this.tendonR = this.fan = this.cup = 0;
    this.flow = new Float64Array(12);
  }

  step(dt, speed, drive, turn, act, tailAngle) {
    const bend = unit(Math.abs(turn)), cruise = unit(speed / 2.4) * unit(drive);
    // 胸鳍各自收展。转向时两侧阻力不同，滑行低速时两侧都展开。
    const open = 0.7 - 0.58 * cruise + 0.27 * bend;
    this.left = approach(this.left, unit(open + 0.31 * turn), dt, 0.11);
    this.right = approach(this.right, unit(open - 0.31 * turn), dt, 0.11);
    this.pelvic = approach(this.pelvic, unit(0.6 - 0.5 * cruise + 0.25 * bend), dt, 0.15);
    this.dorsal = approach(this.dorsal, unit(0.72 - 0.65 * cruise + 0.5 * bend), dt, 0.16);
    // 第二背鳍和臀鳍共用一个有充放延迟的展开量，近似肌肉与液压协同。
    const pressure = unit(0.17 + 0.8 * bend + 0.12 * (1 - cruise));
    this.median = approach(this.median, pressure, dt, pressure > this.median ? 0.08 : 0.22);

    // 以后段三对肌节的激活估计两侧尾腱张力。保留脊柱原有局部力矩，
    // 另用这条等效传力路径驱动尾柄、尾鳍，未假定全部力量走同一根腱。
    this.tendonL = 0.2 * act[16] + 0.35 * act[18] + 0.45 * act[20];
    this.tendonR = 0.2 * act[17] + 0.35 * act[19] + 0.45 * act[21];
    const load = this.tendonL + this.tendonR;
    this.fan = approach(this.fan, unit(0.23 + 0.48 * load + 0.26 * bend), dt, 0.07);
    this.cup = approach(this.cup, 0.13 * Math.tanh(2.5 * tailAngle), dt, 0.035);
  }

  torque(joint) {
    // 左侧收缩使后节相对前节负转。100 N 等效满载，力臂分别为 16、4 mm。
    const arm = joint === 11 ? 0.016 : joint === 12 ? 0.004 : 0;
    return (this.tendonR - this.tendonL) * 100 * arm;
  }

  // 在身体各段的受力点读局部横流。小离鳍以有限响应速度偏转。
  senseFlow(k, vt, vn, dt) {
    if (k < 8 || k > 11) return;
    const target = 0.32 * Math.atan2(vn, 0.6 + Math.abs(vt));
    this.flow[k] = approach(this.flow[k], target, dt, 0.045);
  }

  // 各鳍收展产生的等效侧投影面积（m²）。按附着处分摊到身体各段。
  sideArea(k) {
    if (k === 1) return 0.002 * this.pelvic;
    if (k >= 2 && k <= 4) return 0.002 * this.dorsal;
    if (k >= 6 && k <= 8) return 0.003 * this.median;
    return 0;
  }
}
