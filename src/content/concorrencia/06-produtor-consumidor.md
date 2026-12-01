---
title: Produtor-consumidor e filas limitadas
order: 6
level: intermediario
summary: "O padrão em que umas threads produzem itens e outras os consomem por meio de um buffer limitado, com semáforos ou variáveis de condição e contrapressão."
tags: [produtor-consumidor, buffer, semáforo, fila bloqueante, backpressure]
---
## O que é o problema produtor-consumidor
O **produtor-consumidor** é um padrão de coordenação em que **produtores** geram itens (tarefas, mensagens, linhas de log) e os colocam em uma estrutura compartilhada, e **consumidores** retiram esses itens e os processam. A estrutura intermediária, normalmente uma fila, é o **buffer**. Quando o buffer tem tamanho máximo, ele é um **buffer limitado** (*bounded buffer*).

O padrão serve para desacoplar quem gera trabalho de quem o executa: cada lado trabalha no seu ritmo, e o buffer absorve picos. Ele está por trás de filas de mensagens, pools de threads (o pool da lição de threads é um consumidor de uma fila de tarefas), pipelines de dados e servidores web. O problema foi apresentado por Dijkstra nos anos 1960 como exemplo para semáforos.

**Antes de ler:** as lições "Race conditions e atomicidade" e "Locks, semáforos e deadlock" desta trilha, que definem região crítica, mutex e semáforo.

## O problema: ritmos diferentes e dados compartilhados
Se produtores forem mais rápidos que consumidores, o buffer cresce sem parar até esgotar a memória. Se forem mais lentos, os consumidores ficam procurando itens que não existem. E como o buffer é compartilhado, inserir e remover simultaneamente sem proteção é uma race condition. São três requisitos ao mesmo tempo:

1. Acesso ao buffer em exclusão mútua.
2. Se o buffer está **cheio**, o produtor espera, sem perder item.
3. Se o buffer está **vazio**, o consumidor espera, sem ficar em laço ocupado.

## Modelo mental
Uma esteira de fábrica com 5 posições. O operador que coloca peças (produtor) para quando a esteira está lotada. O operador que retira (consumidor) para quando está vazia. Cada vez que um retira uma peça, avisa o outro que há vaga; cada vez que um coloca, avisa que há peça.

```mermaid
flowchart LR
  P["Produtores"] -->|"put (espera se cheio)"| B[("Buffer limitado")]
  B -->|"take (espera se vazio)"| C["Consumidores"]
```

## Como funciona
### Solução com semáforos
Usam-se três sincronizadores:
- `vagas`: semáforo com contador inicial igual à capacidade (quantos itens ainda cabem).
- `itens`: semáforo com contador inicial 0 (quantos itens há para consumir).
- `mutex`: protege o acesso ao buffer em si.

```ts
// pseudocódigo com semáforos (acquire bloqueia se o contador é 0)
function produzir(item: Item): void {
  vagas.acquire()      // espera haver vaga
  mutex.lock()
  buffer.push(item)
  mutex.unlock()
  itens.release()      // avisa: há um item a mais
}

function consumir(): Item {
  itens.acquire()      // espera haver item
  mutex.lock()
  const item = buffer.shift() as Item
  mutex.unlock()
  vagas.release()      // avisa: há uma vaga a mais
  return item
}
```

Por que funciona: os dois semáforos de contagem codificam o estado do buffer (vagas e itens). O produtor só passa quando há vaga, e o consumidor só quando há item, então não há estouro nem leitura de buffer vazio. O mutex garante que a manipulação do array em si seja atômica. A ordem importa: adquirir o mutex **antes** do semáforo de vagas causaria deadlock, pois o produtor seguraria o mutex enquanto espera uma vaga que só o consumidor (bloqueado no mutex) poderia liberar.

### Alternativas
- **Fila bloqueante** pronta (`BlockingQueue` em Java, `queue.Queue` em Python, canais em Go): encapsula tudo isso em `put` e `take`.
- **Variáveis de condição**: o thread espera por uma condição ("buffer não vazio") e é acordado por outro, sempre dentro de um laço que reavalia a condição.

