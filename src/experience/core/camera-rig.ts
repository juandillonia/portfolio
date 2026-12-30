import * as THREE from 'three'
import { HIDDEN_IN_WATER } from './layers'

/** Dónde está y hacia dónde mira la cámara. Animable con GSAP. */
export interface Shot {
	position: THREE.Vector3
	target: THREE.Vector3
}

/**
 * Cámara con dos capas: la toma (que animan las secuencias) y un leve
 * movimiento que sigue al puntero, para sentir la profundidad del lugar.
 */
export class CameraRig {
	readonly camera = new THREE.PerspectiveCamera(46, 1, 0.05, 400)
	readonly shot: Shot = {
		position: new THREE.Vector3(0, 2, 8),
		target: new THREE.Vector3(0, 1.4, 0),
	}
	/** Cuánto responde al puntero. En la inmersión baja a 0. */
	parallax = 1
	/** Cuánto gira la cabeza hacia la varita. Sube dentro de un recuerdo. */
	freedom = 1
	/** Corre el centro de la imagen para dejarle lugar al texto (-1 a 1). */
	readonly shift = { x: 0, y: 0 }

	/** Pasos dados hacia adelante desde la toma, en metros. */
	stride = 0

	private pointer = new THREE.Vector2()
	private smoothPointer = new THREE.Vector2()
	private size = new THREE.Vector2(1, 1)

	constructor() {
		this.camera.layers.enable(HIDDEN_IN_WATER)
	}

	setPointer(x: number, y: number) {
		this.pointer.set(x, y)
	}

	resize(width: number, height: number) {
		this.size.set(width, height)
		this.camera.aspect = width / height
		// En vertical hace falta un ángulo mayor para ver la misma escena.
		this.camera.fov = width < height ? 62 : 46
	}

	/** Usa la toma actual como punto de vista. */
	applyShot() {
		this.camera.position.copy(this.shot.position)
		this.camera.lookAt(this.shot.target)
		this.camera.translateZ(-this.stride)
	}

	/** Suma el movimiento del puntero y el corrimiento de imagen. */
	finish(dt: number, time: number) {
		const smooth = 1 - Math.exp(-dt * 2.6)
		this.smoothPointer.lerp(this.pointer, smooth)

		const breath = Math.sin(time * 0.5) * 0.015
		this.camera.translateX(this.smoothPointer.x * 0.28 * this.parallax)
		this.camera.translateY(
			(this.smoothPointer.y * 0.14 + breath) * this.parallax,
		)
		const look = this.parallax * this.freedom
		this.camera.rotateY(-this.smoothPointer.x * 0.045 * look)
		this.camera.rotateX(this.smoothPointer.y * 0.03 * look)

		const { x: width, y: height } = this.size
		this.camera.setViewOffset(
			width,
			height,
			this.shift.x * width,
			this.shift.y * height,
			width,
			height,
		)
		this.camera.updateProjectionMatrix()
		this.camera.updateMatrixWorld()
	}
}
