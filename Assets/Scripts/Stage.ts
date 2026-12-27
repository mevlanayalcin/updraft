import {QuadPool} from "./Shapes";

const spriteMat = requireAsset("../Materials/Sprite.mat") as Material;
const lightMat = requireAsset("../Materials/Light.mat") as Material;
const font = requireAsset("../Fonts/Andika-Bold.ttf") as Font;

/** Text size units per centimetre of capital-letter height, measured in Preview. */
const SIZE_PER_CAP_CM = 47;

export type Rgb = [number, number, number];
export const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255) as Rgb;
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;

/** A child object on its parent's render layer. */
export function node(name: string, parent: SceneObject): SceneObject {
  const object = global.scene.createSceneObject(name);
  object.setParent(parent);
  object.layer = parent.layer;
  return object;
}

/** One textured, tintable layer. Order is the draw order, far to near. */
export class Layer {
  readonly object: SceneObject;
  readonly transform: Transform;
  private visual: RenderMeshVisual;
  private pass: Pass;
  private colour: Rgb;
  private opacity = 1;

  constructor(
    name: string,
    parent: SceneObject,
    private mesh: RenderMesh,
    texture: Texture,
    order: number,
    glow = false,
    colour: Rgb = [1, 1, 1]
  ) {
    this.object = node(name, parent);
    this.transform = this.object.getTransform();
    this.visual = this.object.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    this.visual.mesh = mesh;
    this.visual.mainMaterial = (glow ? lightMat : spriteMat).clone();
    this.visual.setRenderOrder(order);
    this.pass = this.visual.mainMaterial.mainPass;
    this.pass.baseTex = texture;
    this.colour = colour;
    this.apply();
  }

  tint(colour: Rgb): void {
    this.colour = colour;
    this.apply();
  }

  /** Opacity in 0..1. A fully transparent layer is switched off. */
  fade(opacity: number): void {
    const on = opacity > 0.004;
    if (this.object.enabled !== on) this.object.enabled = on;
    if (on && Math.abs(opacity - this.opacity) < 0.002) return;
    this.opacity = opacity;
    this.apply();
  }

  at(x: number, y: number, z: number): void {
    this.transform.setLocalPosition(new vec3(x, y, z));
  }

  scale(x: number, y = x, z = x): void {
    this.transform.setLocalScale(new vec3(x, y, z));
  }

  picture(mesh: RenderMesh, texture: Texture): void {
    if (this.mesh === mesh) return;
    this.mesh = this.visual.mesh = mesh;
    this.pass.baseTex = texture;
  }

  private apply(): void {
    this.pass.baseColor = new vec4(this.colour[0], this.colour[1], this.colour[2], this.opacity);
  }
}

/** A 4 x 4 sheet of light that loops, cross-fading from one cell to the next. */
export class Flipbook {
  static readonly CELLS = 16;
  private cards = [new QuadPool(1), new QuadPool(1)];
  private layers: Layer[];

  constructor(name: string, parent: SceneObject, sheet: Texture, order: number) {
    this.layers = this.cards.map((c, i) => new Layer(name + i, parent, c.mesh, sheet, order + i, true));
  }

  tint(colour: Rgb): void {
    this.layers.forEach((l) => l.tint(colour));
  }

  /** at runs from 0 to CELLS and may be fractional. foot is the middle of the bottom edge. */
  show(at: number, opacity: number, foot: vec3, right: vec3, up: vec3): void {
    const i = Math.floor(at),
      t = at - i;
    [1 - t, t].forEach((weight, k) => {
      const c = (i + k) % Flipbook.CELLS,
        col = c % 4,
        row = Math.floor(c / 4);
      this.cards[k].set(0, foot, right, up, col / 4, 1 - (row + 1) / 4, (col + 1) / 4, 1 - row / 4);
      this.cards[k].flush();
      this.layers[k].fade(opacity * weight);
    });
  }
}

/** A line of world-space text that turns to face the reader and fades. */
export class Label {
  readonly object: SceneObject;
  private text: Text;
  private shown = 0;
  private wanted = "";
  private place = vec3.zero();

  constructor(
    name: string,
    parent: SceneObject,
    capCm: number,
    private colour: Rgb,
    align: HorizontalAlignment = HorizontalAlignment.Center
  ) {
    this.object = node(name, parent);
    this.text = this.object.createComponent("Component.Text") as Text;
    this.text.font = font;
    this.text.size = Math.round(capCm * SIZE_PER_CAP_CM);
    this.text.horizontalAlignment = align;
    this.text.horizontalOverflow = HorizontalOverflow.Overflow;
    this.text.verticalOverflow = VerticalOverflow.Overflow;
    this.text.worldSpaceRect = Rect.create(0, 0, 0, 0);
    this.text.depthTest = false;
    this.text.setRenderOrder(90);
    this.text.text = "";
    this.paint();
  }

  get visible(): boolean {
    return this.shown > 0.05 && this.text.text !== "";
  }

  get value(): string {
    return this.wanted;
  }

  say(words: string): void {
    this.wanted = words;
  }

  /** Where the wanted words belong. Words that are still fading out stay where they were. */
  at(x: number, y: number, z: number): void {
    this.place = new vec3(x, y, z);
    if (this.wanted === this.text.text) this.object.getTransform().setLocalPosition(this.place);
  }

  /** Keeps words readable when they stand further away than usual. */
  size(times: number): void {
    this.object.getTransform().setLocalScale(new vec3(times, times, times));
  }

  update(dt: number, facing: quat): void {
    const same = this.wanted === this.text.text;
    const target = same && this.wanted !== "" ? 1 : 0;
    this.shown = Math.max(0, Math.min(1, this.shown + (target > this.shown ? dt / 0.22 : -dt / 0.14)));
    if (!same && (this.shown === 0 || this.sameKind(this.wanted, this.text.text))) {
      this.text.text = this.wanted;
      this.object.getTransform().setLocalPosition(this.place);
    }
    this.object.enabled = this.shown > 0;
    this.object.getTransform().setLocalRotation(facing);
    this.paint();
  }

  /** Changing digits should tick over in place instead of cross-fading. */
  private sameKind(a: string, b: string): boolean {
    return /^-?\d/.test(a) && /^-?\d/.test(b);
  }

  private paint(): void {
    this.text.textFill.color = new vec4(this.colour[0], this.colour[1], this.colour[2], this.shown);
  }
}
