---
title: Concorrência vs paralelismo
order: 1
level: fundamental
summary: "A diferença entre lidar com várias tarefas ao mesmo tempo e executá-las no mesmo instante, e por que o ganho de velocidade tem um limite (lei de Amdahl)."
tags: [concorrência, paralelismo, amdahl, speedup, fundamentos]
---
## O que é concorrência e o que é paralelismo
**Concorrência** é a capacidade de um programa ter várias tarefas em andamento ao mesmo tempo, mesmo que, em cada instante, só uma esteja de fato executando. É uma propriedade da *estrutura* do programa: ele foi organizado em partes que podem progredir de forma independente e se intercalar. **Paralelismo** é executar várias tarefas literalmente no mesmo instante, cada uma em um núcleo (*core*) diferente da CPU. É uma propriedade da *execução*, e depende de hardware com mais de um núcleo.

Os dois servem a objetivos distintos. A concorrência ajuda a manter o programa responsivo e a não desperdiçar tempo esperando (por disco, rede ou usuário). O paralelismo ajuda a terminar mais rápido um trabalho pesado de cálculo. A distinção é popularmente associada a Rob Pike, um dos criadores da linguagem Go, que resumiu: concorrência é lidar com muitas coisas ao mesmo tempo, paralelismo é fazer muitas coisas ao mesmo tempo.

**Antes de ler:** saber que uma CPU executa instruções e que o sistema operacional alterna programas entre os núcleos. A lição "SO - processos, threads e escalonamento", da trilha de Arquitetura de Computadores, explica essa base.

## O problema: esperar custa caro
Um programa que lê um arquivo da rede fica parado até a resposta chegar. Em termos de CPU, essa espera dura milhões de instruções que poderiam ter sido executadas. Se o programa só sabe fazer uma coisa por vez, tudo o mais (a interface, outras requisições) congela enquanto ele espera. Por outro lado, quando o trabalho é puramente de cálculo, como processar uma imagem grande, um único núcleo vira o gargalo, enquanto os outros ficam ociosos.

## Modelo mental
Imagine um cozinheiro que prepara dois pratos. Ele coloca o arroz no fogo e, enquanto a água ferve, corta os legumes. Há dois pratos em andamento e uma só pessoa: isso é **concorrência**. Se contratar um segundo cozinheiro e cada um cuidar de um prato, os dois pratos avançam no mesmo instante: isso é **paralelismo**. Dá para ter concorrência sem paralelismo (um cozinheiro), paralelismo sem concorrência no sentido estrutural (dois cozinheiros repetindo a mesma receita em lotes independentes) e os dois juntos.

```mermaid
flowchart LR
  subgraph C["Concorrência: 1 núcleo, tarefas intercaladas"]
    direction LR
    A1["A"] --> B1["B"] --> A2["A"] --> B2["B"]
  end
  subgraph P["Paralelismo: 2 núcleos, no mesmo instante"]
    direction TB
    N1["Núcleo 1: A A A"]
    N2["Núcleo 2: B B B"]
  end
```

## Como funciona
### Concorrência sem paralelismo
Com um só núcleo, o sistema alterna as tarefas. Quando uma tarefa fica bloqueada esperando I/O (entrada e saída), o escalonador entrega o núcleo a outra. A alternância é rápida o bastante para parecer simultânea. O ganho aqui é de **vazão** e **responsividade**, não de velocidade bruta: a soma do trabalho útil de CPU continua a mesma.

### Paralelismo
Com *n* núcleos, até *n* tarefas progridem no mesmo instante. Se o trabalho puder ser dividido em partes independentes, o tempo total cai. Mas dividir tem custo (coordenar, juntar resultados) e nem todo trabalho pode ser dividido.

### O limite do ganho: lei de Amdahl
**Speedup** (aceleração) é quanto mais rápido o programa fica: tempo antes dividido pelo tempo depois. A **lei de Amdahl** (de Gene Amdahl, 1967) diz que, se uma fração *p* do trabalho pode ser paralelizada e o resto (1 − p) é inevitavelmente sequencial, o speedup com *n* núcleos é:

