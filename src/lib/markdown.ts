import MarkdownIt from 'markdown-it'
import type { Token } from 'markdown-it'
import anchor from 'markdown-it-anchor'
import { parse as parseYaml } from 'yaml'
import { validateQuiz } from './quiz'
import type { Heading, Segment } from './types'

/** Devolve HTML destacado, ou null se a linguagem não for suportada. */
export type HighlightFn = (code: string, lang: string) => string | null


export interface RenderedMarkdown {
  segments: Segment[]
  headings: Heading[]
}

const SPECIAL_FENCES = new Set(['embed', 'quiz', 'mermaid'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function createMarkdown(highlight?: HighlightFn): InstanceType<typeof MarkdownIt> {
  const md = new MarkdownIt({ html: false, linkify: true, typographer: false })
  md.use(anchor, { slugify })

  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx]
    const lang = token.info.trim().split(/\s+/)[0] ?? ''
    const highlighted = highlight?.(token.content, lang) ?? null
    const body = highlighted ?? `<pre class="plain"><code>${escapeHtml(token.content)}</code></pre>`
    return (
      `<div class="code-block" data-lang="${escapeHtml(lang)}">` +
      `<button type="button" class="copy-btn" data-copy>Copiar</button>${body}</div>\n`
    )
  }

  return md
}

function headingText(inline: Token | undefined): string {
  if (!inline?.children) return inline?.content ?? ''
  return inline.children
    .filter((child) => child.type === 'text' || child.type === 'code_inline')
    .map((child) => child.content)
    .join('')
}

function parseEmbed(source: string): { name: string; props: Record<string, unknown> } {
  const data: unknown = parseYaml(source)
  if (!isRecord(data) || typeof data.name !== 'string' || data.name.trim() === '') {
    throw new Error('embed precisa de "name"')
  }
  const props = data.props
  if (props !== undefined && !isRecord(props)) throw new Error('"props" do embed deve ser um mapa')
  return { name: data.name.trim(), props: props ?? {} }
}

/**
 * Converte Markdown em segmentos (HTML, embed, quiz, mermaid) e extrai os títulos.
 * Blocos cercados `embed`, `quiz` e `mermaid` no nível raiz viram segmentos próprios.
 */
export function renderMarkdown(source: string, lessonId: string, highlight?: HighlightFn): RenderedMarkdown {
  const md = createMarkdown(highlight)
  const env = {}
  const tokens = md.parse(source, env)

  const segments: Segment[] = []
  const headings: Heading[] = []
  let buffer: Token[] = []
  let quizIndex = 0

  const flush = (): void => {
    if (buffer.length === 0) return
    const html = md.renderer.render(buffer, md.options, env)
    if (html.trim() !== '') segments.push({ kind: 'html', html })
    buffer = []
  }

  tokens.forEach((token, i) => {
    if (token.type === 'fence' && token.level === 0) {
      const lang = token.info.trim().split(/\s+/)[0] ?? ''
      if (SPECIAL_FENCES.has(lang)) {
        flush()
        try {
          if (lang === 'mermaid') {
            segments.push({ kind: 'mermaid', source: token.content })
          } else if (lang === 'embed') {
            segments.push({ kind: 'embed', ...parseEmbed(token.content) })
          } else {
            segments.push({ kind: 'quiz', id: `${lessonId}#${quizIndex}`, spec: validateQuiz(parseYaml(token.content)) })
          }
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error)
          segments.push({ kind: 'error', message: `Bloco "${lang}" inválido: ${reason}` })
        }
        if (lang === 'quiz') quizIndex += 1
        return
      }
    }

    if (token.type === 'heading_open' && (token.tag === 'h2' || token.tag === 'h3')) {
      const id = token.attrGet('id')
      if (typeof id === 'string' && id !== '') {
        headings.push({
          id,
          text: headingText(tokens[i + 1]),
          depth: token.tag === 'h2' ? 2 : 3,
        })
      }
    }

    buffer.push(token)
  })
  flush()

  return { segments, headings }
}
