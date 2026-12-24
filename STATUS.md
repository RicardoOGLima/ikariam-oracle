# STATUS — Ikariam Oracle

Última atualização: 24/12/2026

## Ambiente verificado

| Item | Versão / estado |
|---|---|
| Windows | 11, build 26300 |
| Node / npm | 22.24.0 / 11.7.0 |
| Git | 2.56.0 (Git Credential Manager configurado) |
| Rust | 1.92.0, toolchain stable-x86_64-pc-windows-msvc |
| MSVC | Build Tools do Visual Studio 2022 |
| WebView2 Runtime | 159.0.4402.78 |

## Marcos

| Marco | Estado | Observação |
|---|---|---|
| v0.0 Spike: janela jogo + painel | DONE | Login, lobby oculto e abertura do mundo Athena (v17.7.0) validados na mesma janela |
| v0.1.0 "Presente" | DONE | Simulador terrestre, calculadoras econômicas, cidades, leitor passivo e auto-update GitHub |
| v0.2.0 "Marítimo & Diário" | DONE | Simulador marítimo (11 navios), Diário de Guerra (Previsto × Real + WAPE), leitor passivo expandido (todas as cidades + taxas) |
| v0.3.1 "Detalhe Ouro & Cenários" | DONE | Detalhe de rendimento/cientistas/manutenção no Império e botão "Puxar dados do Império" na Economia |
| v0.4.0 "Alertas & 3 Cenários" | DONE | Central de Alertas do Oráculo, barra de lotação de armazém, presets/botões rápidos e 3 cenários de sensibilidade no Simulador |

## Testes

| Teste | Estado | Evidência |
|---|---|---|
| Testes unitários (`npm test` / Vitest) | PASS | 17/17 testes passando (`economy.test.ts`: 7, `battleLand.test.ts`: 4, `v02.test.ts`: 4, `v04.test.ts`: 2) |
| Build do frontend (`npm run build`) | PASS | `tsc && vite build` sem erros (`dist/` gerado) |
| Instalador NSIS assinado v0.4.0 (`npx tauri build`) | PASS | `Ikariam Oracle_0.4.0_x64-setup.exe` + `.sig` gerados |
| Webview do jogo + SetNewWindow | PASS | Lobby oculto + mundo Athena (`v17.7.0`) na mesma janela |
| Validação do simulador contra relatórios reais | NOT_TESTED | Aguardando amostras reais do usuário |

## Riscos

- Leitura automática do DOM (D-006) depende dos seletores/estrutura de `ikariam.model` na versão ativa do servidor.
- Instalador sem assinatura digital paga mostra aviso do SmartScreen na primeira instalação.

## Próximo passo

Testar a **v0.2.0** no jogo real, coletar 2–3 relatórios de combate reais para validar o parser/calibragem do Diário, e evoluir para persistência SQLite + backup local.
