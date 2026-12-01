---
title: Pilhas, filas e deques
order: 3
level: fundamental
summary: "Três estruturas definidas pela regra de entrada e saída (LIFO, FIFO e as duas pontas), como implementá-las em O(1) e onde aparecem no dia a dia."
tags: [pilha, fila, deque, LIFO, FIFO]
---

## O que são pilhas, filas e deques

**Pilha**, **fila** e **deque** são estruturas de dados definidas não pela forma como guardam os elementos, mas pelas **regras de quem entra e quem sai**. Uma **pilha** (*stack*) devolve sempre o elemento inserido por último: **LIFO**, de *last in, first out*. Uma **fila** (*queue*) devolve sempre o mais antigo: **FIFO**, de *first in, first out*. Um **deque** (*double-ended queue*, pronuncia-se "dék") aceita inserir e remover nas **duas pontas**.

Elas existem para tornar explícita uma disciplina de ordem. Quando você sabe que só vai precisar do último item inserido (desfazer uma ação, voltar de uma chamada de função), uma pilha é suficiente e garante operações O(1). Quando precisa processar na ordem de chegada (pedidos, tarefas), usa uma fila. As ideias formais aparecem nos anos 1940 e 1950: Alan Turing já descrevia pilhas para sub-rotinas, e o termo LIFO vem da contabilidade de estoques.

**Antes de ler:** as lições "Arrays e memória contígua" e "Listas ligadas", e as classes O(1) e O(n) de Big O.

## O problema

Muitos problemas têm uma ordem natural de processamento:

- um editor precisa desfazer a **última** ação primeiro;
- um navegador volta para a **última** página visitada;
- uma impressora atende os documentos na **ordem de chegada**;
- uma travessia de grafo precisa guardar "o que falta visitar".

Usar um array comum para tudo isso funciona, mas deixa a regra implícita e convida a erros, como remover do começo (O(n)) sem notar. Nomear a disciplina e limitar as operações permitidas deixa o código mais claro e mais rápido.

## Modelo mental

```mermaid
flowchart LR
  subgraph P["Pilha (LIFO)"]
    direction TB
    P3["topo: 30"] --- P2["20"] --- P1["base: 10"]
  end
  subgraph F["Fila (FIFO)"]
    direction LR
    F1["frente: 10"] --- F2["20"] --- F3["fim: 30"]
  end
  subgraph D["Deque"]
    direction LR
    D1["ponta A: 10"] --- D2["20"] --- D3["ponta B: 30"]
  end
```

- **Pilha:** uma pilha de pratos. Você só põe e tira do **topo**.
- **Fila:** a fila de um caixa. Quem chega entra no **fim**, quem é atendido sai da **frente**.
- **Deque:** uma fila em que as duas pontas aceitam entrada e saída, como um vagão de trem com portas nos dois lados.

## Como funciona

### Pilha

Operações básicas, todas **O(1)**:

| Operação | Efeito |
|---|---|
| `push(x)` | Coloca `x` no topo |
| `pop()` | Remove e devolve o topo |
| `peek()` | Devolve o topo sem remover |
| `isEmpty()` | Informa se está vazia |

Um array já implementa isso: o **fim** do array é o topo, pois inserir e remover no fim é O(1) amortizado.

```ts
class Pilha<T> {
  private itens: T[] = []

  push(valor: T): void {
    this.itens.push(valor)
  }

  pop(): T | undefined {
    return this.itens.pop()
  }

  peek(): T | undefined {
    return this.itens[this.itens.length - 1]
  }

  get tamanho(): number {
    return this.itens.length
  }
}
```

**Exemplo: parênteses balanceados.** Para checar se `{[()]}` está bem formado, empilhe cada abertura; ao ver um fechamento, o topo precisa ser a abertura correspondente. A pilha funciona aqui porque o último símbolo aberto é sempre o primeiro que deve ser fechado.

```ts
const PARES: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

function balanceado(texto: string): boolean {
  const pilha: string[] = []
  for (const c of texto) {
    if (c === '(' || c === '[' || c === '{') pilha.push(c)
    else if (c in PARES) {
      if (pilha.pop() !== PARES[c]) return false
    }
  }
  return pilha.length === 0 // sobrou abertura sem fechar?
}
```

### Fila

| Operação | Efeito |
|---|---|
| `enqueue(x)` | Coloca `x` no fim |
| `dequeue()` | Remove e devolve o da frente |
| `peek()` | Devolve o da frente sem remover |

Com um array, `dequeue` usando `shift()` custa **O(n)**, porque todos os elementos andam uma casa. Há duas saídas comuns para manter tudo em O(1):

1. **Lista ligada com `head` e `tail`.** Remove na cabeça e insere na cauda, ambos O(1).
2. **Buffer circular.** Um array de capacidade fixa com dois índices, `inicio` e `fim`, que dão a volta ao chegar ao final.

