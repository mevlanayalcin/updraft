import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import {Cloud} from "./Cloud";
import {Glass, MOUTH} from "./Glass";
import {ball, box, Grip} from "./Grip";
import {Rain} from "./Rain";
import {card, hoop, mat} from "./Shapes";
import {DampSlider} from "./Slider";
import {Sounds} from "./Sounds";
import {hex, Label, Layer, node} from "./Stage";
import {Surface} from "./Surface";
import {WarmAir} from "./WarmAir";
import {
  altitudeOf,
  clamp,
  cloudBaseAt,
  dampness,
  dropsInGlass,
  follow,
  heightOf,
  RING_DEFAULT_M,
  smooth,
  temperatureAt,
  TOP_M
} from "./WeatherModel";

const baseRing = requireAsset("../Textures/BaseRing.png") as Texture;
const ringLine = requireAsset("../Textures/RingLine.png") as Texture;
const ringDashes = requireAsset("../Textures/RingDashes.png") as Texture;
const pill = requireAsset("../Textures/Pill.png") as Texture;
const arrow = requireAsset("../Textures/AgainArrow.png") as Texture;

const REACH_CM = 104,
  SUMMIT_CM = 41.6,
  RING_R = 11.8;
const PAPER = hex("#FFF0D6"),
  MINT = hex("#75E8BB");

export type Stage = "placing" | "ready" | "lifting" | "raining" | "done";

/**
 * Updraft: lift warm air off your own table until it rains, then change how damp the air is and compare.
 * Attach to an empty scene object. Everything else is built here.
 */
@component
export class Updraft extends BaseScriptComponent {
  sounds!: Sounds;
  private stage: Stage = "placing";
  private clock = 0;
  private stageAge = 0;
  private placedAge = 0;
  /** Seconds since the last "Again". */
  private freshAge = 9;
  private runs = 0;

  private altitude = 0;
  private wantedAltitude = 0;
  private cloudBaseM = RING_DEFAULT_M;
  private lastBaseM = 0;
  private crossed = false;
  private crossedAge = 0;
  private squeeze = 0;
  private heldHeight = 0;
  /** Where the reader's eyes are, in cm from the middle of the ring. */
  private eye = new vec3(0, 0, REACH_CM);
  private heldFrom = vec3.zero();
  private triedDamp = false;
  private triedDry = false;

  private table!: SceneObject;
  private surface = new Surface();
  private cloud!: Cloud;
  private rain!: Rain;
  /** The one in the rain, the last two runs, and one being put away. */
  private glasses: Glass[] = [];
  private air!: WarmAir;
  private base!: Layer;
  /** Where cloud starts now, and where it started last time. */
  private ring!: Layer;
  private lastRing!: Layer;
  private againRoot!: SceneObject;
  private againLayers: Layer[] = [];
  private againShown = 0;

  private tableGrip!: Grip;
  private airGrip!: Grip;
  private slider!: DampSlider;
  private againGrip!: Grip;

  private headline!: Label;
  private degrees!: Label;
  private note!: Label;
  private againLabel!: Label;

  onAwake(): void {
    this.table = node("Tabletop", this.getSceneObject());
    this.sounds = new Sounds(this.getSceneObject());
    this.buildInstrument();
    this.buildGrips();
    this.createEvent("OnStartEvent").bind(() => this.begin());
  }

  /** Read-only view for tests and tools. */
  get reading() {
    return {
      stage: this.stage,
      altitude: this.altitude,
      cloudBase: this.cloudBaseM,
      lastCloudBase: this.lastBaseM,
      celsius: temperatureAt(this.altitude, this.cloudBaseM),
      cloud: this.cloud.size,
      airRadius: this.air.radius,
      damp: this.slider.damp,
      water: this.glass.height,
      waterShown: this.glass.surface,
      drops: this.glass.drops,
      lastWater: this.lastWater,
      landed: this.rain.landed,
      runs: this.runs,
      words: [this.headline, this.degrees, this.note, this.againLabel].filter((l) => l.visible).map((l) => l.value),
      table: this.table.getTransform().getWorldPosition(),
      tabletop: this.surface.hit?.position ?? null
    };
  }

