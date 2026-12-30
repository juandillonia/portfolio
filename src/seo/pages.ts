import type { Language, MemoryId } from '../content/types'

export const SITE_URL = 'https://juancruzdillon.com.ar'
export const LANGUAGES: Language[] = ['es', 'en']

/** La portada y una página por recuerdo. */
export type PageId = 'home' | MemoryId

export interface Page {
	path: string
	/** Título y descripción que muestran los buscadores. */
	title: string
	description: string
}

/** Cada página tiene su propia dirección en cada idioma. */
export const PAGES: Record<PageId, Record<Language, Page>> = {
	home: {
		es: {
			path: '/',
			title: 'Juan Cruz Dillon · Programador frontend Vue.js, Buenos Aires',
			description:
				'Programador desde 2019, especializado en frontend con ' +
				'Vue.js y Smart TV. Buenos Aires, Argentina. Escucho ' +
				'ofertas de trabajo y freelance.',
		},
		en: {
			path: '/en.html',
			title: 'Juan Cruz Dillon · Vue.js Frontend Developer, Buenos Aires',
			description:
				'Software developer since 2019, specialized in Vue.js and ' +
				'Smart TV apps. Buenos Aires, Argentina. Open to jobs and ' +
				'freelance work.',
		},
	},
	experience: {
		es: {
			path: '/experiencia.html',
			title: 'Experiencia laboral · Juan Cruz Dillon, programador',
			description:
				'Dónde trabajó Juan Cruz Dillon: frontend y Smart TV en ' +
				'Telecentro, full stack en ORT Argentina y CRM en Global ' +
				'Business Consulting.',
		},
		en: {
			path: '/experience.html',
			title: 'Work experience · Juan Cruz Dillon, developer',
			description:
				'Where Juan Cruz Dillon has worked: frontend and Smart TV ' +
				'at Telecentro, full stack at ORT Argentina, CRM at Global ' +
				'Business Consulting.',
		},
	},
	projects: {
		es: {
			path: '/proyectos.html',
			title: 'Proyectos · Juan Cruz Dillon, programador',
			description:
				'Autika, Cuentas Claras, Streamy, TuCasa y más: qué hace ' +
				'cada proyecto de Juan Cruz Dillon y con qué tecnologías ' +
				'está hecho.',
		},
		en: {
			path: '/projects.html',
			title: 'Projects · Juan Cruz Dillon, developer',
			description:
				'Autika, Cuentas Claras, Streamy, TuCasa and more: what ' +
				'each of Juan Cruz Dillon’s projects does and what it is ' +
				'built with.',
		},
	},
	hobbies: {
		es: {
			path: '/hobbies.html',
			title: 'Hobbies · Juan Cruz Dillon, programador',
			description:
				'Qué hace Juan Cruz Dillon fuera del trabajo: gimnasio, ' +
				'cocina y proyectos propios que ayudan a otras personas.',
		},
		en: {
			path: '/hobbies-en.html',
			title: 'Hobbies · Juan Cruz Dillon, developer',
			description:
				'What Juan Cruz Dillon does outside of work: the gym, ' +
				'cooking and personal projects that help other people.',
		},
	},
	about: {
		es: {
			path: '/sobre-mi.html',
			title: 'Sobre mí · Juan Cruz Dillon, programador',
			description:
				'Quién es Juan Cruz Dillon: sus habilidades, su formación ' +
				'y su disponibilidad para trabajos y proyectos freelance.',
		},
		en: {
			path: '/about.html',
			title: 'About me · Juan Cruz Dillon, developer',
			description:
				'Who Juan Cruz Dillon is: skills, education and ' +
				'availability for jobs and freelance projects.',
		},
	},
}

export const PAGE_IDS = Object.keys(PAGES) as PageId[]

export const LLMS_PATHS: Record<Language, string> = {
	es: '/llms.txt',
	en: '/llms-en.txt',
}

/** El mismo contenido del sitio, para programas. */
export const JSON_PATH = '/portfolio.json'

/** Textos del resumen y de llms.txt. */
export const SUMMARY_TEXT = {
	es: {
		home: 'Inicio',
		experience: 'Experiencia laboral',
		projects: 'Proyectos',
		hobbies: 'Hobbies',
		about: 'Sobre mí',
		builtWith: 'Hecho con',
		skills: 'Habilidades',
		education: 'Formación',
		contact: 'Contacto',
		contactForm: 'Formulario de contacto',
		languages: 'Idiomas',
		data: 'Los mismos datos en JSON',
		otherLanguage: 'English version',
	},
	en: {
		home: 'Home',
		experience: 'Work experience',
		projects: 'Projects',
		hobbies: 'Hobbies',
		about: 'About me',
		builtWith: 'Built with',
		skills: 'Skills',
		education: 'Education',
		contact: 'Contact',
		contactForm: 'Contact form',
		languages: 'Languages',
		data: 'The same data as JSON',
		otherLanguage: 'Versión en español',
	},
}

export const otherLanguage = (language: Language): Language =>
	language === 'es' ? 'en' : 'es'

/** Reconoce una dirección; `/proyectos` vale igual que `/proyectos.html`. */
export function findPage(path: string) {
	const file = path === '/' || path.endsWith('.html') ? path : `${path}.html`
	for (const id of PAGE_IDS) {
		for (const language of LANGUAGES) {
			if (PAGES[id][language].path === file) return { id, language }
		}
	}
	return null
}
