---
title: "Programação dinâmica"
order: 6
level: avancado
summary: "Como transformar recursões exponenciais em soluções polinomiais guardando resultados de subproblemas, com troco mínimo e maior subsequência comum."
tags: [programação dinâmica, memoização, otimização, recursão]
---

## O que é programação dinâmica

**Programação dinâmica** (em inglês, *dynamic programming*, ou DP) é uma técnica para resolver problemas que podem ser divididos em subproblemas que **se repetem**. Em vez de resolver o mesmo subproblema várias vezes, ela o resolve **uma única vez**, guarda a resposta em uma tabela (ou em um mapa) e reutiliza essa resposta sempre que ela for necessária de novo.

A técnica foi formalizada pelo matemático Richard Bellman na década de 1950. Aqui, "programação" não quer dizer escrever código: quer dizer **planejar** (como em "programação de uma produção"), e "dinâmica" se refere a decisões tomadas em etapas. O nome é histórico e engana, mas a ideia é simples: lembrar o que já foi calculado. Ela transforma soluções exponenciais em polinomiais e está por trás de ferramentas como o `diff`, de corretores ortográficos e de comparações de sequências de DNA.

**Antes de ler:** a lição "Recursão e backtracking" e, na trilha de Big O, a lição sobre complexidade de espaço, onde o Fibonacci recursivo mostra o problema que a DP resolve.

## O problema

Na trilha de Big O vimos que o Fibonacci recursivo ingênuo é exponencial porque refaz o mesmo trabalho: `fib(2)` é calculado várias vezes dentro de `fib(4)`. Muitos problemas de otimização e contagem têm essa mesma doença: a recursão natural explora o mesmo subproblema inúmeras vezes.

**Programação dinâmica** (DP) é a técnica de resolver cada subproblema **uma única vez**, guardar a resposta e reutilizá-la. O nome é histórico e pouco descritivo; pense nela como "recursão com memória, ou o mesmo cálculo montado de baixo para cima".

## Quando a DP se aplica

Duas propriedades precisam estar presentes:

- **Subestrutura ótima:** a solução ótima do problema é construída a partir de soluções ótimas de subproblemas.
- **Subproblemas sobrepostos:** os mesmos subproblemas aparecem muitas vezes.

```mermaid
flowchart TD
  A["Problema de otimização ou contagem"] --> B{"Subestrutura ótima?"}
  B -->|"não"| X["DP não se aplica"]
  B -->|"sim"| C{"Subproblemas se repetem?"}
  C -->|"não"| D["Divisão e conquista basta"]
  C -->|"sim"| E["Programação dinâmica"]
```

O merge sort tem subestrutura ótima mas **não** tem subproblemas sobrepostos (cada metade é diferente), então DP não ajudaria. O Fibonacci tem os dois.

## As duas formas de fazer

**Top-down (memoização):** mantenha a recursão natural e guarde cada resultado calculado. Antes de calcular, consulte a memória.

**Bottom-up (tabulação):** preencha uma tabela dos menores subproblemas para os maiores, na ordem em que as dependências ficam prontas. Sem recursão.

As duas têm normalmente o mesmo custo assintótico. A memoização só calcula o que é necessário e é mais fácil de escrever. A tabulação evita o custo da pilha de recursão e permite reduzir a memória quando só as últimas linhas importam.

## Receita para montar uma DP

1. **Defina o estado:** o que identifica um subproblema? (um valor, um par de posições)
2. **Escreva a recorrência:** como o estado depende de estados menores?
3. **Defina os casos base.**
4. **Determine a ordem de cálculo** (para a versão tabulada).
5. **Localize a resposta** na tabela.

## Exemplo 1: troco com o menor número de moedas

Dadas moedas de certos valores e um valor total, qual o **menor número de moedas** que soma exatamente o valor?

