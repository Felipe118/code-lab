---
title: "Grafos: busca em largura e em profundidade"
order: 7
level: intermediario
summary: "Como representar grafos e percorrê-los com BFS e DFS, o que cada um garante e quando usar um ou outro."
tags: [grafos, BFS, DFS, percurso, fila, pilha]
---

## O que é um grafo, e o que são busca em largura e em profundidade

Um **grafo** é uma estrutura que representa **relações entre coisas**. Ele é formado por **vértices** (ou nós), que são os itens, e **arestas**, que são as ligações entre dois vértices. Pessoas e amizades, cidades e estradas, páginas e links: tudo isso são grafos. Quando as arestas têm um custo (distância, tempo, preço), dizemos que o grafo tem **pesos**.

**Percorrer** um grafo é visitar seus vértices seguindo as arestas. A **busca em largura** (BFS, do inglês *breadth-first search*) visita primeiro tudo que está a um passo do início, depois a dois passos, e assim por diante, em camadas. A **busca em profundidade** (DFS, *depth-first search*) segue um caminho o mais fundo possível e só volta quando não há mais saída, como explorar um labirinto. A exploração de labirintos com um fio ou giz, que inspira a DFS, é descrita desde o século XIX.

A diferença entre as duas está na estrutura que decide quem visitar em seguida: uma **fila** atende quem chegou primeiro (primeiro a entrar, primeiro a sair), e uma **pilha** atende quem chegou por último (último a entrar, primeiro a sair). A BFS usa uma fila e a DFS usa uma pilha.

**Antes de ler:** o que é um array e uma função recursiva. Fila e pilha foram explicadas acima, e é só isso que se precisa delas aqui.

## O problema

Muitos dados são **relações**: pessoas e amizades, páginas e links, cidades e estradas, tarefas e dependências. Um **grafo** modela isso com **vértices** (os itens) e **arestas** (as ligações). Perguntas típicas: dá para chegar de A até B? Qual o caminho com menos passos? Quais itens estão conectados entre si?

Para respondê-las, precisamos **percorrer** o grafo sem andar em círculos. Os dois percursos básicos, busca em largura (BFS) e busca em profundidade (DFS), diferem em **qual vértice visitar em seguida**.

## Representação

A forma mais comum é a **lista de adjacência**: para cada vértice, a lista dos seus vizinhos.

```ts
type Grafo = Map<string, string[]>

const grafo: Grafo = new Map([
  ['A', ['B', 'C']],
  ['B', ['A', 'D']],
  ['C', ['A', 'D']],
  ['D', ['B', 'C']],
])
```

Com `V` vértices e `E` arestas, a lista usa **O(V + E)** de memória e percorrer os vizinhos de um vértice custa o tamanho da sua lista. A alternativa, a **matriz de adjacência** (`V × V`), usa O(V²) e só compensa em grafos **densos** (com muitas arestas, perto do máximo possível, V²) ou quando se testa "existe a aresta (u, v)?" o tempo todo.

Nos exemplos abaixo usamos este grafo de 8 vértices (as arestas têm peso, que só importa na lição de Dijkstra):

```mermaid
graph LR
  A --- B
  A --- C
  B --- C
  B --- D
  C --- D
  C --- E
  D --- E
  D --- F
  E --- G
  F --- G
  F --- H
  G --- H
```

## BFS: camada por camada

**Modelo mental:** jogue uma pedra na água. A onda alcança primeiro tudo a 1 passo, depois a 2 passos, depois a 3. A BFS visita os vértices **em ordem de distância** (em número de arestas) a partir do início. Para isso usa uma **fila**: quem foi descoberto primeiro é processado primeiro.

```ts
function bfs(grafo: Grafo, inicio: string): string[] {
  const visitados = new Set([inicio]) // marca ao descobrir, não ao processar
  const fila = [inicio]
  const ordem: string[] = []

  for (let i = 0; i < fila.length; i++) {
    // índice em vez de shift(): remover da frente de um array é O(n)
    const u = fila[i]
    ordem.push(u)
    for (const v of grafo.get(u) ?? []) {
      if (!visitados.has(v)) {
        visitados.add(v)
        fila.push(v)
      }
    }
  }
  return ordem
}
```

**Propriedade principal:** em um grafo **sem pesos**, a BFS encontra o caminho com o **menor número de arestas** até qualquer vértice. Guardando "quem descobriu quem" (o pai), reconstrói-se esse caminho.

## DFS: ir o mais fundo possível

**Modelo mental:** explorar um labirinto com um fio na mão. Siga por um corredor até o fim; quando não houver saída nova, **volte** até a última bifurcação com opções que ainda não tentou. A DFS usa uma **pilha**, que na versão recursiva é a própria pilha de chamadas.

```ts
function dfs(grafo: Grafo, inicio: string): string[] {
  const visitados = new Set<string>()
  const ordem: string[] = []

  function visitar(u: string): void {
    visitados.add(u)
    ordem.push(u)
    for (const v of grafo.get(u) ?? []) {
      if (!visitados.has(v)) visitar(v)
    }
  }

  visitar(inicio)
  return ordem
}
```

A DFS **não** garante caminhos mínimos, mas serve para outras coisas: achar **componentes conectados** (grupos de vértices que conseguem alcançar uns aos outros), detectar **ciclos** (caminhos que voltam ao ponto de partida) e fazer **ordenação topológica** (colocar tarefas em uma ordem em que cada uma aparece depois daquelas de que depende) e explorar todas as possibilidades (é a base do backtracking).

## Passo a passo no grafo de exemplo

