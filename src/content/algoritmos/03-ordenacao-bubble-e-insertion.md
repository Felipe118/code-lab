---
title: "Ordenação simples: bubble e insertion sort"
order: 3
level: fundamental
summary: "Os dois algoritmos de ordenação mais simples, o que eles fazem passo a passo, por que custam O(n²) e quando ainda valem a pena."
tags: [ordenação, complexidade, arrays, inversões]
---

## O que é ordenação (e o que são bubble sort e insertion sort)

**Ordenar** é reorganizar uma coleção para que seus elementos fiquem em uma ordem definida, como do menor para o maior. Um **algoritmo de ordenação** é um procedimento passo a passo que faz isso. Ordenar é a base de muita coisa: relatórios, listas de resultados e a preparação de dados para a busca binária.

Esta lição apresenta os dois algoritmos mais simples. O **bubble sort** ("ordenação da bolha") compara vizinhos e troca os que estão fora de ordem, de modo que o maior elemento "sobe" até o fim, como uma bolha. O **insertion sort** ("ordenação por inserção") funciona como ordenar cartas na mão: pega cada elemento e o encaixa no lugar certo entre os que já estão em ordem. Os nomes vêm dessas imagens. Os dois são lentos para dados grandes, mas explicam as ideias que os algoritmos rápidos reaproveitam.

**Antes de ler:** saber o que é um array, como trocar dois elementos de posição e como ler um laço dentro de outro.

## O problema

Ordenar é uma das tarefas mais comuns da computação: listar pedidos por data, mostrar resultados por relevância, preparar dados para a busca binária. Dado um array, queremos reorganizá-lo para que cada elemento seja menor ou igual ao seguinte.

Antes dos algoritmos, três propriedades ajudam a comparar qualquer ordenação:

- **Custo:** quantas comparações e movimentos ela faz.
- **Memória extra:** se ordena "no lugar" (*in place*) ou precisa de uma cópia.
- **Estabilidade:** se elementos iguais mantêm a ordem relativa que tinham. Isso importa ao ordenar por vários critérios em sequência, como ordenar por nome e depois por cidade.

Nesta lição vemos os dois algoritmos mais simples. Eles são lentos para dados grandes, mas explicam bem as ideias que os algoritmos rápidos reaproveitam.

## Bubble sort: o maior sobe

**Modelo mental:** percorra o array comparando vizinhos. Se o da esquerda for maior, troque. No fim de uma passada, o maior elemento chegou à última posição, como uma bolha que sobe. Repita para o restante.

```ts
function bubbleSort(a: number[]): void {
  for (let fim = a.length - 1; fim > 0; fim--) {
    let trocou = false
    for (let j = 0; j < fim; j++) {
      if (a[j] > a[j + 1]) {
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
        trocou = true
      }
    }
    if (!trocou) return // nenhuma troca: já está ordenado
  }
}
```

**Custo:** a passada `k` faz `n - k` comparações, então o total é `(n-1) + (n-2) + ... + 1 = n(n-1)/2`, ou seja, **O(n²)**. Com a parada antecipada (`trocou`), um array já ordenado custa só uma passada, **O(n)**. Usa O(1) de memória extra e é estável, porque só troca quando o da esquerda é *estritamente* maior.

## Insertion sort: a mão de cartas

**Modelo mental:** ao ordenar cartas na mão, você pega uma carta nova e a encaixa no lugar certo entre as que já estão em ordem. O array tem duas partes: um **prefixo já ordenado** e o resto. A cada passo, o próximo elemento é inserido no prefixo.

```ts
function insertionSort(a: number[]): void {
  for (let i = 1; i < a.length; i++) {
    const chave = a[i]
    let j = i - 1
    while (j >= 0 && a[j] > chave) {
      a[j + 1] = a[j] // empurra o maior para a direita
      j--
    }
    a[j + 1] = chave // encaixa no buraco
  }
}
```

A visualização abaixo usa **trocas** de vizinhos em vez de empurrões, o que dá o mesmo resultado e deixa cada movimento visível. Escolha o algoritmo, o tipo de entrada e o tamanho, e compare os contadores.

```embed
name: algoritmos/SortingViz
props: { algorithm: insertion, size: 10 }
```

Experimente estas três entradas nos dois algoritmos e observe os contadores:

- **Já ordenada:** insertion sort faz `n - 1` comparações e **zero** trocas. Bubble sort com parada antecipada também faz `n - 1`.
- **Invertida:** o pior caso dos dois. As comparações chegam a `n(n-1)/2`.
- **Embaralhada:** fica no meio do caminho.

## Um exemplo passo a passo

Veja os dois algoritmos com o array `[4, 2, 3]`.

