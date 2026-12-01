export interface HashTableStep {
  /** Cópia dos baldes neste passo; cada balde é a lista encadeada das chaves que caíram nele. */
  buckets: string[][]
  capacity: number
  size: number
  loadFactor: number
  /** Chave em processamento (null nos passos sem chave, como o inicial e o redimensionamento). */
  key: string | null
  /** Balde escolhido para a chave. */
  bucket: number | null
  /** Verdadeiro quando o balde já tinha outra chave antes desta inserção. */
  collision: boolean
  /** Verdadeiro no passo em que a tabela cresceu e as chaves foram redistribuídas. */
  resized: boolean
  /** Índice da chave na lista de entrada (-1 no passo inicial). */
  opIndex: number
  message: string
}

export interface HashTableOptions {
  /** Número inicial de baldes. */
  capacity?: number
  /** Fator de carga a partir do qual a tabela dobra de tamanho. Use Infinity para nunca redimensionar. */
  maxLoadFactor?: number
}

/** Hash polinomial simples (base 31), sem sinal. Determinístico, para a visualização ser reproduzível. */
export function hashCode(key: string): number {
  let hash = 7
  for (let i = 0; i < key.length; i += 1) {
    hash = (Math.imul(hash, 31) + key.charCodeAt(i)) >>> 0
  }
  return hash
}

export function bucketIndex(key: string, capacity: number): number {
  return hashCode(key) % capacity
}

function formatLoad(value: number): string {
  return value.toFixed(2).replace('.', ',')
}

/** Gera os passos de inserir `keys` em uma hash table com encadeamento separado. */
export function hashTableSteps(keys: readonly string[], options: HashTableOptions = {}): HashTableStep[] {
  const maxLoadFactor = options.maxLoadFactor ?? 0.75
  let capacity = Math.max(1, Math.floor(options.capacity ?? 4))
  let buckets: string[][] = Array.from({ length: capacity }, () => [])
  let size = 0
  const steps: HashTableStep[] = []

  function push(partial: Pick<HashTableStep, 'key' | 'bucket' | 'collision' | 'resized' | 'opIndex' | 'message'>): void {
    steps.push({
      buckets: buckets.map((bucket) => [...bucket]),
      capacity,
      size,
      loadFactor: size / capacity,
      ...partial,
    })
  }

  push({
    key: null,
    bucket: null,
    collision: false,
    resized: false,
    opIndex: -1,
    message: `Tabela vazia com ${capacity} baldes. Cada chave vai para o balde hash(chave) mod ${capacity}.`,
  })

  keys.forEach((key, opIndex) => {
    const hash = hashCode(key)
    const index = hash % capacity

    if (buckets[index].includes(key)) {
      push({
        key,
        bucket: index,
        collision: false,
        resized: false,
        opIndex,
        message: `"${key}" cai no balde ${index} e já está lá: a chave é atualizada, não duplicada.`,
      })
      return
    }

    const collision = buckets[index].length > 0
    buckets[index].push(key)
    size += 1
    push({
      key,
      bucket: index,
      collision,
      resized: false,
      opIndex,
      message: collision
        ? `hash("${key}") = ${hash}; ${hash} mod ${capacity} = ${index}. Colisão: o balde ${index} já tinha ${buckets[index].length - 1} chave(s), então "${key}" entra no fim da cadeia.`
        : `hash("${key}") = ${hash}; ${hash} mod ${capacity} = ${index}. Balde vazio: a chave entra direto.`,
    })

    if (size / capacity > maxLoadFactor) {
      const before = capacity
      const ratio = size / capacity
      capacity *= 2
      const old = buckets.flat()
      buckets = Array.from({ length: capacity }, () => [])
      for (const item of old) buckets[bucketIndex(item, capacity)].push(item)
      push({
        key: null,
        bucket: null,
        collision: false,
        resized: true,
        opIndex,
        message: `Fator de carga ${formatLoad(ratio)} passou de ${formatLoad(maxLoadFactor)}: a tabela dobra de ${before} para ${capacity} baldes e todas as chaves são redistribuídas (rehash).`,
      })
    }
  })

  return steps
}
