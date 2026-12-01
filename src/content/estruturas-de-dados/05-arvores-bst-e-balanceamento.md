---
title: "Árvores: BST e balanceamento"
order: 5
level: intermediario
summary: "Árvores binárias de busca, por que a ordem de inserção pode degenerá-las em lista, como rotações AVL mantêm a altura logarítmica e uma visão geral das árvores rubro-negras."
tags: [árvores, BST, AVL, rubro-negra, rotação, balanceamento]
---

## O que é uma árvore binária de busca

Uma **árvore** é uma estrutura de nós ligados de forma hierárquica: há um nó de partida, a **raiz**, e cada nó pode ter **filhos**, que por sua vez podem ter filhos. Nós sem filhos são **folhas**. Em uma **árvore binária**, cada nó tem no máximo dois filhos, o da **esquerda** e o da **direita**.

Uma **árvore binária de busca** (*binary search tree*, **BST**) acrescenta uma regra de ordem: para todo nó, as chaves da subárvore esquerda são **menores** que a chave do nó, e as da direita são **maiores**. Essa regra permite buscar, inserir e remover descartando metade das possibilidades a cada passo, como na busca binária, mas em uma estrutura que **cresce e encolhe** sem deslocar elementos.

A BST foi descrita de forma independente por vários pesquisadores na década de 1950. As versões que se balanceiam sozinhas vieram depois: a **árvore AVL**, publicada em 1962 pelos soviéticos Georgy Adelson-Velsky e Evgenii Landis (daí as iniciais), foi a primeira.

**Antes de ler:** a lição "Busca binária" da trilha Algoritmos, recursão e logaritmo (a lição "Classes de crescimento" de Big O).

## O problema

Um array ordenado permite busca em O(log n), mas inserir custa O(n), por causa do deslocamento. Uma lista ligada insere rápido, mas buscar custa O(n). Uma hash table é rápida, mas não mantém ordem.

Queremos uma estrutura em que **busca, inserção e remoção custem O(log n)** e as chaves permaneçam ordenadas, para responder também "qual o menor?", "qual o próximo maior?" e "quais estão entre a e b?". A BST balanceada faz isso.

## Modelo mental

```mermaid
flowchart TD
  A["50"] --> B["30"]
  A --> C["70"]
  B --> D["20"]
  B --> E["40"]
  C --> F["60"]
  C --> G["80"]
```

Em cada nó, uma comparação responde "esquerda ou direita?". Procurar o 60: 60 > 50, vai à direita; 60 < 70, vai à esquerda; achou. Foram 3 comparações em uma árvore de 7 nós. O **número máximo de comparações é a altura** da árvore, o número de níveis do caminho mais longo da raiz até uma folha.

Tudo depende, então, da **altura**:

- Árvore **equilibrada** com `n` nós: altura ≈ log₂ n. Para 1 milhão de nós, são cerca de 20 níveis.
- Árvore **degenerada** (cada nó só tem um filho): altura = n. Ela vira uma lista ligada, e as operações voltam a custar O(n).

## Como funciona

### Busca

Compare a chave procurada com a do nó atual. Se for igual, terminou. Se for menor, siga para a esquerda; se for maior, para a direita. Se chegar a um lugar vazio, a chave não existe. **Por que funciona?** A regra da BST garante que, se a chave existe, ela só pode estar do lado para o qual a comparação aponta.

```ts
interface No {
  chave: number
  esquerda: No | null
  direita: No | null
}

function buscar(raiz: No | null, chave: number): boolean {
  let atual = raiz
  while (atual) {
    if (chave === atual.chave) return true
    atual = chave < atual.chave ? atual.esquerda : atual.direita
  }
  return false
}
```

### Inserção

Faça a busca. Quando chegar a uma posição vazia, é ali que a chave nova entra, como folha. A inserção nunca move outros nós.

```ts
function inserir(no: No | null, chave: number): No {
  if (!no) return { chave, esquerda: null, direita: null }
  if (chave < no.chave) no.esquerda = inserir(no.esquerda, chave)
  else if (chave > no.chave) no.direita = inserir(no.direita, chave)
  return no // chave repetida: nada a fazer
}
```

### Remoção

Há três casos, conforme o número de filhos do nó removido:

1. **Folha:** basta removê-la.
2. **Um filho:** o filho ocupa o lugar do nó.
3. **Dois filhos:** troque a chave do nó pela do **sucessor** (a menor chave da subárvore direita, ou seja, o próximo valor na ordem) e remova o sucessor, que cai em um dos casos anteriores. Isso preserva a regra da BST, porque o sucessor é maior que tudo à esquerda e menor que o restante da direita.

### Percursos

Visitar todos os nós de uma árvore pode seguir três ordens, definidas por quando o nó atual é visitado em relação aos filhos:

