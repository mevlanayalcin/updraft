import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {UpdraftScenario} from "./UpdraftScenario";

@component
export class LiftCoolsTheAir extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open();
    await this.setTheTable();
    const start = this.lens.reading;
    await this.carryAirTo(700, 20);
    const up = this.lens.reading;
    expect(up.altitude, "altitude (m)").toBeWithinRange(640, 760);
    expect(up.celsius, "temperature follows 10 °C per km").toBeCloseTo(24 - 0.01 * up.altitude, 1);
    expect(up.airRadius - start.airRadius, "the air swells (cm)").toBeGreaterThan(0.3);
    expect(up.cloud, "no cloud below the ring").toBe(0);
    await this.frames(20);
    expect(this.lens.reading.altitude, "stays where it was let go").toBeCloseTo(up.altitude, 0);
  }
}
