# Checklist 02 — Narrativa (`roteiro_secreto.json`) e Relíquia Interativa

Data: 22/12/2026  
Como abrir para `fetch()` funcionar: **servidor local** (ex.: extensão **Live Server** no VS Code, `python -m http.server`, ou GitHub Pages) acessando `src/index.html`.

## Windows 11 (Navegador)
- [ ] Ao abrir via servidor local (HTTP), a caixa de diálogo inicial aparece automaticamente com a introdução da personagem.
- [ ] Clicar em **Continuar ▶** ou apertar `E`, `Enter` ou `Espaço` avança as falas e fecha a caixa ao final.
- [ ] Enquanto a caixa de diálogo está aberta, a personagem não anda nem pula sozinha.
- [ ] Subindo nas 3 plataformas, há uma relíquia brilhante flutuando na plataforma mais alta.
- [ ] Ao chegar perto da relíquia, aparece o aviso `E / ✦ Examinar`.
- [ ] Pressionar `E` ou `Enter` perto da relíquia abre os diálogos da relíquia carregados de `roteiro_secreto.json`.
- [ ] Após examinar, a cor da relíquia muda levemente indicando que já foi inspecionada.

## Android / Tela Estreita
- [ ] O botão `✦` aparece ao lado do botão de pulo.
- [ ] Tocar em `✦` perto da relíquia abre a caixa de diálogo.
- [ ] A caixa de diálogo fica legível e o botão **Continuar ▶** é fácil de tocar.

## Teste de Segurança (opcional)
- [ ] Abrindo `src/index.html` com duplo clique direto (`file://`), o jogo **não quebra** e mostra um aviso amigável explicando por que o JSON precisa de servidor local.

## Resultado / Observações
- Anote se o texto ficou confortável de ler no PC e no Android:
  - _Observações..._
