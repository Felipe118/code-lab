import type { HighlightFn } from './markdown'

const LANGS = [
  'typescript',
  'javascript',
  'python',
  'java',
  'sql',
  'bash',
  'json',
  'html',
  'css',
  'go',
  'c',
  'cpp',
  'csharp',
  'rust',
  'php',
  'kotlin',
  'yaml',
  'markdown',
  'vue',
  'http',
]

let pending: Promise<HighlightFn> | null = null

/** Carrega o shiki sob demanda, uma única vez. */
export function ensureHighlighter(): Promise<HighlightFn> {
  pending ??= (async () => {
    const { createHighlighter } = await import('shiki')
    const highlighter = await createHighlighter({
      themes: ['github-light', 'github-dark'],
      langs: LANGS,
    })
    const loaded = new Set(highlighter.getLoadedLanguages())
    return (code: string, lang: string): string | null => {
      if (!loaded.has(lang)) return null
      return highlighter.codeToHtml(code, {
        lang,
        themes: { light: 'github-light', dark: 'github-dark' },
        defaultColor: false,
      })
    }
  })()
  return pending
}
