import { IS_PREVIEW } from '../content/api'
import type { Language } from '../content/types'
import { PAGES, findPage, type PageId } from '../seo/pages'

/**
 * Dirección e historial del navegador. Cada cosa que se abre (un recuerdo,
 * una ficha, la carta) es una capa: "atrás" en el navegador o en el
 * celular cierra la de arriba en lugar de salir del sitio.
 */
export type LayerId = 'memory' | 'stop' | 'letter' | 'scroll' | 'book'

interface Layer {
	id: LayerId
	/** Qué hacer si se cierra con el "atrás" del navegador. */
	close: () => void
}

const layers: Layer[] = []
let path = location.pathname
/** Los ajustes de prueba (`?calidad`, `?medir`) siguen al navegar. */
const options = location.search
/** El navegador está yendo hacia atrás y todavía no avisó. */
let isMoving = false

const historyDepth = () => (history.state?.depth as number | undefined) ?? 0

/** Deja el historial con una entrada por cada capa abierta. */
function syncHistory() {
	if (IS_PREVIEW || isMoving) return
	const extra = historyDepth() - layers.length
	if (extra > 0) {
		isMoving = true
		history.go(-extra)
		return
	}
	while (historyDepth() < layers.length) {
		history.pushState({ depth: historyDepth() + 1 }, '', path + options)
	}
	history.replaceState({ depth: layers.length }, '', path + options)
}

window.addEventListener('popstate', () => {
	if (isMoving) {
		isMoving = false
		syncHistory()
		return
	}
	// Fue la persona: se cierra lo que quedó por encima.
	const closed = layers.splice(historyDepth()).reverse()
	for (const layer of closed) layer.close()
	queueMicrotask(syncHistory)
})
syncHistory()

export function openLayer(id: LayerId, close: () => void) {
	if (isOpen(id)) return
	layers.push({ id, close })
	queueMicrotask(syncHistory)
}

/** Cierra una capa y las que tenga encima. */
export function closeLayer(id: LayerId) {
	const index = layers.findIndex((layer) => layer.id === id)
	if (index < 0) return
	layers.splice(index)
	queueMicrotask(syncHistory)
}

export const isOpen = (id: LayerId) => layers.some((layer) => layer.id === id)

/** Cambia la dirección del navegador sin recargar la página. */
export function setPath(newPath: string) {
	path = newPath
	queueMicrotask(syncHistory)
}

/** Pone la dirección y el título de una página, en su idioma. */
export function setPage(id: PageId, language: Language) {
	setPath(PAGES[id][language].path)
	document.title = PAGES[id][language].title
}

/** La página que pide la dirección actual, o `null` si no es una. */
export const currentPage = () => findPage(path)
