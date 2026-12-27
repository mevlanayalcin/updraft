import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar";
import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {heightOf} from "../Scripts/WeatherModel";
import {SLIDE_CM, UpdraftScenario} from "./UpdraftScenario";

/** A modelled body, not a scripted hand, plays a whole round from where it stands. LEAF fails the run if an arm or a ray cannot reach. */
@component
export class WithinReach extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open(false);
    const body = createIKInteractor();
    await body.ready;
    await body.trigger(await this.find("TableGrip"));
    await this.until("the instrument stands on the table", () => this.lens.reading.stage === "ready");
    const air = await this.find("AirGrip");
    await this.frames(14);
    await body.drag(air, new vec3(0, heightOf(2560) - heightOf(0), 0));
    await this.until("the last drop", () => this.lens.reading.stage === "done");
    await body.trigger(await this.find("AgainGrip"));
    await this.until("a fresh start", () => this.lens.reading.stage === "ready");
    const drop = await this.find("DampGrip");
    await body.drag(drop, drop.getTransform().right.uniformScale(SLIDE_CM * 0.8));
    expect(this.lens.reading.damp, "the drop was moved towards damp").toBeGreaterThan(0.4);
  }
}
