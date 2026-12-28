// Lightweight Web Audio API sound synthesizer for classroom feedback
// Zero external MP3 dependencies — instant playback on IFPs and phones!

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.14,
  delay = 0
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + delay);

  gainNode.gain.setValueAtTime(0.001, ctx.currentTime + delay);
  gainNode.gain.exponentialRampToValueAtTime(
    volume,
    ctx.currentTime + delay + 0.015
  );
  gainNode.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + delay + duration
  );

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(ctx.currentTime + delay);
  oscillator.stop(ctx.currentTime + delay + duration + 0.02);
}

export function playCorrectSound() {
  playTone(523.25, 0.12, "triangle", 0.16, 0); // C5
  playTone(659.25, 0.12, "triangle", 0.16, 0.08); // E5
  playTone(783.99, 0.22, "triangle", 0.18, 0.16); // G5
}

export function playWrongSound() {
  playTone(260, 0.16, "sawtooth", 0.09, 0);
  playTone(195, 0.26, "sawtooth", 0.09, 0.12);
}

export function playTickSound() {
  playTone(880, 0.04, "sine", 0.06, 0);
}

export function playVictorySound() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const delays = [0, 0.1, 0.2, 0.3, 0.46, 0.56];
  const durations = [0.11, 0.11, 0.11, 0.15, 0.1, 0.38];
  notes.forEach((freq, i) => {
    playTone(freq, durations[i], "triangle", 0.17, delays[i]);
  });
}

export function playStartSound() {
  playTone(440, 0.1, "sine", 0.12, 0);
  playTone(554.37, 0.1, "sine", 0.12, 0.1);
  playTone(659.25, 0.18, "sine", 0.14, 0.2);
}
