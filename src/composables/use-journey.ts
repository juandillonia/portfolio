import { computed, ref, shallowRef } from 'vue'
import { LOCAL_CONTENT } from '../content/api'
import type { MemoryId } from '../content/types'
import type { Experience } from '../experience/experience'
import type { SpellId } from '../experience/spells/spells'
import { setHomePath, setPath } from './site-path'
import { useLanguage } from './use-language'

/**
 * En qué momento del viaje está la persona:
 * - threshold: a oscuras, antes de Lumos.
 * - office: en el despacho, eligiendo un frasco.
 * - traveling: durante una animación (inmersión, vuelo, intro).
 * - memory: recorriendo un recuerdo.
 * - letter: escribiendo la carta.
 * - scroll: en la versión de lectura, sin 3D.
 */
export type Place =
	'threshold' | 'office' | 'traveling' | 'memory' | 'letter' | 'scroll'

/** Dirección propia de cada recuerdo, para poder compartirla. */
const MEMORY_PATHS: Record<MemoryId, string> = {
	experience: '/experiencia',
	projects: '/proyectos',
	hobbies: '/hobbies',
	about: '/sobre-mi',
}
const LETTER_PATH = '/lechuza'
export const SCROLL_PATH = '/pergamino'

const place = ref<Place>('threshold')
const memoryId = ref<MemoryId | null>(null)
/** Lo que está abierto para leer. Con `null` se está explorando. */
const stop = ref<number | null>(null)
/** Cuánto se caminó dentro del recuerdo. */
const steps = ref(0)
/** El sonido viene marcado; recién suena después del primer clic. */
const isMuted = ref(false)
const isReady = ref(false)
const experience = shallowRef<Experience | null>(null)
const loaded = shallowRef(LOCAL_CONTENT)

/** Lo que pidió la dirección con la que se abrió el sitio. */
let destination = location.pathname

const { language } = useLanguage()

/** Estado y acciones de todo el recorrido. */
export function useJourney() {
	const portfolio = computed(() => loaded.value.portfolio)

	const stopCount = computed(() => {
		const content = portfolio.value
		const counts: Record<MemoryId, number> = {
			experience: content.experiences.length,
			projects: content.projects.length,
			hobbies: content.hobbies.length,
			about: 3,
		}
		return memoryId.value ? counts[memoryId.value] : 0
	})

	async function enterCastle(withSound: boolean) {
		setMuted(!withSound)
		place.value = 'traveling'
		await experience.value!.begin()
		place.value = 'office'
		await followDestination()
	}

	async function enterMemory(id: MemoryId) {
		if (place.value !== 'office') return
		place.value = 'traveling'
		memoryId.value = id
		stop.value = null
		steps.value = 0
		setPath(MEMORY_PATHS[id])
		await experience.value!.enterMemory(id)
		place.value = 'memory'
	}

	async function leaveMemory() {
		if (place.value !== 'memory') return
		place.value = 'traveling'
		stop.value = null
		setHomePath(language.value)
		await experience.value!.leaveMemory()
		memoryId.value = null
		place.value = 'office'
	}

	/** Abre para leer un trabajo, un proyecto, un hobby... */
	function openStop(index: number) {
		if (place.value !== 'memory') return
		if (index < 0 || index >= stopCount.value) return
		stop.value = index
		// Al cerrar, se sigue caminando desde ahí.
		steps.value = index
		experience.value!.setProgress(index)
		experience.value!.openMemoryStop(index)
	}

	function closeStop() {
		stop.value = null
		experience.value!.openMemoryStop(null)
	}

	/** Avanza (o retrocede) sin abrir nada. Con `1` se da un paso. */
	function walk(distance: number) {
		if (place.value === 'office') experience.value!.walkOffice(distance)
		if (place.value !== 'memory' || stop.value !== null) return
		const last = stopCount.value - 1
		steps.value = Math.min(Math.max(steps.value + distance, 0), last)
		experience.value!.setProgress(steps.value)
	}

	async function openLetter() {
		if (place.value === 'memory') await leaveMemory()
		if (place.value !== 'office') return
		place.value = 'letter'
		setPath(LETTER_PATH)
		await experience.value!.approachOwl()
	}

	async function closeLetter() {
		setHomePath(language.value)
		place.value = 'office'
		await experience.value!.goHome()
	}

	/** La carta ya salió hacia el servidor: ahora parte la lechuza. */
	async function dispatchOwl() {
		setHomePath(language.value)
		place.value = 'traveling'
		await experience.value!.dispatchOwl()
		place.value = 'office'
	}

	/** Accio trae lo que hay cerca: un objeto del recuerdo o la lechuza. */
	function summon() {
		if (place.value !== 'memory') return void openLetter()
		const pointed = experience.value!.touchMemory()
		const nearest = stop.value === null ? Math.round(steps.value) : null
		const index = pointed ?? nearest
		if (index !== null) openStop(index)
	}

	function castSpell(spell: SpellId) {
		if (place.value === 'threshold') {
			if (spell === 'lumos') void enterCastle(!isMuted.value)
			return
		}
		if (place.value === 'scroll' || !experience.value) return
		experience.value.cast(spell)
		if (spell === 'accio') summon()
		if (spell === 'finite') void leaveMemory()
	}

	function setMuted(muted: boolean) {
		isMuted.value = muted
		experience.value?.audio.setMuted(muted)
	}

	function openScroll() {
		place.value = 'scroll'
		setPath(SCROLL_PATH)
		experience.value?.setPaused(true)
	}

	/** Vuelve de la versión de lectura al punto de partida. */
	function closeScroll() {
		setHomePath(language.value)
		location.reload()
	}

	/** Si se entró por un enlace directo, continúa hasta ese lugar. */
	async function followDestination() {
		const path = destination
		destination = '/'
		if (path === LETTER_PATH) return openLetter()
		const match = Object.entries(MEMORY_PATHS).find(
			([, memoryPath]) => memoryPath === path,
		)
		if (match) await enterMemory(match[0] as MemoryId)
	}

	return {
		place,
		memoryId,
		stop,
		steps,
		stopCount,
		isMuted,
		isReady,
		experience,
		loaded,
		portfolio,
		enterCastle,
		enterMemory,
		leaveMemory,
		openStop,
		closeStop,
		walk,
		openLetter,
		closeLetter,
		dispatchOwl,
		castSpell,
		setMuted,
		openScroll,
		closeScroll,
	}
}
