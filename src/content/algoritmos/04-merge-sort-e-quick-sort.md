---
title: "Merge sort e quick sort"
order: 4
level: intermediario
summary: "Como a divisão e conquista leva a ordenação de O(n²) para O(n log n), as diferenças entre merge e quick sort e o que a teoria diz sobre o limite."
tags: [ordenação, divisão e conquista, recursão, complexidade]
---

## O que são merge sort e quick sort

São dois algoritmos de ordenação **rápidos**, que levam o tempo de ordenar de O(n²) para O(n log n). Os dois usam a estratégia da **divisão e conquista**: dividir o problema em partes menores, resolver cada parte e combinar os resultados.

O **merge sort** ("ordenação por intercalação") divide o array ao meio, ordena cada metade e depois **junta** as duas metades já ordenadas em uma só. Foi proposto por John von Neumann em 1945. O **quick sort** ("ordenação rápida") escolhe um elemento chamado **pivô**, separa os menores de um lado e os maiores do outro, e repete nos dois lados. Foi criado por Tony Hoare em 1959. A diferença principal: o merge sort faz o trabalho na hora de juntar, o quick sort na hora de dividir.

**Antes de ler:** a lição "Ordenação simples" (inclusive os conceitos de inversão, estabilidade e ordenação no lugar) e uma noção de recursão. A próxima lição da trilha aprofunda a recursão, mas aqui basta saber que uma função pode chamar a si mesma.

## O problema

Bubble e insertion sort comparam e trocam vizinhos. Cada troca corrige uma única **inversão** (um par de elementos fora de ordem, definido na lição anterior), então arrays muito desordenados custam O(n²). Para ir além, é preciso **desfazer muitas inversões de uma vez**.

A estratégia é a **divisão e conquista**: dividir o problema em partes menores, resolver cada uma e combinar os resultados. Dois algoritmos clássicos aplicam essa ideia de formas opostas:

- **Merge sort:** divide de forma trivial (ao meio) e faz o trabalho na hora de **juntar**.
- **Quick sort:** faz o trabalho na hora de **dividir** (particionar) e a junção é de graça.

## Merge sort: dividir ao meio, juntar em ordem

**Modelo mental:** duas pilhas de cartas já ordenadas podem virar uma pilha ordenada olhando só para o topo de cada uma e pegando a menor. Então: ordene a metade esquerda, ordene a metade direita e junte as duas. Um array de um elemento já está ordenado, e esse é o caso base.

```mermaid
flowchart TD
  A["[5, 2, 4, 7]"] --> B["[5, 2]"]
  A --> C["[4, 7]"]
  B --> D["[5]"]
  B --> E["[2]"]
  C --> F["[4]"]
  C --> G["[7]"]
  D --> H["junta: [2, 5]"]
  E --> H
  F --> I["junta: [4, 7]"]
  G --> I
  H --> J["junta: [2, 4, 5, 7]"]
  I --> J
```

```ts
function mergeSort(a: number[]): number[] {
  if (a.length <= 1) return a
  const meio = Math.floor(a.length / 2)
  const esq = mergeSort(a.slice(0, meio))
  const dir = mergeSort(a.slice(meio))

  const saida: number[] = []
  let i = 0
  let j = 0
  while (i < esq.length && j < dir.length) {
    // <= pega a da esquerda em caso de empate: isso mantém a estabilidade
    saida.push(esq[i] <= dir[j] ? esq[i++] : dir[j++])
  }
  return saida.concat(esq.slice(i), dir.slice(j))
}
```

**Custo:** a recorrência é `T(n) = 2T(n/2) + O(n)`. Há cerca de `log₂ n` níveis de divisão e, em cada um, a junção percorre `n` elementos no total. Logo **O(n log n) sempre**, inclusive no pior caso. O preço é **O(n) de memória extra** para as junções. É estável.

## Quick sort: escolher um pivô e separar

