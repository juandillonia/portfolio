import fallback from './fallback.json'
import type { Language, Portfolio } from './types'

const API_URL = import.meta.env.VITE_API_URL ?? ''
/** Vista previa sin backend: las cartas no se mandan y se avisa. */
export const IS_PREVIEW = import.meta.env.VITE_PREVIEW === 'true'
/** Si la API no contesta en este tiempo, se usa la copia local. */
const CONTENT_TIMEOUT = 2500

export interface LoadedPortfolio {
	portfolio: Portfolio
	/** La API responde: se puede ofrecer el CV para descargar. */
	isOnline: boolean
}

export interface Letter {
	name: string
	email: string
	message: string
	language: Language
	/** Campo trampa: una persona nunca lo ve ni lo completa. */
	website: string
}

export type LetterResult = 'sent' | 'too-many' | 'failed'

/** La copia del sitio: sirve hasta que contesta la API, o si no contesta. */
export const LOCAL_CONTENT: LoadedPortfolio = {
	portfolio: fallback as Portfolio,
	isOnline: false,
}

/** Trae el contenido de la API o, si no responde, la copia del sitio. */
export async function loadPortfolio(): Promise<LoadedPortfolio> {
	if (IS_PREVIEW) return LOCAL_CONTENT
	try {
		const response = await fetch(`${API_URL}/api/portfolio`, {
			signal: AbortSignal.timeout(CONTENT_TIMEOUT),
		})
		if (!response.ok) throw new Error(`HTTP ${response.status}`)
		return { portfolio: await response.json(), isOnline: true }
	} catch (error) {
		console.warn('La API no responde, uso la copia local:', error)
		return LOCAL_CONTENT
	}
}

export async function sendLetter(letter: Letter): Promise<LetterResult> {
	if (IS_PREVIEW) return 'sent'
	try {
		const response = await fetch(`${API_URL}/api/letters`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(letter),
		})
		if (response.ok) return 'sent'
		return response.status === 429 ? 'too-many' : 'failed'
	} catch {
		return 'failed'
	}
}

export function cvUrl(language: Language) {
	return `${API_URL}/api/cv/${language}`
}
