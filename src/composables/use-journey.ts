import { computed, ref, shallowRef } from 'vue'
import { IS_PREVIEW, type LoadedPortfolio } from '../content/api'
import type { MemoryId } from '../content/types'
import type { Experience } from '../experience/experience'
import type { SpellId } from '../experience/spells/spells'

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
const stop = ref(0)
const isMuted = ref(true)
const isReady = ref(false)
const experience = shallowRef<Experience | null>(null)
const loaded = shallowRef<LoadedPortfolio | null>(null)

/** Lo que pidió la dirección con la que se abrió el sitio. */
let destination = location.pathname

/** Estado y acciones de todo el recorrido. */
export function useJourney() {
	const portfolio = computed(() => loaded.value!.portfolio)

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
		stop.value = 0
		setPath(MEMORY_PATHS[id])
		await experience.value!.enterMemory(id)
		place.value = 'memory'
	}

	async function leaveMemory() {
		if (place.value !== 'memory') return
		place.value = 'traveling'
		setPath('/')
		await experience.value!.leaveMemory()
		memoryId.value = null
		place.value = 'office'
	}

	function goToStop(index: number) {
		if (place.value !== 'memory') return
		stop.value = Math.min(Math.max(index, 0), stopCount.value - 1)
		experience.value!.setProgress(stop.value)
	}

	async function openLetter() {
		if (place.value === 'memory') await leaveMemory()
		if (place.value !== 'office') return
		place.value = 'letter'
		setPath(LETTER_PATH)
		await experience.value!.approachOwl()
	}

	async function closeLetter() {
		setPath('/')
		place.value = 'office'
		await experience.value!.goHome()
	}

	/** La carta ya salió hacia el servidor: ahora parte la lechuza. */
	async function dispatchOwl() {
		setPath('/')
		place.value = 'traveling'
		await experience.value!.dispatchOwl()
		place.value = 'office'
	}

	function castSpell(spell: SpellId) {
		if (place.value === 'threshold') {
			if (spell === 'lumos') void enterCastle(!isMuted.value)
			return
		}
		if (place.value === 'scroll' || !experience.value) return
		experience.value.cast(spell)
		if (spell === 'accio') void openLetter()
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
		setPath('/')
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
		stopCount,
		isMuted,
		isReady,
		experience,
		loaded,
		portfolio,
		enterCastle,
		enterMemory,
		leaveMemory,
		goToStop,
		openLetter,
		closeLetter,
		dispatchOwl,
		castSpell,
		setMuted,
		openScroll,
		closeScroll,
	}
}

function setPath(path: string) {
	if (IS_PREVIEW) return
	if (location.pathname !== path) history.replaceState(null, '', path)
}
