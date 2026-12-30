import { onBeforeUnmount, onMounted } from 'vue'
import { useJourney } from './use-journey'

/** Teclas para caminar: 1 avanza y -1 retrocede. */
const WALK_KEYS: Record<string, number> = {
	w: 1,
	s: -1,
	arrowup: 1,
	arrowdown: -1,
}

/** Los celulares y las tablets no tienen teclado a mano. */
export const HAS_KEYBOARD = matchMedia('(hover: hover)').matches
/** Pasos por segundo. */
const SPEED = 0.7

/** Mientras se mantiene apretada una tecla, se camina sin parar. */
export function useWalkKeys() {
	const { walk } = useJourney()
	const pressed = new Set<string>()
	let lastFrame = 0
	let request = 0

	function handleDown(event: KeyboardEvent) {
		const key = event.key.toLowerCase()
		const target = event.target as HTMLElement
		const isTyping = target.matches('input, textarea')
		const isShortcut = event.ctrlKey || event.metaKey || event.altKey
		if (!WALK_KEYS[key] || isTyping || isShortcut) return
		pressed.add(key)
		if (request) return
		lastFrame = performance.now()
		request = requestAnimationFrame(step)
	}

	function handleUp(event: KeyboardEvent) {
		pressed.delete(event.key.toLowerCase())
	}

	function step(now: number) {
		const seconds = Math.min((now - lastFrame) / 1000, 0.1)
		lastFrame = now
		const pushes = [...pressed].map((key) => WALK_KEYS[key]!)
		const direction = Math.sign(pushes.reduce((sum, push) => sum + push, 0))
		if (direction) walk(direction * SPEED * seconds)
		request = pressed.size ? requestAnimationFrame(step) : 0
	}

	/** Si la ventana pierde el foco, nunca llega el aviso de soltar. */
	const release = () => pressed.clear()

	onMounted(() => {
		window.addEventListener('keydown', handleDown)
		window.addEventListener('keyup', handleUp)
		window.addEventListener('blur', release)
	})
	onBeforeUnmount(() => {
		release()
		window.removeEventListener('keydown', handleDown)
		window.removeEventListener('keyup', handleUp)
		window.removeEventListener('blur', release)
	})
}