**Modelo mental:** escolha um elemento, o **pivô**, e reorganize o array de modo que tudo que é menor fique à esquerda e tudo que é maior fique à direita. O pivô fica na sua posição **definitiva**. Depois repita nos dois lados.

```ts
function quickSort(a: number[], lo = 0, hi = a.length - 1): void {
  if (lo >= hi) return
  const pivo = a[hi] // pivô: último elemento do intervalo
  let fronteira = lo // tudo antes da fronteira é menor que o pivô
  for (let j = lo; j < hi; j++) {
    if (a[j] < pivo) {
      ;[a[fronteira], a[j]] = [a[j], a[fronteira]]
      fronteira++
    }
  }
  ;[a[fronteira], a[hi]] = [a[hi], a[fronteira]] // pivô vai para o lugar
  quickSort(a, lo, fronteira - 1)
  quickSort(a, fronteira + 1, hi)
}
```

Essa forma de particionar se chama esquema de Lomuto. Existem outras (como a de Hoare), mas a ideia é a mesma.

**Custo:** se o pivô divide o intervalo em partes parecidas, é a mesma recorrência do merge sort: **O(n log n)**. Se o pivô é sempre o menor ou o maior (por exemplo, array já ordenado com pivô no fim), cada partição remove só um elemento e a recorrência vira `T(n) = T(n-1) + O(n)`, que dá **O(n²)**. Usa pouca memória extra (a pilha de recursão, O(log n) em média) e **não é estável**.

## Exemplos passo a passo

**A junção do merge sort.** Suponha as duas metades já ordenadas, `[2, 5]` e `[4, 7]`. Olha-se só o início de cada uma: 2 contra 4, o menor é 2 e vai para o resultado. Agora 5 contra 4: o menor é 4. Depois 5 contra 7: o menor é 5. A metade da esquerda acabou, então o que sobra da direita (o 7) é copiado sem comparar. O resultado é `[2, 4, 5, 7]`, com 3 comparações. Isso funciona porque cada metade já está em ordem: o menor elemento que ainda não foi usado só pode ser o primeiro de uma das duas metades. Como cada elemento é movido uma vez, juntar duas metades custa O(n).

**A partição do quick sort.** Com `[3, 1, 4, 2]` e pivô 2 (o último elemento), percorre-se o array levando os menores que o pivô para o começo: o 3 não é menor; o 1 é menor e vai para o início (`[1, 3, 4, 2]`); o 4 não é menor. No fim, o pivô é trocado com o primeiro elemento que não é menor (o 3), e o array vira `[1, 2, 4, 3]`. Agora o 2 está na **posição definitiva**: tudo à esquerda é menor e tudo à direita é maior, então ele nunca mais precisa se mover. Só falta ordenar `[1]` e `[4, 3]` do mesmo jeito, e `[4, 3]` se resolve com mais uma partição, que dá `[3, 4]`.

## Veja os dois em ação

Comece pelo merge sort e depois troque para o quick sort. Em seguida mude a entrada para **já ordenada** e compare os contadores.

```embed
name: algoritmos/SortingViz
props: { algorithm: merge, size: 16 }
```

O que observar:

- **Merge sort:** as barras do trecho em foco se reorganizam enquanto as duas metades são consumidas. O contador de comparações fica quase igual para qualquer entrada.
- **Quick sort em entrada aleatória:** o pivô (`P`) cai em posições variadas e cada partição vai fixando elementos no lugar.
- **Quick sort em entrada ordenada:** o pivô é sempre o maior do intervalo. Com 16 elementos são 120 comparações (`16 × 15 / 2`), o mesmo número do pior caso do bubble sort.

## Comparação

| | Melhor | Médio | Pior | Memória extra | Estável |
|---|---|---|---|---|---|
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | Sim |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(n) | Sim |
| Quick sort | O(n log n) | O(n log n) | O(n²) | O(log n) em média | Não |
| Heap sort (não visto aqui) | O(n log n) | O(n log n) | O(n log n) | O(1) | Não |

