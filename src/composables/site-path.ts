import { IS_PREVIEW } from '../content/api'
import type { Language } from '../content/types'
import { HOME_PATHS } from '../seo/pages'

/** Cambia la dirección del navegador sin recargar la página. */
export function setPath(path: string) {
	if (IS_PREVIEW) return
	if (location.pathname !== path) history.replaceState(null, '', path)
}

export const isHome = () =>
	Object.values(HOME_PATHS).includes(location.pathname)

export const isEnglishHome = () => location.pathname === HOME_PATHS.en

export const setHomePath = (language: Language) => setPath(HOME_PATHS[language])
