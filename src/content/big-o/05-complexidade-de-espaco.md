---
title: Complexidade de espaço
order: 5
level: intermediario
summary: "Quanta memória um algoritmo usa em função de n, incluindo a pilha de recursão, e como trocar memória por tempo."
tags: [complexidade, memória, recursão, memoização]
---

## O que é complexidade de espaço

A **complexidade de espaço** descreve **quanta memória um algoritmo usa em função do tamanho da entrada**, com a mesma notação Big O usada para o tempo. Um algoritmo que guarda apenas algumas variáveis tem espaço constante, O(1). Um que cria uma cópia da entrada tem espaço linear, O(n).

Por convenção, conta-se o **espaço auxiliar**: a memória extra que o algoritmo aloca, sem contar a própria entrada. Também entra na conta a **pilha de chamadas** das funções recursivas, que é a região de memória onde cada chamada ativa guarda suas variáveis enquanto espera as chamadas seguintes terminarem.

Saber o espaço importa porque memória é limitada e, muitas vezes, dá para **trocar memória por tempo** (guardar resultados para não recalculá-los) ou o contrário.

**Antes de ler:** as lições "O que é Big O" e "Analisando laços e recursão".

## O problema

Tempo não é o único recurso. Um algoritmo que roda rápido mas precisa de 20 GB de memória não serve em um servidor de 8 GB. A **complexidade de espaço** descreve quanta memória o algoritmo usa em função de `n`, com a mesma notação Big O.

## Modelo mental

Costuma-se contar o **espaço auxiliar**: a memória extra que o algoritmo aloca, **sem contar** a entrada recebida. Um algoritmo que só usa algumas variáveis é O(1). Um que cria uma cópia da entrada é O(n).

O que entra na conta:

- Estruturas criadas (arrays, mapas, conjuntos) cujo tamanho cresce com `n`.
- A **pilha de chamadas** de funções recursivas: cada chamada ativa ocupa um quadro de pilha, e a profundidade máxima conta.
- Cópias escondidas feitas por métodos como `slice`, `concat` e o operador spread.

Veja a pilha de uma soma recursiva, `soma(n) = n + soma(n - 1)`. Para `n = 3`, quatro chamadas ficam abertas ao mesmo tempo antes de a primeira terminar:

```mermaid
flowchart LR
  A["soma(3)"] --> B["soma(2)"] --> C["soma(1)"] --> D["soma(0)"]
```

A profundidade é `n + 1`, então o espaço é **O(n)**, mesmo sem nenhum array. A versão com laço faz o mesmo cálculo em O(1) de espaço.

## Exemplos lado a lado

```ts
// O(n) de tempo, O(n) de espaço (pilha de recursão)
function somaRec(n: number): number {
  return n === 0 ? 0 : n + somaRec(n - 1)
}

// O(n) de tempo, O(1) de espaço
function somaIter(n: number): number {
  let total = 0
  for (let i = 1; i <= n; i++) total += i
  return total
}
```

```ts
// Inverter um array: O(n) de espaço (cria um novo)
function inverterNovo<T>(itens: T[]): T[] {
  const novo: T[] = []
  for (let i = itens.length - 1; i >= 0; i--) novo.push(itens[i])
  return novo
}

// Inverter no próprio array ("in place"): O(1) de espaço
function inverterNoLugar<T>(itens: T[]): void {
  for (let i = 0, j = itens.length - 1; i < j; i++, j--) {
    ;[itens[i], itens[j]] = [itens[j], itens[i]]
  }
}
```

Os dois são O(n) em tempo. A diferença está na memória, e também no efeito colateral: a versão "no lugar" altera o array recebido.

## Trocar espaço por tempo

Muitas otimizações gastam memória para economizar tempo. O caso clássico é a **memoização**: guardar resultados já calculados para não repeti-los.

O Fibonacci recursivo ingênuo é exponencial porque recalcula as mesmas subchamadas. Com um mapa de resultados, cada valor é calculado uma vez:

```ts
function fibMemo(n: number, memo = new Map<number, number>()): number {
  if (n < 2) return n
  const guardado = memo.get(n)
  if (guardado !== undefined) return guardado
  const valor = fibMemo(n - 1, memo) + fibMemo(n - 2, memo)
  memo.set(n, valor)
  return valor
}
```

