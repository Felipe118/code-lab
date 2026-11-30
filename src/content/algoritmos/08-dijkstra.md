---
title: "Dijkstra: menor caminho com pesos"
order: 8
level: avancado
summary: "Como achar o caminho de menor custo em grafos com pesos positivos, por que o algoritmo funciona e onde ele deixa de funcionar."
tags: [grafos, caminho mínimo, guloso, pesos]
---

## O problema

A BFS acha o caminho com menos **arestas**. Mas na vida real as arestas custam coisas diferentes: quilômetros entre cidades, milissegundos entre roteadores, reais em um frete. O caminho com menos arestas pode ser muito mais caro que um com mais arestas, porém mais barato.

O problema do **caminho mínimo com pesos**: dado um grafo com um custo em cada aresta e um vértice de origem, qual o menor custo total até cada outro vértice? O algoritmo de **Dijkstra** resolve isso, desde que **nenhum peso seja negativo**.

## Modelo mental

Imagine que você mantém uma estimativa de distância para cada vértice. No começo, só a origem tem estimativa conhecida (zero). Todos os outros valem infinito. O algoritmo repete dois movimentos:

1. **Escolher** o vértice ainda não definitivo com a **menor** estimativa. Essa distância passa a ser **definitiva**.
2. **Relaxar** as arestas que saem dele: para cada vizinho `v`, se `dist[u] + peso(u, v)` for menor que `dist[v]`, atualize `dist[v]` e anote que `u` é o pai de `v`.

```mermaid
flowchart TD
  A["dist da origem = 0, demais = infinito"] --> B{"Há vértice pendente alcançável?"}
  B -->|"não"| Z["fim"]
  B -->|"sim"| C["escolhe o de menor distância: u"]
  C --> D["marca u como definitivo"]
  D --> E["para cada vizinho v: relaxa a aresta"]
  E --> B
```

**Por que funciona?** Seja `u` o pendente de menor estimativa. Qualquer outro caminho até `u` teria que passar por algum vértice pendente, cuja estimativa já é **maior ou igual** à de `u`, e depois só somaria custos **não negativos**. Então nenhum caminho alternativo pode vencer a estimativa atual de `u`, e ela é definitiva. É um algoritmo **guloso** cuja escolha é provadamente segura, graças aos pesos não negativos.

## Veja funcionando

O grafo abaixo tem pesos nas arestas. Os números sob os vértices são as distâncias provisórias. Observe como o caminho direto `A → B` (custo 4) perde para `A → C → B` (custo 2 + 1 = 3), e como a distância de um vértice pode ser **atualizada** mais de uma vez antes de ficar definitiva.

```embed
name: algoritmos/GraphTraversalViz
props: { algorithm: dijkstra, start: A, target: H }
```

Ao final, a árvore em azul mostra o caminho de menor custo até cada vértice, e o caminho até o destino escolhido aparece em verde. De `A` até `H`, o melhor caminho é `A → C → B → D → E → G → H`, com custo **15**. Ele tem 6 arestas. Os caminhos com menos arestas têm 4 (por exemplo `A → C → E → G → H`, que custa 2 + 10 + 3 + 2 = **17**, ou `A → B → D → F → H`, que custa **20**), e a BFS devolveria um deles. Ambos custam mais que 15.

## Implementação

Uma versão didática que escolhe o mínimo varrendo os pendentes:

```ts
interface Aresta {
  para: string
  peso: number
}

function dijkstra(grafo: Map<string, Aresta[]>, origem: string) {
  const dist = new Map<string, number>()
  const pai = new Map<string, string | null>()
  for (const v of grafo.keys()) dist.set(v, Infinity)
  dist.set(origem, 0)
  pai.set(origem, null)

  const pendentes = new Set(grafo.keys())
  while (pendentes.size > 0) {
    // escolhe o pendente com menor distância
    let u: string | null = null
    for (const v of pendentes) {
      if (u === null || (dist.get(v) ?? Infinity) < (dist.get(u) ?? Infinity)) u = v
    }
    if (u === null || (dist.get(u) ?? Infinity) === Infinity) break // o resto é inalcançável

    pendentes.delete(u)
    for (const { para, peso } of grafo.get(u) ?? []) {
      const candidato = (dist.get(u) ?? Infinity) + peso
      if (candidato < (dist.get(para) ?? Infinity)) {
        dist.set(para, candidato) // relaxamento
        pai.set(para, u)
      }
    }
  }
  return { dist, pai }
}
```

