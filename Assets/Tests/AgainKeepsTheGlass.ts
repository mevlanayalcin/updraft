import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {UpdraftScenario} from "./UpdraftScenario";

@component
export class AgainKeepsTheGlass extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open();
    await this.setTheTable();
    await this.makeItRain();
    const level = this.lens.reading.water;
    await this.startAgain();
    const fresh = this.lens.reading;
    expect(fresh.lastWater, "last time's glass stands aside, still full (cm)").toBeCloseTo(level, 2);
    expect(fresh.drops, "drops in the new glass").toBe(0);
    expect(fresh.altitude, "the air is back on the table").toBe(0);
    await this.until("the hint to change the air", () => this.lens.reading.words.indexOf("Slide the drop for damper air") >= 0, 60);
  }
}
