---
title: Analisando laços e recursão
order: 3
level: intermediario
summary: "Como contar operações em código real, de laços aninhados a relações de recorrência, e como conferir sua análise com medições."
tags: [complexidade, laços, recursão, recorrência]
---

## O que é analisar laços e recursão

Analisar a complexidade de um código é **ler o código e transformá-lo em uma função de custo**: contar quantas vezes cada trecho executa em função do tamanho `n` da entrada e, depois, manter só o termo que mais pesa. Em código com **laços**, isso é aritmética: o custo de um laço é o número de voltas multiplicado pelo custo de cada volta.

Em código **recursivo** (funções que chamam a si mesmas) a conta é diferente, porque o custo de uma chamada depende do custo das chamadas menores. Por isso se escreve uma **recorrência**: uma equação que expressa o custo para `n` em termos do custo para entradas menores, como `T(n) = 2T(n/2) + n`. Resolver a recorrência dá a classe de complexidade.

**Antes de ler:** as lições "O que é Big O" e "Classes de crescimento". Recursão é apresentada com calma na trilha de Algoritmos, mas aqui basta saber que uma função pode chamar a si mesma.

## O problema

Saber que "O(n²) é lento" ajuda pouco se você não consegue olhar para um trecho de código e dizer qual é a classe dele. A análise de complexidade é uma habilidade de **leitura de código**: você identifica quantas vezes cada parte executa e combina os resultados.

## Modelo mental: laços

Para cada laço, pergunte duas coisas: **quantas voltas** ele dá e **quanto custa cada volta**. O custo do laço é o produto.

```ts
// 1) Uma volta por item: O(n)
for (let i = 0; i < n; i++) {
  fazAlgo() // O(1)
}

// 2) Laços aninhados independentes: O(n × m)
for (let i = 0; i < n; i++) {
  for (let j = 0; j < m; j++) {
    fazAlgo()
  }
}

// 3) Laço interno depende do externo: soma 0 + 1 + ... + (n-1) = n(n-1)/2, que é O(n²)
for (let i = 0; i < n; i++) {
  for (let j = 0; j < i; j++) {
    fazAlgo()
  }
}

// 4) A variável dobra a cada volta: O(log n)
for (let i = 1; i < n; i *= 2) {
  fazAlgo()
}

// 5) A variável é dividida ao meio a cada volta: O(log n)
let k = n
while (k > 1) {
  k = Math.floor(k / 2)
}

// 6) Externo linear, interno logarítmico: O(n log n)
for (let i = 0; i < n; i++) {
  for (let j = 1; j < n; j *= 2) {
    fazAlgo()
  }
}
```

O caso 3 é o mais traiçoeiro: parece "menos que n²", mas o total é `n(n-1)/2`, que ainda é O(n²) (a constante 1/2 sai). O caso 6 é a assinatura do O(n log n) em código iterativo.

> Cuidado com funções chamadas dentro do laço. Se `fazAlgo()` for O(n), o laço de `n` voltas vira O(n²), mesmo sem laço aninhado visível.

## Modelo mental: recursão

Em uma função recursiva o custo é descrito por uma **recorrência**: o custo para `n` em termos do custo para entradas menores. Montar a recorrência é o passo principal. Resolvê-la costuma ser reconhecer um padrão:

| Recorrência | Intuição | Resultado | Exemplo |
|---|---|---|---|
| `T(n) = T(n-1) + O(1)` | Uma chamada menor e trabalho constante | O(n) | Fatorial, soma recursiva |
| `T(n) = T(n/2) + O(1)` | Descarta metade a cada chamada | O(log n) | Busca binária |
| `T(n) = T(n/2) + O(n)` | Metade, mas trabalho linear em cada nível | O(n) | Seleção por partição (caso médio) |
| `T(n) = 2T(n/2) + O(n)` | Duas metades e uma junção linear | O(n log n) | Merge sort |
| `T(n) = 2T(n-1) + O(1)` | Duas chamadas só um pouco menores | O(2ⁿ) | Gerar todos os subconjuntos |
| `T(n) = T(n-1) + T(n-2) + O(1)` | Duas chamadas, uma sobreposta à outra | Exponencial (≈ 1,6ⁿ) | Fibonacci ingênuo |

### A árvore de recursão

Desenhar as chamadas ajuda a contar. Veja o Fibonacci ingênuo para `fib(4)`:

```mermaid
flowchart TD
  F4["fib(4)"] --> F3["fib(3)"]
  F4 --> F2a["fib(2)"]
  F3 --> F2b["fib(2)"]
  F3 --> F1a["fib(1)"]
  F2a --> F1b["fib(1)"]
  F2a --> F0a["fib(0)"]
  F2b --> F1c["fib(1)"]
  F2b --> F0b["fib(0)"]
```

