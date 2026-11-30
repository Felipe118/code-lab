---
title: Melhor, médio, pior caso e custo amortizado
order: 4
level: intermediario
summary: "Por que o mesmo algoritmo tem custos diferentes conforme a entrada, e como o custo amortizado explica operações que são caras só de vez em quando."
tags: [complexidade, pior caso, amortizado, arrays dinâmicos]
---

## O que são melhor, médio e pior caso, e custo amortizado

O custo de um algoritmo nem sempre depende só do **tamanho** da entrada: depende também de **quais dados** chegam. A busca linear termina logo se o item procurado é o primeiro e demora mais se é o último. Por isso se fala em três casos para entradas do mesmo tamanho: o **melhor caso** (a entrada mais favorável), o **pior caso** (a mais desfavorável) e o **caso médio** (o custo esperado sobre todas as entradas possíveis).

O **custo amortizado** é uma ideia diferente: ele aparece quando uma operação é barata quase sempre e cara só de vez em quando. Em vez de olhar uma operação isolada, calcula-se o custo **médio por operação ao longo de uma sequência delas**, sem supor sorte nem distribuição de dados. O exemplo clássico é adicionar itens a um array que cresce.

**Antes de ler:** as lições "O que é Big O" e "Classes de crescimento".

## O problema

Até aqui falamos como se um algoritmo tivesse **um** custo para cada `n`. Na prática o custo depende também de **quais dados** chegam. A busca linear acha o item na primeira posição ou na última. Um algoritmo de ordenação pode receber uma lista já ordenada ou toda embaralhada.

Por isso é comum falar em três casos, sempre sobre entradas do mesmo tamanho `n`:

- **Melhor caso:** a entrada mais favorável.
- **Pior caso:** a entrada mais desfavorável.
- **Caso médio:** o custo esperado sobre uma distribuição de entradas.

## Modelo mental

Imagine que o algoritmo é um serviço e as entradas são os clientes. O **pior caso** é uma garantia: "nunca vai passar disso". O **melhor caso** raramente ajuda, porque você não controla a entrada. O **caso médio** é útil, mas depende de uma suposição sobre como os dados se distribuem, e uma suposição errada dá um número enganoso.

Por isso o pior caso é o mais citado: ele é uma promessa sem letra miúda.

| Algoritmo | Melhor caso | Médio | Pior caso |
|---|---|---|---|
| Busca linear | O(1) | O(n) | O(n) |
| Busca binária | O(1) | O(log n) | O(log n) |
| Insertion sort | O(n) (já ordenado) | O(n²) | O(n²) |
| Quicksort (pivô ingênuo) | O(n log n) | O(n log n) | O(n²) |
| Merge sort | O(n log n) | O(n log n) | O(n log n) |

O quicksort mostra bem a diferença: com o pivô sempre no primeiro elemento e uma entrada **já ordenada**, cada partição separa só um elemento do resto. Isso vira `n + (n-1) + (n-2) + ...`, ou seja, O(n²). Implementações reais escolhem o pivô de forma mais esperta (aleatório, mediana de três) para tornar esse caso raro.

> Big O e "caso" são coisas separadas. Big O é uma cota sobre uma função de custo. Você pode ter um Big O do melhor caso, do médio ou do pior. É um erro comum associar "Big O" automaticamente a "pior caso".

## Custo amortizado

Há um quarto tipo de análise, diferente das anteriores: o custo **amortizado**. Ele aparece quando uma operação é barata quase sempre e cara de vez em quando, e queremos o custo **médio por operação numa sequência**, sem nenhuma suposição sobre aleatoriedade.

O exemplo clássico é o `push` em um array dinâmico (o array do JavaScript, o `ArrayList` do Java, o `vector` do C++). Esses arrays guardam um bloco de memória com certa capacidade. Quando o bloco enche, é preciso alocar um maior e copiar tudo:

```mermaid
flowchart TD
  A["push(x)"] --> B{"tamanho == capacidade ?"}
  B -->|"não"| C["escreve x: custo 1"]
  B -->|"sim"| D["aloca bloco com o dobro da capacidade"]
  D --> E["copia os n itens: custo n"]
  E --> C
```

Um único `push` pode custar O(n). Mas a capacidade **dobra** a cada cópia, então as cópias ficam cada vez mais raras. (Cada implementação usa seu próprio fator de crescimento, como 1,5 ou 2. Qualquer fator constante maior que 1 leva à mesma conclusão. Aqui usamos 2 pela conta mais simples.) Para `n` pushes, o total copiado é:

