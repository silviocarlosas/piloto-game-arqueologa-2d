// ==========================================================
// Piloto Arqueóloga 2D — Base do Jogo (Etapa 1: Movimento)
// ==========================================================

// 1. Pegamos o elemento <canvas> do HTML e seu contexto de desenho 2D
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
// Mantém pixel art nítida ao escalar os sprites PNG
ctx.imageSmoothingEnabled = false;

// 1.1 Carregamento dos sprites PNG leves (pixel art em assets/)
function loadSprite(src) {
  const img = new Image();
  img.src = src;
  return img;
}

const sprites = {
  idle: loadSprite("../assets/player_idle.png"),
  walk1: loadSprite("../assets/player_walk1.png"),
  walk2: loadSprite("../assets/player_walk2.png"),
  jump: loadSprite("../assets/player_jump.png"),
  relic: loadSprite("../assets/relic.png"),
  pillar: loadSprite("../assets/pillar.png"),
  altar: loadSprite("../assets/altar.png"),
  bush: loadSprite("../assets/bush.png"),
  arch: loadSprite("../assets/arch.png"),
  torch1: loadSprite("../assets/torch_1.png"),
  torch2: loadSprite("../assets/torch_2.png"),
  doorClosed: loadSprite("../assets/door_closed.png"),
  doorOpen: loadSprite("../assets/door_open.png")
};

// Porta de pedra esculpida na montanha (na linha do chão, margem direita)
const mountainDoor = {
  x: 832,
  y: 310, // 470 (chão) - 160 (altura 80px * escala 2)
  width: 128,
  height: 160,
  isOpen: false,
  pendingOpen: false
};

// Objetos decorativos da cena (em coordenadas do mundo 960x540)
const sceneProps = {
  arches: [{ x: 46, y: 366, scale: 2 }],
  pillars: [
    { x: 200, y: 374, scale: 2 },
    { x: 642, y: 374, scale: 2 }
  ],
  bushes: [
    { x: 14, y: 438, scale: 2 },
    { x: 356, y: 438, scale: 2 },
    { x: 560, y: 438, scale: 2 },
    { x: 774, y: 438, scale: 2 },
    { x: 256, y: 348, scale: 1.5 }
  ],
  torches: [
    { x: 162, y: 418, scale: 2 },
    { x: 486, y: 248, scale: 2 },
    { x: 716, y: 178, scale: 2 }
  ],
  altar: { x: 749, y: 194, scale: 2 } // Logo abaixo da relíquia (x=785, y=230)
};

function isSpriteReady(img) {
  return img && img.complete && img.naturalWidth > 0;
}

// Resolução lógica interna fixa (16:9).
// Por quê? Assim a física e o tamanho das plataformas são idênticos
// tanto no monitor do PC quanto na tela de um celular Android.
const WORLD_WIDTH = canvas.width;   // 960
const WORLD_HEIGHT = canvas.height; // 540

// 2. Constantes de física (fáceis de ajustar para testar a sensação do jogo)
const GRAVITY = 1500;     // pixels por segundo²
const MOVE_SPEED = 280;   // velocidade horizontal (px/s)
const JUMP_FORCE = -620;  // impulso negativo porque o eixo Y cresce para baixo

// 3. Estado da personagem (com campos extras para animação visual)
const player = {
  x: 120,
  y: 360,
  width: 36,
  height: 54,
  vx: 0,
  vy: 0,
  grounded: false,
  facing: 1, // 1 = direita, -1 = esquerda
  walkCycle: 0,
  stepTimer: 0,
  squashX: 1,
  squashY: 1
};

// 3.1 Partículas e poeira atmosférica (efeitos visuais leves)
const particles = [];
const dustMotes = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 47) % WORLD_WIDTH,
  y: 40 + ((i * 83) % (WORLD_HEIGHT - 120)),
  radius: 1 + (i % 3) * 0.7,
  speedX: 6 + (i % 4) * 3,
  phase: i * 0.9
}));

