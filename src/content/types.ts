/** Idiomas del sitio. */
export type Language = 'es' | 'en'

/** Texto (o lista) escrito en todos los idiomas. */
export type Localized<T = string> = Record<Language, T>

/** Los cuatro frascos: cada uno abre un recuerdo distinto. */
export type MemoryId = 'experience' | 'projects' | 'hobbies' | 'about'

export type PatronusKind = 'stag' | 'horse' | 'fox' | 'wolf' | 'hare' | 'cat'

export interface Profile {
	name: string
	role: Localized
	location: Localized
	summary: Localized
	about: Localized
	languages: Localized
	/** Si escucha ofertas, y de qué tipo. */
	availability: Localized
	linkedin: string
}

export interface Experience {
	id: string
	company: string
	role: Localized
	period: Localized
	highlights: Localized<string[]>
	tags: Localized<string[]>
}

export interface Project {
	id: string
	name: Localized
	kind: Localized
	tagline: Localized
	description: Localized
	tags: Localized<string[]>
	/** Vacío cuando el proyecto no tiene un sitio público. */
	url: string
}

export interface Hobby {
	id: string
	patronus: PatronusKind
	name: Localized
	description: Localized
}

export interface Education {
	id: string
	title: Localized
	place: string
	period: Localized
}

export interface SkillGroup {
	id: string
	name: Localized
	items: Localized<string[]>
}

/** Todo el contenido del portfolio, tal como lo entrega la API. */
export interface Portfolio {
	profile: Profile
	experiences: Experience[]
	projects: Project[]
	hobbies: Hobby[]
	education: Education[]
	skills: SkillGroup[]
}
