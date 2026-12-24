# 02 — Arquitetura técnica

## Stack proposta (a validar no ambiente)

- Desktop: C# com WPF e SDK .NET de suporte vigente disponível na máquina; WebView2 Evergreen (motor Edge).
- Dados: SQLite local, migrações transacionais e repositórios com testes. Escolher biblioteca de SQLite com licença compatível.
- Interface: MVVM ou equivalente simples; gráficos e tabelas nativas/embarcadas, sem assets proprietários. Se houver justificativa técnica forte, usar alternativa com mesmo isolamento, segurança e contrato.
- Motores: bibliotecas puras C# testáveis sem depender de janelas, navegador, rede ou banco.
- Testes: runner .NET escolhido, fixtures JSON sintéticas, testes unitários, integração com SQLite temporário e smoke test do shell.

Escolha .NET/WebView2 por integração com Windows, manutenção e isolamento, e não por promessa de acesso a dados do jogo. Antes: verificar suporte, login normal, popups oficiais, perfis e versão do runtime. Não desabilitar proteções para obter compatibilidade.

## Organização sugerida

    Strategos/
      AGENTS.md
      README.md
      STATUS.md
      DECISIONS.md
      docs/
      src/
        Strategos.Desktop/          # Shell e UI, navegador
        Strategos.Domain/           # Entidades e tipos compartilhados
        Strategos.Data/             # SQLite, migrações e snapshots
        Strategos.Import/           # Adaptadores e validação de entrada
        Strategos.Battle/           # Motor matemático independente
        Strategos.Economy/          # Projeções e planejamento
        Strategos.Analysis/         # Comparação e avaliação
      rules/
        manifests/
        units/
        fields/
        economy/
      tests/
        Strategos.UnitTests/
        Strategos.IntegrationTests/
        fixtures/
      samples/                      # Dados sintéticos DEMO, sem credenciais

## Fronteiras entre módulos

    Fontes aprovadas e entradas manuais
                |
         Import Adapter
                |
        Validação + proveniência
                |
        SQLite (histórico local)
                |
          Read Models / State
           /        |       \
      Economia    Combate    Análise
           \        |       /
              Desktop UI

O navegador é uma seção do Desktop e não é a origem obrigatória de dados. Não permitir que Domain, Data, Battle, Economy ou Analysis executem requisições ao jogo. O módulo Import só aceita fontes explicitamente habilitadas e autorizadas.

## Contratos conceituais

- Import(source, content, userContext) -> PreviewResult: valida formato, unidades, timestamp, servidor, erros e duplicatas. Não persiste sem aceite/revisão.
- Persist(preview) -> ImportReceipt: grava lote e entidades observadas em transação, idempotência por conteúdo/fingerprint e contexto.
- GetEmpireState(world, asOf) -> StateWithProvenance: retorna dados observados ou desconhecidos; nunca inventa zero para campo ausente.
- ProjectEconomy(snapshot, plan, ruleset) -> ProjectionResult: estoque, eventos, riscos e premissas.
- SimulateBattle(input, ruleset, seed?) -> SimulationResult: estados intermediários, limitações e versão.
- CompareBattle(simulation, observedReport, matchingPolicy) -> ComparisonResult: diferenças e lacunas; sem alterar a simulação original.

## Navegador integrado

Usar o URL oficial https://lobby.ikariam.gameforge.com/pt_BR/ e navegação normal iniciada pelo usuário. Exibir domínio real, permitir fechar aba e abrir externamente. Não interceptar entrada de senha ou páginas de autenticação. Não copiar armazenamento do navegador para a base de inteligência. Manter WebView2 com segurança padrão, isolamento e atualizações; se links oficiais precisarem de janela nova, permitir navegação de usuário de forma segura. Bloquear comunicação privilegiada desnecessária entre página e host; não habilitar Node/execução nativa para sites remotos.

O WebView2 pode incorporar conteúdo web, mas não garante que a autenticação específica funcione. Gate M1: teste manual autorizado, conduzido pelo pai se for necessário autenticar. Nunca solicitar senha ao agente. Se houver problema com SSO, captcha, compatibilidade ou política do jogo, não contornar; documentar e oferecer abrir no navegador padrão.

## Estratégia de importação

Modalidade                 | Status inicial
---------------------------|---------------
Entrada manual             | Disponível
Texto/relatório fornecido  | Disponível conforme formato
Arquivo permitido XLSX/CSV | Adaptador após amostra e validação
IkaExport                  | Desabilitado até resposta de suporte e análise do arquivo/risco
OCR de print voluntário    | Opcional, somente após confirmação da admissibilidade
Leitura passiva de página  | Desabilitada; só planejar investigação e autorização; não implementar coleta direta sem aprovação

O objetivo de atualização passiva é futuro: quando explicitamente permitida, capturar apenas campos autorizados de páginas visitadas manualmente, sem requisições ou ações adicionais ao jogo, sem dados privados de terceiros. A decisão da Gameforge determina o escopo; a mera leitura não implica autorização. Ativação fica visível, explicitamente consentida e revogável. Não esconder extensão/captura, alterar identidade do navegador ou replicar premium.

## Segurança e privacidade

- Base e configurações em diretório local de dados do usuário (fora dos arquivos de instalação); permissões do SO, sem upload por padrão.
- Não guardar senhas, session tokens, cookies, respostas de autenticação, captchas ou HTML integral de páginas autenticadas.
- Logs mínimos: estados internos, erros, id de lote e hora; não registrar credenciais/URLs com token.
- Arquivos importados em quarentena lógica: tamanho limitado, parsing como dados, ignorar macros, nunca executar scripts/fórmulas externas, verificar extensão e conteúdo. Usuário revisa prévia.
- Não carregar scripts externos de simuladores no contexto do jogo. Sem telemetria, sync ou serviços pagos por padrão.
- Backup de SQLite com mecanismo correto de backup (incluindo WAL quando necessário) e teste de restauração; exportação explícita do usuário. Não fazer edição destrutiva sem confirmação.

## Distribuição e manutenção

Primeiro debug build local, depois release Windows reproduzível, com dependências/runtime verificadas, versão visível e instruções simples de instalação. Sem dependências desnecessárias. Antes de entregar executável, verificar abertura, armazenamento/reabertura, isolamento e testes; não alegar assinatura digital se inexistente. Não alterar políticas de antivírus, certificados ou permissões do sistema para instalar.
