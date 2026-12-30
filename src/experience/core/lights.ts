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
	const light = new THREE.PointLight(0xffb06a, intensity, distance, 1.7)
	light.position.set(x, y, z)
	light.userData.isFire = true
	return light
}

interface KeyLightOptions {
	from: [number, number, number]
	to: [number, number, number]
	color: number
	intensity: number
	/** Apertura del cono, en radianes. */
	angle?: number
	shadowSize: number
	isFire?: boolean
}

/** Luz principal de una escena: la que dibuja las sombras. */
export function createKeyLight(options: KeyLightOptions) {
	const { from, to, color, intensity, angle = 0.9, shadowSize } = options
	const light = new THREE.SpotLight(color, intensity, 40, angle, 0.7, 1.4)
	light.position.set(...from)
	light.target.position.set(...to)
	light.userData.isFire = options.isFire ?? false
	light.castShadow = true
	light.shadow.mapSize.setScalar(shadowSize)
	light.shadow.camera.near = 0.4
	light.shadow.camera.far = 30
	light.shadow.bias = -0.0004
	light.shadow.normalBias = 0.025
	light.shadow.radius = 5
	// Casi nada se mueve: la sombra se dibuja una sola vez.
	light.shadow.autoUpdate = false
	light.shadow.needsUpdate = true
	return light
}

interface SkyLightOptions {
	from: [number, number, number]
	to: [number, number, number]
	color: number
	intensity: number
	/** Metros que cubre la sombra hacia cada lado. */
	area: number
	shadowSize: number
}

/** Luz pareja que viene de muy lejos: la luna o un techo de velas. */
export function createSkyLight(options: SkyLightOptions) {
	const { from, to, color, intensity, area, shadowSize } = options
	const light = new THREE.DirectionalLight(color, intensity)
	light.position.set(...from)
	light.target.position.set(...to)
	light.target.updateMatrixWorld()
	light.castShadow = true
	light.shadow.mapSize.setScalar(shadowSize)
	const { camera } = light.shadow
	camera.left = camera.bottom = -area
	camera.right = camera.top = area
	camera.far = 70
	light.shadow.bias = -0.0005
	light.shadow.normalBias = 0.04
	light.shadow.radius = 4
	light.shadow.autoUpdate = false
	light.shadow.needsUpdate = true
	return light
}

/** Todo lo sólido proyecta y recibe sombra. */
export function enableShadows(scene: THREE.Object3D) {
	scene.traverse((object) => {
		const mesh = object as THREE.Mesh
		if (!mesh.isMesh) return
		const material = mesh.material as THREE.Material
		if (material instanceof THREE.ShaderMaterial) return
		if (material.transparent || !material.colorWrite) return
		mesh.castShadow = true
		mesh.receiveShadow = true
	})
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
