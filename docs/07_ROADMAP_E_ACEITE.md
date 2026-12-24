# 07 — Roadmap, backlog e critérios de aceite

## Estratégia

O navegador estará no primeiro marco do produto, pois o objetivo é presentear um jogador, não entregar apenas um laboratório técnico. Os motores de combate e economia avançam de forma independente do navegador e das fontes automáticas; não deixar um bloqueio de coleta impedir toda a entrega.

Escopo inicial sem dados reais, sem instalação de extensões, sem login via agente. Usar fixtures DEMO e entrada voluntária. P0 = imprescindível para o primeiro uso, P1 = ampliação prioritária, P2 = evolução experimental. Prazos dependem do ambiente e testes; não prometer data sem estimativa do desenvolvedor.

## M0 — Preparação (P0)

- Inventariar ambiente (Windows, SDK .NET, WebView2 Runtime, Git, ferramentas de teste), permissões e versão.
- Criar estrutura, STATUS.md e DECISIONS.md. Definir diretório local de dados, política de fontes e estratégia de testes.
- Ler e classificar referências; listar parâmetros desconhecidos e riscos, registrar questão de autorização ao suporte (não enviar por conta sem autorização).
- Definir SDK e bibliotecas por compatibilidade/licença. Nada de instalação não autorizada.

**Aceite:** relatório M0 com stack, ambiente efetivamente encontrado, versão, riscos e testes a executar; bloqueios claramente reportados. Pasta/documentação preservadas.

## M1 — Casca de aplicativo + navegador (P0)

- Shell Windows com tema próprio, navegação Jogar/Império/Economia/Simulador/Relatórios/Inteligência/Configurações.
- WebView2 abre lobby oficial sob ação do usuário, navegação normal, recarregar/back/forward e abrir no browser externo. Sem injeção de script ou automação.
- Estados vazios úteis, organização e resize. Localização pt-BR.
- Se o usuário autenticar por conta própria, testar fluxo normal sem pedir credenciais; caso não haja autorização de teste, NOT_TESTED para autenticação real.

**Aceite:** build/execução comprovados; abre URL oficial; sem erro/crash ao mudar seções e tamanho; navegação manual. Login real validado pelo jogador ou explicitamente pendente. Não contornar falha de SSO/segurança. Sem UI clonada do Ikariam.

## M2 — Base local + economia inicial (P0)

- SQLite, regras versionadas, snapshots, timestamps, deduplicação e migrações.
- Cadastro/manual/importação de arquivo de exemplo permitido, preview e revisão. Adaptadores independentes. Lote DEMO separado.
- Painel de recursos por cidade, ouro global, saldo líquido, estoque/produção, previsões de esgotamento com premissas, indicadores de atualização.
- Persistir e reabrir, exportação local voluntária e backup.

**Aceite:** dados de duas cidades restaurados após reinício, timestamps corretos; dados antigos e UNKNOWN distintos; estoque consolidado correto; ouro não duplicado; testes de 60h/24h do documento 05; arquivo inválido não corrompe base. Sem chamadas de coleta direta ao jogo.

## M3 — Battle Lab terrestre limitado (P0)

- Banco de parâmetros: fonte, versão/estado, quantidade, classes, tamanhos; validar com fontes atuais permitidas.
- UI de cenário editável e motor puro determinístico para escopo deliberadamente pequeno; traço de cálculo; relatório por rodada. Mostrar limitações.
- Snapshot da previsão com ruleset e data; resultados externos não são usados para predição oculta.

**Aceite:** testes unitários de capacidade e hipóteses de dano; parâmetros editáveis, estados de zero/entrada inválida, repetibilidade, limite de rodadas, quantidade/perdas não negativas, conservação de unidades (inicial+reforços=restante+perdas+retiradas, conforme definições). Cenário fora do escopo é rejeitado ou identificado indeterminado. Sem promessa de acurácia real.

## M4 — Importação de relatórios e comparação (P0)

- Parser após amostra real voluntária, sem acesso automático à conta; dados de exemplo sanitizados.
- Importar relatório, revisar e vincular ao cenário; comparação por unidade, lado, rodada e totais; gráficos; revisão manual de parâmetros; preservar previsão vs replay.
- Mostrar variação percentual e WAPE com denominadores corretos, estados zero/UNKNOWN, completude.

