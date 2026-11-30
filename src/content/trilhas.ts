import type { Track } from '@/lib/types'

/** Trilhas na ordem em que aparecem no app. O id é o nome da pasta em src/content/. */
export const tracks: readonly Track[] = [
  {
    id: 'big-o',
    title: 'Big O',
    description: 'Como medir e comparar o custo de algoritmos conforme a entrada cresce.',
    icon: '📈',
  },
  {
    id: 'algoritmos',
    title: 'Algoritmos',
    description: 'Busca, ordenação, recursão, programação dinâmica e grafos.',
    icon: '🧮',
  },
  {
    id: 'estruturas-de-dados',
    title: 'Estruturas de Dados',
    description: 'Arrays, listas, hash tables, árvores, heaps e grafos por dentro.',
    icon: '🧱',
  },
  {
    id: 'arquitetura-de-computadores',
    title: 'Arquitetura de Computadores',
    description: 'Bits, memória, CPU, cache e o que o sistema operacional faz por você.',
    icon: '🖥️',
  },
  {
    id: 'concorrencia',
    title: 'Concorrência e Paralelismo',
    description: 'Threads, race conditions, locks, event loop e modelos de execução.',
    icon: '🔀',
  },
  {
    id: 'redes',
    title: 'Redes',
    description: 'Camadas, IP, DNS, TCP/UDP e TLS.',
    icon: '🌐',
  },
  {
    id: 'api-rest-http',
    title: 'APIs REST e HTTP',
    description: 'Métodos, status, cache, cabeçalhos, CORS e design de recursos.',
    icon: '🔌',
  },
  {
    id: 'banco-de-dados',
    title: 'Banco de Dados',
    description: 'Modelo relacional, índices, transações, isolamento e NoSQL.',
    icon: '🗄️',
  },
  {
    id: 'engenharia-de-software',
    title: 'Engenharia de Software',
    description: 'Qualidade, SOLID, Design Patterns e arquitetura de software.',
    icon: '🏗️',
  },
  {
    id: 'front-end',
    title: 'Front-end',
    description: 'Renderização do navegador, DOM, event loop, reatividade e performance.',
    icon: '🎨',
  },
  {
    id: 'system-design',
    title: 'System Design',
    description: 'Escalabilidade, cache, filas, consistência e estudos de caso.',
    icon: '🧭',
  },
]

export function getTrack(id: string): Track | undefined {
  return tracks.find((track) => track.id === id)
}
