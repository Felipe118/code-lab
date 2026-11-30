---
title: Busca binária
order: 2
level: intermediario
summary: "Como descartar metade dos candidatos a cada comparação, por que isso custa O(log n) e onde estão os bugs clássicos."
tags: [busca, divisão e conquista, complexidade, arrays]
---

## O que é busca binária

A **busca binária** é um algoritmo para encontrar um valor em uma coleção **já ordenada**. Em vez de olhar item por item, ela compara o valor procurado com o elemento do **meio**. Como a coleção está em ordem, essa única comparação diz de que lado o valor pode estar, e a outra metade é descartada inteira. Repetindo isso, o espaço de busca cai pela metade a cada passo, até sobrar um candidato ou nenhum.

Ela existe para tornar a busca muito mais rápida em dados grandes: achar um item entre 1 bilhão exige cerca de 30 comparações, contra até 1 bilhão da busca linear. A ideia aparece em publicações de computação desde os anos 1940 e é famosa por ser fácil de entender e fácil de implementar com erro.

**Antes de ler:** a lição "Busca linear", saber o que é um array e o que significa estar ordenado (em ordem crescente, por exemplo). A parte de custo usa logaritmo, que é explicado na própria lição.

## O problema

A busca linear confere os itens um a um. Com 1 bilhão de itens, o pior caso são 1 bilhão de comparações. Mas quase ninguém procura uma palavra no dicionário começando pela letra A: você abre perto do meio, vê se passou ou ficou antes, e descarta metade das páginas de uma vez.

Isso só é possível por uma razão: **o dicionário está em ordem**. A ordem permite que uma única comparação elimine muitos candidatos. A **busca binária** transforma essa intuição em algoritmo.

## Modelo mental

Pense em um intervalo `[low, high]` de posições onde o alvo ainda *pode* estar. No começo ele cobre o array inteiro. A cada passo:

1. Olhe o elemento do **meio** do intervalo.
2. Se for o alvo, terminou.
3. Se o elemento do meio for **menor** que o alvo, o alvo só pode estar à direita: descarte o meio e tudo à esquerda.
4. Se for **maior**, o alvo só pode estar à esquerda: descarte o meio e tudo à direita.

O que sustenta tudo é uma **invariante**: *se o alvo existe no array, ele está dentro de `[low, high]`*. Todo passo preserva essa frase e diminui o intervalo. Quando o intervalo fica vazio (`low > high`), a invariante garante que o alvo não existe.

> Pré-condição obrigatória: o array precisa estar **ordenado** pelo mesmo critério da comparação. Em um array desordenado, o algoritmo roda sem erro e devolve respostas erradas.

## Como funciona, passo a passo

Considere o array ordenado `[2, 5, 8, 11, 14, 17, 20, 23]` (8 elementos, nas posições 0 a 7) e o alvo **17**.

1. O intervalo inicial vai das posições 0 a 7. O meio é a posição 3, que guarda 11. Como 11 é **menor** que 17, o alvo só pode estar à direita. Descarta-se tudo até a posição 3, e o intervalo passa a ser 4 a 7.
2. O meio de 4 a 7 é a posição 5, que guarda 17. É o alvo: encontrado na posição 5, com apenas **2 comparações**.

Agora procure **4**, que não está no array:

1. Posições 0 a 7, meio na posição 3 (11). Como 11 é maior que 4, descarta-se a direita e o intervalo vai a 0 a 2.
2. Meio na posição 1 (5). Como 5 é maior que 4, o intervalo vai a 0 a 0.
3. Meio na posição 0 (2). Como 2 é menor que 4, o início do intervalo passa para a posição 1, que já está depois do fim (0). O intervalo ficou vazio: o 4 não está no array, depois de **3 comparações**.

**Por que isso é correto?** Em todo passo vale uma garantia, chamada de *invariante*: se o alvo existe no array, ele está dentro do intervalo atual. Só se descarta um lado quando a ordem do array prova que o alvo não pode estar ali. Quando o intervalo fica vazio, a garantia diz que o alvo não existe.

## O algoritmo

```ts
function buscaBinaria(valores: readonly number[], alvo: number): number {
  let low = 0
  let high = valores.length - 1

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)

    if (valores[mid] === alvo) return mid
    if (valores[mid] < alvo) low = mid + 1 // alvo só pode estar à direita
    else high = mid - 1 // alvo só pode estar à esquerda
  }

  return -1 // intervalo vazio: não existe
}
```

Detalhes que importam:

