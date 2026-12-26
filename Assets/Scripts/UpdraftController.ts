import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import {InteractableManipulation} from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";

const sphereMesh = requireAsset("../Meshes/Sphere.mesh") as RenderMesh;
const boxMesh = requireAsset("../Meshes/Box.mesh") as RenderMesh;
const cylinderMesh = requireAsset("../Meshes/Cylinder.mesh") as RenderMesh;

const warmMat = requireAsset("../Materials/Warm.mat") as Material;
const hotCoreMat = requireAsset("../Materials/HotCore.mat") as Material;
const cloudMat = requireAsset("../Materials/Cloud.mat") as Material;
const rainMat = requireAsset("../Materials/Rain.mat") as Material;
const dewLineMat = requireAsset("../Materials/DewLine.mat") as Material;
const rulerMat = requireAsset("../Materials/Ruler.mat") as Material;
const tableMat = requireAsset("../Materials/TableEdge.mat") as Material;
const againMat = requireAsset("../Materials/Again.mat") as Material;
const gaugeTrackMat = requireAsset("../Materials/GaugeTrack.mat") as Material;
const gaugeFillMat = requireAsset("../Materials/GaugeFill.mat") as Material;
const waterMat = requireAsset("../Materials/Water.mat") as Material;
const glassMat = requireAsset("../Materials/Glass.mat") as Material;

const Y_BASE = -14;
const Y_TOP = 8;
const LIFT_CM = Y_TOP - Y_BASE;
const ALT_MAX = 2500;
const ALT_DEW = 1000;
const T_GROUND = 24;
const T_DEW = 14;
const T_TOP = 7;
const Z_APP = -95;
const TABLE_TOP = -30;
const PARCEL_R0 = 4.5;
const PARCEL_R1 = 6.5;
const GAUGE_X = 13;
const GAUGE_BOTTOM = -26;
const GAUGE_H = 12;

