const tracks = {
  AirLoop: requireAsset("../Sounds/AirLoop.wav") as AudioTrackAsset,
  Pinch: requireAsset("../Sounds/Pinch.wav") as AudioTrackAsset,
  Place: requireAsset("../Sounds/Place.wav") as AudioTrackAsset,
  Condense: requireAsset("../Sounds/Condense.wav") as AudioTrackAsset,
  RainLoop: requireAsset("../Sounds/RainLoop.wav") as AudioTrackAsset,
  Glass0: requireAsset("../Sounds/Glass0.wav") as AudioTrackAsset,
  Glass1: requireAsset("../Sounds/Glass1.wav") as AudioTrackAsset,
  Glass2: requireAsset("../Sounds/Glass2.wav") as AudioTrackAsset,
  Glass3: requireAsset("../Sounds/Glass3.wav") as AudioTrackAsset,
  Glass4: requireAsset("../Sounds/Glass4.wav") as AudioTrackAsset,
  Reset: requireAsset("../Sounds/Reset.wav") as AudioTrackAsset
};
export type Cue = keyof typeof tracks;
const LOOPS: Cue[] = ["AirLoop", "RainLoop"];

export class Sounds {
  /** Set by the demo scenario to log cues, so a frame-stepped recording can be given its own sound back. */
  onCue: (cue: Cue, volume: number) => void = () => {};
  private players = {} as Record<Cue, AudioComponent>;
  private levels = {} as Record<Cue, number>;

  constructor(parent: SceneObject) {
    for (const cue of Object.keys(tracks) as Cue[]) {
      const player = parent.createComponent("Component.AudioComponent") as AudioComponent;
      player.audioTrack = tracks[cue];
      this.players[cue] = player;
      this.levels[cue] = 0;
    }
  }

  start(): void {
    for (const cue of Object.keys(tracks) as Cue[]) {
      this.players[cue].playbackMode = LOOPS.indexOf(cue) < 0 ? Audio.PlaybackMode.LowLatency : Audio.PlaybackMode.LowPower;
    }
  }

  play(cue: Cue, volume = 1): void {
    this.players[cue].volume = volume;
    this.players[cue].play(1);
    this.onCue(cue, volume);
  }

  /** Moves a loop towards a volume; it starts and stops itself at the ends. */
  loop(cue: Cue, volume: number, dt: number, seconds: number): void {
    const was = this.levels[cue],
      step = dt / seconds;
    const now = was + Math.max(-step, Math.min(step, volume - was));
    if (now === was) return;
    this.levels[cue] = now;
    this.players[cue].volume = now;
    if (was <= 0) this.players[cue].play(-1);
    if (now <= 0) this.players[cue].stop(false);
    this.onCue(cue, now);
  }
}