**Bubble sort.** Na primeira passada, compara 4 e 2: estão fora de ordem, troca (`[2, 4, 3]`). Compara 4 e 3: troca de novo (`[2, 3, 4]`). O maior elemento, o 4, chegou ao fim. Na segunda passada, compara 2 e 3: já estão em ordem. Como a passada inteira terminou sem nenhuma troca, o array está ordenado. Total: 3 comparações e 2 trocas.

**Insertion sort.** O prefixo ordenado começa só com `[4]`. Pega o 2 e compara com o 4: o 4 é maior, então troca (`[2, 4, 3]`), e o prefixo passa a ser `[2, 4]`. Pega o 3 e compara com o 4: troca (`[2, 3, 4]`). Compara com o 2: o 2 não é maior, então para. Total: 3 comparações e 2 trocas.

Os dois fizeram 2 trocas por um motivo: o array `[4, 2, 3]` tem 2 pares fora de ordem, (4, 2) e (4, 3), e cada troca de vizinhos desfaz exatamente um deles. Esses pares têm nome, e a próxima seção os explica.

## O que realmente mede o trabalho: inversões

Uma **inversão** é um par de posições `i < j` em que `a[i] > a[j]`. Um array ordenado tem zero inversões. O invertido tem o máximo, `n(n-1)/2`.

Cada troca de vizinhos desfaz exatamente **uma** inversão. Portanto o número de trocas do insertion sort (e do bubble sort) é igual ao número de inversões do array. Isso explica o comportamento:

| Entrada | Inversões | Insertion sort |
|---|---|---|
| Já ordenada | 0 | O(n) |
| Quase ordenada (poucas inversões) | poucas | Perto de O(n) |
| Embaralhada | cerca de n²/4 | O(n²) |
| Invertida | n(n-1)/2 | O(n²) |

Por isso o insertion sort é ótimo para dados **quase ordenados** e para **poucos elementos**. Algoritmos rápidos como o quick sort e o TimSort usam insertion sort para pedaços pequenos.

## Comparação

| | Melhor caso | Pior caso | Memória extra | Estável |
|---|---|---|---|---|
| Bubble sort (com parada antecipada) | O(n) | O(n²) | O(1) | Sim |
| Insertion sort | O(n) | O(n²) | O(1) | Sim |

O bubble sort é quase sempre pior que o insertion sort na prática (mais trocas) e serve mais como exemplo didático.

## Armadilhas comuns

- **`sort()` sem comparador ordena como texto.** Em JavaScript, `[10, 9, 1].sort()` devolve `[1, 10, 9]`, porque converte os números em texto. Para números, passe sempre `(a, b) => a - b`.
- **`sort()` altera o array original.** Para manter o original, ordene uma cópia: `[...itens].sort(...)`.
- **Esquecer a parada antecipada.** Sem ela, o bubble sort faz `n(n-1)/2` comparações até em arrays ordenados.
- **Escolher n² para dados grandes.** Com 100.000 elementos embaralhados são da ordem de 2,5 bilhões de movimentos. Use os algoritmos da próxima lição, ou o `sort` da linguagem.

## Resumo

- Ordenar compara-se por custo, memória extra e estabilidade.
- Bubble sort faz o maior elemento subir a cada passada. Insertion sort encaixa cada elemento em um prefixo já ordenado.
- Ambos são O(n²) no pior caso, O(n) no melhor, usam O(1) de memória extra e são estáveis.
- O número de trocas é igual ao número de inversões do array.
- Insertion sort brilha em dados pequenos ou quase ordenados.

## Exercícios

```quiz
type: choice
question: "Quantas comparações o insertion sort faz em um array já ordenado com n elementos?"
options: ["0", "n - 1", "n(n-1)/2", "n log n"]
answer: 1
explanation: "Cada elemento, do segundo ao último, é comparado uma vez com o anterior e já está no lugar. São n - 1 comparações, ou seja, O(n)."
```

```quiz
type: boolean
question: "Em JavaScript, [10, 9, 1].sort() devolve [1, 9, 10]."
answer: false
explanation: "Sem comparador, sort converte os elementos em texto e ordena alfabeticamente, então o resultado é [1, 10, 9]. Para números use sort((a, b) => a - b)."
```

```quiz
type: short
question: "Um bubble sort sem parada antecipada ordena 5 elementos. Quantas comparações ele faz? (um número)"
accept: [10, dez]
explanation: "n(n-1)/2 com n = 5 dá 5 × 4 / 2 = 10, independentemente do conteúdo do array."
```

```quiz
type: choice
question: "A quantidade de trocas feitas pelo insertion sort é igual a quê?"
options: ["Ao tamanho do array", "Ao número de inversões do array", "A log n", "Sempre a n²"]
answer: 1
explanation: "Cada troca entre vizinhos desfaz exatamente uma inversão (um par fora de ordem). O total de trocas é, portanto, o número de inversões inicial."
```
