# 08 — Pesquisa, fontes e registro de hipóteses

Pesquisa inicial consolidada em 23/12/2026. Links são referências para leitura e verificação; não autorização para usar código/ativos ou coletar dados. Não assumir que sites e fórmulas permanecem atualizados.

## Fontes primárias e regras

| Fonte | Observação |
|---|---|
| [Lobby oficial BR](https://lobby.ikariam.gameforge.com/pt_BR/) | Entrada do jogo; login pelo próprio jogador, não pelo assistente. |
| [Regras do jogo BR](https://forum.ikariam.gameforge.com/forum/thread/284-regras-do-jogo/) | Restrições sobre uso de scripts e vantagens. |
| [Termos gerais BR](https://agbserver.gameforge.com/files/pdf/pt_BR/general_terms_of_use_br.pdf) | Seção 6 inclui engenharia reversa, intervenções e ferramentas de extração de dados. Ler versão vigente. |
| [Usando scripts — fórum, 2023](https://forum.ikariam.gameforge.com/forum/thread/93538-using-scripts/) | Administrador distingue automatização/premium de outros scripts usados por risco do usuário; não é aprovação da extensão específica. |
| [Infinite Horizons v13](https://forum.ikariam.gameforge.com/forum/thread/107634-infinite-horizons-milestone-2/) | Atualização 08/04/2025 com novos custos, tempos, mecânicas e atributos; inclui FAQ e planilha de exemplo. |
| [V14.0.0](https://forum.ikariam.gameforge.com/forum/thread/109542-version-14-0-0-21-05-2025/) | Bônus de oficina multiplicados por 5; alterações de construções. |
| [Horizontes Infinitos BR](https://forum.ikariam.gameforge.com/forum/thread/107641-horizontes-infinitos/?postID=1275805) | Informação oficial sobre alteração de ataque/defesa da Forja, limites de redutores/produtores e testes. |
| [Atualizações de 2026](https://forum.ikariam.gameforge.com/forum/thread/113032-szerverfriss%C3%ADt%C3%A9sek/) | V17.0: mudança de cura, informações de mundo; V17.4: suporte excluído da guarnição e mudanças de transporte. V17.7 foi anunciada para dez/2026; confirmar versão efetiva do mundo do pai. |
| [Campo de batalha, Gameforge](https://gameforge.com/en-GB/games/ikariam-battlefield.html) | Linhas, reservas, muralhas, rounds e condições de encerramento; verificar atualidade. |
| [Economia/recursos, Gameforge](https://gameforge.com/en-GB/games/ikariam-resources.html) | Cinco recursos, ouro e produção; evitar usar como tabela exata de versão sem confirmar. |

## Estudos de combate e benchmarks

| Fonte | Utilidade | Limite |
|---|---|---|
| [Ika-Sim](https://ika-sim.com/) | Simulador de combate terrestre e marítimo, visualização rodada por rodada e exportações | Não foi validado contra relatórios próprios. Benchmark, não oráculo. |
| [Wiki Ika-Sim](https://ika-sim.com/wiki) | Tabelas de unidades, slots, hipóteses de dano, oficina, forja, muralha, ordem, redistribuição e moral | Inspeção em browser confirmou painéis de fórmulas, com divergências. Valores x20 e oficina pós-2025 não garantem modelo completo correto. |
| [About Ika-Sim](https://ika-sim.com/about) | Autor anuncia open source e base pós-Infinite Horizons | Repositório/licença não localizados/verificados; não copiar frontend, assets ou código. |
| [Estudo AT Barbarossa, 2020](https://forum.ikariam.gameforge.com/forum/thread/43268-ikariam-battle-system/) | Discussão de algoritmo, matrizes de ataque e redistribuição | Autor alerta que grande parte do estudo ficou obsoleta após V13. |
| [Guia BR, Kaz, 18/03/2026](https://forum.ikariam.gameforge.com/forum/thread/114964-tutorial-sistema-de-batalha-do-ikariam-3/) | Matrizes de ataque, redistribuição, campos, hipóteses por rodada | Guia comunitário admite possíveis erros, não é especificação do servidor. |
| [Dinâmica de batalha V14+, 2026](https://forum.ikariam.gameforge.com/forum/thread/117456-new-battle-dynamics-advanced-level/?postID=1340776) | Discussão das melhorias; moderador BR/PT confirma ataque base+melhoria antes da Forja | Verificar valores, fases e armadura. |
| [Discussão V14 e oficina/Forja](https://forum.ikariam.gameforge.com/forum/thread/43268-ikariam-battle-system/?postID=1026786) | Valores +5 terrestre/+10 marítimo e mudança de forja | Parte foi discutida em PTS; requer confirmação de release/mundo. |
| [Guarnição](https://forum.ikariam.gameforge.com/forum/thread/100822-garrison-limit/) | Fórmulas terrestres/naval anteriores | Rever V17.4 e demais alterações. |
| [Campo terrestre BR](https://forum.ikariam.gameforge.com/forum/thread/8468-informe-campo-de-batalha-terrestre-9/) | Capacidade de slot, guarnição e moral | Material histórico; verificar pós-V13/V17. |

## Projetos e ferramentas de gestão

| Fonte | Potencial | Status |
|---|---|---|
| [RandGor/IkaEasy](https://github.com/RandGor/IkaEasy/) | Repositório público; documenta cálculos, custos de edifícios e testes locais | A licença não foi confirmada; não instalar e não copiar implementação de captura/ações. Avaliar apenas referências legítimas de economia/formatos. |
| [IkaExport](https://chromewebstore.google.com/detail/ikaexport/kdemaleocdmkbbncjdjmfifimidnngak) | Anuncia exportação XLSX de recursos/produção/cidades | Projeto pequeno, não verificamos arquivo, código, segurança ou aprovação. Não recomendar instalação antes do gate de autorização. |
| [Ika-Tools](https://ika-tools.com/) e [atualização comunitária pós-V14](https://forum.ikariam.gameforge.com/forum/thread/91071-online-tool-ika-tools-com/?postID=1281059) | Calculadoras de edifícios e custos | Usar como referência de comparação, não presumir exatidão/licença. |
| [IkaTracker — repositório](https://github.com/enrtorgil/ikariam-tracker) | Benchmark de visualização econômica e cálculos | Repositório público contém documentação, código privado; não usar dados coletados sem permissão. |
| [Sevike1996/ikariam](https://github.com/Sevike1996/ikariam) | Estrutura parcial de simulação | README indica calculador ausente e lacunas de moral/múltiplos jogadores; não usar como clone do jogo. |
| [LoremasterLH/Ikariam](https://github.com/LoremasterLH/Ikariam) | Referência histórica de calculadoras | Versão/precisão/licença não validadas. |
| [medicmilos/ikariam-calculator](https://github.com/medicmilos/ikariam-calculator) | Referência de cálculo de pontos militares | Pontuação não é poder real de combate; licença/versão não verificadas. |
| [crccheck/eyuta](https://github.com/crccheck/eyuta) | Referência histórica de muralhas | Pode estar desatualizada; não importar código sem licença. |
| [Microsoft WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/index) | Motor Edge embutido em aplicação Windows | Não prova compatibilidade com autenticação Ikariam. |

## Registro inicial de hipóteses

| ID | Hipótese / pergunta | Confiança inicial | Verificação |
|---|---|---|---|
| H-BASE-01 | Parte dos atributos base foram multiplicados por 20 em V13 | Corroborado por comunidade e changelog de mudança | Help atual de unidades + tabela validada |
| H-UP-01 | Bônus de oficina +5 terra/+10 mar após V14 | Corroborado por comunidade, changelog 5x | Verificar ajuda de melhoria por tipo, nível, ataque/defesa |
| H-FORGE-01 | Aplicar forja depois de somar base + melhorias | Indicação de moderador BR/PT | Confirmar combinação e bônus com dados observáveis |
| H-FORGE-02 | Valores exatos da Forja de Hefesto terrestre/naval | CONFLICT: +20%/+2 terrestre no benchmark vs +15%/+20 em PTS pós-2025; benchmark naval diferente | Conferir ajuda atual e efeitos observados; testar |
| H-DMG-01 | Multiplicador de precisão e desconto de armadura da wiki Ika-Sim | UNVERIFIED, About menciona rolagens de precisão | Relatórios comparáveis e análise de hipóteses |
| H-FIELD-01 | Faixas de campos, slots, ordem e guarnição | Parcial, fontes de versões diversas | Help atual, versão de mundo e relatórios |
| H-REDIST-01 | Redistribuição por slot/reserva/imediata de acordo com classe | Teoria comunitária, complexa | Casos por interação, observar perdas e estado |
| H-MORALE-01 | Moral e suporte por rodada / condição de vitória | Parcial, servidores podem diferir | Conferir regras e versão; não assumir simplificação |
| H-HEAL-01 | Cura atual aumentou 20x em V17.0 | Mudança anunciada; magnitude base não confirmada | Atributos/help atual e resultados |
| H-ECON-01 | Custos/efeitos de construções dependem da V13/V14 e mundo | Confirmado que houve mudança, tabelas incompletas | Fonte atual por nível e bônus; test cases |
| H-IMPORT-01 | IkaExport entrega formatos úteis ao Strategos | Não testado; somente descrição de loja | Obter autorização e amostra voluntária, verificar campos |
| H-WEBVIEW-01 | Login e jogo funcionam com WebView2 | Não testado | M1, autenticação pelo jogador, sem contornar restrições |

## Questões a resolver com o jogador

- Qual mundo/servidor e tipo de regra do pai? Qual versão aparece no jogo?
- O pai prefere foco em economia, combates terrestres ou marítimos? Quantas cidades?
- Existência de relatórios históricos voluntários, incluindo resultados por rodada e melhorias; quais campos realmente estão disponíveis?
- Dados de economia: uma amostra manual/permitida por duas cidades e saldo global, recursos, taxas, níveis, custos de objetivo.
- Autorização da Gameforge para determinadas modalidades de importação/coleta e análise; registrar resposta verdadeira (não inferir pela popularidade de extensões).

## Política sobre fontes

O objetivo é documentação e modelo original de análise, não reprodução exata do jogo. Registrar as fontes de cada regra e métricas de incerteza. Não decompilar servidor, pegar código vazado, explorar endpoints, baixar scripts de automação ou replicar a interface original. Não utilizar dados/artefatos que não estejam autorizados. Respeitar licenças e autoria de todo material reaproveitado.
