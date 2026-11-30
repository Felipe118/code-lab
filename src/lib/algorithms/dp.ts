export interface DpStep {
  /** Tabela (linhas = caracteres de `a`, colunas = caracteres de `b`; linha e coluna 0 = prefixo vazio). Null = ainda não calculada. */
  table: Array<Array<number | null>>
  /** Célula calculada neste passo. */
  cell: [number, number] | null
  /** Células que o cálculo usou. */
  sources: Array<[number, number]>
  /** Se os caracteres coincidiram (null fora do cálculo). */
  match: boolean | null
  /** Caminho de volta já percorrido (reconstrução da resposta). */
  path: Array<[number, number]>
  /** Subsequência montada até aqui na reconstrução. */
  lcs: string
  done: boolean
  message: string
}

/**
 * Maior subsequência comum (LCS) por programação dinâmica, com um passo por célula
 * preenchida e depois um passo por célula da reconstrução.
 */
export function lcsSteps(a: string, b: string): DpStep[] {
  const rows = a.length + 1
  const cols = b.length + 1
  const table: Array<Array<number | null>> = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 || j === 0 ? 0 : null)),
  )
  const steps: DpStep[] = []

  const push = (
    cell: [number, number] | null,
    sources: Array<[number, number]>,
    match: boolean | null,
    path: Array<[number, number]>,
    lcs: string,
    done: boolean,
    message: string,
  ): void => {
    steps.push({
      table: table.map((row) => [...row]),
      cell,
      sources,
      match,
      path: [...path],
      lcs,
      done,
      message,
    })
  }

  push(null, [], null, [], '', false, 'A primeira linha e a primeira coluna valem 0: comparar com um texto vazio não tem nada em comum.')

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const left = a[i - 1]
      const top = b[j - 1]
      if (left === top) {
        const diagonal = table[i - 1][j - 1] ?? 0
        table[i][j] = diagonal + 1
        push(
          [i, j],
          [[i - 1, j - 1]],
          true,
          [],
          '',
          false,
          `"${left}" = "${top}": os caracteres coincidem, então vale 1 + diagonal (${diagonal}) = ${diagonal + 1}.`,
        )
      } else {
        const up = table[i - 1][j] ?? 0
        const side = table[i][j - 1] ?? 0
        table[i][j] = Math.max(up, side)
        push(
          [i, j],
          [
            [i - 1, j],
            [i, j - 1],
          ],
          false,
          [],
          '',
          false,
          `"${left}" ≠ "${top}": vale o maior entre cima (${up}) e esquerda (${side}) = ${Math.max(up, side)}.`,
        )
      }
    }
  }

  // Reconstrução: do canto final de volta ao início, seguindo de onde cada valor veio.
  const path: Array<[number, number]> = []
  let i = a.length
  let j = b.length
  let lcs = ''
  push([i, j], [], null, path, lcs, false, `Tabela completa: o comprimento da maior subsequência comum é ${table[i][j] ?? 0}. Agora volta do canto para descobrir quais caracteres a formam.`)

  while (i > 0 && j > 0) {
    path.push([i, j])
    if (a[i - 1] === b[j - 1]) {
      lcs = a[i - 1] + lcs
      push([i, j], [[i - 1, j - 1]], true, path, lcs, false, `"${a[i - 1]}" coincide: faz parte da subsequência. Anda na diagonal.`)
      i -= 1
      j -= 1
    } else if ((table[i - 1][j] ?? 0) >= (table[i][j - 1] ?? 0)) {
      push([i, j], [[i - 1, j]], false, path, lcs, false, 'Sem coincidência: o valor veio de cima. Sobe.')
      i -= 1
    } else {
      push([i, j], [[i, j - 1]], false, path, lcs, false, 'Sem coincidência: o valor veio da esquerda. Anda para a esquerda.')
      j -= 1
    }
  }

  push(null, [], null, path, lcs, true, lcs === '' ? 'Os textos não têm nenhum caractere em comum.' : `Pronto: a maior subsequência comum é "${lcs}" (${lcs.length} caracteres).`)
  return steps
}
