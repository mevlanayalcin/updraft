import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {UpdraftScenario} from "./UpdraftScenario";

@component
export class DampVersusDry extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open();
    await this.setTheTable();
    await this.makeItRain();
    const usual = this.lens.reading.water;
    await this.startAgain();
    await this.slideTo(1.2);
    expect(this.lens.reading.cloudBase, "damp air: the ring sinks to 500 m").toBeWithinRange(499, 510);
    expect(this.lens.reading.lastCloudBase, "a dashed ring stays where the cloud started last time (m)").toBeCloseTo(1000, 0);
    await this.makeItRain();
    expect(this.lens.reading.water, "damp air rains more (cm)").toBeGreaterThan(usual);
    await this.until("the result", () => this.lens.reading.words.indexOf("More rain than last time") >= 0, 40);
    await this.startAgain();
    await this.slideTo(-1.2);
    expect(this.lens.reading.cloudBase, "dry air: the ring rises to 1,800 m").toBeWithinRange(1790, 1801);
    await this.makeItRain();
    expect(this.lens.reading.water, "dry air rains less (cm)").toBeLessThan(usual);
    expect(this.mostWords, "never more than three things to read").toBeLessThan(4);
  }
}