- **Estado:** `dp[v]` = menor número de moedas para formar `v`.
- **Recorrência:** `dp[v] = 1 + min(dp[v - m])` para cada moeda `m` que cabe em `v`.
- **Base:** `dp[0] = 0`.
- **Resposta:** `dp[valor]`.

```ts
function minMoedas(moedas: number[], valor: number): number {
  const dp = new Array<number>(valor + 1).fill(Infinity)
  dp[0] = 0
  for (let v = 1; v <= valor; v++) {
    for (const m of moedas) {
      if (m <= v && dp[v - m] + 1 < dp[v]) dp[v] = dp[v - m] + 1
    }
  }
  return dp[valor] === Infinity ? -1 : dp[valor] // -1: impossível
}
```

**Custo:** são `valor` estados e cada um testa todas as moedas, então **O(valor × moedas)** de tempo e **O(valor)** de memória. A versão recursiva sem memória seria exponencial.

Por que não usar o algoritmo **guloso** (sempre a maior moeda possível)? Porque ele nem sempre acerta. Com moedas `[1, 3, 4]` e valor `6`, o guloso usa `4 + 1 + 1` (3 moedas), mas o ótimo é `3 + 3` (2 moedas). Rode no laboratório, que mostra as duas respostas:

```embed
name: lab/CodeLab
props:
  title: Troco mínimo por programação dinâmica
  initialInput: '{ "moedas": [1, 3, 4], "valor": 6 }'
  initialCode: |
    const { moedas, valor } = input

    const dp = new Array(valor + 1).fill(Infinity)
    dp[0] = 0
    for (let v = 1; v <= valor; v++) {
      for (const m of moedas) {
        op()
        if (m <= v && dp[v - m] + 1 < dp[v]) dp[v] = dp[v - m] + 1
      }
    }

    // Guloso, para comparar
    let resto = valor
    let guloso = 0
    for (const m of [...moedas].sort((a, b) => b - a)) {
      while (resto >= m) { resto -= m; guloso++ }
    }
    console.log('guloso usa', guloso, 'moedas')

    return dp[valor] === Infinity ? -1 : dp[valor]
```

## Exemplo 2: maior subsequência comum (LCS)

Uma **subsequência** mantém a ordem dos caracteres, mas pode pular alguns: `ACE` é subsequência de `ABCDE`. A maior subsequência comum de dois textos é a base de ferramentas como `diff` e de comparação de DNA.

- **Estado:** `L[i][j]` = tamanho da LCS dos primeiros `i` caracteres de `a` e dos primeiros `j` de `b`.
- **Recorrência:**
  - se `a[i-1] == b[j-1]`: `L[i][j] = L[i-1][j-1] + 1`
  - senão: `L[i][j] = max(L[i-1][j], L[i][j-1])`
- **Base:** `L[0][j] = L[i][0] = 0` (texto vazio não tem nada em comum).
- **Ordem:** linha por linha, pois cada célula depende de cima, da esquerda e da diagonal.
- **Resposta:** `L[m][n]`. Para recuperar a própria subsequência, volte do canto final seguindo de onde cada valor veio.

**Por que essa recorrência funciona?** Se os últimos caracteres dos dois prefixos são iguais, eles podem sempre ser colocados no fim da melhor subsequência dos prefixos menores, então vale 1 mais a diagonal. Se são diferentes, pelo menos um deles não participa da resposta, então a resposta é a melhor entre descartar o último de `a` (célula de cima) ou o último de `b` (célula da esquerda).

### Um exemplo pequeno, à mão

Compare `AB` com `BA`. A tabela tem uma linha para cada caractere de `AB` e uma coluna para cada caractere de `BA`, além da linha e da coluna do texto vazio, preenchidas com 0.

- Célula (A, B): os caracteres são diferentes, então vale o maior entre a célula de cima (0) e a da esquerda (0): **0**.
- Célula (A, A): os caracteres são iguais, então vale 1 mais a célula da diagonal (0): **1**.
- Célula (B, B): iguais, 1 mais a diagonal (0): **1**.
- Célula (B, A): diferentes, o maior entre cima (1) e esquerda (1): **1**.