`1 + 2 + 4 + ... + n/2 < n`

O total de trabalho é menor que `n` (escritas) + `n` (cópias) = `2n`. Dividindo por `n` operações: **O(1) amortizado por push**.

Rode a simulação e confira. O código reproduz a lógica de crescimento por dobra e mostra a média de operações por `push`, que fica perto de 2, não importa o `n`:

```embed
name: lab/CodeLab
props:
  title: Simulação de push com capacidade dobrando
  initialInput: "1000"
  initialCode: |
    let capacidade = 1
    let tamanho = 0
    let copias = 0
    for (let i = 0; i < input; i++) {
      if (tamanho === capacidade) {
        copias += tamanho   // copia todos os itens para um bloco maior
        capacidade *= 2
      }
      tamanho++
      op()                  // escrita do novo item
    }
    op(copias)
    console.log('escritas:', input, 'copias:', copias)
    console.log('media de operacoes por push:', (input + copias) / input)
    return { capacidade, copias }
```

## Amortizado não é o mesmo que "médio"

| | Caso médio | Amortizado |
|---|---|---|
| Base | Distribuição de probabilidade das entradas | Sequência de operações |
| Garantia | Esperada, depende da suposição | Vale no pior caso, para qualquer sequência |
| Pode ter uma operação cara? | Sim | Sim, mas paga pelas baratas |

Se uma operação isolada precisa ser sempre rápida (por exemplo, um jogo ou um sistema de tempo real), "O(1) amortizado" não basta: aquele `push` caro pode causar uma pausa.

## Exemplo prático

Tabelas hash também usam amortização: quando o fator de carga passa de um limite, a tabela cresce e **todos** os itens são reinseridos. Um `set` isolado pode custar O(n), mas o custo médio por inserção numa sequência continua O(1) amortizado. É por isso que `Map` e `Set` são considerados O(1) em média para inserção e busca.

## Armadilhas comuns

- **Usar o melhor caso como argumento.** "Meu algoritmo é O(1) quando o item é o primeiro" não diz nada útil.
- **Chamar de caso médio algo sem distribuição definida.** Sem saber como os dados chegam, "médio" é só um palpite.
- **Confundir amortizado com probabilístico.** A análise amortizada não envolve sorte.
- **Esquecer que o pior caso pode ser raro, mas real.** Um serviço que recebe dados ordenados com frequência pode viver no pior caso do quicksort ingênuo.

## Resumo

- O custo depende do tamanho **e** da entrada. Os casos são melhor, médio e pior.
- O pior caso é a garantia mais usada. O médio exige suposição sobre a distribuição.
- Big O e caso são independentes: dá para dizer "O(n²) no pior caso" ou "O(n) no melhor".
- Custo amortizado é a média por operação numa sequência. O `push` de array dinâmico é O(1) amortizado, mesmo que algumas chamadas custem O(n).

## Exercícios

```quiz
type: choice
question: "Qual o melhor caso do insertion sort?"
options: ["O(1)", "O(n)", "O(n log n)", "O(n²)"]
answer: 1
explanation: "Com a lista já ordenada, cada elemento é comparado uma vez com o anterior e não precisa se mover. São n comparações, O(n)."
```

```quiz
type: choice
question: "Quando o quicksort com pivô sempre no primeiro elemento atinge o pior caso O(n²)?"
options: ["Quando o array já está ordenado", "Quando o array é aleatório", "Quando o array está vazio", "Quando o array tem dois elementos"]
answer: 0
explanation: "Em um array ordenado, o primeiro elemento é o menor, então a partição separa 1 elemento do resto. Isso se repete n vezes, com trabalho n + (n-1) + ... = O(n²)."
```

```quiz
type: boolean
question: "Dizer que uma operação é O(1) amortizada significa que toda chamada individual dela custa O(1)."
answer: false
explanation: "Algumas chamadas podem custar O(n), como o push que redimensiona o array. O que se garante é que o custo total de n operações é O(n), ou seja, O(1) em média por operação."
```

```quiz
type: short
question: "Qual o custo amortizado de um push em um array dinâmico que dobra a capacidade quando enche? (responda no formato O(...))"
accept: ["O(1)", "constante"]
explanation: "As cópias somam menos que n ao longo de n pushes. Com as n escritas, o total é menor que 2n, ou seja, cerca de 2 operações por push, O(1)."
```
