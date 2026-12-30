import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Funde en una sola malla todo lo que comparte material. Cada malla es una
 * orden a la placa de video: pasar de cientos a unas pocas es lo que más
 * fluidez da. Solo sirve para decorado que no se mueve.
 */
export function mergeStatic(decor: THREE.Object3D) {
	decor.updateMatrixWorld(true)
	const fromWorld = decor.matrixWorld.clone().invert()
	const groups = new Map<THREE.Material, THREE.Mesh[]>()
	decor.traverse((object) => {
		const mesh = object as THREE.Mesh
		if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh)
			return
		const material = mesh.material as THREE.Material
		// Los shaders propios dependen de la posición de cada malla.
		if (material instanceof THREE.ShaderMaterial) return
		groups.set(material, [...(groups.get(material) ?? []), mesh])
	})

	for (const [material, meshes] of groups) {
		if (meshes.length < 2) continue
		const parts = meshes.map((mesh) => {
			const part = mesh.geometry.index
				? mesh.geometry.toNonIndexed()
				: mesh.geometry.clone()
			for (const name of Object.keys(part.attributes)) {
				const isBasic = ['position', 'normal', 'uv'].includes(name)
				if (!isBasic) part.deleteAttribute(name)
			}
			part.morphAttributes = {}
			const toDecor = fromWorld.clone().multiply(mesh.matrixWorld)
			return part.applyMatrix4(toDecor)
		})
		const merged = new THREE.Mesh(mergeGeometries(parts), material)
		// El decorado va último: lo que quede tapado no se calcula.
		merged.renderOrder = 1
		decor.add(merged)
		for (const mesh of meshes) mesh.removeFromParent()
	}
	return decor
}
