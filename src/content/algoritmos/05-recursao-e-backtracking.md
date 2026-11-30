---
title: "Recursão e backtracking"
order: 5
level: intermediario
summary: "Como pensar recursivamente, o que acontece na pilha de chamadas e como o backtracking explora possibilidades desfazendo escolhas."
tags: [recursão, backtracking, pilha de chamadas, busca exaustiva]
---

## O que é recursão (e o que é backtracking)

**Recursão** é uma técnica em que uma função resolve um problema chamando **a si mesma** para resolver uma versão menor do mesmo problema. Por exemplo, a soma de uma lista é o primeiro item mais a soma do resto da lista. Toda função recursiva precisa de um **caso base**, a versão tão pequena que se resolve sem chamar a si mesma. Sem ele, a função nunca termina.

**Backtracking** (retrocesso) é uma aplicação da recursão para explorar possibilidades: constrói a solução passo a passo e, quando uma escolha não leva a uma solução, **desfaz** essa escolha e tenta outra. É como percorrer um labirinto voltando sempre que se chega a um beco sem saída. O termo é atribuído ao matemático D. H. Lehmer, nos anos 1950. O backtracking está por trás de solucionadores de Sudoku, de problemas de tabuleiro e da geração de combinações.

**Antes de ler:** saber escrever funções e chamar uma função de dentro de outra. As lições de Big O sobre recursão complementam a parte de custo, mas não são obrigatórias.

## O problema

Muitos problemas têm uma propriedade curiosa: a solução para o problema inteiro contém a solução para uma versão **menor do mesmo problema**. Somar uma lista é somar o primeiro item com a soma do resto. Percorrer uma árvore é visitar a raiz e percorrer as subárvores. Ordenar é ordenar metades.

A **recursão** é a técnica de escrever uma função que chama a si mesma para resolver a parte menor. Quando bem usada, o código fica curto e espelha a definição do problema. O **backtracking** (retrocesso) é uma aplicação dela: explorar todas as possibilidades de forma organizada, desfazendo as escolhas que não levaram a lugar nenhum.

## Modelo mental da recursão

Toda função recursiva correta tem duas partes:

1. **Caso base:** a versão tão pequena que se resolve direto, sem chamar a si mesma.
2. **Passo recursivo:** reduz o problema, chama a função para a parte menor e combina o resultado.

E uma regra que garante que ela termina: **cada chamada deve se aproximar do caso base**.

```ts
function fatorial(n: number): number {
  if (n <= 1) return 1 // caso base
  return n * fatorial(n - 1) // passo recursivo: problema menor
}
```

Para entender o que acontece, siga a **pilha de chamadas**. Cada chamada ativa ocupa um quadro na pilha, esperando a resposta da chamada seguinte. Quando o caso base responde, as respostas voltam na ordem inversa:

```mermaid
flowchart LR
  A["fatorial(3)"] --> B["fatorial(2)"] --> C["fatorial(1): caso base"]
  C -. "devolve 1" .-> B
  B -. "devolve 2 × 1 = 2" .-> A
  A -. "devolve 3 × 2 = 6" .-> R["resultado: 6"]
```

### Um exemplo mais interessante: potência rápida

Calcular `x` elevado a `n` com um laço faz `n` multiplicações. Com recursão, dá para usar o fato de que `x^n = (x^(n/2))²`:

```ts
function potencia(x: number, n: number): number {
  if (n === 0) return 1
  const metade = potencia(x, Math.floor(n / 2)) // uma única chamada, com n pela metade
  return n % 2 === 0 ? metade * metade : metade * metade * x
}
```

Como `n` cai pela metade a cada chamada, são cerca de `log₂ n` chamadas: **O(log n)**. Repare que a função chama a si mesma **uma vez** e reaproveita o resultado. Se escrevesse `potencia(x, n/2) * potencia(x, n/2)`, voltaria a ser O(n).

## Custos da recursão

- **Tempo:** descreva com uma recorrência (veja a trilha de Big O).
- **Memória:** a profundidade máxima da pilha conta como espaço auxiliar.
- **Limite de pilha:** recursão muito profunda estoura a pilha. Em JavaScript, isso gera `RangeError: Maximum call stack size exceeded`, em algo da ordem de milhares a dezenas de milhares de chamadas, conforme o ambiente. A maioria dos motores JavaScript não otimiza chamadas em cauda, então não conte com isso.

## Backtracking: escolher, explorar, desfazer

Alguns problemas pedem **todas** as soluções ou **uma** que cumpra restrições: gerar subconjuntos, permutações, resolver Sudoku, posicionar rainhas em um tabuleiro. Construímos a solução **passo a passo** e, a cada passo, repetimos o padrão:

1. **Escolher** uma opção para a posição atual.
2. **Explorar** recursivamente o resto.
3. **Desfazer** a escolha, para tentar a próxima opção.

Veja os subconjuntos de `[1, 2]`. Para cada item há duas decisões: ficar de fora ou entrar.

```mermaid
flowchart TD
  R["início: []"] -->|"sem 1"| A["[]"]
  R -->|"com 1"| B["[1]"]
  A -->|"sem 2"| C["[] (resultado)"]
  A -->|"com 2"| D["[2] (resultado)"]
  B -->|"sem 2"| E["[1] (resultado)"]
  B -->|"com 2"| F["[1, 2] (resultado)"]
```

