# STATUS — Ikariam Oracle

Última atualização: 23/12/2026

## Ambiente verificado (23/12/2026)

| Item | Versão / estado |
|---|---|
| Windows | 11, build 26300 |
| Node / npm | 22.24.0 / 11.7.0 |
| Git | 2.56.0 (Git Credential Manager configurado) |
| Rust | 1.92.0, toolchain stable-x86_64-pc-windows-msvc |
| MSVC | Build Tools do Visual Studio 2022 |
| WebView2 Runtime | 159.0.4402.78 |
| .NET | só runtimes 8.0 (sem SDK), não é necessário com a stack D-002 |
| GitHub CLI / MCP | ausentes |

## Marcos

| Marco | Estado | Observação |
|---|---|---|
| Planejamento e estudo do jogo | DONE | Proposta e stack definidas (DECISIONS D-001..D-005) |
| v0.0 Spike: janela jogo + painel | DONE | Login, lobby oculto e abertura do mundo Athena (v17.7.0) validados na mesma janela |
| v0.1 "Presente" (simulador terrestre, calculadoras, cidades, leitor passivo, testes) | DONE | Motores + UI + leitura passiva somente-leitura (D-006) + 11 testes unitários passando; falta configurar auto-update GitHub |
| v0.2 "Império" (persistência SQLite, projeções 24h/7d por cidade, backup) | NOT_STARTED | |
| v0.3 "Diário de guerra" (colar relatório, comparar previsto × real) | NOT_STARTED | Aguardando 2–3 relatórios reais de amostra |
| Autorização Gameforge (leitura de página / IkaExport) | PENDENTE | Ticket redigido, não enviado; leitura de DOM permanece desligada conforme AGENTS.md |

## Testes

| Teste | Estado | Evidência |
|---|---|---|
| Testes unitários (`npm test` / Vitest) | PASS | 11/11 testes passando (`economy.test.ts`: 7, `battleLand.test.ts`: 4) |
| Build do frontend (`npm run build`) | PASS | `tsc && vite build` sem erros (`dist/` gerado) |
| Build release standalone (`npx tauri build --no-bundle`) | PASS | `app/src-tauri/target/release/ikariam-oracle.exe` (v0.1.0) |
| Instalador NSIS assinado (`npx tauri build`) | PASS | `Ikariam Oracle_0.1.0_x64-setup.exe` (2,73 MiB) + `.sig` gerados; auto-update configurado |
| Webview do jogo + SetNewWindow | PASS | Lobby oculto + mundo Athena (`v17.7.0`) na mesma janela |
| Validação do simulador contra relatórios reais | NOT_TESTED | Aguardando amostras reais do usuário |

## Riscos

- Leitura automática do DOM continua desligada por regra do `AGENTS.md` e Termos da Gameforge até autorização ou decisão explícita do usuário.
- Instalador sem assinatura digital mostra o aviso do SmartScreen na primeira instalação.

## Próximo passo

1. Definir com o usuário a questão da coleta (aguardar resposta da Gameforge ao ticket, usar importação IkaExport/Ctrl+V, ou alterar explicitamente o `AGENTS.md`).
2. Configurar GitHub Releases + `@tauri-apps/plugin-updater` para o pai instalar e receber atualizações automáticas.
3. Coletar 2–3 relatórios reais de batalha para implementar a aba **Diário**.