O tempo cai de exponencial para **O(n)**, ao custo de **O(n)** de espaço (o mapa e a pilha). Uma versão iterativa guarda só os dois últimos valores e fica com O(n) de tempo e **O(1)** de espaço.

Compare as duas versões no laboratório, contando as chamadas. Aumente a entrada de 10 para 25 e veja a diferença:

```embed
name: lab/CodeLab
props:
  title: Fibonacci ingênuo contra memoizado
  initialInput: "20"
  initialCode: |
    function ingenuo(k) {
      op()
      return k < 2 ? k : ingenuo(k - 1) + ingenuo(k - 2)
    }

    let chamadasMemo = 0
    const memo = new Map()
    function memoizado(k) {
      chamadasMemo++
      if (k < 2) return k
      if (memo.has(k)) return memo.get(k)
      const v = memoizado(k - 1) + memoizado(k - 2)
      memo.set(k, v)
      return v
    }

    const resultado = ingenuo(input)
    memoizado(input)
    // As chamadas do ingênuo aparecem em "operações contadas" na saída.
    console.log('chamadas do memoizado:', chamadasMemo)
    return resultado
```

## Exemplo prático: achar duplicatas

Três estratégias para saber se uma lista de `n` itens tem repetidos:

| Estratégia | Tempo | Espaço extra |
|---|---|---|
| Comparar todos os pares | O(n²) | O(1) |
| Guardar em um `Set` | O(n) em média | O(n) |
| Ordenar e comparar vizinhos | O(n log n) | Depende do algoritmo de ordenação |

Não existe uma resposta "melhor" em abstrato. Com memória de sobra, o `Set` ganha. Em um dispositivo com memória escassa, a comparação de pares pode ser a única opção, se `n` for pequeno.

## Armadilhas comuns

- **Esquecer a pilha de recursão.** Uma função recursiva sem estruturas auxiliares ainda usa O(profundidade) de espaço. Em JavaScript, recursão muito profunda (da ordem de milhares a dezenas de milhares de chamadas, conforme o ambiente) causa estouro de pilha.
- **Não contar cópias implícitas.** `[...lista, novo]` e `lista.slice()` criam arrays novos. Em um laço, isso vira tempo e espaço desnecessários.
- **Contar a entrada como espaço extra.** Por convenção o espaço auxiliar exclui a entrada. Deixe claro o que você está contando.
- **Otimizar espaço sem necessidade.** Código "no lugar" é mais difícil de ler e causa efeitos colaterais. Só vale a pena quando a memória realmente é um limite.

## Resumo

- Complexidade de espaço mede a memória auxiliar em função de `n`, com a mesma notação.
- Inclui estruturas criadas e a profundidade da pilha de recursão.
- Algoritmos "no lugar" (in place) usam O(1) de espaço auxiliar, às custas de modificar a entrada.
- Memoização e tabelas auxiliares trocam memória por tempo.
- Decisões de tempo e espaço dependem do contexto: tamanho de `n`, memória disponível e se a entrada pode ser alterada.

## Exercícios

```quiz
type: choice
question: "Qual o espaço auxiliar da função recursiva soma(n) = n + soma(n - 1)?"
options: ["O(1)", "O(log n)", "O(n)", "O(n²)"]
answer: 2
explanation: "Não há arrays, mas cada chamada ativa ocupa um quadro de pilha. A profundidade máxima é n + 1, então o espaço é O(n)."
```

```quiz
type: boolean
question: "A memoização costuma reduzir o tempo de execução ao custo de usar mais memória."
answer: true
explanation: "Guardar resultados evita recomputar subproblemas repetidos, o que economiza tempo. O mapa de resultados ocupa memória extra."
```

```quiz
type: choice
question: "Qual estratégia detecta duplicatas em O(n) de tempo médio usando O(n) de espaço extra?"
options: ["Comparar todos os pares", "Inserir os itens em um Set", "Ordenar e comparar vizinhos", "Busca binária em cada item"]
answer: 1
explanation: "Um Set permite consultar e inserir em O(1) em média. Percorrer a lista uma vez com ele dá O(n) de tempo e até O(n) de memória."
```

```quiz
type: choice
question: "Inverter um array trocando elementos de posição dentro do próprio array (sem criar outro) usa quanto espaço auxiliar?"
options: ["O(1)", "O(log n)", "O(n)", "O(n²)"]
answer: 0
explanation: "Só são necessárias algumas variáveis (os dois índices e uma troca). O espaço auxiliar não cresce com n."
```
