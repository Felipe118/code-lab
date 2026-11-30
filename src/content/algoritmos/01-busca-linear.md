---
title: Busca linear
order: 1
level: fundamental
summary: "O jeito mais simples de achar um valor numa coleção, quanto ele custa e quando ainda é a melhor escolha."
tags: [busca, complexidade, arrays]
---

## O que é busca linear

**Busca** é o problema de descobrir se um valor está em uma coleção (uma lista, um array) e, normalmente, em qual posição. A **busca linear**, também chamada de busca sequencial, é o algoritmo mais simples para isso: examina os itens **um por um, do primeiro ao último**, e para quando encontra o valor procurado ou quando a lista acaba.

Ela serve como ponto de partida e como referência para comparar buscas mais sofisticadas. Não tem um autor: é o método que qualquer pessoa usaria ao procurar algo em uma pilha de papéis.

**Antes de ler:** saber o que é um array (uma lista de itens com posições numeradas a partir de zero) e como funciona um laço `for`. A lição "O que é Big O" ajuda a entender a parte de custo, mas não é obrigatória.

## O problema

Você tem uma coleção de itens e quer saber **se um valor está nela** e, normalmente, **em qual posição**. É a pergunta mais comum da programação: o usuário está na lista de administradores? Esse CPF já foi cadastrado? Qual pedido tem o id 4817?

A resposta mais direta é olhar item por item até achar ou até acabar a lista. Esse é o algoritmo de **busca linear** (ou busca sequencial). Ele é a referência contra a qual todas as outras buscas são comparadas.

## Modelo mental

Imagine uma fila de caixas fechadas numeradas. Você abre uma por vez, da primeira em diante. Se achar o que procura, para. Se abrir todas e não achar, o item não está lá.

Duas propriedades definem o algoritmo:

- **Não exige nada da coleção.** Os itens podem estar em qualquer ordem.
- **O trabalho depende de onde o item está.** Se ele é o primeiro, uma abertura basta. Se é o último, ou se não existe, você abre todas.

## O algoritmo

```ts
function buscaLinear<T>(itens: readonly T[], alvo: T): number {
  for (let i = 0; i < itens.length; i++) {
    if (itens[i] === alvo) return i // achou: para imediatamente
  }
  return -1 // percorreu tudo e não achou
}
```

O retorno `-1` é uma convenção para "não encontrado" (é o mesmo de `Array.prototype.indexOf`). Em código novo, retornar `undefined` ou `null` costuma ser mais seguro, porque `-1` pode ser usado por engano como índice.

```mermaid
flowchart TD
  A["i = 0"] --> B{"i < n ?"}
  B -->|"não"| C["retorna -1"]
  B -->|"sim"| D{"itens[i] igual ao alvo ?"}
  D -->|"sim"| E["retorna i"]
  D -->|"não"| F["i = i + 1"]
  F --> B
```

## Quanto custa

A operação que importa é a **comparação** do item com o alvo. Em uma coleção de `n` itens:

| Situação | Comparações | Exemplo com n = 1.000 |
|---|---|---|
| Melhor caso (alvo é o primeiro) | 1 | 1 |
| Caso médio (alvo presente, qualquer posição igualmente provável) | (n + 1) / 2 | cerca de 500 |
| Pior caso (alvo é o último ou não existe) | n | 1.000 |

Como o custo cresce em proporção direta a `n`, dizemos que a busca linear é **O(n)**. Dobrar a lista dobra o trabalho no pior caso. O espaço extra usado é constante, **O(1)**, pois só guardamos o índice `i`.

O ponto importante é o caso "não existe": ele **sempre** custa `n`. Quem busca muitas vezes valores que não estão na coleção paga o pior caso toda vez.

## Exemplo prático

Verificar se um usuário está entre 20 administradores é trivial: no máximo 20 comparações, e isso leva microssegundos. Aqui a busca linear é a escolha certa, porque qualquer estrutura mais elaborada custaria mais código sem ganho perceptível.

O problema aparece em escala. Suponha **10 milhões de consultas** sobre uma lista de **1 milhão de itens**. No pior caso são `10⁷ × 10⁶ = 10¹³` comparações. Esse mesmo problema, resolvido com uma estrutura de busca mais esperta, fica ordens de grandeza menor. É exatamente isso que a próxima lição explora.

> Regra prática: para listas pequenas, prefira a solução mais simples. Para muitas buscas sobre dados grandes, o custo de O(n) por busca vira o gargalo.

## Armadilhas comuns

- **Comparar objetos com `===`.** Em JavaScript e TypeScript, `===` entre objetos compara a *referência*, não o conteúdo. Dois objetos com os mesmos campos não são iguais. Para objetos, busque por um campo (`itens.findIndex(item => item.id === id)`).
- **Esquecer o `NaN`.** `NaN === NaN` é falso, então `indexOf(NaN)` nunca acha. `includes(NaN)` acha, porque usa outra regra de igualdade.
- **Duplicatas.** A busca linear devolve a **primeira** ocorrência. Se você precisa de todas, é preciso continuar o laço e acumular os índices.
- **Buscas dentro de laços.** Chamar uma busca O(n) dentro de um laço sobre outra lista de `m` itens dá O(n × m). Essa é uma das causas mais comuns de código lento sem motivo aparente.
- **Concluir "é rápido" por testar com poucos dados.** Com 50 itens tudo parece instantâneo. O custo só aparece com volume real.

## Quando ainda é a melhor escolha

- A coleção é **pequena**. Com poucas dezenas de itens, a simplicidade e o acesso sequencial à memória costumam vencer estruturas mais sofisticadas. Meça antes de otimizar.
- Você busca **uma única vez**. Preparar a coleção para buscas rápidas custa mais que uma passada.
- A coleção **não tem ordem** e você não pode ou não vale a pena reorganizá-la.
- Você precisa de uma condição que **não é igualdade** (por exemplo, "o primeiro item com preço acima de 100"), e a coleção não está organizada para essa condição.

## Resumo

- Busca linear examina os itens um a um, do início ao fim, e para ao achar.
- Funciona em qualquer coleção, ordenada ou não.
- Custo O(n) no pior caso e no caso "não existe". Espaço O(1).
- Boa para listas pequenas e buscas isoladas. Ruim para muitas buscas sobre muitos dados.
- Cuidado com a igualdade de objetos e com buscas aninhadas.

## Exercícios

```quiz
type: choice
question: "Uma lista tem 1.000 itens e o alvo não está nela. Quantas comparações a busca linear faz?"
options: ["1", "10", "500", "1.000"]
answer: 3
explanation: "Quando o alvo não existe, é preciso olhar todos os itens para ter certeza. São n comparações, no caso 1.000."
```

```quiz
type: boolean
question: "A busca linear só funciona se a lista estiver ordenada."
answer: false
explanation: "A busca linear não depende de ordem nenhuma, porque examina todos os itens em sequência. Essa é justamente uma vantagem dela."
```

```quiz
type: short
question: "Se o alvo é o primeiro item da lista, quantas comparações a busca linear faz? (responda com um número)"
accept: [1, um, uma]
explanation: "É o melhor caso. A primeira comparação já acha o alvo e o algoritmo para."
```

```quiz
type: choice
question: "Qual é a complexidade de tempo, no pior caso, da busca linear?"
options: ["O(1)", "O(log n)", "O(n)", "O(n²)"]
answer: 2
explanation: "O número de comparações cresce em proporção direta ao tamanho da lista, no pior caso n. Isso é O(n)."
```
