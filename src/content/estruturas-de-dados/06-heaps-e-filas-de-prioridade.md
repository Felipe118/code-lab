---
title: Heaps e filas de prioridade
order: 6
level: intermediario
summary: "Como um heap guarda uma árvore completa em um array, como sobe e desce mantém a ordem em O(log n) e por que ele sustenta filas de prioridade, heap sort e Dijkstra."
tags: [heap, fila de prioridade, árvore, heap sort]
---

## O que é um heap

Um **heap** (que significa "monte" em inglês) é uma estrutura que guarda um conjunto de valores de modo que o **menor** (ou o maior) esteja sempre disponível de imediato, e que inserir um valor novo ou retirar esse extremo seja barato: **O(log n)**. Um heap em que o menor valor fica no topo é um **min-heap**; com o maior no topo, um **max-heap**.

Ele é a implementação padrão de uma **fila de prioridade** (*priority queue*): uma fila em que o próximo a sair não é o mais antigo, e sim o de **maior prioridade**. O heap foi criado por J. W. J. Williams, em 1964, para o algoritmo *heapsort*. Hoje aparece no escalonamento de tarefas, em eventos de simulações, na compressão de Huffman e em algoritmos de grafos como o de Dijkstra.

**Antes de ler:** a lição "Arrays e memória contígua", a noção de árvore binária (lição "Árvores: BST e balanceamento") e a classe O(log n) de Big O.

## O problema

Suponha um sistema que recebe tarefas com prioridades diferentes e sempre executa a mais urgente. Opções:

- **Array desordenado:** inserir é O(1), mas achar a mais urgente exige olhar tudo, O(n).
- **Array ordenado:** achar a mais urgente é O(1), mas inserir exige deslocar elementos, O(n).
- **Árvore balanceada:** tudo O(log n), mas é uma estrutura pesada para algo que só precisa do **extremo**, e não da ordem completa.

O heap oferece o meio-termo: não mantém tudo ordenado, só o suficiente para que o menor esteja sempre no topo. Esse "meio caminho" é o que o torna barato.

## Modelo mental

Um heap é uma **árvore binária completa** (todos os níveis cheios, exceto possivelmente o último, preenchido da esquerda para a direita) com uma regra de ordem local, a **propriedade do heap**:

> Em um min-heap, todo nó é menor ou igual aos seus filhos.

Ela vale entre pai e filho. **Não** diz nada sobre irmãos nem sobre primos: o filho esquerdo pode ser maior ou menor que o direito. Consequência: o menor valor do conjunto está obrigatoriamente na **raiz**, porque ele não pode ter um pai menor que ele.

```mermaid
flowchart TD
  A["1"] --> B["4"]
  A --> C["2"]
  B --> D["9"]
  B --> E["8"]
  C --> F["7"]
```

### O truque do array

Como a árvore é **completa**, não há buracos e ela cabe em um array, sem nenhum ponteiro. Os nós são guardados por nível, da esquerda para a direita:

| Índice | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Valor | 1 | 4 | 2 | 9 | 8 | 7 |

Para o índice `i` (começando em 0):

- filho esquerdo: `2i + 1`;
- filho direito: `2i + 2`;
- pai: `⌊(i − 1) / 2⌋`.

Verifique: o nó do índice 1 (valor 4) tem filhos nos índices 3 e 4 (valores 9 e 8), e o pai do índice 4 é `⌊3/2⌋ = 1`. Essa aritmética substitui os ponteiros e aproveita a localidade do array.

## Como funciona

### Inserir: coloca no fim e sobe (*sift up*)

1. Coloque o valor novo na primeira posição livre, o fim do array. Isso mantém a árvore completa.
2. Compare com o pai. Se o novo for **menor**, troque os dois.
3. Repita a partir da nova posição, até o pai ser menor ou igual, ou o valor chegar à raiz.

**Por que funciona?** A troca só mexe em um caminho da folha até a raiz. Cada troca coloca o valor menor acima do maior, e o antigo pai, que agora está abaixo, continua menor ou igual aos seus novos filhos (pois era menor ou igual ao que o substituiu). Como a altura é ⌊log₂ n⌋, há no máximo isso de trocas: **O(log n)**.

### Extrair o mínimo: troca a raiz pelo último e desce (*sift down*)