- `<=` no laço: com `low === high` ainda resta **um** candidato, e ele precisa ser examinado.
- `mid + 1` e `mid - 1`: o `mid` já foi comparado, então sai do intervalo. Usar `low = mid` aqui causaria laço infinito.
- `mid` calculado como `low + (high - low) / 2` em vez de `(low + high) / 2`. Veja a seção de armadilhas.

```mermaid
flowchart TD
  A["low = 0, high = n - 1"] --> B{"low <= high ?"}
  B -->|"não"| C["retorna -1"]
  B -->|"sim"| D["mid = ponto do meio"]
  D --> E{"valores[mid] comparado ao alvo"}
  E -->|"igual"| F["retorna mid"]
  E -->|"menor que o alvo"| G["low = mid + 1"]
  E -->|"maior que o alvo"| H["high = mid - 1"]
  G --> B
  H --> B
```

## Veja funcionando

Use os controles para avançar passo a passo. As células apagadas já foram descartadas. Compare a contagem de comparações com a da busca linear, e aumente o tamanho do array para ver como a diferença cresce.

```embed
name: algoritmos/BinarySearchViz
props: { size: 16 }
```

```quiz
type: choice
question: "Em um intervalo com low = 0 e high = 9, qual é o índice mid calculado com divisão inteira?"
options: ["3", "4", "5", "9"]
answer: 1
explanation: "low + floor((high - low) / 2) = 0 + floor(9 / 2) = 4. Com um número par de elementos o meio exato não existe, e a divisão inteira escolhe o elemento da esquerda."
```

## Por que é O(log n)

A cada comparação o intervalo cai para no máximo metade. Partindo de `n` elementos, os tamanhos possíveis são aproximadamente `n`, `n/2`, `n/4`, `n/8`... até chegar a 1. Quantas divisões por 2 até chegar a 1? É a definição de logaritmo na base 2.

Em forma de recorrência: `T(n) = T(n/2) + O(1)`, que resolve para **O(log n)**.

O número máximo de comparações é `⌊log₂ n⌋ + 1`:

| Tamanho do array | Comparações (pior caso) | Busca linear (pior caso) |
|---|---|---|
| 8 | 4 | 8 |
| 1.024 | 11 | 1.024 |
| 1.000.000 | 20 | 1.000.000 |
| 1.000.000.000 | 30 | 1.000.000.000 |

Dobrar o tamanho do array adiciona **uma** comparação. Passar de 1 milhão para 1 bilhão de itens (mil vezes mais dados) adiciona só 10 comparações. Esse é o comportamento que faz algoritmos logarítmicos serem tratados como "quase de graça".

O espaço extra é O(1) na versão iterativa. Uma versão recursiva usaria O(log n) de pilha de chamadas.

## Exemplo prático: `git bisect`

Um bug apareceu em algum ponto de 1.000 commits. Testar commit por commit seria lento. O `git bisect` aplica busca binária sobre o histórico: você marca um commit bom e um ruim, o Git leva você ao do meio, você testa e diz se tem o bug, e metade do histórico é descartada. Em no máximo 10 testes você encontra o commit culpado.

O histórico é uma sequência "ordenada" no sentido que importa: todos os commits antes do culpado são bons e todos depois são ruins. Isso mostra que a busca binária não exige números ordenados, e sim uma **propriedade que muda uma única vez** ao longo da sequência.

## Variações que você vai usar de verdade

### Primeira posição que satisfaz uma condição

Com valores repetidos, a versão básica devolve *alguma* ocorrência, não necessariamente a primeira. A variante `lowerBound` devolve o menor índice cujo valor é maior ou igual ao alvo, e é a base para achar a primeira ocorrência, contar repetições e saber onde inserir um valor mantendo a ordem:

```ts
// Menor índice i tal que valores[i] >= alvo (ou valores.length se não houver).
function lowerBound(valores: readonly number[], alvo: number): number {
  let low = 0
  let high = valores.length // intervalo semiaberto [low, high)

  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (valores[mid] < alvo) low = mid + 1
    else high = mid // mid ainda pode ser a resposta
  }
  return low
}

// Primeira ocorrência de alvo, ou -1.
function primeiraOcorrencia(valores: readonly number[], alvo: number): number {
  const i = lowerBound(valores, alvo)
  return i < valores.length && valores[i] === alvo ? i : -1
}
```

Note o estilo diferente: intervalo semiaberto `[low, high)`, laço com `<` e `high = mid`. É um padrão comum e menos sujeito a erro de "mais um, menos um".

### Busca na resposta

Quando a pergunta é "qual o maior valor que satisfaz uma condição monotônica?", dá para fazer busca binária sobre as **respostas possíveis**, sem array nenhum. Exemplo: raiz quadrada inteira de `n`.

