import {expect} from "Leaf.lspkg/Utils/common/Expect";
import {UpdraftScenario} from "./UpdraftScenario";

@component
export class PlaceOnTable extends UpdraftScenario {
  async run(): Promise<void> {
    await this.open();
    expect(this.lens.reading.stage, "starts by asking where to stand").toBe("placing");
    expect(this.lens.reading.words.join("|")).toBe("Pinch to put it on your table");
    const found = this.lens.reading.tabletop;
    await this.setTheTable();
    const before = this.lens.reading.table;
    if (found) expect(before.y, "lies on the tabletop World Query found (cm)").toBeCloseTo(found.y, 1);
    await this.frames(20);
    expect(this.lens.reading.table.distance(before), "stays where it was put (cm)").toBeLessThan(0.01);
    expect(this.lens.reading.words.indexOf("24°C") >= 0, "shows 24°C").toBe(true);
  }
}
