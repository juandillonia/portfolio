import * as THREE from 'three'

/**
 * Compila varios shaders a la vez, sin frenar la página. Si no, cada uno se
 * compilaría en fila la primera vez que se dibuja.
 */
export async function compileMaterials(
	renderer: THREE.WebGLRenderer,
	materials: THREE.Material[],
) {
	const shape = new THREE.PlaneGeometry()
	// Igual a la que usa three.js en pantalla completa: si no, no sirve.
	shape.deleteAttribute('normal')
	const scene = new THREE.Scene()
	for (const material of materials) {
		scene.add(new THREE.Mesh(shape, material))
	}
	await renderer.compileAsync(scene, new THREE.OrthographicCamera())
}
