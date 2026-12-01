---
title: "Grafos: representações"
order: 8
level: intermediario
summary: "O que é um grafo, como guardá-lo com matriz de adjacência ou lista de adjacência, e como escolher a representação conforme a densidade do grafo e as operações do algoritmo."
tags: [grafos, matriz de adjacência, lista de adjacência, densidade]
---

## O que é um grafo

Um **grafo** é uma estrutura que representa **relações entre coisas**. Ele tem dois ingredientes: **vértices** (também chamados de nós), que são as coisas, e **arestas**, que são as ligações entre pares de vértices. Em um mapa rodoviário, as cidades são vértices e as estradas são arestas. Em uma rede social, as pessoas são vértices e as amizades são arestas.

Grafos existem porque muitos problemas reais são, no fundo, "quem se liga a quem": rotas, dependências entre tarefas, páginas da web que apontam umas para as outras, redes de computadores. A teoria dos grafos nasceu em 1736, quando Leonhard Euler resolveu o problema das sete pontes de Königsberg ao tratar as margens e ilhas como vértices e as pontes como arestas.

Esta lição trata de **como guardar** um grafo na memória, o que determina o custo de cada algoritmo que o usa. Os algoritmos em si (BFS, DFS, Dijkstra) estão na trilha Algoritmos.

**Antes de ler:** as lições "Arrays e memória contígua" e "Listas ligadas", as classes O(1), O(n) e O(n²) de Big O. A lição "Hash tables" ajuda na parte final.

## O problema

Para um algoritmo percorrer um grafo, ele precisa responder a duas perguntas o tempo todo:

1. **Quais são os vizinhos do vértice `v`?** (a pergunta de quase todo percurso)
2. **Existe uma aresta entre `u` e `v`?** (a pergunta de quem verifica uma ligação específica)

Uma representação ruim torna uma delas lenta e gasta memória à toa. As duas representações clássicas respondem a essas perguntas com custos opostos.

## Vocabulário essencial

| Termo | Significado |
|---|---|
| **Grafo não dirigido** | As arestas não têm sentido: a aresta `A–B` vale nos dois sentidos (amizade mútua) |
| **Grafo dirigido** (*digraph*) | Cada aresta tem uma direção: `A → B` não implica `B → A` (seguir alguém em uma rede) |
| **Grafo ponderado** | Cada aresta tem um **peso** (distância, custo, tempo) |
| **Vizinhos** | Vértices ligados a `v` por uma aresta |
| **Grau** | Número de arestas que tocam o vértice (em dirigido: grau de entrada e de saída) |
| **Caminho** | Sequência de vértices ligados por arestas |
| **Ciclo** | Caminho que volta ao vértice de partida |
| **Grafo esparso** | Poucas arestas em comparação com o máximo possível (E muito menor que V²) |
| **Grafo denso** | Muitas arestas, perto do máximo possível |

Notação: `V` é o número de vértices e `E`, o de arestas. Em um grafo simples não dirigido, `E` vai de 0 até `V(V − 1)/2`; em um dirigido, até `V(V − 1)`. Ou seja, `E` pode ser da ordem de `V²`.

## Modelo mental

Vamos usar este grafo não dirigido com 5 vértices (0 a 4) e 5 arestas:

```mermaid
flowchart LR
  A["0"] --- B["1"]
  A --- C["2"]
  B --- C
  C --- D["3"]
  D --- E["4"]
```

Há duas formas de anotar "quem se liga a quem".

## Como funciona

### Matriz de adjacência

Uma tabela `V × V`. A célula `[u][v]` vale 1 (ou o peso da aresta) se há aresta de `u` para `v`, e 0 caso contrário.

|   | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| **0** | 0 | 1 | 1 | 0 | 0 |
| **1** | 1 | 0 | 1 | 0 | 0 |
| **2** | 1 | 1 | 0 | 1 | 0 |
| **3** | 0 | 0 | 1 | 0 | 1 |
| **4** | 0 | 0 | 0 | 1 | 0 |

Em grafos não dirigidos a matriz é **simétrica** (`[u][v] = [v][u]`).