```ts
// Maior r tal que r * r <= n (para n >= 0).
function raizInteira(n: number): number {
  let low = 0
  let high = n

  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2) // arredonda para cima
    if (mid * mid <= n) low = mid
    else high = mid - 1
  }
  return low
}
```

Aqui `low = mid` é legítimo, porque `mid` ainda pode ser a resposta. Para isso funcionar, o `mid` precisa **arredondar para cima**. Com arredondamento para baixo e `low = mid`, quando `high = low + 1` o `mid` seria igual a `low` e o laço nunca terminaria.

## Armadilhas comuns

- **Array não ordenado.** Nenhum erro é lançado, a resposta só fica errada. Garanta a ordem, ou ordene antes.
- **Erro de "mais um, menos um".** Escolher `low = mid` em vez de `mid + 1` (ou `<` em vez de `<=`) é a causa mais comum de laço infinito ou de perder o último candidato. Escolha um estilo (intervalo fechado ou semiaberto) e seja consistente.
- **Overflow em `(low + high) / 2`.** Em linguagens com inteiros de 32 bits, `low + high` pode ultrapassar o máximo para arrays muito grandes e virar negativo. Esse bug passou anos em implementações publicadas, inclusive na biblioteca padrão do Java, e só foi corrigido em 2006. `low + (high - low) / 2` nunca estoura. Em JavaScript os números são ponto flutuante de 64 bits e o problema prático não existe, mas o hábito vale.
- **Comparador inconsistente.** Se a função de comparação não for a mesma usada para ordenar (por exemplo, ordenar sem considerar maiúsculas e buscar considerando), a invariante quebra.
- **Estruturas sem acesso por índice em O(1).** Em uma lista ligada, chegar ao meio custa O(n), o que anula o ganho.
- **Ignorar o custo de ordenar.** Ordenar custa O(n log n). Para uma busca única, a busca linear é mais barata. Para muitas buscas, ordenar uma vez compensa a partir de algo da ordem de log n buscas.

## Busca binária ou tabela hash?

Uma tabela hash acha um item em O(1) em média, mais rápido que O(log n). Mas ela não mantém ordem. A busca binária sobre dados ordenados responde também perguntas como "qual o menor valor maior que x?", "quantos valores estão entre a e b?" e "onde inserir este valor?". Escolha pela pergunta que você precisa responder, não só pelo custo da busca exata.

## Resumo

- Exige dados **ordenados** (ou uma propriedade monotônica) e acesso por índice em O(1).
- Mantém a invariante "se o alvo existe, está em `[low, high]`" e reduz o intervalo pela metade a cada comparação.
- Custo O(log n) em tempo, no máximo `⌊log₂ n⌋ + 1` comparações, e O(1) de espaço na versão iterativa.
- A maioria dos bugs vem de limites (`<` vs `<=`, `mid` vs `mid ± 1`) e de dados fora de ordem.
- As variações (`lowerBound`, busca na resposta) cobrem muito mais casos que a busca exata.

## Exercícios

```quiz
type: boolean
question: "A busca binária continua correta em um array desordenado, desde que o mid seja escolhido com cuidado."
answer: false
explanation: "Toda a lógica de descartar uma metade depende da ordem. Em um array desordenado, o alvo pode estar justamente na metade descartada e o resultado fica errado, sem nenhum aviso."
```

```quiz
type: choice
question: "Em um laço while (low <= high), qual atualização está correta quando valores[mid] é menor que o alvo?"
options: ["low = mid", "low = mid + 1", "high = mid - 1", "high = mid"]
answer: 1
explanation: "valores[mid] já foi comparado e é menor que o alvo, então ele e tudo à esquerda saem do intervalo. low = mid manteria mid no intervalo e poderia causar laço infinito."
```

```quiz
type: short
question: "No pior caso, quantas comparações a busca binária faz em um array de 1.024 elementos? (responda com um número)"
accept: [11]
explanation: "O máximo é floor(log2 n) + 1. Como log2 1024 = 10, o resultado é 11. Uma busca linear faria até 1.024."
```

```quiz
type: choice
question: "Por que se escreve mid = low + (high - low) / 2 em vez de (low + high) / 2?"
options: ["É mais rápido", "Evita overflow de inteiro quando low + high é muito grande", "Garante que mid seja sempre par", "Funciona com arrays desordenados"]
answer: 1
explanation: "Em linguagens com inteiros de largura fixa, low + high pode passar do limite e virar um valor negativo. A forma low + (high - low) / 2 nunca ultrapassa high."
```
