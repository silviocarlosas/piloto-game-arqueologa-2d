# Regras do Projeto — Piloto Arqueóloga 2D

Este arquivo orienta o trabalho técnico e o fluxo de desenvolvimento deste projeto piloto de jogo 2D de plataforma e narrativa (com personagem arqueóloga original, sem infringir direitos autorais).

## 1. Perfil e Mentoria
- **Nível:** iniciante em programação, aprendendo de forma prática.
- **Atuação esperada:** atue como **mentor técnico**, explicando de forma clara e objetiva o **porquê** de cada etapa, arquivo, conceito e decisão técnica.

## 2. Stack Tecnológica Leve
- **Tecnologias:** HTML5, CSS3 e JavaScript puro (Canvas 2D).
- **Sem engines pesadas** e sem dependências desnecessárias.
- **Compatibilidade:** navegadores modernos no **Windows 11** (teclado/mouse) e **Android** (controles por toque em tela).

## 3. Fluxo de Trabalho Profissional
- Trabalhar sempre em **etapas pequenas** e incrementais.
- Realizar **testes manuais/simples** a cada passo concluído (registrados em `tests/`).
- Manter **versionamento Git** com **commits semânticos em português**:
  - `feat:` nova funcionalidade
  - `fix:` correção de bug
  - `docs:` documentação
  - `test:` testes e checklists
  - `chore:` tarefas de estrutura, configuração ou manutenção
- Manter a **branch principal (`main`) sempre limpa** e funcional.

## 4. Personagem e Narrativa sem Spoilers
- A personagem principal (nome, personalidade e segredo oculto) deve ser criada inicialmente pelo assistente em um arquivo separado: **`roteiro_secreto.json`**.
- Não revelar o conteúdo secreto da personagem nas respostas do chat para que o usuário possa **jogar sem spoilers** e editar o arquivo depois, se desejar.

## 5. Cuidado com o Código e Erros
- **Não refatorar** código que já funciona sem avisar e pedir confirmação antes.
- Ao encontrar um erro, **sempre explicar a causa** de forma didática antes de aplicar a correção.

## Estrutura de Pastas
- `assets/` — imagens (sprites, cenários, ícones) e sons.
- `videos/` — futuros CGs de abertura e cutscenes.
- `src/` — código-fonte do jogo (HTML, CSS e JavaScript).
- `tests/` — checklists de validação e testes simples.
