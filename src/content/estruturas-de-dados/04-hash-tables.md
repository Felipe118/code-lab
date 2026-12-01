---
title: Hash tables
order: 4
level: intermediario
summary: "Como uma função de hash transforma uma chave em um índice, por que as colisões são inevitáveis, como o encadeamento e o endereçamento aberto as resolvem e o que o fator de carga controla."
tags: [hash, dicionário, colisão, fator de carga, mapa]
---

## O que é uma hash table

Uma **hash table** (tabela de dispersão ou tabela hash) é uma estrutura que guarda pares **chave → valor** e permite inserir, buscar e remover por chave em tempo **O(1) em média**. É a estrutura por trás do `Map` e do objeto do JavaScript, do `dict` do Python, do `HashMap` do Java e de quase todo "dicionário" de linguagem moderna.

A ideia central é usar uma **função de hash**: uma função que recebe a chave (um texto, um número, um objeto) e devolve um número inteiro. Esse número, reduzido ao tamanho de um array, diz em qual posição a chave deve ficar. Em vez de procurar a chave, você **calcula onde ela está**. O termo *hash* vem do inglês "picar, misturar": a função mistura os dados da chave. A técnica foi descrita por Hans Peter Luhn, da IBM, em 1953.

**Antes de ler:** a lição "Arrays e memória contígua" (a tabela é um array por baixo), a lição "Listas ligadas" (usada nas colisões) e a noção de resto da divisão (`%`).

## O problema

Procurar um nome em uma agenda desordenada exige olhar um por um (O(n)). Com um array ordenado, a busca binária baixa para O(log n), mas inserir fica caro e a ordem precisa ser mantida.

Se as chaves fossem números pequenos, poderíamos usá-las direto como índice de um array: `agenda[4571]`. Mas chaves reais são textos, ids enormes ou objetos. A hash table generaliza o truque: **converte qualquer chave em um índice pequeno**.

## Modelo mental

Pense em um armário de arquivo com `m` gavetas numeradas. Para guardar uma ficha, você aplica uma regra fixa que transforma o nome em um número de gaveta (por exemplo, "soma das letras, resto da divisão por `m`"). Para achar a ficha depois, aplica a mesma regra e abre direto a gaveta certa.

```mermaid
flowchart LR
  K["chave: banana"] --> H["função de hash: 521203244"]
  H --> M["índice = hash mod 8 = 4"]
  M --> B["balde 4 do array"]
```

Os "baldes" (*buckets*) são as posições do array. Um balde guarda o que caiu nele.

## Como funciona

### 1. A função de hash

Uma boa função de hash tem quatro propriedades:

- **Determinística:** a mesma chave sempre gera o mesmo número.
- **Rápida:** é chamada em toda operação.
- **Uniforme:** espalha as chaves de forma equilibrada pelos baldes.
- **Sensível:** chaves parecidas ("a1" e "a2") não devem cair em baldes parecidos de modo sistemático.

Um exemplo simples para textos, o hash polinomial:

```ts
function hash(chave: string): number {
  let h = 7
  for (let i = 0; i < chave.length; i += 1) {
    h = (Math.imul(h, 31) + chave.charCodeAt(i)) >>> 0 // mantém 32 bits sem sinal
  }
  return h
}

const indice = hash('banana') % 8 // posição entre 0 e 7
```

Funções de hash comuns em produção (como SipHash, MurmurHash e xxHash) seguem o mesmo princípio, com mais mistura e proteção contra entradas maliciosas.

### 2. Colisões: duas chaves, o mesmo balde

Há muito mais chaves possíveis do que baldes. Pelo **princípio da casa dos pombos**, se você coloca mais objetos que gavetas, alguma gaveta recebe mais de um. Portanto **colisões são inevitáveis**, e o que diferencia as implementações é como tratá-las.

**Encadeamento separado (*separate chaining*).** Cada balde guarda uma pequena lista (ligada ou array) com todas as chaves que caíram nele. Inserir é calcular o balde e acrescentar à lista; buscar é calcular o balde e percorrer a lista comparando as chaves. É o método que a visualização abaixo usa.

**Endereçamento aberto (*open addressing*).** Cada balde guarda no máximo uma chave. Em caso de colisão, a tabela **procura outro balde livre** seguindo uma sequência fixa. No *linear probing*, tenta o balde seguinte, depois o seguinte, e assim por diante, voltando ao início ao passar do fim. Para buscar, repete a mesma sequência até achar a chave ou um balde vazio. A remoção precisa de cuidado: apagar o balde simplesmente quebraria as sequências de busca, então se usa uma marca de "removido" (*tombstone*).

| | Encadeamento | Endereçamento aberto |
|---|---|---|
| Onde ficam os colididos | Em listas fora do array principal | No próprio array, em outros baldes |
| Remoção | Simples | Precisa de marca de removido |
| Cache do processador | Pior (ponteiros) | Melhor (memória contígua) |
| Sensibilidade à carga | Degrada devagar | Degrada rápido perto de 100% |

### 3. Fator de carga e redimensionamento

O **fator de carga** (*load factor*) é `α = n / m`, em que `n` é o número de chaves e `m` o número de baldes. Ele mede o quão cheia a tabela está. Com uma boa função de hash, o tamanho médio de uma cadeia no encadeamento é `α`, e o custo médio de uma busca é **O(1 + α)**.

Quando `α` passa de um limite (0,75 é um valor comum), a tabela **dobra o número de baldes e recalcula o balde de todas as chaves** (*rehash*), porque o índice depende de `m`. Esse passo custa O(n), mas, como acontece só quando a capacidade dobra, o custo amortizado de cada inserção continua O(1), o mesmo argumento dos arrays dinâmicos.

### Complexidade

