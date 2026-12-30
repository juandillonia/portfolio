import * as THREE from 'three'
import { breathe, gpuDone, haste } from './breathe'

type ShadowLight = THREE.SpotLight | THREE.DirectionalLight
type Drawable = THREE.Mesh | THREE.Points | THREE.Line

/** Cuántos materiales ya conocidos se ensayan juntos. */
const BATCH = 6
/** Lo mismo, si alguien ya está esperando para entrar. */
const HASTY_BATCH = 24
/** Lado del ensayo, en píxeles: alcanza para que la placa se prepare. */
const CORNER = 64

/**
 * Ensaya una escena antes de mostrarla, de a un material por vez.
 *
 * La primera vez que algo se dibuja, la placa tiene que compilar su shader y
 * recibir sus formas y texturas. Todo junto congela la página; repartido
 * entre muchos cuadros, no se nota.
 */
export async function rehearse(
	renderer: THREE.WebGLRenderer,
	scene: THREE.Scene,
	camera: THREE.Camera,
	target: THREE.WebGLRenderTarget,
) {
	const groups = groupByMaterial(scene)
	const curtain = hideAll(scene, [...groups.values()].flat())
	const lamps = shadowLights(scene)

	const perform = (items: Drawable[]) => {
		curtain.show(items)
		const hasShadow = items.some((item) => item.castShadow)
		for (const lamp of lamps) lamp.shadow.needsUpdate = hasShadow
		renderInCorner(renderer, scene, camera, target)
		curtain.hide(items)
	}

	let waiting: Drawable[][] = []
	for (const group of groups.values()) {
		const known = renderer.info.programs!.length
		renderer.compile(group[0]!, camera, scene)
		waiting.push(group)
		// Un shader nuevo es lo más caro: se ensaya solo y sin apuro.
		const isNew = renderer.info.programs!.length > known
		const limit = haste.value ? HASTY_BATCH : isNew ? 1 : BATCH
		if (waiting.length < limit) continue
		// Compila en paralelo: se la espera sin frenar la página.
		if (isNew) await renderer.compileAsync(group[0]!, camera, scene)
		await breathe()
		perform(waiting.flat())
		waiting = []
		await gpuDone(renderer)
	}
	perform(waiting.flat())
	await gpuDone(renderer)

	curtain.open()
	// Las sombras del ensayo tenían un solo material: se rehacen completas.
	for (const lamp of lamps) lamp.shadow.needsUpdate = true
}

/** Dibuja en una esquina de la imagen: pintarla entera sería en vano. */
function renderInCorner(
	renderer: THREE.WebGLRenderer,
	scene: THREE.Scene,
	camera: THREE.Camera,
	target: THREE.WebGLRenderTarget,
) {
	const previous = renderer.getRenderTarget()
	const viewport = target.viewport.clone()
	target.viewport.set(0, 0, CORNER, CORNER)
	renderer.setRenderTarget(target)
	renderer.render(scene, camera)
	target.viewport.copy(viewport)
	renderer.setRenderTarget(previous)
}

function groupByMaterial(scene: THREE.Scene) {
	const groups = new Map<unknown, Drawable[]>()
	scene.traverse((object) => {
		const item = object as Drawable
		if (!item.material) return
		const group = groups.get(item.material)
		if (group) group.push(item)
		else groups.set(item.material, [item])
	})
	return groups
}

function shadowLights(scene: THREE.Scene) {
	const lamps: ShadowLight[] = []
	scene.traverse((object) => {
		const light = object as ShadowLight
		if (light.isLight && light.castShadow) lamps.push(light)
	})
	return lamps
}

/**
 * Esconde todo sin tocar las luces, y después deja cada cosa como estaba.
 * Se usan las capas y no `visible`, que escondería también a los hijos.
 */
function hideAll(scene: THREE.Scene, items: Drawable[]) {
	const before = new Map(
		items.map((item) => [
			item,
			{ mask: item.layers.mask, isCulled: item.frustumCulled },
		]),
	)
	const hidden: THREE.Object3D[] = []
	const levels: THREE.LOD[] = []
	scene.traverse((object) => {
		if (!object.visible && !(object as THREE.Light).isLight) {
			hidden.push(object)
		}
		const lod = object as THREE.LOD
		if (lod.isLOD) {
			levels.push(lod)
			// Se ensayan la forma de cerca y la de lejos.
			for (const { object: level } of lod.levels) level.visible = true
			lod.autoUpdate = false
		}
	})
	for (const object of hidden) object.visible = true

	const hide = (group: Drawable[]) => {
		for (const item of group) item.layers.mask = 0
	}
	hide(items)
	return {
		hide,
		show(group: Drawable[]) {
			for (const item of group) {
				item.layers.mask = before.get(item)!.mask
				item.frustumCulled = false
			}
		},
		open() {
			for (const [item, { mask, isCulled }] of before) {
				item.layers.mask = mask
				item.frustumCulled = isCulled
			}
			for (const object of hidden) object.visible = false
			for (const lod of levels) lod.autoUpdate = true
		},
	}
}