```ts
class FilaCircular<T> {
  private dados: (T | undefined)[]
  private inicio = 0
  private tamanho = 0

  constructor(private capacidade: number) {
    this.dados = new Array<T | undefined>(capacidade)
  }

  enqueue(valor: T): boolean {
    if (this.tamanho === this.capacidade) return false // cheia
    this.dados[(this.inicio + this.tamanho) % this.capacidade] = valor
    this.tamanho += 1
    return true
  }

  dequeue(): T | undefined {
    if (this.tamanho === 0) return undefined
    const valor = this.dados[this.inicio]
    this.dados[this.inicio] = undefined
    this.inicio = (this.inicio + 1) % this.capacidade // dá a volta
    this.tamanho -= 1
    return valor
  }
}
```

O operador `%` (resto da divisão) faz o índice voltar a 0 depois da última posição. Assim, o espaço liberado na frente é reaproveitado e **nada precisa ser deslocado**.

### Deque

Aceita `pushFront`, `pushBack`, `popFront` e `popBack`, todos O(1) quando implementado com buffer circular ou lista duplamente ligada. Serve para as duas disciplinas ao mesmo tempo (um deque pode ser usado como pilha ou como fila) e para algoritmos que precisam das duas pontas, como o da **janela deslizante com máximo**, em que o deque guarda candidatos em ordem decrescente e descarta os que ficam para trás.

## Onde aparecem

- **Pilha de chamadas:** cada chamada de função empilha um *frame* com variáveis locais e endereço de retorno; ao terminar, o frame é desempilhado. A recursão profunda demais esgota essa pilha (*stack overflow*).
- **Desfazer/refazer:** duas pilhas, uma para as ações feitas e outra para as desfeitas.
- **Avaliação de expressões:** a notação pós-fixa (`3 4 + 2 *`) é avaliada com uma pilha.
- **Busca em profundidade (DFS) e em largura (BFS):** a DFS usa pilha (ou a pilha de chamadas); a BFS usa fila. Veja a lição "Grafos: BFS e DFS" da trilha Algoritmos.
- **Filas de tarefas e mensageria:** processamento em ordem de chegada, com consumidores retirando da frente.
- **Escalonamento de processos:** o sistema operacional mantém filas de processos prontos.

## Armadilhas comuns

- **Usar `shift()` como `dequeue` em array grande.** Cada chamada custa O(n). Em um laço, vira O(n²). Use índice de início, lista ligada ou buffer circular.
- **Esquecer de tratar a estrutura vazia.** `pop()` e `dequeue()` em uma estrutura vazia devolvem `undefined` em JavaScript e lançam exceção em outras linguagens. Decida o contrato e teste.
- **Fila circular que não distingue cheia de vazia.** Se só se guardam `inicio` e `fim`, as duas situações parecem iguais. Guardar também o `tamanho` resolve.
- **Confundir pilha e fila em um algoritmo de grafos.** Trocar uma pela outra troca a DFS pela BFS e muda o resultado (por exemplo, o caminho mais curto só é garantido com a fila).
- **Fila sem limite.** Em sistemas reais, uma fila que cresce sem teto esconde um problema: quando o produtor é mais rápido que o consumidor, a memória acaba. Defina um limite ou um mecanismo de contrapressão.

## Resumo

- **Pilha** = LIFO, operações no topo, todas O(1); um array resolve.
- **Fila** = FIFO, entra no fim e sai na frente; para O(1), use lista ligada com cauda ou buffer circular, nunca `shift()` em array grande.
- **Deque** = inserção e remoção nas duas pontas em O(1).
- A escolha vem da **regra de ordem** que o problema exige, não de como os dados são guardados.
- Pilha de chamadas, desfazer, DFS, BFS e filas de tarefas são usos clássicos.

## Exercícios

```quiz
type: choice
question: "Os elementos 1, 2 e 3 entram, nessa ordem, em uma pilha. Depois ocorrem dois pop(). Qual elemento sobra?"
options: ["1", "2", "3", "A pilha fica vazia"]
answer: 0
explanation: "Em uma pilha sai sempre o último a entrar: o primeiro pop devolve 3 e o segundo devolve 2. Sobra o 1, que entrou primeiro."
```

```quiz
type: boolean
question: "Em uma fila implementada sobre um array comum, usar shift() para remover da frente é uma operação O(1)."
answer: false
explanation: "shift() remove o primeiro elemento e desloca todos os demais uma posição, o que custa O(n). Para O(1), use um índice de início, um buffer circular ou uma lista ligada."
```

```quiz
type: short
question: "Uma fila circular tem capacidade 5, inicio = 3 e tamanho = 4. Em que posição do array entra o próximo elemento? (um número)"
accept: [2]
explanation: "A posição é (inicio + tamanho) mod capacidade = (3 + 4) mod 5 = 7 mod 5 = 2. O índice dá a volta ao passar do fim do array."
```

```quiz
type: choice
question: "Qual estrutura é a mais adequada para checar se uma expressão tem parênteses e colchetes balanceados?"
options: ["Fila", "Pilha", "Deque usado como fila", "Array ordenado"]
answer: 1
explanation: "O último símbolo aberto precisa ser o primeiro a ser fechado. Isso é exatamente a regra LIFO de uma pilha."
```

```quiz
type: choice
question: "Qual estrutura permite inserir e remover nas duas pontas em O(1)?"
options: ["Pilha", "Fila simples", "Deque", "Array ordenado"]
answer: 2
explanation: "O deque (double-ended queue) foi definido justamente para isso, e é implementado com buffer circular ou lista duplamente ligada."
```
