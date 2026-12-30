import type { Language, Localized, Portfolio } from '../content/types'
import { HOME_PATHS, SUMMARY_TEXT, otherLanguage } from './pages'

const escapeHtml = (value: string) =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')

const tag = (name: string, value: string) =>
	`<${name}>${escapeHtml(value)}</${name}>`

const link = (url: string, value: string) =>
	`<a href="${escapeHtml(url)}">${escapeHtml(value)}</a>`

/**
 * El portfolio en HTML simple. Lo leen los buscadores y las IA que no
 * ejecutan JavaScript, y quien lo tenga apagado.
 */
export function buildSummaryHtml(portfolio: Portfolio, language: Language) {
	const { profile } = portfolio
	const text = SUMMARY_TEXT[language]
	const t = <T>(content: Localized<T>) => content[language]
	const other = otherLanguage(language)

	const jobs = portfolio.experiences.flatMap((job) => [
		tag('h3', `${job.company}: ${t(job.role)}`),
		tag('p', t(job.period)),
		`<ul>${t(job.highlights)
			.map((item) => tag('li', item))
			.join('')}</ul>`,
	])
	const projects = portfolio.projects.flatMap((project) => {
		const name = t(project.name)
		const tags = t(project.tags).join(', ')
		return [
			`<h3>${project.url ? link(project.url, name) : escapeHtml(name)}</h3>`,
			tag('p', `${t(project.kind)}. ${t(project.description)}`),
			tags && tag('p', `${text.builtWith}: ${tags}.`),
		]
	})

	return [
		tag('h1', profile.name),
		tag('p', `${t(profile.role)}, ${t(profile.location)}`),
		tag('p', t(profile.summary)),
		tag('p', t(profile.about)),
		tag('h2', text.experience),
		...jobs,
		tag('h2', text.projects),
		...projects,
		tag('h2', text.skills),
		...portfolio.skills.map((group) =>
			tag('p', `${t(group.name)}: ${t(group.items).join(', ')}`),
		),
		tag('p', `${text.languages}: ${t(profile.languages)}`),
		tag('h2', text.education),
		...portfolio.education.map((item) =>
			tag('p', `${t(item.title)}, ${item.place} (${t(item.period)})`),
		),
		tag('h2', text.hobbies),
		...portfolio.hobbies.map((hobby) =>
			tag('p', `${t(hobby.name)}: ${t(hobby.description)}`),
		),
		tag('h2', text.contact),
		`<p>${link(profile.linkedin, 'LinkedIn')}</p>`,
		`<p>${link(HOME_PATHS[other], text.otherLanguage)}</p>`,
	]
		.filter(Boolean)
		.join('\n')
}
