# Guia de autoria do CoreLab

Como escrever lições, usar os blocos especiais e criar novas visualizações e laboratórios.

## 1. Onde fica cada coisa

```
src/content/trilhas.ts        trilhas (id = nome da pasta)
src/content/<trilha>/NN-nome.md   lições
src/embeds/<trilha>/*.vue     visualizações e laboratórios específicos de um assunto
src/embeds/registry.ts        registro dos embeds (nome usado no Markdown)
src/components/controls/      peças reutilizáveis (StepControls, LineChart)
src/components/lab/CodeLab.vue    laboratório genérico de código
src/lib/algorithms/           algoritmos que geram passos (funções puras, com testes)
```

Para criar uma trilha nova, adicione uma entrada em `src/content/trilhas.ts` e uma pasta com o mesmo `id` em `src/content/`. Uma pasta sem registro faz o app falhar com uma mensagem clara.

## 2. Estrutura de uma lição

Arquivo `src/content/<trilha>/NN-nome-em-kebab-case.md`. O número do arquivo é só organização; a ordem real vem do campo `order`. Arquivos que começam com `_` são rascunhos e não aparecem.

### Frontmatter

```yaml
---
title: Busca binária
order: 2
level: intermediario    # fundamental | intermediario | avancado
summary: "Resumo de uma ou duas linhas."
tags: [busca, complexidade]
---
```

**Regra de ouro do YAML:** coloque entre aspas qualquer texto que tenha dois-pontos (`:`), `#` ou vírgulas. O `summary` quase sempre precisa de aspas.

### Estrutura do conteúdo

Cada lição segue esta ordem (nomes de seção podem variar, mas **"O que é" vem sempre primeiro**):

1. **O que é**: define o conceito principal em linguagem simples, antes de qualquer problema ou código. Responde: o que é, para que serve, de onde vem a ideia (nome, autor ou origem, quando relevante) e o que o leitor precisa saber antes (pré-requisitos).
2. **O problema** (motivação): por que o assunto existe.
3. **Modelo mental**: a ideia central em linguagem simples, com diagrama quando ajudar.
4. **Como funciona** (detalhamento técnico): o funcionamento em prosa, passo a passo, e **por que ele funciona**. Só depois entram código, fórmulas e visualizações, que complementam a explicação e não a substituem.
5. **Exemplo prático**: um caso real ou código executável.
6. **Armadilhas comuns**: erros típicos e o que evitar.
7. **Resumo**: lista curta do que ficar.
8. **Exercícios**: no mínimo três blocos `quiz`.

Exemplo de abertura:

```md
## O que é o algoritmo de Dijkstra

O algoritmo de Dijkstra calcula o caminho de menor custo entre um vértice de origem
e todos os outros de um grafo com pesos não negativos nas arestas. Foi publicado por
Edsger Dijkstra em 1959. Ele é a base de rotas em mapas e de protocolos de roteamento
de redes.

Antes de ler, é útil saber o que é um grafo (vértices ligados por arestas) e a
diferença entre contar arestas e somar pesos.
```

Termos técnicos novos (grafo, vértice, relaxamento, inversão, estável...) são definidos no ponto em que aparecem pela primeira vez, ou a lição aponta onde foram definidos.

Use `##` para as seções principais e `###` para subseções. Esses dois níveis formam o sumário lateral. Não use `#` no corpo (o título vem do frontmatter).

## 3. Blocos especiais

Todos são blocos de código cercados (três crases). Funcionam em qualquer editor de Markdown e aparecem como código se o app não os reconhecer.

### `mermaid`: diagramas

````md
```mermaid
flowchart TD
  A["Início"] --> B{"Condição?"}
  B -->|"sim"| C["Faz algo"]
  B -->|"não"| D["Termina"]
```
````

- **Coloque entre aspas** o texto de todos os nós e rótulos de seta: `A["texto"]`, `-->|"O(n)"|`. Sem aspas, parênteses e símbolos quebram o Mermaid.
- Os diagramas acompanham o tema claro/escuro.
- Um diagrama inválido aparece como aviso com o código-fonte, sem quebrar a lição.

### `quiz`: exercícios

Três tipos. Coloque as strings entre aspas duplas.

````md
```quiz
type: choice
question: "Qual a complexidade da busca binária?"
options: ["O(n)", "O(log n)", "O(n log n)"]
answer: 1            # índice da opção correta, começando em 0
explanation: "A cada passo o espaço de busca cai pela metade."
```

```quiz
type: boolean
question: "A busca binária exige dados ordenados."
answer: true
explanation: "Sem ordem, não dá para descartar metade."
```

```quiz
type: short
question: "Quantas comparações no pior caso para 1.024 itens? (um número)"
accept: [11]          # respostas aceitas; sem distinção de acento ou caixa
explanation: "floor(log2 1024) + 1 = 11."
```
````

- `explanation` é obrigatória e aparece depois da resposta.
- Cada quiz tem um id estável baseado na posição dentro da lição (`trilha/lição#0`, `#1`...). **Reordenar ou remover quizzes mistura o histórico** de acertos salvo para aquela lição.
- Erros de formato aparecem como aviso no lugar do exercício, com a causa.

### `embed`: visualizações e laboratórios

````md
```embed
name: algoritmos/BinarySearchViz
props: { size: 16 }
```
````

`name` é a chave em `src/embeds/registry.ts`. `props` é opcional e vira as props do componente. Para valores longos (como código), use YAML em bloco:

````md
```embed
name: lab/CodeLab
props:
  title: Conte as operações
  initialInput: "1000"
  initialCode: |
    let soma = 0
    for (let i = 1; i <= input; i++) { soma += i; op() }
    return soma
```
````

Embeds disponíveis:

