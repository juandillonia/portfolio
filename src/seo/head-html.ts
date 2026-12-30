import type { Language, Portfolio } from '../content/types'
import {
	HOME_PATHS,
	LLMS_PATHS,
	PAGE_META,
	SITE_URL,
	otherLanguage,
} from './pages'

const homeUrl = (language: Language) => SITE_URL + HOME_PATHS[language]

/** Ficha de datos de schema.org: quién es, qué hace y qué sabe. */
function buildStructuredData(portfolio: Portfolio, language: Language) {
	const { profile, experiences, education, skills } = portfolio
	return {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		url: homeUrl(language),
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
			knowsLanguage: ['es', 'en'],
			knowsAbout: skills.flatMap((group) => group.items[language]),
			sameAs: [profile.linkedin, 'https://github.com/juandillonia'],
		},
	}
}

/** Lo que va en el <head> y cambia con el idioma. */
export function buildHeadHtml(portfolio: Portfolio, language: Language) {
	const { title, description, locale } = PAGE_META[language]
	const url = homeUrl(language)
	const data = JSON.stringify(buildStructuredData(portfolio, language))
	return [
		`<title>${title}</title>`,
		`<meta name="description" content="${description}" />`,
		`<link rel="canonical" href="${url}" />`,
		`<link rel="alternate" hreflang="es" href="${homeUrl('es')}" />`,
		`<link rel="alternate" hreflang="en" href="${homeUrl('en')}" />`,
		`<link rel="alternate" hreflang="x-default" href="${homeUrl('es')}" />`,
		`<link rel="alternate" type="text/markdown" href="${SITE_URL}${LLMS_PATHS[language]}" />`,
		`<meta property="og:title" content="${title}" />`,
		`<meta property="og:description" content="${description}" />`,
		`<meta property="og:url" content="${url}" />`,
		`<meta property="og:locale" content="${locale}" />`,
		`<meta property="og:locale:alternate" content="${
			PAGE_META[otherLanguage(language)].locale
		}" />`,
		`<script type="application/ld+json">${data.replaceAll(
			'<',
			'\\u003c',
		)}</script>`,
	].join('\n')
}
