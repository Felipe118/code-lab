---
title: Arrays e memória contígua
order: 1
level: fundamental
summary: "Como um array ocupa a memória, por que acessar um índice é instantâneo, o que custa inserir no meio e como funcionam os arrays dinâmicos."
tags: [arrays, memória, arrays dinâmicos, complexidade]
---

## O que é um array

Um **array** é uma sequência de elementos do mesmo tipo guardados **lado a lado** na memória, um logo depois do outro. Cada elemento tem uma posição numérica, o **índice**, que normalmente começa em 0. Se você sabe onde o array começa e quanto espaço cada elemento ocupa, sabe exatamente onde está qualquer elemento, sem procurar.

Ele existe para resolver o problema mais básico de guardar dados: manter uma coleção de itens e voltar a qualquer um deles rapidamente. Quase todas as outras estruturas desta trilha (pilhas, filas, heaps, tabelas hash) são construídas em cima de arrays ou comparadas com eles. A palavra vem do inglês antigo *arraien*, "colocar em ordem"; a ideia é tão antiga quanto os primeiros computadores, em que a memória já era uma fila de células numeradas.

**Antes de ler:** a trilha Big O, em especial a lição "O que é Big O" e as classes O(1) e O(n). Também ajuda saber que a memória do computador é uma sequência de bytes numerados por **endereços**.

## O problema

Imagine guardar as notas de 1.000 alunos. Criar 1.000 variáveis (`nota1`, `nota2`...) é inviável, e não dá para percorrê-las com um laço. Precisamos de **um nome para a coleção** e de um jeito de pedir "o elemento número *i*" com i calculado pelo programa.

Existem várias formas de organizar essa coleção, e cada uma troca custo de um tipo de operação por custo de outra. O array é a forma mais simples e a de acesso mais rápido, com um preço: ele é rígido quando é preciso inserir ou remover no meio.

## Modelo mental

Pense em uma rua com casas numeradas de forma consecutiva, todas do mesmo tamanho. Se a casa 0 está no endereço 1000 e cada casa ocupa 4 posições, a casa 5 está no endereço `1000 + 5 × 4 = 1020`. Não é preciso bater de porta em porta: uma conta resolve.

```mermaid
flowchart LR
  subgraph MEM["Memória (cada célula = 4 bytes)"]
    direction LR
    A["1000: nota[0] = 7"] --- B["1004: nota[1] = 9"] --- C["1008: nota[2] = 6"] --- D["1012: nota[3] = 8"]
  end
  F["endereço = base + índice × tamanho"] --> MEM
```

Essa fórmula é a razão de tudo que o array faz bem e mal:

- **Bem:** o acesso por índice custa uma multiplicação e uma soma, independentemente do tamanho do array. É **O(1)**.
- **Mal:** como os elementos precisam continuar lado a lado, abrir ou fechar um espaço no meio obriga a **deslocar** todos os que vêm depois.

## Como funciona

### Acesso e atribuição por índice: O(1)

Ler `notas[500]` calcula o endereço com a fórmula acima e lê aquela posição. Para 10 elementos ou 10 milhões, o trabalho é o mesmo. Esse tipo de acesso chama-se **acesso aleatório** (*random access*): qualquer posição é igualmente barata, ao contrário de uma fita, em que é preciso rebobinar até o ponto desejado.

### Busca por valor: O(n)

Se você não sabe o índice e quer achar um valor, precisa olhar elemento por elemento (busca linear, veja a trilha Algoritmos). Se o array estiver **ordenado**, a busca binária reduz isso para O(log n).

### Inserção e remoção no meio: O(n)

Para inserir um valor na posição `i` de um array com `n` elementos, é preciso mover cada elemento das posições `i` a `n - 1` uma casa para a direita, abrindo o espaço. Para remover, o movimento é o inverso, para fechar o buraco.

