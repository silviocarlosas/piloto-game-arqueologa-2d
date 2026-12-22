// ==========================================================
// Piloto Arqueóloga 2D — Base do Jogo (Etapa 1: Movimento)
// ==========================================================

// 1. Pegamos o elemento <canvas> do HTML e seu contexto de desenho 2D
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Resolução lógica interna fixa (16:9).
// Por quê? Assim a física e o tamanho das plataformas são idênticos
// tanto no monitor do PC quanto na tela de um celular Android.
const WORLD_WIDTH = canvas.width;   // 960
const WORLD_HEIGHT = canvas.height; // 540

// 2. Constantes de física (fáceis de ajustar para testar a sensação do jogo)
const GRAVITY = 1500;     // pixels por segundo²
const MOVE_SPEED = 280;   // velocidade horizontal (px/s)
const JUMP_FORCE = -620;  // impulso negativo porque o eixo Y cresce para baixo

// 3. Estado da personagem (por enquanto representada por um bloco simples)
const player = {
  x: 120,
  y: 360,
  width: 36,
  height: 54,
  vx: 0,
  vy: 0,
  grounded: false,
  facing: 1 // 1 = direita, -1 = esquerda
};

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

let storyData = null;
let dialogueQueue = [];
let dialogueIndex = 0;
let isDialogueOpen = false;
let elapsedTime = 0;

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
  dialogueAuthor.textContent = line.autor || "Narrador";
  dialogueText.textContent = line.texto || "";
  btnNextDialogue.textContent =
    dialogueIndex < dialogueQueue.length - 1 ? "Continuar ▶" : "Fechar ✕";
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
}

function triggerAction() {
  if (isDialogueOpen) {
    advanceDialogue();
    return;
  }

  if (isNearRelic()) {
    if (storyData && storyData.reliquia_01 && storyData.reliquia_01.dialogos) {
      relic.examined = true;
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

btnNextDialogue.addEventListener("click", advanceDialogue);
if (btnAction) {
  btnAction.addEventListener("pointerdown", (event) => {
    event.preventDefault();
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

  // Pulo (apenas quando está apoiada no chão/plataforma)
  if (input.jump && player.grounded) {
    player.vy = JUMP_FORCE;
    player.grounded = false;
  }

  // Aplica gravidade
  player.vy += GRAVITY * dt;

  // Move na horizontal e impede sair da tela
  player.x += player.vx * dt;
  if (player.x < 0) player.x = 0;
  if (player.x + player.width > WORLD_WIDTH) {
    player.x = WORLD_WIDTH - player.width;
  }

  // Guarda a posição inferior anterior para detectar aterrissagem de cima para baixo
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
      break;
    }
  }
}

// ==========================================================
// Desenho da Cena (render)
// ==========================================================
function drawBackground() {
  // Gradiente simples simulando entardecer sobre ruínas
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, "#241b33");
  sky.addColorStop(0.55, "#5c3b47");
  sky.addColorStop(1, "#c87d55");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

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
}

function drawPlatforms() {
  for (const plat of platforms) {
    if (plat.type === "ground") {
      ctx.fillStyle = "#3c2f27";
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = "#6e5540";
      ctx.fillRect(plat.x, plat.y, plat.width, 8);
    } else {
      ctx.fillStyle = "#5c4d41";
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = "#917a63";
      ctx.fillRect(plat.x, plat.y, plat.width, 5);
    }
  }
}

function drawPlayer() {
  // Corpo provisório da arqueóloga
  ctx.fillStyle = "#d99b52";
  ctx.fillRect(player.x, player.y + 16, player.width, player.height - 16);

  // Cabeça
  ctx.fillStyle = "#f2cfb1";
  ctx.fillRect(player.x + 8, player.y + 4, 20, 14);

  // Chapéu de exploração simples
  ctx.fillStyle = "#4d3525";
  ctx.fillRect(player.x + 2, player.y, 32, 6);
  ctx.fillRect(player.x + 8, player.y - 6, 20, 7);

  // Olho indicando a direção para onde ela está olhando
  ctx.fillStyle = "#1d1410";
  const eyeX = player.facing === 1 ? player.x + 22 : player.x + 11;
  ctx.fillRect(eyeX, player.y + 9, 3, 3);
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

  // Disco antigo de bronze/ouro
  ctx.fillStyle = relic.examined ? "#b89f6d" : "#f0b94f";
  ctx.beginPath();
  ctx.arc(rx, ry, relic.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rx, ry, relic.radius - 4, 0, Math.PI * 1.5);
  ctx.stroke();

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
  drawPlayer();

  // Rótulo discreto no canto indicando o estado do protótipo
  ctx.fillStyle = "rgba(244, 236, 225, 0.85)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("Protótipo 0.2 — Narrativa & Relíquia", 16, 26);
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