  private get glass(): Glass {
    return this.glasses[0];
  }

  /** Water height in the glass from the run before, or 0 if there was none. */
  private get lastWater(): number {
    return this.glasses[1].drops > 0 ? this.glasses[1].height : 0;
  }

  private buildInstrument(): void {
    this.base = new Layer("BaseRing", this.table, mat(30.6, 30.6), baseRing, 10, true, hex("#D5E3D0"));
    this.base.at(0, 0.035, 0);
    this.glasses = [0, 1, 2, 3].map((i) => new Glass(this.table, "Glass" + i));
    this.rain = new Rain(this.table, MOUTH);
    this.air = new WarmAir(this.table);
    this.ring = new Layer("CloudStartRing", this.table, hoop(RING_R, 0.62), ringLine, 50, false, MINT);
    this.lastRing = new Layer("LastCloudStart", this.table, hoop(RING_R, 0.5), ringDashes, 49, false, MINT);
    this.cloud = new Cloud(this.table);

    this.againRoot = node("Again", this.table);
    this.againRoot.getTransform().setLocalPosition(new vec3(0, 2.2, 14.8));
    this.againLayers = [
      new Layer("AgainPill", this.againRoot, card(10, 4.375), pill, 80, false, PAPER),
      new Layer("AgainArrow", this.againRoot, card(2.5, 2.5), arrow, 81, false, PAPER)
    ];
    this.againLayers[1].at(-2.8, 0, 0.05);

    this.headline = new Label("Headline", this.table, 1.6, PAPER);
    this.degrees = new Label("Degrees", this.table, 2.2, PAPER, HorizontalAlignment.Right);
    this.note = new Label("Note", this.table, 1.4, MINT, HorizontalAlignment.Right);
    this.againLabel = new Label("AgainLabel", this.againRoot, 1.4, PAPER);
    this.againLabel.at(1.1, -0.06, 0.05);
  }

  private buildGrips(): void {
    this.tableGrip = new Grip("TableGrip", this.table, box(31, 2.4, 31), false);
    this.airGrip = new Grip("AirGrip", this.table, ball(5));
    this.slider = new DampSlider(this.table);
    this.againGrip = new Grip("AgainGrip", this.againRoot, box(10.4, 5, 3));
    this.airGrip.enabled = this.slider.grip.enabled = this.againGrip.enabled = false;
  }