| Operação | Caso médio | Pior caso |
|---|---|---|
| Inserir | O(1) | O(n) |
| Buscar | O(1) | O(n) |
| Remover | O(1) | O(n) |

O pior caso ocorre quando todas as chaves caem no mesmo balde e a tabela vira uma lista. Isso acontece com uma função de hash ruim ou com um atacante que escolhe chaves de propósito para colidir (um ataque de negação de serviço). Por isso as implementações modernas usam hash com semente aleatória.

## Veja funcionando

Insira chaves e acompanhe qual balde é escolhido, quando há colisão e o que acontece quando o fator de carga passa do limite. Experimente começar com **1 balde**: a tabela vira uma única cadeia e a busca volta a ser O(n). Depois, ligue o redimensionamento e veja as cadeias se encurtarem.

```embed
name: estruturas-de-dados/HashTableViz
```

## Exemplo prático: contar frequências

O uso mais comum de um mapa é contar ocorrências. Sem hash, seria preciso procurar cada palavra em uma lista; com hash, cada palavra custa O(1) em média.

```ts
function contarPalavras(texto: string): Map<string, number> {
  const contagem = new Map<string, number>()
  for (const palavra of texto.toLowerCase().split(/\s+/)) {
    if (palavra === '') continue
    contagem.set(palavra, (contagem.get(palavra) ?? 0) + 1)
  }
  return contagem
}
```

Outro uso clássico: o problema da **soma de dois** (achar dois números que somam `alvo`). Guarde os números já vistos em um conjunto e, para cada número `x`, pergunte se `alvo - x` já foi visto: O(n) em vez dos O(n²) de comparar todos os pares.

## Hash table ou árvore?

A hash table não guarda ordem. Ela responde "esta chave existe?" muito rápido, mas **não** responde "qual é a menor chave?" ou "quais chaves estão entre 10 e 20?". Para isso, use uma árvore balanceada, cujas operações custam O(log n) e mantêm as chaves em ordem (veja a lição "Árvores: BST e balanceamento").

## Armadilhas comuns

- **Chaves mutáveis.** Se um objeto muda depois de ser inserido como chave e o hash depende do conteúdo, ele passa a "pertencer" a outro balde e a tabela não o encontra mais.
- **`equals` sem `hashCode` consistente.** Dois objetos iguais precisam gerar o mesmo hash. Se duas chaves "iguais" tiverem hashes diferentes, a tabela as trata como diferentes.
- **Depender da ordem de iteração.** Em muitas implementações a ordem é indefinida (o `Map` do JavaScript preserva a ordem de inserção, mas outras linguagens não).
- **Esquecer o pior caso.** O(1) é média, não garantia. Entradas controladas por usuários exigem funções de hash resistentes a ataques.
- **Chaves de ponto flutuante.** Comparar números decimais por igualdade exata dá surpresas (`0.1 + 0.2 !== 0.3`); evite usá-los como chave.
- **Redimensionar tarde demais.** Com carga alta e endereçamento aberto, o tempo de busca explode. Mantenha `α` abaixo do limite recomendado pela estrutura.

## Resumo

- Uma hash table calcula, a partir da chave, em que balde do array o dado deve ficar: busca, inserção e remoção custam **O(1) em média**.
- Colisões são inevitáveis; o **encadeamento** guarda uma lista por balde e o **endereçamento aberto** procura outro balde livre.
- O **fator de carga** `n / m` controla o desempenho; ao passar do limite, a tabela dobra e refaz o hash de todas as chaves (custo amortizado O(1)).
- O pior caso é O(n); uma boa função de hash (uniforme, determinística e rápida) o evita.
- Hash tables não mantêm ordem entre as chaves; para isso, use árvores.

## Exercícios

```quiz
type: choice
question: "O que é uma colisão em uma hash table?"
options: ["Duas chaves iguais inseridas duas vezes", "Duas chaves diferentes que caem no mesmo balde", "A tabela ficar sem espaço", "Uma função de hash que lança erro"]
answer: 1
explanation: "A colisão ocorre quando chaves distintas produzem o mesmo índice. Como há mais chaves possíveis do que baldes, elas são inevitáveis e a tabela precisa de uma estratégia para tratá-las."
```

```quiz
type: short
question: "Uma tabela com 8 baldes guarda 6 chaves. Qual é o fator de carga? (use ponto decimal, por exemplo 0.5)"
accept: [0.75, "0,75"]
explanation: "fator de carga = n / m = 6 / 8 = 0,75. É o limite usual em que muitas implementações dobram a tabela."
```

```quiz
type: boolean
question: "Em uma hash table, a busca por uma chave é sempre O(1), mesmo no pior caso."
answer: false
explanation: "O(1) é o custo médio, com uma boa função de hash. No pior caso, todas as chaves caem no mesmo balde e a busca percorre n elementos: O(n)."
```

```quiz
type: choice
question: "Por que, ao redimensionar a tabela, é preciso recalcular o balde de todas as chaves?"
options: ["Porque a função de hash muda sozinha", "Porque o índice depende do número de baldes (hash mod m), que mudou", "Porque as chaves antigas expiram", "Porque o JavaScript exige"]
answer: 1
explanation: "O índice é hash mod m. Quando m dobra, o resultado da operação muda para muitas chaves, então cada uma precisa ser colocada de novo no balde correto."
```

```quiz
type: choice
question: "Qual consulta uma hash table NÃO responde bem?"
options: ["Esta chave existe?", "Qual o valor ligado a esta chave?", "Quais chaves estão entre 10 e 20?", "Remover esta chave"]
answer: 2
explanation: "A tabela não mantém as chaves em ordem; achar um intervalo exigiria olhar todas as chaves. Árvores balanceadas respondem a consultas de intervalo em O(log n + k)."
```