**Aceite:** exemplo do documento 06 calculado corretamente; deduplicação; previsão imutável; dados parciais não inventam perdas; ajustes não contaminam previsão original. Teste real somente se relatório voluntário disponível; caso contrário declarar que parser real está pendente.

## M5 — Economia avançada e conexão ao combate (P1)

- Catálogo atual de edifícios, reduções, pesquisas, custos de tropa, ouro, gargalos, planos e transferências.
- Planejamento de objetivo e comparação de cenários; tempo de execução coerente; eventos discretos e bônus com vigência.
- Projetar impacto de perdas do simulador sobre reposição, recrutamento, manutenção, capacidade e projetos.

**Aceite:** casos de transferência em trânsito, dois projetos com orçamento vetorial, ausência de parâmetros, capacidade e taxa negativa; custo de reposição conhecido; valores atuais validados por fontes e níveis. Nenhuma decisão automática no jogo.

## M6 — Expansão militar (P1)

- Ampliar terrestre (muralha, reservas, munição, flancos, suporte e moral) e iniciar naval; parâmetros específicos e condições de mundo.
- Cenários de sensibilidade (sem falsas probabilidades); comparação com indicativos empíricos. Validar por submodelo; deixar regras não verificadas explícitas.

**Aceite:** biblioteca de testes por interação, regressões, limites, evidências de relatórios comparáveis; casos desconhecidos rotulados. Não apresentar vitória como garantida.

## M7 — Inteligência histórica e calibração (P2)

- Indicadores de erro histórico com amostra e cobertura, diagnóstico de divergências, biblioteca de hipóteses, variantes e holdout.
- Otimização econômica e análise de cenários de composição sob restrições; revisão humana e versões do ruleset.
- Somente iniciar calibração se amostras suficientes e independentes. Nenhuma modificação automática da conta, regras ou histórico.

**Aceite:** comparação versionada de candidatos, testes de regressão, explicabilidade, holdout separado, aprovação explícita de nova versão. Sem dados suficientes -> "calibração experimental" ou "não disponível".

## Frente transversal I — Integrar dados permitidos

Rodar em paralelo após M0 sem bloquear app, com gate de autorização da Gameforge para cada modalidade:

- I0 entrada manual e dados DEMO.
- I1 relatórios/arquivos voluntariamente disponibilizados e permitidos; parser com amostras.
- I2 investigar IkaExport: formato, compatibilidade, direitos, decisão de suporte, riscos e validação de amostra, não instalar por padrão.
- I3 avaliar captura visual/passiva e demais métodos de integração somente se a modalidade específica for autorizada. Se negada, manter importação permitida; não buscar técnicas para contornar restrições.
- I4 atualizar snapshots sob demanda/escopo autorizado e gestão de frescor.

## Checklist de entrega de presente

M1–M4 feitos com estados claros; M5 básico (economia inicial no M2 e pelo menos custo/objetivo conforme dados confirmados); interface consistente, lançador, instruções simples, perfil local, dados DEMO facilmente identificáveis, backups, aceite dos testes relevantes e capacidades reais explicitadas. Simulador experimental não deve ser vendido como cálculo oficial. Utilidade inicial: jogar, visualizar/pesquisar dados fornecidos, planejar recursos, criar cenário e comparar com relatório.

## Backlog (não iniciar antes dos fundamentos)

Melhoria de UX de campos, vários mundos, relatórios antigos, projeção por eventos, alertas locais analisando dados já importados (sem ação em jogo), histórico de melhorias, análise de sensibilidade, otimização multiobjetivo, configuração de linguagem, exportar backup. Explorar somente integrações autorizadas. Evitar funcionalidades fora da missão.

## Situação de cada marco

| Marco | Estado inicial |
|---|---|
| M0–M7 | NOT_STARTED |
| I0–I4 | NOT_STARTED |
| Autorização de captura | PENDENTE — não aprovada |
| Validação de simulador em relatórios reais | NOT_TESTED |

O agente deve atualizar STATUS.md com data, versões, arquivos, comandos de teste, resultados e evidência. Reportar PASS/FAIL/BLOCKED/NOT_TESTED sem inventar.
