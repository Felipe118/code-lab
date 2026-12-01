---
title: Memória virtual e paginação
order: 6
level: avancado
summary: "Como o SO dá a cada processo um espaço de endereços próprio com páginas, tabelas de páginas, TLB e page faults."
tags: [memória virtual, paginação, TLB, page fault, swap]
---
## O que é memória virtual
Memória virtual é a técnica pela qual cada processo enxerga um espaço de endereços próprio e contínuo, enquanto o hardware e o sistema operacional traduzem esses **endereços virtuais** para **endereços físicos**, as posições reais na RAM. O processo nunca vê a RAM de verdade. A ideia surgiu no computador Atlas, da Universidade de Manchester, no início dos anos 1960, e hoje todo SO de uso geral a usa.

Ela serve para três coisas. Primeiro, **isolamento**: um processo não consegue ler a memória de outro, porque o endereço dele simplesmente não é mapeado. Segundo, **simplicidade**: cada programa pode assumir que tem a memória toda, sem se preocupar com onde ela está de fato. Terceiro, **capacidade**: partes pouco usadas podem ficar no disco, e o conjunto dos processos pode somar mais memória do que a RAM tem.

**Antes de ler:** as lições de memória (stack e heap), de binário (hexadecimal), de cache e de processos.
## O problema
Se os processos usassem endereços físicos diretamente, cada programa teria de saber onde foi carregado, um bug em um poderia sobrescrever outro, e a memória livre se fragmentaria em buracos grandes demais para novos programas. Era preciso um nível de indireção entre o que o programa usa e o que a RAM contém.
## Modelo mental
Pense em um prédio com números de apartamento próprios em cada andar, mas com uma tabela na portaria que diz em que apartamento real cada número lógico está. Cada morador usa só os números lógicos; a portaria faz a conversão.

```mermaid
flowchart LR
  A["Endereço virtual: página + deslocamento"] --> B["MMU consulta a TLB"]
  B -->|"acerto"| D["Endereço físico: quadro + deslocamento"]
  B -->|"falha"| C["Percorre a tabela de páginas"]
  C -->|"página presente"| D
  C -->|"página ausente"| E["Page fault: o SO traz do disco"]
  E --> D
```
## Como funciona
### Páginas e quadros
A memória é dividida em blocos de tamanho fixo. No espaço virtual eles se chamam **páginas**, e na RAM, **quadros** (*frames*). O tamanho comum é 4 KiB (4096 bytes = 2^12). Como 4096 é potência de 2, um endereço se divide em duas partes: os bits altos são o **número da página** e os 12 bits baixos são o **deslocamento** dentro dela.

Exemplo: o endereço virtual `0x12345` tem deslocamento `0x345` (os 3 últimos dígitos hexadecimais são 12 bits) e número de página `0x12`. Se a tabela mapeia a página `0x12` para o quadro `0x80`, o endereço físico é `0x80345`. O deslocamento passa igual.
### Tabela de páginas
Cada processo tem uma **tabela de páginas**, mantida pelo SO, com uma entrada por página: em qual quadro está, se está presente na RAM e quais permissões tem (leitura, escrita, execução). Em um espaço de 32 bits com páginas de 4 KiB, há 2^20 = 1.048.576 páginas. Em 64 bits uma tabela plana seria enorme, então usam-se tabelas **em vários níveis**, que só criam as partes do espaço realmente usadas.
### MMU e TLB
A tradução é feita pelo hardware, a **MMU** (*memory management unit*), a cada acesso à memória. Consultar a tabela na RAM tornaria cada acesso várias vezes mais lento, então a MMU guarda traduções recentes em um cache pequeno e rápido, a **TLB** (*translation lookaside buffer*). Acerto na TLB traduz em poucos pulsos de clock. Falha na TLB obriga a percorrer a tabela.
### Page fault e swap
Se a entrada indica que a página não está na RAM, ocorre um **page fault** (falta de página): a CPU interrompe o programa e chama o kernel. Ele pode alocar um quadro zerado (alocação sob demanda: o SO só dá memória real quando a página é tocada pela primeira vez), carregar a página de um arquivo, ou trazê-la da área de **swap** em disco. Se não houver quadro livre, o SO escolhe uma página para despejar (aproximando LRU), gravando-a em disco se tiver sido modificada. Um acesso que exige disco é milhares de vezes mais lento que um à RAM. Quando o conjunto de páginas em uso não cabe na RAM, o sistema passa o tempo trocando páginas e quase não avança: é o ***thrashing***.
### Efeito nas aplicações
Um acesso a um endereço não mapeado ou sem permissão gera falha de proteção, e o SO encerra o processo (o conhecido *segmentation fault*). Alocar 1 GiB com `malloc` quase sempre tem sucesso na hora, porque só reserva espaço virtual. A memória real é consumida conforme as páginas são tocadas.
## Exemplo prático
```embed
name: lab/CodeLab
props:
  title: Traduzindo endereços
  initialInput: "74565"
  initialCode: |
    // 74565 = 0x12345; páginas de 4 KiB
    const TAM = 4096
    const tabela = { 0x12: 0x80, 0x13: 0x2a }
    const pagina = Math.floor(input / TAM)
    const desloc = input % TAM
    op()
    if (!(pagina in tabela)) return 'page fault na página 0x' + pagina.toString(16)
    const fisico = tabela[pagina] * TAM + desloc
    return '0x' + fisico.toString(16)
```
Com a entrada 74565 (0x12345) o retorno é `0x80345`. Troque por 4096 e ocorre um page fault, porque a página 1 não está na tabela.
## Armadilhas comuns
- Confundir memória alocada (virtual) com memória usada de fato (residente). Monitores mostram as duas.
- Percorrer muito mais dados do que cabem na RAM, em padrão aleatório: causa thrashing.
- Achar que a memória virtual torna a RAM desnecessária. Ela só esconde a falta, ao custo de lentidão.
- Esquecer que cada acesso exige tradução: a localidade ajuda também a TLB.
## Resumo
- Endereços virtuais são traduzidos para físicos por página, com tabelas por processo.
- Endereço virtual = número da página + deslocamento. O deslocamento não muda na tradução.
- A TLB guarda traduções recentes e evita consultar a tabela a cada acesso.
- Page fault: página ausente. O SO a traz do disco ou cria sob demanda. Excesso de faltas leva ao thrashing.
## Exercícios
```quiz
type: choice
question: "Qual é um benefício direto da memória virtual?"
options: ["Aumentar o clock da CPU", "Isolar a memória de cada processo", "Eliminar o cache", "Evitar o uso de ponteiros"]
answer: 1
explanation: "Cada processo só enxerga os endereços mapeados na sua tabela de páginas, então não alcança a memória dos outros."
```
```quiz
type: short
question: "Com páginas de 4 KiB, quantos bits tem o deslocamento? (um número)"
accept: [12]
explanation: "4 KiB = 4096 = 2^12, então são necessários 12 bits para endereçar um byte dentro da página."
```
```quiz
type: boolean
question: "Um page fault sempre significa que o programa tem um erro."
answer: false
explanation: "É um evento normal. Ocorre, por exemplo, no primeiro acesso a uma página alocada sob demanda ou ao trazer uma página do swap. Só vira erro quando o endereço não é válido."
```
```quiz
type: choice
question: "Para que serve a TLB?"
options: ["Guardar o código do programa", "Guardar traduções recentes de endereços virtuais", "Guardar as páginas em disco", "Escolher o próximo processo a rodar"]
answer: 1
explanation: "A TLB é um cache de traduções página para quadro. Sem ela cada acesso à memória exigiria consultar a tabela de páginas na RAM."
```
