export type RunResult =
  | { ok: true; value: unknown; logs: string[]; ops: number; ms: number }
  | { ok: false; error: string; timedOut?: boolean }

const MAX_LOG_LINES = 200

function formatLogValue(value: unknown): string {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error)
}

/**
 * Executa o código do usuário como corpo de função.
 * Variáveis disponíveis: `input` (entrada), `op(k = 1)` (conta operações) e `console.log`.
 * Roda dentro do Web Worker; fica separado do Worker para poder ser testado em Node.
 */
export function executeUserCode(source: string, input: unknown): RunResult {
  const logs: string[] = []
  let ops = 0

  const op = (count = 1): void => {
    ops += count
  }
  const log = (...args: unknown[]): void => {
    if (logs.length < MAX_LOG_LINES) logs.push(args.map(formatLogValue).join(' '))
    else if (logs.length === MAX_LOG_LINES) logs.push('… (saída truncada)')
  }
  const sandboxConsole = { log, info: log, warn: log, error: log }

  try {
    // Rede e importação de scripts ficam indisponíveis para o código do usuário.
    const fn = new Function(
      'input',
      'op',
      'console',
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'importScripts',
      source,
    )
    const start = performance.now()
    const value: unknown = fn(input, op, sandboxConsole, undefined, undefined, undefined, undefined)
    const ms = performance.now() - start

    if (value instanceof Promise) {
      return { ok: false, error: 'Funções assíncronas não são suportadas: retorne o valor diretamente.' }
    }
    return { ok: true, value, logs, ops, ms }
  } catch (error) {
    return { ok: false, error: describeError(error) }
  }
}
