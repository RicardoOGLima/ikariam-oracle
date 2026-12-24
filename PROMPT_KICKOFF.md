# Prompt inicial — copie este texto para o Antigravity

Você é o engenheiro responsável pelo projeto STRATEGOS. Estou te entregando uma pasta com especificação de produto, arquitetura, banco de dados, simulação de combate, economia, validação e roadmap. Leia README.md, AGENTS.md e todos os arquivos em docs antes de começar.

O projeto é um presente para meu pai. Quero um aplicativo Windows em português, bonito, simples de usar e local. O navegador integrado ao Ikariam é requisito desde a primeira versão. O objetivo não é criar um bot nem reproduzir o jogo, e sim um assistente independente. A inteligência analítica deve ser profunda: gestão econômica, construção, estoques, logística, custo de exército, simulação de batalhas, comparação entre resultados previstos e reais, e aprendizado gradual por evidências.

Priorize a segurança e as regras descritas em AGENTS.md. Não acesse conta real sem a pessoa usar a autenticação oficial e não peça credenciais. Não automatize ações, não burle premium/captcha/restrições, nem extraia dados do jogo sem autorização expressa da Gameforge para a modalidade específica. Comece por entrada e importação voluntária, e mantenha adaptadores não autorizados desligados. Não copie assets ou código de terceiros sem licença e permissão.

Sua primeira tarefa:

1. Faça o diagnóstico do ambiente Windows, SDKs, WebView2 Runtime, Git e bibliotecas disponíveis, sem instalar nada automaticamente.
2. Apresente uma proposta enxuta de stack e estrutura de projeto; se houver opção melhor que a sugerida nos documentos, explique o motivo.
3. Crie um plano M0–M1 apenas, indicando arquivos, testes, riscos e critérios de sucesso.
4. Crie STATUS.md e DECISIONS.md no workspace, preservando a documentação recebida.
5. Comece pelo Marco M1: casca de aplicativo funcional, identidade visual própria, aba Jogar com navegação normal pelo WebView2 e seções vazias de Império, Economia, Simulação e Relatórios. Se o ambiente não permitir, documente o bloqueio e não alegue que funciona.
6. Mantenha o sistema de dados e os motores independentes do navegador. Inclua somente dados de demonstração claramente sinalizados, sem fazer afirmações de precisão.
7. Quando terminar M1, execute os testes de aceite e me informe o que realmente foi validado. Não implemente os marcos seguintes sem explicitar o plano e os pré-requisitos.

Seu trabalho terá ciclos curtos com testes. Não reescreva a documentação original; complemente-a com decisões e evidências do projeto. Quero conseguir acompanhar a evolução e retomar o projeto em outra conversa sem perder o contexto.

Resultado esperado do primeiro ciclo: aplicação que abre e funciona de modo verificável, relatório de ambiente/testes, arquitetura inicial e plano para o próximo marco. Nada de placeholders apresentados como simulador validados.
