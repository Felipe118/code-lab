---
title: Race conditions e atomicidade
order: 3
level: intermediario
summary: "Por que duas threads incrementando o mesmo contador perdem atualizações, o que é uma região crítica e como operações atômicas e exclusão mútua resolvem."
tags: [race condition, data race, atomicidade, região crítica, bugs]
---
## O que é uma race condition
Uma **race condition** (condição de corrida) é um defeito em que o resultado de um programa depende da ordem em que operações de tarefas concorrentes se intercalam, e essa ordem não é controlada. O nome vem da imagem de duas tarefas "correndo" para chegar primeiro a um recurso: quem ganha muda o resultado. Um caso específico é a **data race**: duas threads acessam a mesma posição de memória ao mesmo tempo, ao menos uma escreve, e não há sincronização entre elas.

Entender o problema serve para reconhecer onde o código concorrente é frágil, pois esses bugs são traiçoeiros: aparecem de vez em quando, somem ao depurar e quebram em produção sob carga. A expressão aparece desde os primeiros circuitos digitais, em que dois sinais disputavam a chegada; ela foi adotada em software nos anos 1960 e 1970 com os sistemas multiprogramados.

**Antes de ler:** as lições "Concorrência vs paralelismo" e "Threads e processos na prática" desta trilha, além de saber que uma variável vive na memória e que a CPU lê, calcula e escreve de volta.

## O problema: `contador++` não é uma operação só
Em código, `contador++` parece indivisível. Para a CPU, são três passos: **ler** o valor da memória para um registrador, **somar 1** no registrador, **escrever** o resultado de volta. Se duas threads fazem isso ao mesmo tempo, os passos se misturam.

Suponha `contador = 0` e as threads A e B:

1. A lê 0.
2. B lê 0.
3. A calcula 1 e escreve 1.
4. B calcula 1 e escreve 1.

Duas incrementações aconteceram, mas o contador vale 1. Uma atualização foi perdida (*lost update*).

## Modelo mental
Dois caixas de banco atualizam o mesmo saldo anotado em um papel. Cada um lê o saldo, calcula de cabeça e escreve o novo valor. Se os dois leem antes de qualquer um escrever, o segundo a escrever apaga o trabalho do primeiro. O problema não é cada passo isolado, mas o intervalo entre ler e escrever, em que o dado fica desatualizado.

```mermaid
sequenceDiagram
  participant A as Thread A
  participant M as Memória contador
  participant B as Thread B
  A->>M: lê 0
  B->>M: lê 0
  A->>M: escreve 1
  B->>M: escreve 1
  Note over M: valor final 1, esperado 2
```

## Como funciona
### Região crítica e atomicidade
**Região crítica** é um trecho de código que acessa dados compartilhados e que não pode ser executado por duas threads ao mesmo tempo. Uma operação é **atômica** quando, para quem observa de fora, ela acontece por inteiro ou não acontece, sem estados intermediários visíveis. O erro do contador é que "ler, somar, escrever" não é atômico.

### Três famílias de soluções
1. **Exclusão mútua**: só uma thread por vez entra na região crítica, com um **lock** (trava). Detalhado na lição de locks e deadlock.
2. **Operações atômicas**: o hardware oferece instruções indivisíveis, como `fetch-and-add` e `compare-and-swap` (CAS). Em JavaScript, `Atomics.add` sobre um `SharedArrayBuffer` faz o incremento atômico.
3. **Evitar compartilhamento mutável**: cada thread trabalha em dados próprios, ou os dados são imutáveis, ou as threads trocam mensagens.

### Check-then-act
Outro padrão clássico é verificar uma condição e agir com base nela, como `if (!arquivoExiste) criar()`. Entre o `if` e a ação, outra thread pode criar o arquivo. A verificação e a ação precisam formar uma só região crítica ou ser uma operação atômica.

