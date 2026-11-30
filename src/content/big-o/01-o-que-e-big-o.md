---
title: O que é Big O
order: 1
level: fundamental
summary: "Como descrever o custo de um algoritmo de forma independente da máquina, olhando para como ele cresce com o tamanho da entrada."
tags: [complexidade, análise, notação assintótica]
---

## O que é Big O

Big O (lê-se "big ó") é uma notação que descreve **como o custo de um algoritmo cresce quando o tamanho da entrada cresce**. O "custo" costuma ser o número de operações que o algoritmo executa (tempo) ou a quantidade de memória que ele usa (espaço). Em vez de dizer "esta função leva 3 segundos", o Big O diz "se eu dobrar a entrada, o trabalho dobra" (escrevemos O(n)) ou "o trabalho quadruplica" (O(n²)).

Ele serve para comparar algoritmos sem depender do computador, da linguagem ou do momento em que o teste foi feito, e para prever se uma solução continuará aceitável quando os dados crescerem. O símbolo vem da teoria dos números do fim do século XIX (Paul Bachmann e Edmund Landau) e foi levado à análise de algoritmos por Donald Knuth, nos anos 1970.

**Antes de ler:** basta saber ler um laço `for` e uma função simples. Potências e logaritmos aparecem aos poucos, e cada um é explicado quando surge.

## O problema: "meu código é rápido?"

Você escreveu duas versões de uma função e quer saber qual é melhor. A primeira ideia é cronometrar. O problema é que o tempo medido depende do computador, do navegador, do que mais está rodando e, principalmente, **do tamanho dos dados usados no teste**. Uma função pode ser instantânea com 100 itens e levar minutos com 1 milhão.

O que realmente interessa é uma pergunta diferente: **quando a entrada cresce, o custo cresce quanto?** Dobrar os dados dobra o trabalho? Quadruplica? Quase não muda? A notação Big O é a linguagem para responder isso.

## Modelo mental

O raciocínio tem três passos:

1. **Escolha o tamanho da entrada**, chamado de `n` (itens de uma lista, caracteres de um texto, nós de um grafo).
2. **Conte as operações** que o algoritmo faz como função de `n`. Isso dá uma função de custo `T(n)`.
3. **Descreva só o comportamento para `n` grande**, ignorando constantes e termos menores. Isso é o Big O.

```mermaid
flowchart LR
  A["Código"] --> B["Contar operações em função de n"]
  B --> C["T(n) = 3n² + 5n + 2"]
  C --> D["Manter o termo dominante, sem constante"]
  D --> E["O(n²)"]
```

Por que ignorar constantes e termos menores? Porque para `n` grande o termo dominante decide tudo. Em `3n² + 5n + 2`, com `n = 1.000`, o termo `3n²` vale 3.000.000 e o `5n` vale 5.000. O resto é ruído. E as constantes dependem de detalhes (máquina, linguagem) que a análise quer deixar de fora.

## Definição precisa

Dizemos que `f(n) = O(g(n))` quando existem uma constante `c > 0` e um ponto `n₀` tais que:

> `f(n) ≤ c · g(n)` para todo `n ≥ n₀`

Em palavras: a partir de algum tamanho, `g` multiplicada por uma constante fica sempre por cima de `f`. Big O é um **limite superior** do crescimento.

Exemplo: `3n² + 5n + 2 = O(n²)`. Para `n ≥ 1` temos `5n ≤ 5n²` e `2 ≤ 2n²`, então `3n² + 5n + 2 ≤ 10n²`. Basta `c = 10` e `n₀ = 1`.

Duas notações parentes aparecem em livros: **Ω(g)** é o limite inferior e **Θ(g)** diz que `g` é limite superior e inferior ao mesmo tempo (o crescimento é exatamente esse). No dia a dia, "é O(n)" costuma ser dito com o sentido de "cresce como n". Aqui usaremos Big O assim, e usaremos Θ quando a precisão importar.

