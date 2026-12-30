import type { Plugin } from 'vite'
import fallback from '../content/fallback.json'
import type { Language, Portfolio } from '../content/types'
import { buildHeadHtml } from './head-html'
import { buildLlmsText } from './llms-text'
import { HOME_PATHS } from './pages'
import { buildSitemap } from './sitemap'
import { buildSummaryHtml } from './summary-html'

const portfolio = fallback as Portfolio

/** Completa las marcas que dejó `index.html` con el idioma pedido. */
function fillPage(html: string, language: Language) {
	return html
		.replace('<html lang="es"', `<html lang="${language}"`)
		.replace('<!-- seo:head -->', () => buildHeadHtml(portfolio, language))
		.replace('<!-- seo:resumen -->', () =>
			buildSummaryHtml(portfolio, language),
		)
}

/**
 * Al compilar crea lo que leen los buscadores y las IA: la portada en
 * español y en inglés, sitemap.xml y un llms.txt por idioma.
 */
export function seoPlugin(): Plugin {
	return {
		name: 'seo',
		enforce: 'post',

		// Con `npm run dev` se completa al pedir la página.
		transformIndexHtml(html, { server, originalUrl }) {
			if (!server) return html
			const isEnglish = originalUrl?.startsWith(HOME_PATHS.en)
			return fillPage(html, isEnglish ? 'en' : 'es')
		},

		generateBundle(_, bundle) {
			const page = bundle['index.html']
			if (page?.type !== 'asset') this.error('Falta index.html')
			const html = String(page.source)
			page.source = fillPage(html, 'es')

			const files = {
				'en.html': fillPage(html, 'en'),
				'llms.txt': buildLlmsText(portfolio, 'es'),
				'llms-en.txt': buildLlmsText(portfolio, 'en'),
				'sitemap.xml': buildSitemap(),
			}
			for (const [fileName, source] of Object.entries(files)) {
				this.emitFile({ type: 'asset', fileName, source })
			}
		},
	}
}