| Nome | Para quê | Props principais |
|---|---|---|
| `lab/CodeLab` | Editor de código com execução isolada | `initialCode`, `initialInput`, `title`, `timeoutMs` |
| `big-o/GrowthChart` | Compara curvas de crescimento | `max`, `curves` |
| `big-o/OpCounterLab` | Mede operações do seu código em vários `n` | nenhuma |
| `algoritmos/BinarySearchViz` | Busca binária passo a passo | `size`, `target` |
| `algoritmos/SortingViz` | Bubble, insertion, merge e quick sort | `algorithm` (bubble, insertion, merge, quick), `size`, `input` (random, sorted, reversed) |
| `algoritmos/GraphTraversalViz` | BFS, DFS e Dijkstra em um grafo de 8 vértices | `algorithm` (bfs, dfs, dijkstra), `start`, `target` |
| `algoritmos/DPTableViz` | Tabela da maior subsequência comum | `a`, `b` (até 9 caracteres) |
| `estruturas-de-dados/HashTableViz` | Inserção em hash table com encadeamento, colisões e redimensionamento | `keys`, `capacity`, `maxLoadFactor` |
| `estruturas-de-dados/BSTViz` | Inserir e remover em BST, com opção de balanceamento AVL e rotações | `keys`, `balanced` |
| `estruturas-de-dados/HeapViz` | Min-heap como árvore e como array (inserir sobe, extrair desce) | `values` |
| `estruturas-de-dados/LinkedListViz` | Lista simplesmente ligada com `head`: inserir, buscar e remover | `values` |

Um `name` que não existe no registro mostra um aviso no lugar do componente.

## 4. Como o `CodeLab` executa código

O código é o **corpo de uma função** JavaScript, executado em um Web Worker com limite de tempo (2 s por padrão). Variáveis disponíveis:

| Nome | O que é |
|---|---|
| `input` | A entrada, lida como JSON (`10`, `"texto"`, `[3, 1, 2]`) |
| `op(k = 1)` | Conta `k` operações. Aparece como "operações contadas" |
| `console.log` | Saída exibida no painel (até 200 linhas) |

O valor de `return` aparece como "Retorno". `fetch`, `XMLHttpRequest`, `WebSocket` e `importScripts` ficam indisponíveis. Não há `async`: funções assíncronas são rejeitadas.

## 5. Criar uma visualização passo a passo

1. **Escreva o algoritmo como função pura** que devolve todos os passos de uma vez. Exemplo: `src/lib/algorithms/search.ts` com `binarySearchSteps(values, target): BinarySearchStep[]`. Cada passo é um retrato do estado (limites, índice atual, contadores, mensagem).
2. **Teste a função** em `tests/` (resultado final, contadores, casos de borda).
3. **Crie o componente** em `src/embeds/<trilha>/MinhaViz.vue`:
   - gere os passos com `computed`;
   - use `useStepper(steps)` para reproduzir, pausar, avançar, voltar, reiniciar e controlar a velocidade;
   - use `<StepControls>` para os botões;
   - desenhe só `current` (o passo atual);
   - mostre o estado relevante (contadores, ponteiros) e uma mensagem em texto com `aria-live`.
4. **Registre** em `src/embeds/registry.ts` com `defineAsyncComponent`.
5. **Use** na lição com um bloco `embed`.

Regras da interface:

- Use apenas as variáveis de `src/styles/tokens.css` para cores (as visualizações herdam os dois temas).
- Não dependa só de cor para comunicar estado: use também texto, rótulo ou forma.
- Com `prefers-reduced-motion`, o `useStepper` desliga a reprodução automática e mantém só o avanço manual. Não force animações por conta própria.
- Limite o tamanho da entrada para que o número de passos não passe de alguns milhares.

Para gráficos, reaproveite `components/controls/LineChart.vue` (aceita escala linear ou logarítmica) e as funções de `src/lib/chart.ts` e `src/lib/complexity.ts`.

## 6. Checklist de qualidade de uma lição

- [ ] Frontmatter completo e `summary` entre aspas.
- [ ] Abre com a seção **"O que é"** (definição, para que serve, origem, pré-requisitos), antes de qualquer problema ou código.
- [ ] Explica o funcionamento em prosa, passo a passo, e por que funciona, antes do código e da visualização.
- [ ] Todo termo técnico novo é definido onde aparece (ou aponta a lição que o define).
- [ ] Segue a estrutura: o que é, problema, modelo mental, como funciona, exemplo, armadilhas, resumo, exercícios.
- [ ] Pelo menos um recurso não textual (diagrama, visualização ou laboratório) quando o assunto permite.
- [ ] No mínimo três exercícios, com explicação que ensina (não só "a resposta é B").
- [ ] Números e fórmulas conferidos (rode o código dos exemplos ou faça a conta).
- [ ] Texto em português, em frases curtas, sem jargão sem definição.
- [ ] Rótulos do Mermaid entre aspas.
- [ ] Todos os embeds usados existem no registro.
- [ ] Abri a lição no navegador, nos dois temas, e nada quebrou.
- [ ] `npm test` passa. O teste `tests/lessons.test.ts` confere automaticamente que todas as lições renderizam sem erro, têm 3+ exercícios, usam embeds registrados e **abrem com `## O que é ...` seguido de pelo menos 300 caracteres de texto** antes de qualquer código, diagrama, embed ou exercício.

## 7. Referências externas

Para lições que se baseiam em uma fonte (por exemplo, Design Patterns e refatoração com base no refactoring.guru, conforme o Requisito 9), escreva o texto, os exemplos e os exercícios com suas próprias palavras, nunca copiando ou traduzindo trechos, e inclua os links em uma seção **Referências** no fim da lição.
