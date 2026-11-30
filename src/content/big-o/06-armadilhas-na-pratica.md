---
title: Armadilhas na prática
order: 6
level: intermediario
summary: "Onde a análise de Big O engana ou é mal aplicada: constantes, custos escondidos, cache, entrada mal definida e o que medir antes de otimizar."
tags: [complexidade, desempenho, medição, boas práticas]
---

## O que é analisar desempenho na prática

Big O é um **modelo simplificado**: ele conta operações e ignora constantes, memória cache, rede, disco e tudo o que não for o algoritmo em si. Isso o torna ótimo para comparar o crescimento de soluções, mas significa que, sozinho, ele **não prevê o tempo real** de um programa.

Analisar desempenho na prática é combinar três coisas: a **classe de complexidade** (o mapa de como o custo cresce), o **tamanho real dos dados** do seu problema (a escala) e a **medição** de onde o tempo é de fato gasto (o perfil de execução, ou *profiling*). Esta lição reúne os casos em que a teoria e a prática se separam e mostra como evitar os erros mais comuns.

**Antes de ler:** as lições anteriores da trilha, principalmente "O que é Big O" e "Analisando laços e recursão".

## O problema

Saber Big O é necessário, mas não suficiente para escrever código rápido. Na prática, a análise falha de duas maneiras: **usada de menos** (um O(n²) escondido que ninguém viu) e **usada demais** (otimizar uma classe de complexidade que nunca foi o gargalo). Esta lição reúne os casos em que a teoria e a prática se separam.

## Modelo mental

Big O é um **mapa grosso**. Ele diz em que direção o custo cresce, não o custo real. Para decidir o que fazer em um sistema de verdade, você combina três perguntas:

1. **Qual a classe de complexidade?** (o mapa)
2. **Qual o tamanho real de `n`?** (a escala)
3. **Onde o tempo realmente é gasto?** (a medição)

```mermaid
flowchart TD
  A["Está lento?"] -->|"não"| B["Deixe como está"]
  A -->|"sim"| C["Meça: onde está o tempo?"]
  C --> D{"O gargalo é o algoritmo?"}
  D -->|"sim"| E["Reduza a classe de complexidade"]
  D -->|"não"| F["Rede, disco, banco, renderização"]
```

## Armadilha 1: constantes importam

Big O joga fora constantes, mas o computador não. Um algoritmo O(n log n) pode ser mais lento que um O(n²) para `n` pequeno, se sua constante for grande. É por isso que implementações reais de ordenação usam insertion sort (O(n²)) para pedaços pequenos dentro de algoritmos O(n log n): para poucas dezenas de itens, a simplicidade vence.

Regra prática: a classe só decide quando `n` é grande o bastante. Descubra qual é o `n` real do seu problema.

## Armadilha 2: custos escondidos nas bibliotecas

Operações que parecem simples escondem laços:

| Operação | Custo típico |
|---|---|
| `array.includes(x)`, `indexOf(x)` | O(n) |
| `array.slice()`, `[...array]`, `concat` | O(n) (copia) |
| `array.shift()`, `unshift(x)` | Tratar como O(n) (reposiciona itens) |
| `array.splice(i, 1)` | O(n) |
| `array.push(x)`, `pop()` | O(1) amortizado |
| `set.has(x)`, `map.get(k)` | O(1) em média |

O exemplo mais comum e danoso é espalhar (`...`) o acumulador dentro de um laço ou de um `reduce`: cada volta copia tudo o que já foi acumulado.

```ts
// O(n²): cada volta copia todas as chaves já acumuladas
const porId = itens.reduce((acc, item) => ({ ...acc, [item.id]: item }), {})

// O(n): altera o mesmo objeto
const porIdRapido: Record<string, Item> = {}
for (const item of itens) porIdRapido[item.id] = item
```

Veja o crescimento. Dobre a entrada de 1000 para 2000, depois para 4000, e observe as cópias e o tempo:

```embed
name: lab/CodeLab
props:
  title: O custo do spread dentro de um laço
  initialInput: "1000"
  initialCode: |
    let copias = 0
    let acc = {}
    for (let i = 0; i < input; i++) {
      copias += Object.keys(acc).length   // o spread copia as chaves existentes
      acc = { ...acc, ['k' + i]: i }
    }
    op(copias)
    return { chaves: Object.keys(acc).length, copias }
```