const C_WARM = [255, 171, 56];
const C_COOL = [185, 232, 255];
const C_TEXT = [244, 250, 255];
const C_DEW = [73, 255, 210];

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function smooth(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgba(rgb: number[], a: number): vec4 {
  return new vec4(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, a);
}

@component
export class UpdraftController extends BaseScriptComponent {
  private root!: SceneObject;
  private handle!: SceneObject;
  private parcelVisual!: SceneObject;
  private parcelMat!: Material;
  private coreVisual!: SceneObject;
  private cloudPuffs: {obj: SceneObject; dx: number; dy: number; dz: number; r: number; t: number}[] = [];
  private rainDrops: {obj: SceneObject; x: number; z: number; y: number; speed: number}[] = [];
  private waterObj!: SceneObject;
  private gaugeFillObj!: SceneObject;
  private tempText!: Text;
  private altText!: Text;
  private captionText!: Text;
  private againObj!: SceneObject;
  private againText!: Text;

  private alt = 0;
  private raining = false;
  private rainLatched = false;
  private gaugeFill = 0;
  private elapsed = 0;
  private lastCaption = "";
  private smoothAlt = 0;
  private grabbing = false;
  private grabStartY = 0;
  private grabStartAlt = 0;
  private touchMoved = 0;

  onAwake(): void {
    print("Updraft: onAwake");
    this.build();
    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind((e: UpdateEvent) => this.onUpdate(e.getDeltaTime()));
    this.createEvent("TouchStartEvent").bind((e: TouchStartEvent) => this.onTouchStart(e));
    this.createEvent("TouchMoveEvent").bind((e: TouchMoveEvent) => this.onTouchMove(e));
    this.createEvent("TouchEndEvent").bind((e: TouchEndEvent) => this.onTouchEnd(e));
  }

  private makeObj(name: string, parent?: SceneObject): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(parent ?? this.root);
    return o;
  }

  private addMesh(obj: SceneObject, mesh: RenderMesh, mat: Material): RenderMeshVisual {
    const rmv = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = mesh;
    rmv.mainMaterial = mat;
    return rmv;
  }

  private place(obj: SceneObject, x: number, y: number, z: number, sx: number, sy: number, sz: number): void {
    const tr = obj.getTransform();
    tr.setLocalPosition(new vec3(x, y, z));
    tr.setLocalScale(new vec3(sx, sy, sz));
  }

  private addText(name: string, text: string, x: number, y: number, z: number, size: number, rgb: number[], parent?: SceneObject): Text {
    const o = this.makeObj(name, parent);
    o.getTransform().setLocalPosition(new vec3(x, y, z));
    const t = o.createComponent("Component.Text") as Text;
    t.text = text;
    t.size = size;
    t.depthTest = false;
    t.horizontalOverflow = HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.textFill.mode = TextFillMode.Solid;
    t.textFill.color = rgba(rgb, 1);
    return t;
  }

  private build(): void {
    this.root = this.getSceneObject();

    // Table slab
    const table = this.makeObj("Table");
    this.addMesh(table, boxMesh, tableMat.clone());
    this.place(table, 0, TABLE_TOP - 0.75, Z_APP, 70, 1.5, 44);
    const rimMat = rulerMat.clone();
    rimMat.mainPass.baseColor = rgba([135, 181, 204], 0.85);
    for (let i = 0; i < 4; i++) {
      const rim = this.makeObj("TableRim_" + i);
      this.addMesh(rim, boxMesh, rimMat);
      if (i < 2) this.place(rim, 0, TABLE_TOP + 0.15, Z_APP + (i === 0 ? -22 : 22), 70, 0.3, 0.4);
      else this.place(rim, i === 2 ? -35 : 35, TABLE_TOP + 0.15, Z_APP, 0.4, 0.3, 44);
    }

    // Ruler
    const ruler = this.makeObj("AltitudeRuler");
    this.addMesh(ruler, boxMesh, rulerMat.clone());
    this.place(ruler, -11, (Y_BASE + Y_TOP) / 2, Z_APP, 0.45, LIFT_CM, 0.45);

    // Ruler ticks at 0, 1000, 2500 m
    const ticks = [
      {alt: 0, label: "0 m"},
      {alt: ALT_DEW, label: "1,000 m"},
      {alt: ALT_MAX, label: "2,500 m"}
    ];
    for (const tk of ticks) {
      const y = Y_BASE + (tk.alt / ALT_MAX) * LIFT_CM;
      const tick = this.makeObj("Tick_" + tk.alt);
      this.addMesh(tick, boxMesh, dewLineMat.clone());
      this.place(tick, -11, y, Z_APP, 3.2, 0.35, 0.35);
      this.addText("TickLabel_" + tk.alt, tk.label, -15.0, tk.alt === ALT_MAX ? y - 2.4 : y, Z_APP, 28, C_TEXT);
    }

    // Dew point line
    const dewY = Y_BASE + (ALT_DEW / ALT_MAX) * LIFT_CM;
    const dew = this.makeObj("DewPointLine");
    this.addMesh(dew, boxMesh, dewLineMat.clone());
    this.place(dew, 1, dewY, Z_APP - 0.6, 24, 0.45, 0.45);
    this.addText("DewPointLabel", "dew point 14°C", 3, dewY + 2.6, Z_APP - 0.6, 30, C_DEW);

    // Temperature gauge
    const track = this.makeObj("TempGaugeTrack");
    this.addMesh(track, boxMesh, gaugeTrackMat.clone());
    this.place(track, GAUGE_X, GAUGE_BOTTOM + GAUGE_H / 2, Z_APP, 1.7, GAUGE_H, 0.5);

    this.gaugeFillObj = this.makeObj("TempGaugeFill");
    this.addMesh(this.gaugeFillObj, boxMesh, gaugeFillMat.clone());
    this.place(this.gaugeFillObj, GAUGE_X, GAUGE_BOTTOM + GAUGE_H / 2, Z_APP + 0.15, 1.1, GAUGE_H, 0.5);

    // Dew point tick on the gauge at 14 C (range 5..25 C)
    const dewFrac = (T_DEW - 5) / 20;
    const gaugeDew = this.makeObj("TempGaugeDewTick");
    this.addMesh(gaugeDew, boxMesh, dewLineMat.clone());
    this.place(gaugeDew, GAUGE_X, GAUGE_BOTTOM + GAUGE_H * dewFrac, Z_APP + 0.25, 2.6, 0.35, 0.4);

    this.tempText = this.addText("TempLabel", "24°C", GAUGE_X, GAUGE_BOTTOM + GAUGE_H + 3.0, Z_APP, 52, C_TEXT);

    // Parcel handle with InteractionKit manipulation
    this.handle = this.makeObj("ParcelHandle");
    this.handle.getTransform().setLocalPosition(new vec3(0, Y_BASE, Z_APP));
    const collider = this.handle.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const sph = Shape.createSphereShape();
    sph.radius = 7.5;
    collider.shape = sph;
    const inter = this.handle.createComponent(Interactable.getTypeName()) as Interactable;
    inter.targetingMode = 3;
    inter.enableInstantDrag = true;
    const manip = this.handle.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation;
    (manip as any).enableTranslation = true;
    (manip as any).enableRotation = false;
    (manip as any).enableScale = false;

    // Parcel visual
    this.parcelVisual = this.makeObj("ParcelVisual", this.handle);
    this.parcelMat = warmMat.clone();
    this.addMesh(this.parcelVisual, sphereMesh, this.parcelMat);
    this.place(this.parcelVisual, 0, 0, 0, PARCEL_R0 * 2, PARCEL_R0 * 2, PARCEL_R0 * 2);

    this.coreVisual = this.makeObj("ParcelHotCore", this.handle);
    const coreMat = hotCoreMat.clone();
    this.addMesh(this.coreVisual, sphereMesh, coreMat);
    this.place(this.coreVisual, 0, -0.7, 2.4, 5.0, 5.0, 5.0);

    // Cloud puffs
    const puffDefs = [
      {dx: 0, dy: 0, dz: 0, r: 7.0, t: 0.0},
      {dx: -8, dy: -0.8, dz: 0, r: 6.2, t: 0.12},
      {dx: 8, dy: -0.8, dz: 0, r: 6.4, t: 0.24},
      {dx: -4.5, dy: 4.0, dz: -1, r: 5.4, t: 0.36},
      {dx: 4.5, dy: 3.8, dz: 1, r: 5.2, t: 0.48},
      {dx: -4.5, dy: -3.0, dz: 2, r: 5.4, t: 0.60},
      {dx: 4.5, dy: -2.8, dz: -2, r: 5.2, t: 0.72},
      {dx: 0, dy: 2.2, dz: 3, r: 4.8, t: 0.84},
      {dx: 10.5, dy: -3.0, dz: 1, r: 4.4, t: 0.94}
    ];
    for (let i = 0; i < puffDefs.length; i++) {
      const d = puffDefs[i];
      const puff = this.makeObj("CloudPuff_" + i);
      const m = cloudMat.clone();
      this.addMesh(puff, sphereMesh, m);
      this.place(puff, 0, 0, 0, 0.001, 0.001, 0.001);
      puff.enabled = false;
      this.cloudPuffs.push({obj: puff, dx: d.dx, dy: d.dy, dz: d.dz, r: d.r, t: d.t});
    }

    // Rain drops
    for (let i = 0; i < 40; i++) {
      const drop = this.makeObj("RainDrop_" + i);
      const rm = rainMat.clone();
      rm.mainPass.baseColor = rgba([168, 235, 255], 1.0);
      this.addMesh(drop, boxMesh, rm);
      drop.enabled = false;
      const ang = (i * 137.5) * Math.PI / 180;
      const rad = 2 + (i % 9) * 1.2;
      this.rainDrops.push({
        obj: drop,
        x: Math.cos(ang) * rad,
        z: Math.sin(ang) * rad * 0.5,
        y: TABLE_TOP + (i / 40) * 38,
        speed: 22 + (i % 5) * 3.5
      });
    }

    // Rain gauge (glass cylinder + water inside)
    const gaugeX = 14;
    const gaugeZ = -82;
    const glassM = glassMat.clone();
    glassM.mainPass.baseColor = rgba([200, 230, 245], 0.55);
    const gBase = this.makeObj("RainGaugeBase");
    this.addMesh(gBase, boxMesh, glassM.clone());
    this.place(gBase, gaugeX, TABLE_TOP + 0.3, gaugeZ, 4.8, 0.5, 4.8);
    const gTop = this.makeObj("RainGaugeTop");
    this.addMesh(gTop, boxMesh, glassM.clone());
    this.place(gTop, gaugeX, TABLE_TOP + 6.4, gaugeZ, 4.8, 0.4, 4.8);
    for (let i = 0; i < 4; i++) {
      const rail = this.makeObj("RainGaugeRail_" + i);
      this.addMesh(rail, boxMesh, glassM.clone());
      const rx = gaugeX + (i % 2 === 0 ? -2.2 : 2.2);
      const rz = gaugeZ + (i < 2 ? -2.2 : 2.2);
      this.place(rail, rx, TABLE_TOP + 3.35, rz, 0.35, 5.7, 0.35);
    }
    this.waterObj = this.makeObj("RainGaugeWater");
    const waterM = waterMat.clone();
    waterM.mainPass.baseColor = rgba([112, 217, 255], 0.9);
    this.addMesh(this.waterObj, cylinderMesh, waterM);
    this.place(this.waterObj, gaugeX, TABLE_TOP + 0.6, gaugeZ, 3.6, 0.2, 3.6);

    // Again button
    this.againObj = this.makeObj("AgainButton");
    this.againObj.getTransform().setLocalPosition(new vec3(0, TABLE_TOP + 2.6, -76));
    const againRmv = this.addMesh(this.againObj, boxMesh, againMat.clone());
    this.place(this.againObj, 0, TABLE_TOP + 2.6, -76, 14, 5, 1.2);
    const againCol = this.againObj.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const boxS = Shape.createBoxShape();
    boxS.size = new vec3(14, 5, 3);
    againCol.shape = boxS;
    const againInter = this.againObj.createComponent(Interactable.getTypeName()) as Interactable;
    againInter.targetingMode = 3;
    againInter.enableInstantDrag = true;
    this.againText = this.addText("AgainLabel", "Again", 0, TABLE_TOP + 2.6, -74.8, 44, [30, 30, 30]);

    // Title + caption
    this.addText("Title", "UPDRAFT", 0, -17.5, -78, 64, C_TEXT);
    this.captionText = this.addText("Caption", "Grab the warm air.", 0, -23.0, -78, 42, C_TEXT);

    // Altitude readout
    this.altText = this.addText("AltLabel", "0 m", 1.5, -22.5, Z_APP, 30, C_TEXT);

    // Wire events
    const me = this;
    this.createEvent("OnStartEvent").bind(() => {
      const ii = me.handle.getComponent(Interactable.getTypeName()) as Interactable;
      if (ii) {
        print("Updraft: parcel interactable enabled=" + ii.enabled + " colliders=" + (ii as any).colliders.length + " targeting=" + ii.targetingMode);
        ii.onHoverEnter.add(() => print("Updraft: parcel hover enter"));
        ii.onHoverExit.add(() => print("Updraft: parcel hover exit"));
        ii.onTriggerStart.add(() => print("Updraft: parcel trigger start"));
        ii.onTriggerEnd.add(() => print("Updraft: parcel trigger end y=" + me.handle.getTransform().getLocalPosition().y.toFixed(1)));
      }
      const ai = me.againObj.getComponent(Interactable.getTypeName()) as Interactable;
      if (ai) {
        print("Updraft: again interactable enabled=" + ai.enabled + " colliders=" + (ai as any).colliders.length);
        ai.onHoverEnter.add(() => print("Updraft: again hover enter"));
        ai.onTriggerStart.add(() => { print("Updraft: again pressed"); me.reset(); });
      }
      print("Updraft: events wired")
    });
  }

  private onTouchStart(e: TouchStartEvent): void {
    const p = e.getTouchPosition();
    print("Updraft: touch start y=" + p.y.toFixed(2));
    this.touchMoved = 0;
    if (p.y >= 0.58) {
      this.grabbing = false;
      return;
    }
    this.grabbing = true;
    this.grabStartY = p.y;
    this.grabStartAlt = this.alt;
  }

  private onTouchMove(e: TouchMoveEvent): void {
    if (!this.grabbing) return;
    const p = e.getTouchPosition();
    this.touchMoved = Math.max(this.touchMoved, Math.abs(p.y - this.grabStartY));
    const target = clamp(this.grabStartAlt + (this.grabStartY - p.y) * (ALT_MAX / 0.25), 0, ALT_MAX);
    this.setHandleAltitude(target);
  }

  private onTouchEnd(e: TouchEndEvent): void {
    const p = e.getTouchPosition();
    print("Updraft: touch end y=" + p.y.toFixed(2) + " alt=" + Math.round(this.alt) + " moved=" + this.touchMoved.toFixed(2));
    if (p.y >= 0.58) {
      if (this.touchMoved < 0.2) this.reset();
      return;
    }
    if (!this.grabbing) return;
    this.grabbing = false;
    if (this.touchMoved < 0.05) {
      if (this.alt < 500) this.setHandleAltitude(1000);
      else if (this.alt < 2000) this.setHandleAltitude(2500);
    }
  }

  private setHandleAltitude(alt: number): void {
    const y = Y_BASE + clamp(alt / ALT_MAX, 0, 1) * LIFT_CM;
    this.handle.getTransform().setLocalPosition(new vec3(0, y, Z_APP));
    this.alt = alt;
  }

  private onStart(): void {
    print("Updraft: onStart");
    this.reset();
  }

  private reset(): void {
    this.handle.getTransform().setLocalPosition(new vec3(0, Y_BASE, Z_APP));
    this.alt = 0;
    this.smoothAlt = 0;
    this.raining = false;
    this.rainLatched = false;
    this.gaugeFill = 0;
    for (const d of this.rainDrops) {
      d.obj.enabled = false;
      d.y = TABLE_TOP + 5 + Math.random() * 40;
    }
    for (const p of this.cloudPuffs) {
      p.obj.enabled = false;
    }
    this.applyVisuals(0, 0);
  }

  private temperature(alt: number): number {
    if (alt <= ALT_DEW) {
      return T_GROUND - (T_GROUND - T_DEW) * (alt / ALT_DEW);
    }
    return T_DEW - (T_DEW - T_TOP) * ((alt - ALT_DEW) / (ALT_MAX - ALT_DEW));
  }

  private onUpdate(dt: number): void {
    this.elapsed += dt;
    const tr = this.handle.getTransform();
    const p = tr.getLocalPosition();
    // Clamp handle to the lift column (keep x,z fixed; y within ruler)
    const cy = clamp(p.y, Y_BASE, Y_TOP);
    if (Math.abs(p.x) > 0.01 || Math.abs(p.z - Z_APP) > 0.01 || Math.abs(p.y - cy) > 0.01) {
      tr.setLocalPosition(new vec3(0, cy, Z_APP));
    }
    const targetAlt = ((cy - Y_BASE) / LIFT_CM) * ALT_MAX;
    this.alt = targetAlt;
    this.smoothAlt = lerp(this.smoothAlt, targetAlt, 1 - Math.exp(-dt / 0.06));

    // Latch rain at the summit
    if (this.alt >= ALT_MAX - 15 && !this.rainLatched) {
      this.rainLatched = true;
      this.raining = true;
    }

    if (this.raining) {
      this.gaugeFill = clamp(this.gaugeFill + dt / 4.2, 0, 1);
    }

    this.applyVisuals(this.alt, dt);
  }

  private applyVisuals(alt: number, dt: number): void {
    const frac = clamp(alt / ALT_MAX, 0, 1);
    const cloudAmt = smooth(ALT_DEW, ALT_MAX, alt);
    const temp = this.temperature(alt);

    // Parcel expands and cools
    const r = lerp(PARCEL_R0, PARCEL_R1, frac);
    const sc = r * 2;
    this.parcelVisual.getTransform().setLocalScale(new vec3(sc, sc, sc));
    const ct = clamp(frac, 0, 1);
    const col = [
      lerp(C_WARM[0], C_COOL[0], ct),
      lerp(C_WARM[1], C_COOL[1], ct),
      lerp(C_WARM[2], C_COOL[2], ct)
    ];
    this.parcelMat.mainPass.baseColor = rgba(col, 1);
    this.coreVisual.getTransform().setLocalScale(new vec3(sc * 0.5, sc * 0.5, sc * 0.5));

    // Cloud puffs follow parcel
    const cloudY = (this.handle.getTransform().getLocalPosition().y) - 1.5;
    for (const p of this.cloudPuffs) {
      const a = clamp((cloudAmt - p.t * 0.8) / 0.2, 0, 1);
      const visible = a > 0.01;
      p.obj.enabled = visible;
      if (visible) {
        const s = a * p.r * 2;
        this.place(p.obj, p.dx, cloudY + p.dy, Z_APP + p.dz, s, s * 0.9, s);
      }
    }

    // Rain drops
    for (const d of this.rainDrops) {
      d.obj.enabled = this.raining;
      if (this.raining) {
        d.y -= d.speed * dt;
        if (d.y < TABLE_TOP + 1) d.y = cloudY - 5;
        const len = 3.0 + (d.speed % 3) * 0.6;
        this.place(d.obj, d.x, d.y, Z_APP + 2 + d.z, 0.45, len, 0.45);
      }
    }

    // Rain gauge water
    const wf = clamp(this.gaugeFill, 0, 1);
    const wh = Math.max(0.2, wf * 5.2);
    this.place(this.waterObj, 14, TABLE_TOP + 0.55 + wh / 2, -82, 3.6, wh, 3.6);
    this.waterObj.enabled = wf > 0.005;

    // Temperature gauge fill
    const gf = clamp((temp - 5) / 20, 0, 1);
    const gh = Math.max(0.4, gf * GAUGE_H);
    this.place(this.gaugeFillObj, GAUGE_X, GAUGE_BOTTOM + gh / 2, Z_APP + 0.15, 1.1, gh, 0.5);

    // Text
    this.tempText.text = Math.round(temp) + "°C";
    this.altText.text = Math.round(alt / 10) * 10 + " m";

    // Caption state
    let cap: string;
    if (this.raining) cap = "It's raining.";
    else if (alt >= ALT_DEW) cap = "Dew point. Cloud begins.";
    else if (alt > 40) cap = "Rising air expands and cools.";
    else cap = "Grab the warm air.";
    if (cap !== this.lastCaption) {
      this.lastCaption = cap;
      this.captionText.text = cap;
    }
  }
}