Para reconstruir o caminho até um destino, siga os `pai` do destino de volta até a origem e inverta.

## Custo

| Como escolhe o mínimo | Tempo |
|---|---|
| Varredura linear (acima) | O(V² + E) |
| Heap binário (fila de prioridade) | O((V + E) log V) |

Com um **heap**, extrair o mínimo custa O(log V) e cada relaxamento bem-sucedido custa mais O(log V). Em grafos esparsos (`E` perto de `V`), isso é muito melhor que O(V²). A estrutura heap é vista na trilha de estruturas de dados.

## Onde Dijkstra falha

- **Pesos negativos.** A prova depende de os custos nunca diminuírem. Exemplo (arestas direcionadas): `A → B` custa 2, `A → C` custa 3 e `C → B` custa -2. O Dijkstra fixa `B` com 2 antes de olhar `C`, mas o caminho `A → C → B` custa 1. Para pesos negativos use **Bellman-Ford** (O(V × E)).
- **Ciclos negativos.** Se existe um ciclo de custo total negativo, o "menor caminho" não existe (dá para diminuir para sempre).

## Variações e usos

- **Busca de uma origem a um destino:** pode-se parar assim que o destino é marcado como definitivo.
- **A\* (A estrela):** acrescenta uma estimativa da distância restante ao destino para explorar menos vértices. Muito usado em jogos e mapas.
- **Roteamento de redes:** protocolos como o OSPF aplicam Dijkstra para calcular rotas.
- **Todos os pares:** Floyd-Warshall (O(V³)) ou Dijkstra repetido a partir de cada vértice.
- **Pesos todos iguais:** a BFS é suficiente e mais simples.

## Armadilhas comuns

- **Pesos negativos escondidos**, como "descontos" ou "bônus" modelados como custo negativo.
- **Marcar o vértice como definitivo cedo demais** (ao descobrir em vez de ao escolher o mínimo).
- **Usar `Infinity + peso` sem cuidado.** Funciona em JavaScript (continua sendo `Infinity`), mas em linguagens com inteiros pode estourar. Use um valor grande seguro ou verifique antes.
- **Esquecer vértices inalcançáveis.** Eles continuam com distância infinita: trate esse caso na resposta.
- **Heap sem suporte a "diminuir a chave".** Implementações comuns inserem uma nova entrada a cada relaxamento e ignoram entradas antigas ao extrair.

## Resumo

- Dijkstra calcula o caminho de menor custo de uma origem a todos os vértices em grafos com pesos **não negativos**.
- A cada passo fixa o vértice pendente de menor distância e relaxa suas arestas.
- Com heap binário custa O((V + E) log V).
- Falha com pesos negativos. Nesse caso, use Bellman-Ford.
- BFS resolve o caso em que todos os pesos são iguais.

## Exercícios

```quiz
type: short
question: "No grafo do exemplo, qual a menor distância de A até H? (um número)"
accept: [15, quinze]
explanation: "O caminho A, C, B, D, E, G, H custa 2 + 1 + 5 + 2 + 3 + 2 = 15. Ele tem mais arestas que A, C, E, G, H, mas esse custa 17."
```

```quiz
type: boolean
question: "O algoritmo de Dijkstra continua correto em grafos com arestas de peso negativo, desde que não existam ciclos negativos."
answer: false
explanation: "A prova de que a menor distância provisória é definitiva exige pesos não negativos. Com pesos negativos o algoritmo pode fixar um vértice cedo demais. Use Bellman-Ford."
```

```quiz
type: choice
question: "Qual a complexidade do Dijkstra com um heap binário como fila de prioridade?"
options: ["O(V + E)", "O((V + E) log V)", "O(V²) sempre", "O(2^V)"]
answer: 1
explanation: "Cada extração do mínimo e cada relaxamento bem-sucedido custa O(log V) no heap. O total é O((V + E) log V)."
```

```quiz
type: choice
question: "Se todas as arestas têm o mesmo peso, qual algoritmo é suficiente e mais simples para o caminho mínimo?"
options: ["Bellman-Ford", "Floyd-Warshall", "BFS", "DFS"]
answer: 2
explanation: "Com pesos iguais, o caminho de menor custo é o de menos arestas, e é exatamente o que a BFS encontra."
```
