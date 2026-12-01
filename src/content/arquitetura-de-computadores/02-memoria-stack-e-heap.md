---
title: Memória, stack e heap
order: 2
level: fundamental
summary: "Como um programa organiza a memória: endereços, a pilha de chamadas (stack) e o monte (heap), e o que muda no tempo de vida dos dados."
tags: [memória, stack, heap, ponteiros, alocação]
---
## O que é a memória de um programa
A memória principal (RAM) é um grande vetor de bytes, onde cada byte tem um número de posição chamado **endereço**. Um programa em execução recebe uma região dessa memória e a divide em áreas com funções diferentes. As duas mais importantes para quem programa são a **stack** (pilha) e a **heap** (monte). A stack guarda as chamadas de função em andamento, com suas variáveis locais. A heap guarda dados que precisam viver além de uma chamada ou cujo tamanho só se conhece durante a execução.

A ideia de pilha de chamadas vem dos primeiros compiladores de linguagens como ALGOL, nos anos 1960, que precisavam suportar recursão. Entender essas duas áreas explica erros comuns como *stack overflow*, vazamento de memória e referências inválidas.

**Antes de ler:** conhecer variáveis e funções. Se já viu a lição de arrays e memória contígua em Estruturas de Dados, melhor, mas não é obrigatório.
## O problema: onde guardar cada dado?
Cada variável precisa de um lugar na memória, e esse lugar precisa existir enquanto a variável for usada e ser liberado depois. Variáveis de uma função têm vida curta e previsível: nascem quando a função começa e morrem quando termina. Já uma lista que cresce conforme o usuário digita, ou um objeto devolvido por uma função e usado muito depois, têm vida longa e imprevisível. Um único mecanismo não atende bem os dois casos, por isso existem dois.
## Modelo mental
A **stack** é uma pilha de pratos: só se coloca e se tira do topo, e é muito rápido. A **heap** é um depósito: pede-se um espaço do tamanho que precisar, recebe-se o endereço dele, e alguém precisa devolver o espaço depois.

```mermaid
flowchart TB
  subgraph Stack["Stack (cresce a cada chamada)"]
    F3["main: x = 10, ref = 0x7f10"]
    F2["calcula: a = 3"]
    F1["soma: i = 0"]
  end
  subgraph Heap["Heap (alocação dinâmica)"]
    O1["0x7f10: objeto lista com 1000 itens"]
  end
  F3 -->|"referência"| O1
```
## Como funciona
### A stack
Cada chamada de função cria na stack um **quadro** (*stack frame*) com os parâmetros, as variáveis locais e o endereço de retorno, isto é, onde continuar quando a função acabar. Um registrador da CPU, o **ponteiro de pilha**, aponta para o topo. Chamar uma função move esse ponteiro para abrir o quadro, e retornar o move de volta. Não há busca nem decisão: alocar e liberar é só somar ou subtrair um número, por isso é rápido. A contrapartida é o tamanho limitado, em geral de 1 a 8 MiB por thread. Uma recursão sem fim cria quadros até estourar esse limite, o *stack overflow*.
### A heap
Na heap, um **alocador** (como `malloc` em C) procura um bloco livre do tamanho pedido, marca como usado e devolve seu endereço. Esse endereço é guardado em um **ponteiro** (ou referência), que normalmente fica na stack. Quem libera o bloco depende da linguagem: em C é o programador (`free`); em Java, JavaScript e Python um **coletor de lixo** (*garbage collector*) descobre blocos que ninguém mais referencia e os libera; em Rust o compilador decide pelas regras de posse.

Alocar na heap é mais lento que na stack, porque envolve procurar um bloco e manter o controle dos blocos livres. Com o tempo, a heap também sofre **fragmentação**: sobram buracos livres pequenos demais para atender um pedido grande, mesmo havendo memória livre somada.
### Erros típicos
- **Vazamento de memória**: o bloco nunca é liberado, por exemplo uma referência esquecida em uma lista global.
- **Ponteiro pendurado** (*dangling*): usar um endereço depois de o bloco ter sido liberado.
- **Estouro de buffer**: escrever além do fim de um bloco, corrompendo dados vizinhos.
## Exemplo prático
```embed
name: lab/CodeLab
props:
  title: Estouro da pilha de chamadas
  initialInput: "5000"
  initialCode: |
    function descer(n) {
      op()
      return n === 0 ? 0 : 1 + descer(n - 1)
    }
    return descer(input)
```
Com 5000 a recursão termina. Troque a entrada por `1000000` e o motor JavaScript lança um erro de "Maximum call stack size exceeded", porque cada chamada pendente ocupa um quadro na stack. Já um laço `for` com a mesma contagem usa um quadro só. O array de 1.000.000 de itens, ao contrário, é alocado na heap e funciona.
## Armadilhas comuns
- Achar que "tipos primitivos ficam na stack e objetos na heap" vale em toda linguagem. É uma simplificação: motores podem otimizar e mover valores.
- Recursão profunda sem caso base ou sem limite de profundidade.
- Guardar referências em caches ou listeners e nunca removê-las (vazamento em linguagens com coletor de lixo).
- Devolver o endereço de uma variável local em C: o quadro some quando a função retorna.
## Resumo
- Memória é um vetor de bytes com endereços.
- Stack: quadros de chamada, alocação e liberação automáticas e rápidas, tamanho pequeno e limitado.
- Heap: blocos de tamanho e vida variáveis, alocados por pedido, mais lentos e sujeitos a vazamento e fragmentação.
- A referência na stack aponta para o dado na heap.
## Exercícios
```quiz
type: choice
question: "Qual erro ocorre quando uma recursão sem caso base empilha quadros sem parar?"
options: ["Vazamento de heap", "Stack overflow", "Fragmentação", "Ponteiro pendurado"]
answer: 1
explanation: "Cada chamada pendente ocupa um quadro na stack, que tem tamanho limitado. Ao esgotar, ocorre o estouro de pilha."
```
```quiz
type: boolean
question: "Alocar memória na stack é, em geral, mais rápido que alocar na heap."
answer: true
explanation: "Na stack basta mover o ponteiro de pilha. Na heap o alocador precisa achar um bloco livre e registrar seu uso."
```
```quiz
type: choice
question: "O que é um ponteiro pendurado (dangling pointer)?"
options: ["Um ponteiro que aponta para a stack", "Um endereço usado depois de o bloco ser liberado", "Um ponteiro nulo", "Um bloco que nunca foi alocado"]
answer: 1
explanation: "O bloco já foi devolvido ao alocador, então ler ou escrever nele é comportamento indefinido e pode corromper outros dados."
```
```quiz
type: short
question: "Quando uma função retorna, o que acontece com o quadro dela na stack? (uma palavra: removido ou mantido)"
accept: [removido, removida, liberado, desempilhado]
explanation: "O ponteiro de pilha volta para o quadro anterior, e as variáveis locais deixam de existir."
```