1. Guarde a raiz, que é o mínimo.
2. Mova o **último** elemento do array para a raiz e diminua o tamanho. Isso mantém a árvore completa, mas a raiz pode estar errada.
3. Compare a raiz com os **dois** filhos. Se algum for menor, troque com o **menor** dos filhos (a escolha do menor garante que o novo pai seja menor que o irmão).
4. Repita a partir da nova posição, até não haver filho menor ou chegar a uma folha.

Também **O(log n)**, pelo mesmo motivo. Consultar o mínimo sem remover é O(1): é `array[0]`.

```ts
class MinHeap {
  private a: number[] = []

  get tamanho(): number {
    return this.a.length
  }

  min(): number | undefined {
    return this.a[0]
  }

  inserir(valor: number): void {
    this.a.push(valor)
    let i = this.a.length - 1
    while (i > 0) {
      const pai = Math.floor((i - 1) / 2)
      if (this.a[i] >= this.a[pai]) break
      ;[this.a[i], this.a[pai]] = [this.a[pai], this.a[i]]
      i = pai
    }
  }

  extrairMin(): number | undefined {
    if (this.a.length === 0) return undefined
    const topo = this.a[0]
    const ultimo = this.a.pop()
    if (this.a.length > 0 && ultimo !== undefined) {
      this.a[0] = ultimo
      this.descer(0)
    }
    return topo
  }

  private descer(inicio: number): void {
    let i = inicio
    for (;;) {
      const esq = 2 * i + 1
      const dir = 2 * i + 2
      let menor = i
      if (esq < this.a.length && this.a[esq] < this.a[menor]) menor = esq
      if (dir < this.a.length && this.a[dir] < this.a[menor]) menor = dir
      if (menor === i) return
      ;[this.a[i], this.a[menor]] = [this.a[menor], this.a[i]]
      i = menor
    }
  }
}
```

## Veja funcionando

Insira valores e acompanhe a subida; depois use **Extrair o mínimo** e veja o último elemento ocupar a raiz e descer. Repare que, ao extrair repetidamente, os valores saem em ordem crescente, embora o array interno nunca esteja totalmente ordenado.

```embed
name: estruturas-de-dados/HeapViz
```

## Construir um heap em O(n)

Dado um array com `n` valores, inserir um por um custa O(n log n). Existe um jeito mais rápido, o **heapify** (ou *build-heap*): percorra os nós **internos** do último para o primeiro (índices `⌊n/2⌋ − 1` até 0) e aplique `descer` em cada um.

```ts
// `descer(a, i, tamanho)` é a mesma operação do método `descer` da classe acima,
// aplicada a um array qualquer e limitada aos `tamanho` primeiros elementos.
function heapify(a: number[]): void {
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i -= 1) descer(a, i, a.length)
}
```

O custo total é **O(n)**, e não O(n log n), porque a maioria dos nós está perto das folhas e desce poucos níveis: metade dos nós não desce nada, um quarto desce no máximo 1 nível, e assim por diante, e a soma `n/4 · 1 + n/8 · 2 + n/16 · 3 + ...` converge para uma constante vezes `n`.

## Heap sort

Dá para ordenar com um heap:

1. Construa um **max-heap** com `heapify` (O(n)).
2. Repita `n − 1` vezes: troque a raiz (o maior) com o último elemento da parte do heap, reduza o tamanho do heap em um e desça a nova raiz.

Cada passo coloca o maior restante na sua posição final, no fim do array. O custo total é **O(n log n)** no pior caso, com O(1) de espaço extra. A desvantagem é que ele não é **estável** (elementos iguais podem trocar de ordem) e acessa a memória de forma menos amigável ao cache que o quick sort.

## Exemplo prático: os K maiores elementos

Para achar os `k` maiores valores de um fluxo de `n` números, mantenha um **min-heap de tamanho k**. Para cada número novo: se o heap tem menos de `k` elementos, insira; senão, se o número é maior que a raiz (o menor entre os `k` guardados), troque a raiz por ele e desça. No final, o heap contém os `k` maiores.

O custo é O(n log k) e o espaço, O(k): ótimo quando `k` é pequeno e o fluxo é grande demais para ordenar de uma vez. Note o uso de um min-heap para guardar os **maiores**: a raiz é o candidato mais fraco, o primeiro a ser descartado.

Outro uso é o **algoritmo de Dijkstra** (trilha Algoritmos), que precisa repetidamente do vértice mais próximo ainda não processado: uma fila de prioridade com heap faz isso em O(log n) por operação.

