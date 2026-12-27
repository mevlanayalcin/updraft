import {DropMeter} from "./Drop";
import {card, mat, QuadPool} from "./Shapes";
import {Layer, node} from "./Stage";
import {clamp, follow, smooth, waterLevel, WATER_FLOOR_CM} from "./WeatherModel";

const tex = {
  wall: requireAsset("../Textures/GlassWall.png") as Texture,
  rim: requireAsset("../Textures/GlassRim.png") as Texture,
  water: requireAsset("../Textures/Water.png") as Texture,
  top: requireAsset("../Textures/WaterTop.png") as Texture
};
const HEIGHT = 6.7,
  FOOT_R = 1.77,
  MOUTH_R = 2.3;
const radiusAt = (y: number) => FOOT_R + ((MOUTH_R - FOOT_R) * y) / HEIGHT;

/** In the rain, then beside the ring for the last two runs. */
const PLACES = [new vec3(6.7, 0, 1.8), new vec3(18.9, 0, 0.6), new vec3(25, 0, -1.8)];
export const MOUTH = {x: PLACES[0].x, z: PLACES[0].z, r: MOUTH_R};

/** An ordinary drinking glass that catches the rain. Then it moves aside, still full, so the next one can be held against it. */
export class Glass {
  /** Drops caught so far, and how damp the air was that they fell from, 0..1. */
  drops = 0;
  damp = 0;
  private level = WATER_FLOOR_CM;
  private drawn = 0;
  private wobble = 0;
  private grown = 0;
  private spot = PLACES[0];
  private root: SceneObject;
  private upright: SceneObject;
  private body = new QuadPool(1);
  private water: Layer;
  private top: Layer;
  private meter: DropMeter;

  constructor(parent: SceneObject, name: string) {
    this.root = node(name, parent);
    this.upright = node(name + "Upright", this.root);
    new Layer("GlassFoot", this.root, mat(3.75, 3.75), tex.rim, 20).at(0, 0.05, 0);
    this.water = new Layer("GlassWater", this.upright, this.body.mesh, tex.water, 24);
    this.top = new Layer("GlassWaterTop", this.root, mat(2, 2), tex.top, 25);
    new Layer("GlassWall", this.upright, card(5, HEIGHT, 0), tex.wall, 27);
    new Layer("GlassRim", this.root, mat(4.87, 4.87), tex.rim, 28).at(0, HEIGHT, 0);
    this.meter = new DropMeter("GlassDamp", this.upright, 2.1, 30);
    this.meter.object.getTransform().setLocalPosition(new vec3(0, HEIGHT + 2, 0));
  }

  /** Water height the drops add up to, in cm. */
  get height(): number {
    return waterLevel(this.drops);
  }

  /** Where the water stands right now, in cm. */
  get surface(): number {
    return this.level;
  }

  catchDrop(): void {
    this.drops++;
    this.wobble = 1;
  }

  /** Back into the rain, empty. */
  renew(): void {
    this.drops = this.grown = 0;
    this.level = WATER_FLOOR_CM;
    this.spot = PLACES[0];
  }

  /** place is 0 in the rain and 1 or 2 beside the ring. labelled shows how damp its air was. */
  update(dt: number, place: number, wanted: boolean, labelled: boolean, facing: quat, clock: number): void {
    this.grown = clamp(this.grown + (wanted ? dt : -dt) / 0.42, 0, 1);
    this.root.enabled = this.grown > 0;
    if (!this.root.enabled) return;
    this.spot = vec3.lerp(this.spot, PLACES[Math.min(place, PLACES.length - 1)], 1 - Math.exp(-dt / 0.16));
    const grow = smooth(0, 1, this.grown),
      wide = 0.8 + 0.2 * grow,
      tr = this.root.getTransform();
    tr.setLocalPosition(this.spot);
    tr.setLocalScale(new vec3(wide, grow, wide));
    this.upright.getTransform().setLocalRotation(facing);
    this.meter.show(this.damp, labelled ? 1 : 0);
    this.level = follow(this.level, this.height, dt, 0.1);
    this.wobble = Math.max(0, this.wobble - dt / 0.35);
    this.draw(this.level + 0.05 * this.wobble * Math.sin(clock * 38));
  }

  private draw(y: number): void {
    if (Math.abs(y - this.drawn) < 0.001) return;
    this.drawn = y;
    const wet = smooth(WATER_FLOOR_CM + 0.02, WATER_FLOOR_CM + 0.2, y),
      r0 = radiusAt(0.45) - 0.08,
      r1 = radiusAt(y) - 0.08;
    this.body.set(0, new vec3(0, 0.45, 0), new vec3(r0 + r1, 0, 0), new vec3(0, y - 0.45, 0));
    this.body.flush();
    this.water.fade(wet);
    this.top.at(0, y, 0);
    this.top.scale(r1);
    this.top.fade(wet);
  }
}
