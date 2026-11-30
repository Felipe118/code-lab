import type { RunResult } from './execute'

export type { RunResult } from './execute'

/** Parte do Worker que o runner usa. Permite trocar por um falso nos testes. */
export interface WorkerLike {
  onmessage: ((event: { data: unknown }) => void) | null
  onerror: ((event: { message?: string }) => void) | null
  onmessageerror: (() => void) | null
  postMessage(message: unknown): void
  terminate(): void
}

export type WorkerFactory = () => WorkerLike

function createBrowserWorker(): WorkerLike {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const adapter: WorkerLike = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage: (message) => worker.postMessage(message),
    terminate: () => worker.terminate(),
  }
  worker.onmessage = (event) => adapter.onmessage?.({ data: event.data })
  worker.onerror = (event) => adapter.onerror?.({ message: event.message })
  worker.onmessageerror = () => adapter.onmessageerror?.()
  return adapter
}

function isRunResult(data: unknown): data is RunResult {
  if (typeof data !== 'object' || data === null) return false
  const { ok } = data as { ok?: unknown }
  return ok === true || ok === false
}

export const DEFAULT_TIMEOUT_MS = 2000

/**
 * Executa o código em um Web Worker isolado da interface, com limite de tempo.
 * Ao estourar o tempo o Worker é encerrado, o que interrompe laços infinitos.
 */
export function runCode(
  source: string,
  input: unknown,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
  createWorker: WorkerFactory = createBrowserWorker,
): Promise<RunResult> {
  return new Promise<RunResult>((resolve) => {
    let settled = false
    let worker: WorkerLike

    const finish = (result: RunResult): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      worker?.terminate()
      resolve(result)
    }

    const timer = setTimeout(() => {
      finish({
        ok: false,
        timedOut: true,
        error: `Tempo limite de ${timeoutMs} ms excedido (possível laço infinito ou entrada grande demais).`,
      })
    }, timeoutMs)

    try {
      worker = createWorker()
    } catch (error) {
      finish({ ok: false, error: `Não foi possível iniciar a execução: ${error instanceof Error ? error.message : String(error)}` })
      return
    }

    worker.onmessage = (event) => {
      finish(isRunResult(event.data) ? event.data : { ok: false, error: 'Resposta inválida da execução.' })
    }
    worker.onerror = (event) => {
      finish({ ok: false, error: event.message || 'Erro inesperado na execução.' })
    }
    worker.onmessageerror = () => {
      finish({ ok: false, error: 'Não foi possível ler o resultado da execução.' })
    }

    worker.postMessage({ source, input })
  })
}
