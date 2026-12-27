import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import {IK} from "InteractionKit.lspkg/IK";
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils";
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario";
import {findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils";
import {Updraft} from "../Scripts/Updraft";
import {heightOf} from "../Scripts/WeatherModel";
import {FixedClock, SteadyHand} from "./SteadyHand";

const PATIENCE_FRAMES = 700;
/** Hand travel from the middle of the damp-air track to either end. */
export const SLIDE_CM = 9.4;

/** Shared steps. Each scenario starts from a fresh lens and drives it only through InteractionKit. */
export abstract class UpdraftScenario extends Scenario {
  protected clock!: FixedClock;
  protected hand!: SteadyHand;
  protected lens!: Updraft;
  /** The most text elements seen at once during the run. */
  protected mostWords = 0;
  protected step = 1 / 15;

  protected async open(withHand = true): Promise<void> {
    this.clock = new FixedClock(this, this.step);
    this.lens = findSceneObjectByName("UpdraftRoot")!.getComponent(Updraft.getTypeName()) as Updraft;
    this.createEvent("UpdateEvent").bind(() => (this.mostWords = Math.max(this.mostWords, this.lens.reading.words.length)));
    if (!withHand) return this.frames(12);
    const visuals = () => IK.HandInputData.getHand("right").getHandVisuals();
    await this.until("LEAF's hand has loaded", () => !isNull(visuals()?.root) && !isNull(visuals()?.handMeshFull));
    this.hand = new SteadyHand(this.clock);
    await this.frames(12);
  }

  protected async frames(n: number): Promise<void> {
    for (let i = 0; i < n; i++) await this.clock.beat();
  }

  protected async until(what: string, test: () => boolean, limit = PATIENCE_FRAMES): Promise<void> {
    for (let i = 0; i < limit; i++) {
      if (test()) return;
      await this.clock.beat();
    }
    throw new Error("Never happened: " + what + ". Reading: " + JSON.stringify(this.lens.reading));
  }

  protected async find(name: string): Promise<Interactable> {
    await this.until(name + " can be pinched", () => findInteractableByName(name, undefined, true) !== undefined);
    return findInteractableByName(name, undefined, true)!;
  }

  protected async setTheTable(): Promise<void> {
    await this.hand.press(await this.find("TableGrip"));
    await this.until("the instrument stands on the table", () => this.lens.reading.stage === "ready");
    await this.find("AirGrip");
    await this.frames(14);
  }

  /** Pinches the air wherever it is and carries it to an altitude in metres. */
  protected async carryAirTo(altitude: number, frames: number, release = true): Promise<void> {
    await this.hand.grab(await this.find("AirGrip"));
    await this.hand.carry(new vec3(0, heightOf(altitude) - heightOf(this.lens.reading.altitude), 0), frames);
    if (release) await this.hand.letGo();
  }

  protected async makeItRain(): Promise<void> {
    await this.carryAirTo(2560, 40);
    await this.until("rain", () => this.lens.reading.stage === "raining");
    await this.until("the last drop", () => this.lens.reading.stage === "done");
  }

  protected async startAgain(): Promise<void> {
    await this.hand.press(await this.find("AgainGrip"));
    await this.until("a fresh start", () => this.lens.reading.stage === "ready");
    await this.frames(16);
  }

  /** Slides the drop to a dampness from -1 to 1. Anything beyond pushes against the end of the track. */
  protected async slideTo(damp: number, frames = 16): Promise<void> {
    const grip = await this.find("DampGrip");
    await this.hand.grab(grip);
    await this.hand.carry(grip.getTransform().right.uniformScale((damp - this.lens.reading.damp) * SLIDE_CM), frames);
    await this.hand.letGo();
    await this.frames(16);
  }
}
