import { computed, ref, watchEffect } from 'vue'
import type { Language, Localized } from '../content/types'
import { UI_TEXT } from '../content/ui-text'
import { PAGES } from '../seo/pages'
import { currentPage, setPage } from './site-path'

const STORAGE_KEY = 'idioma'

/** Algunos navegadores bloquean el guardado: no es un problema. */
function readSaved() {
	try {
		return localStorage.getItem(STORAGE_KEY)
	} catch {
		return null
	}
}

function save(value: Language) {
	try {
		localStorage.setItem(STORAGE_KEY, value)
	} catch {
		// Se vuelve a detectar en la próxima visita.
	}
}

function detectLanguage(): Language {
	// Una dirección en un idioma se abre en ese idioma.
	const page = currentPage()
	if (page && location.pathname !== '/') return page.language
	const saved = readSaved()
	if (saved === 'es' || saved === 'en') return saved
	return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

const language = ref<Language>(detectLanguage())
watchEffect(() => {
	document.documentElement.lang = language.value
	const id = currentPage()?.id ?? 'home'
	document.title = PAGES[id][language.value].title
})

/** Idioma actual, textos de la interfaz y traducción del contenido. */
export function useLanguage() {
	const text = computed(() => UI_TEXT[language.value])
	const translate = <T>(content: Localized<T>): T => content[language.value]

	function toggleLanguage() {
		language.value = language.value === 'es' ? 'en' : 'es'
		save(language.value)
		const page = currentPage()
		if (page) setPage(page.id, language.value)
	}
	return { language, text, translate, toggleLanguage }
}
