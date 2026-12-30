import type { PerspectiveCamera, Ray, Scene, Vector3 } from 'three'
import type { Shot } from '../core/camera-rig'
import type { Grade } from '../core/grade'

/** Todo lugar que se puede mostrar en pantalla. */
export interface Stage {
	/** Corrección de color, propia de cada lugar. */
	readonly grade: Grade
	readonly scene: Scene
	update(dt: number): void
}

/**
 * Un recuerdo: un lugar que se recorre y donde hay cosas para abrir.
 * Cada parada (un trabajo, un proyecto...) es un objeto que se toca.
 */
export interface MemoryWorld extends Stage {
	/** Dónde está cada objeto, en vivo: ahí se dibuja su etiqueta. */
	readonly hotspots: Vector3[]
	/** Dónde va cada etiqueta, si no es sobre el objeto mismo. */
	readonly labels?: Vector3[]
	/** Toma para mirar el lugar. Avanza de 0 a la última parada. */
	exploreShot(progress: number): Shot
	/** Toma de cerca, para leer una parada abierta. */
	stopShot(index: number): Shot
	/** Abre una parada, o las cierra todas con `null`. */
	open(index: number | null): void
	/** La varita apunta a una parada, o a ninguna. */
	hover(index: number | null): void
	/** La varita se mueve por el lugar: cada recuerdo reacciona distinto. */
	wave(ray: Ray): void
	/** Se llama en cada cuadro, para que las luces sigan a la cámara. */
	followCamera?(camera: PerspectiveCamera): void
	/** Detalle bajo la varita (una habilidad), si hay alguno. */
	detailAt?(ray: Ray): Detail | null
}

export interface Detail {
	index: number
	point: Vector3
}
