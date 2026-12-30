import type { PerspectiveCamera, Scene } from 'three'

/** Todo lugar que se puede mostrar en pantalla. */
export interface Stage {
	readonly scene: Scene
	update(dt: number): void
}

/**
 * Un recuerdo: un lugar con varias paradas (un trabajo, un proyecto...).
 * El progreso va de 0 (primera parada) a `stops - 1` (última).
 */
export interface MemoryWorld extends Stage {
	readonly stops: number
	/** Ubica la cámara para un punto del recorrido. */
	placeCamera(camera: PerspectiveCamera, progress: number): void
	/** Avisa en qué parada está la persona. */
	setActiveStop(index: number): void
}