function spawnDustBurst(x, y, count = 6, color = "rgba(214, 184, 148, 0.85)") {
  for (let i = 0; i < count; i++) {
    const angle = Math.PI + (Math.random() - 0.5) * Math.PI;
    const speed = 35 + Math.random() * 75;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.6 - 18,
      size: 2.5 + Math.random() * 3,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      color
    });
  }
}

function spawnRelicBurst(x, y, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
    const speed = 45 + Math.random() * 95;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      size: 2.5 + Math.random() * 3,
      life: 0.6 + Math.random() * 0.35,
      maxLife: 0.95,
      color: i % 2 === 0 ? "#ffe38f" : "#f0b94f"
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  for (const m of dustMotes) {
    m.x += m.speedX * dt;
    if (m.x > WORLD_WIDTH + 10) m.x = -10;
  }
}

// 4. Plataformas provisórias da cena inicial (chão + degraus de ruína)
const platforms = [
  { x: 0, y: 470, width: WORLD_WIDTH, height: 70, type: "ground" },
  { x: 240, y: 380, width: 170, height: 22, type: "stone" },
  { x: 470, y: 300, width: 180, height: 22, type: "stone" },
  { x: 700, y: 230, width: 170, height: 22, type: "stone" }
];

// 4.1 Relíquia interativa no topo da plataforma mais alta
const relic = {
  x: 785,
  y: 185,
  radius: 13,
  examined: false
};

// 4.2 Estado do sistema narrativo (dados carregados de ../roteiro_secreto.json)
const dialogueBox = document.getElementById("dialogueBox");
const dialogueAuthor = document.getElementById("dialogueAuthor");
const dialogueText = document.getElementById("dialogueText");
const btnNextDialogue = document.getElementById("btnNextDialogue");
const btnAction = document.getElementById("btnAction");
const btnMute = document.getElementById("btnMute");

if (btnMute && typeof GameAudio !== "undefined") {
  btnMute.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    GameAudio.unlock();
    const isMuted = GameAudio.toggleMute();
    btnMute.textContent = isMuted ? "🔇" : "🔊";
    btnMute.setAttribute("aria-label", isMuted ? "Ativar som" : "Silenciar som");
  });
}

let storyData = null;
let dialogueQueue = [];
let dialogueIndex = 0;
let isDialogueOpen = false;
let elapsedTime = 0;
let audioUnlockedOnce = false;

function unlockAndSpeakPending() {
  if (typeof GameAudio === "undefined") return;
  GameAudio.unlock();
  if (!audioUnlockedOnce) {
    audioUnlockedOnce = true;
    // Se a fala inicial abriu antes do primeiro toque/tecla, toca agora
    if (isDialogueOpen && dialogueQueue[dialogueIndex]) {
      const line = dialogueQueue[dialogueIndex];
      GameAudio.speak(line.texto, line.autor);
    }
  }
}

function isNearRelic() {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  const dx = px - relic.x;
  const dy = py - relic.y;
  return Math.hypot(dx, dy) < 70;
}

function isNearDoor() {
  const px = player.x + player.width / 2;
  const py = player.y + player.height;
  // Perto da base da porta na linha do chão
  return px >= mountainDoor.x - 16 && px <= WORLD_WIDTH && py >= 380;
}

function showCurrentLine() {
  const line = dialogueQueue[dialogueIndex];
  if (!line) {
    closeDialogue();
    return;
  }
  const author = line.autor || "Narrador";
  const text = line.texto || "";
  dialogueAuthor.textContent = author;
  dialogueText.textContent = text;
  btnNextDialogue.textContent =
    dialogueIndex < dialogueQueue.length - 1 ? "Continuar ▶" : "Fechar ✕";

  // Lê a fala em voz alta (pt-BR) quando a voz estiver habilitada
  if (typeof GameAudio !== "undefined") {
    GameAudio.speak(text, author);
  }
}

function startDialogue(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return;
  dialogueQueue = lines;
  dialogueIndex = 0;
  isDialogueOpen = true;
  // Solta os controles de movimento enquanto lê
  input.left = false;
  input.right = false;
  input.jump = false;
  dialogueBox.classList.remove("hidden");
  showCurrentLine();
}

