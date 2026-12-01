---
title: Modelo de eventos, event loop e async
order: 5
level: intermediario
summary: "Como uma única thread atende muitas tarefas com um laço de eventos, filas de tarefas e microtarefas, e como async/await se encaixa nesse modelo."
tags: [event loop, async, promises, microtarefas, javascript, I/O não bloqueante]
---
## O que é o modelo de eventos
No **modelo de eventos**, um programa roda em uma única thread e reage a **eventos**: um clique, a chegada de dados da rede, o fim de um temporizador. Um componente chamado **event loop** (laço de eventos) fica repetindo um ciclo: pega o próximo evento pendente em uma fila e executa o código associado (o *callback*) até o fim. Só então pega o seguinte. O código nunca é interrompido no meio por outro callback.

Esse modelo serve para lidar com muita espera de I/O sem criar milhares de threads. Enquanto uma requisição espera o banco de dados, a thread atende outra. Ele é a base do JavaScript no navegador e no Node.js, e aparece também em Python (`asyncio`), Rust (`tokio`) e outros. A ideia vem de sistemas de interfaces gráficas dos anos 1980; o Node.js (2009, Ryan Dahl) levou o modelo para servidores.

**Antes de ler:** as lições "Concorrência vs paralelismo" e "Race conditions e atomicidade" desta trilha, e saber o que é uma função de *callback* (uma função passada para ser chamada depois).

## O problema: threads demais ou thread parada
Atender cada conexão com uma thread própria funciona para dezenas, mas não para dezenas de milhares: cada thread consome memória (a stack) e o escalonador gasta tempo trocando entre elas. Por outro lado, uma única thread que espera bloqueada (por exemplo, `leiaArquivoBloqueante()`) deixa tudo parado. O modelo de eventos resolve com **I/O não bloqueante**: o programa pede a operação ao sistema, segue em frente, e é avisado quando terminar.

## Modelo mental
Um garçom único atende todas as mesas. Ele anota o pedido de uma mesa, entrega à cozinha e, sem esperar o prato, vai à mesa seguinte. Quando a cozinha toca a campainha (um evento), ele leva o prato. O garçom nunca fica parado olhando a cozinha, mas se ele se demorar em uma tarefa longa (cortar uma carne inteira na frente do cliente), todas as outras mesas esperam.

```mermaid
flowchart TD
  S["Pilha de chamadas (call stack)"] -->|"vazia"| M{"Há microtarefas?"}
  M -->|"sim"| MT["Executa todas as microtarefas"]
  MT --> M
  M -->|"não"| T{"Há tarefa na fila de tarefas?"}
  T -->|"sim"| TT["Executa a próxima tarefa"]
  TT --> S
  T -->|"não"| W["Espera novos eventos"]
  W --> T
```

## Como funciona
### Pilha, fila de tarefas e microtarefas
Em JavaScript, há três peças:
- **Call stack** (pilha de chamadas): onde o código síncrono executa. O event loop só avança quando ela está vazia.
- **Fila de tarefas** (*task queue* ou macrotasks): eventos como `setTimeout`, cliques e respostas de rede entram aqui. Uma tarefa por rodada.
- **Fila de microtarefas**: callbacks de promises (`.then`, e o que vem após um `await`). Depois de cada tarefa, o laço esvazia **toda** a fila de microtarefas antes de passar à próxima tarefa.

Por isso uma promise já resolvida roda antes de um `setTimeout(..., 0)`:

```ts
console.log('A')
setTimeout(() => console.log('B'), 0)
Promise.resolve().then(() => console.log('C'))
console.log('D')
// saída: A D C B
```

Passo a passo: `A` e `D` são código síncrono e saem primeiro. O `setTimeout` vai para a fila de tarefas; o `.then` vai para a de microtarefas. Com a pilha vazia, o laço esvazia as microtarefas (`C`) e só então pega a tarefa do timer (`B`).

### Promises e async/await
Uma **promise** representa um valor que ainda não existe, mas existirá (ou falhará). `async/await` é uma sintaxe que deixa o código assíncrono parecido com o sequencial. Um `await` suspende a função e devolve o controle ao event loop; o restante da função vira uma microtarefa, retomada quando a promise se resolve.

```ts
async function buscarUsuario(id: number): Promise<string> {
  const resposta = await fetch(`/api/usuarios/${id}`) // suspende aqui
  const dados: { nome: string } = await resposta.json()
  return dados.nome
}
```

