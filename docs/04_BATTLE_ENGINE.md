# 04 — Battle Engine: simulador analítico do Ikariam

## Propósito e limitações iniciais

Prever, dentro de um conjunto de regras verificadas e cenários declarados, a evolução de uma batalha terrestre ou marítima. O motor roda apenas com parâmetros fornecidos, em ambiente local e isolado. Nenhuma ação é enviada ao jogo. Não é um jogo refeito; é uma calculadora de cenários e uma ferramenta de análise de relatórios históricos.

O algoritmo oficial completo não foi encontrado publicamente. As fontes comunitárias e o Ika-Sim fornecem hipóteses estruturadas. A versão 13.0.0 (08/04/2025) elevou atributos base e alterou melhorias; a versão 14.0.0 (21/05/2025) elevou bônus de oficina. Guias anteriores não são base confiável de valores atuais. As regras atuais devem ser confirmadas no mundo usado, com fontes legítimas e relatórios voluntários. Ver docs/08_RESEARCH_E_BENCHMARKS.md.

## Entrada

BattleInput:

- modo (LAND/SEA), mundo, data/contexto e ruleset_id;
- cidade defensora: nível da câmara, muralha, porto comercial, estaleiro (conforme modo); modo muralha/campo e guarnição se conhecidos;
- dois lados (para M3 somente dois conjuntos bem definidos): lista de tipos de unidade, quantidade, HP quando observado, munição se batalha em andamento, melhorias de ataque e armadura separadas por unidade, bônus temporários com nível e vigência;
- unidade em campo versus reserva, moral inicial, suporte, reforços planejados por rodada opcionais, dados desconhecidos explícitos;
- condição de vitória, máximo de rodadas de segurança do motor, estratégia de redistribuição/versionamento; seeds se for usado modelo estocástico validado.

Ao escolher tropa própria, preencher apenas os dados observados mais recentes, com timestamp. O jogador ajusta números. Se faltarem dados adversários, criar cenários assumidos e expor os intervalos; não presumir upgrades zero.

## Catálogo e atributos

Cada UnitRule precisa de ID estável interno, modo, classe, nomes pt/en, HP, ataque(s) base, armadura, precisão por ataque, munição, tamanho de slot, alvo permitido/prioridade, custo de treinamento por recurso, população, manutenção em ouro, tempo base e regras especiais. Não misturar pontuação militar com força de combate. Não copiar sprites de jogo.

As tabelas publicadas pelo Ika-Sim listam 15 classes/tipos terrestres e 11 tipos marítimos no projeto comunitário. Exemplos a validar com ajuda do jogo:

| Unidade | HP | Ataque base | Armadura | Precisão | Espaço |
|---|---:|---:|---:|---:|---:|
| Hoplita | 1120 | 360 | 20 | 90% | 1 |
| Gigante a vapor | 3680 | 840 | 60 | 80% | 3 |
| Aríete a vapor (naval) | 11520 | 3320 | 320 | 90% | 5 |

Fonte: https://ika-sim.com/wiki (informações declaradas pós-Infinite Horizons, consultadas em 23/12/2026). Não considerar a tabela completa nem seus valores validados para todos os servidores. Confirmar nomes, classes, tipos especiais e custos com fontes permitidas.

## Submodelos

### Campo e alocação

Modelar linhas (frente, flancos, longa distância, artilharia, aéreo/defesa aérea, suporte; equivalente naval), número e capacidade de slots e regras de substituição. Capacidade de um slot homogêneo = floor(capacidade espacial / tamanho da unidade). Um slot de espaço 30 comporta 30 unidades de tamanho 1 ou 10 de tamanho 3. Formações e preenchimento parcial, prioridade por tipo e entrada das reservas são hipóteses separadas.

A wiki Ika-Sim publica faixas para câmaras 1–4, 5–9, 10–16, 17–24 e 25+, e portos 0–7, 8–14, 15–21, 22–28, 29+. Campo máximo marítimo citado no guia de março/2026: 7 slots principais, 6 de flanco, 7 de longa distância, 5 de artilharia, 2 de aéreo/anti-aéreo. A capacidade por slot precisa ser verificada especificamente; algumas fontes antigas podem divergir. Não fixar antes de teste.

Hipótese publicada de guarnição terrestre: 250 + 50 × (nível Câmara + nível Muralha); naval: 125 + 25 × max(porto comercial, estaleiro). Versão 17.4 anunciou exclusão das unidades de suporte da contagem de guarnição. Confirmar operação e efeitos atuais, inclusive campo aberto, mudanças de campo, muralha e reinforços. Ausência de condição de campo conhecida invalida previsão exata.

### Ataque, precisão, armadura e dano

Hipótese H-DMG-01 (publicada na wiki Ika-Sim):

    ataque_modificado = (ataque_base + bonus_de_melhoria_ataque) * multiplicador_forja
    dano_por_ataque_estimado = max(0, ataque_modificado * precisao - armadura_alvo_efetiva)

Isso é um modelo candidato, não algoritmo oficial. A página About do Ika-Sim menciona testes/rolagens de precisão, enquanto a wiki usa precisão como multiplicador; isso é uma inconsistência a investigar. Avaliar se a precisão representa fator de dano, seleção/distribuição de alvos ou probabilidade de acerto em cada interação. Testar também ordem de armadura, arredondamento, atributos de ataque secundário e se a armadura se aplica por ataque, unidade ou agregado.

