---
title: Threads e processos na prática
order: 2
level: fundamental
summary: "Como programas criam fluxos de execução independentes: processos isolados, threads que compartilham memória, pools de workers e o custo de cada escolha."
tags: [threads, processos, thread pool, workers, isolamento]
---
## O que é uma thread e o que é um processo
Um **processo** é um programa em execução, com memória própria, arquivos abertos e identificador (PID). Uma **thread** (linha de execução) é uma sequência de instruções que roda dentro de um processo. Todo processo tem ao menos uma thread, a principal. Quando um processo cria mais threads, todas compartilham a memória e os arquivos dele, mas cada uma tem a própria pilha de chamadas (*stack*) e os próprios registradores.

O objetivo de ter várias threads ou processos é fazer mais de uma coisa ao mesmo tempo dentro de um programa: atender vários clientes, manter a interface viva enquanto um cálculo roda, ou usar todos os núcleos. O nome *thread* vem da ideia de um "fio" de execução; *process* vem do conceito de programa em andamento, presente nos primeiros sistemas de tempo compartilhado dos anos 1960.

**Antes de ler:** a lição "Concorrência vs paralelismo" desta trilha e a lição "SO - processos, threads e escalonamento" (Arquitetura de Computadores), que define stack, heap, troca de contexto e escalonador.

## O problema: isolar ou compartilhar?
Quando o programa precisa de várias linhas de execução, surge uma escolha. Se elas compartilham memória, trocar dados é rápido e simples, mas uma interfere na outra. Se são isoladas, uma falha não derruba a outra, mas conversar exige mecanismos explícitos e custa mais. Não existe opção melhor em tudo: a escolha depende do que você precisa proteger e do que precisa trocar.

## Modelo mental
Pense em um prédio de escritórios. Um **processo** é uma sala trancada, com seus próprios móveis e papéis. Uma **thread** é uma pessoa dentro da sala. Várias pessoas na mesma sala trabalham rápido sobre os mesmos papéis, mas podem rasgar o papel uma da outra. Pessoas em salas diferentes não se atrapalham, mas precisam passar bilhetes pelo corredor.

```mermaid
flowchart TB
  subgraph PA["Processo A (memória própria)"]
    TA1["Thread 1: stack própria"]
    TA2["Thread 2: stack própria"]
    HA[("Heap compartilhado")]
    TA1 --- HA
    TA2 --- HA
  end
  subgraph PB["Processo B (memória própria)"]
    TB1["Thread 1: stack própria"]
    HB[("Heap próprio")]
    TB1 --- HB
  end
  PA -. "pipe, socket, arquivo" .- PB
```

## Como funciona
### Criação e custo
Criar um processo exige que o sistema operacional monte um espaço de memória novo, tabelas e estruturas de controle. Criar uma thread é mais barato, pois reaproveita o espaço de memória existente. Trocar de contexto entre threads do mesmo processo também custa menos, porque não é preciso trocar o mapeamento de memória.

### Comunicação
- **Threads**: leem e escrevem as mesmas variáveis. É rápido, mas exige sincronização (lições de race conditions e locks).
- **Processos**: usam IPC (*inter-process communication*, comunicação entre processos): pipes, sockets, arquivos ou memória compartilhada explícita. Os dados costumam ser copiados.

### Isolamento e falhas
Se uma thread corrompe a memória, o processo inteiro pode cair, e todas as suas threads junto. Se um processo cai, os outros continuam. É por isso que navegadores usam um processo por aba: uma página que trava não leva o navegador todo.

### Pool de threads (thread pool)
Criar uma thread para cada tarefa pequena é caro e, em excesso, esgota a memória. Um **pool** mantém um número fixo de threads (os *workers*) prontas e uma fila de tarefas. Cada worker pega a próxima tarefa quando fica livre. Isso limita o uso de recursos e reaproveita as threads.

