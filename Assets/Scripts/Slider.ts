import {DropMeter, WATER} from "./Drop";
import {ball, Grip} from "./Grip";
import {card, hoop} from "./Shapes";
import {Layer, node} from "./Stage";
import {clamp} from "./WeatherModel";

const line = requireAsset("../Textures/RingLine.png") as Texture;
const arrows = requireAsset("../Textures/SlideHint.png") as Texture;

/** Radius of the table ring, how far the drop slides to either side, and how high it stands, in cm. */
const RADIUS = 14.6,
  REACH = 9.4,
  HEIGHT = 2.2;

/** Sets how damp the air is: a drop that slides along the near edge of the table ring and fills up towards the damp end. */
export class DampSlider {
  readonly grip: Grip;
  /** -1 for dry air, 1 for damp air. */
  damp = 0;
  /** True once the drop has been moved for the coming lift. */
  chosen = false;
  private root: SceneObject;
  private track: Layer;
  private hint: Layer;
  private drop: DropMeter;
  private ends: DropMeter[];
  private from = 0;
  private shown = 0;

  constructor(parent: SceneObject) {
    const end = Math.asin(REACH / RADIUS);
    this.root = node("DampSlider", parent);
    this.track = new Layer("DampTrack", this.root, hoop(RADIUS, 0.55, 40, -end, end), line, 13, true, WATER);
    this.track.at(0, 0.12, 0);
    this.ends = [-1, 1].map((side, i) => {
      const meter = new DropMeter(i ? "DampEnd" : "DryEnd", this.root, 1.8, 14 + 2 * i);
      meter.object.getTransform().setLocalPosition(new vec3(side * RADIUS * Math.sin(end + 0.17), 1.1, RADIUS * Math.cos(end + 0.17)));
      return meter;
    });
    this.hint = new Layer("SlideHint", this.root, card(7.2, 2.7), arrows, 63, false, WATER);
    this.drop = new DropMeter("DampDrop", this.root, 3.7, 64);
    this.grip = new Grip("DampGrip", this.root, ball(3.4));
  }

  /** The same from 0, dry, to 1, for things that fill up. */
  get level(): number {
    return (this.damp + 1) / 2;
  }

  /** How far the drop has been moved since it was last pinched. */
  get change(): number {
    return this.damp - this.from / REACH;
  }

  grab(): void {
    this.from = this.damp * REACH;
  }

  update(dt: number, on: boolean, facing: quat, clock: number): void {
    if (this.grip.held) {
      const along = this.root.getTransform().getInvertedWorldTransform().multiplyDirection(this.grip.moved).x;
      this.damp = clamp((this.from + along) / REACH, -1, 1);
    }
    this.grip.enabled = on || this.grip.busy;
    this.shown = clamp(this.shown + (on ? dt : -dt) / 0.3, 0, 1);
    const x = this.damp * REACH,
      at = new vec3(x, HEIGHT, Math.sqrt(RADIUS * RADIUS - x * x));
    this.grip.transform.setLocalPosition(at);
    this.track.fade(0.85 * this.shown);
    this.ends.forEach((meter, i) => {
      meter.object.getTransform().setLocalRotation(facing);
      meter.show(i, 0.6 * this.shown);
    });
    const drop = this.drop.object.getTransform(),
      size = 1 + 0.14 * this.grip.hover;
    drop.setLocalPosition(at);
    drop.setLocalRotation(facing);
    drop.setLocalScale(new vec3(size, size, size));
    this.drop.show(this.level, this.shown);
    this.hint.transform.setLocalPosition(at);
    this.hint.transform.setLocalRotation(facing);
    this.hint.scale(1 + 0.07 * Math.sin(clock * 4.2));
    this.hint.fade(this.chosen || this.grip.held ? 0 : 0.9 * this.shown);
  }
}
