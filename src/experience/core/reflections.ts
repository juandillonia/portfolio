import * as THREE from 'three'
import { gpuDone } from './breathe'
import { magic } from './magic'

export interface Reflections {
	/** Lo que se ve alrededor, nítido: para vidrio y agua. */
	cube: THREE.CubeTexture
	/** Lo mismo, listo para metales y piedra pulida. */
	environment: THREE.Texture
}

/**
 * Fotografía el lugar en las seis direcciones, con las velas prendidas.
 * Así los metales, el vidrio y el agua reflejan la sala de verdad. Saca una
 * foto por cuadro: las seis juntas frenarían la página.
 */
export async function captureReflections(
	renderer: THREE.WebGLRenderer,
	generator: THREE.PMREMGenerator,
	scene: THREE.Scene,
	from: THREE.Vector3,
	size: number,
	/** Ajusta las luces del lugar, si ya se estaba mostrando a oscuras. */
	relight = () => {},
): Promise<Reflections> {
	const target = new THREE.WebGLCubeRenderTarget(size, {
		type: THREE.HalfFloatType,
		generateMipmaps: true,
		minFilter: THREE.LinearMipmapLinearFilter,
	})
	const camera = new THREE.CubeCamera(0.2, 60, target)
	camera.position.copy(from)
	camera.coordinateSystem = renderer.coordinateSystem
	camera.updateCoordinateSystem()
	camera.updateMatrixWorld()
	for (const [face, eye] of camera.children.entries()) {
		// Las versiones chicas se calculan una vez, con las seis fotos listas.
		target.texture.generateMipmaps = face === 5
		photograph(
			renderer,
			scene,
			eye as THREE.PerspectiveCamera,
			() => renderer.setRenderTarget(target, face),
			relight,
		)
		await gpuDone(renderer)
	}

	const environment = generator.fromCubemap(target.texture).texture
	await gpuDone(renderer)
	return { cube: target.texture, environment }
}

/** Una foto con todas las velas prendidas, sin que se note en pantalla. */
function photograph(
	renderer: THREE.WebGLRenderer,
	scene: THREE.Scene,
	camera: THREE.PerspectiveCamera,
	aim: () => void,
	relight: () => void,
) {
	const { light, flame } = magic
	const before = { light: light.value, flame: flame.value }
	const previous = renderer.getRenderTarget()
	light.value = flame.value = 1
	relight()
	aim()
	renderer.render(scene, camera)
	renderer.setRenderTarget(previous)
	light.value = before.light
	flame.value = before.flame
	relight()
}