- **Em ordem** (*in-order*): esquerda, nó, direita. Em uma BST, devolve as chaves **em ordem crescente**.
- **Pré-ordem:** nó, esquerda, direita. Serve para copiar a árvore.
- **Pós-ordem:** esquerda, direita, nó. Serve para liberar a árvore ou calcular alturas.

Há também o percurso **em largura**, nível por nível, que usa uma fila (veja a lição "Pilhas, filas e deques").

## O problema da altura: inserção ordenada

Se você inserir 1, 2, 3, 4, 5, 6, 7 em uma BST simples, cada chave é maior que todas as anteriores e vai sempre para a direita. O resultado é uma "árvore" de altura 7, uma lista ligada disfarçada. A mesma coleção inserida na ordem 4, 2, 6, 1, 3, 5, 7 gera uma árvore perfeita de altura 3.

Veja na visualização: ela começa com uma árvore equilibrada. Clique em **Limpar**, insira 1, 2, 3, 4, 5 em sequência e observe a altura crescer até igualar o número de nós.

```embed
name: estruturas-de-dados/BSTViz
```

## Árvores auto-balanceadas

A solução é a árvore corrigir a própria forma depois de cada inserção ou remoção. Para isso, usa-se uma operação local que mantém a ordem das chaves e muda a altura: a **rotação**.

### Rotação

Uma **rotação** reorganiza três ligações em torno de um nó, "girando" um filho para cima. A ordem em-ordem das chaves não muda, só a forma.

```mermaid
flowchart LR
  subgraph ANTES["Antes: desbalanceada à esquerda"]
    direction TB
    A3["3"] --> A2["2"]
    A2 --> A1["1"]
  end
  subgraph DEPOIS["Depois da rotação à direita em 3"]
    direction TB
    B2["2"] --> B1["1"]
    B2 --> B3["3"]
  end
  ANTES --> DEPOIS
```

```ts
// O filho esquerdo sobe; o nó atual vira filho direito dele.
function rotacaoDireita(no: No): No {
  const novaRaiz = no.esquerda
  if (!novaRaiz) return no
  no.esquerda = novaRaiz.direita // a subárvore do meio troca de pai
  novaRaiz.direita = no
  return novaRaiz
}
```

A rotação à esquerda é a imagem espelhada. Cada rotação mexe em um número fixo de ponteiros: **O(1)**.

### Árvore AVL

A AVL guarda em cada nó a sua **altura** e exige que, para todo nó, as alturas das subárvores esquerda e direita **difiram em no máximo 1**. A diferença `altura(esquerda) − altura(direita)` é o **fator de balanceamento**, e deve ficar entre −1 e 1.

Depois de uma inserção ou remoção, volta-se pelo caminho até a raiz; se algum nó chegou a fator ±2, aplica-se uma rotação:

| Caso | Situação | Correção |
|---|---|---|
| **Esquerda-esquerda** | Nó pesado à esquerda, filho esquerdo pesado à esquerda (ou equilibrado) | Rotação simples à direita |
| **Direita-direita** | Espelho do anterior | Rotação simples à esquerda |
| **Esquerda-direita** | Nó pesado à esquerda, mas o filho esquerdo pesado à direita | Rotação à esquerda no filho, depois à direita no nó |
| **Direita-esquerda** | Espelho do anterior | Rotação à direita no filho, depois à esquerda no nó |

Com essa regra, a altura de uma AVL com `n` nós nunca passa de cerca de **1,44 · log₂ n**. Busca, inserção e remoção custam O(log n) **no pior caso**, não só em média. Uma inserção exige no máximo uma rotação (simples ou dupla); uma remoção pode exigir uma por nível, até O(log n) rotações.

A visualização abaixo insere 1, 2, 3, 4, 5, 6, 7 com **Balancear (AVL)** ligado. Clique em **Reiniciar** e avance passo a passo: as rotações aparecem e a altura final é 3, em vez de 7. Desligue a opção para comparar.

```embed
name: estruturas-de-dados/BSTViz
props:
  keys: [1, 2, 3, 4, 5, 6, 7]
  balanced: true
```

### Árvore rubro-negra: visão geral

A **árvore rubro-negra** (*red-black tree*) é a outra balanceada mais usada. Cada nó tem uma cor, vermelho ou preto, e a árvore obedece regras como:

- a raiz é preta;
- um nó vermelho não pode ter filho vermelho;
- todo caminho da raiz até uma folha vazia tem o mesmo número de nós pretos.

Essas regras impedem que o caminho mais longo seja mais que o **dobro** do mais curto, o que dá altura de no máximo cerca de 2 · log₂(n + 1). A rubro-negra é um pouco menos equilibrada que a AVL, então a busca pode ser um pouco mais lenta, mas faz **menos rotações** em inserções e remoções. É por isso que aparece em bibliotecas padrão, como o `TreeMap` do Java e o `std::map` do C++ nas implementações mais comuns.

