---
title: Tries
order: 7
level: intermediario
summary: "A árvore de prefixos: como guardar palavras letra a letra para buscar e autocompletar em tempo proporcional ao tamanho da palavra, e o que isso custa em memória."
tags: [trie, prefixos, autocompletar, strings]
---

## O que é uma trie

Uma **trie** (também chamada de **árvore de prefixos**) é uma árvore usada para guardar um conjunto de **textos**, em que cada nível corresponde a **uma posição do texto** e cada aresta, a **um caractere**. Os textos que começam igual compartilham o mesmo caminho a partir da raiz. Para saber se uma palavra está guardada, basta seguir, letra a letra, as arestas correspondentes.

Ela existe para tornar rápidas as perguntas sobre **prefixos**: "existe alguma palavra que comece com `ca`?", "quais palavras começam com `car`?". Em uma hash table, essas perguntas obrigariam a olhar todas as palavras. O nome vem de *retrieval* (recuperação) e foi proposto por René de la Briandais, em 1959, e por Edward Fredkin, em 1960, que sugeriu pronunciar como "tree". Muita gente diz "try" para diferenciar de *tree* (árvore).

**Antes de ler:** a lição "Árvores: BST e balanceamento" (conceito de nó, raiz, filho e folha) e a lição "Hash tables" (para a comparação e o uso de mapas dentro dos nós).

## O problema

Um campo de busca que sugere palavras enquanto você digita precisa, a cada tecla, listar as palavras que começam com o texto digitado. Com um dicionário de 500 mil palavras:

- **Lista ou array desordenado:** comparar o prefixo com todas as palavras, O(n · m).
- **Array ordenado + busca binária:** acha o início do intervalo em O(m log n), mas inserir palavras novas custa O(n).
- **Hash table:** busca exata em O(m), mas não sabe listar por prefixo.

A trie faz a busca de prefixo em tempo proporcional ao **tamanho do prefixo**, independentemente de quantas palavras estejam guardadas.

## Modelo mental

Cada palavra é um caminho da raiz até um nó marcado como **fim de palavra**. Palavras com o mesmo começo dividem o início do caminho.

```mermaid
flowchart TD
  R["(raiz)"] -->|"c"| C["c"]
  C -->|"a"| CA["ca"]
  CA -->|"r"| CAR["car (fim)"]
  CA -->|"t"| CAT["cat (fim)"]
  CAR -->|"d"| CARD["card (fim)"]
  CAR -->|"e"| CARE["care (fim)"]
  R -->|"d"| D["d"]
  D -->|"o"| DO["do (fim)"]
  DO -->|"g"| DOG["dog (fim)"]
```

Esta trie guarda `car`, `card`, `care`, `cat`, `do` e `dog`. Note que `car` é ao mesmo tempo uma palavra **e** o prefixo de outras: por isso cada nó precisa de uma marca de fim de palavra, que não pode ser deduzida de ele ser ou não folha.

## Como funciona

Cada nó tem um **mapa de caracteres para filhos** e a marca `fim`.

```ts
class NoTrie {
  filhos = new Map<string, NoTrie>()
  fim = false
}

class Trie {
  private raiz = new NoTrie()

  inserir(palavra: string): void {
    let no = this.raiz
    for (const letra of palavra) {
      let proximo = no.filhos.get(letra)
      if (!proximo) {
        proximo = new NoTrie()
        no.filhos.set(letra, proximo)
      }
      no = proximo
    }
    no.fim = true
  }

  private descer(texto: string): NoTrie | undefined {
    let no: NoTrie | undefined = this.raiz
    for (const letra of texto) {
      no = no.filhos.get(letra)
      if (!no) return undefined
    }
    return no
  }

  contem(palavra: string): boolean {
    return this.descer(palavra)?.fim === true
  }

  temPrefixo(prefixo: string): boolean {
    return this.descer(prefixo) !== undefined
  }

  /** Todas as palavras que começam com o prefixo. */
  comPrefixo(prefixo: string): string[] {
    const inicio = this.descer(prefixo)
    const resultado: string[] = []
    if (!inicio) return resultado

    const visitar = (no: NoTrie, texto: string): void => {
      if (no.fim) resultado.push(texto)
      for (const [letra, filho] of no.filhos) visitar(filho, texto + letra)
    }
    visitar(inicio, prefixo)
    return resultado
  }
}
```

**Por que funciona?** Cada nó representa exatamente um prefixo: o texto formado pelas letras do caminho da raiz até ele. Seguir as arestas das letras de `ca` leva ao nó do prefixo `ca`, e **tudo** que está abaixo desse nó é uma palavra que começa com `ca`. Por isso, para listar por prefixo, basta descer até o nó do prefixo e percorrer a subárvore.

### Complexidade

Seja `m` o tamanho da palavra ou do prefixo.

| Operação | Custo |
|---|---|
| Inserir | O(m) |
| Buscar palavra | O(m) |
| Verificar prefixo | O(m) |
| Listar as `k` palavras com um prefixo | O(m + tamanho total das respostas) |

O custo **não depende do número de palavras `n`** guardadas. Com um milhão de palavras, achar `car` ainda custa 3 passos.

### Remoção

