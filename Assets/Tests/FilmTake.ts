import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import {IK} from "InteractionKit.lspkg/IK";
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig";
import {LensMessageBroker} from "Leaf.lspkg/Utils/common/MessagingSystem/LensMessageBroker";
import {BaseMessage} from "Leaf.lspkg/Utils/common/MessagingSystem/MessageTypes/BaseMessage";
import {QuadPool} from "../Scripts/Shapes";
import {Layer} from "../Scripts/Stage";
import {heightOf} from "../Scripts/WeatherModel";
import {SLIDE_CM, UpdraftScenario} from "./UpdraftScenario";

const white = requireAsset("../Textures/White.png") as Texture;
const BITS = 13;
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

type Shot = {eye: vec3; aim: vec3};
type CameraMessage = BaseMessage & {pose: number[]};

/**
 * Not a test: the scripted take behind the demo video. It plays the lens through InteractionKit with LEAF's
 * simulated hand, one thirtieth of a second per rendered frame, and moves the Preview camera in step.
 * A small frame counter at the bottom edge lets the recorder drop repeated frames; it is cropped out of the video.
 */
@component
export class FilmTake extends UpdraftScenario {
  protected step = 1 / 30;
  /** 1 for the real take. 3 rehearses it with a third of the frames. */
  private pace = 1;
  private frame = 0;
  private table = new vec3(0, 0, 0);
  private shot!: Shot;
  private move: {from: Shot; to: Shot; frames: number; at: number} | null = null;
  private asked: Shot | null = null;
  private counter = new QuadPool(2 * BITS + 2);
  private counterLayer!: Layer;
  private editor!: LensMessageBroker<BaseMessage, CameraMessage>;

  async run(config?: ScenarioConfig): Promise<void> {
    const at = (config?.getOrThrow("table") ?? "0,-144.4,-289").split(",").map(Number);
    this.table = new vec3(at[0], at[1], at[2]);
    this.pace = Number(config?.get("pace") ?? 1);
    this.step = this.pace / 30;
    await this.open();
    this.dressHand();
    this.buildCounter();
    this.editor = new LensMessageBroker(this.createEvent("MessageEvent"));
    this.lens.sounds.onCue = (cue, volume) => print("CUE " + this.frame + " " + cue + " " + volume.toFixed(3));
    this.shot = this.view(-10, 205, 96, 6);
    this.createEvent("LateUpdateEvent").bind(() => this.direct());
    await this.play(config?.get("part") ?? "all");
    print("CUT " + this.frame);
  }