```ts
function subconjuntos<T>(itens: readonly T[]): T[][] {
  const resultado: T[][] = []
  const atual: T[] = []

  function explorar(i: number): void {
    if (i === itens.length) {
      resultado.push([...atual]) // copia: `atual` continuará mudando
      return
    }
    explorar(i + 1) // sem o item i
    atual.push(itens[i]) // escolhe
    explorar(i + 1) // com o item i
    atual.pop() // desfaz
  }

  explorar(0)
  return resultado
}
```

Com `n` itens há `2ⁿ` subconjuntos, então o custo é **O(2ⁿ)** (mais o custo de copiar cada resultado). Para 4 itens são 16 subconjuntos. Para 30, mais de um bilhão. Quando o número de resultados é exponencial, nenhum truque muda isso.

### Poda: o que torna o backtracking prático

Backtracking não tenta cegamente tudo. Se uma escolha parcial já viola uma restrição, **abandonamos o ramo inteiro** sem explorar o que viria depois. Isso se chama **poda**.

O clássico é o problema das N rainhas: posicionar `n` rainhas em um tabuleiro `n × n` sem que nenhuma ataque outra. Coloca-se uma rainha por linha e, em cada linha, só se tentam as colunas que não estão sob ataque. No laboratório abaixo, `op()` conta cada casa testada. Execute com `n = 6`, depois `8` e `10`.

```embed
name: lab/CodeLab
props:
  title: N rainhas com backtracking
  initialInput: "6"
  initialCode: |
    const n = input
    const colunas = new Set()
    const diag1 = new Set() // linha - coluna
    const diag2 = new Set() // linha + coluna
    let solucoes = 0

    function colocar(linha) {
      if (linha === n) { solucoes++; return }
      for (let c = 0; c < n; c++) {
        op() // testa uma casa
        if (colunas.has(c) || diag1.has(linha - c) || diag2.has(linha + c)) continue // poda
        colunas.add(c); diag1.add(linha - c); diag2.add(linha + c)       // escolhe
        colocar(linha + 1)                                                 // explora
        colunas.delete(c); diag1.delete(linha - c); diag2.delete(linha + c) // desfaz
      }
    }

    colocar(0)
    return solucoes
```

O número de soluções é 2 para `n = 4`, 4 para `n = 6`, 92 para `n = 8` e 724 para `n = 10`. Sem a poda, o espaço de busca teria `nⁿ` posições (para `n = 8`, mais de 16 milhões), e as casas testadas ficam na casa das dezenas de milhares.

## Armadilhas comuns

- **Esquecer o caso base** ou escrever um que nunca é alcançado. Resultado: estouro de pilha.
- **Não se aproximar do caso base.** `f(n)` que chama `f(n)` ou `f(n + 1)` nunca termina.
- **Recalcular o mesmo subproblema.** O Fibonacci ingênuo é o exemplo. A solução é guardar resultados (próxima lição, programação dinâmica).
- **Esquecer de desfazer a escolha** no backtracking: as escolhas vazam para os outros ramos e produzem resultados errados.
- **Guardar a referência em vez da cópia.** `resultado.push(atual)` guarda o mesmo array que continua mudando. Copie com `[...atual]`.
- **Usar recursão para tudo.** Quando a profundidade pode ser grande (milhares de níveis), prefira um laço com uma pilha explícita.

## Resumo

- Recursão = caso base + passo que se aproxima dele. A pilha de chamadas guarda o que está pendente.
- O custo vem da recorrência, e a profundidade da pilha conta como memória.
- Backtracking constrói soluções passo a passo, no padrão escolher, explorar, desfazer.
- A poda corta ramos inválidos cedo e é o que torna a busca exaustiva viável.
- Problemas com resposta exponencial (como gerar todos os subconjuntos) continuam exponenciais.

## Exercícios

```quiz
type: choice
question: "O que acontece quando uma função recursiva não tem um caso base alcançável?"
options: ["Retorna undefined", "Estoura a pilha de chamadas (RangeError)", "Roda para sempre sem consumir memória", "O motor otimiza e termina"]
answer: 1
explanation: "Cada chamada ocupa um quadro de pilha e nenhuma termina. Quando a pilha enche, o motor lança RangeError: Maximum call stack size exceeded."
```

```quiz
type: short
question: "Quantos subconjuntos (incluindo o vazio) tem um conjunto de 4 elementos? (um número)"
accept: [16, dezesseis]
explanation: "Cada elemento está dentro ou fora do subconjunto, então são 2 × 2 × 2 × 2 = 2⁴ = 16."
```

```quiz
type: boolean
question: "Backtracking sempre testa todas as combinações possíveis, sem descartar nenhuma."
answer: false
explanation: "A poda abandona um ramo assim que uma restrição é violada, o que evita explorar todas as combinações que partiriam dele."
```

```quiz
type: choice
question: "Qual o custo de tempo da potência rápida, que calcula x elevado a n chamando a si mesma com n/2?"
options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"]
answer: 1
explanation: "O expoente cai pela metade a cada chamada, e há uma única chamada recursiva por nível. São cerca de log2 n chamadas."
```
