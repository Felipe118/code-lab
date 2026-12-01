---
title: SO - processos, threads e escalonamento
order: 5
level: intermediario
summary: "O que o sistema operacional faz para dividir a CPU entre programas: processos, threads, troca de contexto e algoritmos de escalonamento."
tags: [sistema operacional, processos, threads, escalonamento, round robin]
---
## O que é um sistema operacional
O sistema operacional (SO) é o programa que fica entre os outros programas e o hardware. Ele decide quem usa a CPU, a memória e os dispositivos, e impede que um programa atrapalhe outro. Linux, Windows, macOS e Android são exemplos. A parte central, que roda com privilégio total, chama-se **kernel** (núcleo).

Um **processo** é um programa em execução: o código, sua memória própria (stack, heap), os arquivos abertos e o estado da CPU. Uma **thread** é uma linha de execução dentro de um processo. Todas as threads do mesmo processo compartilham a memória, mas cada uma tem sua própria stack e seus próprios registradores. O **escalonador** (*scheduler*) é a parte do kernel que escolhe qual thread roda em cada núcleo da CPU em cada momento.

**Antes de ler:** as lições de memória (stack e heap) e de CPU (registradores e PC).
## O problema: muitos programas, poucos núcleos
Um computador pode ter dezenas de processos ativos e apenas 4 ou 8 núcleos. Além disso, muitos programas ficam parados esperando o disco, a rede ou o usuário, e não deveriam segurar a CPU. O SO cria a ilusão de que todos rodam ao mesmo tempo, alternando a CPU entre eles tão rápido que ninguém percebe: é a **multitarefa**.
## Modelo mental
Cada processo é uma pessoa em uma sala fechada, com seus papéis (memória) e sua própria tarefa. O SO é o gerente que dá a vez de usar a única máquina de escrever. Threads são várias mãos da mesma pessoa trabalhando nos mesmos papéis: ágeis, mas podem se atrapalhar.

```mermaid
stateDiagram-v2
  [*] --> Pronto
  Pronto --> Executando: "escalonador escolhe"
  Executando --> Pronto: "quantum acabou"
  Executando --> Bloqueado: "espera I/O"
  Bloqueado --> Pronto: "I/O terminou"
  Executando --> [*]: "termina"
```
## Como funciona
### Estados e troca de contexto
Uma thread está em um de três estados: **pronta** (pode rodar, aguarda a vez), **executando** ou **bloqueada** (espera algo externo). Para tirar uma thread da CPU e pôr outra, o kernel faz uma **troca de contexto** (*context switch*): salva os registradores e o PC da thread atual, carrega os da próxima e continua. Isso tem custo, de microssegundos, e pode esvaziar caches. Trocar de thread no mesmo processo é mais barato que trocar de processo, porque a memória é a mesma.
### Processo contra thread
Processos são isolados: um erro em um não derruba o outro, mas conversar entre eles exige mecanismos explícitos (pipes, sockets, memória compartilhada). Threads compartilham memória, então se comunicam com facilidade, e por isso mesmo podem corromper dados com acessos simultâneos (*race conditions*, tema da trilha de Concorrência).
### Escalonamento
O escalonador segue uma política. Algumas clássicas:
- **FCFS** (*first come, first served*): quem chega primeiro roda até acabar. Simples, mas um trabalho longo faz os curtos esperarem (efeito comboio).
- **SJF** (*shortest job first*): roda primeiro o trabalho mais curto. Minimiza o tempo médio de espera, mas exige saber a duração e pode deixar trabalhos longos sem rodar (inanição).
- **Round robin**: cada thread recebe uma fatia de tempo fixa, o **quantum**, e vai para o fim da fila se não terminou. É justo e responsivo. Quantum muito pequeno gasta tempo em trocas de contexto, e muito grande vira FCFS.
- **Prioridades**: threads mais importantes rodam antes. Para evitar inanição, o SO aumenta a prioridade de quem espera muito (*aging*).

**Exemplo com round robin, quantum 2.** Processos A (5 unidades), B (3) e C (1), todos presentes no instante 0. A roda de 0 a 2 (faltam 3). B roda de 2 a 4 (falta 1). C roda de 4 a 5 e termina. A roda de 5 a 7 (falta 1). B roda de 7 a 8 e termina. A roda de 8 a 9 e termina. Os tempos de término são C=5, B=8, A=9.
## Exemplo prático
Na visualização abaixo, troque o algoritmo e o quantum, e altere chegada e duração dos processos. Acompanhe a fila de prontos, a linha do tempo, as trocas de contexto e as médias de espera. Com A=5, B=3, C=1 e quantum 2, você reproduz o exemplo do texto.

```embed
name: arquitetura-de-computadores/SchedulerViz
```

Agora um simulador de round robin em código:

```embed
name: lab/CodeLab
props:
  title: Simulador de round robin
  initialInput: "2"
  initialCode: |
    const quantum = input
    const fila = [{ n: 'A', falta: 5 }, { n: 'B', falta: 3 }, { n: 'C', falta: 1 }]
    let t = 0
    const fim = {}
    while (fila.length) {
      op()
      const p = fila.shift()
      const uso = Math.min(quantum, p.falta)
      t += uso
      p.falta -= uso
      if (p.falta > 0) fila.push(p); else fim[p.n] = t
    }
    return fim
```
Com quantum 2 o retorno é `{ C: 5, B: 8, A: 9 }`, igual à conta acima. Teste quantum 1 e quantum 10 e compare: com 10 o resultado vira o de FCFS (`A: 5, B: 8, C: 9`).
## Armadilhas comuns
- Criar muitas threads achando que acelera tudo: acima do número de núcleos, só se ganha quando as threads esperam I/O, e há custo de memória e de trocas.
- Confundir concorrência (várias tarefas em andamento) com paralelismo (várias rodando no mesmo instante, em núcleos diferentes).
- Supor uma ordem de execução entre threads. O escalonador decide, e ela muda a cada execução.
- Ignorar a inanição em políticas por prioridade.
## Resumo
- Processo: programa em execução com memória isolada. Thread: linha de execução que divide a memória do processo.
- O escalonador escolhe quem usa cada núcleo. A troca de contexto salva e restaura o estado e custa tempo.
- FCFS, SJF, round robin e prioridades trocam justiça, responsividade e vazão.
## Exercícios
```quiz
type: choice
question: "O que threads do mesmo processo compartilham?"
options: ["A stack e os registradores", "A memória (heap) e os arquivos abertos", "Nada", "Apenas o PC"]
answer: 1
explanation: "Cada thread tem stack e registradores próprios, mas todas veem o mesmo espaço de memória e os mesmos arquivos do processo."
```
```quiz
type: choice
question: "Qual problema o round robin com quantum muito grande causa?"
options: ["Inanição por prioridade", "Comportamento parecido com FCFS", "Mais trocas de contexto", "Perda de memória"]
answer: 1
explanation: "Com quantum maior que a duração dos trabalhos, cada um termina antes de ser interrompido, o que equivale a FCFS."
```
```quiz
type: boolean
question: "Uma troca de contexto não tem custo, pois é feita pelo hardware."
answer: false
explanation: "O kernel precisa salvar e restaurar registradores e pode perder dados do cache. O custo é pequeno, mas se soma quando as trocas são frequentes."
```
```quiz
type: short
question: "Em round robin com quantum 2, processos A=5, B=3, C=1: em que instante A termina? (um número)"
accept: [9]
explanation: "A roda 0-2, 5-7 e 8-9, e termina no instante 9 (B termina em 8 e C em 5)."
```
