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
    if (muted) {
      stopSpeech();
    }
    return muted;
  }

  // --- Voz nativa nas falas (Web Speech API / pt-BR) ---
  // Funciona direto no Windows 11 (Edge/Chrome) e no Android sem arquivos MP3 pesados.
  let cachedVoices = [];

  function loadVoices() {
    if (!("speechSynthesis" in window)) return [];
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
    return cachedVoices;
  }

  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function pickPortugueseVoice(author) {
    const voices = loadVoices();
    const ptBr = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("pt-br"));
    const ptAny = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("pt"));
    const pool = ptBr.length > 0 ? ptBr : ptAny;
    if (pool.length === 0) return null;

    const isNarrator = (author || "").toLowerCase().includes("narrador");
    if (isNarrator && pool.length > 1) {
      // Tenta usar uma segunda voz para diferenciar o narrador da protagonista
      return pool[1];
    }
    // Prefere vozes naturais/femininas comuns no Windows 11 e Android quando disponíveis
    const preferred = pool.find((v) =>
      /francisca|maria|luciana|fernanda|google português/i.test(v.name)
    );
    return preferred || pool[0];
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function speak(text, author = "") {
    if (muted || !text || !("speechSynthesis" in window)) return;
    // Ignora avisos técnicos do sistema
    const lowerAuthor = (author || "").toLowerCase();
    if (lowerAuthor === "aviso" || lowerAuthor === "sistema") return;

    try {
      stopSpeech();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "pt-BR";

      const voice = pickPortugueseVoice(author);
      if (voice) utterance.voice = voice;

      const isNarrator = lowerAuthor.includes("narrador");
      utterance.rate = isNarrator ? 0.94 : 1.02;
      utterance.pitch = isNarrator ? 0.88 : 1.05;
      utterance.volume = 0.95;

      window.speechSynthesis.speak(utterance);
    } catch (_) {}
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
    // Som de passo mais presente (pedra/terra seca) sem abafar a voz
    playTone({
      type: "triangle",
      startFreq: 165 + Math.random() * 40,
      endFreq: 68,
      duration: 0.06,
      volume: 0.078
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

  function playDoorOpen() {
    // Som grave de pedra deslizando + eco misterioso da passagem se abrindo
    playTone({
      type: "sawtooth",
      startFreq: 72,
      endFreq: 42,
      duration: 0.85,
      volume: 0.055
    });
    playTone({
      type: "triangle",
      startFreq: 110,
      endFreq: 58,
      duration: 0.75,
      volume: 0.08,
      delay: 0.08
    });
    playTone({
      type: "sine",
      startFreq: 392,
      endFreq: 523.25,
      duration: 0.45,
      volume: 0.04,
      delay: 0.45
    });
  }

  return {
    unlock,
    isMuted,
    toggleMute,
    speak,
    stopSpeech,
    playJump,
    playLand,
    playStep,
    playRelic,
    playDialogueBlip,
    playDoorOpen
  };
})();
