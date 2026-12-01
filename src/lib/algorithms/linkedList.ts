export interface ListOp {
  readonly type: 'pushFront' | 'pushBack' | 'remove' | 'find'
  readonly value: number
}

export interface ListStep {
  values: number[]
  /** Posição do ponteiro de percurso (o nó que está sendo examinado). */
  current: number | null
  /** Posição onde o valor foi encontrado. */
  found: number | null
  /** Nós visitados na operação atual até este passo. */
  visited: number
  opIndex: number
  message: string
}

/** Gera os passos de operações em uma lista simplesmente ligada que só guarda o ponteiro `head`. */
export function linkedListSteps(ops: readonly ListOp[]): ListStep[] {
  let values: number[] = []
  const steps: ListStep[] = []

  function snap(opIndex: number, current: number | null, found: number | null, visited: number, message: string): void {
    steps.push({ values: [...values], current, found, visited, opIndex, message })
  }

  snap(-1, null, null, 0, 'Lista vazia: head aponta para null.')

  ops.forEach((op, opIndex) => {
    if (op.type === 'pushFront') {
      values = [op.value, ...values]
      snap(opIndex, 0, null, 0, `Novo nó ${op.value} aponta para a antiga cabeça e head passa a apontar para ele. Nenhum nó foi percorrido: O(1).`)
      return
    }

    if (op.type === 'pushBack') {
      if (values.length === 0) {
        values = [op.value]
        snap(opIndex, 0, null, 0, `Lista vazia: ${op.value} vira a cabeça.`)
        return
      }
      for (let i = 0; i < values.length; i += 1) {
        snap(opIndex, i, null, i + 1, `Percorre a lista até o último nó: está no nó ${values[i]} (${i + 1} visitado${i === 0 ? '' : 's'}).`)
      }
      values = [...values, op.value]
      snap(opIndex, values.length - 1, null, values.length - 1, `O último nó passa a apontar para o novo nó ${op.value}. Como só há head, foi preciso percorrer tudo: O(n).`)
      return
    }

    // remove e find percorrem até achar o valor.
    let index = -1
    for (let i = 0; i < values.length; i += 1) {
      if (values[i] === op.value) {
        index = i
        snap(opIndex, i, i, i + 1, `Nó ${values[i]} é igual a ${op.value}: encontrado na posição ${i} depois de visitar ${i + 1} nó(s).`)
        break
      }
      snap(opIndex, i, null, i + 1, `Nó ${values[i]} é diferente de ${op.value}: segue o ponteiro para o próximo.`)
    }

    if (index === -1) {
      snap(opIndex, null, null, values.length, `Chegou ao fim (null) sem achar ${op.value}: ele não está na lista.`)
      return
    }

    if (op.type === 'remove') {
      values = values.filter((_, i) => i !== index)
      snap(
        opIndex,
        null,
        null,
        index + 1,
        index === 0
          ? `head passa a apontar para o segundo nó: ${op.value} saiu da lista.`
          : `O nó anterior passa a apontar para o seguinte: ${op.value} saiu da lista.`,
      )
    }
  })

  return steps
}
