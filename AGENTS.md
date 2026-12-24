# AGENTS.md — Diretrizes do projeto

## Missão

Desenvolver o **Ikariam Oracle** (nome provisório nos documentos originais: STRATEGOS; ver DECISIONS.md D-001), um acompanhante estratégico local para uso pessoal, com navegador integrado, inteligência econômica e análise quantitativa de batalhas fictícias do Ikariam. O jogo continua sendo o serviço original, acessado pelo jogador; o Strategos é uma aplicação independente, não um clone.

## Requisitos não negociáveis

- O navegador integrado deve estar presente no primeiro marco funcional. Validar login e navegação normal sem compartilhar credenciais com o Strategos.
- Aplicação Windows, local-first, em pt-BR, com navegação simples e UX legível. Não usar imagens, textos, telas ou elementos proprietários do Ikariam para reproduzir a UI; usar identidade visual própria.
- Não pedir, registrar, exportar, sincronizar ou enviar senha, sessão, cookie, token, captcha ou dados sensíveis do jogador. Deixar autenticação com o serviço oficial no WebView2, manter perfil isolado, nunca expor cookies ao código analítico.
- Não automatizar ações do jogo: nada de enviar tropas, clicar por conta do jogador, construir, coletar, atualizar páginas automaticamente, driblar captcha, explorar bugs, contornar funcionalidades premium, controles ou detecção. Não acessar servidores internos, dados ocultos ou contas alheias.
- Leitura passiva do jogo aberto: permitida por decisão explícita do usuário (ver DECISIONS.md D-006), restrita exclusivamente à leitura somete-leitura de campos de cidade, recursos, edifícios, tropas e relatórios já visíveis na página aberta manualmente pelo jogador no servidor de jogo. Nunca ler páginas de login/lobby, senhas, cookies ou tokens, nunca fazer requisições extras ao servidor e manter opção visível para desligar.
- Começar com conteúdo fornecido voluntariamente e leitura passiva da tela atual; a importação do IkaExport é um adaptador opcional.
- Sem dependências pagas ou envio de conteúdo a serviços de IA por padrão. A inteligência é um motor matemático local, não uma requisição a um LLM.
- Isolar o módulo de interface do jogo do módulo de inteligência: navegador incorporado normal, analítica própria, nenhuma ação automatizada. Não simular a interface gráfica ou recriar o jogo.
- Não copiar código, bancos de terceiros ou assets sem licença ou permissão verificada. Código publicamente visível não é automaticamente reutilizável. Fazer avaliação de licença e segurança antes de incorporar bibliotecas; manter referências e atribuição quando exigidas.

## Método de trabalho

1. Ler README e todos os documentos de design.
2. Identificar o estado do workspace, ferramentas e dependências existentes. Não instalar software sem necessidade e autorização; não alterar configurações de segurança.
3. Executar um marco por vez. Antes de codificar: informar objetivo, alterações previstas, teste e critério de aceite; depois: implementar, executar testes e reportar resultado com evidência.
4. Nunca inventar validação, dados de versão atual ou certeza matemática. Se faltarem dados, marcar UNKNOWN/UNVERIFIED, definir fonte e teste necessário; não usar valores arbitrários como se fossem reais.
5. Toda regra deve ter identificador, versão, origem, validade, nível de confiança e teste. Separar tabelas de parâmetros do código. Não usar números mágicos; fórmulas comunitárias são hipóteses até verificação.
6. Não fixar dados de um servidor como se valessem para todos. Cada análise deve indicar mundo, versão de regras, parâmetros e data da observação.
7. Atualizações de parâmetros requerem diff, teste de regressão e nova versão, preservando resultados antigos. Nunca alterar calibração de modo silencioso.
8. Nunca apagar histórico automaticamente. Migrações de SQLite versionadas; backups locais verificáveis; exportação voluntária; logs sem informações de autenticação.
9. Criar e manter STATUS.md com marcos, testes PASS/FAIL/BLOCKED/NOT_TESTED, riscos e próximo passo. Criar DECISIONS.md para decisões de arquitetura e novos requisitos. Atualizar ao final de cada ciclo.
10. Não realizar grandes refatorações sem necessidade; preservar contratos entre módulos e manter o projeto executável após cada marco.
11. A cada nova entrega para uso do jogador, incrementar a versão de forma consistente em `app/src-tauri/tauri.conf.json`, `app/src-tauri/Cargo.toml` e `app/package.json`, validar os testes e publicar via tag `vX.Y.Z` para que o atualizador automático entregue a atualização no PC do usuário.

## Definition of Done

- Código versionado, dependências e modo de execução documentados.
- Testes automatizados dos módulos matemáticos, dados e comparações; fixtures isoladas e sem dados pessoais.
- Teste manual da UX com cenários realistas; estados vazio, carregando, erro, sem informação, divergência e atualização.
- Dados hipotéticos marcados DEMO; nunca misturados com o perfil real.
- Logs, status e evidência dos testes. Qualquer gate não testado deve ser declarado.
- Se a coleta não estiver autorizada, o aplicativo continua funcional com importação manual; se o WebView2 não suportar o login oficial, registrar o bloqueio e propor abrir o navegador padrão sem sacrificar segurança.

## Regras de decisão

Ao encontrar conflito entre simplicidade e complexidade, priorizar utilidade real para o jogador. Ao encontrar conflito entre conveniência e segurança/conformidade, manter segurança e escopo permitido. Ao encontrar conflito entre duas fontes, não escolher silenciosamente; transformar em teste e documentar alternativas.
