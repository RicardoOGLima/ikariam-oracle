# 05 — Economy Engine: inteligência econômica

## Missão

Compreender o estado econômico de cada cidade e do império e transformar os dados em uma projeção útil. O usuário deve conseguir responder: "quanto tenho?", "quanto gero?", "quando faltará?", "quanto preciso para meu objetivo?", "o que mudar para reduzir o gargalo?" e "consigo manter/repor meu exército?".

A economia deve ser tão importante quanto o simulador. Ela precisa ser útil mesmo para quem nunca entra em combate.

## Modelo de recursos e produção

Recursos por cidade: madeira, vinho, mármore, cristal, enxofre. Ouro: saldo da conta, não duplicar ao somar cidades. Guardar escopo de cada fonte e separar, quando disponíveis, receita de cidadãos/livres, despesas (militar, cientistas, outros efeitos), consumos, bônus e penalidades.

Para cada recurso r da cidade c e intervalo entre eventos:

    estoque_teorico(c,r,t) = estoque(c,r,t0)
        + integral de (producao_h - consumo_h) no intervalo
        + entradas recebidas - saidas iniciadas - gastos previstos

Aplicar regras verificadas de capacidade/saturação (não assumir perda/overflow sem confirmar), proteção de estoque, ajustes observados, reserva mínima e restrições. Usar unidades/hora e converter tempo UTC; não projetar um estado recente até infinito se houver mudança prevista. Mostrar último observado e estimado em separado.

Modelo mínimo M2: usar taxas líquidas diretamente informadas ou importadas (sem supor sua composição). Se taxas ausentes, produzir apenas saldo observado. Depois, decompor as taxas com parâmetros versionados de trabalhadores, nível de mina/serraria, edifícios de aumento de produção, pesquisa, forma de governo, bônus de mundo, corrupção, bônus temporários; efeitos empilháveis/ordem confirmados em fonte recente. Não derivar todos os efeitos de tabelas antigas.

## Indicadores

- Estoque consolidado por recurso e cidade; capacidade utilizada e estoque protegido quando conhecidos.
- Taxa líquida por hora; projeção 24h, 7d, 30d.
- Tempo até limite: se taxa líquida >0, função de espaço livre; se negativa, tempo até reserva mínima/zero. Sem alteração de taxa, exemplo simplificado: tempo = (estoque - mínimo) / abs(taxa negativa).
- Cobertura de vinho: previsão de quantidade/dias conforme consumo líquido e capacidade real.
- Ouro líquido/h, receitas e despesas conhecidas; se negativo, horizonte até limite mínimo. Não tratar esse valor como conta de investimento real.
- Capacidade de manutenção militar: custo por hora com composição atual, estados estacionada/em movimento conforme regra verificada, bônus, margem líquida e duração sob cenários.
- Estoque disponível para objetivos: estoque menos compromissos, reserva mínima e proteção desejada.
- Evolução e divergência entre projeção e observação seguinte; destacar mudança de taxa, recebimento/transporte e gasto possível sem atribuir causa quando desconhecida.

### Exemplo de teste sintético (DEMO)

Cidade A possui 12.000 vinho, produção líquida -150/h e reserva mínima 3.000. Sem alterações, previsão de atingir a reserva = (12.000 - 3.000) / 150 = 60 h. Após 24h: 8.400. Se chegada de 2.000 em t+10h, a projeção passa a refletir esse evento (respeitando capacidade). É um teste matemático genérico, não regra específica confirmada.

## Motor de edifícios, pesquisa e projetos

Para cada edifício: versão, tipo, nível, vetor de custo de recursos, pré-requisitos, construção/duração, efeito unitário e limites. Manter custo base e desconto/modificador separados. Obter valores recentes de fontes permitidas; atualizar regras por versão, para evitar mesclar V12 com V13/V14.

Para objetivo com várias evoluções:

