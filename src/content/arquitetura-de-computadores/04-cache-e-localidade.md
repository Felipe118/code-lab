---
title: Cache e localidade de referência
order: 4
level: intermediario
summary: "A hierarquia de memória, como o cache funciona com linhas e por que percorrer dados em ordem pode ser muito mais rápido."
tags: [cache, localidade, hierarquia de memória, desempenho]
---
## O que é o cache
Cache é uma memória pequena e muito rápida, colocada entre a CPU e a RAM, que guarda cópias dos dados usados há pouco. O nome vem do francês *cacher* (esconder): o cache é invisível para o programa, que continua usando endereços normais de memória, e o hardware decide sozinho o que copiar. A ideia de colocar uma memória rápida na frente de uma lenta apareceu em computadores de grande porte nos anos 1960 e hoje está em todos os processadores.

Ela existe porque a CPU é muito mais rápida que a RAM. Um acesso à RAM leva da ordem de 100 nanossegundos, tempo em que a CPU poderia ter executado centenas de instruções. Sem cache, a CPU passaria quase todo o tempo esperando dados.

**Antes de ler:** a lição de CPU (registradores e ciclo de instrução) e a de memória (endereços, arrays).
## O problema: velocidade e capacidade não vêm juntas
Memória rápida é cara e ocupa espaço no chip, por isso é pequena. Memória grande é lenta. Ninguém consegue ter memória grande e rápida ao mesmo tempo. A solução é montar uma **hierarquia**: níveis pequenos e rápidos perto da CPU, e níveis grandes e lentos longe. Ela só funciona porque os programas têm um padrão de acesso previsível.
## Modelo mental
Pense em uma mesa de trabalho (cache), uma estante na sala (RAM) e um arquivo no porão (disco). Você tira da estante vários livros do mesmo assunto de uma vez e deixa na mesa, porque provavelmente vai precisar deles em seguida.

```mermaid
flowchart TB
  R["Registradores: menos de 1 ns, poucas centenas de bytes"] --> L1["Cache L1: cerca de 1 ns, dezenas de KiB"]
  L1 --> L2["Cache L2: poucos ns, centenas de KiB a poucos MiB"]
  L2 --> L3["Cache L3: dezenas de ns, vários MiB"]
  L3 --> RAM["RAM: cerca de 100 ns, GiB"]
  RAM --> D["Disco SSD: dezenas de microssegundos, centenas de GiB"]
```
Os valores são ordens de grandeza típicas e variam de máquina para máquina.
## Como funciona
### Localidade
**Localidade de referência** é a tendência dos programas a reusar dados e a usar dados próximos. Há dois tipos:
- **Localidade temporal**: um dado usado agora tende a ser usado de novo em breve (a variável de um contador de laço).
- **Localidade espacial**: se um endereço foi usado, seus vizinhos tendem a ser usados em seguida (percorrer um array).
### Linhas de cache
O cache não copia um byte por vez. Ele copia **linhas** (*cache lines*), blocos contíguos, tipicamente de 64 bytes. Quando o programa lê o primeiro `int` de 4 bytes de um array, a linha inteira vem para o cache, trazendo junto os 15 vizinhos. Os próximos 15 acessos são **acertos** (*hits*), rápidos. Um acesso que não encontra o dado no cache é uma **falha** (*miss*) e obriga a ir ao nível seguinte, mais lento.
### Quando o cache está cheio
O cache é pequeno, então novas linhas expulsam as antigas. A política mais comum aproxima o LRU (*least recently used*): sai a linha usada há mais tempo. Existem falhas porque o dado nunca foi acessado (obrigatória), porque o cache é pequeno demais para o conjunto de trabalho (capacidade) e porque duas linhas disputam o mesmo lugar (conflito).
### Consequência para o código
Um array de `double` (8 bytes) tem 8 elementos por linha de 64 bytes. Percorrer em ordem faz uma falha a cada 8 acessos. Percorrer pulando de 8 em 8 elementos faz uma falha a cada acesso, quase 8 vezes mais falhas, embora o código faça o mesmo trabalho. Em matrizes guardadas por linhas (a ordem usada por C, Java e JavaScript), percorrer linha por linha usa a localidade espacial, e percorrer coluna por coluna não.
## Exemplo prático
Na visualização abaixo, o cache guarda poucas linhas e usa LRU. Compare o padrão sequencial com o de saltos e, na matriz, a ordem por linhas com a ordem por colunas. Observe a taxa de acerto.

```embed
name: arquitetura-de-computadores/CacheLocalityViz
```

Agora meça o mesmo efeito em código:

```embed
name: lab/CodeLab
props:
  title: Linha por linha ou coluna por coluna
  initialInput: "1000"
  initialCode: |
    const n = input
    const m = new Float64Array(n * n).fill(1)
    function porLinhas() { let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += m[i * n + j]; return s }
    function porColunas() { let s = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) s += m[i * n + j]; return s }
    let t = performance.now(); porLinhas(); const a = performance.now() - t
    t = performance.now(); porColunas(); const b = performance.now() - t
    return { linhas_ms: Math.round(a), colunas_ms: Math.round(b) }
```
As duas funções fazem exatamente `n²` somas, mesmo Big O. Com `n` grande, a versão por colunas costuma ser claramente mais lenta, porque cada acesso cai em uma linha de cache diferente. Os tempos exatos dependem da máquina e do motor JavaScript, então meça no seu computador.
## Armadilhas comuns
- Concluir que dois códigos de mesmo Big O têm o mesmo tempo. Constantes de cache podem ser de 10 vezes ou mais.
- Usar listas ligadas ou muitos objetos pequenos espalhados pela heap quando um array contíguo serviria: cada nó tende a causar uma falha.
- Medir desempenho com poucos dados: se tudo cabe no cache, o efeito some.
- Otimizar sem medir. Use um profiler antes.
## Resumo
- O cache esconde a diferença de velocidade entre CPU e RAM.
- Ele funciona por localidade temporal e espacial.
- Os dados vêm em linhas (tipicamente 64 bytes), então vizinhos vêm de graça.
- Acesso sequencial vence acesso saltado; arrays contíguos vencem estruturas espalhadas.
## Exercícios
```quiz
type: choice
question: "Por que percorrer um array em ordem é rápido?"
options: ["Porque a CPU prevê o valor dos elementos", "Porque cada linha de cache traz vários elementos vizinhos", "Porque arrays ficam nos registradores", "Porque a RAM é mais rápida para arrays"]
answer: 1
explanation: "O cache traz uma linha inteira (cerca de 64 bytes). Os elementos seguintes já estão lá, então viram acertos."
```
```quiz
type: boolean
question: "Dois algoritmos com o mesmo Big O sempre têm tempos de execução parecidos."
answer: false
explanation: "O Big O ignora constantes, e o padrão de acesso à memória pode mudar o tempo por um fator grande."
```
```quiz
type: short
question: "Em uma linha de cache de 64 bytes, quantos inteiros de 4 bytes cabem? (um número)"
accept: [16]
explanation: "64 / 4 = 16 inteiros por linha."
```
```quiz
type: choice
question: "Reler várias vezes a mesma variável de um laço é um exemplo de qual localidade?"
options: ["Espacial", "Temporal", "Física", "Sequencial"]
answer: 1
explanation: "Localidade temporal é reutilizar um dado acessado há pouco. A espacial é usar endereços vizinhos."
```