Repare que `fib(2)` aparece duas vezes e `fib(1)` três. Cada nível da árvore tem cerca do dobro de chamadas do anterior, e a árvore tem altura `n`. Daí o crescimento exponencial: o mesmo trabalho é refeito várias vezes.

### Por que o merge sort é O(n log n)

Some o trabalho **por nível** da árvore:

| Nível | Subproblemas | Tamanho de cada um | Trabalho no nível |
|---|---|---|---|
| 0 | 1 | n | n |
| 1 | 2 | n/2 | n |
| 2 | 4 | n/4 | n |
| ... | ... | ... | n |
| log₂ n | n | 1 | n |

São cerca de `log₂ n` níveis, e cada um faz `n` de trabalho no total. Resultado: `n × log n`.

## Confira com medições

O laboratório abaixo executa seu código com 8 tamanhos de `n`, cada um o dobro do anterior, e compara as operações que você contou com as curvas teóricas. Escolha os exemplos para ver a assinatura de cada classe, ou escreva o seu. Sempre chame `op()` onde quiser contar uma operação.

```embed
name: big-o/OpCounterLab
```

A estimativa usa quanto o custo multiplica ao dobrar `n`: perto de 1 é constante, 2 é linear, 4 é quadrático. Em O(n log n) fica um pouco acima de 2.

## Exemplo prático: o "O(n²) escondido"

```ts
function removeDuplicatas(itens: string[]): string[] {
  const resultado: string[] = []
  for (const item of itens) {
    if (!resultado.includes(item)) {
      // includes percorre o array: O(n)
      resultado.push(item)
    }
  }
  return resultado
}
```

Só há um laço visível, mas `includes` percorre o array dentro dele. O total é **O(n²)**. Trocar o array de controle por um `Set` (consulta O(1) em média) leva o conjunto todo a **O(n)**.

## Armadilhas comuns

- **Ignorar o custo de funções da biblioteca.** `includes`, `indexOf`, `slice`, `concat`, `splice` e `shift` percorrem ou copiam dados.
- **Ler `j < i` como "menos que n²".** É a mesma classe.
- **Esquecer a profundidade da recursão.** Além do tempo, cada chamada ocupa memória na pilha (veja a lição sobre espaço).
- **Aplicar fórmulas de recorrência sem conferir o trabalho por nível.** Em `T(n) = 2T(n/2) + O(n²)` o resultado é O(n²), não O(n log n): o trabalho no topo domina.

## Resumo

- Custo de laço = voltas × custo de cada volta. Laços dependentes podem virar somas de PA (`n(n-1)/2`).
- Variável que dobra ou é dividida a cada volta dá `log n`.
- Para recursão, escreva a recorrência e resolva pelo padrão ou pela árvore de recursão.
- Chamadas dentro de laços entram na conta.
- Medir operações contadas confirma (ou derruba) a análise feita no papel.

## Exercícios

```quiz
type: choice
question: "Qual a complexidade de: for (i = 0; i < n; i++) { for (j = 0; j < i; j++) { op() } }?"
options: ["O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"]
answer: 2
explanation: "O interno roda 0, 1, 2, ..., n-1 vezes. A soma é n(n-1)/2. A constante 1/2 sai e o termo dominante é n², então O(n²)."
```

```quiz
type: choice
question: "Qual a complexidade de: for (i = 1; i < n; i *= 2) { op() }?"
options: ["O(n)", "O(log n)", "O(n²)", "O(1)"]
answer: 1
explanation: "i vale 1, 2, 4, 8, ... e para ao chegar em n. O número de voltas é cerca de log₂ n."
```

```quiz
type: choice
question: "A recorrência T(n) = 2T(n/2) + O(n) descreve qual algoritmo clássico e qual o seu custo?"
options: ["Busca binária, O(log n)", "Merge sort, O(n log n)", "Fibonacci ingênuo, O(2ⁿ)", "Soma recursiva, O(n)"]
answer: 1
explanation: "Duas chamadas com metade do tamanho mais uma junção linear é o merge sort. São log n níveis com n de trabalho cada, total n log n."
```

```quiz
type: boolean
question: "A recorrência T(n) = T(n-1) + T(n-2) + O(1), do Fibonacci ingênuo, resulta em tempo polinomial."
answer: false
explanation: "As duas chamadas recomputam os mesmos valores várias vezes e o número de chamadas cresce de forma exponencial (cerca de 1,6 elevado a n)."
```
