---
title: Locks, semáforos e deadlock
order: 4
level: intermediario
summary: "Como travas garantem exclusão mútua, como semáforos controlam acesso a recursos limitados, e por que travas mal combinadas causam deadlock, livelock e inanição."
tags: [lock, mutex, semáforo, deadlock, livelock, inanição]
---
## O que é um lock
Um **lock** (trava), também chamado de **mutex** (de *mutual exclusion*, exclusão mútua), é um objeto que só uma thread pode possuir por vez. Uma thread que quer entrar em uma região crítica pede o lock; se estiver livre, ela o recebe e prossegue; se estiver com outra thread, ela espera até a liberação. Ao sair, devolve o lock. Com isso, a região crítica nunca roda em duas threads ao mesmo tempo.

Locks servem para evitar as race conditions da lição anterior, mas criam outro risco: se as threads esperam umas pelas outras em círculo, nenhuma avança. Esse travamento chama-se **deadlock** (impasse). O problema foi formalizado nos anos 1960; Edsger Dijkstra popularizou a metáfora dos "filósofos que jantam", em que cada filósofo precisa de dois garfos e todos pegam o da esquerda ao mesmo tempo. O nome *semáforo* também vem de Dijkstra (1965), por analogia com sinais ferroviários.

**Antes de ler:** a lição "Race conditions e atomicidade" desta trilha, que define região crítica e atomicidade.

## O problema: proteger sem travar tudo
Sem trava, dados compartilhados se corrompem. Com travas demais ou mal ordenadas, o programa para. O desafio é proteger o mínimo necessário, pelo menor tempo, e de um jeito que não forme ciclos de espera.

## Modelo mental
O lock é a chave de um banheiro de uso único: quem tem a chave entra, os outros esperam na fila. Um semáforo é um estacionamento com *n* vagas: entram até *n* carros, os demais esperam uma vaga abrir. Deadlock é quando duas pessoas estão em um corredor estreito, cada uma segurando uma chave de que a outra precisa, e nenhuma cede.

## Como funciona
### Mutex
Duas operações: `lock()` (adquirir, bloqueando se ocupado) e `unlock()` (liberar). Regra de ouro: sempre liberar, inclusive quando ocorre erro. Em código, isso significa usar `try/finally`:

```ts
await mutex.lock()
try {
  saldo -= valor   // região crítica, a mais curta possível
} finally {
  mutex.unlock()   // roda mesmo se algo lançar erro
}
```

### Semáforo
Um **semáforo** guarda um contador de permissões. `acquire()` decrementa e bloqueia se o contador estiver em zero; `release()` incrementa e acorda quem espera. Com contador inicial 1, vira um mutex. Com contador *n*, limita a *n* o número de threads usando um recurso, como conexões de banco.

### Deadlock e as quatro condições de Coffman
Um deadlock só acontece se as quatro condições (descritas por Coffman em 1971) valerem ao mesmo tempo:
1. **Exclusão mútua**: o recurso só pode ser usado por uma thread por vez.
2. **Posse e espera**: a thread segura um recurso enquanto espera outro.
3. **Não preempção**: o recurso não pode ser tirado à força de quem o possui.
4. **Espera circular**: existe um ciclo de threads em que cada uma espera por um recurso da próxima.

Basta quebrar uma condição para impedir o deadlock. A mais prática é a quarta.

```mermaid
flowchart LR
  A["Thread A"] -->|"possui"| L1["Lock 1"]
  B["Thread B"] -->|"possui"| L2["Lock 2"]
  A -. "espera" .-> L2
  B -. "espera" .-> L1
```

### Como evitar
- **Ordem global de travas**: todas as threads adquirem os locks na mesma ordem (por exemplo, sempre o de menor id primeiro). Sem ciclo possível, sem deadlock. Se A e B pegam sempre Lock 1 antes de Lock 2, nunca se forma o ciclo do diagrama.
- **Tempo limite ou `tryLock`**: se não conseguir em certo tempo, solta o que tem e tenta de novo.
- **Pegar tudo de uma vez**: adquirir todos os recursos de forma atômica, ou nenhum.
- **Menos travas**: reduzir o compartilhamento é a prevenção mais forte.

### Outros defeitos de coordenação
- **Livelock**: as threads não estão bloqueadas, mas ficam reagindo uma à outra sem progresso, como duas pessoas que desviam para o mesmo lado em um corredor.
- **Inanição** (*starvation*): uma thread nunca consegue o recurso porque outras sempre passam à frente.
- **Inversão de prioridade**: uma thread de prioridade alta espera um lock de uma de prioridade baixa, que foi preterida por uma de prioridade média.