  private begin(): void {
    this.surface.start();
    this.sounds.start();
    [this.tableGrip, this.airGrip, this.slider.grip, this.againGrip].forEach((g) => g.listen());
    this.tableGrip.onPinch = () => {
      this.heldFrom = this.table.getTransform().getWorldPosition();
      this.sounds.play("Pinch");
    };
    this.tableGrip.onRelease = () => this.setDown();
    this.airGrip.onPinch = () => {
      if (!this.liftable) return;
      this.heldHeight = heightOf(this.altitude);
      this.squeeze = 1;
      this.sounds.play("Pinch");
    };
    this.slider.grip.onPinch = () => {
      this.slider.grab();
      this.sounds.play("Pinch");
    };
    this.slider.grip.onRelease = () => {
      this.slider.chosen = true;
      this.sounds.play("Place", 0.35);
    };
    this.againGrip.onPinch = () => this.again();
    this.rain.onCatch = () => {
      this.glass.catchDrop();
      this.sounds.play(("Glass" + Math.min(4, Math.floor((this.glass.drops / 36) * 5))) as "Glass0", 0.7);
    };
    this.enter("placing");
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  private enter(stage: Stage): void {
    this.stage = stage;
    this.stageAge = 0;
    print("[Updraft] " + stage + " run=" + this.runs + " cloudBase=" + Math.round(this.cloudBaseM));
  }

  private tick(): void {
    const dt = Math.min(getDeltaTime(), 1 / 15);
    this.clock += dt;
    this.stageAge += dt;
    [this.tableGrip, this.airGrip, this.slider.grip, this.againGrip].forEach((g) => g.update(dt));
    const head = WorldCameraFinderProvider.getInstance().getTransform();
    if (this.tableGrip.held) this.table.getTransform().setWorldPosition(this.heldFrom.add(this.tableGrip.moved));
    if (this.stage === "placing") this.followGaze(head, dt);
    else this.placedAge += dt;
    this.freshAge += dt;

    this.eye = this.table.getTransform().getInvertedWorldTransform().multiplyPoint(head.getWorldPosition());
    const yaw = Math.atan2(this.eye.x, this.eye.z),
      facing = quat.angleAxis(yaw, vec3.up());
    this.weather(dt, yaw, facing);
    this.write(dt, facing);
  }

  private followGaze(head: Transform, dt: number): void {
    if (this.tableGrip.held) return;
    const from = head.getWorldPosition(),
      gaze = head.back;
    this.surface.look(from, from.add(gaze.uniformScale(260)));
    const goal = this.surface.hit
      ? this.surface.hit.position
      : from.add(gaze.uniformScale(REACH_CM)).sub(new vec3(0, this.headroom(gaze), 0));
    const tr = this.table.getTransform();
    tr.setWorldPosition(this.stageAge < 0.05 ? goal : vec3.lerp(tr.getWorldPosition(), goal, 1 - Math.exp(-dt / 0.14)));
    tr.setWorldRotation(quat.angleAxis(Math.atan2(from.x - goal.x, from.z - goal.z), vec3.up()));
  }

  /** Looking down at a table, the ring goes where you look. Looking ahead, it hangs lower so the finished cloud still fits in view. */
  private headroom(gaze: vec3): number {
    return 14 * (1 - smooth(0.24, 0.38, Math.asin(-gaze.y)));
  }

  private setDown(): void {
    this.sounds.play("Place");
    if (this.stage !== "placing") return;
    const table = this.table.getTransform(),
      at = table.getWorldPosition();
    if (this.surface.hit) table.setWorldPosition(new vec3(at.x, this.surface.hit.position.y, at.z));
    print(
      "[Updraft] tabletop " + (this.surface.hit ? "found at y=" + this.surface.hit.position.y.toFixed(1) : "not found, placed by hand")
    );
    this.surface.stop();
    this.enter("ready");
  }

  private weather(dt: number, yaw: number, facing: quat): void {
    const placed = this.stage !== "placing";
    const appear = (a: number, b: number) => (placed ? smooth(a, b, this.placedAge) : 0);

    const adjustable = this.stage === "ready" && this.runs > 0 && this.freshAge > 0.5 && !this.airGrip.held;
    this.slider.update(dt, adjustable, facing, this.clock);
    const wantedBaseM = cloudBaseAt(this.slider.damp),
      moving = clamp(Math.abs(wantedBaseM - this.cloudBaseM) / 60, 0, 1);
    this.cloudBaseM = follow(this.cloudBaseM, wantedBaseM, dt, 0.16);
    const baseCm = heightOf(this.cloudBaseM);

    if (this.airGrip.held && this.liftable) this.wantedAltitude = clamp(altitudeOf(this.heldHeight + this.airGrip.moved.y), 0, TOP_M);
    this.altitude = follow(this.altitude, this.wantedAltitude, dt, this.stage === "ready" ? 0.12 : 0.055);
    if (this.liftable) this.stepLift(dt);

    const progress = this.altitude >= this.cloudBaseM - 4 ? clamp((this.altitude - this.cloudBaseM) / (TOP_M - this.cloudBaseM), 0, 1) : -1;
    this.cloud.update(dt, this.stage === "ready" ? -1 : progress, baseCm, SUMMIT_CM, yaw, this.clock);
    this.rain.update(dt, baseCm, this.glass.surface, facing);
    if (this.stage === "raining" && !this.rain.falling && this.stageAge > 1) this.finish();

    const y = heightOf(this.altitude),
      raining = this.stage === "raining",
      done = this.stage === "done";
    this.squeeze = Math.max(0, this.squeeze - dt / 0.22);
    this.air.update(
      dt,
      {
        celsius: temperatureAt(this.altitude, this.cloudBaseM),
        height: y,
        climb: this.altitude / TOP_M,
        damp: this.slider.level,
        condensed: raining || done ? 1 : Math.max(0, progress),
        grown: appear(0.42, 0.95) * smooth(0.35, 0.9, this.freshAge),
        hover: this.airGrip.hover,
        squeeze: this.squeeze
      },
      facing,
      this.clock
    );
    this.glasses.forEach((g, i) =>
      g.update(dt, i, i === 0 ? placed && this.placedAge > 0.13 : i < 3 && g.drops > 0, i > 0 || done, facing, this.clock)
    );

    const hold = this.stage === "placing" ? this.tableGrip.hover : 0;
    this.base.fade(this.stage === "placing" ? 0.8 + 0.2 * hold : raining ? 0.3 : 0.62);
    this.base.scale(1 - 0.04 * hold);
    const ringY = placed && this.placedAge < 0.85 ? baseCm * appear(0.2, 0.85) : baseCm;
    const pulse = this.crossed ? 1 - smooth(0, 0.5, this.crossedAge) : 0;
    this.ring.at(0, ringY, 0);
    this.ring.fade(appear(0.2, 0.6) * (raining || done ? 0.16 : this.crossed ? 0.34 + 0.66 * pulse : 0.8 + 0.2 * moving));

    const apart = this.lastBaseM > 0 ? smooth(30, 150, Math.abs(this.cloudBaseM - this.lastBaseM)) : 0;
    this.lastRing.at(0, heightOf(this.lastBaseM), 0);
    this.lastRing.fade(0.55 * apart * (this.liftable ? (this.crossed ? pulse : 1) : 0));

    this.placeGrips(y);
    this.againShown = clamp(this.againShown + (done && this.stageAge > 0.3 ? dt : -dt) / 0.28, 0, 1);
    this.againRoot.getTransform().setLocalRotation(facing);
    this.againLayers.forEach((l) => l.fade(this.againShown * (0.86 + 0.14 * this.againGrip.hover)));

    this.sounds.loop(
      "AirLoop",
      placed && !raining && !done ? 0.55 + 0.45 * clamp(this.altitude / 800, 0, 1) * (1 - Math.max(0, progress)) : 0,
      dt,
      0.42
    );
    this.sounds.loop("RainLoop", this.rain.falling ? 0.5 + 0.5 * dampness(this.cloudBaseM) : 0, dt, 0.35);
  }

  private get liftable(): boolean {
    return this.stage === "ready" || this.stage === "lifting";
  }

  private stepLift(dt: number): void {
    if (this.stage === "ready" && this.altitude > 25) {
      this.enter("lifting");
      this.triedDamp = this.triedDamp || this.cloudBaseM < 900;
      this.triedDry = this.triedDry || this.cloudBaseM > 1100;
    }
    if (this.stage !== "lifting") return;
    if (!this.crossed && this.altitude >= this.cloudBaseM) {
      this.crossed = true;
      this.crossedAge = 0;
      this.sounds.play("Condense");
      print(
        "[Updraft] cloud starts at " + Math.round(this.altitude) + " m, " + temperatureAt(this.altitude, this.cloudBaseM).toFixed(1) + " C"
      );
    } else if (this.crossed && this.altitude < this.cloudBaseM - 16) this.crossed = false;
    this.crossedAge += dt;
    if (this.altitude < 8 && !this.airGrip.held) this.enter("ready");
    if (this.altitude > TOP_M - 14 && this.cloud.size > 0.985) {
      this.enter("raining");
      this.wantedAltitude = TOP_M;
      this.glass.damp = this.slider.level;
      this.rain.start(dropsInGlass(this.cloudBaseM));
    }
  }

  private finish(): void {
    this.runs++;
    this.enter("done");
    print("[Updraft] water " + this.glass.height.toFixed(2) + " cm, last time " + this.lastWater.toFixed(2) + " cm");
  }

  private again(): void {
    if (this.stage !== "done") return;
    this.sounds.play("Reset");
    this.glasses.unshift(this.glasses.pop()!);
    this.glass.renew();
    this.slider.chosen = false;
    this.freshAge = 0;
    this.lastBaseM = this.cloudBaseM;
    this.cloud.scatter();
    this.rain.dry();
    this.altitude = this.wantedAltitude = 0;
    this.crossed = false;
    this.enter("ready");
  }

  private placeGrips(airY: number): void {
    this.tableGrip.enabled = this.stage === "placing" || this.stage === "ready" || this.tableGrip.busy;
    this.airGrip.enabled = (this.liftable && this.placedAge > 0.6) || this.airGrip.busy;
    this.againGrip.enabled = (this.stage === "done" && this.againShown > 0.6) || this.againGrip.busy;
    this.airGrip.transform.setLocalPosition(new vec3(0, airY, 0));
  }

  /** How far above a ring words must stand to clear its far edge, from where the reader is looking. */
  private clear(radius: number, ringCm: number, least: number, size = 1): number {
    const slope = Math.max(0, (this.eye.y - ringCm) / Math.hypot(this.eye.x, this.eye.z));
    return Math.max(least, radius * slope + 2 * size * Math.hypot(1, slope));
  }

  private write(dt: number, facing: quat): void {
    const baseCm = heightOf(this.cloudBaseM),
      airY = heightOf(this.altitude),
      first = this.runs === 0;
    const side = (x: number, y: number, z = 0) => facing.multiplyVec3(new vec3(x, 0, z)).add(new vec3(0, y, 0));
    let headline = "",
      note = "";
    if (this.stage === "placing") headline = "Pinch to put it on your table";
    else if (this.stage === "ready" && this.placedAge > 0.9 && this.stageAge > 0.5) {
      const change = this.slider.change;
      if (this.slider.grip.held) {
        if (Math.abs(change) > 0.06) headline = change > 0 ? "Damper air" : "Drier air";
        if (headline !== "") note = change > 0 ? "Cloud\nstarts lower" : "Cloud\nstarts higher";
      } else if (first || this.slider.chosen || (this.triedDamp && this.triedDry)) headline = "Pinch and lift the warm air";
      else headline = this.triedDamp ? "Slide the drop for drier air" : "Slide the drop for damper air";
    } else if (this.stage === "lifting") {
      if (!this.crossed) note = "Cloud\nstarts here";
      else if (this.crossedAge < 2.1) note = "Tiny drops make a cloud";
    } else if (this.stage === "done" && this.stageAge > 0.3) {
      const change = this.glass.height - this.lastWater;
      headline =
        this.lastWater === 0
          ? "You made it rain"
          : change > 0.3
            ? "More rain than last time"
            : change < -0.3
              ? "Less rain than last time"
              : "Same rain as last time";
    }
    this.headline.say(headline);
    this.note.say(note);
    this.degrees.say(
      this.stage === "ready" || this.stage === "lifting" ? Math.round(temperatureAt(this.altitude, this.cloudBaseM)) + "°C" : ""
    );
    this.againLabel.say(this.stage === "done" && this.againShown > 0.4 ? "Again" : "");

    const big = this.stage === "placing" ? clamp(this.eye.length / REACH_CM, 1, 2.5) : 1;
    this.headline.size(big);
    const topCm = Math.max(baseCm, heightOf(this.lastBaseM));
    let headlineY = topCm + this.clear(RING_R, topCm, 6);
    if (this.stage === "placing") headlineY = this.clear(14.6, 0, 9.5, big);
    else if (this.stage === "done") headlineY = SUMMIT_CM + 3.2;
    this.headline.at(0, headlineY, 0);
    if (note !== "") this.note.at(...xyz(this.crossed ? side(0.6, baseCm - 4.4, 4) : side(-RING_R - 1.2, baseCm)));
    const spread = Math.max(this.air.radius + 1.4, 14 * smooth(0, 0.25, this.cloud.size));
    this.degrees.at(...xyz(side(-spread, clamp(airY - 0.2, 0, SUMMIT_CM - 8))));
    [this.headline, this.degrees, this.note].forEach((l) => l.update(dt, facing));
    this.againLabel.update(dt, quat.quatIdentity());
  }
}

const xyz = (v: vec3): [number, number, number] => [v.x, v.y, v.z];