O canto final vale 1, ou seja, a maior subsequência comum tem tamanho 1. Para descobrir qual é, volta-se do canto: em (B, A) os caracteres diferem e o valor veio de cima, então sobe para (A, A). Ali os caracteres coincidem, então `A` faz parte da resposta. Resposta: `A` (o `B` também seria uma resposta válida, de mesmo tamanho).

Agora veja o mesmo processo em um exemplo maior.

Avance passo a passo e observe: células **laranjas** são as calculadas, as de **contorno azul** são as que o cálculo consultou, e na volta o caminho verde revela os caracteres da resposta. Troque os textos para testar outros pares (por exemplo `AGGTAB` e `GXTXAYB`).

```embed
name: algoritmos/DPTableViz
props: { a: ABCBDAB, b: BDCABA }
```

**Custo:** a tabela tem `(m + 1) × (n + 1)` células e cada uma custa O(1), logo **O(m × n)** de tempo e de memória. Se você precisar só do *tamanho* da LCS, dá para guardar apenas duas linhas e reduzir a memória para O(n). Para reconstruir a subsequência é preciso a tabela inteira (ou técnicas mais elaboradas).

## Armadilhas comuns

- **Estado incompleto.** Se o estado não captura tudo que influencia o futuro, a recorrência dá respostas erradas. É o erro mais comum.
- **Ordem de preenchimento errada** na tabulação: calcular uma célula antes das que ela consulta.
- **Aplicar guloso por achar que "óbvio" funciona.** Teste com contraexemplos, como o troco com `[1, 3, 4]`.
- **Memoizar sem necessidade.** Se não há subproblemas repetidos, a memória extra não ajuda em nada.
- **Estouro de pilha na memoização** para entradas grandes. A tabulação não tem esse problema.
- **Chave de memoização ambígua** (por exemplo, juntar números em texto sem separador): estados diferentes podem colidir.

## Resumo

- DP resolve cada subproblema uma vez e reaproveita a resposta. Exige subestrutura ótima e subproblemas sobrepostos.
- Pode ser feita de cima para baixo (memoização) ou de baixo para cima (tabela).
- A receita: estado, recorrência, casos base, ordem e resposta.
- Troco mínimo é O(valor × moedas). LCS é O(m × n).
- O guloso pode falhar onde a DP acerta.

## Exercícios

```quiz
type: short
question: "Com moedas de 1, 3 e 4 e valor 6, qual é o menor número de moedas possível? (um número)"
accept: [2, dois]
explanation: "Duas moedas de 3. O algoritmo guloso, que pega a maior moeda possível, usaria 4 + 1 + 1, três moedas. Por isso a DP é necessária."
```

```quiz
type: choice
question: "Quais duas propriedades um problema precisa ter para a programação dinâmica ajudar?"
options: ["Entrada ordenada e pesos positivos", "Subestrutura ótima e subproblemas sobrepostos", "Grafo conexo e sem ciclos", "Recursão de cauda e memória infinita"]
answer: 1
explanation: "A solução precisa ser composta de soluções ótimas de partes menores (subestrutura ótima), e essas partes precisam se repetir (sobreposição). Sem sobreposição, não há o que reaproveitar."
```

```quiz
type: boolean
question: "Memoização (top-down) e tabulação (bottom-up) costumam ter a mesma complexidade assintótica de tempo."
answer: true
explanation: "Ambas resolvem cada estado uma vez. As diferenças estão em constantes, uso de pilha de recursão e facilidade de reduzir a memória."
```

```quiz
type: choice
question: "Qual o custo de tempo da tabela da maior subsequência comum entre textos de tamanhos m e n?"
options: ["O(m + n)", "O(m × n)", "O(2^(m+n))", "O(log(m × n))"]
answer: 1
explanation: "A tabela tem (m + 1) × (n + 1) células e cada uma é preenchida em tempo constante."
```
