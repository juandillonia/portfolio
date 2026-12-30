import { computed, ref, watchEffect } from 'vue'
import type { Language, Localized } from '../content/types'
import { UI_TEXT } from '../content/ui-text'

const STORAGE_KEY = 'idioma'

function detectLanguage(): Language {
	const saved = localStorage.getItem(STORAGE_KEY)
	if (saved === 'es' || saved === 'en') return saved
	return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

const language = ref<Language>(detectLanguage())
watchEffect(() => (document.documentElement.lang = language.value))

/** Idioma actual, textos de la interfaz y traducción del contenido. */
export function useLanguage() {
	const text = computed(() => UI_TEXT[language.value])
	const translate = <T>(content: Localized<T>): T => content[language.value]

	function toggleLanguage() {
		language.value = language.value === 'es' ? 'en' : 'es'
		localStorage.setItem(STORAGE_KEY, language.value)
	}
	return { language, text, translate, toggleLanguage }
}