Para remover uma palavra: desça até o seu nó, desmarque `fim` e, voltando pelo caminho, apague os nós que ficaram sem filhos e sem marca de fim. Se a palavra é prefixo de outra (como `car` em `card`), só se desmarca o `fim`; os nós continuam, porque `card` ainda os usa.

## O custo: memória

A trie troca memória por velocidade. No pior caso, cada letra de cada palavra vira um nó novo (quando as palavras não compartilham prefixos), e cada nó guarda um mapa. Para alfabetos grandes (Unicode), um array de 65 mil ponteiros por nó seria inviável, daí o uso de `Map` ou de listas de filhos.

Há otimizações que reduzem esse custo:

- **Trie comprimida (árvore radix ou *patricia*):** funde cadeias de nós com um único filho em uma única aresta rotulada com um trecho de texto (por exemplo, `ard` em vez de `a → r → d`). É a base de tabelas de roteamento de IP e de vários índices de bancos de dados.
- **Autômato acíclico (DAWG):** compartilha também os **sufixos** iguais entre palavras.
- **Representação com array fixo:** para alfabetos pequenos (26 letras minúsculas, ou 2 bits em tabelas de roteamento), um array de tamanho fixo por nó é mais rápido que um mapa.

## Exemplo prático: autocompletar

Para sugerir até 5 palavras enquanto o usuário digita, a cada tecla chama-se `comPrefixo` com o texto atual e limita-se o resultado. Para ordenar as sugestões por popularidade, cada nó de fim de palavra guarda a frequência, e a busca coleta os candidatos e escolhe os mais frequentes com um heap (lição "Heaps e filas de prioridade").

Outros usos:

- **Verificadores ortográficos e dicionários de palavras cruzadas.**
- **Roteamento de IP:** a busca pelo **prefixo mais longo** em tabelas de roteamento usa tries de bits.
- **Correção por prefixo comum:** achar nomes de arquivos ou comandos, como no *tab completion* de terminais.

## Armadilhas comuns

- **Esquecer a marca de fim de palavra.** Sem ela, `car` seria indistinguível do prefixo de `card`, e `contem('ca')` devolveria verdadeiro.
- **Ignorar maiúsculas, acentos e normalização Unicode.** `é` pode ser um caractere ou dois (`e` + acento). Normalize o texto (por exemplo, `normalize('NFC')` e minúsculas) antes de inserir e buscar.
- **Gastar memória sem necessidade.** Para poucas palavras ou buscas exatas, uma hash table ou um `Set` é mais simples e menor. A trie compensa quando há muitas palavras com prefixos comuns e consultas por prefixo.
- **Recursão profunda em palavras muito longas.** Um percurso recursivo em uma palavra de 100 mil caracteres pode estourar a pilha; use uma pilha explícita.
- **Listar todos os resultados sem limite.** Um prefixo curto pode corresponder a milhões de palavras. Limite a quantidade ou a profundidade.

## Resumo

- Uma **trie** guarda textos em uma árvore em que cada aresta é um caractere e cada nó, um prefixo; palavras com o mesmo começo compartilham o caminho.
- Inserir, buscar e testar prefixos custam **O(m)**, com `m` o tamanho do texto, **independentemente do número de palavras**.
- Cada nó precisa de uma marca de **fim de palavra**.
- O preço é a **memória**; árvores radix e DAWGs reduzem esse custo.
- É a estrutura ideal para **autocompletar**, dicionários e roteamento por prefixo.

## Exercícios

```quiz
type: choice
question: "Uma trie guarda as palavras car, card e cat. Quantos nós (sem contar a raiz) ela tem?"
options: ["3", "4", "5", "9"]
answer: 2
explanation: "Os caminhos compartilham o prefixo: c, ca, car, card e cat. São 5 nós. Sem compartilhamento seriam 3 + 4 + 3 = 10."
```

```quiz
type: boolean
question: "O custo de buscar uma palavra de 5 letras em uma trie cresce quando o número de palavras guardadas passa de mil para um milhão."
answer: false
explanation: "A busca desce uma aresta por letra, então custa O(m) com m = 5, qualquer que seja a quantidade de palavras. A diferença aparece na memória, não no tempo."
```

```quiz
type: short
question: "Quantos passos (arestas percorridas) são necessários para decidir se existe alguma palavra com o prefixo 'auto' em uma trie? (um número)"
accept: [4]
explanation: "Desce-se uma aresta por letra do prefixo: a, u, t, o, ou seja, 4 passos. Se todos existirem, há palavras com esse prefixo."
```

```quiz
type: choice
question: "Por que cada nó da trie precisa de uma marca de fim de palavra?"
options: ["Para economizar memória", "Porque uma palavra pode ser prefixo de outra, como car em card", "Para ordenar as palavras", "Porque os nós folha não têm filhos"]
answer: 1
explanation: "Se car e card estão guardadas, o nó de car tem filhos, então não dá para saber se é palavra só pela estrutura. A marca de fim resolve a ambiguidade."
```

```quiz
type: choice
question: "Qual é a principal desvantagem de uma trie em comparação com uma hash table para guardar um conjunto de palavras?"
options: ["Busca mais lenta que O(m)", "Não permite buscar por prefixo", "Maior consumo de memória", "Só funciona com números"]
answer: 2
explanation: "A trie gasta um nó por letra no pior caso, com um mapa de filhos em cada um. Em troca, suporta buscas por prefixo, que a hash table não faz."
```