Enquanto a requisição está no ar, a thread atende outros eventos. Quando a resposta chega, a função continua de onde parou.

### Concorrência sem paralelismo, e o aviso sobre race conditions
Há uma só thread, então dois callbacks nunca rodam ao mesmo tempo. Mas, a cada `await`, outras tarefas podem rodar. Entre duas linhas separadas por um `await`, o estado pode mudar. Logo, check-then-act com `await` no meio continua sendo uma race condition.

### Bloquear o laço
Um laço longo de CPU em um callback impede que qualquer outro evento seja tratado: a página congela. Soluções: dividir o trabalho em pedaços pequenos, ou mandar o cálculo a um worker (outra thread).

## Exemplo prático
A visualização abaixo mostra a pilha de chamadas, as Web APIs (onde os timers esperam), a fila de microtarefas e a fila de tarefas. Avance passo a passo no cenário "setTimeout e Promise" e confira a ordem A, D, C, B. Depois experimente "async/await" e "Tarefa longa bloqueia o laço", em que um timer de 10 ms só roda depois de 50 ms.

```embed
name: concorrencia/EventLoopViz
```

Agora o mesmo cenário em código. O laboratório simula o event loop com duas filas, usando o mesmo cenário do exemplo acima. As ordens `script`, `micro` e `macro` mostram a mesma sequência do JavaScript real. O CodeLab não aceita funções assíncronas, por isso o laço é simulado com arrays.

```embed
name: lab/CodeLab
props:
  title: Simulador do event loop
  initialInput: "null"
  initialCode: |
    const log = []
    const macro = []
    const micro = []
    // script principal (código síncrono)
    log.push('script: início')
    macro.push('timeout 0')
    micro.push('promise.then')
    log.push('script: fim')
    // laço de eventos
    while (macro.length || micro.length) {
      op()
      while (micro.length) log.push('micro: ' + micro.shift())
      if (macro.length) log.push('macro: ' + macro.shift())
    }
    return log
```

Experimente enfileirar uma microtarefa dentro de outra (adicione um `micro.push` dentro do laço) e veja que ela também roda antes da próxima tarefa. Uma cadeia infinita de microtarefas, aliás, impede o laço de chegar às tarefas e às atualizações da tela.

## Armadilhas comuns
- Fazer cálculo pesado no thread principal e congelar a interface.
- Esquecer o `await` e trabalhar com uma promise no lugar do valor.
- Disparar muitas requisições em sequência com `await` dentro de um laço, quando elas poderiam ir em paralelo com `Promise.all`.
- Não tratar rejeições de promise: o erro some ou derruba o processo.
- Supor que `setTimeout(fn, 0)` roda "agora": ele roda depois do código atual e de todas as microtarefas.

## Resumo
- Uma thread, um laço de eventos, I/O não bloqueante: muita concorrência com pouca memória.
- Microtarefas (promises) rodam antes da próxima tarefa (timers, I/O).
- `await` devolve o controle ao laço. Callbacks longos o bloqueiam.

## Exercícios
```quiz
type: choice
question: "Qual a saída? console.log('1'); setTimeout(() => console.log('2'), 0); Promise.resolve().then(() => console.log('3')); console.log('4')"
options: ["1 2 3 4", "1 4 2 3", "1 4 3 2", "1 3 4 2"]
answer: 2
explanation: "O código síncrono sai primeiro (1, 4). Depois as microtarefas (3) e, por último, a tarefa do timer (2)."
```
```quiz
type: boolean
question: "Em JavaScript, dois callbacks do mesmo programa podem executar ao mesmo tempo na mesma thread."
answer: false
explanation: "O event loop executa um callback até o fim antes de começar o seguinte. Não há preempção entre callbacks."
```
```quiz
type: choice
question: "O que acontece quando um callback executa um laço de cálculo de vários segundos?"
options: ["O event loop o executa em paralelo com os demais", "Os outros eventos esperam, e a interface congela", "O navegador cria uma thread nova automaticamente", "O callback é cancelado"]
answer: 1
explanation: "Com uma só thread, nada mais roda até o callback terminar. Divida o trabalho ou use um worker."
```
```quiz
type: short
question: "Em A, setTimeout 0, promise.then, D (nesta ordem de escrita), qual é a posição (1 a 4) em que a saída da promise aparece? (um número)"
accept: [3]
explanation: "Saem A (1), D (2), a microtarefa da promise (3) e por fim o timer (4)."
```
