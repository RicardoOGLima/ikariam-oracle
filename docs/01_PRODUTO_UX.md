# 01 — Produto e experiência do jogador

## Proposta de valor

Uma estação de comando pessoal: o pai joga normalmente na aba Jogar e, sem precisar trocar de planilha, consulta sua situação econômica, calcula cenários de desenvolvimento, simula combates e entende o que realmente aconteceu depois de cada batalha.

O valor não é automatizar o jogo. É aumentar a compreensão das informações já disponíveis ao jogador por fontes autorizadas, e tornar decisões pessoais transparentes e quantificáveis.

## Navegação

- **Jogar:** WebView2 exibindo o site oficial; endereço/domínio visível; voltar, avançar, recarregar manualmente e abrir em navegador externo.
- **Império:** cidades, estoque por recurso, produção/consumo líquido, nível de edifícios, população, exército e situação das informações.
- **Economia:** caixa global de ouro, estoques por cidade, evolução de produção, rotas/manutenção, projeção, custo de objetivos, opções de desenvolvimento.
- **Simulador:** terrestre ou marítimo, configuração de dois lados, regras da versão, melhorias, cidade/porto/muralha, reservas, dados conhecidos versus hipóteses, resultado e perdas por rodada.
- **Relatórios:** importar arquivos ou colar relatórios permitidos; revisar dados, registrar batalha histórica e vincular a uma simulação; comparar resultados.
- **Inteligência:** resumos de tendências, divergências, qualidade do modelo, economia e objetivos; explicações sem executar decisões.
- **Configurações:** servidor/mundo, aparência, privacidade, backup, exportações, fontes de dados habilitadas e versão do motor.

## Jornadas essenciais

1. Abrir o aplicativo → clicar Jogar → autenticar no site oficial → jogar normalmente.
2. Importar dados voluntários ou preencher estado da cidade → revisar preview com timestamp → conferir painel consolidado.
3. Configurar objetivos de construção/expansão → visualizar faltas por recurso e tempo estimado → comparar alternativas com as mesmas premissas.
4. Preencher um cenário de combate, usando seu próprio histórico quando disponível → revisar hipóteses → simular → salvar previsão.
5. Ao terminar o combate, importar relatório → validar correspondência de participantes, contexto e horário → comparar previsto/real, por rodada e unidade. Caso não haja previsão anterior, fazer replay retrospectivo e rotular como retrospectivo.

## Requisitos do painel econômico

- Cinco recursos: madeira, vinho, mármore, cristal, enxofre; ouro apresentado como saldo consolidado da conta quando confirmado por fonte válida.
- Por cidade: estoque observado, capacidade, produção e consumo por hora, saldo líquido, edifícios e restrições.
- Indicadores: tempo estimado até saturação ou falta, fluxo de ouro, horizonte de manutenção, custos de reposição, estoque disponível para objetivos, andamento de construções e pesquisas.
- Projeção configurável de 24h/7d/30d, sempre com status de estimativa e atualização por fonte.
- Gerador de cenários: nível atual versus desejado; custos, efeitos, tempo e necessidades de logística. Comparar alternativas sem transformar recursos heterogêneos em número único arbitrário.

## Requisitos da análise de combate

- Entradas editáveis: composição, quantidades, melhorias reais de ataque/armadura por tipo de unidade, bônus, campo, reservas, eventos de reforço opcionais.
- Saídas: vencedor previsto ou indeterminado, rodadas, perda de cada unidade, reservas, muralha, moral, munição, custo de reposição e alertas de limitações.
- Visualização por rodada com gráficos e tabela; ícones e diagrama originais, sem copiar imagens do jogo.
- Comparação com resultado real em número absoluto e percentual, por unidade, lado e rodada. Ação de revisar entradas e rodar nova hipótese, preservando a previsão original.
- Não prometer probabilidades calibradas ou certeza de vitória até haver evidência suficiente. Para cenários desconhecidos, exibir intervalos e premissas, não percentuais fictícios de confiança.

## Direção visual

Interface escura ou light/off-white opcional, elegante e funcional, com azul profundo, dourado discreto, tipografia clara e iconografia própria inspirada em mapas e arquitetura clássica. Sem copiar telas do Ikariam. Resolução de desktop comum, lateral recolhível e área central com maior destaque ao jogo. Evitar excesso de elementos decorativos.

Em todas as telas com análise: apresentar uma pequena indicação de versão das regras e última observação, mas não repetir avisos sem utilidade. Diferenciar OBSERVADO, ESTIMADO, DESCONHECIDO e DEMO por texto e cor, com acessibilidade. Labels de unidade, grandezas, horário e diferença percentual precisam ser claros.

## MVP de presente

Uma primeira versão instalável/utilizável com navegador funcional, persistência local, gestão econômica básica com importação controlada, simulador experimental de cenários delimitados, histórico e comparativo simulado x real com edição manual de parâmetros. Sem prometer coleta automática, precisão total ou calibração autônoma. Evolução após uso do jogador e dados autorizados.
