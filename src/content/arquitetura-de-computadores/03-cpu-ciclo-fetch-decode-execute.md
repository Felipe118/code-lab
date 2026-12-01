---
title: CPU e o ciclo fetch-decode-execute
order: 3
level: intermediario
summary: "Como a CPU executa um programa: registradores, instruções, o ciclo buscar-decodificar-executar e o pipeline."
tags: [cpu, registradores, instruções, pipeline, clock]
---
## O que é a CPU
A CPU (unidade central de processamento) é o componente que executa as instruções de um programa. Ela não entende Python, JavaScript ou C. Entende apenas uma lista pequena de operações simples, o **conjunto de instruções** (ISA, *instruction set architecture*): somar dois números, copiar um valor da memória para um registrador, comparar, saltar para outro ponto do programa. Todo programa, de qualquer linguagem, acaba traduzido para essas instruções.

O modelo em que programa e dados ficam na mesma memória e a CPU busca instruções uma a uma é a **arquitetura de von Neumann**, descrita por John von Neumann em 1945 e ainda a base dos computadores atuais. Os processadores modernos fazem muito mais do que o modelo simples, mas ele continua certo como ponto de partida.

**Antes de ler:** a lição de representação binária (instruções também são bits) e a de memória (endereços).
## O problema: transformar bits em ação
A memória guarda instruções codificadas como números. Algo precisa ler esses números, descobrir o que cada um significa e fazer o que pedem, na ordem certa, bilhões de vezes por segundo. A CPU resolve isso repetindo sempre o mesmo ciclo.
## Modelo mental
A CPU é uma pessoa seguindo uma receita com um dedo marcando a linha atual. Ela lê a linha, entende, faz, e move o dedo para a próxima. O dedo é o **contador de programa** (PC, *program counter*), um registrador que guarda o endereço da próxima instrução.

```mermaid
flowchart LR
  A["Fetch: ler a instrução no endereço do PC"] --> B["Decode: descobrir a operação e os operandos"]
  B --> C["Execute: a ULA calcula ou a memória é acessada"]
  C --> D["Write back: gravar o resultado"]
  D --> E["PC avança para a próxima instrução"]
  E --> A
```
## Como funciona
### Peças principais
- **Registradores**: pequenas memórias dentro da CPU, com acesso quase instantâneo. Uma CPU de 64 bits tem poucas dezenas deles, cada um com 64 bits.
- **ULA** (unidade lógica e aritmética): o circuito que faz somas, comparações e operações lógicas.
- **Unidade de controle**: lê a instrução e comanda os outros circuitos.
- **Clock**: um relógio que marca o ritmo. Uma CPU de 3 GHz dá 3 bilhões de pulsos por segundo, e cada etapa do ciclo leva ao menos um pulso.
### O ciclo, passo a passo
1. **Fetch (buscar)**: a CPU envia o valor do PC à memória e recebe a instrução. O PC é incrementado para apontar para a seguinte.
2. **Decode (decodificar)**: a unidade de controle separa os campos da instrução: qual operação (o *opcode*) e quais operandos (registradores, valores ou endereços).
3. **Execute (executar)**: a ULA faz o cálculo, ou a CPU lê ou escreve na memória.
4. **Write back (gravar)**: o resultado vai para um registrador ou para a memória.

Um salto ou desvio (`if`, laço, chamada de função) funciona escrevendo um novo valor no PC. É assim que um laço repete: ao fim do corpo, uma instrução de salto manda o PC de volta ao início.
### Exemplo em instruções
O código `c = a + b` vira algo como (notação simplificada): carregar `a` em R1, carregar `b` em R2, somar R1 e R2 em R3, gravar R3 em `c`. São quatro ciclos completos. Por isso uma linha de código de alto nível pode custar várias instruções.
### Pipeline
Se cada instrução só começasse depois da anterior terminar, os circuitos de cada etapa ficariam ociosos a maior parte do tempo. O **pipeline** (linha de montagem) resolve isso: enquanto uma instrução está na etapa de execução, a seguinte já está sendo decodificada e a outra já está sendo buscada. Com 4 etapas, em condições ideais, sai uma instrução concluída por pulso de clock. Porém um desvio condicional atrapalha: a CPU não sabe qual será a próxima instrução antes de avaliar a condição. Ela **prevê** o resultado (*branch prediction*) e continua. Se errar, descarta o trabalho adiantado, o que custa dezenas de pulsos.
## Exemplo prático
Na visualização abaixo, avance passo a passo e observe o PC, o registrador de instrução (IR), os registradores e a memória. Cada fase custa um pulso de clock neste modelo simplificado. No programa com laço, veja o salto condicional reescrever o PC.

```embed
name: arquitetura-de-computadores/CpuCycleViz
```

Agora um exemplo em código, sobre previsão de desvio:

```embed
name: lab/CodeLab
props:
  title: Previsão de desvio na prática
  initialInput: "100000"
  initialCode: |
    // soma só os valores >= 128 de um vetor
    function soma(v) {
      let s = 0
      for (let i = 0; i < v.length; i++) { op(); if (v[i] >= 128) s += v[i] }
      return s
    }
    const v = []
    for (let i = 0; i < input; i++) v.push((i * 37) % 256)
    return soma(v)
```
O número de operações contadas é o mesmo com o vetor ordenado ou embaralhado. O que muda em CPUs reais é o tempo: com dados ordenados o `if` é previsível (primeiro sempre falso, depois sempre verdadeiro) e o pipeline não é esvaziado. Isso é invisível no Big O, mas aparece no cronômetro.
## Armadilhas comuns
- Achar que mais GHz significa sempre mais velocidade. Importam também as instruções por ciclo, o cache e o número de núcleos.
- Esquecer que uma linha de código pode gerar muitas instruções.
- Confundir registrador (dentro da CPU, poucos bytes) com RAM (fora, gigabytes).
## Resumo
- A CPU repete o ciclo fetch, decode, execute, write back.
- O PC aponta para a próxima instrução, e saltos escrevem nele.
- Registradores são a memória mais rápida e menor do sistema.
- O pipeline sobrepõe etapas de instruções diferentes. Desvios mal previstos o esvaziam.
## Exercícios
```quiz
type: choice
question: "Qual é a função do contador de programa (PC)?"
options: ["Guardar o resultado da última soma", "Guardar o endereço da próxima instrução", "Contar quantos programas estão abertos", "Medir o tempo do clock"]
answer: 1
explanation: "O PC aponta para a próxima instrução a buscar. Saltos e chamadas de função funcionam escrevendo um novo valor nele."
```
```quiz
type: choice
question: "Qual é a ordem correta do ciclo de instrução?"
options: ["Execute, fetch, decode", "Decode, fetch, execute", "Fetch, decode, execute", "Fetch, execute, decode"]
answer: 2
explanation: "Primeiro a instrução é buscada na memória, depois decodificada para saber o que fazer, e por fim executada."
```
```quiz
type: boolean
question: "Um pipeline faz uma única instrução terminar mais rápido."
answer: false
explanation: "O pipeline aumenta a vazão: várias instruções ficam em etapas diferentes ao mesmo tempo. Cada instrução individual leva o mesmo número de etapas."
```
```quiz
type: short
question: "Quantos pulsos de clock por segundo tem uma CPU de 2 GHz? (use um número com todos os zeros, sem pontos)"
accept: [2000000000]
explanation: "1 GHz é 1 bilhão de pulsos por segundo, então 2 GHz são 2.000.000.000."
```
