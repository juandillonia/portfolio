import type { Language, Localized, Portfolio } from '../content/types'
import {
	JSON_PATH,
	LLMS_PATHS,
	PAGES,
	PAGE_IDS,
	SITE_URL,
	SUMMARY_TEXT,
	otherLanguage,
} from './pages'

/** Arma llms.txt: todo el portfolio en Markdown, para las IA. */
export function buildLlmsText(portfolio: Portfolio, language: Language) {
	const { profile } = portfolio
	const text = SUMMARY_TEXT[language]
	const t = <T>(content: Localized<T>) => content[language]
	const other = otherLanguage(language)

	const jobs = portfolio.experiences.map((job) =>
		[
			`### ${job.company}: ${t(job.role)} (${t(job.period)})\n`,
			...t(job.highlights).map((item) => `- ${item}`),
		].join('\n'),
	)
	const projects = portfolio.projects.map((project) => {
		const name = t(project.name)
		const title = project.url ? `[${name}](${project.url})` : name
		const tags = t(project.tags).join(', ')
		const builtWith = tags && ` ${text.builtWith}: ${tags}.`
		return `- ${title}: ${t(project.description)}${builtWith}`
	})
	const skills = portfolio.skills.map(
		(group) => `- ${t(group.name)}: ${t(group.items).join(', ')}`,
	)
	const education = portfolio.education.map(
		(item) => `- ${t(item.title)}, ${item.place} (${t(item.period)})`,
	)

	const pages = PAGE_IDS.map(
		(id) => `- [${text[id]}](${SITE_URL}${PAGES[id][language].path})`,
	)

	return [
		`# ${profile.name}`,
		`> ${t(profile.role)}, ${t(profile.location)}. ${t(profile.summary)}`,
		t(profile.about),
		t(profile.availability),
		`## ${text.experience}`,
		...jobs,
		`## ${text.projects}`,
		projects.join('\n'),
		`## ${text.skills}`,
		[...skills, `- ${text.languages}: ${t(profile.languages)}`].join('\n'),
		`## ${text.education}`,
		education.join('\n'),
		`## ${text.contact}`,
		[
			...pages,
			`- [${text.contactForm}](${SITE_URL}/lechuza)`,
			`- [LinkedIn](${profile.linkedin})`,
			`- [${text.otherLanguage}](${SITE_URL}${LLMS_PATHS[other]})`,
			`- [${text.data}](${SITE_URL}${JSON_PATH})`,
		].join('\n'),
	]
		.join('\n\n')
		.concat('\n')
}
