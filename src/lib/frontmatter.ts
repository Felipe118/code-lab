import { parse as parseYaml } from 'yaml'
import { LEVELS, type Level, type LessonMeta } from './types'

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isLevel(value: unknown): value is Level {
  return typeof value === 'string' && (LEVELS as readonly string[]).includes(value)
}

/** Lê o frontmatter de uma lição. Lança erro com o nome do arquivo se algo for inválido. */
export function parseFrontmatter(raw: string, file: string): { meta: LessonMeta; body: string } {
  const fail = (reason: string): never => {
    throw new Error(`[corelab] ${file}: ${reason}`)
  }

  const match = FRONTMATTER_RE.exec(raw)
  if (!match) return fail('frontmatter ausente (esperado bloco "---" no início do arquivo)')

  let data: unknown
  try {
    data = parseYaml(match[1])
  } catch (error) {
    return fail(`frontmatter com YAML inválido (${error instanceof Error ? error.message : String(error)})`)
  }
  if (!isRecord(data)) return fail('frontmatter deve ser um mapa de chave: valor')

  const { title, order, level, summary, tags } = data
  if (typeof title !== 'string' || title.trim() === '') return fail('campo "title" obrigatório (texto)')
  if (typeof order !== 'number' || !Number.isFinite(order)) return fail('campo "order" obrigatório (número)')
  if (!isLevel(level)) return fail(`campo "level" deve ser um de: ${LEVELS.join(', ')}`)
  if (typeof summary !== 'string' || summary.trim() === '') return fail('campo "summary" obrigatório (texto)')
  if (tags !== undefined && !(Array.isArray(tags) && tags.every((tag) => typeof tag === 'string'))) {
    return fail('campo "tags" deve ser uma lista de textos')
  }

  return {
    meta: { title, order, level, summary, tags: tags ?? [] },
    body: match[2],
  }
}
