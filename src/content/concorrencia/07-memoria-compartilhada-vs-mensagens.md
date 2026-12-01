---
title: Memória compartilhada vs troca de mensagens
order: 7
level: avancado
summary: "Os dois grandes modelos de comunicação entre tarefas concorrentes: compartilhar dados protegidos por travas ou enviar mensagens entre donos isolados (CSP, atores, workers)."
tags: [memória compartilhada, troca de mensagens, atores, CSP, SharedArrayBuffer, workers]
---
## O que é comunicação entre tarefas concorrentes
Quando duas tarefas concorrentes precisam cooperar, elas precisam trocar informação. Existem dois modelos básicos. Na **memória compartilhada**, as tarefas leem e escrevem as mesmas variáveis, e usam travas ou operações atômicas para não se atrapalhar. Na **troca de mensagens** (*message passing*), cada tarefa tem dados próprios e a comunicação ocorre enviando mensagens por canais ou caixas de entrada; ninguém acessa o dado de outro diretamente.

A escolha determina onde nascem os bugs e como o sistema escala. Memória compartilhada é o modelo natural do hardware (todos os núcleos veem a mesma RAM). A troca de mensagens vem de duas linhas de pesquisa: CSP (*Communicating Sequential Processes*, Tony Hoare, 1978), base dos canais de Go, e o modelo de **atores** (Carl Hewitt, 1973), usado em Erlang e Akka. O mesmo princípio aparece em sistemas distribuídos, onde não existe memória comum, só rede.

**Antes de ler:** as lições anteriores desta trilha, em especial "Race conditions e atomicidade", "Locks, semáforos e deadlock" e "Produtor-consumidor e filas limitadas" (um canal é, na prática, uma fila entre produtor e consumidor).

## O problema: como compartilhar sem se machucar
Race conditions e deadlocks nascem do **estado mutável compartilhado**: dois lugares podem alterar o mesmo dado e é preciso coordenar. Cada modelo ataca isso de um jeito: o primeiro mantém o compartilhamento e disciplina o acesso; o segundo remove o compartilhamento e disciplina a comunicação.

## Modelo mental
Memória compartilhada é um quadro-branco numa sala em que todos escrevem: rápido, mas exige regras para não escreverem sobre a anotação do outro (as travas). Troca de mensagens é um escritório em que cada pessoa tem sua mesa e a comunicação é por e-mail: mais lento por mensagem, mas ninguém mexe nos papéis de ninguém.

```mermaid
flowchart LR
  subgraph SH["Memória compartilhada"]
    T1["Thread 1"] --> D[("Dado + lock")]
    T2["Thread 2"] --> D
  end
  subgraph MP["Troca de mensagens"]
    A1["Tarefa A (dono do dado)"]
    A2["Tarefa B"]
    A2 -->|"mensagem: soma 1"| A1
    A1 -->|"resposta: valor"| A2
  end
```

## Como funciona
### Memória compartilhada
As threads acessam os mesmos objetos. Para correção:
- **Locks**: exclusão mútua nas regiões críticas.
- **Operações atômicas**: `compare-and-swap` e similares, sem travar.
- **Modelo de memória**: regras da linguagem e da CPU sobre quando uma escrita fica visível a outra thread. Sem sincronização, o compilador e a CPU podem reordenar instruções, e uma thread pode ver valores antigos.

Vantagens: sem cópia de dados e baixa latência. Desvantagens: raciocinar sobre todas as intercalações é difícil, e deadlocks e races são fáceis de introduzir.

### Troca de mensagens
Cada dado tem **um dono**: só a tarefa dona o altera. Quem quer uma mudança envia uma mensagem. A tarefa dona processa as mensagens uma por vez, de uma caixa de entrada (no modelo de atores) ou lendo de um canal (CSP). Como só uma tarefa mexe no dado, e uma mensagem por vez, não há corrida sobre ele.

Por que funciona: transforma a coordenação de "todos acessam com cuidado" em "um acessa, os outros pedem". A serialização das mensagens faz o papel do lock, mas fica embutida na estrutura.

Vantagens: isolamento, menos deadlock, e o mesmo modelo serve para threads, processos e máquinas diferentes. Desvantagens: custo de copiar ou serializar mensagens, latência, e novos problemas (mensagens perdidas ou fora de ordem em redes, caixas de entrada que crescem sem limite, deadlock por espera circular de respostas).

O lema de Go resume o espírito: não se comunique compartilhando memória; compartilhe memória comunicando-se.

### Na plataforma web
O JavaScript oferece os dois modelos:

