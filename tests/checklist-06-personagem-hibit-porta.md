# Checklist 06 — Protagonista Hi-bit 32×48 e Porta de Pedra na Montanha

Data: 22/12/2026  
Arquivos desta etapa: `assets/player_*.png` (32×48), `assets/door_closed.png`, `assets/door_open.png`, `src/audio.js`, `src/game.js`

## Protagonista Hi-bit 32×48
- [ ] A personagem está mais detalhada e nítida (chapéu com aba e faixa dourada, olho com brilho, lenço vermelho, mochila com colchonete enrolado, alça diagonal, fivela e botas).
- [ ] Todos os 4 quadros (`idle`, `walk1`, `walk2`, `jump`) alternam suavemente e viram de lado corretamente.

## Porta de Pedra na Montanha (Gancho da Fase 2)
- [ ] Na margem direita, na linha do chão, aparece a porta de pedra **fechada** esculpida em uma montanha (`door_closed.png`).
- [ ] Ao chegar perto da porta **antes** de pegar o artefato, aparece `E / ✦ Examinar` e ao interagir surge a dica de que a porta está selada.
- [ ] Ao subir, examinar o artefato e **terminar todas as falas**, a porta **abre sozinha** (`door_open.png`) com:
  - som grave de pedra deslizando (`playDoorOpen`),
  - poeira subindo na base e faíscas douradas,
  - brilho quente pulsante saindo de dentro da passagem.
- [ ] Ao chegar perto da porta **aberta**, aparece `E / ✦ Entrar (Fase 2)` e ao interagir surge a narrativa final com o gancho para a Fase 2.

## Regressão (Windows 11 e Android)
- [ ] Movimento, pulo, passos, voz `pt-BR`, parallax e tochas continuam funcionando normalmente.
