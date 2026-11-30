# CoreLab

Ambiente pessoal e local de estudos sobre fundamentos de programação e computação: um livro técnico interativo com lições em Markdown, diagramas, visualizações e exercícios. Roda só no navegador, sem backend.

A spec do projeto está em `.kiro/specs/corelab/` (requisitos, design e tarefas).

## Requisitos

- Node.js 20 ou superior (testado com 22)
- npm

## Como rodar

```bash
npm install      # uma vez
npm run dev      # servidor de desenvolvimento em http://localhost:5173
```

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | Checa tipos e gera o build estático em `dist/` |
| `npm run preview` | Serve o build de `dist/` localmente |
| `npm test` | Roda os testes (Vitest) uma vez |
| `npx vue-tsc --noEmit` | Só checagem de tipos |

## Onde ficam as coisas

```
src/content/trilhas.ts        lista das trilhas (id = nome da pasta)
src/content/<trilha>/*.md     lições em Markdown
src/embeds/registry.ts        visualizações e laboratórios usados nas lições
src/lib/                      frontmatter, markdown, índice de conteúdo
src/composables/              progresso (localStorage) e tema
tests/                        testes de lógica
```

## Escrevendo uma lição

Crie `src/content/<trilha>/NN-nome.md` com frontmatter:

```md
---
title: O que é Big O
order: 1
level: fundamental   # fundamental | intermediario | avancado
summary: Resumo curto da lição.
tags: [complexidade]
---
```

Blocos especiais no corpo:

````md
```mermaid
flowchart LR
  A --> B
```

```embed
name: big-o/GrowthChart
props: { max: 50 }
```

```quiz
type: choice
question: Pergunta?
options: [A, B, C]
answer: 1
explanation: Por quê.
```
````

No YAML dos blocos `quiz` e `embed`, coloque textos entre aspas quando tiverem dois-pontos, `#` ou vírgulas (por exemplo `question: "Qual o custo? Explique"`).

Em diagramas Mermaid, coloque entre aspas o texto de rótulos com parênteses ou símbolos, por exemplo `A -->|"O(n)"| B`. Sem as aspas o Mermaid dá erro de sintaxe.

Arquivos cujo nome começa com `_` são ignorados (rascunhos). Em desenvolvimento, salvar o `.md` atualiza a página.

## Progresso e backup

O progresso, o tema e a última lição ficam no `localStorage` do navegador. Use "Backup do progresso" na página inicial para exportar e importar um arquivo JSON. Limpar os dados do navegador apaga o progresso.

## Estado atual

Implementado:
- navegação por trilhas e lições, Markdown com código destacado e diagramas Mermaid, tema claro/escuro, progresso e backup;
- exercícios (múltipla escolha, verdadeiro/falso, resposta curta) e controles passo a passo para visualizações;
- laboratórios que executam código JavaScript em Web Worker com limite de tempo (`lab/CodeLab` e o contador de operações);
- busca local no cabeçalho (atalho `/`), por lição e por seção.

Conteúdo pronto:
- **Big O** (6 lições): o que é Big O, classes de crescimento, laços e recursão, melhor/médio/pior caso e amortizado, espaço, armadilhas na prática;
- **Algoritmos** (8 lições): busca linear e binária, ordenação (bubble, insertion, merge e quick sort), recursão e backtracking, programação dinâmica, BFS/DFS e Dijkstra, com visualizações passo a passo.

Pendente: conteúdo das demais trilhas (tarefas 11 a 18).

Para escrever lições e criar visualizações, veja `docs/AUTORIA.md`.