  private async play(part: string): Promise<void> {
    const bench = this.view(-23, 98, 37, 17.2, -4);
    await this.frames(12);
    void this.glide(this.view(-23, 100, 48, 0), 58);
    await this.frames(66);
    const ring = await this.find("TableGrip");
    this.mark("reach");
    await this.hand.approach(ring, 560);
    await this.hand.grab(ring);
    print("FOUND " + this.lens.reading.table.toString());
    await this.hand.carry(this.table.sub(this.lens.reading.table), this.paced(14));
    this.mark("placed");
    await this.hand.letGo();
    print("SET DOWN " + this.lens.reading.table.toString());
    void this.hand.withdraw();
    void this.glide(this.view(-23, 98, 37, 17.5), 60);
    await this.find("AirGrip");
    await this.frames(58);

    this.mark("lift");
    await this.lift(1010, 84, false);
    this.mark("wisp");
    await this.frames(44);
    await this.hand.carry(new vec3(0, heightOf(2560) - heightOf(this.lens.reading.altitude), 0), this.paced(84));
    await this.hand.letGo();
    void this.hand.withdraw();
    await this.until("rain", () => this.lens.reading.stage === "raining");
    this.mark("rain");
    void this.glide(this.view(9, 98, 32, 17.7), 150);
    await this.until("the last drop", () => this.lens.reading.stage === "done");
    this.mark("done");
    void this.glide(this.view(-16, 104, 39, 19.8, -2), 50);
    await this.frames(66);
    if (part === "first") return;

    this.mark("again");
    void this.glide(bench, 60);
    await this.tap("AgainGrip");
    await this.frames(46);
    this.mark("damper");
    await this.slide(1, 44);
    await this.frames(26);
    await this.compare(2);
    void this.glide(this.view(-19, 104, 39, 19.8, -4), 50);
    await this.frames(70);

    this.mark("again2");
    void this.glide(bench, 60);
    await this.tap("AgainGrip");
    await this.frames(30);
    await this.slide(0, 30);
    await this.frames(20);
    await this.compare(3);
    await this.frames(20);

    await this.tap("AgainGrip");
    await this.frames(48);
    this.mark("drier");
    await this.slide(-1, 50);
    await this.frames(26);
    await this.compare(4);
    void this.glide(this.view(-19, 78, 22, 5, -9), 64);
    await this.frames(170);

    this.mark("again4");
    void this.glide(this.view(-27, 98, 28, 17.4, -5), 60);
    await this.tap("AgainGrip");
    await this.frames(30);
    await this.slide(1, 40);
    await this.lift(2560, 60);
    void this.hand.withdraw();
    await this.until("rain", () => this.lens.reading.stage === "raining");
    this.mark("rain5");
    void this.glide(this.view(-3, 98, 28, 17.4, -5), 190);
    await this.until("the last drop", () => this.lens.reading.stage === "done");
    this.mark("done5");
    await this.frames(60);
  }

  /** The same lift from the same spot every time, so the runs can be shown side by side. */
  private async compare(run: number): Promise<void> {
    this.mark("lift" + run);
    await this.lift(2560, 74);
    void this.hand.withdraw();
    await this.until("rain", () => this.lens.reading.stage === "raining");
    this.mark("rain" + run);
    await this.until("the last drop", () => this.lens.reading.stage === "done");
    this.mark("done" + run);
  }

  protected frames(n: number): Promise<void> {
    return super.frames(this.paced(n));
  }

  private paced(frames: number): number {
    return Math.max(1, Math.round(frames / this.pace));
  }

  /** LEAF's hand is glossy white with a blue edge and outshines the lens. In the video it is matt and skin-toned, like the hand it stands for. */
  private dressHand(): void {
    const mesh = IK.HandInputData.getHand("right").getHandVisuals()!.handMeshFull!;
    mesh.mainMaterial = mesh.mainMaterial.clone();
    const pass = mesh.mainMaterial.mainPass as unknown as Record<string, vec4 | number>;
    pass.Port_Value_N014 = new vec4(0.45, 0.305, 0.23, 1);
    pass.Port_Value_N008 = new vec4(1, 0.72, 0.5, 1);
    pass.Port_Intensity_N007 = 0.45;
    pass.Port_Exponent_N007 = 2;
    pass.Port_Roughness_N006 = 0.85;
  }

  private async lift(altitude: number, frames: number, release = true): Promise<void> {
    const air = await this.find("AirGrip");
    this.hand.holdBy(new vec3(0.66, -0.12, -0.34));
    await this.hand.approach(air, 560);
    await this.hand.grab(air);
    await this.hand.carry(new vec3(0, heightOf(altitude) - heightOf(this.lens.reading.altitude), 0), this.paced(frames));
    if (release) await this.hand.letGo();
  }

  private async slide(damp: number, frames: number): Promise<void> {
    const grip = await this.find("DampGrip");
    this.hand.holdBy(new vec3(0.5, -0.1, 0.2));
    await this.hand.approach(grip, 560);
    await this.hand.grab(grip);
    await this.hand.carry(grip.getTransform().right.uniformScale((damp - this.lens.reading.damp) * SLIDE_CM), this.paced(frames));
    await this.hand.letGo();
    void this.hand.withdraw();
  }

