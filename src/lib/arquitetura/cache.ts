export interface CacheConfig {
  /** Elementos que cabem em uma linha de cache. */
  lineSize: number
  /** Quantidade de linhas do cache (totalmente associativo, política LRU). */
  lines: number
}

export interface CacheStep {
  /** Quantos acessos já foram feitos (0 no passo inicial). */
  index: number
  /** Endereço (índice do elemento) acessado neste passo; null no passo inicial. */
  address: number | null
  /** Número da linha de memória do endereço; null no passo inicial. */
  line: number | null
  /** true = acerto, false = falha, null no passo inicial. */
  hit: boolean | null
  /** Linha expulsa neste passo, se houve. */
  evicted: number | null
  /** Linhas no cache, da menos recente para a mais recente. */
  cache: number[]
  hits: number
  misses: number
  done: boolean
  message: string
}

/** Simula uma sequência de acessos em um cache totalmente associativo com LRU. */
export function cacheSteps(accesses: readonly number[], config: CacheConfig): CacheStep[] {
  const lineSize = Math.max(1, Math.floor(config.lineSize))
  const capacity = Math.max(1, Math.floor(config.lines))
  const cache: number[] = []
  let hits = 0
  let misses = 0

  const steps: CacheStep[] = [
    {
      index: 0,
      address: null,
      line: null,
      hit: null,
      evicted: null,
      cache: [],
      hits,
      misses,
      done: accesses.length === 0,
      message: 'O cache começa vazio. Cada acesso traz uma linha inteira da memória.',
    },
  ]

  accesses.forEach((address, i) => {
    const line = Math.floor(address / lineSize)
    const position = cache.indexOf(line)
    let evicted: number | null = null
    let message: string

    if (position >= 0) {
      hits += 1
      cache.splice(position, 1)
      cache.push(line)
      message = `Endereço ${address} (linha ${line}): acerto. A linha já estava no cache.`
    } else {
      misses += 1
      if (cache.length >= capacity) evicted = cache.shift() ?? null
      cache.push(line)
      message =
        evicted === null
          ? `Endereço ${address} (linha ${line}): falha. A linha ${line} foi copiada da memória para o cache.`
          : `Endereço ${address} (linha ${line}): falha. A linha ${line} entrou no cache e expulsou a linha ${evicted} (a menos recente).`
    }

    steps.push({
      index: i + 1,
      address,
      line,
      hit: position >= 0,
      evicted,
      cache: [...cache],
      hits,
      misses,
      done: i === accesses.length - 1,
      message,
    })
  })

  return steps
}

/** Percorre uma matriz n×n guardada por linhas (row-major) em uma das duas ordens. */
export function matrixAccesses(n: number, order: 'rows' | 'cols'): number[] {
  const result: number[] = []
  for (let a = 0; a < n; a += 1) {
    for (let b = 0; b < n; b += 1) result.push(order === 'rows' ? a * n + b : b * n + a)
  }
  return result
}

/** `count` acessos começando em 0, pulando `stride` elementos a cada vez. */
export function strideAccesses(count: number, stride: number): number[] {
  return Array.from({ length: count }, (_, i) => i * stride)
}

export function hitRate(hits: number, misses: number): number {
  const total = hits + misses
  return total === 0 ? 0 : hits / total
}