```ts
class GrafoMatriz {
  private m: number[][]

  constructor(private n: number) {
    this.m = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  }

  adicionarAresta(u: number, v: number, peso = 1): void {
    this.m[u][v] = peso
    this.m[v][u] = peso // remova esta linha em grafo dirigido
  }

  temAresta(u: number, v: number): boolean {
    return this.m[u][v] !== 0 // O(1)
  }

  vizinhos(u: number): number[] {
    return this.m[u].flatMap((peso, v) => (peso !== 0 ? [v] : [])) // O(V)
  }
}
```

- **Espaço:** O(V²), mesmo que quase não haja arestas.
- **Existe aresta `u–v`?** **O(1)**.
- **Listar vizinhos de `u`:** **O(V)**, é preciso varrer a linha inteira.
- **Percorrer todo o grafo (BFS/DFS):** O(V²).

### Lista de adjacência

Um array de tamanho `V` em que a posição `u` guarda a **lista dos vizinhos** de `u`.

```
0: [1, 2]
1: [0, 2]
2: [0, 1, 3]
3: [2, 4]
4: [3]
```

```ts
class GrafoLista {
  private adj: { para: number; peso: number }[][]

  constructor(n: number) {
    this.adj = Array.from({ length: n }, () => [])
  }

  adicionarAresta(u: number, v: number, peso = 1): void {
    this.adj[u].push({ para: v, peso })
    this.adj[v].push({ para: u, peso }) // remova em grafo dirigido
  }

  vizinhos(u: number): readonly { para: number; peso: number }[] {
    return this.adj[u] // O(1) para obter; O(grau) para percorrer
  }

  temAresta(u: number, v: number): boolean {
    return this.adj[u].some((a) => a.para === v) // O(grau)
  }
}
```

- **Espaço:** O(V + E). Cada aresta é guardada uma vez (dirigido) ou duas (não dirigido).
- **Listar vizinhos de `u`:** **O(grau de u)**, só o que existe.
- **Existe aresta `u–v`?** O(grau de u) com lista; pode ser O(1) em média se cada lista for um `Set`.
- **Percorrer todo o grafo (BFS/DFS):** **O(V + E)**.

**Por que a lista vence em grafos esparsos?** Para percorrer o grafo, um algoritmo precisa passar por cada vértice e por cada aresta uma vez. Com lista, o trabalho é proporcional ao que existe (V + E). Com matriz, ele precisa olhar V² células, a maioria zeros, mesmo que haja poucas arestas.

### Comparação

| | Matriz de adjacência | Lista de adjacência |
|---|---|---|
| Espaço | O(V²) | O(V + E) |
| Existe aresta u–v? | O(1) | O(grau) (ou O(1) com `Set`) |
| Vizinhos de u | O(V) | O(grau de u) |
| Adicionar aresta | O(1) | O(1) |
| Remover aresta | O(1) | O(grau) |
| Adicionar vértice | O(V²) (recria a matriz) | O(1) |
| BFS / DFS completo | O(V²) | O(V + E) |
| Melhor para | Grafos densos; consulta de aresta frequente | Grafos esparsos; percursos |

Um exemplo numérico mostra a diferença. Uma rede social com 1 milhão de pessoas e média de 200 amigos: a lista guarda cerca de 200 milhões de entradas; a matriz precisaria de 10¹² células, ou cerca de **125 GB** mesmo com 1 bit por célula, quase tudo desperdiçado.

## Outras representações

- **Lista de arestas:** uma lista simples de pares `(u, v, peso)`. É a mais compacta (O(E)) e ideal para algoritmos que ordenam as arestas, como o de Kruskal para árvore geradora mínima. Mas achar os vizinhos de um vértice exige varrer tudo.
- **Matriz de incidência:** relaciona vértices e arestas; rara na prática.
- **Lista de adjacência com `Map`:** quando os vértices não são inteiros de 0 a V − 1 (nomes de cidades, ids de usuário), use `Map<Id, Id[]>` em vez de um array.
- **Matriz esparsa (CSR):** guarda só as células não nulas em arrays compactos; muito usada em computação científica e em grafos enormes.

## Exemplo prático: grafo de dependências

