import type { Language } from '../content/types'
import { HOME_PATHS, SITE_URL } from './pages'

const LANGUAGES: Language[] = ['es', 'en']

/** Las portadas en los dos idiomas, cada una apuntando a la otra. */
export function buildSitemap() {
	const alternates = LANGUAGES.map(
		(language) =>
			`\t\t<xhtml:link rel="alternate" hreflang="${language}" ` +
			`href="${SITE_URL}${HOME_PATHS[language]}"/>`,
	).join('\n')
	const pages = LANGUAGES.map(
		(language) =>
			`\t<url>\n\t\t<loc>${SITE_URL}${HOME_PATHS[language]}</loc>\n` +
			`${alternates}\n\t</url>`,
	).join('\n')
	return (
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
		'\txmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
		`${pages}\n</urlset>\n`
	)
}