function advanceDialogue() {
  if (!isDialogueOpen) return;
  if (typeof GameAudio !== "undefined") GameAudio.playDialogueBlip();
  dialogueIndex += 1;
  if (dialogueIndex >= dialogueQueue.length) {
    closeDialogue();
  } else {
    showCurrentLine();
  }
}

function closeDialogue() {
  isDialogueOpen = false;
  dialogueQueue = [];
  dialogueIndex = 0;
  dialogueBox.classList.add("hidden");
  if (typeof GameAudio !== "undefined") {
    GameAudio.stopSpeech();
  }

  // Abre a porta de pedra da montanha logo após terminar as falas do artefato
  if (mountainDoor.pendingOpen && !mountainDoor.isOpen) {
    mountainDoor.pendingOpen = false;
    mountainDoor.isOpen = true;
    spawnDustBurst(mountainDoor.x + 56, 470, 14, "rgba(182, 152, 126, 0.9)");
    spawnDustBurst(mountainDoor.x + 76, 466, 10, "rgba(214, 184, 148, 0.85)");
    spawnRelicBurst(mountainDoor.x + 64, mountainDoor.y + 92, 16);
    if (typeof GameAudio !== "undefined") {
      GameAudio.playDoorOpen();
    }
  }
}

function triggerAction() {
  if (isDialogueOpen) {
    advanceDialogue();
    return;
  }

  if (isNearRelic()) {
    if (storyData && storyData.reliquia_01 && storyData.reliquia_01.dialogos) {
      relic.examined = true;
      if (!mountainDoor.isOpen) {
        mountainDoor.pendingOpen = true;
      }
      spawnRelicBurst(relic.x, relic.y, 18);
      if (typeof GameAudio !== "undefined") GameAudio.playRelic();
      startDialogue(storyData.reliquia_01.dialogos);
    } else {
      startDialogue([
        {
          autor: "Sistema",
          texto: "Roteiro secreto não carregado. Abra o jogo via servidor local (ex.: Live Server ou GitHub Pages)."
        }
      ]);
    }
    return;
  }

  if (isNearDoor()) {
    if (mountainDoor.isOpen) {
      spawnRelicBurst(mountainDoor.x + 64, mountainDoor.y + 96, 20);
      if (typeof GameAudio !== "undefined") GameAudio.playRelic();
      startDialogue([
        {
          autor: "Narrador",
          texto: "Uma brisa morna e antiga sopra de dentro da montanha. A passagem está livre..."
        },
        {
          autor: "Narrador",
          texto: "Fim da Fase 1! A continuação (Fase 2) será desbloqueada no próximo capítulo."
        }
      ]);
    } else {
      startDialogue([
        {
          autor: "Narrador",
          texto: "Uma porta de pedra selada, esculpida na montanha. O símbolo no centro lembra um disco solar..."
        }
      ]);
    }
  }
}

async function loadStory() {
  try {
    const response = await fetch("../roteiro_secreto.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    storyData = await response.json();
    if (Array.isArray(storyData.intro) && storyData.intro.length > 0) {
      startDialogue(storyData.intro);
    }
  } catch (error) {
    // Em file://, navegadores bloqueiam fetch() por segurança (CORS).
    console.warn("Não foi possível carregar roteiro_secreto.json:", error);
    startDialogue([
      {
        autor: "Aviso",
        texto: "Para carregar a narrativa de roteiro_secreto.json, abra o jogo usando um servidor local (Live Server, python -m http.server) ou pelo GitHub Pages."
      }
    ]);
  }
}

btnNextDialogue.addEventListener("click", () => {
  if (typeof GameAudio !== "undefined") GameAudio.unlock();
  audioUnlockedOnce = true;
  advanceDialogue();
});
if (btnAction) {
  btnAction.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (typeof GameAudio !== "undefined") GameAudio.unlock();
    audioUnlockedOnce = true;
    triggerAction();
  });
}

// 5. Estado dos controles (funciona igual para teclado e toque)
const input = {
  left: false,
  right: false,
  jump: false
};

