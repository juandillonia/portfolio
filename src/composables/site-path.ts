import { IS_PREVIEW } from '../content/api'
import type { Language } from '../content/types'
import { PAGES, findPage, type PageId } from '../seo/pages'

/** Cambia la dirección del navegador sin recargar la página. */
export function setPath(path: string) {
	if (IS_PREVIEW) return
	if (location.pathname !== path) history.replaceState(null, '', path)
}

/** Pone la dirección y el título de una página, en su idioma. */
export function setPage(id: PageId, language: Language) {
	setPath(PAGES[id][language].path)
	document.title = PAGES[id][language].title
}

/** La página que pide la dirección actual, o `null` si no es una. */
export const currentPage = () => findPage(location.pathname)
