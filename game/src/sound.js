// Synthesised WebAudio sounds — no audio files. A tiny helper builds short tones and
// noise bursts; each game event gets its own little phrase. Mute toggles the master gain.

export function createSound() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.16;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, at, dur, type, vol) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + at);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  function noise(at, dur, vol, low) {
    if (!ctx || muted) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(ctx.currentTime + at);
  }

  const phrases = {
    sow() { tone(392, 0, 0.12, 'triangle', 0.5); tone(523, 0.07, 0.14, 'triangle', 0.4); },
    water() { noise(0, 0.35, 0.5, 900); tone(330, 0.05, 0.2, 'sine', 0.25); },
    harvest() { tone(523, 0, 0.1, 'triangle', 0.5); tone(659, 0.08, 0.1, 'triangle', 0.5); tone(784, 0.16, 0.18, 'triangle', 0.5); },
    slug() { tone(180, 0, 0.12, 'square', 0.3); tone(120, 0.08, 0.16, 'square', 0.3); },
    firefly() { tone(1046, 0, 0.1, 'sine', 0.4); tone(1318, 0.06, 0.14, 'sine', 0.35); },
    dawn() { tone(262, 0, 0.3, 'sine', 0.35); tone(330, 0.12, 0.3, 'sine', 0.35); tone(392, 0.24, 0.4, 'sine', 0.35); },
    over() { tone(392, 0, 0.25, 'triangle', 0.4); tone(330, 0.22, 0.25, 'triangle', 0.4); tone(262, 0.44, 0.45, 'triangle', 0.4); },
    buy() { tone(880, 0, 0.08, 'triangle', 0.4); },
    refill() { noise(0, 0.25, 0.4, 1400); tone(440, 0.1, 0.12, 'sine', 0.3); },
  };

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.16;
    },
    isMuted() { return muted; },
    play(name) {
      if (!ensure()) return;
      const fn = phrases[name];
      if (fn) fn();
    },
  };
}
