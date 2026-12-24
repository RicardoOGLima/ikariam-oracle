# DECISIONS — Ikariam Oracle

Registro de decisões de arquitetura, escopo e requisitos. Cada decisão tem ID, data, contexto, decisão, alternativas e consequências. Decisões não são apagadas; quando mudam, uma nova entrada substitui a anterior e aponta para ela.

---

## D-001 — Nome do projeto: Ikariam Oracle
- **Data:** 23/12/2026
- **Contexto:** os documentos originais (README, AGENTS.md, docs/) usam o nome provisório STRATEGOS.
- **Decisão:** o projeto se chama **Ikariam Oracle**, por decisão do usuário. Onde os documentos originais dizem "STRATEGOS"/"Strategos", leia-se Ikariam Oracle. Os documentos de design não foram reescritos (só a linha de missão do AGENTS.md foi ajustada).
- **Observação:** "Ikariam" é marca registrada da Gameforge. Para uso pessoal não há problema; se o repositório ou os instaladores forem públicos, deixar claro que é um projeto de fã, não oficial, sem assets do jogo.

## D-002 — Stack: Tauri 2 + React/TypeScript (substitui WPF/.NET de docs/02)
- **Data:** 23/12/2026
- **Contexto:** o ambiente tem Node 22, Rust (MSVC), Build Tools VS 2022 e WebView2 159. O .NET SDK não está instalado. Requisitos: navegador integrado, interface rica com animações, instalação simples e atualização automática pelo GitHub.
- **Decisão:** Tauri 2 (WebView2/Edge no Windows) + React + TypeScript + Vite + Tailwind CSS + Motion. Rust só para a casca (janela, webviews, atualização). Os motores de cálculo ficam em TypeScript puro, testáveis sem navegador nem rede.
- **Alternativas:** Electron (Chromium embutido e mais maduro, mas o navegador só é atualizado quando nós lançamos versão, o UA contém "Electron" e o instalador tem ~90 MB); WPF/.NET + Velopack (exige instalar o SDK e a UI é mais trabalhosa); Next.js (num app desktop só serve como export estático; o visual vem de Tailwind/shadcn/Motion, que funcionam igual com Vite).
- **Plano B:** se as duas webviews na mesma janela (API `unstable` do Tauri) falharem, trocar a casca por Electron e manter painel e motores.
- **Consequências:** a feature `unstable` do Tauri fica ativada. É preciso testar a cada atualização do Tauri.

## D-003 — Layout: jogo e painel na mesma janela, sem ponte de dados
- **Data:** 23/12/2026
- **Decisão:** uma janela com duas webviews filhas:
  - `panel`: interface do Oracle, local, com IPC restrito aos comandos da casca;
  - `game`: site oficial, sem IPC, sem scripts injetados e sem leitura do DOM.
- O React mede a área reservada ao jogo e a casca Rust posiciona a webview `game` nesse retângulo. Voltar, avançar e recarregar usam a API nativa do WebView2 (`GoBack`, `GoForward`, `Reload`), não `eval` na página.
- **Consequências:** o jogo roda num perfil WebView2 próprio do app, separado do Edge do usuário. Cookies e sessão ficam só no perfil do WebView2 e nunca são lidos pelo app.

## D-004 — Recursos estilo Premium e leitura de dados (decisão em aberto)
- **Data:** 23/12/2026
- **Contexto:** o usuário quer visão consolidada das cidades (substituir a planilha do pai), leitura da tela/DOM e importação do IkaExport. Hoje o AGENTS.md mantém leitura de DOM e integração de extensões desativadas até a resposta da Gameforge. Os Termos proíbem ferramentas de extração de dados, e o administrador do fórum (2023) proíbe scripts que "simulem Premium" ou automatizem ações, mas tolera outros scripts por conta e risco do jogador.
- **Decisão provisória:**
  - visão consolidada alimentada por dados que o jogador informa (manual, colar texto, arquivo) entra no escopo, porque substitui a planilha do pai;
  - fila automática de construção e qualquer ação no jogo ficam fora;
  - leitura de DOM/tela fica **desligada** como módulo opcional ("Leitor de página") até a resposta da Gameforge ou até o usuário mudar explicitamente o AGENTS.md;
  - importação de XLSX do IkaExport fica planejada, dependente de arquivo de exemplo.
- **Ação:** rascunho de ticket para o suporte preparado e pendente de envio pelo usuário.
- **Código de terceiros:** o RandGor/IkaEasy não tem licença declarada no GitHub (verificado em 23/12/2026), então o código dele não será copiado.

## D-005 — Navegação Lobby → Mundo via `SetNewWindow` com lobby oculto
- **Data:** 23/12/2026
- **Contexto:** o lobby da Gameforge abre o mundo via `window.open(...)` e exige receber uma referência real de janela (`window.opener`), exibindo *"Por favor, não feche a guia original!"* se o popup for negado ou se o lobby navegar para fora.
- **Decisão:** pré-criar uma webview filha `game` (oculta, `about:blank`, mesmo `data_directory` `game-profile`) e, no evento `NewWindowRequested` do `lobby`, entregar o `ICoreWebView2` de `game` via `args.SetNewWindow(...)` + `args.SetHandled(true)`. O `lobby` é ocultado (`hide()`) e permanece vivo em segundo plano; o botão Home/Lobby alterna de volta para ele. Popups externos (como login Google) continuam abrindo normalmente.
- **Resultado:** validado no mundo Athena (`s82-br.ikariam.gameforge.com`, versão observada `v17.7.0`).

## D-006 — Leitura passiva da tela aberta do jogo
- **Data:** 23/12/2026
- **Contexto:** o usuário solicitou remover do `AGENTS.md` o bloqueio à leitura passiva do jogo aberto, assumindo a decisão de ler os dados visíveis na tela para alimentar o painel sem digitação manual.
- **Decisão:** habilitar leitura passiva **somente-leitura** exclusivamente nos servidores de jogo (`s*-*.ikariam.gameforge.com`, nunca no lobby ou em telas de login), via `ICoreWebView2::ExecuteScript` disparado pelo Rust sem expor IPC à webview do jogo. Nunca automatiza cliques/ações, nunca faz requisições extras e nunca lê cookies, senhas ou tokens. O usuário pode ligar/desligar nas configurações.

## D-007 — Distribuição e atualização automática via GitHub Releases
- **Data:** 23/12/2026
- **Contexto:** o aplicativo precisa ser instalado facilmente no PC do pai e receber atualizações automáticas sem intervenção manual.
- **Decisão:** instalador Windows NSIS (`currentUser`, sem exigir admin) + `tauri-plugin-updater` apontando para `https://github.com/RicardoOGLima/ikariam-oracle/releases/latest/download/latest.json`, assinado via GitHub Actions (`.github/workflows/release.yml`) a cada tag `v*`. A chave privada `.tauri-signing.key` permanece fora do repositório (`.gitignore` + GitHub Secret `TAURI_SIGNING_PRIVATE_KEY`).
