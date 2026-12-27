import {GROW_RELIEF, RELIEF_CM, RELIEF_GRID, WALK_RELIEF} from "./CloudRelief";
import {relief} from "./Shapes";
import {Layer, node} from "./Stage";
import {clamp, smooth} from "./WeatherModel";

const growing = requireAsset("../Textures/CloudGrow.png") as Texture;
const around = requireAsset("../Textures/CloudWalk.png") as Texture;

const CELL_W = 28,
  CELL_H = 27,
  CELL_FLOOR = 1.2,
  SUMMIT = 24.6,
  STEPS = 16;
const FIRST_WISP_S = 0.2,
  GROWN_S = 2;

/** Sixteen baked pictures of the cloud. Each is pushed into relief, so it has real depth and lines up with its neighbours. */
class Views {
  private cards: RenderMesh[] = [];

  constructor(
    readonly sheet: Texture,
    private depths: string
  ) {}

  card(i: number): RenderMesh {
    if (!this.cards[i]) {
      const n = RELIEF_GRID * RELIEF_GRID,
        heights: number[] = [];
      for (let k = 0; k < n; k++) heights.push((this.depths.charCodeAt(i * n + k) - 63) * RELIEF_CM);
      this.cards[i] = relief(CELL_W, CELL_H, CELL_FLOOR, heights, (i % 4) / 4, 1 - (Math.floor(i / 4) + 1) / 4, 1 / 4);
    }
    return this.cards[i];
  }
}

/**
 * A baked volumetric cumulus. Sixteen growth steps follow the lift, then sixteen views of the
 * finished cloud take over so it holds together as you walk around the table.
 */
export class Cloud {
  readonly object: SceneObject;
  private growth = new Views(growing, GROW_RELIEF);
  private walk = new Views(around, WALK_RELIEF);
  private layers: Layer[];
  private grown = 0;
  private front = 0;
  private dissolve = 0;

  constructor(parent: SceneObject) {
    this.object = node("Cloud", parent);
    this.layers = [0, 1].map((i) => new Layer("CloudCard" + i, this.object, this.growth.card(i), growing, 60 + i));
  }

  /** 0 with no cloud, 1 once it is fully grown. */
  get size(): number {
    return clamp(this.grown / GROWN_S, 0, 1);
  }

  scatter(): void {
    this.dissolve = Math.max(this.dissolve, 0.001);
  }

  /** progress is how far the air has climbed from the ring to the top, or -1 while it is below the ring. */
  update(dt: number, progress: number, baseCm: number, topCm: number, yaw: number, clock: number): void {
    if (this.dissolve > 0) {
      this.dissolve += dt / 0.4;
      if (this.dissolve >= 1) this.grown = this.dissolve = 0;
    } else {
      const target = progress < 0 ? 0 : FIRST_WISP_S + (GROWN_S - FIRST_WISP_S) * progress;
      this.grown += clamp(target - this.grown, -1.8 * dt, dt);
    }
    if (this.grown <= 0.001) {
      this.layers.forEach((l) => l.fade(0));
      return;
    }
    const step = clamp((this.grown - FIRST_WISP_S) / (GROWN_S - FIRST_WISP_S), 0, 1) * (STEPS - 1);
    const walking = step > STEPS - 1.02;
    if (!walking) this.front = yaw;
    const turn = (((((yaw - this.front) / (Math.PI * 2)) * STEPS) % STEPS) + STEPS) % STEPS;
    const at = walking ? turn : step,
      i = Math.floor(at),
      t = at - i,
      views = walking ? this.walk : this.growth;
    const fade = smooth(0, FIRST_WISP_S, this.grown) * (1 - this.dissolve);
    const stretch = (topCm - baseCm) / SUMMIT,
      breath = 1 + 0.006 * Math.sin(clock * 1.1);
    /* Two solid cards overlap half way instead of sharing the weight, or the room would shine through. */
    [Math.min(1, 2 - 2 * t), Math.min(1, 2 * t)].forEach((weight, k) => {
      const card = this.layers[k];
      card.picture(views.card(walking ? (i + k) % STEPS : Math.min(i + k, STEPS - 1)), views.sheet);
      card.transform.setLocalRotation(quat.angleAxis(walking ? ((i + k - turn) * Math.PI * 2) / STEPS : 0, vec3.up()));
      card.scale(breath, stretch, breath);
      card.fade(fade * weight);
    });
    const tr = this.object.getTransform();
    tr.setLocalPosition(new vec3(0.12 * Math.sin(clock * 0.7), baseCm + 1.4 * this.dissolve, 0));
    tr.setLocalRotation(quat.angleAxis(yaw, vec3.up()));
  }
}