Os termos da tabela foram definidos na lição anterior: **estável** é o algoritmo que mantém a ordem relativa de elementos iguais, e ordenar **no lugar** (*in place*) é usar só O(1) de memória além do próprio array.

## É possível ser mais rápido que O(n log n)?

Para algoritmos que só **comparam** elementos, não. Há `n!` ordens possíveis do array, e cada comparação tem dois resultados, então descartar as possibilidades exige pelo menos `log₂(n!)` comparações no pior caso. Esse valor é da ordem de `n log n`. Esse é o limite inferior das ordenações por comparação.

Para chaves inteiras de faixa pequena, dá para fugir do limite sem comparar, contando ocorrências (*counting sort*, O(n + k)) ou separando por dígitos (*radix sort*). Isso depende de saber algo sobre os dados.

## O que as linguagens fazem

O `sort` do JavaScript (no V8) e do Python usam o **TimSort**: um híbrido de merge sort e insertion sort que aproveita trechos já ordenados e é estável. Em JavaScript, a estabilidade do `sort` é garantida desde o ES2019. Na prática, use o `sort` da linguagem e implemente os seus só para estudar.

## Armadilhas comuns

- **Pivô fixo em dados quase ordenados.** É o caminho para o pior caso do quick sort. Implementações reais escolhem o pivô aleatório ou pela mediana de três.
- **Recursão profunda no quick sort.** No pior caso a pilha chega a O(n) chamadas. Recorrer primeiro no lado menor limita a profundidade a O(log n).
- **Criar cópias demais no merge sort.** A versão com `slice` é clara, mas aloca arrays o tempo todo. Versões de produção usam um único array auxiliar.
- **Confundir instável com errado.** Um quick sort instável ordena corretamente. Só não preserva a ordem relativa de elementos iguais.

## Resumo

- Merge sort divide ao meio e junta em ordem: O(n log n) sempre, O(n) de memória extra, estável.
- Quick sort particiona em torno de um pivô: O(n log n) em média, O(n²) no pior caso, pouca memória extra, não estável.
- Ordenações por comparação não passam de `n log n` no pior caso: é um limite da teoria.
- A escolha do pivô decide o desempenho real do quick sort.
- Linguagens usam híbridos estáveis como o TimSort.

## Exercícios

```quiz
type: choice
question: "Qual a principal desvantagem do merge sort em relação ao quick sort?"
options: ["Seu pior caso é O(n²)", "Precisa de O(n) de memória extra para juntar as metades", "Não é estável", "Só ordena números"]
answer: 1
explanation: "A junção usa um array auxiliar do tamanho do trecho, o que dá O(n) de memória extra. O pior caso do merge sort é O(n log n) e ele é estável."
```

```quiz
type: short
question: "Quantas comparações o quick sort com pivô no último elemento faz em um array já ordenado de 6 elementos? (um número)"
accept: [15, quinze]
explanation: "O pivô é sempre o maior, então cada partição compara todos os outros elementos e separa só um: 5 + 4 + 3 + 2 + 1 = 15, que é n(n-1)/2."
```

```quiz
type: boolean
question: "Todo algoritmo de ordenação que usa apenas comparações precisa de pelo menos da ordem de n log n comparações no pior caso."
answer: true
explanation: "Existem n! ordenações possíveis e cada comparação elimina no máximo metade delas, o que exige cerca de log2(n!) comparações. Esse valor cresce como n log n."
```

```quiz
type: choice
question: "Qual destes algoritmos é estável?"
options: ["Quick sort (esquema de Lomuto)", "Merge sort", "Heap sort", "Selection sort padrão"]
answer: 1
explanation: "O merge sort, ao empatar, pega o elemento da metade esquerda e preserva a ordem relativa. Quick sort, heap sort e selection sort trocam elementos à distância e podem inverter a ordem de iguais."
```