```ts
// 1) Mensagens: Web Worker; os dados são copiados (structured clone)
worker.postMessage({ tipo: 'somar', valor: 1 })

// 2) Memória compartilhada: SharedArrayBuffer + Atomics
const memoria = new Int32Array(new SharedArrayBuffer(4))
Atomics.add(memoria, 0, 1)            // incremento atômico
Atomics.wait(memoria, 0, 0)           // espera por mudança (só em workers)
```

`SharedArrayBuffer` exige que a página seja servida com cabeçalhos de isolamento de origem (cross-origin isolation), por causa de ataques de temporização à CPU como o Spectre.

### Escolhendo
- Dados grandes e acesso muito frequente, dentro de uma máquina: memória compartilhada, com cuidado.
- Componentes independentes, falhas que não devem se propagar, ou distribuição entre máquinas: mensagens.
- Em qualquer caso, minimize o estado mutável compartilhado. Dados imutáveis podem ser compartilhados sem risco.

## Exemplo prático
O laboratório implementa um contador dono-único. Em vez de várias tarefas alterarem `valor`, elas enfileiram mensagens, e um "ator" as processa em ordem. O resultado é correto qualquer que seja a ordem em que chegam, o que o contador compartilhado sem trava da lição de race conditions não garantia.

```embed
name: lab/CodeLab
props:
  title: Contador como ator
  initialInput: "[\"A\", \"B\", \"A\", \"B\", \"A\", \"B\"]"
  initialCode: |
    // caixa de entrada do ator: quem enviou cada pedido de soma
    const caixa = [...input]
    let valor = 0                // só o ator mexe nisso
    const processadas = []
    while (caixa.length) {
      op()
      const remetente = caixa.shift()
      valor += 1                 // uma mensagem por vez
      processadas.push(remetente + ' -> ' + valor)
    }
    return { valor, processadas }
```

Qualquer lista de remetentes de tamanho 6 termina em 6. O custo é a fila e o encaminhamento de mensagens, e o ator vira um gargalo se for o único dono de um dado muito disputado.

## Armadilhas comuns
- Achar que mensagens eliminam todo bug de concorrência. Continuam possíveis deadlock (A espera resposta de B, que espera resposta de A) e ordens inesperadas entre mensagens de remetentes diferentes.
- Caixas de entrada sem limite: o mesmo risco do buffer sem limite da lição anterior.
- Enviar objetos enormes por mensagem: a cópia custa. Em workers, use transferência (`transferable`) quando possível.
- Misturar os dois modelos sem critério, deixando "só um pouquinho" de estado compartilhado fora de proteção.
- Em memória compartilhada, supor que uma escrita se torna visível imediatamente a outras threads sem sincronização.

## Resumo
- Memória compartilhada: acesso direto e rápido, exige travas ou atômicos, e é fácil errar.
- Troca de mensagens: dono único por dado, comunicação explícita, isolamento e escala para vários processos e máquinas.
- CSP (canais) e atores são as duas formas clássicas de troca de mensagens.
- Reduzir o estado mutável compartilhado é o princípio que une as duas abordagens.

## Exercícios
```quiz
type: choice
question: "Qual a ideia central do modelo de atores?"
options: ["Todos os atores escrevem em um mesmo buffer", "Cada ator é dono do seu estado e só se comunica por mensagens", "Atores compartilham variáveis globais protegidas por locks", "Cada ator roda em uma máquina diferente"]
answer: 1
explanation: "O estado é privado do ator. A coordenação acontece por mensagens processadas uma por vez."
```
```quiz
type: boolean
question: "Troca de mensagens elimina a possibilidade de deadlock."
answer: false
explanation: "Se A espera a resposta de B e B espera a resposta de A, ambos ficam parados. O risco muda de forma, mas não desaparece."
```
```quiz
type: choice
question: "Em um Web Worker, o que acontece com os dados enviados por postMessage?"
options: ["São compartilhados diretamente por referência", "São copiados (structured clone), ou transferidos", "São apagados do remetente sempre", "Só strings são aceitas"]
answer: 1
explanation: "Por padrão, o dado é copiado. Objetos transferíveis, como ArrayBuffer, podem ser movidos sem cópia."
```
```quiz
type: choice
question: "Para um contador atualizado por muitas threads em uma mesma máquina, com poucas operações por atualização, qual escolha costuma ser mais simples e rápida?"
options: ["Enviar uma mensagem por incremento a um ator", "Operação atômica de incremento", "Um lock global para o programa inteiro", "Dividir em processos separados"]
answer: 1
explanation: "Um incremento atômico é uma única instrução de hardware, sem fila nem trava. Mensagens ficam melhor para estado mais complexo ou distribuído."
```
