export function createAudioCuePolicy() {
  let enabled = false;
  let muted = true;
  const volumeCap = 0.42;
  return {
    get enabled() { return enabled; },
    get muted() { return muted; },
    get volumeCap() { return volumeCap; },
    enableAfterUserGesture() { enabled = true; muted = false; return true; },
    mute() { muted = true; },
    unmute() { if (enabled) muted = false; },
    canPlay() { return enabled && !muted; },
    resolveCue(outcome) {
      if (!this.canPlay()) return { playable: false, cue: 'visual_fallback_only' };
      return { playable: true, cue: outcome?.audioCue ?? 'none', volume: volumeCap };
    },
  };
}
