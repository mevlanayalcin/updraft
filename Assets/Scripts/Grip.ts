import {Interactable, TargetingPriority} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import {Interactor, TargetingMode} from "InteractionKit.lspkg/Core/Interactor/Interactor";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import {node} from "./Stage";
import {clamp} from "./WeatherModel";

export function ball(radius: number): Shape {
  const shape = Shape.createSphereShape();
  shape.radius = radius;
  return shape;
}

export function box(x: number, y: number, z: number): Shape {
  const shape = Shape.createBoxShape();
  shape.size = new vec3(x, y, z);
  return shape;
}

/**
 * Something you can pinch and drag, up close or from a distance. It reports how far the pinch has moved in the
 * world and leaves it to the owner to decide what that means. It never moves itself, so a drag that is limited to
 * one axis cannot feed back into its own target.
 */
export class Grip {
  readonly object: SceneObject;
  readonly transform: Transform;
  onPinch: () => void = () => {};
  onRelease: () => void = () => {};
  /** World displacement in cm since the pinch began. */
  moved = vec3.zero();
  /** 0..1, eased, for hover highlights. */
  hover = 0;
  private holder: Interactor | null = null;
  private hovered = false;
  private origin = vec3.zero();
  private facing = vec3.forward();
  private began = vec3.zero();
  private interactable: Interactable;

  /** A preferred grip wins over an ordinary one even when the ray meets the ordinary one first. */
  constructor(name: string, parent: SceneObject, shape: Shape, preferred = true) {
    this.object = node(name, parent);
    this.transform = this.object.getTransform();
    const collider = this.object.createComponent("Physics.ColliderComponent") as ColliderComponent;
    collider.shape = shape;
    collider.fitVisual = false;
    this.interactable = this.object.createComponent(Interactable.getTypeName()) as Interactable;
    this.interactable.targetingMode = 3;
    this.interactable.enableInstantDrag = true;
    if (preferred) this.interactable.targetingPriority = TargetingPriority.High;
  }

  /** Call from OnStartEvent, once InteractionKit is awake. */
  listen(): void {
    const release = () => {
      if (!this.holder) return;
      this.holder = null;
      this.onRelease();
    };
    this.interactable.onTriggerStart.add((e) => {
      this.origin = this.transform.getWorldPosition();
      const toEye = WorldCameraFinderProvider.getInstance().getTransform().getWorldPosition().sub(this.origin);
      this.facing = new vec3(toEye.x, 0, toEye.z).normalize();
      this.began = this.reach(e.interactor) ?? this.origin;
      this.moved = vec3.zero();
      this.holder = e.interactor;
      this.onPinch();
    });
    this.interactable.onTriggerEnd.add(release);
    this.interactable.onTriggerEndOutside.add(release);
    this.interactable.onTriggerCanceled.add(release);
    this.interactable.onHoverEnter.add(() => (this.hovered = true));
    this.interactable.onHoverExit.add(() => (this.hovered = false));
  }

  get held(): boolean {
    return this.holder !== null;
  }

  /** Someone is touching it. Switching a grip off now would leave InteractionKit waiting for a hover that never ends. */
  get busy(): boolean {
    return this.held || this.hovered;
  }

  get enabled(): boolean {
    return this.object.enabled;
  }

  set enabled(on: boolean) {
    if (this.object.enabled === on) return;
    this.object.enabled = on;
    if (!on) {
      this.holder = null;
      this.hovered = false;
    }
  }

  update(dt: number): void {
    const now = this.holder && this.reach(this.holder);
    if (now) this.moved = now.sub(this.began);
    this.hover = clamp(this.hover + (this.hovered || this.held ? dt : -dt) / 0.12, 0, 1);
  }

  /** The pinch itself up close; from a distance, where the ray meets an upright plane through the thing being held. */
  private reach(interactor: Interactor): vec3 | null {
    const from = interactor.startPoint,
      along = interactor.direction;
    if (!from || !along || interactor.activeTargetingMode === TargetingMode.Direct) return from;
    const slope = along.dot(this.facing);
    if (slope > -0.05) return null;
    return from.add(along.uniformScale(this.origin.sub(from).dot(this.facing) / slope));
  }
}
