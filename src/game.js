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

function render() {
  drawBackground();
  drawPlatforms();
  drawPlayer();

  // Rótulo discreto no canto indicando o estado do protótipo
  ctx.fillStyle = "rgba(244, 236, 225, 0.85)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("Protótipo 0.1 — Canvas 2D", 16, 26);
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

// Inicia o loop
requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  gameLoop(timestamp);
});