Hipótese H-UP-01: bônus comunitário após V14 de +5 por nível terrestre e +10 por nível marítimo (ataque e defesa independentes). Confirmar por tipo e nível. Não usar um único nível de oficina como se todas as unidades tivessem as mesmas melhorias.

Hipótese H-FORGE-01: multiplicador aplicado sobre ataque base somado à melhoria (moderador BR/PT, ago/2026). Valores da forja divergem: wiki Ika-Sim apresenta nível 5 terrestre +20% / +2 armadura, naval +15% / +20; testes de 2025 reportaram +15% / +20, e a atualização anunciou diminuição de ataque e aumento de defesa. Não escolher silenciosamente nem extrapolar. Separar parâmetros por modo, nível, versão, validade e fonte; medir a ajuda atual e relatórios.

### Matriz de ataque, ordem das linhas e redistribuição

Evitar o atalho "ataque total / vida total = perdas". Uma formação tem posições, ordem e prioridades. Implementar interfaces independentes:

- TargetPolicy: pares origem/alvo por linha e situação, alternância/ataque concentrado e slot incompleto.
- AttackOrderPolicy: sequência de grupos; hipótese de simultaneidade ou resolução sequencial; checar divergências entre documentação geral e guia comunitário.
- DamageAllocationPolicy: aplicar danos a alvos de forma isolada, excedente, dano em grupo e redistribuição segundo cenário.
- ReinforcementPolicy: preencher lacunas com reservas elegíveis em cada fase, suporte, regras quando esvazia munição ou linha.

O estudo 2020 e o tutorial de 2026 discutem matrizes de ataque e redistribuição (por slot, reserva ou imediata). A wiki Ika-Sim descreve regras especiais marítimas como dano excedente descartado em alguns pares e repartido em outros. Não deduzir que essas categorias se aplicam a todas as situações. Manter uma matriz de pares classe/unidade, versão, política, evidência e estado UNVERIFIED. Sem reproduzir código proprietário ou tentar acessar informações internas do servidor.

### Estado entre rodadas

Estado imutável inicial + transição pura para próxima rodada. Manter cada formação, HP/dano restante conforme hipótese, contagem por slot e tipo, estoque de munição, reservas, muralha, moral, suporte, reforços e retiradas. Em cada rodada:

1. Alocar/repor unidades conforme regra aplicável.
2. Resolver linha/grupo conforme ordem e seleção de alvos.
3. Calcular/aplicar danos e perdas, com rastreabilidade por evento.
4. Atualizar munição/arma alternativa, reservas e reinforços conforme fase documentada.
5. Aplicar cura e moral (quando elegível).
6. Checar condição de vitória/retirada e limite de simulação. Guardar estado final.

A ordem acima é uma decomposição para implementação; a ordem exata e efeitos de ataque simultâneo ou sequencial precisam ser configuráveis/testados. As notas da V17.0 indicam aumento de cura de médicos e navios de suporte em 20x, portanto valores de cura precisam de checagem recente. Moral depende do servidor e acontecimentos: guia antigo e Ika-Sim não são suficientes para impor uma fórmula universal. Servidores de guerra podem ter regras especiais.

### Resultado

SimulationResult:

- id do ruleset, data da previsão, entradas imutáveis, engine_version, seed se aplicável;
- resultado esperado condicional: vitória A/B, indeterminado, empate/limite técnico, estado inválido;
- total inicial/participante/reserva/restante/perdas por unidade, nível e fase;
- série por rodada com moral, composição, munição, muralha e eventos;
- premissas (origem, desconhecidos, hipóteses) e lista de regras não validadas utilizadas;
- custo de reposição como vetor de recursos e tempo de recrutamento estimado pelo Economy Engine (se dados suficientes).

Nunca confundir limite interno de 200 rodadas (exemplo do benchmark) com regra oficial. Se atingir limite, retornar indeterminado, sem decretar derrota. Nunca afirmar que o simulador já é equivalente ao servidor.

## Modos de simulação

1. Determinístico com regras e entradas fixas, reproduzível.
2. Análise de sensibilidade: variar apenas hipóteses explícitas dentro de faixas fornecidas pelo jogador; comparar intervalo de perdas, duração e vencedor condicional.
3. Futuro: Monte Carlo somente se existir justificativa para distribuição probabilística ou se for explicitamente uma distribuição de cenários assumidos. Não produzir "chance de vencer" calibrada até validar modelo e amostra.

## Implementação incremental

- B0: catálogo versionado + teste de campos e parâmetros; validação das entradas.
- B1: um confronto terrestre delimitado, sem muralha/reforço, poucos tipos, regras experimentais claramente rotuladas, com estados e traço de cálculo.
- B2: casos de formação, reservas, muralha, longo alcance, munição, classes adicionais e moral, com fixtures para cada mecânica.
- B3: marítimo após estrutura comum validada; campos, regras específicas, suporte e divergências.
- B4: cenários e integração econômica, comparação com relatórios; classificação de confiança por contexto.

Critérios de aceite no documento 07. Não avançar "simulação completa" com regra desconhecida; resultado deve alertar quando entrada usar mecânica fora do escopo.