## Exemplo prático
A visualização abaixo mostra duas threads pegando dois locks. Com A pegando L1 e depois L2, e B pegando L2 e depois L1, a intercalação alternada faz cada uma segurar o lock de que a outra precisa: o grafo de espera ganha um ciclo e o deadlock é detectado. Marque "Corrigir: todos pegam L1 antes de L2" e repita: sem espera circular, o deadlock não ocorre em nenhuma intercalação.

```embed
name: concorrencia/DeadlockViz
```

Agora o mesmo cenário em código. O laboratório simula duas threads. A precisa de Lock 1 e depois Lock 2; B, de Lock 2 e depois Lock 1. A entrada é a ordem de execução dos passos. Cada thread, ao pegar o segundo lock, termina e libera os dois. Compare as ordens.

```embed
name: lab/CodeLab
props:
  title: Deadlock com dois locks
  initialInput: "\"ABABABAB\""
  initialCode: |
    const plano = { A: ['L1', 'L2'], B: ['L2', 'L1'] }
    const dono = {}
    const passo = { A: 0, B: 0 }
    const log = []
    for (const t of input) {
      op()
      if (passo[t] >= 2) { log.push(t + ' já terminou'); continue }
      const lock = plano[t][passo[t]]
      if (dono[lock] === undefined) {
        dono[lock] = t
        passo[t]++
        log.push(t + ' pegou ' + lock)
        if (passo[t] === 2) {
          for (const l of Object.keys(dono)) if (dono[l] === t) delete dono[l]
          log.push(t + ' terminou e liberou tudo')
        }
      } else {
        log.push(t + ' espera ' + lock + ' (de ' + dono[lock] + ')')
      }
    }
    return { terminouA: passo.A === 2, terminouB: passo.B === 2, log }
```

Com `"ABABABAB"`, A pega L1, B pega L2, e depois cada um espera o lock do outro para sempre: nenhum termina. Com `"AAAABBBB"`, A termina antes de B começar e tudo funciona. O defeito só aparece em certas intercalações, por isso é difícil de testar.

Agora a correção por ordem global: se B também pedisse L1 primeiro e L2 depois (`B: ['L1', 'L2']`), o ciclo seria impossível. Altere o `plano` no código e repita a intercalação.

## Armadilhas comuns
- Chamar código desconhecido (callbacks) com um lock em mãos: ele pode pedir outro lock e criar um ciclo.
- Esquecer de liberar o lock em um caminho de erro.
- Travar demais (um lock global para tudo), o que elimina o paralelismo.
- Tentar depurar deadlock "reexecutando": ele depende de temporização. Procure ciclos de espera nos dumps de threads.
- Pedir o mesmo lock duas vezes na mesma thread, em um mutex não reentrante: a thread trava contra si mesma.

## Resumo
- Mutex garante exclusão mútua; semáforo limita acessos a *n*.
- Deadlock exige as quatro condições de Coffman. Ordem global de travas quebra a espera circular.
- Livelock e inanição também impedem progresso, mesmo sem bloqueio total.

## Exercícios
```quiz
type: choice
question: "Qual condição de Coffman a ordem global de aquisição de locks elimina?"
options: ["Exclusão mútua", "Posse e espera", "Não preempção", "Espera circular"]
answer: 3
explanation: "Se todos adquirem os locks na mesma ordem, não é possível formar um ciclo em que cada thread espera a próxima."
```
```quiz
type: boolean
question: "Um semáforo com contador inicial 1 se comporta como um mutex."
answer: true
explanation: "Só uma thread consegue o acquire por vez, e as outras esperam o release."
```
```quiz
type: choice
question: "O que distingue livelock de deadlock?"
options: ["No livelock as threads estão bloqueadas dormindo", "No livelock as threads continuam executando, mas sem progresso útil", "Livelock só ocorre em um núcleo", "Não há diferença"]
answer: 1
explanation: "No deadlock as threads ficam bloqueadas esperando. No livelock continuam ativas, reagindo umas às outras, sem avançar."
```
```quiz
type: short
question: "Quantas condições de Coffman precisam valer ao mesmo tempo para ocorrer um deadlock? (um número)"
accept: [4, quatro]
explanation: "As quatro: exclusão mútua, posse e espera, não preempção e espera circular."
```