## Heap contra árvore balanceada

| | Heap | BST balanceada |
|---|---|---|
| Achar o mínimo | O(1) | O(log n) |
| Inserir | O(log n) | O(log n) |
| Remover o mínimo | O(log n) | O(log n) |
| Buscar uma chave qualquer | O(n) | O(log n) |
| Percorrer em ordem | Não suporta direto | O(n) |
| Memória | Array compacto | Nós com ponteiros |

O heap é a escolha quando só o extremo importa. Para buscar chaves arbitrárias ou consultar intervalos, use uma árvore balanceada ou uma hash table.

## Armadilhas comuns

- **Achar que o heap está ordenado.** Só o pai é menor que os filhos. Ler o array do início ao fim não dá a ordem crescente; para isso é preciso extrair um por um.
- **Buscar um valor qualquer no heap.** É O(n). Se precisa localizar elementos (por exemplo, para mudar a prioridade), mantenha um mapa do valor para o índice, ou use outra estrutura.
- **Trocar com o filho errado ao descer.** Troque sempre com o **menor** filho (no min-heap). Trocar com o maior viola a propriedade entre os irmãos.
- **Erro nos índices.** As fórmulas mudam se o array começar em 1 (filhos em `2i` e `2i + 1`, pai em `⌊i/2⌋`). Escolha uma convenção e mantenha.
- **Comparador invertido.** Para max-heap, a comparação se inverte; um erro aqui devolve o menor valor quando se queria o maior.
- **Usar fila de prioridade quando uma fila comum basta.** Se a ordem é a de chegada, uma fila FIFO é mais simples e O(1).

## Resumo

- Um **heap** é uma árvore binária **completa** com a propriedade "pai menor ou igual aos filhos" (min-heap), guardada em um **array**.
- O mínimo fica na raiz, acessível em **O(1)**; inserir (sobe) e extrair (desce) custam **O(log n)**.
- Para o índice `i`: filhos `2i + 1` e `2i + 2`, pai `⌊(i − 1) / 2⌋`.
- `heapify` constrói o heap em **O(n)**; o **heap sort** ordena em O(n log n) com O(1) de espaço extra.
- É a base de filas de prioridade, dos K maiores elementos e de algoritmos de grafos como Dijkstra.

## Exercícios

```quiz
type: choice
question: "Em um min-heap guardado em array (índices a partir de 0), quais são os filhos do nó de índice 3?"
options: ["Índices 5 e 6", "Índices 6 e 7", "Índices 7 e 8", "Índices 3 e 4"]
answer: 2
explanation: "Os filhos de i ficam em 2i + 1 e 2i + 2. Para i = 3: 2·3 + 1 = 7 e 2·3 + 2 = 8."
```

```quiz
type: boolean
question: "Em um min-heap, o filho esquerdo de um nó é sempre menor que o filho direito."
answer: false
explanation: "A propriedade do heap só relaciona pai e filhos (o pai é menor ou igual). Não há ordem entre os irmãos, por isso um heap não é uma estrutura ordenada."
```

```quiz
type: short
question: "Qual o custo de consultar o menor elemento de um min-heap, sem removê-lo? (responda com a notação, por exemplo O(n))"
accept: ["O(1)", "O1"]
explanation: "O mínimo está sempre na raiz, o índice 0 do array, então a consulta é O(1). Remover esse mínimo é que custa O(log n)."
```

```quiz
type: choice
question: "Ao extrair o mínimo de um min-heap, por que o último elemento do array é movido para a raiz?"
options: ["Porque ele é o segundo menor", "Para manter a árvore completa, sem buracos no array", "Porque o último é sempre o maior", "Para evitar comparações"]
answer: 1
explanation: "Remover a raiz deixaria um buraco. Tirar o último elemento mantém a árvore completa e o array compacto; depois, a descida restaura a propriedade do heap."
```

```quiz
type: choice
question: "Para obter os 10 maiores valores de um fluxo de 10 milhões de números usando pouca memória, qual a melhor abordagem?"
options: ["Ordenar todos os números", "Um max-heap com todos os números", "Um min-heap de tamanho 10", "Uma fila comum"]
answer: 2
explanation: "O min-heap de tamanho k guarda os k maiores vistos até agora; a raiz é o menor deles, o primeiro a ser substituído quando surge um valor maior. O custo é O(n log k) e o espaço, O(k)."
```
