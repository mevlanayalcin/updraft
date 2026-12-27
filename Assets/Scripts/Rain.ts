import {QuadPool, mat} from "./Shapes";
import {hex, Layer} from "./Stage";
import {clamp} from "./WeatherModel";

const streak = requireAsset("../Textures/RainStreak.png") as Texture;
const ripple = requireAsset("../Textures/Splash.png") as Texture;
const sheen = requireAsset("../Textures/WetSheen.png") as Texture;

const SHOWER_S = 4.6,
  DROPS_PER_CATCH = 12,
  RIPPLE_S = 0.36,
  RIPPLE_CELLS = 4;
const SPREAD_X = 9.6,
  SPREAD_Z = 6.8;

type Drop = {x: number; z: number; t: number; length: number; caught: boolean};
type Ripple = {x: number; z: number; age: number; reach: number};

/** Every drop leaves the cloud base, falls, and lands on the table or in the glass. None are decorative. */
export class Rain {
  onCatch: () => void = () => {};
  onLand: () => void = () => {};
  landed = 0;
  private streaks = new QuadPool(80);
  private ripples = new QuadPool(36);
  private drops: Drop[] = [];
  private rings: Ripple[] = [];
  private wet: Layer;
  private wetness = 0;
  private toCatch = 0;
  private sent = 0;
  private time = -1;

  constructor(
    parent: SceneObject,
    private mouth: {x: number; z: number; r: number}
  ) {
    this.wet = new Layer("WetTable", parent, mat(25, 19), sheen, 11, true);
    this.wet.at(0, 0.05, 0.4);
    new Layer("Ripples", parent, this.ripples.mesh, ripple, 12, true, hex("#D9F4FA"));
    new Layer("RainStreaks", parent, this.streaks.mesh, streak, 55, true, hex("#E2F6FD"));
    for (let i = 0; i < this.streaks.count; i++) this.streaks.hide(i);
    for (let i = 0; i < this.ripples.count; i++) this.ripples.hide(i);
  }

  get falling(): boolean {
    return this.time >= 0;
  }

  start(catches: number): void {
    this.toCatch = catches;
    this.sent = this.landed = 0;
    this.time = 0;
  }

  dry(): void {
    this.time = -1;
    this.drops = [];
    this.toCatch = 0;
  }

  update(dt: number, baseCm: number, surfaceCm: number, facing: quat): void {
    const total = this.toCatch * DROPS_PER_CATCH;
    if (this.falling) {
      this.time += dt;
      const due = Math.min(total, Math.floor(total * clamp(this.time / SHOWER_S, 0, 1) ** 1.12));
      for (; this.sent < due; this.sent++) this.release(this.sent % DROPS_PER_CATCH === 4, Math.random() * dt);
      if (this.sent >= total && this.drops.length === 0) this.time = -1;
    }
    const side = facing.multiplyVec3(vec3.right());
    this.drops = this.drops.filter((d) => {
      d.t += dt;
      if (this.height(d, baseCm) > (d.caught ? surfaceCm : 0)) return true;
      this.land(d);
      return false;
    });
    for (let i = 0; i < this.streaks.count; i++) {
      const d = this.drops[i];
      if (!d) {
        this.streaks.hide(i);
        continue;
      }
      const foot = this.height(d, baseCm);
      this.streaks.set(i, new vec3(d.x, foot, d.z), side.uniformScale(0.44), new vec3(0, Math.min(d.length, baseCm - foot), 0));
    }
    this.streaks.flush();
    this.rings = this.rings.filter((r) => (r.age += dt) < RIPPLE_S);
    for (let i = 0; i < this.ripples.count; i++) {
      const r = this.rings[i];
      if (!r) {
        this.ripples.hide(i);
        continue;
      }
      const k = r.age / RIPPLE_S,
        size = 2 * (0.12 + (r.reach - 0.12) * (1 - (1 - k) ** 2)),
        cell = Math.min(RIPPLE_CELLS - 1, Math.floor(k * RIPPLE_CELLS));
      this.ripples.set(
        i,
        new vec3(r.x, 0.06, r.z + size / 2),
        new vec3(size, 0, 0),
        new vec3(0, 0, -size),
        cell / RIPPLE_CELLS,
        0,
        (cell + 1) / RIPPLE_CELLS,
        1
      );
    }
    this.ripples.flush();
    const soaked = this.toCatch === 0 ? 0 : clamp(this.landed / 200, 0, 1);
    this.wetness += clamp(soaked - this.wetness, -1.6 * dt, 0.6 * dt);
    this.wet.fade(0.9 * this.wetness);
  }

  private height(d: Drop, baseCm: number): number {
    return baseCm - 0.2 - 20 * d.t - 30 * d.t * d.t;
  }

  private release(caught: boolean, head: number): void {
    let x = 0,
      z = 0;
    do {
      const a = Math.random() * Math.PI * 2,
        r = Math.sqrt(Math.random());
      x = caught ? this.mouth.x + Math.cos(a) * r * (this.mouth.r - 0.35) : Math.cos(a) * r * SPREAD_X;
      z = caught ? this.mouth.z + Math.sin(a) * r * (this.mouth.r - 0.35) : Math.sin(a) * r * SPREAD_Z;
    } while (!caught && Math.hypot(x - this.mouth.x, z - this.mouth.z) < this.mouth.r + 0.3);
    if (this.drops.length < this.streaks.count) this.drops.push({x, z, t: head, length: 1.7 + Math.random() * 1.5, caught});
  }

  private land(d: Drop): void {
    if (d.caught) return this.onCatch();
    this.landed++;
    this.rings.push({x: d.x, z: d.z, age: 0, reach: 0.9 + Math.random() * 0.7});
    if (this.rings.length > this.ripples.count) this.rings.shift();
    this.onLand();
  }
}
