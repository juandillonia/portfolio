import type { Language } from '../content/types'

export const SITE_URL = 'https://juancruzdillon.com.ar'

/** Portada en cada idioma: dos direcciones, el mismo sitio. */
export const HOME_PATHS: Record<Language, string> = { es: '/', en: '/en.html' }

export const LLMS_PATHS: Record<Language, string> = {
	es: '/llms.txt',
	en: '/llms-en.txt',
}

/** Lo que muestran los buscadores en sus resultados. */
export const PAGE_META = {
	es: {
		locale: 'es_AR',
		title: 'Juan Cruz Dillon · Programador frontend Vue.js, Buenos Aires',
		description:
			'Programador desde 2019, especializado en frontend con Vue.js y ' +
			'Smart TV. Buenos Aires, Argentina. Experiencia, proyectos y ' +
			'contacto.',
	},
	en: {
		locale: 'en_US',
		title: 'Juan Cruz Dillon · Vue.js Frontend Developer, Buenos Aires',
		description:
			'Software developer since 2019, specialized in Vue.js frontend ' +
			'and Smart TV apps. Buenos Aires, Argentina. Experience, ' +
			'projects and contact.',
	},
}

/** Títulos del resumen en texto y de llms.txt. */
export const SUMMARY_TEXT = {
	es: {
		experience: 'Experiencia laboral',
		projects: 'Proyectos',
		builtWith: 'Hecho con',
		skills: 'Habilidades',
		education: 'Formación',
		hobbies: 'Hobbies',
		contact: 'Contacto',
		contactForm: 'Formulario de contacto',
		website: 'Sitio web',
		languages: 'Idiomas',
		otherLanguage: 'English version',
	},
	en: {
		experience: 'Work experience',
		projects: 'Projects',
		builtWith: 'Built with',
		skills: 'Skills',
		education: 'Education',
		hobbies: 'Hobbies',
		contact: 'Contact',
		contactForm: 'Contact form',
		website: 'Website',
		languages: 'Languages',
		otherLanguage: 'Versión en español',
	},
}

export const otherLanguage = (language: Language): Language =>
	language === 'es' ? 'en' : 'es'
