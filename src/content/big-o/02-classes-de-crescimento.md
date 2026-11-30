---
title: Classes de crescimento
order: 2
level: fundamental
summary: "As classes de custo mais comuns, de O(1) a O(n!), com exemplos reais e uma visão de quando cada uma deixa de ser viável."
tags: [complexidade, big o, crescimento]
---

## O que são classes de crescimento

Uma **classe de crescimento** é um grupo de algoritmos cujo custo cresce "do mesmo jeito" quando a entrada aumenta. Cada classe tem o nome da função matemática que a representa: **constante** (O(1), o custo não muda), **logarítmica** (O(log n), cresce muito devagar), **linear** (O(n), cresce na mesma proporção da entrada), **quadrática** (O(n²), cresce com o quadrado), **exponencial** (O(2ⁿ), dobra a cada elemento a mais), entre outras.

Saber a classe de um algoritmo dá uma resposta rápida a uma pergunta prática: **até que tamanho de entrada isso funciona?** É como reconhecer a ordem de grandeza de um número antes de fazer a conta exata. Os nomes vêm da matemática de funções e foram adotados na análise de algoritmos junto com o próprio Big O.

**Antes de ler:** a lição "O que é Big O", que explica o que significa dizer que um custo é O(n).

## Por que conhecer as classes

Quase todo algoritmo que você encontrar cai em uma meia dúzia de classes de crescimento. Reconhecer a classe de um código é como reconhecer a ordem de grandeza de um número: dá uma noção imediata de **até onde aquilo escala**.

A escada abaixo vai da mais barata para a mais cara:

```mermaid
flowchart LR
  A["O(1)"] --> B["O(log n)"] --> C["O(n)"] --> D["O(n log n)"] --> E["O(n²)"] --> F["O(2ⁿ)"] --> G["O(n!)"]
```

## As classes, uma a uma

| Classe | Nome | Exemplo típico |
|---|---|---|
| O(1) | Constante | Ler `array[i]`; consultar uma tabela hash (caso médio) |
| O(log n) | Logarítmica | Busca binária; descer uma árvore balanceada |
| O(n) | Linear | Percorrer uma lista uma vez; busca linear |
| O(n log n) | Linearítmica | Ordenação eficiente (merge sort, heap sort) |
| O(n²) | Quadrática | Comparar todos os pares; ordenação ingênua (bubble sort) |
| O(2ⁿ) | Exponencial | Gerar todos os subconjuntos; Fibonacci recursivo ingênuo |
| O(n!) | Fatorial | Gerar todas as permutações; força bruta do caixeiro-viajante |

> O Fibonacci recursivo ingênuo é exponencial com base próxima de 1,6 (a razão áurea), não exatamente 2. Na notação, ainda cai em "exponencial".

Alguns pontos para fixar:

- **O(log n)** é quase de graça: dobrar `n` soma **uma** operação. Para 1 bilhão de itens, são cerca de 30.
- **O(n log n)** é só um pouco mais cara que O(n). Ordenar milhões de itens é perfeitamente viável.
- **O(n²)** é o limite onde a vida começa a ficar difícil. Funciona para milhares de itens, sofre com centenas de milhares.
- **Exponencial e fatorial** só funcionam para `n` minúsculo (até umas dezenas, no caso de 2ⁿ, e até uns 10 a 12 no de n!).

## Veja as curvas

Mova o controle de `n`, ligue e desligue curvas e alterne a escala. Na escala linear, as curvas explosivas saem do quadro quase na hora. Na logarítmica, dá para ver todas juntas.

```embed
name: big-o/GrowthChart
props: { max: 30 }
```

## Os números por trás das curvas

Quantas operações cada classe faz para alguns tamanhos:

| Classe | n = 10 | n = 20 | n = 50 |
|---|---|---|---|
| O(log n) | 3 | 4 | 6 |
| O(n) | 10 | 20 | 50 |
| O(n log n) | 33 | 86 | 282 |
| O(n²) | 100 | 400 | 2.500 |
| O(n³) | 1.000 | 8.000 | 125.000 |
| O(2ⁿ) | 1.024 | cerca de 1 milhão | cerca de 10¹⁵ |
| O(n!) | cerca de 3,6 milhões | cerca de 2,4 × 10¹⁸ | cerca de 3 × 10⁶⁴ |

Para dar escala: suponha que cada operação leve 1 nanossegundo. Com `n = 50`, um algoritmo O(n²) leva 2,5 microssegundos. Um algoritmo O(2ⁿ) leva cerca de 10¹⁵ ns, algo como **13 dias**. E o O(n!) ultrapassa a idade do universo.

## Exemplo prático: o que muda com o tamanho

Verificar se uma lista de `n` e-mails tem duplicatas:

- Comparar cada par (dois laços): **O(n²)**. Com 100.000 e-mails são cerca de 5 bilhões de comparações.
- Ordenar e olhar vizinhos: **O(n log n)**. Cerca de 1,7 milhão de operações para os mesmos 100.000.
- Guardar em um `Set` e conferir: **O(n)** em média, ao custo de memória extra.

A diferença entre a primeira e as outras não é "um pouco mais rápido": é a diferença entre esperar segundos ou nem perceber.

## Armadilhas comuns

- **Achar que O(log n) tem uma base fixa.** A base do logaritmo muda só uma constante (`log₂ n = log₁₀ n / log₁₀ 2`), então não aparece no Big O. Escrevemos O(log n).
- **Tratar n log n como "quase linear" sem pensar.** Está certo na prática, mas são classes diferentes e a diferença aparece em escalas grandes.
- **Dizer "exponencial" para qualquer coisa lenta.** Quadrática e cúbica são polinomiais e escalam bem melhor que exponencial.
- **Ignorar o tamanho real de `n`.** Um O(n²) com `n ≤ 50` é irrelevante. Um O(n) rodando por 10⁹ itens, não.

## Resumo

- Ordem de custo: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!).
- Logarítmica e linearítmica são as classes "amigas". Quadrática é o limite do confortável. Exponencial e fatorial só servem para entradas minúsculas.
- Dobrar `n`: O(n) dobra o custo, O(n²) quadruplica, O(n³) multiplica por 8, O(2ⁿ) eleva ao quadrado.
- Reconhecer a classe dá a ordem de grandeza da escalabilidade antes mesmo de medir.

## Exercícios

```quiz
type: choice
question: "Qual destas classes cresce mais devagar?"
options: ["O(n log n)", "O(n²)", "O(log n)", "O(n)"]
answer: 2
explanation: "A ordem do mais lento para o mais rápido é O(log n), O(n), O(n log n), O(n²). Logaritmo cresce tão devagar que dobrar n soma apenas uma operação."
```

```quiz
type: choice
question: "Qual é o custo típico de uma ordenação eficiente por comparação, como o merge sort?"
options: ["O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"]
answer: 1
explanation: "Algoritmos de ordenação eficientes dividem o problema em log n níveis e fazem trabalho proporcional a n em cada nível, o que dá O(n log n)."
```

```quiz
type: boolean
question: "Para 1 milhão de itens, um algoritmo O(n²) roda em poucos segundos em um computador comum."
answer: false
explanation: "n² é 10¹² operações. Mesmo a 1 bilhão de operações por segundo, seriam cerca de 17 minutos, e na prática costuma ser pior."
```

```quiz
type: short
question: "Por qual número o custo de um algoritmo O(n²) é multiplicado quando dobramos n? (responda com um número)"
accept: [4, quatro]
explanation: "(2n)² = 4n². Dobrar a entrada quadruplica o custo. Em O(n) o custo apenas dobra."
```
