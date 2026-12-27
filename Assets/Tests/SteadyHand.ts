import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import {InteractorTriggerType} from "InteractionKit.lspkg/Core/Interactor/Interactor";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import {PINCH_POSITION_OFFSET} from "Leaf.lspkg/Interactors/interactor/handInput/Gestures";
import {LeafSingleHandInteractor} from "Leaf.lspkg/Interactors/interactor/handInput/LeafHandInteractor";
import {nextFrame} from "Leaf.lspkg/Utils/common/Utils";

const OFFSET = PINCH_POSITION_OFFSET.right;
const ease = (t: number) => t * t * (3 - 2 * t);

type Globals = {getDeltaTime: () => number; getTime: () => number};

/**
 * Makes every frame last exactly `step` seconds for the lens, InteractionKit and LEAF alike, so a run
 * gives the same result on a slow software renderer as on a fast machine. `hold` freezes time.
 */
export class FixedClock {
  hold = false;
  private now = getTime();

  constructor(owner: BaseScriptComponent, step: number) {
    const globals = globalThis as unknown as Globals;
    globals.getDeltaTime = () => (this.hold ? 0 : step);
    globals.getTime = () => this.now;
    owner.createEvent("UpdateEvent").bind(() => (this.now += this.hold ? 0 : step));
  }

  /** The next frame in which time moves. */
  async beat(): Promise<void> {
    do await nextFrame();
    while (this.hold);
  }
}

/** LEAF's simulated right hand, able to pinch something and carry it along an eased path of any length. */
export class SteadyHand extends LeafSingleHandInteractor {
  private target: Interactable | null = null;

  constructor(private clock: FixedClock) {
    super("right", true);
    this.eventTimeoutMs = -1;
  }

  /** Where on a target to pinch, as a fraction of its half size. The middle is (0, 0, 0). */
  holdBy(side: vec3): void {
    this.interactionOffset = side;
  }

  /** Moves the open hand next to a target without touching it. */
  async approach(target: Interactable, ms: number, gap = new vec3(3, -1, 5)): Promise<void> {
    await Promise.all([
      this.hand.makeGesture("relaxed", undefined, ms * 0.6),
      this.hand.setPosition(this.pinchPoint(target).add(OFFSET).add(gap), ms)
    ]);
  }

  async grab(target: Interactable, ms = 260): Promise<void> {
    await this.hand.setPosition(this.pinchPoint(target).add(OFFSET), ms);
    await this.hand.makeGesture("pinch", undefined, ms * 0.7);
    this.target = target;
    await this.enterHover(target);
    await this.clock.beat();
    this.setTriggerType(InteractorTriggerType.Select);
    await this.clock.beat();
    await this.clock.beat();
  }

  async carry(by: vec3, frames: number): Promise<void> {
    const start = this.startPoint,
      end = this.endPoint;
    let before = 0;
    for (let i = 1; i <= frames; i++) {
      const k = ease(i / frames);
      this.startPoint = start.add(by.uniformScale(k));
      this.endPoint = end.add(by.uniformScale(k));
      this.overrideDragVector = by.uniformScale(k - before);
      before = k;
      void this.hand.setPosition(this.endPoint.add(OFFSET), 0);
      await this.clock.beat();
    }
    this.overrideDragVector = vec3.zero();
    await this.clock.beat();
  }

  async letGo(ms = 220): Promise<void> {
    this.setTriggerType(InteractorTriggerType.None);
    await this.clock.beat();
    this.overrideDragVector = undefined;
    const relax = this.hand.makeGesture("relaxed", undefined, ms);
    if (this.target) await this.exitHover();
    this.target = null;
    await relax;
  }

  async press(target: Interactable): Promise<void> {
    await this.grab(target);
    await this.letGo();
  }

  /** Lowers the hand out of view, towards whoever is watching. */
  async withdraw(ms = 900): Promise<void> {
    const wrist = this.hand.wrist.position,
      eye = WorldCameraFinderProvider.getInstance().getTransform().getWorldPosition();
    const near = new vec3(eye.x - wrist.x, 0, eye.z - wrist.z).normalize().uniformScale(34);
    await this.hand.setPosition(wrist.add(new vec3(near.x, -66, near.z)), ms);
  }

  private pinchPoint(target: Interactable): vec3 {
    return target.getTransform().getWorldPosition().add(this.scalePointByInteractableSize(target, this.interactionOffset));
  }
}