// --- Eventos de Teclado (Windows 11 / PC) ---
function setKeyState(code, isPressed) {
  if (code === "ArrowLeft" || code === "KeyA") input.left = isPressed;
  if (code === "ArrowRight" || code === "KeyD") input.right = isPressed;
  if (code === "ArrowUp" || code === "KeyW" || code === "Space") input.jump = isPressed;
}

window.addEventListener("keydown", (event) => {
  unlockAndSpeakPending();
  // Evita que as setas ou Espaço façam a página rolar
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) {
    event.preventDefault();
  }

  // Interação com a relíquia ou avanço de diálogo
  if (event.code === "KeyE" || event.code === "Enter") {
    event.preventDefault();
    if (!event.repeat) triggerAction();
    return;
  }

  // Enquanto o diálogo estiver aberto, Espaço apenas avança a fala
  if (isDialogueOpen && event.code === "Space") {
    if (!event.repeat) advanceDialogue();
    return;
  }

  if (isDialogueOpen) return;
  setKeyState(event.code, true);
});

window.addEventListener("keyup", (event) => {
  setKeyState(event.code, false);
});

// --- Eventos de Toque (Android) ---
// Usamos "pointer events" porque funcionam tanto para dedo quanto para mouse.
function bindTouchButton(elementId, inputKey) {
  const button = document.getElementById(elementId);
  if (!button) return;

  const activate = (event) => {
    event.preventDefault();
    unlockAndSpeakPending();
    input[inputKey] = true;
    button.classList.add("is-active");
  };

  const deactivate = (event) => {
    event.preventDefault();
    input[inputKey] = false;
    button.classList.remove("is-active");
  };

  button.addEventListener("pointerdown", activate);
  button.addEventListener("pointerup", deactivate);
  button.addEventListener("pointercancel", deactivate);
  button.addEventListener("pointerleave", deactivate);
}

bindTouchButton("btnLeft", "left");
bindTouchButton("btnRight", "right");
bindTouchButton("btnJump", "jump");

// ==========================================================
// Atualização da Física (update)
// ==========================================================
function update(dt) {
  elapsedTime += dt;
  updateParticles(dt);

  // Suaviza o efeito de achatamento/esticamento (squash & stretch)
  player.squashX += (1 - player.squashX) * Math.min(dt * 12, 1);
  player.squashY += (1 - player.squashY) * Math.min(dt * 12, 1);

  // Mantém a personagem parada enquanto uma fala está na tela
  if (isDialogueOpen) return;

  // Movimento horizontal
  if (input.left && !input.right) {
    player.vx = -MOVE_SPEED;
    player.facing = -1;
  } else if (input.right && !input.left) {
    player.vx = MOVE_SPEED;
    player.facing = 1;
  } else {
    player.vx = 0;
  }

  // Animação de caminhada e som suave de passos
  if (player.grounded && Math.abs(player.vx) > 10) {
    player.walkCycle += dt * 11;
    player.stepTimer -= dt;
    if (player.stepTimer <= 0) {
      if (typeof GameAudio !== "undefined") GameAudio.playStep();
      player.stepTimer = 0.28;
    }
  } else {
    player.walkCycle = 0;
    player.stepTimer = 0.08;
  }

  // Pulo (apenas quando está apoiada no chão/plataforma)
  if (input.jump && player.grounded) {
    player.vy = JUMP_FORCE;
    player.grounded = false;
    player.squashX = 0.84;
    player.squashY = 1.18;
    spawnDustBurst(player.x + player.width / 2, player.y + player.height, 7);
    if (typeof GameAudio !== "undefined") GameAudio.playJump();
  }

  // Aplica gravidade
  player.vy += GRAVITY * dt;

  // Move na horizontal e impede sair da tela
  player.x += player.vx * dt;
  if (player.x < 0) player.x = 0;
  if (player.x + player.width > WORLD_WIDTH) {
    player.x = WORLD_WIDTH - player.width;
  }

  // Guarda estado anterior para detectar aterrissagem de cima para baixo
  const wasGrounded = player.grounded;
  const previousVy = player.vy;
  const previousBottom = player.y + player.height;

  // Move na vertical
  player.y += player.vy * dt;
  player.grounded = false;

  // Checa colisão com o topo de cada plataforma
  for (const plat of platforms) {
    const withinX =
      player.x + player.width > plat.x &&
      player.x < plat.x + plat.width;

    const landedOnTop =
      player.vy >= 0 &&
      previousBottom <= plat.y + 8 &&
      player.y + player.height >= plat.y;

    if (withinX && landedOnTop) {
      player.y = plat.y - player.height;
      player.vy = 0;
      player.grounded = true;
      if (!wasGrounded && previousVy > 180) {
        player.squashX = 1.18;
        player.squashY = 0.84;
        spawnDustBurst(player.x + player.width / 2, plat.y, 8);
        if (typeof GameAudio !== "undefined") GameAudio.playLand();
      }
      break;
    }
  }
}