## Armadilha 3: o que é `n`?

`n` precisa ser o **tamanho da entrada**, não o valor de um número. Considere testar se um número `x` é primo dividindo por todos os inteiros até `x`. Parece O(x). Mas o tamanho da entrada é a quantidade de **dígitos** de `x`, e `x` cresce exponencialmente com isso: um número de 30 dígitos tem `x` da ordem de 10³⁰. Esses algoritmos são chamados de pseudo-polinomiais. Em algoritmos numéricos, deixe claro se `n` é o valor ou o número de bits.

## Armadilha 4: cache e localidade

Dois algoritmos com a mesma classe podem diferir muito no tempo real. Processadores trazem blocos de memória para o cache, então percorrer um array (dados vizinhos na memória) costuma ser muito mais rápido que seguir ponteiros de uma lista ligada, mesmo ambos sendo O(n). Percorrer uma matriz por linhas ou por colunas pode mudar o tempo por um fator grande, com a mesma conta de operações. Big O não enxerga isso.

## Armadilha 5: o gargalo nem sempre é o algoritmo

Em sistemas reais, o custo dominante frequentemente está fora da CPU:

- **Consultas ao banco de dados.** O problema "N+1": buscar 100 pedidos e, para cada um, fazer uma consulta separada do cliente resulta em 101 consultas. Cada ida ao banco custa muito mais que qualquer laço local. Uma única consulta com junção resolve.
- **Rede e disco.** Uma chamada de rede custa milhões de operações de CPU.
- **Renderização.** Em interfaces, o trabalho do navegador pode superar a lógica do seu código.

Trocar um algoritmo O(n²) por O(n log n) sobre 200 itens não vai mudar nada se a tela espera por uma chamada de rede de 300 ms.

## Armadilha 6: otimizar sem medir

Donald Knuth escreveu que a otimização prematura é a raiz de muito mal em programação. O ponto não é "nunca otimize", e sim **meça antes**. Use o perfilador do navegador (aba Performance) ou do Node para achar onde o tempo está. Otimize o gargalo medido, e confirme com nova medição que melhorou.

## Resumo

- Big O é um mapa do crescimento, não uma previsão do tempo real.
- Constantes e o tamanho real de `n` decidem quando a classe importa.
- Cuidado com custos escondidos: `includes`, `slice`, `shift`, spread dentro de laços.
- Cache e localidade explicam diferenças de tempo entre algoritmos da mesma classe.
- O gargalo muitas vezes é rede, disco ou banco, não o laço.
- Meça antes de otimizar e depois de otimizar.

## Exercícios

```quiz
type: choice
question: "Por que usar { ...acc, [chave]: valor } dentro de um reduce sobre n itens é problemático?"
options: ["Gera um erro de tipo", "Copia todas as chaves já acumuladas a cada volta, resultando em O(n²)", "Só funciona com números", "Troca a ordem dos itens"]
answer: 1
explanation: "O spread cria um objeto novo e copia tudo que já existia. Na volta k são k cópias, e a soma 1 + 2 + ... + n é O(n²)."
```

```quiz
type: boolean
question: "Se dois algoritmos têm a mesma classe de complexidade, eles têm o mesmo desempenho na prática."
answer: false
explanation: "Big O ignora constantes, cache, localidade de memória e outros fatores. Dois algoritmos O(n) podem diferir muito no tempo real."
```

```quiz
type: choice
question: "Você busca 100 pedidos e, para cada um, faz uma consulta separada ao banco para trazer o cliente. Qual o problema?"
options: ["O código é O(n²)", "São 101 consultas e cada ida ao banco custa muito mais que o laço local", "O banco não suporta isso", "Não há problema nenhum"]
answer: 1
explanation: "É o problema N+1. O custo dominante é a quantidade de idas ao banco. Uma consulta com junção ou em lote reduz isso a uma ou duas."
```

```quiz
type: short
question: "Antes de otimizar um código lento, qual deve ser o primeiro passo? (uma palavra)"
accept: [medir, perfilar, profiling, medição]
explanation: "Medir mostra onde o tempo é realmente gasto. Otimizar sem medir costuma mexer no lugar errado."
```
