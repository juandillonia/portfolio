import { describe, expect, it } from 'vitest'
import fallback from '../content/fallback.json'
import type { Language, Portfolio } from '../content/types'
import { buildLlmsText } from './llms-text'
import { PAGES, PAGE_IDS } from './pages'
import { buildSummaryHtml } from './summary-html'

const portfolio = fallback as Portfolio

describe.each<Language>(['es', 'en'])('textos para buscadores (%s)', (lang) => {
	const texts = [
		buildLlmsText(portfolio, lang),
		buildSummaryHtml(portfolio, lang, 'home'),
	]

	it('nombran todos los trabajos y proyectos', () => {
		for (const text of texts) {
			for (const job of portfolio.experiences) {
				expect(text).toContain(job.company)
			}
			for (const project of portfolio.projects) {
				expect(text).toContain(project.name[lang])
			}
		}
	})

	it('no publican ningún mail', () => {
		for (const text of texts) expect(text).not.toMatch(/\S@\S+\.\S/)
	})

	it('entran en un resultado de búsqueda', () => {
		for (const id of PAGE_IDS) {
			const { title, description } = PAGES[id][lang]
			expect(title.length).toBeLessThanOrEqual(65)
			expect(description.length).toBeLessThanOrEqual(160)
		}
	})
})
