// ==========================================================
// Piloto Arqueóloga 2D — Módulo de Áudio (Web Audio API)
// ==========================================================
// Por quê Web Audio API?
// Gera efeitos sonoros direto no navegador, sem arquivos externos,
// funcionando de forma leve tanto no Windows 11 quanto no Android.
// No futuro, poderemos tocar falas gravadas (.mp3/.ogg) por cima.

const GameAudio = (() => {
  let audioCtx = null;
  let muted = false;

  function ensureContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function unlock() {
    ensureContext();
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  // Função auxiliar para tocar uma nota/varredura simples
  function playTone({
    type = "sine",
    startFreq = 440,
    endFreq = 440,
    duration = 0.12,
    volume = 0.08,
    delay = 0
  }) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playJump() {
    playTone({
      type: "triangle",
      startFreq: 220,
      endFreq: 520,
      duration: 0.14,
      volume: 0.08
    });
  }

  function playLand() {
    playTone({
      type: "sine",
      startFreq: 130,
      endFreq: 48,
      duration: 0.1,
      volume: 0.11
    });
  }

  function playStep() {
    playTone({
      type: "triangle",
      startFreq: 150 + Math.random() * 35,
      endFreq: 75,
      duration: 0.045,
      volume: 0.03
    });
  }

  function playRelic() {
    // Pequeno acorde dourado misterioso ao examinar a relíquia
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone({
        type: "sine",
        startFreq: freq,
        endFreq: freq * 1.01,
        duration: 0.35,
        volume: 0.06,
        delay: i * 0.075
      });
    });
  }

  function playDialogueBlip() {
    playTone({
      type: "triangle",
      startFreq: 460,
      endFreq: 540,
      duration: 0.05,
      volume: 0.035
    });
  }

  return {
    unlock,
    isMuted,
    toggleMute,
    playJump,
    playLand,
    playStep,
    playRelic,
    playDialogueBlip
  };
})();
