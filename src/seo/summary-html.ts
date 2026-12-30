import type { Language, Localized, Portfolio } from '../content/types'
import {
	PAGES,
	PAGE_IDS,
	SUMMARY_TEXT,
	otherLanguage,
	type PageId,
} from './pages'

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

/** El contenido de cada página, en HTML simple. */
function buildSections(
	portfolio: Portfolio,
	language: Language,
): Record<PageId, string[]> {
	const { profile } = portfolio
	const text = SUMMARY_TEXT[language]
	const t = <T>(content: Localized<T>) => content[language]

	const experience = portfolio.experiences.flatMap((job) => [
		tag('h3', `${job.company}: ${t(job.role)}`),
		tag('p', t(job.period)),
		`<ul>${t(job.highlights)
			.map((item) => tag('li', item))
			.join('')}</ul>`,
	])
	const projects = portfolio.projects.flatMap((project) => {
		const name = t(project.name)
		const tags = t(project.tags).join(', ')
		const title = project.url ? link(project.url, name) : escapeHtml(name)
		return [
			`<h3>${title}</h3>`,
			tag('p', `${t(project.kind)}. ${t(project.description)}`),
			tags && tag('p', `${text.builtWith}: ${tags}.`),
		]
	})
	const hobbies = portfolio.hobbies.map((hobby) =>
		tag('p', `${t(hobby.name)}: ${t(hobby.description)}`),
	)
	const about = [
		tag('p', t(profile.summary)),
		tag('p', t(profile.about)),
		tag('p', t(profile.availability)),
		tag('h3', text.skills),
		...portfolio.skills.map((group) =>
			tag('p', `${t(group.name)}: ${t(group.items).join(', ')}`),
		),
		tag('p', `${text.languages}: ${t(profile.languages)}`),
		tag('h3', text.education),
		...portfolio.education.map((item) =>
			tag('p', `${t(item.title)}, ${item.place} (${t(item.period)})`),
		),
	]
	const home = [
		...[tag('h2', text.about), ...about],
		...[tag('h2', text.experience), ...experience],
		...[tag('h2', text.projects), ...projects],
		...[tag('h2', text.hobbies), ...hobbies],
	]
	return { home, experience, projects, hobbies, about }
}

/**
 * El portfolio en HTML simple. Lo leen los buscadores y las IA que no
 * ejecutan JavaScript, y quien lo tenga apagado.
 */
export function buildSummaryHtml(
	portfolio: Portfolio,
	language: Language,
	id: PageId,
) {
	const { name, role, location, linkedin } = portfolio.profile
	const text = SUMMARY_TEXT[language]
	const menu = PAGE_IDS.map((page) =>
		link(PAGES[page][language].path, text[page]),
	)
	const translation = PAGES[id][otherLanguage(language)].path

	return [
		tag('h1', id === 'home' ? name : `${text[id]} · ${name}`),
		tag('p', `${role[language]}, ${location[language]}`),
		`<nav>${menu.join(' · ')}</nav>`,
		...buildSections(portfolio, language)[id],
		tag('h2', text.contact),
		`<p>${link(linkedin, 'LinkedIn')}</p>`,
		`<p>${link(translation, text.otherLanguage)}</p>`,
	]
		.filter(Boolean)
		.join('\n')
}
