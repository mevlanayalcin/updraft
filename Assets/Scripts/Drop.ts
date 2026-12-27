import {card, QuadPool} from "./Shapes";
import {hex, Layer, node} from "./Stage";

const outline = requireAsset("../Textures/DropLine.png") as Texture;
const filling = requireAsset("../Textures/DropFill.png") as Texture;

export const WATER = hex("#8FE3F5");

/** How far up the picture the inside of the drop begins and ends. */
const EMPTY = 0.11,
  FULL = 0.8;

/** A drop that fills up to show how damp the air is. */
export class DropMeter {
  readonly object: SceneObject;
  private inside = new QuadPool(1);
  private layers: Layer[];
  private drawn = -1;

  constructor(
    name: string,
    parent: SceneObject,
    private size: number,
    order: number
  ) {
    this.object = node(name, parent);
    this.layers = [
      new Layer(name + "Line", this.object, card(size, size), outline, order, false, WATER),
      new Layer(name + "Fill", this.object, this.inside.mesh, filling, order + 1, false, WATER)
    ];
  }

  /** damp runs from 0, dry, to 1. */
  show(damp: number, opacity: number): void {
    if (Math.abs(damp - this.drawn) > 0.002) {
      const top = EMPTY + (FULL - EMPTY) * damp;
      this.inside.set(0, new vec3(0, -this.size / 2, 0.02), new vec3(this.size, 0, 0), new vec3(0, this.size * top, 0), 0, 0, 1, top);
      this.inside.flush();
      this.drawn = damp;
    }
    this.layers.forEach((l) => l.fade(opacity));
  }
}
