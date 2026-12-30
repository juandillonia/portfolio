import * as THREE from 'three'
import { magic } from './magic'

export interface Reflections {
	/** Lo que se ve alrededor, nítido: para vidrio y agua. */
	cube: THREE.CubeTexture
	/** Lo mismo, listo para metales y piedra pulida. */
	environment: THREE.Texture
}

/**
 * Fotografía el lugar en las seis direcciones, con las velas prendidas.
 * Así los metales, el vidrio y el agua reflejan la sala de verdad.
 */
export function captureReflections(
	renderer: THREE.WebGLRenderer,
	scene: THREE.Scene,
	from: THREE.Vector3,
	size: number,
): Reflections {
	const { light, flame } = magic
	const before = { light: light.value, flame: flame.value }
	light.value = flame.value = 1

	const target = new THREE.WebGLCubeRenderTarget(size, {
		type: THREE.HalfFloatType,
		generateMipmaps: true,
		minFilter: THREE.LinearMipmapLinearFilter,
	})
	const camera = new THREE.CubeCamera(0.2, 60, target)
	camera.position.copy(from)
	camera.update(renderer, scene)

	const generator = new THREE.PMREMGenerator(renderer)
	const environment = generator.fromCubemap(target.texture).texture
	generator.dispose()

	light.value = before.light
	flame.value = before.flame
	return { cube: target.texture, environment }
}