// ==========================================================
// Desenho da Cena (render)
// ==========================================================
function drawBackground() {
  // Deslocamento sutil de parallax baseado na posição da arqueóloga
  const camOffset = player.x + player.width / 2 - WORLD_WIDTH / 2;
  const farX = -camOffset * 0.05;
  const midX = -camOffset * 0.14;

  // Gradiente simulando entardecer sobre ruínas antigas
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, "#1f162e");
  sky.addColorStop(0.45, "#4e3347");
  sky.addColorStop(0.78, "#9e5a49");
  sky.addColorStop(1, "#d48a59");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Nuvens finas ao entardecer (camada bem distante)
  ctx.fillStyle = "rgba(255, 206, 158, 0.14)";
  ctx.fillRect(110 + farX * 0.6, 84, 150, 12);
  ctx.fillRect(140 + farX * 0.6, 74, 90, 10);
  ctx.fillRect(460 + farX * 0.6, 112, 190, 12);
  ctx.fillRect(500 + farX * 0.6, 102, 105, 10);
  ctx.fillRect(790 + farX * 0.6, 70, 130, 10);

  // Sol baixo suave ao fundo (camada distante)
  const sunX = 740 + farX * 0.5;
  const sunY = 175;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 155);
  sunGlow.addColorStop(0, "rgba(255, 228, 158, 0.85)");
  sunGlow.addColorStop(0.4, "rgba(235, 145, 92, 0.35)");
  sunGlow.addColorStop(1, "rgba(235, 145, 92, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 155, 0, Math.PI * 2);
  ctx.fill();

  // Camada 1 (distante): montanhas + templo escalonado
  ctx.save();
  ctx.translate(farX, 0);
  ctx.fillStyle = "rgba(42, 28, 44, 0.55)";
  ctx.beginPath();
  ctx.moveTo(-60, 440);
  ctx.lineTo(120, 310);
  ctx.lineTo(270, 368);
  ctx.lineTo(440, 278);
  ctx.lineTo(630, 348);
  ctx.lineTo(820, 292);
  ctx.lineTo(1040, 355);
  ctx.lineTo(1040, WORLD_HEIGHT);
  ctx.lineTo(-60, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Pirâmide / templo distante recortado contra o pôr do sol
  ctx.fillStyle = "rgba(38, 24, 38, 0.68)";
  ctx.fillRect(670, 245, 140, 225);
  ctx.fillRect(692, 218, 96, 27);
  ctx.fillRect(712, 194, 56, 24);
  ctx.fillRect(726, 174, 28, 20);
  ctx.restore();

  // Camada 2 (média): muralha antiga, arcos ao longe e vegetação
  ctx.save();
  ctx.translate(midX, 0);
  ctx.fillStyle = "rgba(32, 22, 32, 0.65)";
  ctx.beginPath();
  ctx.moveTo(-80, 430);
  ctx.lineTo(90, 382);
  ctx.lineTo(230, 405);
  ctx.lineTo(390, 348);
  ctx.lineTo(540, 392);
  ctx.lineTo(740, 355);
  ctx.lineTo(910, 388);
  ctx.lineTo(1060, 365);
  ctx.lineTo(1060, WORLD_HEIGHT);
  ctx.lineTo(-80, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Silhueta de aqueduto/ruína média
  ctx.fillStyle = "rgba(28, 19, 28, 0.72)";
  ctx.fillRect(280, 360, 18, 110);
  ctx.fillRect(340, 360, 18, 110);
  ctx.fillRect(400, 360, 18, 110);
  ctx.fillRect(274, 352, 150, 12);
  ctx.fillRect(470, 396, 18, 74);
  ctx.fillRect(520, 408, 18, 62);
  ctx.restore();

  // Poeira dourada flutuando lentamente no ar
  for (const m of dustMotes) {
    const alpha = 0.25 + 0.25 * Math.sin(elapsedTime * 1.6 + m.phase);
    const driftY = Math.sin(elapsedTime * 0.9 + m.phase) * 6;
    ctx.fillStyle = `rgba(255, 232, 178, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y + driftY, m.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSceneProps() {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Arcos antigos de fundo no plano principal
  if (isSpriteReady(sprites.arch)) {
    for (const a of sceneProps.arches) {
      ctx.drawImage(
        sprites.arch,
        a.x,
        a.y,
        sprites.arch.naturalWidth * a.scale,
        sprites.arch.naturalHeight * a.scale
      );
    }
  }

  // Colunas quebradas
  if (isSpriteReady(sprites.pillar)) {
    for (const p of sceneProps.pillars) {
      ctx.drawImage(
        sprites.pillar,
        p.x,
        p.y,
        sprites.pillar.naturalWidth * p.scale,
        sprites.pillar.naturalHeight * p.scale
      );
    }
  }

  // Arbustos com musgo e flores
  if (isSpriteReady(sprites.bush)) {
    for (const b of sceneProps.bushes) {
      ctx.drawImage(
        sprites.bush,
        b.x,
        b.y,
        sprites.bush.naturalWidth * b.scale,
        sprites.bush.naturalHeight * b.scale
      );
    }
  }

  // Altar de pedra sob a relíquia
  if (isSpriteReady(sprites.altar)) {
    const al = sceneProps.altar;
    ctx.drawImage(
      sprites.altar,
      al.x,
      al.y,
      sprites.altar.naturalWidth * al.scale,
      sprites.altar.naturalHeight * al.scale
    );
  }

  // Tochas animadas com luz quente oscilando
  const torchFrame = Math.floor(elapsedTime * 6) % 2 === 0 ? sprites.torch1 : sprites.torch2;
  if (isSpriteReady(torchFrame)) {
    for (const t of sceneProps.torches) {
      const tw = torchFrame.naturalWidth * t.scale;
      const th = torchFrame.naturalHeight * t.scale;
      const flameX = t.x + tw / 2;
      const flameY = t.y + 8 * t.scale * 0.6;
      const flicker = 52 + Math.sin(elapsedTime * 11 + t.x) * 7;

      const glow = ctx.createRadialGradient(flameX, flameY, 4, flameX, flameY, flicker);
      glow.addColorStop(0, "rgba(255, 200, 96, 0.42)");
      glow.addColorStop(0.55, "rgba(235, 118, 48, 0.16)");
      glow.addColorStop(1, "rgba(235, 118, 48, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(flameX, flameY, flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(torchFrame, t.x, t.y, tw, th);
    }
  }

  // Porta de pedra esculpida na montanha (direita, na linha do chão)
  const doorSprite = mountainDoor.isOpen ? sprites.doorOpen : sprites.doorClosed;
  if (mountainDoor.isOpen) {
    const cx = mountainDoor.x + mountainDoor.width / 2 - 4;
    const cy = mountainDoor.y + mountainDoor.height - 28;
    const pulse = 58 + Math.sin(elapsedTime * 3.5) * 8;
    const portalGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, pulse);
    portalGlow.addColorStop(0, "rgba(255, 212, 118, 0.55)");
    portalGlow.addColorStop(0.55, "rgba(235, 148, 62, 0.2)");
    portalGlow.addColorStop(1, "rgba(235, 148, 62, 0)");
    ctx.fillStyle = portalGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isSpriteReady(doorSprite)) {
    ctx.drawImage(
      doorSprite,
      mountainDoor.x,
      mountainDoor.y,
      mountainDoor.width,
      mountainDoor.height
    );
  }

  // Aviso discreto quando a arqueóloga se aproxima da porta
  if (isNearDoor() && !isDialogueOpen) {
    const label = mountainDoor.isOpen ? "E / ✦  Entrar (Fase 2)" : "E / ✦  Examinar";
    const bx = mountainDoor.x + 60;
    const by = mountainDoor.y + 38;
    ctx.fillStyle = "rgba(22, 16, 26, 0.88)";
    ctx.fillRect(bx - 72, by - 26, 144, 24);
    ctx.strokeStyle = mountainDoor.isOpen ? "#ffe08a" : "#d99b52";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 72, by - 26, 144, 24);

    ctx.fillStyle = mountainDoor.isOpen ? "#ffe8a6" : "#f7d59c";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, bx, by - 10);
    ctx.textAlign = "left";
  }

  ctx.restore();
}

function drawPlatforms() {
  for (const plat of platforms) {
    if (plat.type === "ground") {
      // Base escura do solo antigo
      ctx.fillStyle = "#332620";
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      // Topo de pedra mais claro + borda
      ctx.fillStyle = "#6e5540";
      ctx.fillRect(plat.x, plat.y, plat.width, 9);
      ctx.fillStyle = "#8f7156";
      ctx.fillRect(plat.x, plat.y, plat.width, 3);
      // Tijolos alternados de pedra
      ctx.strokeStyle = "rgba(20, 14, 12, 0.48)";
      ctx.lineWidth = 2;
      for (let by = plat.y + 9; by < plat.y + plat.height; by += 20) {
        ctx.beginPath();
        ctx.moveTo(0, by);
        ctx.lineTo(plat.width, by);
        ctx.stroke();
      }
      for (let row = 0; row < 3; row++) {
        const yTop = plat.y + 9 + row * 20;
        const offset = row % 2 === 0 ? 0 : 32;
        for (let bx = offset; bx < plat.width; bx += 64) {
          ctx.beginPath();
          ctx.moveTo(bx, yTop);
          ctx.lineTo(bx, yTop + 20);
          ctx.stroke();
        }
      }
      // Manchas de musgo no chão
      ctx.fillStyle = "#5f7d45";
      for (let mx = 20; mx < plat.width; mx += 118) {
        ctx.fillRect(mx, plat.y, 28, 4);
        ctx.fillStyle = "#7ea15c";
        ctx.fillRect(mx + 4, plat.y, 14, 2);
        ctx.fillStyle = "#5f7d45";
      }
    } else {
      // Sombra sutil sob a plataforma suspensa
      ctx.fillStyle = "rgba(12, 8, 16, 0.32)";
      ctx.fillRect(plat.x + 5, plat.y + plat.height, plat.width - 10, 7);

      // Pedra principal e chanfro inferior
      ctx.fillStyle = "#4d3f35";
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = "#786250";
      ctx.fillRect(plat.x, plat.y, plat.width, 10);
      ctx.fillStyle = "#9c836b";
      ctx.fillRect(plat.x, plat.y, plat.width, 4);
      // Borda/contorno pixel art
      ctx.strokeStyle = "#1d1412";
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x, plat.y, plat.width, plat.height);
      // Junções de pedra talhada
      ctx.strokeStyle = "rgba(26, 18, 16, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plat.x + plat.width * 0.33, plat.y + 4);
      ctx.lineTo(plat.x + plat.width * 0.33, plat.y + plat.height);
      ctx.moveTo(plat.x + plat.width * 0.67, plat.y + 4);
      ctx.lineTo(plat.x + plat.width * 0.67, plat.y + plat.height);
      ctx.stroke();
      // Musgo e pequenas vinhas penduradas
      ctx.fillStyle = "#628246";
      ctx.fillRect(plat.x + 14, plat.y, 26, 4);
      ctx.fillRect(plat.x + plat.width - 36, plat.y, 22, 4);
      ctx.fillStyle = "#4d6b36";
      ctx.fillRect(plat.x + 20, plat.y + plat.height, 4, 10);
      ctx.fillRect(plat.x + plat.width - 28, plat.y + plat.height, 4, 14);
      ctx.fillRect(plat.x + plat.width - 22, plat.y + plat.height, 3, 7);
    }
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = Math.max(p.life / p.maxLife, 0);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  const isMoving = player.grounded && Math.abs(player.vx) > 10;

  // Escolhe qual quadro (frame) do sprite pixel art PNG exibir
  let sprite = sprites.idle;
  if (!player.grounded) {
    sprite = sprites.jump;
  } else if (isMoving) {
    sprite = Math.floor(player.walkCycle / 1.8) % 2 === 0 ? sprites.walk1 : sprites.walk2;
  }

  // Sombra de contato no chão quando apoiada
  if (player.grounded) {
    ctx.fillStyle = "rgba(18, 12, 18, 0.35)";
    ctx.beginPath();
    ctx.ellipse(player.x + player.width / 2, player.y + player.height, 17, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isSpriteReady(sprite)) {
    // Renderiza o sprite Hi-bit PNG 32x48 em escala 1.5x (48x72) com pixels nítidos
    const drawW = 48;
    const drawH = 72;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(player.x + player.width / 2, player.y + player.height + 5);
    ctx.scale(player.facing * player.squashX, player.squashY);
    ctx.drawImage(sprite, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
    return;
  }

  // Fallback simples enquanto os PNGs carregam
  ctx.fillStyle = "#d99b52";
  ctx.fillRect(player.x, player.y + 16, player.width, player.height - 16);
  ctx.fillStyle = "#f2cfb1";
  ctx.fillRect(player.x + 8, player.y + 4, 20, 14);
  ctx.fillStyle = "#543825";
  ctx.fillRect(player.x + 2, player.y, 32, 6);
}

function drawRelic() {
  const bob = Math.sin(elapsedTime * 3) * 4;
  const rx = relic.x;
  const ry = relic.y + bob;

  // Halo suave ao redor da relíquia
  const glow = ctx.createRadialGradient(rx, ry, 2, rx, ry, 30);
  glow.addColorStop(0, "rgba(255, 224, 140, 0.7)");
  glow.addColorStop(1, "rgba(255, 224, 140, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(rx, ry, 30, 0, Math.PI * 2);
  ctx.fill();

  // Disco antigo em pixel art PNG (16x16 em escala 2x = 32x32)
  if (isSpriteReady(sprites.relic)) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (relic.examined) ctx.globalAlpha = 0.72;
    ctx.drawImage(sprites.relic, rx - 16, ry - 16, 32, 32);
    ctx.restore();
  } else {
    ctx.fillStyle = relic.examined ? "#b89f6d" : "#f0b94f";
    ctx.beginPath();
    ctx.arc(rx, ry, relic.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#5c3d1e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx, ry, relic.radius - 4, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  // Aviso discreto quando a arqueóloga chega perto
  if (isNearRelic() && !isDialogueOpen) {
    ctx.fillStyle = "rgba(22, 16, 26, 0.85)";
    ctx.fillRect(rx - 62, ry - 48, 124, 24);
    ctx.strokeStyle = "#d99b52";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx - 62, ry - 48, 124, 24);

    ctx.fillStyle = "#f7d59c";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("E / ✦  Examinar", rx, ry - 32);
    ctx.textAlign = "left";
  }
}

function render() {
  drawBackground();
  drawPlatforms();
  drawSceneProps();
  drawRelic();
  drawParticles();
  drawPlayer();

  // Rótulo discreto no canto indicando o estado do protótipo
  ctx.fillStyle = "rgba(244, 236, 225, 0.85)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("Protótipo 0.6 — Hi-bit 32×48 & Porta", 16, 26);
}

// ==========================================================
// Loop Principal (Game Loop)
// ==========================================================
let lastTime = 0;

function gameLoop(timestamp) {
  // Calcula quantos segundos se passaram desde o último quadro (frame)
  const rawDt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  // Limita o dt para evitar que a personagem atravesse o chão se a aba travar
  const dt = Math.min(rawDt, 0.05);

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

// Inicia o carregamento do roteiro e o loop do jogo
loadStory();
requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  gameLoop(timestamp);
});