## Exemplo prático
Na visualização abaixo, duas threads incrementam o mesmo contador. Escolha uma intercalação e avance passo a passo: com "Sem proteção" e a ordem ABABAB, as duas leem 0 e o contador termina em 1. Troque a proteção para "Com lock" ou "Operação atômica" e repita qualquer ordem: o resultado passa a ser sempre 2.

```embed
name: concorrencia/RaceConditionViz
```

Agora o mesmo cenário em código. O laboratório executa duas threads, A e B, cada uma com três passos (ler, somar, escrever). A entrada é a ordem de execução dos passos, como `"AAABBB"`. Compare a ordem sequencial com a intercalada.

```embed
name: lab/CodeLab
props:
  title: Intercalação de duas threads
  initialInput: "\"ABABAB\""
  initialCode: |
    const ordem = input
    let contador = 0
    const reg = { A: 0, B: 0 }
    const passo = { A: 0, B: 0 }
    for (const t of ordem) {
      op()
      if (passo[t] === 0) reg[t] = contador
      else if (passo[t] === 1) reg[t] = reg[t] + 1
      else contador = reg[t]
      passo[t]++
    }
    return contador
```

Com `"AAABBB"` o resultado é 2 (correto), pois uma thread termina antes da outra começar. Com `"ABABAB"` é 1. Para ver todos os resultados possíveis, teste `"AABABB"` e `"ABBAAB"`. Quase toda ordem que misture os passos de uma thread no meio da outra perde uma atualização.

Em código real, a correção com atômicos fica assim:

```ts
const buffer = new SharedArrayBuffer(4)
const contador = new Int32Array(buffer)

// seguro: a soma é indivisível, mesmo com várias threads
Atomics.add(contador, 0, 1)
```

## Armadilhas comuns
- Achar que "funcionou nos meus testes" prova ausência de race condition. O defeito depende de temporização.
- Proteger a escrita e esquecer a leitura. Todo acesso a dado compartilhado e mutável precisa da mesma proteção.
- Usar variáveis comuns como sinalizador entre threads sem garantias de visibilidade: o compilador e a CPU podem reordenar ou guardar o valor em cache.
- Em JavaScript, achar que não há race por haver uma só thread. Com `await`, outras tarefas rodam no intervalo e podem alterar o estado entre duas linhas suas.
- Corrigir com `sleep` ou atrasos: isso só reduz a chance, não remove o defeito.

## Resumo
- Race condition: o resultado depende da ordem não controlada das operações concorrentes.
- `contador++` são três passos (ler, somar, escrever), e a intercalação perde atualizações.
- Soluções: exclusão mútua, operações atômicas, ou não compartilhar dados mutáveis.

## Exercícios
```quiz
type: choice
question: "Duas threads executam contador++ 1000 vezes cada, sem sincronização, partindo de 0. Qual resultado é possível?"
options: ["Sempre exatamente 2000", "Qualquer valor entre 1000 e 2000, ou até menos, dependendo da intercalação", "Sempre 1000", "O programa nunca termina"]
answer: 1
explanation: "Cada intercalação ruim perde atualizações. O valor final varia entre execuções e é, em geral, menor que 2000."
```
```quiz
type: boolean
question: "Operações atômicas são aquelas que ninguém consegue observar pela metade."
answer: true
explanation: "Atomicidade significa tudo ou nada, sem estados intermediários visíveis para outras threads."
```
```quiz
type: choice
question: "Qual destes é um exemplo de check-then-act vulnerável?"
options: ["Somar dois números locais", "Se o saldo for suficiente, subtrair o valor, sem proteger o par verificação e subtração", "Ler uma constante", "Imprimir uma variável local"]
answer: 1
explanation: "Entre a verificação e a subtração, outra thread pode alterar o saldo, e a decisão feita deixa de valer."
```
```quiz
type: short
question: "No laboratório, com a ordem ABABAB, qual o valor final do contador? (um número)"
accept: [1]
explanation: "A e B leem 0, ambos calculam 1 e escrevem 1. Uma atualização se perde."
```
