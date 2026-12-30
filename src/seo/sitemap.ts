import type { Language } from '../content/types'
import { LANGUAGES, PAGES, PAGE_IDS, SITE_URL, type PageId } from './pages'

const url = (id: PageId, language: Language) =>
	SITE_URL + PAGES[id][language].path

/** Una entrada por página e idioma, con el enlace a su traducción. */
function buildEntry(id: PageId, language: Language) {
	const translations = LANGUAGES.map(
		(other) =>
			`\t\t<xhtml:link rel="alternate" hreflang="${other}" ` +
			`href="${url(id, other)}"/>`,
	)
	return [
		'\t<url>',
		`\t\t<loc>${url(id, language)}</loc>`,
		...translations,
		'\t</url>',
	].join('\n')
}

export function buildSitemap() {
	const entries = PAGE_IDS.flatMap((id) =>
		LANGUAGES.map((language) => buildEntry(id, language)),
	)
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
		'\txmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...entries,
		'</urlset>\n',
	].join('\n')
}
