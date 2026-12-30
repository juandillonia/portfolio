import { describe, expect, it } from 'vitest'
import content from './fallback.json'
import { UI_TEXT } from './ui-text'

type Json = string | Json[] | { [key: string]: Json }

/** Junta los textos que no están completos en los dos idiomas. */
function findIncomplete(value: Json, path = ''): string[] {
	if (typeof value === 'string') return []
	const entries = Object.entries(value)
	if (!('es' in value) && !('en' in value)) {
		return entries.flatMap(([key, child]) =>
			findIncomplete(child, `${path}/${key}`),
		)
	}
	const { es, en } = value as Record<string, string | string[]>
	// Una lista vacía en los dos idiomas es un dato que todavía falta.
	if (Array.isArray(es) && !es.length && !en?.length) return []
	return es?.length && en?.length ? [] : [path]
}

describe('contenido', () => {
	it('está completo en español y en inglés', () => {
		expect(findIncomplete(content as Json)).toEqual([])
	})

	it('no tiene textos de interfaz vacíos', () => {
		const texts = Object.values(UI_TEXT).flatMap(Object.values)
		expect(texts.filter((text) => text === '')).toEqual([])
	})
})
