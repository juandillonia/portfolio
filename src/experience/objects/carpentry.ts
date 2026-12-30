import * as THREE from 'three'

type Point = readonly [x: number, y: number, z: number]

/** Viga recta entre dos puntos, con la veta a lo largo. */
export function createBeam(
	from: Point,
	to: Point,
	width: number,
	depth = width,
) {
	const start = new THREE.Vector3(...from)
	const along = new THREE.Vector3(...to).sub(start)
	const length = along.length()
	const beam = createBoard(width, length, depth)
	beam.translate(0, length / 2, 0)
	const upright = new THREE.Vector3(0, 1, 0)
	const turn = new THREE.Quaternion()
	turn.setFromUnitVectors(upright, along.normalize())
	beam.applyQuaternion(turn)
	return beam.translate(start.x, start.y, start.z)
}

/** Tabla con la veta en vertical y el dibujo en tamaño real. */
export function createBoard(width: number, height: number, depth: number) {
	const board = new THREE.BoxGeometry(width, height, depth)
	const uv = board.attributes.uv!
	const across = Math.max(width, depth)
	const shift = (width * 7 + height * 3) % 1
	for (let i = 0; i < uv.count; i++) {
		uv.setXY(
			i,
			uv.getX(i) * across * 0.7 + shift,
			uv.getY(i) * height * 0.45,
		)
	}
	return board
}
