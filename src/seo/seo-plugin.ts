import type { Plugin } from 'vite'
import fallback from '../content/fallback.json'
import type { Language, Portfolio } from '../content/types'
import { buildHeadHtml } from './head-html'
import { buildLlmsText } from './llms-text'
import {
	JSON_PATH,
	LANGUAGES,
	LLMS_PATHS,
	PAGES,
	PAGE_IDS,
	findPage,
	type PageId,
} from './pages'
import { buildSitemap } from './sitemap'
import { buildSummaryHtml } from './summary-html'

const portfolio = fallback as Portfolio

/** Completa las marcas que dejó `index.html`. */
function fillPage(html: string, language: Language, id: PageId) {
	const head = buildHeadHtml(portfolio, language, id)
	const summary = buildSummaryHtml(portfolio, language, id)
	return html
		.replace('<html lang="es"', `<html lang="${language}"`)
		.replace('<!-- seo:head -->', () => head)
		.replace('<!-- seo:resumen -->', () => summary)
}

/**
 * Al compilar crea lo que leen los buscadores y las IA: cada página en
 * los dos idiomas, sitemap.xml, llms.txt y portfolio.json.
 */
export function seoPlugin(): Plugin {
	return {
		name: 'seo',
		enforce: 'post',

		// Con `npm run dev` se completa al pedir la página.
		transformIndexHtml(html, { server, originalUrl = '/' }) {
			if (!server) return html
			const page = findPage(originalUrl.split('?')[0])
			return fillPage(html, page?.language ?? 'es', page?.id ?? 'home')
		},

		generateBundle(_, bundle) {
			const template = bundle['index.html']
			if (template?.type !== 'asset') this.error('Falta index.html')
			const html = String(template.source)
			const emit = (path: string, source: string) =>
				this.emitFile({
					type: 'asset',
					fileName: path.slice(1),
					source,
				})

			for (const language of LANGUAGES) {
				emit(LLMS_PATHS[language], buildLlmsText(portfolio, language))
				for (const id of PAGE_IDS) {
					const { path } = PAGES[id][language]
					const page = fillPage(html, language, id)
					if (path === '/') template.source = page
					else emit(path, page)
				}
			}
			emit('/sitemap.xml', buildSitemap())
			emit(JSON_PATH, JSON.stringify(portfolio, null, '\t'))
		},
	}
}
