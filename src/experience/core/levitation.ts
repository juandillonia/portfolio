import type { Object3D } from 'three'
import { magic } from './magic'

interface Floating {
	object: Object3D
	baseY: number
	baseTiltX: number
	baseTiltZ: number
	height: number
	seed: number
}

const floating: Floating[] = []

/** Registra un objeto para que flote con Wingardium Leviosa. */
export function makeLevitable<T extends Object3D>(object: T, height = 0.5): T {
	floating.push({
		object,
		height,
		baseY: object.position.y,
		baseTiltX: object.rotation.x,
		baseTiltZ: object.rotation.z,
		seed: floating.length * 1.7,
	})
	return object
}

export function updateLevitation() {
	const strength = magic.levitate.value
	const time = magic.time.value

	for (const item of floating) {
		const { object, seed } = item
		const bob = 1 + 0.35 * Math.sin(time * 1.3 + seed)
		const tiltX = 0.22 * Math.sin(time * 0.9 + seed * 2)
		const tiltZ = 0.22 * Math.cos(time * 0.8 + seed)

		object.position.y = item.baseY + strength * item.height * bob
		object.rotation.x = item.baseTiltX + strength * tiltX
		object.rotation.z = item.baseTiltZ + strength * tiltZ
	}
}
