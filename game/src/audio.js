// Synthesised sound: engine hum, countdown beeps and a finish jingle. No audio files.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = "sawtooth";
      engineOsc.frequency.value = 55;
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch (e) { return false; }
  }
  function engine(speedRatio, running) {
    if (!ctx || !engineOsc) return;
    engineOsc.frequency.value = 55 + speedRatio * 165;
    engineGain.gain.value = running ? 0.035 + speedRatio * 0.03 : 0.0;
  }
  function beep(freq, dur, delay) {
    if (!ensure()) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function countdownBeep(final) { beep(final ? 880 : 440, final ? 0.45 : 0.18, 0); }
  function finishJingle() { beep(660, 0.16, 0); beep(880, 0.16, 0.17); beep(1174, 0.34, 0.34); }
  function scrape() { beep(190, 0.07, 0); }
  return { ensure, engine, countdownBeep, finishJingle, scrape };
}
