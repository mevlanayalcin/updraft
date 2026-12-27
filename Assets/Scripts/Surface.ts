type Hit = {position: vec3; normal: vec3};

/**
 * Finds the real tabletop with World Query. It works on the furniture in Preview rooms too.
 * Where there is no surface, the ring floats and stays where you put it.
 */
export class Surface {
  hit: Hit | null = null;
  private session: HitTestSession | null = null;

  start(): void {
    try {
      const module = require("LensStudio:WorldQueryModule") as WorldQueryModule;
      const options = HitTestSessionOptions.create();
      options.filter = true;
      this.session = module.createHitTestSessionWithOptions(options);
      this.session.start();
    } catch (e) {
      print("[Updraft] no World Query here, placing by hand: " + e);
    }
  }

  look(from: vec3, to: vec3): void {
    this.session?.hitTest(from, to, (h) => {
      this.hit = h && h.normal.y > 0.8 ? {position: h.position, normal: h.normal} : null;
    });
  }

  stop(): void {
    this.session?.stop();
    this.session = null;
    this.hit = null;
  }
}