## Regras práticas

| Situação no código | Como contar |
|---|---|
| Instruções em sequência | Soma. Domina a maior |
| Laço de `n` voltas com corpo O(1) | `n × 1 = O(n)` |
| Laço dentro de laço | Multiplica: `n × m` |
| Condicional (`if`/`else`) | Pior ramo (para o limite superior) |
| Chamada de função | Soma o custo da função chamada |
| Entradas diferentes (`a` e `b`) | Mantenha as duas variáveis: `O(a + b)`, `O(a × b)` |

## Exemplo prático

Soma dos números de 1 até `n`, de duas formas:

```ts
function somaComLaco(n: number): number {
  let soma = 0
  for (let i = 1; i <= n; i++) {
    soma += i // executa n vezes: O(n)
  }
  return soma
}

function somaComFormula(n: number): number {
  return (n * (n + 1)) / 2 // 3 operações, não importa o n: O(1)
}
```

Ambas dão o mesmo resultado. Dobrar `n` dobra o trabalho da primeira e não muda o da segunda. Teste no laboratório abaixo. A função `op()` conta uma operação. Mude a entrada de 1000 para 2000 e compare as operações contadas.

```embed
name: lab/CodeLab
props:
  title: Conte as operações da soma com laço
  initialInput: "1000"
  initialCode: |
    let soma = 0
    for (let i = 1; i <= input; i++) {
      soma += i
      op()
    }
    return soma
```

## Armadilhas comuns

- **Confundir Big O com tempo.** Big O descreve crescimento, não segundos. Um algoritmo O(n) pode ser mais lento que um O(n²) para entradas pequenas.
- **Esquecer a variável certa.** Se a função recebe duas listas, o custo depende de `a` e de `b`. Chamar tudo de `n` esconde informação.
- **Contar errado o laço interno.** Se ele não roda `n` vezes sempre (por exemplo, `j < i`), a conta muda. A lição sobre laços e recursão detalha isso.
- **Achar que Big O é só pior caso.** São coisas independentes: Big O é um limite sobre uma função de custo, e essa função pode ser a do melhor, médio ou pior caso. Veremos isso adiante.

## Resumo

- Big O descreve **como o custo cresce** com o tamanho da entrada, não quanto tempo leva.
- Conte operações em função de `n`, mantenha o termo dominante e jogue fora constantes.
- Formalmente é um limite superior assintótico: `f(n) ≤ c · g(n)` para `n` grande.
- Sequência soma, aninhamento multiplica.
- Constantes e termos menores somem da notação, mas podem importar na prática (lição final da trilha).

## Exercícios

```quiz
type: choice
question: "Qual é a complexidade de f(n) = 5n² + 100n + 7?"
options: ["O(n)", "O(n²)", "O(n³)", "O(100n)"]
answer: 1
explanation: "Para n grande o termo 5n² domina. A constante 5 e os termos menores 100n e 7 saem da notação. Sobra O(n²)."
```

```quiz
type: boolean
question: "Dois algoritmos O(n) sempre levam o mesmo tempo para a mesma entrada."
answer: false
explanation: "Big O ignora constantes. Um algoritmo pode fazer 2 operações por item e outro 200. Ambos são O(n) e o segundo é cem vezes mais lento."
```

```quiz
type: choice
question: "Um laço roda n vezes e, dentro dele, outro laço roda m vezes. Qual a complexidade total?"
options: ["O(n + m)", "O(n × m)", "O(n²)", "O(max(n, m))"]
answer: 1
explanation: "Laços aninhados multiplicam. O corpo do laço interno roda m vezes para cada uma das n voltas do externo, total n × m. Só vira n² se m for igual a n."
```

```quiz
type: short
question: "Qual a classe de complexidade da função somaComFormula, que calcula n*(n+1)/2? (responda no formato O(...))"
accept: ["O(1)", "constante"]
explanation: "O número de operações é fixo, não depende de n. É tempo constante, O(1)."
```
