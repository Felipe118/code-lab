import { executeUserCode, type RunResult } from './execute'

interface RunRequest {
  source: string
  input: unknown
}

function isRunRequest(data: unknown): data is RunRequest {
  return typeof data === 'object' && data !== null && typeof (data as { source?: unknown }).source === 'string'
}

self.onmessage = (event: MessageEvent<unknown>): void => {
  if (!isRunRequest(event.data)) return
  const result = executeUserCode(event.data.source, event.data.input)
  try {
    self.postMessage(result)
  } catch {
    // O valor retornado não pode ser copiado entre threads (função, símbolo etc.).
    const failure: RunResult = {
      ok: false,
      error: 'O valor retornado não pode ser exibido. Retorne números, textos, listas ou objetos simples.',
    }
    self.postMessage(failure)
  }
}
