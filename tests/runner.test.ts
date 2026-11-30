import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { executeUserCode } from '../src/lib/runner/execute'
import { runCode, type WorkerLike } from '../src/lib/runner/runCode'

describe('executeUserCode', () => {
  it('retorna o valor, a entrada e conta operações', () => {
    const result = executeUserCode('for (let i = 0; i < input; i++) op(); return input * 2', 5)
    expect(result).toMatchObject({ ok: true, value: 10, ops: 5 })
  })

  it('aceita contagem em lote com op(k)', () => {
    const result = executeUserCode('op(10); op(); return 1', null)
    expect(result.ok && result.ops).toBe(11)
  })

  it('captura console.log com formatação', () => {
    const result = executeUserCode('console.log("a", 1, {x: 2}); return 0', null)
    expect(result.ok && result.logs).toEqual(['a 1 {"x":2}'])
  })

  it('limita a quantidade de linhas de log', () => {
    const result = executeUserCode('for (let i = 0; i < 1000; i++) console.log(i); return 0', null)
    expect(result.ok && result.logs.length).toBe(201)
    expect(result.ok && result.logs.at(-1)).toContain('truncada')
  })

  it('devolve erro de execução sem lançar', () => {
    const result = executeUserCode('throw new TypeError("quebrou")', null)
    expect(result).toEqual({ ok: false, error: 'TypeError: quebrou' })
  })

  it('devolve erro de sintaxe sem lançar', () => {
    const result = executeUserCode('return (', null)
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toContain('SyntaxError')
  })

  it('rejeita retorno assíncrono', () => {
    const result = executeUserCode('return Promise.resolve(1)', null)
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toContain('assíncronas')
  })

  it('deixa fetch indisponível para o código do usuário', () => {
    const result = executeUserCode('return typeof fetch', null)
    expect(result.ok && result.value).toBe('undefined')
  })
})

function fakeWorker(onPost: (worker: WorkerLike, message: unknown) => void): { worker: WorkerLike; terminated: () => boolean } {
  let terminated = false
  const worker: WorkerLike = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(message) {
      onPost(worker, message)
    },
    terminate() {
      terminated = true
    },
  }
  return { worker, terminated: () => terminated }
}

describe('runCode', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('resolve com o resultado enviado pelo worker e encerra o worker', async () => {
    const { worker, terminated } = fakeWorker((w) => {
      w.onmessage?.({ data: { ok: true, value: 42, logs: [], ops: 0, ms: 1 } })
    })
    const result = await runCode('x', 1, 2000, () => worker)
    expect(result).toMatchObject({ ok: true, value: 42 })
    expect(terminated()).toBe(true)
  })

  it('envia código e entrada ao worker', async () => {
    let received: unknown
    const { worker } = fakeWorker((w, message) => {
      received = message
      w.onmessage?.({ data: { ok: true, value: null, logs: [], ops: 0, ms: 0 } })
    })
    await runCode('return 1', 7, 2000, () => worker)
    expect(received).toEqual({ source: 'return 1', input: 7 })
  })

  it('encerra o worker e indica timeout quando a execução não termina', async () => {
    const { worker, terminated } = fakeWorker(() => {})
    const pending = runCode('while(true){}', null, 500, () => worker)
    await vi.advanceTimersByTimeAsync(500)
    const result = await pending
    expect(result).toMatchObject({ ok: false, timedOut: true })
    expect(terminated()).toBe(true)
  })

  it('converte erro do worker em resultado de falha', async () => {
    const { worker } = fakeWorker((w) => {
      w.onerror?.({ message: 'falhou' })
    })
    expect(await runCode('x', null, 2000, () => worker)).toEqual({ ok: false, error: 'falhou' })
  })

  it('rejeita respostas fora do formato esperado', async () => {
    const { worker } = fakeWorker((w) => {
      w.onmessage?.({ data: 'lixo' })
    })
    const result = await runCode('x', null, 2000, () => worker)
    expect(result.ok).toBe(false)
  })

  it('falha com mensagem clara quando o worker não pode ser criado', async () => {
    const result = await runCode('x', null, 2000, () => {
      throw new Error('sem suporte')
    })
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toContain('sem suporte')
  })

  it('ignora mensagens que chegam depois do timeout', async () => {
    const { worker } = fakeWorker(() => {})
    const pending = runCode('x', null, 100, () => worker)
    await vi.advanceTimersByTimeAsync(100)
    worker.onmessage?.({ data: { ok: true, value: 1, logs: [], ops: 0, ms: 0 } })
    expect(await pending).toMatchObject({ ok: false, timedOut: true })
  })
})
