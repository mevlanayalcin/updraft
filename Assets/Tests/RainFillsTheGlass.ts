import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {UpdraftScenario} from "./UpdraftScenario";

@component
export class RainFillsTheGlass extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open();
    await this.setTheTable();
    await this.carryAirTo(2560, 40);
    await this.until("rain", () => this.lens.reading.stage === "raining");
    await this.frames(24);
    expect(this.lens.reading.words.length, "nothing to read while it rains").toBe(0);
    await this.until("the last drop", () => this.lens.reading.stage === "done");
    const r = this.lens.reading;
    expect(r.drops, "drops caught by the glass").toBe(27);
    expect(r.landed, "drops that reached the table").toBe(27 * 11);
    expect(r.water, "water height (cm)").toBeCloseTo(4.33, 2);
  }
}
