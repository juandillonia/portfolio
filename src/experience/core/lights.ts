import * as THREE from 'three'
import { magic } from './magic'

/** Luz cálida de fuego: titila y depende de las velas encendidas. */
export function createFireLight(
	x: number,
	y: number,
	z: number,
	intensity: number,
	distance = 12,
) {
	const light = new THREE.PointLight(0xff9a4a, intensity, distance, 1.7)
	light.position.set(x, y, z)
	light.userData.isFire = true
	return light
}

/**
 * Atenúa todas las luces de una escena según Lumos, Nox e Incendio.
 * Las luces con `userData.manual` se manejan solas.
 */
export class LightDimmer {
	private lights: { light: THREE.Light; intensity: number }[] = []
	private environment: number

	constructor(private scene: THREE.Scene) {
		this.environment = scene.environmentIntensity
		scene.traverse((object) => {
			const light = object as THREE.Light
			if (!light.isLight || light.userData.manual) return
			this.lights.push({ light, intensity: light.intensity })
		})
	}

	update() {
		const ambient = magic.light.value
		this.scene.environmentIntensity =
			this.environment * (0.12 + 0.88 * ambient)

		this.lights.forEach(({ light, intensity }, index) => {
			const fire = light.userData.isFire ? this.fireStrength(index) : 1
			light.intensity = intensity * (0.06 + 0.94 * ambient) * fire
		})
	}

	private fireStrength(index: number) {
		const time = magic.time.value
		const seed = index * 3.7
		const flicker =
			0.9 + 0.1 * Math.sin(time * 9 + seed) * Math.sin(time * 5.3 + seed)
		return Math.min(magic.flame.value, 2.2) * flicker
	}
}

/**
 * Luces reservadas para la magia. Están siempre en la escena, apagadas,
 * para que lanzar un hechizo no obligue a recompilar materiales.
 */
export class SpellLights {
	readonly wand = createSpellLight(0xcfe2ff, 7)
	readonly patronus = createSpellLight(0x8fc4ff, 9)

	constructor(scene: THREE.Scene) {
		scene.add(this.wand, this.patronus)
	}

	/** La punta de la varita ilumina delante de la cámara. */
	followWand(ray: THREE.Ray) {
		ray.at(1.9, this.wand.position)
		const flicker = 1 + 0.06 * Math.sin(magic.time.value * 7)
		this.wand.intensity = magic.lumos.value * 5 * flicker
	}
}

function createSpellLight(color: number, distance: number) {
	const light = new THREE.PointLight(color, 0, distance, 1.5)
	light.userData.manual = true
	return light
}