1. Calcular níveis faltantes e dependências, sem pressupor que todos possam acontecer simultaneamente.
2. Somar custos por recurso, aplicar descontos verificáveis da cidade (não globais indevidamente), verificar capacidade e reservas.
3. Estimar disponibilidade por recurso usando estoque, fluxo e entregas; o tempo de espera é o máximo dos gargalos quando recursos não podem substituir uns aos outros.
4. Montar linha de tempo de execução, limitando filas do próprio jogador sem replicar premium. Não automatizar construções.
5. Mostrar diferenças de custo, tempo, produção, população e sustentabilidade por cenário.

### Custo-benefício e payback (recursos virtuais)

Para edifício que aumenta um recurso r:

    retorno_simples_em_horas = custo_incremental_do_recurso_r / aumento_liquido_r_por_hora

Só é válido se custo e ganho estiverem na mesma unidade e se não houver mudança de uso/trabalhadores. Quando a construção usa madeira e mármore mas gera vinho, não somar tipos e chamar de ouro. Usar vetor de custos e benefícios ou pesos de conversão explicitamente escolhidos pelo jogador; exibir premissas, tempo de construção e custo de oportunidade.

Para edifícios redutores: calcular economia projetada sobre demanda de construções/unidades futuras por recurso, respeitando versão e escopo. Comparar retorno marginal vs nível adicional, não apenas custo absoluto.

Para academia: tempo estimado de pesquisa e incremento por cientistas, consumo de espaço/população e efeito no ouro segundo regras confirmadas; comparar projetos com a mesma quantidade de recursos, não executar pesquisa.

## Logística entre cidades

Tabela de recursos ofertados/demandados por cidade, distância/tempo de viagem observado, capacidade de carga e navios disponíveis informados pelo jogador, tempos de carregar e descarregar, efeitos de upgrades e bônus somente quando confirmados. Registrar remessas planejadas como eventos de saída e entrada futura. Recurso em trânsito não fica disponível simultaneamente em duas cidades.

Caso informação de origem/destino/tempo seja incompleta, mostrar "estimativa" ou "indeterminado". Estimar quantidade de viagens = ceil(volume / capacidade útil) com unidades coerentes. Se restrições de capacidade, tempo ou frota inviabilizarem objetivo, apontar o gargalo. Nada de clicar, transportar ou agendar ações no jogo automaticamente.

## Ligação com o Battle Engine

Para perdas/recrutamento desejado, calcular:

    reposicao_r = sum(perdas_tipo * custo_unitario_tipo_r)
    custo_manutencao_h = sum(quantidade_tipo * manutencao_tipo_h)

Ambos ajustados dentro das regras verificadas do servidor/perfil e descontos aplicáveis. Tempo de reposição considera filas e níveis do quartel/estaleiro, e não uma soma ingênua de tempos se várias cidades produzem em paralelo. Separar custo imediato, tempo, recursos em falta, incremento de ouro/h e efeitos de população.

Vincular simulação ao cenário econômico sem alterar a batalha. Exibir cenários de custo mínimo/central/máximo quando entrada incerta. Um objetivo é avaliar a sustentabilidade e a recuperação, e não apenas o resultado virtual.

## Otimizador econômico gradual

E0: comparar cenários manuais e determinar gargalo. E1: enumerar conjunto limitado de melhorias possíveis (pré-requisitos, orçamento vetorial, tempo, reserva mínima). E2: selecionar alternativas não dominadas por multiobjetivos (custo por recurso, tempo, produção, ouro, prioridade). E3: programação inteira/linear ou busca heurística, apenas se cálculos e casos pequenos estiverem validados; não é necessário introduzir IA generativa. Mostrar explicação de por que um cenário é superior sob pesos escolhidos.

## Telas e critérios mínimos

Painel com tabela por cidade e recurso, totais coerentes, tendência de estoque estimada, indicador de gargalos, objetivo com custo e cronograma, custo de tropa/reposição. Validação de pelo menos duas cidades, ouro global, taxa negativa, zero, dados ausentes, transferências em trânsito, capacidade e bônus expirados. O objetivo é emitir resultado compreensível mesmo sem captura automatizada.
