import * as THREE from 'three'

/** Punto de un perfil: [radio, altura]. */
export type Profile = readonly (readonly [number, number])[]

/** Gira un perfil, como en un torno. */
export function turn(profile: Profile, segments = 48) {
	const points = profile.map(([x, y]) => new THREE.Vector2(x, y))
	return new THREE.LatheGeometry(points, segments)
}

/** Igual que `turn`, pero con curvas suaves entre los puntos. */
export function turnSmooth(profile: Profile, segments = 48, detail = 5) {
	const curve = new THREE.SplineCurve(
		profile.map(([x, y]) => new THREE.Vector2(x, y)),
	)
	const points = curve.getPoints(profile.length * detail)
	for (const point of points) point.x = Math.max(point.x, 0)
	return new THREE.LatheGeometry(points, segments)
}

/**
 * Cambia el radio de cada vértice. `shape` recibe el ángulo y la altura, y
 * devuelve por cuánto multiplicar: sirve para tallar gajos y estrías.
 */
export function carve(
	geometry: THREE.BufferGeometry,
	shape: (angle: number, y: number) => number,
) {
	const position = geometry.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i)
		const z = position.getZ(i)
		const scale = shape(Math.atan2(z, x), position.getY(i))
		position.setX(i, x * scale)
		position.setZ(i, z * scale)
	}
	geometry.computeVertexNormals()
	return geometry
}
