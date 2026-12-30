import * as THREE from 'three'

interface CrowdOptions {
	/** Forma con todo el detalle y forma simple, para verla de lejos. */
	near: THREE.BufferGeometry
	far: THREE.BufferGeometry
	/** Desde qué distancia alcanza con la forma simple, en metros. */
	farFrom: number
	material: THREE.Material
	/** Lugar de cada copia. */
	matrices: THREE.Matrix4[]
	colors?: THREE.Color[]
	/** Lado de cada celda, en metros. */
	cell: number
	renderOrder?: number
}

/** Cuánto se pueden apartar las copias de su lugar al levitar (metros). */
const FLIGHT_MARGIN = 2

/**
 * Muchas copias de una misma forma, repartidas en celdas según su lugar.
 * Lo que queda fuera de cámara no se dibuja, y lo lejano usa menos caras.
 */
export function createCrowd(options: CrowdOptions) {
	const crowd = new THREE.Group()
	for (const members of splitInCells(options).values()) {
		crowd.add(createCell(options, members))
	}
	return crowd
}

/** Agrupa las copias que están en el mismo cuadrado del piso. */
function splitInCells({ matrices, cell }: CrowdOptions) {
	const cells = new Map<string, number[]>()
	const point = new THREE.Vector3()
	matrices.forEach((matrix, index) => {
		point.setFromMatrixPosition(matrix)
		const key = [point.x, point.z].map((n) => Math.floor(n / cell)).join()
		const members = cells.get(key)
		if (members) members.push(index)
		else cells.set(key, [index])
	})
	return cells
}

function createCell(options: CrowdOptions, members: number[]) {
	const { near, far, farFrom, material, matrices, colors } = options
	const detailed = new THREE.InstancedMesh(near, material, members.length)
	members.forEach((member, slot) => {
		detailed.setMatrixAt(slot, matrices[member]!)
		if (colors) detailed.setColorAt(slot, colors[member]!)
	})
	detailed.computeBoundingSphere()
	const { center, radius } = detailed.boundingSphere!

	// La forma simple usa los mismos lugares y colores, sin copiarlos.
	const simple = new THREE.InstancedMesh(far, material, 0)
	simple.count = members.length
	simple.instanceMatrix = detailed.instanceMatrix
	simple.instanceColor = detailed.instanceColor

	const levels = new THREE.LOD()
	levels.position.copy(center)
	for (const mesh of [detailed, simple]) {
		mesh.boundingSphere = new THREE.Sphere(center, radius + FLIGHT_MARGIN)
		mesh.receiveShadow = true
		mesh.renderOrder = options.renderOrder ?? 0
		// Los lugares ya están en metros de la escena: se resta el centro.
		mesh.position.copy(center).negate()
	}
	levels.addLevel(detailed, 0)
	levels.addLevel(simple, farFrom + radius)
	return levels
}