### Contrapressão (backpressure)
Quando o buffer enche, o produtor desacelera. Esse é um mecanismo útil, não um defeito: propaga o limite do consumidor para trás e evita o esgotamento de memória. Alternativas em sistemas reais: bloquear o produtor, descartar itens (com política explícita), ou rejeitar com erro.

## Exemplo prático
Na visualização abaixo, ajuste a capacidade do buffer, o número de produtores e consumidores e o tempo que cada um gasta por item. Com produtor rápido e consumidor lento, o buffer enche e o produtor fica bloqueado; invertendo as taxas, quem espera é o consumidor.

```embed
name: concorrencia/ProducerConsumerViz
```

Agora o mesmo cenário em código. O laboratório simula um buffer limitado com um produtor (`P`) e um consumidor (`C`). A entrada traz a capacidade e a ordem dos passos. `P` insere se houver vaga; `C` retira se houver item. Quando o passo não pode ser feito, o log registra a espera.

```embed
name: lab/CodeLab
props:
  title: Buffer limitado
  initialInput: "{\"capacidade\": 2, \"ordem\": \"PPPPCCCCCC\"}"
  initialCode: |
    const buffer = []
    const log = []
    let proximo = 1
    for (const t of input.ordem) {
      op()
      if (t === 'P') {
        if (buffer.length < input.capacidade) {
          buffer.push(proximo++)
          log.push('P produziu, buffer=[' + buffer + ']')
        } else {
          log.push('P espera: buffer cheio')
        }
      } else {
        if (buffer.length > 0) {
          log.push('C consumiu ' + buffer.shift() + ', buffer=[' + buffer + ']')
        } else {
          log.push('C espera: buffer vazio')
        }
      }
    }
    return log
```

Com capacidade 2, o terceiro e o quarto `P` esperam. Troque a ordem para `"PCPCPCPC"` e não há esperas. Aumente a capacidade para 4 e veja o buffer absorver a rajada.

## Armadilhas comuns
- Buffer sem limite: sob carga, a memória acaba. Defina um limite e uma política para quando estiver cheio.
- Espera ocupada (`while (vazio) {}`): gasta CPU à toa. Use bloqueio ou notificação.
- Adquirir o mutex antes do semáforo de vagas ou itens, causando deadlock.
- Usar `if` em vez de `while` ao esperar uma condição: acordar não garante que a condição ainda vale.
- Descartar itens silenciosamente. Se descartar, registre e meça.

## Resumo
- Produtores e consumidores se comunicam por um buffer, que desacopla seus ritmos.
- Buffer limitado exige: exclusão mútua, espera se cheio, espera se vazio.
- Semáforos (`vagas`, `itens`) mais um mutex resolvem; filas bloqueantes prontas fazem isso por você.
- O limite do buffer é a contrapressão que protege o sistema.

## Exercícios
```quiz
type: choice
question: "Para que serve o semáforo 'vagas', iniciado com a capacidade do buffer?"
options: ["Bloquear consumidores quando o buffer está vazio", "Bloquear produtores quando o buffer está cheio", "Proteger o array contra acesso simultâneo", "Contar quantas threads existem"]
answer: 1
explanation: "Cada produção consome uma vaga. Com zero vagas, o produtor espera até um consumidor liberar uma."
```
```quiz
type: boolean
question: "Em um buffer limitado, pegar o mutex antes de esperar por uma vaga pode causar deadlock."
answer: true
explanation: "O produtor segura o mutex esperando vaga, e o consumidor, que liberaria a vaga, não consegue entrar para consumir porque o mutex está ocupado."
```
```quiz
type: choice
question: "O que é contrapressão (backpressure)?"
options: ["Uma falha de hardware", "O consumidor lento fazendo o produtor desacelerar ou ser limitado", "Um tipo de deadlock", "Uma técnica para aumentar o buffer indefinidamente"]
answer: 1
explanation: "Ao limitar o buffer, o ritmo do consumidor se propaga ao produtor, protegendo a memória."
```
```quiz
type: short
question: "No laboratório, com capacidade 2 e ordem PPPPCCCCCC, quantos 'P espera' aparecem no log? (um número)"
accept: [2]
explanation: "Os dois primeiros P enchem o buffer. O terceiro e o quarto esperam."
```
