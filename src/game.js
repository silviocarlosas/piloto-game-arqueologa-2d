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
  relic: loadSprite("../assets/relic.png")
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
}

function triggerAction() {
  if (isDialogueOpen) {
    advanceDialogue();
    return;
  }

  if (isNearRelic()) {
    if (storyData && storyData.reliquia_01 && storyData.reliquia_01.dialogos) {
      relic.examined = true;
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
  // Gradiente simulando entardecer sobre ruínas
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, "#241b33");
  sky.addColorStop(0.55, "#5c3b47");
  sky.addColorStop(1, "#c87d55");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Sol baixo suave ao fundo
  const sunX = 760;
  const sunY = 175;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 140);
  sunGlow.addColorStop(0, "rgba(255, 224, 150, 0.8)");
  sunGlow.addColorStop(0.4, "rgba(235, 145, 92, 0.35)");
  sunGlow.addColorStop(1, "rgba(235, 145, 92, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
  ctx.fill();

  // Silhueta suave de colinas/ruínas ao fundo
  ctx.fillStyle = "rgba(28, 20, 32, 0.45)";
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.lineTo(140, 330);
  ctx.lineTo(290, 380);
  ctx.lineTo(480, 290);
  ctx.lineTo(680, 360);
  ctx.lineTo(840, 310);
  ctx.lineTo(WORLD_WIDTH, 355);
  ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
  ctx.lineTo(0, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Coluna antiga quebrada ao fundo (dá clima de sítio arqueológico)
  ctx.fillStyle = "rgba(32, 22, 34, 0.55)";
  ctx.fillRect(110, 370, 22, 100);
  ctx.fillRect(104, 364, 34, 8);
  ctx.fillRect(150, 405, 20, 65);
  ctx.fillRect(580, 390, 24, 80);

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

function drawPlatforms() {
  for (const plat of platforms) {
    if (plat.type === "ground") {
      ctx.fillStyle = "#3c2f27";
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = "#6e5540";
      ctx.fillRect(plat.x, plat.y, plat.width, 8);
      // Pequenos blocos e linhas de pedra no chão
      ctx.strokeStyle = "rgba(25, 18, 14, 0.38)";
      ctx.lineWidth = 2;
      for (let bx = 0; bx < plat.width; bx += 64) {
        ctx.beginPath();
        ctx.moveTo(bx, plat.y + 8);
        ctx.lineTo(bx, plat.y + plat.height);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(130, 140, 82, 0.35)";
      for (let mx = 22; mx < plat.width; mx += 110) {
        ctx.fillRect(mx, plat.y, 26, 4);
      }
    } else {
      // Sombra sutil sob a plataforma suspensa
      ctx.fillStyle = "rgba(12, 8, 16, 0.28)";
      ctx.fillRect(plat.x + 4, plat.y + plat.height, plat.width - 8, 6);

      ctx.fillStyle = "#5c4d41";
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = "#917a63";
      ctx.fillRect(plat.x, plat.y, plat.width, 5);
      // Junções de pedra talhada
      ctx.strokeStyle = "rgba(32, 24, 20, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plat.x + plat.width * 0.36, plat.y + 5);
      ctx.lineTo(plat.x + plat.width * 0.36, plat.y + plat.height);
      ctx.moveTo(plat.x + plat.width * 0.7, plat.y + 5);
      ctx.lineTo(plat.x + plat.width * 0.7, plat.y + plat.height);
      ctx.stroke();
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
    // Renderiza o sprite PNG 24x32 em escala 2x (48x64) com pixels nítidos
    const drawW = 48;
    const drawH = 64;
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
  drawRelic();
  drawParticles();
  drawPlayer();

  // Rótulo discreto no canto indicando o estado do protótipo
  ctx.fillStyle = "rgba(244, 236, 225, 0.85)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("Protótipo 0.4 — Pixel Art PNG & Voz", 16, 26);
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