**BFS a partir de A.** A fila começa com `[A]`. Tira A e descobre seus vizinhos B e C, que entram na fila (`[B, C]`). Tira B: seus vizinhos A e C já foram vistos, mas D é novo e entra (`[C, D]`). Tira C: D já foi visto, E é novo (`[D, E]`). Tira D: E já foi visto, F é novo (`[E, F]`). Tira E: G é novo (`[F, G]`). Tira F: G já foi visto, H é novo (`[G, H]`). Tira G e depois H, e a fila esvazia. A ordem de visita é A, B, C, D, E, F, G, H. Registrando quem descobriu quem, H foi descoberto por F, que foi descoberto por D, depois por B e por A. O caminho A, B, D, F, H tem **4 arestas**, o menor número possível até H.

**DFS a partir de A.** Entra em A e vai ao primeiro vizinho novo, B. De B vai a C (A já foi visto). De C vai a D (A e B já foram vistos). De D vai a E. De E vai a G. De G vai a F (E já foi visto). De F vai a H. Em H não há vizinho novo, então a recursão **volta**: H termina, depois F, G, E, D, C, B e A. A ordem de visita é A, B, C, D, E, G, F, H. Repare que a DFS chegou a H por um caminho de 7 arestas, contra as 4 da BFS: ela não se preocupa com o caminho mais curto, só com explorar tudo.

## Veja os dois em ação

Comece pela BFS a partir de `A`, depois troque para DFS e compare a ordem de visita e a estrutura de apoio (fila contra pilha). Nos dois, os vizinhos são considerados em ordem alfabética.

```embed
name: algoritmos/GraphTraversalViz
props: { algorithm: bfs, start: A }
```

A partir de `A`, a BFS visita `A, B, C, D, E, F, G, H`: primeiro os vizinhos de `A` (`B`, `C`), depois os de `B` e `C`, e assim por diante. A DFS visita `A, B, C, D, E, G, F, H`: de `A` vai a `B`, de `B` a `C` (que ainda é novo), de `C` a `D`, e continua descendo por `E` e `G` antes de voltar para `F` e `H`.

## Custo

Cada vértice entra uma vez na fila (ou na pilha) e cada aresta é examinada uma vez (duas, em grafo não direcionado). O tempo é **O(V + E)** nos dois algoritmos, com lista de adjacência. A memória extra é O(V) para o conjunto de visitados e a fila ou pilha.

## BFS ou DFS?

| Situação | Escolha |
|---|---|
| Menor número de passos em grafo sem pesos | BFS |
| Vértices mais próximos da origem primeiro | BFS |
| Detectar ciclos, ordenação topológica, componentes | DFS |
| Explorar todas as possibilidades (backtracking) | DFS |
| Grafo muito largo (a fila fica enorme) | DFS usa menos memória |
| Grafo muito profundo (a recursão estoura) | BFS, ou DFS com pilha explícita |

## Armadilhas comuns

- **Esquecer o conjunto de visitados.** Em um grafo com ciclos, o percurso nunca termina.
- **Marcar como visitado só ao processar** (na BFS). O mesmo vértice entra várias vezes na fila. Marque ao descobrir.
- **Usar `shift()` como fila em arrays grandes.** Remover do início é O(n). Use um índice de leitura, como acima, ou uma estrutura de fila própria.
- **DFS recursiva em grafos profundos.** Uma cadeia de 100.000 vértices estoura a pilha. Use uma pilha explícita.
- **Grafos desconexos.** Um único percurso só alcança o componente do vértice inicial. Para cobrir tudo, repita a partir dos vértices não visitados.
- **Assumir que BFS acha o caminho de menor custo em grafos com pesos.** Ela minimiza o número de arestas, não a soma dos pesos. Para isso, veja a próxima lição.

## Resumo

- Um grafo é um conjunto de vértices ligados por arestas. A lista de adjacência é a representação padrão.
- BFS usa uma fila e visita por camadas. Em grafos sem pesos acha o caminho com menos arestas.
- DFS vai fundo e volta, usando a pilha (de chamadas ou explícita). Serve para ciclos, componentes e ordenação topológica.
- Ambos custam O(V + E) e precisam de um conjunto de visitados.

## Exercícios

```quiz
type: choice
question: "Qual estrutura de dados a busca em largura (BFS) usa para decidir o próximo vértice?"
options: ["Pilha", "Fila", "Heap", "Tabela hash"]
answer: 1
explanation: "A fila processa os vértices na ordem em que foram descobertos, o que produz a visita por camadas de distância."
```

```quiz
type: boolean
question: "Em um grafo sem pesos, a BFS encontra o caminho com o menor número de arestas entre a origem e qualquer vértice alcançável."
answer: true
explanation: "Como a BFS visita por camadas, a primeira vez que alcança um vértice é pelo caminho mais curto em número de arestas."
```

```quiz
type: short
question: "Com lista de adjacência, qual a complexidade de tempo da BFS em função de V vértices e E arestas? (formato O(...))"
accept: ["O(V+E)", "O(V + E)", "V+E", "V + E"]
explanation: "Cada vértice entra na fila uma vez e cada aresta é examinada uma ou duas vezes, o que soma V + E."
```

```quiz
type: choice
question: "Qual o risco de uma DFS recursiva em um grafo com uma cadeia de 100.000 vértices?"
options: ["Visitar vértices repetidos", "Estouro da pilha de chamadas", "Ordem de visita aleatória", "Nenhum, a DFS é sempre segura"]
answer: 1
explanation: "Cada vértice da cadeia deixa uma chamada pendente na pilha. Com profundidade tão grande, a pilha estoura. A solução é usar uma pilha explícita em um laço."
```
