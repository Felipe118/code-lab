---
title: Listas ligadas
order: 2
level: fundamental
summary: "Nós ligados por ponteiros: o que se ganha em inserção e remoção, o que se perde em acesso, e quando uma lista ligada realmente vale a pena."
tags: [lista ligada, ponteiros, nós, deque]
---

## O que é uma lista ligada

Uma **lista ligada** (*linked list*) é uma sequência de elementos em que cada elemento vive em um pequeno objeto chamado **nó**, e cada nó guarda duas coisas: o **valor** e uma **referência** (um ponteiro) para o próximo nó. A lista inteira é acessada por uma única referência, a **cabeça** (`head`), que aponta para o primeiro nó. O último nó aponta para `null`, que significa "não há próximo".

Ela existe para resolver a fraqueza do array: inserir e remover sem deslocar os demais elementos. Como os nós não precisam ficar lado a lado na memória, abrir espaço em uma posição é só uma questão de mudar ponteiros. A estrutura foi uma das primeiras criadas para linguagens de processamento de listas, como o IPL e o Lisp, nos anos 1950, em que a lista é a estrutura de dados principal da linguagem.

**Antes de ler:** a lição "Arrays e memória contígua" (para a comparação), a ideia de referência ou ponteiro (um valor que indica *onde* está outro objeto) e as classes O(1) e O(n) de Big O.

## O problema

Em um array, inserir no começo exige mover todos os elementos. Se uma aplicação insere e remove no início o tempo todo, como um histórico em que o item mais novo entra na frente, esse deslocamento domina o custo.

A lista ligada troca de lado: inserir na frente passa a ser trivial, mas **o acesso por posição deixa de ser instantâneo**, porque não há uma fórmula que leve ao nó 500. É preciso começar na cabeça e seguir os ponteiros um por um.

## Modelo mental

Pense em uma caça ao tesouro. Você recebe a primeira pista (a cabeça). Cada pista contém um valor e diz onde está a próxima. A última diz "fim". Para chegar à pista 5, não há atalho: é preciso passar pelas quatro anteriores.

```mermaid
flowchart LR
  H["head"] --> A["7 | próximo"]
  A --> B["3 | próximo"]
  B --> C["9 | próximo"]
  C --> N["null"]
```

Em código, o nó e a lista são pequenos:

```ts
class No<T> {
  constructor(
    public valor: T,
    public proximo: No<T> | null = null,
  ) {}
}

class ListaLigada<T> {
  private head: No<T> | null = null
  private tamanho = 0

  get length(): number {
    return this.tamanho
  }
}
```

## Como funciona

### Inserir no início: O(1)

1. Crie um nó novo cujo `proximo` é a cabeça atual.
2. Faça a cabeça apontar para o nó novo.

Nenhum outro nó é tocado, e o custo não depende do tamanho da lista.

```ts
// Dentro da classe ListaLigada
inserirNoInicio(valor: T): void {
  this.head = new No(valor, this.head)
  this.tamanho += 1
}
```

### Inserir no fim: O(n) (sem ponteiro para a cauda)

Com apenas a cabeça, é preciso percorrer a lista até o último nó para ligá-lo ao novo. Guardar também uma referência `tail` (a **cauda**) reduz isso a O(1).

```ts
inserirNoFim(valor: T): void {
  const novo = new No(valor)
  if (!this.head) {
    this.head = novo
  } else {
    let atual = this.head
    while (atual.proximo) atual = atual.proximo // anda até o último
    atual.proximo = novo
  }
  this.tamanho += 1
}
```

### Buscar e remover por valor: O(n)

Para achar um valor, ande pela lista comparando. Para remover, é preciso conhecer o nó **anterior** ao que sai, porque é ele que deve passar a apontar para o seguinte. Por isso o código guarda dois ponteiros durante o percurso:

```ts
remover(valor: T): boolean {
  let anterior: No<T> | null = null
  let atual = this.head

  while (atual) {
    if (atual.valor === valor) {
      if (anterior) anterior.proximo = atual.proximo // pula o nó
      else this.head = atual.proximo // removeu a cabeça
      this.tamanho -= 1
      return true
    }
    anterior = atual
    atual = atual.proximo
  }
  return false
}
```

**Por que funciona?** Os nós só são alcançáveis por ponteiros, a partir da cabeça. Quando nenhum ponteiro aponta mais para um nó, o programa não consegue mais chegar nele, e o coletor de lixo (ou o programador, em linguagens como C) pode liberar a memória.

### Acesso por posição: O(n)

Para ler o elemento de índice `i`, é preciso dar `i` passos a partir da cabeça. Não há atalho, porque os nós podem estar em qualquer lugar da memória.

## Veja funcionando

Use os botões para inserir, buscar e remover. Repare no contador de **nós visitados**: inserir no início visita zero, e inserir no fim ou remover o último visita a lista toda.

```embed
name: estruturas-de-dados/LinkedListViz
```

## Variações

| Variação | O que muda | Efeito |
|---|---|---|
| **Lista com cauda** | Guarda `head` e `tail` | Inserir no fim vira O(1) |
| **Duplamente ligada** | Cada nó tem `proximo` e `anterior` | Percorre nos dois sentidos; remover um nó já conhecido é O(1) |
| **Circular** | O último nó aponta para a cabeça | Útil para rodízios e buffers circulares |
| **Com sentinela** | Um nó falso no início | Elimina o caso especial de "remover a cabeça" |

