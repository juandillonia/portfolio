import { computed, ref, shallowRef, watch } from 'vue'
import { LOCAL_CONTENT, loadPortfolio } from '../content/api'
import type { MemoryId } from '../content/types'
import { AudioEngine } from '../experience/audio/audio-engine'
import type { Experience } from '../experience/experience'
import type { SpellId } from '../experience/spells/spells'
import { findPage } from '../seo/pages'
import { closeLayer, isOpen, openLayer, setPage, setPath } from './site-path'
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

const LETTER_PATH = '/lechuza'
export const SCROLL_PATH = '/pergamino'

const place = ref<Place>('threshold')
const memoryId = ref<MemoryId | null>(null)
/** Lo que está abierto para leer. Con `null` se está explorando. */
const stop = ref<number | null>(null)
/** Cuánto se caminó dentro del recuerdo. */
const steps = ref(0)
const isBookOpen = ref(false)
/** El sonido viene marcado; recién suena después del primer clic. */
const isMuted = ref(false)
/** El despacho ya se puede ver. */
const isReady = ref(false)
/** El sonido arranca con el primer clic, aunque falte cargar el 3D. */
const audio = new AudioEngine()
const experience = shallowRef<Experience | null>(null)
const loaded = shallowRef(LOCAL_CONTENT)
/** El contenido de la API, o la copia local si no contesta. */
const content = loadPortfolio().then((result) => {
	loaded.value = result
	return result.portfolio
})

/** Lo que pidió la dirección con la que se abrió el sitio. */
let destination = location.pathname

const { language } = useLanguage()
/** La voz de los hechizos habla el idioma del sitio. */
watch(language, (value) => audio.setLanguage(value), { immediate: true })

/** Espera a que el despacho esté listo. */
function whenReady() {
	return new Promise<void>((resolve) => {
		if (isReady.value) return resolve()
		const stop = watch(isReady, () => {
			stop()
			resolve()
		})
	})
}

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
		if (place.value !== 'threshold') return
		setMuted(!withSound)
		audio.play('spell')
		place.value = 'traveling'
		await whenReady()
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
		setPage(id, language.value)
		openLayer('memory', leaveMemory)
		await experience.value!.enterMemory(id)
		place.value = 'memory'
		// Pidió volver mientras caía: sale apenas llega.
		if (!isOpen('memory')) await leaveMemory()
	}

	async function leaveMemory() {
		if (place.value !== 'memory') return experience.value!.hurry()
		place.value = 'traveling'
		stop.value = null
		closeLayer('memory')
		setPage('home', language.value)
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
		openLayer('stop', closeStop)
	}

	function closeStop() {
		if (stop.value === null) return
		stop.value = null
		closeLayer('stop')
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
		openLayer('letter', closeLetter)
		await experience.value!.approachOwl()
	}

	async function closeLetter() {
		closeLayer('letter')
		setPage('home', language.value)
		place.value = 'office'
		await experience.value!.goHome()
	}

	/** La carta ya salió hacia el servidor: ahora parte la lechuza. */
	async function dispatchOwl() {
		closeLayer('letter')
		setPage('home', language.value)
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
		audio.setMuted(muted)
	}

	function openScroll() {
		closeLayer('memory')
		closeLayer('letter')
		place.value = 'scroll'
		setPath(SCROLL_PATH)
		openLayer('scroll', closeScroll)
		experience.value?.setPaused(true)
	}

	/** Vuelve de la versión de lectura al punto de partida. */
	function closeScroll() {
		setPage('home', language.value)
		// Recarga después de que cambie la dirección.
		queueMicrotask(() => location.reload())
	}

	function openBook() {
		isBookOpen.value = true
		openLayer('book', closeBook)
	}

	function closeBook() {
		isBookOpen.value = false
		closeLayer('book')
	}

	/** Un paso atrás: cierra lo último que se abrió. */
	function goBack() {
		if (isBookOpen.value) return closeBook()
		if (place.value === 'scroll') return closeScroll()
		if (place.value === 'letter') return void closeLetter()
		if (stop.value !== null) return closeStop()
		if (place.value === 'memory') void leaveMemory()
	}

	/** Si se entró por un enlace directo, continúa hasta ese lugar. */
	async function followDestination() {
		const path = destination
		destination = '/'
		if (path === LETTER_PATH) return openLetter()
		const page = findPage(path)
		if (page && page.id !== 'home') await enterMemory(page.id)
	}

	return {
		place,
		memoryId,
		stop,
		steps,
		stopCount,
		isBookOpen,
		isMuted,
		isReady,
		experience,
		loaded,
		content,
		audio,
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
		openBook,
		closeBook,
		goBack,
	}
}