O laboratório simula um pool: cada tarefa tem uma duração, e a próxima tarefa vai para o worker que ficar livre primeiro. O resultado é o tempo total (*makespan*). Com tarefas 4, 3, 3, 2, 2, 1 e 2 workers, o total de trabalho é 15 e o ideal seria 7,5, mas o resultado é 8, porque as tarefas não dividem de forma perfeita.

```embed
name: lab/CodeLab
props:
  title: Simulador de pool de workers
  initialInput: "{\"tarefas\": [4, 3, 3, 2, 2, 1], \"workers\": 2}"
  initialCode: |
    const livres = new Array(input.workers).fill(0)
    for (const duracao of input.tarefas) {
      op()
      let menor = 0
      for (let i = 1; i < livres.length; i++) if (livres[i] < livres[menor]) menor = i
      livres[menor] += duracao
    }
    return { tempoTotal: Math.max(...livres), porWorker: livres }
```

Teste com 3 e 6 workers. Com 6 workers o tempo cai para 4, a duração da maior tarefa, que é o limite mínimo.

## Exemplo prático: threads no navegador e no Node
No JavaScript, o código da página roda em uma só thread. Para usar outro núcleo, cria-se um **Web Worker**, que roda em uma thread separada, sem acesso ao DOM, e conversa por mensagens:

```ts
// principal.ts
const worker = new Worker(new URL('./soma.ts', import.meta.url), { type: 'module' })
worker.postMessage({ numeros: [1, 2, 3, 4] })
worker.onmessage = (evento: MessageEvent<number>) => {
  console.log('soma:', evento.data)
}

// soma.ts (roda na outra thread)
self.onmessage = (evento: MessageEvent<{ numeros: number[] }>) => {
  const total = evento.data.numeros.reduce((a, b) => a + b, 0)
  self.postMessage(total)
}
```

Esse modelo evita race conditions por padrão, já que cada worker tem memória própria e os dados são copiados na mensagem. A lição "Memória compartilhada vs troca de mensagens" aprofunda essa escolha.

## Armadilhas comuns
- Criar uma thread por tarefa em um servidor sob carga: o consumo de memória e as trocas de contexto derrubam o desempenho. Use um pool.
- Supor que mais threads que núcleos aceleram cálculo. Só ajudam quando há espera de I/O.
- Esquecer que uma thread com erro não tratado pode derrubar o processo todo.
- Comparar processos e threads só por "velocidade": o isolamento muitas vezes vale o custo.

## Resumo
- Processo: memória isolada. Thread: linha de execução que divide a memória do processo.
- Threads comunicam-se com facilidade e correm risco de interferência. Processos protegem, mas a comunicação custa mais.
- Um pool de workers limita recursos e reaproveita threads.

## Exercícios
```quiz
type: choice
question: "O que cada thread de um mesmo processo possui só para si?"
options: ["O heap", "A stack e os registradores", "Os arquivos abertos", "O espaço de endereçamento"]
answer: 1
explanation: "Heap, arquivos e espaço de endereçamento são compartilhados. Cada thread tem sua própria pilha de chamadas e seu estado de registradores."
```
```quiz
type: boolean
question: "Se uma thread de um processo causa uma falha grave de memória, os outros processos do sistema também são derrubados."
answer: false
explanation: "O isolamento entre processos protege os demais. Já as outras threads do mesmo processo podem cair junto."
```
```quiz
type: choice
question: "Qual a principal vantagem de um pool de threads?"
options: ["Elimina a necessidade de sincronização", "Limita o número de threads e reaproveita as existentes", "Faz cada tarefa rodar mais rápido individualmente", "Dispensa o escalonador"]
answer: 1
explanation: "O pool evita o custo e o excesso de criar uma thread por tarefa, mantendo um número controlado de workers consumindo uma fila."
```
```quiz
type: short
question: "No laboratório do pool, com tarefas 4, 3, 3, 2, 2, 1 e 6 workers, qual o tempo total? (um número)"
accept: [4]
explanation: "Cada tarefa vai para um worker próprio, então o tempo é o da maior tarefa, 4."
```
