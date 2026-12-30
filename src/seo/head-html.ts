import type { Language, Portfolio } from '../content/types'
import { JSON_PATH, LLMS_PATHS, PAGES, SITE_URL, type PageId } from './pages'

const LOCALES: Record<Language, string> = { es: 'es_AR', en: 'en_US' }

/** Ficha de datos de schema.org: quién es, qué hace y qué sabe. */
function buildStructuredData(
	portfolio: Portfolio,
	language: Language,
	id: PageId,
) {
	const { profile, experiences, education, skills } = portfolio
	return {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		name: PAGES[id][language].title,
		url: SITE_URL + PAGES[id][language].path,
		inLanguage: language,
		mainEntity: {
			'@type': 'Person',
			'@id': `${SITE_URL}/#juan-cruz-dillon`,
			name: profile.name,
			jobTitle: profile.role[language],
			description: profile.summary[language],
			url: `${SITE_URL}/`,
			image: `${SITE_URL}/juan-cruz.jpg`,
			address: {
				'@type': 'PostalAddress',
				addressLocality: 'Buenos Aires',
				addressCountry: 'AR',
			},
			worksFor: {
				'@type': 'Organization',
				name: experiences[0].company,
			},
			affiliation: {
				'@type': 'CollegeOrUniversity',
				name: education[0].place,
			},
			seeks: {
				'@type': 'Demand',
				description: profile.availability[language],
			},
			knowsLanguage: ['es', 'en'],
			knowsAbout: skills.flatMap((group) => group.items[language]),
			sameAs: [profile.linkedin, 'https://github.com/juandillonia'],
		},
	}
}

/** Lo que va en el <head> y cambia con el idioma. */
export function buildHeadHtml(
	portfolio: Portfolio,
	language: Language,
	id: PageId,
) {
	const { title, description, path } = PAGES[id][language]
	const url = SITE_URL + path
	const spanishUrl = SITE_URL + PAGES[id].es.path
	const englishUrl = SITE_URL + PAGES[id].en.path
	const data = JSON.stringify(buildStructuredData(portfolio, language, id))
	return [
		`<title>${title}</title>`,
		`<meta name="description" content="${description}" />`,
		`<link rel="canonical" href="${url}" />`,
		`<link rel="alternate" hreflang="es" href="${spanishUrl}" />`,
		`<link rel="alternate" hreflang="en" href="${englishUrl}" />`,
		`<link rel="alternate" hreflang="x-default" href="${spanishUrl}" />`,
		`<link rel="alternate" type="text/markdown" href="${SITE_URL}${LLMS_PATHS[language]}" />`,
		`<link rel="alternate" type="application/json" href="${JSON_PATH}" />`,
		`<meta property="og:title" content="${title}" />`,
		`<meta property="og:description" content="${description}" />`,
		`<meta property="og:url" content="${url}" />`,
		`<meta property="og:locale" content="${LOCALES[language]}" />`,
		`<script type="application/ld+json">${data.replaceAll(
			'<',
			'\\u003c',
		)}</script>`,
	].join('\n')
}
