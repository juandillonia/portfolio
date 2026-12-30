import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createRandom } from '../core/random'

interface Limb {
	from: THREE.Vector3
	direction: THREE.Vector3
	length: number
	radius: number
	/** Cuántas veces más se va a ramificar. */
	generations: number
}

/** Cuánto se tuerce cada tramo de una rama. */
const TWIST = 0.34
/** Con esto alcanza para medir una rama; three.js usa 200 siempre. */
const LENGTH_STEPS = 40
/** Las ramas finas buscan la luz, hacia arriba. */
const UPWARD = 0.1

/**
 * Árbol viejo y sin hojas: tronco con raíces y ramas que se dividen. El que
 * se ve de lejos tiene la misma silueta, con menos caras.
 */
export function createTree(seed: number, isFar = false) {
	const random = createRandom(seed * 17)
	const parts: THREE.BufferGeometry[] = []

	const grow = (limb: Limb) => {
		const { length, radius, generations } = limb
		const isTrunk = generations === 3
		const pieces = isTrunk ? 9 : generations + 2
		const spine = [limb.from.clone()]
		const heading = limb.direction.clone().normalize()
		const directions: THREE.Vector3[] = []
		for (let i = 0; i < pieces; i++) {
			const twist = isTrunk ? TWIST * 0.35 : TWIST
			heading.x += (random() - 0.5) * twist * 2
			heading.y += (random() - 0.5) * twist + UPWARD
			heading.z += (random() - 0.5) * twist * 2
			heading.normalize()
			directions.push(heading.clone())
			const step = heading.clone().multiplyScalar(length / pieces)
			spine.push(spine[i]!.clone().add(step))
		}
		const sides = isTrunk ? 12 : generations + 3
		parts.push(
			isFar
				? createLimb(spine, radius, isTrunk ? 7 : 3, isTrunk, 0.5)
				: createLimb(spine, radius, sides, isTrunk),
		)
		if (generations === 0) return

		const children = isTrunk ? 11 : 4
		for (let i = 0; i < children; i++) {
			const first = isTrunk ? 0.34 : 0.3
			const along = first + ((i + random()) / children) * (1 - first)
			const at = Math.min(Math.floor(along * pieces), pieces - 1)
			const angle = i * 2.4 + random()
			const side = new THREE.Vector3(
				Math.cos(angle),
				0.12 + random() * 0.4,
				Math.sin(angle),
			)
			const direction = directions[at]!.clone().multiplyScalar(0.5)
			grow({
				from: spine[at]!.clone().lerp(
					spine[at + 1]!,
					along * pieces - at,
				),
				direction: direction.add(side),
				length:
					length * (isTrunk ? 0.3 : 0.55) * (0.7 + random() * 0.6),
				radius: radius * (1 - along * 0.75) * 0.42,
				generations: generations - 1,
			})
		}
	}

	grow({
		from: new THREE.Vector3(0, -0.4, 0),
		direction: new THREE.Vector3(0, 1, 0),
		length: 13 + random() * 3,
		radius: 0.36,
		generations: 3,
	})
	return mergeGeometries(parts)
}

/** Tubo que se afina hacia la punta. El tronco además se abre en raíces. */
function createLimb(
	spine: THREE.Vector3[],
	radius: number,
	sides: number,
	isTrunk: boolean,
	detail = 1,
) {
	const curve = new THREE.CatmullRomCurve3(spine)
	curve.arcLengthDivisions = LENGTH_STEPS
	const rings = Math.ceil((isTrunk ? 26 : spine.length) * detail)
	const geometry = new THREE.TubeGeometry(curve, rings, 1, sides)
	const position = geometry.attributes.position!
	const uv = geometry.attributes.uv!
	const center = new THREE.Vector3()
	const point = new THREE.Vector3()
	for (let ring = 0; ring <= rings; ring++) {
		const along = ring / rings
		curve.getPointAt(along, center)
		for (let side = 0; side <= sides; side++) {
			const i = ring * (sides + 1) + side
			const angle = (side / sides) * Math.PI * 2
			let width = radius * (1 - along * 0.88)
			if (isTrunk) {
				const foot = Math.exp(-along * 17)
				const roots = 0.5 + 0.5 * Math.cos(angle * 5 + 1)
				const bulges = Math.sin(angle * 3 + along * 11)
				width *= 1 + foot * (0.5 + roots * 1.5) + bulges * 0.07
			}
			point.fromBufferAttribute(position, i).sub(center)
			point.multiplyScalar(width).add(center)
			position.setXYZ(i, point.x, point.y, point.z)
			uv.setXY(i, side / sides, along * curve.getLength() * 0.16)
		}
	}
	geometry.computeVertexNormals()
	return geometry
}
