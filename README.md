# STRATEGOS

> Centro de inteligência estratégica pessoal para Ikariam — projeto independente, local e não oficial.

**Plano de desenvolvimento v0.1 | 23/12/2026**

## Objetivo

Construir um aplicativo Windows, em português, para um jogador administrar seu império, jogar pelo navegador integrado, acompanhar a economia e analisar batalhas. O presente deve ser utilizável desde a primeira entrega; a inteligência cresce com dados e validação, sem exigir que o jogador programe ou mantenha planilhas.

O valor está em quatro capacidades integradas:

1. Jogar normalmente em um navegador incorporado, com uma experiência própria e organizada.
2. Consolidar dados históricos de cidades, recursos, edifícios, exército, pesquisas e relatórios de combate, sempre com timestamp e procedência.
3. Planejar o desenvolvimento econômico e militar com cálculos explicáveis.
4. Simular batalhas e comparar perdas previstas com resultados reais, permitindo ajustes manuais e futura calibração do modelo.

## Como começar com o Antigravity

1. Extraia o pacote em uma pasta nova, por exemplo Documentos\Strategos.
2. Abra essa pasta como workspace do Antigravity.
3. Leia AGENTS.md e todos os documentos em docs. Eles são a especificação inicial.
4. Use PROMPT_KICKOFF.md como primeira instrução para o agente.
5. Execute o Marco M0 (diagnóstico do ambiente) e o Marco M1 (navegador funcional), conforme o roadmap.
6. Não pule os gates de validação. Um resultado incerto deve ser rotulado como hipótese.

## Índice

| Arquivo | Finalidade |
|---|---|
| AGENTS.md | Contrato de trabalho do agente, limites e padrões |
| PROMPT_KICKOFF.md | Prompt inicial para iniciar o projeto |
| docs/01_PRODUTO_UX.md | Requisitos, experiência e prioridades |
| docs/02_ARQUITETURA.md | Stack, módulos, integração, privacidade |
| docs/03_DADOS_E_IMPORTACAO.md | Modelo relacional, snapshots, coleta e relatórios |
| docs/04_BATTLE_ENGINE.md | Modelo matemático, regras, hipóteses e simulação |
| docs/05_ECONOMY_ENGINE.md | Economia, estoque, ouro, logística, construção e otimização |
| docs/06_VALIDACAO_E_APRENDIZADO.md | Comparação simulado x real, métricas e calibração |
| docs/07_ROADMAP_E_ACEITE.md | Marcos de desenvolvimento e testes de aceite |
| docs/08_RESEARCH_E_BENCHMARKS.md | Fontes, versões, inconsistências e perguntas abertas |

## Estado atual

Este pacote é um plano executável de trabalho, não um programa pronto. Não há simulação validada nem integração testada com conta real. Os exemplos numéricos são ilustrativos ou identificados com sua fonte. Não há credenciais, dados pessoais ou assets do jogo.

Prioridade: entregar navegador integrado e importação controlada desde o começo; evoluir em paralelo o motor econômico e o motor de simulação.

## Como publicar novas versões (atualização automática para o jogador)

O aplicativo usa atualização automática via **GitHub Releases** (`RicardoOGLima/ikariam-oracle`). Para que o PC do jogador receba a nova versão com 1 clique:

1. Atualizar o número de versão (ex.: `0.1.0` → `0.1.1`) em **todos** os três arquivos:
   - `app/src-tauri/tauri.conf.json` (`"version"`)
   - `app/src-tauri/Cargo.toml` (`version = "..."`)
   - `app/package.json` (`"version"`)
2. Rodar os testes (`cd app && npm test`) e atualizar `STATUS.md`.
3. Commitar, criar a tag correspondente e enviar ao GitHub:
   ```powershell
   git add .
   git commit -m "Release v0.1.1"
   git push
   git tag v0.1.1
   git push --tags
   ```
4. O workflow `.github/workflows/release.yml` compila o instalador NSIS, assina com `TAURI_SIGNING_PRIVATE_KEY` e publica o `latest.json`. Ao abrir o app, o jogador vê o botão **Atualizar** no topo.