```ts
function inserirEm(valores: number[], i: number, novo: number): void {
  valores.length += 1 // abre espaço no fim
  for (let k = valores.length - 1; k > i; k -= 1) {
    valores[k] = valores[k - 1] // desloca para a direita
  }
  valores[i] = novo
}
```

No pior caso (inserir no começo), todos os `n` elementos se movem. No fim do array não há nada a deslocar, então inserir ou remover no **fim** é barato. Resumo:

| Operação | Custo no array |
|---|---|
| Ler ou escrever em um índice | O(1) |
| Inserir ou remover no fim | O(1) (amortizado, veja abaixo) |
| Inserir ou remover no início ou no meio | O(n) |
| Buscar um valor em array desordenado | O(n) |
| Buscar um valor em array ordenado | O(log n) |

### Experimente: o custo de inserir no começo

Este laboratório conta quantos deslocamentos são necessários para inserir um elemento no **começo** de um array com `input` elementos. Troque a entrada (10, 100, 1000) e veja o custo crescer na mesma proporção.

```embed
name: lab/CodeLab
props:
  title: Deslocamentos ao inserir no começo
  initialInput: "100"
  initialCode: |
    const valores = Array.from({ length: input }, (_, i) => i)
    valores.push(0) // abre espaço no fim
    for (let k = valores.length - 1; k > 0; k--) {
      valores[k] = valores[k - 1] // desloca uma casa para a direita
      op()
    }
    valores[0] = -1
    return valores.length
```

## Arrays dinâmicos: crescer sem avisar

Um array "de verdade" tem tamanho fixo, definido na criação, porque o espaço vizinho na memória pode estar ocupado por outra coisa. Mas listas como o `Array` do JavaScript, o `list` do Python ou o `ArrayList` do Java crescem sem limite aparente. Elas são **arrays dinâmicos**: por baixo, usam um array fixo com uma **capacidade** maior que o tamanho atual.

Quando o espaço acaba, o array dinâmico:

1. aloca um array novo com o dobro da capacidade;
2. copia todos os elementos para ele;
3. descarta o array antigo.

```mermaid
flowchart LR
  A["capacidade 4, tamanho 4: cheio"] --> B["aloca capacidade 8"]
  B --> C["copia 4 elementos"]
  C --> D["adiciona o novo: tamanho 5, capacidade 8"]
```

Copiar custa O(n), mas só acontece quando a capacidade dobra. Para somar `n` inserções, o total de cópias é `1 + 2 + 4 + 8 + ... < 2n`. Dividindo pelo número de inserções, cada uma custa em média **O(1)**. Esse tipo de média, calculada sobre uma sequência de operações e não sobre entradas diferentes, chama-se **custo amortizado** (explicado na lição "Melhor, médio, pior caso e amortizado" da trilha Big O).

> Por que dobrar e não somar um valor fixo? Se a capacidade crescesse sempre em 10 posições, cada cópia ocorreria a cada 10 inserções, e o custo médio voltaria a crescer com `n`. O crescimento **proporcional** é o que mantém o custo médio constante.

## Memória contígua e velocidade real

Estar lado a lado traz um efeito prático além da fórmula de endereço. Os processadores trazem da memória principal blocos inteiros de bytes para um cache (uma memória pequena e muito rápida). Quando você percorre um array em ordem, cada bloco trazido já contém os próximos elementos, e a leitura seguinte costuma ser quase instantânea. Isso se chama **localidade espacial**, e é a razão de percorrer um array ser em geral mais rápido que percorrer uma estrutura com o mesmo número de elementos espalhados pela memória, como uma lista ligada. A trilha Arquitetura de Computadores aprofunda o assunto.

## Exemplo prático: remover sem manter a ordem

Se a ordem dos elementos não importa, é possível remover do meio em O(1): troque o elemento a remover pelo último e depois diminua o tamanho em um.