A lista **duplamente ligada** gasta mais memória por nó (dois ponteiros), mas é a base de estruturas como o histórico de navegação e do cache LRU, em que é preciso remover um nó do meio sabendo só a sua posição.

## Exemplo prático: inverter uma lista

Um exercício clássico e uma boa demonstração de manipulação de ponteiros: inverter a lista sem criar nós novos, em O(n) de tempo e O(1) de espaço.

```ts
function inverter<T>(head: No<T> | null): No<T> | null {
  let anterior: No<T> | null = null
  let atual = head

  while (atual) {
    const proximo = atual.proximo // guarda antes de perder a ligação
    atual.proximo = anterior // inverte a seta
    anterior = atual
    atual = proximo
  }
  return anterior // novo head
}
```

A regra de ouro: **guarde o próximo antes de mudar o ponteiro**, ou o resto da lista fica inacessível.

## Lista ligada contra array

| | Array | Lista ligada |
|---|---|---|
| Acesso por índice | O(1) | O(n) |
| Inserir no início | O(n) | O(1) |
| Inserir no fim | O(1) amortizado | O(n), ou O(1) com cauda |
| Remover um nó já localizado | O(n) (desloca) | O(1) se tiver o anterior |
| Memória por elemento | só o valor | valor + ponteiro(s) |
| Cache do processador | muito favorável | desfavorável |

A última linha pesa mais do que parece. Na prática, em listas pequenas e médias, um array costuma ser **mais rápido** que uma lista ligada até em inserções no meio, porque o deslocamento é feito sobre memória contígua e em cache, enquanto cada salto de ponteiro pode causar uma falha de cache. A lista ligada vence quando as inserções e remoções são frequentes, a lista é grande e já se tem uma referência para o nó que será alterado.

## Armadilhas comuns

- **Perder a cabeça.** Mover `head` para o próximo sem guardar o anterior deixa o início da lista inacessível.
- **Esquecer os casos de borda.** Lista vazia, lista com um elemento e remoção da cabeça ou do último nó são os pontos em que a maioria dos bugs aparece. Teste sempre esses quatro.
- **Laço infinito em lista circular acidental.** Se um nó aponta de volta para um anterior, o percurso nunca chega a `null`. O algoritmo da lebre e da tartaruga (dois ponteiros, um andando duas vezes mais rápido) detecta isso em O(n) e O(1) de espaço.
- **Usar lista ligada por hábito.** Em linguagens modernas, `Array` costuma ser a melhor escolha padrão; use lista ligada quando a característica "inserir e remover sem deslocar" for necessária de verdade.
- **Vazamento de memória.** Em C ou C++, remover um nó da lista sem liberá-lo (`free`/`delete`) deixa a memória ocupada para sempre.

## Resumo

- Lista ligada = nós com valor e ponteiro para o próximo, acessados a partir de `head`.
- Inserir ou remover no início é O(1); acessar ou buscar por posição ou valor é O(n).
- Ter a cauda torna inserir no fim O(1); ter o ponteiro `anterior` permite remover em O(1) um nó já localizado.
- Na prática, a localidade do array costuma vencer; a lista ligada vale quando a flexibilidade de ponteiros é o requisito.
- A maioria dos erros vem dos casos de borda e de perder ponteiros ao reorganizar as ligações.

## Exercícios

```quiz
type: choice
question: "Qual operação é O(1) em uma lista simplesmente ligada que guarda apenas o ponteiro head?"
options: ["Inserir no fim", "Acessar o elemento de índice 100", "Inserir no início", "Buscar um valor"]
answer: 2
explanation: "Inserir no início cria um nó novo apontando para a antiga cabeça e atualiza head, sem percorrer nada. As outras três exigem andar pela lista."
```

```quiz
type: boolean
question: "Para remover um nó em uma lista simplesmente ligada, é preciso ter acesso ao nó anterior, porque é ele que passa a apontar para o seguinte."
answer: true
explanation: "O ponteiro que precisa mudar fica no nó anterior. Por isso a remoção guarda dois ponteiros (anterior e atual) durante o percurso, ou usa uma lista duplamente ligada."
```

```quiz
type: short
question: "Em uma lista com 50 nós e só o ponteiro head, quantos nós é preciso visitar para chegar ao último? (um número)"
accept: [50]
explanation: "Sem ponteiro para a cauda, o percurso começa na cabeça e passa por todos os 50 nós até encontrar o que aponta para null."
```

```quiz
type: choice
question: "Ao inverter uma lista, por que é preciso guardar atual.proximo em uma variável antes de alterar o ponteiro?"
options: ["Para economizar memória", "Porque senão o resto da lista fica inacessível", "Porque o JavaScript exige", "Para manter a lista ordenada"]
answer: 1
explanation: "Alterar atual.proximo apaga a única ligação para o restante da lista. Guardar o próximo antes de mudar a seta permite continuar o percurso."
```

```quiz
type: boolean
question: "Por ter inserção e remoção sem deslocamento, a lista ligada sempre é mais rápida que um array em listas pequenas."
answer: false
explanation: "Em listas pequenas e médias o array costuma ganhar, porque seus elementos ficam contíguos e aproveitam o cache do processador. Cada salto de ponteiro da lista pode custar uma falha de cache."
```