  private async tap(name: string): Promise<void> {
    const grip = await this.find(name);
    this.hand.holdBy(new vec3(0.4, 0, 0));
    await this.hand.approach(grip, 560);
    await this.hand.press(grip);
    void this.hand.withdraw();
  }

  /** Standing `distance` cm from the instrument, `up` cm above the table, `angle` degrees around it, aiming `aimUp` cm above it and `left` cm beside it. */
  private view(angle: number, distance: number, up: number, aimUp: number, left = 0): Shot {
    const a = (angle * Math.PI) / 180,
      s = Math.sin(a),
      c = Math.cos(a);
    return {eye: this.table.add(new vec3(s * distance, up, c * distance)), aim: this.table.add(new vec3(-c * left, aimUp, s * left))};
  }

  private async glide(to: Shot, frames: number): Promise<void> {
    this.move = {from: this.shot, to, frames: this.paced(frames), at: 0};
  }

  private mark(name: string): void {
    print("MARK " + this.frame + " " + name);
  }

  /** Runs after everything else in a frame: checks the camera arrived, stamps the frame, then asks for the next pose. */
  private direct(): void {
    if (this.asked && !this.arrived(this.asked)) {
      this.clock.hold = true;
      this.stamp(0);
      this.ask(this.asked);
      return;
    }
    if (!this.asked) this.ask(this.shot);
    this.clock.hold = false;
    this.stamp(++this.frame);
    if (this.move) {
      const m = this.move,
        k = ease(Math.min(1, ++m.at / m.frames));
      this.shot = {eye: this.around(m.from, m.to, k), aim: vec3.lerp(m.from.aim, m.to.aim, k)};
      if (m.at >= m.frames) this.move = null;
      this.ask(this.shot);
    }
  }

  /** Moves along an arc around the instrument instead of cutting the corner. */
  private around(a: Shot, b: Shot, k: number): vec3 {
    const p = a.eye.sub(this.table),
      q = b.eye.sub(this.table);
    const angle = Math.atan2(p.x, p.z) + (Math.atan2(q.x, q.z) - Math.atan2(p.x, p.z)) * k;
    const r = Math.hypot(p.x, p.z) + (Math.hypot(q.x, q.z) - Math.hypot(p.x, p.z)) * k;
    return this.table.add(new vec3(Math.sin(angle) * r, p.y + (q.y - p.y) * k, Math.cos(angle) * r));
  }

  private arrived(s: Shot): boolean {
    const t = WorldCameraFinderProvider.getInstance().getTransform();
    return t.getWorldPosition().distance(s.eye) < 0.05 && t.back.dot(s.aim.sub(s.eye).normalize()) > 0.999995;
  }

  private ask(s: Shot): void {
    this.asked = s;
    const z = s.eye.sub(s.aim).normalize(),
      x = vec3.up().cross(z).normalize(),
      y = z.cross(x),
      e = s.eye;
    this.editor.notify({type: "updraft-camera", pose: [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z, e.x, e.y, e.z]} as CameraMessage);
  }

  private buildCounter(): void {
    const head = WorldCameraFinderProvider.getInstance().getTransform().getSceneObject();
    this.counterLayer = new Layer("FrameCounter", head, this.counter.mesh, white, 99);
    this.counterLayer.at(0, -33, -100);
  }

  /** Every bit is a pair of cells, one lit and one dark, so it reads against any background. */
  private stamp(n: number): void {
    const cell = (i: number, lit: boolean) =>
      lit ? this.counter.set(i, new vec3((i - BITS) * 1.6, 0, 0), new vec3(1.6, 0, 0), new vec3(0, 0.55, 0)) : this.counter.hide(i);
    for (let b = 0; b < BITS; b++) {
      const on = ((n >> b) & 1) === 1;
      cell(2 * b, on);
      cell(2 * b + 1, !on);
    }
    this.counter.flush();
  }
}