`speedup = 1 / ((1 − p) + p / n)`

Por que funciona: o tempo total é a soma da parte sequencial, que não encolhe, com a parte paralela, que é dividida por *n*. Mesmo com infinitos núcleos, o termo `p / n` some, mas `(1 − p)` permanece. Com p = 0,9, o teto é 1 / 0,1 = 10, não importa quantos núcleos existam.

Use o laboratório para ver a curva. Com p = 0,9, 8 núcleos dão cerca de 4,7 vezes, e 1000 núcleos dão cerca de 9,9.

```embed
name: lab/CodeLab
props:
  title: Lei de Amdahl
  initialInput: "{\"p\": 0.9, \"nucleos\": [1, 2, 4, 8, 16, 1000]}"
  initialCode: |
    const resultado = {}
    for (const n of input.nucleos) {
      op()
      const s = 1 / ((1 - input.p) + input.p / n)
      resultado[n + ' núcleos'] = Math.round(s * 100) / 100
    }
    return resultado
```

Altere `p` para 0.5 e 0.99 e compare os tetos (2 e 100).

## Exemplo prático: qual ferramenta usar
- **Muito I/O** (servidor web, chamadas de API): concorrência resolve. Um único núcleo atende milhares de conexões porque quase todas estão esperando.
- **Muito cálculo** (codificar vídeo, simular física): paralelismo resolve, dividindo os dados entre núcleos.
- **Os dois** (servidor que também processa imagens): combine, por exemplo um laço de eventos para a rede e um conjunto de workers para o cálculo.

## Armadilhas comuns
- Tratar os termos como sinônimos. Um programa concorrente pode rodar bem em um único núcleo e não ficar mais rápido ao ganhar outro.
- Esperar speedup linear. A parte sequencial, a coordenação e o acesso à memória limitam o ganho.
- Paralelizar trabalho pequeno: o custo de criar e coordenar as tarefas pode superar o ganho.
- Achar que concorrência é de graça. Tarefas que compartilham dados trazem bugs novos (veja a lição de race conditions).

## Resumo
- Concorrência é estrutura (várias tarefas em andamento). Paralelismo é execução (várias no mesmo instante, em núcleos distintos).
- Concorrência atende bem I/O. Paralelismo atende bem cálculo.
- Lei de Amdahl: o speedup máximo é `1 / (1 − p)`, limitado pela parte sequencial.

## Exercícios
```quiz
type: choice
question: "Um programa tem uma CPU de um único núcleo e atende várias requisições alternando entre elas. Isso é:"
options: ["Paralelismo, pois há várias requisições", "Concorrência sem paralelismo", "Nem concorrência nem paralelismo", "Paralelismo sem concorrência"]
answer: 1
explanation: "Várias tarefas estão em andamento, mas só uma executa em cada instante, pois há um núcleo. Isso é concorrência sem paralelismo."
```
```quiz
type: boolean
question: "Adicionar mais núcleos sempre reduz o tempo de execução de qualquer programa na mesma proporção."
answer: false
explanation: "A parte sequencial do programa não se divide, e coordenar tarefas tem custo. A lei de Amdahl mostra que o ganho tem teto."
```
```quiz
type: short
question: "Pela lei de Amdahl, qual o speedup máximo de um programa com 50% de trabalho paralelizável, com infinitos núcleos? (um número)"
accept: [2]
explanation: "1 / (1 − 0,5) = 2. A metade sequencial limita o ganho a duas vezes."
```
```quiz
type: choice
question: "Qual tipo de carga tende a se beneficiar mais só de concorrência, mesmo em um único núcleo?"
options: ["Cálculo numérico intenso", "Muitas tarefas que passam a maior parte do tempo esperando I/O", "Compressão de arquivos", "Renderização de gráficos 3D"]
answer: 1
explanation: "Enquanto uma tarefa espera a rede ou o disco, o núcleo executa outra. O tempo de espera deixa de ser desperdiçado."
```