Um sistema de build tem pacotes que dependem de outros. Cada pacote é um vértice e cada dependência é uma aresta dirigida de quem depende para o que é dependência. Como o número de dependências por pacote é pequeno diante do total de pacotes, o grafo é **esparso**, e a lista de adjacência é a escolha natural:

```ts
const dependencias = new Map<string, string[]>([
  ['app', ['ui', 'api']],
  ['ui', ['utils']],
  ['api', ['utils', 'db']],
  ['utils', []],
  ['db', []],
])
```

A **ordenação topológica** desse grafo (que respeita "construa as dependências antes") dá a ordem de compilação, e a detecção de **ciclos** acusa dependências circulares.

## Armadilhas comuns

- **Usar matriz em grafo grande e esparso.** O espaço O(V²) esgota a memória muito antes do esperado.
- **Esquecer de duplicar a aresta em grafos não dirigidos.** Na lista, é preciso registrar `u → v` e `v → u`; senão, o percurso só funciona em um sentido.
- **Aresta duplicada ou laço (*self-loop*) não previsto.** Decida se o grafo permite arestas repetidas ou de um vértice para ele mesmo, e valide na inserção.
- **Percorrer sem marcar os visitados.** Em grafos com ciclos, um percurso que não registra o que já visitou entra em laço infinito.
- **Confundir V e E na análise.** Em um grafo denso, `E ≈ V²`, e "O(V + E)" equivale a O(V²); a vantagem da lista desaparece.
- **Pesos negativos.** Algumas representações os aceitam sem problema, mas vários algoritmos (como o de Dijkstra) não.

## Resumo

- Um grafo tem **vértices** e **arestas**, que podem ser dirigidas e ponderadas.
- **Matriz de adjacência:** O(V²) de espaço, consulta de aresta em O(1), vizinhos em O(V); boa para grafos **densos**.
- **Lista de adjacência:** O(V + E) de espaço, vizinhos em O(grau), percurso em O(V + E); a melhor escolha na maioria dos casos, que são **esparsos**.
- A **lista de arestas** serve a algoritmos que ordenam arestas.
- Escolha a representação pela **densidade** do grafo e pelas **operações** que o algoritmo mais usa.

## Exercícios

```quiz
type: choice
question: "Um grafo não dirigido tem 6 vértices. Qual é o número máximo de arestas, se não houver arestas repetidas nem laços?"
options: ["6", "12", "15", "36"]
answer: 2
explanation: "O máximo é V(V − 1)/2 = 6 · 5 / 2 = 15, o número de pares distintos de vértices."
```

```quiz
type: boolean
question: "Em um grafo esparso e muito grande, a lista de adjacência usa bem menos memória que a matriz de adjacência."
answer: true
explanation: "A lista gasta O(V + E), proporcional ao que existe. A matriz gasta O(V²), mesmo quando quase todas as células são zero."
```

```quiz
type: short
question: "Qual o custo de verificar se existe aresta entre u e v em uma matriz de adjacência? (responda com a notação, por exemplo O(n))"
accept: ["O(1)", "O1"]
explanation: "Basta ler a célula [u][v]: um acesso por índice, O(1). É o ponto forte da matriz."
```

```quiz
type: choice
question: "Qual representação é mais adequada para fazer uma BFS em um grafo com 1 milhão de vértices e 5 milhões de arestas?"
options: ["Matriz de adjacência", "Lista de adjacência", "Uma única lista de vértices sem arestas", "Uma tabela com 1 milhão de colunas por 1 milhão de linhas"]
answer: 1
explanation: "O grafo é esparso (5 milhões de arestas contra até cerca de 10¹² possíveis). A lista permite a BFS em O(V + E) e usa memória proporcional a isso; a matriz exigiria 10¹² células."
```

```quiz
type: choice
question: "Em um grafo não dirigido representado por lista de adjacência, ao adicionar a aresta entre u e v, o que deve ser feito?"
options: ["Colocar v na lista de u apenas", "Colocar v na lista de u e u na lista de v", "Colocar u e v na mesma lista", "Nada: a lista infere a aresta"]
answer: 1
explanation: "Em um grafo não dirigido a ligação vale nos dois sentidos. Cada vértice precisa listar o outro como vizinho, senão um percurso a partir de v não chegaria a u."
```
