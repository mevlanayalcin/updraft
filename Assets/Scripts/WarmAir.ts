import {WATER} from "./Drop";
import {card, QuadPool} from "./Shapes";
import {Flipbook, hex, Layer, mix, node, Rgb} from "./Stage";
import {clamp, smooth} from "./WeatherModel";

const body = requireAsset("../Textures/AirBody.png") as Texture;
const halo = requireAsset("../Textures/AirHalo.png") as Texture;
const flow = requireAsset("../Textures/AirFlow.png") as Texture;
const speck = requireAsset("../Textures/Speck.png") as Texture;

/** Seconds for the warm currents inside to climb by one wave. Cooler air turns over more slowly. */
const TURNOVER_S = 1.7;
const SPECKS_DRY = 5,
  SPECKS_DAMP = 34;

type Look = {body: Rgb; light: Rgb};
const WARM: Look = {body: hex("#FFA63A"), light: hex("#FFD98A")};
const MILD: Look = {body: hex("#F6D8A2"), light: hex("#FFF0CC")};
const COOL: Look = {body: hex("#A9D3E6"), light: hex("#E3F4F6")};

/** All but celsius and height run from 0 to 1. */
export type AirState = {
  celsius: number;
  /** cm above the table */
  height: number;
  climb: number;
  damp: number;
  /** how much of it has turned to cloud */
  condensed: number;
  grown: number;
  hover: number;
  squeeze: number;
};

/** A pocket of air that swells as it climbs, shows its temperature by colour and the water it carries as specks. */
export class WarmAir {
  readonly object: SceneObject;
  radius = 3;
  private halo: Layer;
  private body: Layer;
  private flow: Flipbook;
  private specks = new QuadPool(SPECKS_DAMP);
  private water: Layer;
  private turned = 0;

  constructor(parent: SceneObject) {
    this.object = node("WarmAir", parent);
    this.halo = new Layer("AirHalo", this.object, card(2, 2), halo, 40, true);
    this.body = new Layer("AirBody", this.object, card(2, 2), body, 41);
    this.flow = new Flipbook("AirFlow", this.object, flow, 42);
    this.water = new Layer("AirWater", this.object, this.specks.mesh, speck, 44, true, WATER);
  }

  update(dt: number, s: AirState, facing: quat, clock: number): void {
    const look = s.celsius > 14 ? blend(MILD, WARM, (s.celsius - 14) / 10) : blend(COOL, MILD, (s.celsius - 5) / 9);
    const breath = 1 + 0.015 * Math.sin(clock * 1.75);
    this.radius = (3 + 1.5 * s.climb ** 0.8) * s.grown;
    const r = Math.max(0.001, this.radius * breath * (1 + 0.05 * s.hover) * (1 - 0.06 * s.squeeze));
    const tr = this.object.getTransform();
    tr.setLocalPosition(new vec3(0, s.height + 0.13 * Math.sin(clock * 1.75 + 0.6) * (1 - s.squeeze), 0));
    tr.setLocalRotation(facing);
    this.object.enabled = s.grown > 0.01 && s.condensed < 0.995;
    this.halo.scale(r * 2.3);
    this.halo.tint(look.body);
    this.halo.fade((0.6 + 0.5 * s.hover) * (1 - smooth(0, 0.55, s.condensed)));
    this.body.scale(r * 1.16);
    this.body.tint(mix(look.body, look.light, 0.25 + 0.35 * s.hover));
    this.body.fade(1 - smooth(0.12, 0.95, s.condensed));
    const clear = 1 - smooth(0, 0.35, s.condensed);
    this.turned = (this.turned + ((dt / TURNOVER_S) * Flipbook.CELLS * (s.celsius + 10)) / 34) % Flipbook.CELLS;
    this.flow.tint(look.light);
    this.flow.show(this.turned, 0.85 * clear, new vec3(0, -r * 1.12, 0.05), new vec3(r * 2.24, 0, 0), new vec3(0, r * 2.24, 0));
    this.drift(r, SPECKS_DRY + (SPECKS_DAMP - SPECKS_DRY) * s.damp, clock);
    this.water.fade(clear);
  }

  /** The specks climb with the currents and wander around the middle as they go. */
  private drift(r: number, count: number, clock: number): void {
    for (let i = 0; i < SPECKS_DAMP; i++) {
      const out = 0.12 + 0.62 * part(i * 0.618),
        turn = i * 2.4 + clock * (0.25 + 0.3 * part(i * 0.37)),
        t = part(i * 0.73 + clock * (0.1 + 0.08 * part(i * 0.29)));
      const size = 0.62 * Math.sin(Math.PI * t) * clamp(count - i, 0, 1),
        up = (1.7 * t - 0.85) * r * Math.sqrt(1 - out * out);
      this.specks.set(
        i,
        new vec3(Math.sin(turn) * out * r, up - size / 2, Math.cos(turn) * out * r),
        new vec3(size, 0, 0),
        new vec3(0, size, 0)
      );
    }
    this.specks.flush();
  }
}

const part = (v: number) => v - Math.floor(v);
const blend = (a: Look, b: Look, t: number): Look => ({
  body: mix(a.body, b.body, clamp(t, 0, 1)),
  light: mix(a.light, b.light, clamp(t, 0, 1))
});
