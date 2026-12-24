# 06 — Validação e aprendizado com histórico

## Objetivo

Começar com a funcionalidade de maior valor prático: o jogador salva uma simulação, importa um relatório de combate real e enxerga exatamente onde o modelo acertou ou errou. A calibração automática vem depois. Os resultados têm valor mesmo sem IA autônoma, pois o jogador pode revisar as entradas e testar nova hipótese antes de uma análise futura.

## Comparação justa

1. Salvar entradas da previsão antes do combate, data e ruleset. Não sobrescrever.
2. Importar relatório final/rodadas voluntariamente, revisar parsing, mundo, data, tipo, participantes, campo, versão, composição e melhorias conhecidas.
3. Associar manualmente ou sugerir correspondência com evidência (nunca unir relatórios só pelo nome). Mostrar diferenças de configuração entre previsão e resultado, reforços/retiradas não previstos, campos desconhecidos.
4. Comparar apenas as partes disponíveis e equivalentes; contabilizar cobertura. Se a batalha mudou de contexto durante o combate, preservar o fato em vez de usar como prova de erro da fórmula.
5. Quando não houver previsão prévia, permitir simulação retrospectiva com o estado inicial observado; marcar REPLAY. Não contar replay ajustado como teste prospectivo.
6. Permitir uma nova simulação com hipóteses alteradas, guardando original + diferença do cenário.

## Métricas explícitas

Para cada quantidade de perdas, prevista P e observada O:

    delta = O - P
    delta_pct = 100 * (O - P) / P      # variação vs previsão, se P > 0
    erro_abs = abs(O - P)
    erro_rel_real_pct = 100 * abs(O - P) / O   # erro relativo ao real, se O > 0

Delta positivo = perdas reais acima da previsão; delta negativo = perdas reais abaixo. Não confundir percentuais com p.p. Se P=0 e O>0, exibir "previsto 0; observado X; % não definido", e erro absoluto. Se P=O=0, delta absoluto zero e percentual N/A por base zero. UNKNOWN jamais vira zero. Para poucos valores usar contagens absolutas em primeiro plano.

Para uma coleção de tipos de unidade do mesmo lado e período comparável:

    WAPE_perdas = 100 * sum(abs(O_i - P_i)) / sum(O_i)

Denominador deve ser positivo e unidades comparáveis. Se denom zero, N/A; reportar erro absoluto. Não fazer média simples de percentuais com denominadores diferentes. Para rodada, usar perdas daquela rodada, não somar perdas acumuladas repetidas vezes. Para agregado, cada unidade perdida deve ser contada uma vez.

Outras métricas: acurácia de vencedor (somente resultado conhecido, casos comparáveis e conjunto de validação independente), diferença de rodadas, erro absoluto médio de unidades restantes, erro de HP/moral/muralha quando observáveis, cobertura de comparações e taxa de falhas do parser. Acurácia não é probabilidade de vitória. Mostrar tamanho da amostra e intervalo de data junto a qualquer indicador.

## Exemplo verificável (DEMO)

| Unidade | Previsão de perdas | Real | Delta | Variação vs previsão |
|---|---:|---:|---:|---:|
| Hoplita | 120 | 135 | +15 | +12,5% |
| Gigante | 15 | 18 | +3 | +20,0% |
| Espadachim | 80 | 75 | -5 | -6,25% |
| Morteiro | 8 | 8 | 0 | 0,0% |

Totais: previsto 223, real 236, delta +13. WAPE = (15+3+5+0)/236 ×100 = 9,7458% (aprox. 9,75%). O delta percentual agregado = 13/223 ×100 = +5,83%, não é igual ao WAPE, pois erros com sinais contrários se compensam. Guardar a precisão de cálculo; arredondar apenas na apresentação.

## Diagnóstico

Sempre separar divergência observável de explicação hipotética. Por exemplo, "perdas reais de hoplitas 15 acima" é fato; "melhorias do adversário acima do estimado" é hipótese que depende de informação e testes. Não atribuir causalidade automaticamente.

Tela: cabeçalho previsto vs real, selo previsão/replay, versão do motor e regras, nível de completude, tabela por unidade/lado, gráfico de evolução por rodada, sobreposição de eventos, botão "nova hipótese" que clona inputs sem perder a previsão original. Em estado parcial, não apresentar gráfico falso.

## Protocolo experimental

Manter biblioteca de relatórios sanitizados e fixtures sintéticas com contexto explícito. Priorizar relatórios de jogo normal permitidos e anonimizados, não automatizar experimentos no jogo. Coletar naturalmente variedade de formatos, tipos, campos, melhorias e versões. Evitar viés de somente batalhas vencidas/derrotadas ou somente cenário igual.

Experimentos matemáticos locais em ordem:

1. Validação de atributos, custos e capacidade por slot.
2. Casos simples de um único grupo, sem reforços, melhorias e bônus conhecidos; observar perdas por rodada.
3. Variação controlada de uma hipótese de precisão, armadura, melhoria, alvo ou redistribuição.
4. Casos de múltiplas linhas, slots incompletos, reservas e muralhas.
5. Casos marítimos, suporte e regras especiais.
6. Casos com reforços, retirada e mudanças de bônus; dados desconhecidos não são úteis para hipótese que depende deles.

Separar conjuntos: ajustes/calibração, validação (escolha de versão de candidato) e teste prospectivo/holdout (nunca usado para escolher parâmetros). Preferir separação temporal e por batalha inteira, não linhas da mesma batalha em grupos diferentes. Não reutilizar dados do mesmo combate como validação independente.

## Calibração futura (M7)

- Manter registro de hipóteses, origem, parâmetros e testes. Começar com busca pequena e explicável entre versões de modelos/fórmulas; não alterar automaticamente valores observados nem usar dados de um mundo para outro sem justificar.
- Para cada candidato, calcular as mesmas métricas em conjunto fixo; emitir antes/depois, cobertura, discrepâncias, regras alteradas e casos piorados.
- Escolher candidato somente se melhorar validação independente sem regressão relevante nos testes básicos e sem violar consistência. Definir critérios e tamanho mínimo de amostra antes de ver resultados; com amostra pequena, rotular experimental.
- Revisão humana para aceitar a nova versão do ruleset. Guardar hash, data e rollback; todas as previsões antigas continuam vinculadas à versão antiga.
- Não deixar uma IA generativa inventar parâmetros ou "aprender" causalidade a partir de correlações. Um modelo estatístico é opcional, desnecessário no MVP.

## Testes essenciais

- Comparação com exemplo DEMO e resultados exatos conhecidos.
- Previsão zero, observado zero, ambos zero, campo faltante, tipos incompatíveis.
- Relatório duplicado e versão diferente; não comparar silenciosamente.
- Pré-batalha vs replay; previsão imutável após edição.
- Diferença por rodada, reforço desconhecido, perda cumulativa, soma por tipo.
- Nenhuma métrica de precisão apresentada como confiável sem amostra e definição explícitas.