Em linhas gerais: **AVL** quando há muito mais buscas que alterações; **rubro-negra** quando há muitas alterações. Em bancos de dados e sistemas de arquivos, o que domina são as **B-trees**, que são árvores com muitos filhos por nó, pensadas para disco (veja a trilha Banco de Dados).

## Exemplo prático: um conjunto ordenado

Uma árvore balanceada é a base de mapas e conjuntos ordenados (`TreeMap`, `TreeSet`, `std::set`). Além de inserir e buscar em O(log n), eles permitem consultas que uma hash table não faz:

- menor e maior chave: descer sempre à esquerda ou à direita, O(log n);
- **sucessor** de uma chave (o próximo valor na ordem);
- **consulta de intervalo**: todas as chaves entre `a` e `b`, em O(log n + k), com `k` o número de resultados.

## Armadilhas comuns

- **Assumir que BST é O(log n).** É O(h), com h a altura. Sem balanceamento e com dados ordenados ou quase ordenados (logs com timestamp, ids sequenciais), vira O(n).
- **Esquecer o caso de remoção com dois filhos.** É o que mais gera bugs; lembre de substituir pelo sucessor (ou predecessor) e remover esse nó depois.
- **Chaves repetidas.** Defina a política: ignorar, contar ou guardar uma lista por chave. Colocar iguais "sempre à esquerda" quebra a invariante simples da BST.
- **Recursão profunda em árvore degenerada.** Funções recursivas em uma árvore de altura 100.000 podem estourar a pilha de chamadas.
- **Implementar a sua própria árvore balanceada em produção.** Use a da biblioteca padrão; AVL e rubro-negra têm muitos casos de borda.
- **Comparar apenas pela chave quando o critério muda.** A ordem usada para inserir precisa ser a mesma usada para buscar.

## Resumo

- Em uma **BST**, a esquerda tem chaves menores e a direita, maiores; busca, inserção e remoção custam **O(altura)**.
- Um percurso **em ordem** devolve as chaves ordenadas.
- Sem balanceamento, a altura pode chegar a `n` (inserções em ordem), e a árvore vira uma lista.
- **Rotações** (O(1)) mudam a forma da árvore sem alterar a ordem das chaves.
- **AVL** mantém a diferença de alturas em no máximo 1 (altura ≤ ~1,44 · log₂ n); **rubro-negra** usa cores e faz menos rotações.
- Árvores balanceadas oferecem O(log n) no pior caso e consultas ordenadas, que hash tables não oferecem.

## Exercícios

```quiz
type: choice
question: "Qual é a altura de uma BST simples depois de inserir 1, 2, 3, 4, 5 nessa ordem?"
options: ["3", "4", "5", "2"]
answer: 2
explanation: "Cada chave é maior que a anterior e vai para a direita, formando uma cadeia de 5 nós. A altura é igual ao número de nós, e as operações passam a custar O(n)."
```

```quiz
type: boolean
question: "Um percurso em ordem (esquerda, nó, direita) de uma BST visita as chaves em ordem crescente."
answer: true
explanation: "Pela regra da BST, tudo à esquerda é menor que o nó e tudo à direita é maior. Visitar a esquerda, o nó e a direita nessa sequência produz a ordem crescente."
```

```quiz
type: choice
question: "Ao remover um nó com dois filhos de uma BST, por qual chave ele costuma ser substituído?"
options: ["A raiz da árvore", "O sucessor (menor chave da subárvore direita)", "Uma folha qualquer", "O pai do nó"]
answer: 1
explanation: "O sucessor é maior que tudo na subárvore esquerda e menor que o restante da direita, então colocá-lo no lugar do nó removido preserva a regra da BST. Depois, remove-se o sucessor, que tem no máximo um filho."
```

```quiz
type: short
question: "Em uma árvore AVL, qual é o maior valor absoluto permitido para o fator de balanceamento de um nó? (um número)"
accept: [1]
explanation: "A AVL exige que as alturas das subárvores de cada nó difiram em no máximo 1. Com fator 2 ou -2, é necessária uma rotação."
```

```quiz
type: choice
question: "Qual é a vantagem de uma árvore rubro-negra em relação a uma AVL?"
options: ["Altura sempre menor", "Menos rotações em inserções e remoções", "Não precisa de comparações", "Mantém as chaves desordenadas"]
answer: 1
explanation: "A rubro-negra é menos rigidamente equilibrada que a AVL (a busca pode ser um pouco mais lenta), mas precisa de menos rotações para se manter válida. Por isso é comum em bibliotecas padrão."
```