```ts
function removerSemOrdem<T>(valores: T[], i: number): T | undefined {
  const removido = valores[i]
  const ultimo = valores.pop() // O(1)
  if (i < valores.length && ultimo !== undefined) valores[i] = ultimo
  return removido
}
```

Esse truque aparece em motores de jogos e em sistemas que guardam coleções de itens sem ordem relevante.

## Armadilhas comuns

- **Confundir "inserir no fim" com "inserir em qualquer lugar".** O fim é O(1) amortizado; o começo e o meio são O(n). Usar `unshift` ou `splice` em um laço grande transforma um algoritmo O(n) em O(n²).
- **Erro de limite (*off by one*).** Em um array de `n` elementos, os índices vão de 0 a `n - 1`. Acessar `valores[n]` é um erro em linguagens como Java e C# e devolve `undefined` em JavaScript.
- **Achar que o redimensionamento é de graça.** O custo amortizado é O(1), mas uma inserção específica pode demorar O(n). Em sistemas com limite de latência por requisição, esse pico importa; se o tamanho final é conhecido, reserve a capacidade antes.
- **Guardar uma referência a um elemento depois de uma realocação.** Em linguagens com ponteiros, o array pode mudar de endereço ao crescer e o ponteiro antigo passa a apontar para memória liberada.
- **Copiar sem querer.** Atribuir um array a outra variável em JavaScript copia só a referência; as duas variáveis enxergam os mesmos elementos.

## Resumo

- Um array guarda elementos do mesmo tipo em posições consecutivas da memória; o endereço de um elemento é `base + índice × tamanho`.
- Por isso, ler ou escrever por índice é **O(1)**, e percorrer em ordem é rápido graças à localidade espacial.
- Inserir ou remover no início ou no meio é **O(n)**, porque exige deslocar elementos.
- Arrays dinâmicos dobram a capacidade quando enchem; o custo amortizado de acrescentar no fim é **O(1)**.
- Escolha o array quando o acesso por índice e a leitura em sequência dominam; evite-o quando há muitas inserções no meio.

## Exercícios

```quiz
type: choice
question: "Um array de inteiros de 4 bytes começa no endereço 2000. Em que endereço está o elemento de índice 6?"
options: ["2006", "2024", "2028", "2032"]
answer: 1
explanation: "endereço = base + índice × tamanho = 2000 + 6 × 4 = 2024. Essa conta direta, sem percorrer nada, é o que torna o acesso por índice O(1)."
```

```quiz
type: boolean
question: "Inserir um elemento no começo de um array com n elementos custa O(1), porque basta escrever na posição 0."
answer: false
explanation: "Para a posição 0 ficar livre, os n elementos existentes precisam ser deslocados uma casa para a direita. O custo é O(n)."
```

```quiz
type: short
question: "Um array dinâmico começa com capacidade 1 e dobra quando enche. Qual é a capacidade depois de inserir o 9º elemento? (um número)"
accept: [16]
explanation: "A capacidade vai 1, 2, 4, 8, 16. Com 8 elementos a capacidade 8 está cheia; o 9º elemento força a duplicação para 16."
```

```quiz
type: choice
question: "Por que o array dinâmico dobra a capacidade em vez de aumentá-la em um número fixo de posições?"
options: ["Para gastar menos memória", "Para que o custo médio por inserção continue constante", "Porque o processador só aceita potências de 2", "Para manter o array sempre ordenado"]
answer: 1
explanation: "Com crescimento proporcional, o total de cópias fica abaixo de 2n para n inserções, ou seja, O(1) em média por inserção. Com acréscimo fixo, o número de cópias cresceria com n."
```

```quiz
type: boolean
question: "Percorrer um array em ordem tende a ser mais rápido, na prática, que percorrer a mesma quantidade de nós espalhados pela memória."
answer: true
explanation: "Os elementos de um array são vizinhos, então cada bloco trazido ao cache já contém os próximos itens (localidade espacial). Nós espalhados causam mais falhas de cache."
```
