let audioCtx: AudioContext | null = null;
let hasPlayedThisLoad = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

/**
 * Pure, glassy, minimal Gemini-style startup chime using Web Audio API.
 * Two clean harmonic bell notes (C6 -> G6) with whisper-soft crystalline overtones,
 * zero muddy reverb/echo, crisp 0.58s bloom.
 */
function playChimeNow(): boolean {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      if (ctx.state === 'suspended') return false;
    }

    const now = ctx.currentTime;

    // Gentle high-shelf polish so the tone sounds silky, never harsh or tinny
    const softener = ctx.createBiquadFilter();
    softener.type = 'lowpass';
    softener.frequency.setValueAtTime(5200, now);
    softener.frequency.exponentialRampToValueAtTime(2200, now + 0.62);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.09, now + 0.014);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);

    softener.connect(master);
    master.connect(ctx.destination);

    // Pure crystalline two-note spark: A5 -> E6 with ultra-clean glassy harmonic
    const tones: Array<{ freq: number; start: number; dur: number; level: number }> = [
      { freq: 880.0, start: 0.0, dur: 0.42, level: 0.62 },
      { freq: 1760.0, start: 0.0, dur: 0.24, level: 0.08 },
      { freq: 1318.51, start: 0.085, dur: 0.56, level: 0.52 },
      { freq: 2637.02, start: 0.085, dur: 0.28, level: 0.07 },
    ];

    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(t.freq, now + t.start);

      gain.gain.setValueAtTime(0.0001, now + t.start);
      gain.gain.linearRampToValueAtTime(t.level, now + t.start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.dur);

      osc.connect(gain);
      gain.connect(softener);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }

    hasPlayedThisLoad = true;
    return true;
  } catch {
    return false;
  }
}

/**
 * Tiny crisp glass tap when voice ore activates.
 */
export function playVoiceReadyTone(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.08);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // ignore audio errors
  }
}

/**
 * Triggers the startup chime once per page load. If the browser blocks autoplay
 * before user interaction, schedules it for the very first tap/click/keypress.
 */
export function triggerStartupSound(): () => void {
  if (hasPlayedThisLoad || typeof window === 'undefined') return () => {};

  const played = playChimeNow();
  if (played) return () => {};

  const onFirstGesture = () => {
    if (hasPlayedThisLoad) return;
    playChimeNow();
    cleanup();
  };

  const cleanup = () => {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };

  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  return cleanup;
}
