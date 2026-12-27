import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {temperatureAt} from "../Scripts/WeatherModel";
import {UpdraftScenario} from "./UpdraftScenario";

@component
export class CloudStartsAtTheRing extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open();
    await this.setTheTable();
    await this.carryAirTo(1120, 24);
    await this.frames(10);
    expect(this.lens.reading.cloud, "a first wisp").toBeGreaterThan(0);
    expect(temperatureAt(this.lens.reading.cloudBase, this.lens.reading.cloudBase), "temperature at the ring").toBeCloseTo(14, 1);
    await this.carryAirTo(500, 16);
    await this.until("the wisp fades", () => this.lens.reading.cloud === 0, 60);
    expect(this.lens.reading.stage).toBe("lifting");
  }
}
