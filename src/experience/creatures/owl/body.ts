import * as THREE from 'three'
import { createRandom } from '../../core/random'
import { createPlumage, type Feather } from './plumage'

/** Punto de un contorno: [altura, radio, corrimiento hacia adelante]. */
type Outline = readonly (readonly [number, number, number])[]

/** Torso erguido, con el pecho lleno. Medidas en metros. */
const TORSO: Outline = [
	[0.045, 0.02, -0.03],
	[0.075, 0.085, -0.025],
	[0.13, 0.128, -0.01],
	[0.2, 0.148, 0.008],
	[0.27, 0.149, 0.014],
	[0.33, 0.141, 0.011],
	[0.38, 0.127, 0.008],
	[0.42, 0.111, 0.008],
	[0.455, 0.088, 0.008],
	[0.485, 0.04, 0.008],
]

/** Cabeza grande y redonda, medida desde el cuello. */
const HEAD: Outline = [
	[-0.05, 0.088, 0],
	[-0.02, 0.102, 0.003],
	[0.02, 0.113, 0.008],
	[0.065, 0.119, 0.008],
	[0.105, 0.114, 0.004],
	[0.14, 0.096, 0],
	[0.168, 0.064, -0.004],
	[0.183, 0.03, -0.006],
	[0.188, 0.004, -0.006],
]

/** Cada fila de plumas tapa el nacimiento de la que está debajo. */
interface Coat {
	rows: number
	from: number
	to: number
	/** Separación entre plumas de una misma fila, en metros. */
	gap: number
	length: number
	width: number
}

const TORSO_COAT: Coat = {
	rows: 40,
	from: 0.075,
	to: 0.465,
	gap: 0.0135,
	length: 0.046,
	width: 0.026,
}
const HEAD_COAT: Coat = {
	rows: 34,
	from: -0.045,
	to: 0.1875,
	gap: 0.0095,
	length: 0.026,
	width: 0.0145,
}

/** Punto de la piel en un ángulo (0 es el frente) y una altura. */
export function torsoPoint(angle: number, height: number) {
	return pointOn(TORSO, angle, height)
}

export function headPoint(angle: number, height: number) {
	return pointOn(HEAD, angle, height)
}

function pointOn(outline: Outline, angle: number, height: number) {
	const last = outline.length - 1
	let i = 0
	while (i < last - 1 && outline[i + 1]![0] < height) i++
	const [y0, r0, z0] = outline[i]!
	const [y1, r1, z1] = outline[i + 1]!
	const along = THREE.MathUtils.clamp((height - y0) / (y1 - y0), 0, 1)
	// Entre dos puntos, el radio sigue una curva y no una recta.
	const before = outline[Math.max(i - 1, 0)]![1]
	const after = outline[Math.min(i + 2, last)]![1]
	const radius = Math.max(curve(before, r0, r1, after, along), 0.001)
	return new THREE.Vector3(
		Math.sin(angle) * radius,
		height,
		Math.cos(angle) * radius * 0.94 + z0 + (z1 - z0) * along,
	)
}

/** Interpolación de Catmull-Rom. */
function curve(a: number, b: number, c: number, d: number, t: number) {
	const linear = (c - a) * t
	const square = (2 * a - 5 * b + 4 * c - d) * t * t
	const cube = (3 * b - a - 3 * c + d) * t * t * t
	return b + (linear + square + cube) / 2
}

/** Dirección hacia afuera y hacia abajo sobre la piel. */
export function skinAt(
	pointAt: typeof torsoPoint,
	angle: number,
	height: number,
) {
	const step = 0.004
	const base = pointAt(angle, height)
	const down = pointAt(angle, height - step).sub(
		pointAt(angle, height + step),
	)
	const side = pointAt(angle + 0.02, height).sub(
		pointAt(angle - 0.02, height),
	)
	const normal = new THREE.Vector3().crossVectors(side, down).normalize()
	if (normal.dot(new THREE.Vector3(base.x, 0, base.z)) < 0) normal.negate()
	return { base, down: down.normalize(), normal }
}

/** Piel de abajo: rellena lo que quede entre pluma y pluma. */
function createSkin(pointAt: typeof torsoPoint, from: number, to: number) {
	const rings = 28
	const sides = 32
	const positions: number[] = []
	const index: number[] = []
	for (let ring = 0; ring <= rings; ring++) {
		const height = THREE.MathUtils.lerp(from, to, ring / rings)
		for (let side = 0; side <= sides; side++) {
			const angle = (side / sides) * Math.PI * 2
			const { x, y, z } = pointAt(angle, height)
			positions.push(x * 0.97, y, z * 0.97)
			if (ring === rings || side === sides) continue
			const at = ring * (sides + 1) + side
			index.push(at, at + 1, at + sides + 1)
			index.push(at + 1, at + sides + 2, at + sides + 1)
		}
	}
	const geometry = new THREE.BufferGeometry()
	const points = new THREE.Float32BufferAttribute(positions, 3)
	geometry.setAttribute('position', points)
	geometry.setIndex(index)
	geometry.computeVertexNormals()
	const down = new THREE.MeshStandardMaterial({
		color: 0xb9b4aa,
		roughness: 1,
		side: THREE.DoubleSide,
	})
	return new THREE.Mesh(geometry, down)
}

export function createTorso() {
	const torso = new THREE.Group()
	const random = createRandom(5)
	const plain: Feather[] = []
	const marked: Feather[] = []
	cover(torsoPoint, TORSO_COAT, random, (feather, angle) => {
		// El pecho es casi todo blanco; el lomo, moteado.
		const back = (1 - Math.cos(angle)) / 2
		const isMarked = random() < 0.1 + back * 0.4
		;(isMarked ? marked : plain).push(feather)
	})
	torso.add(
		createSkin(torsoPoint, 0.05, 0.48),
		createPlumage(plain, 'plain'),
		createPlumage(marked, 'marked'),
		createFlanks(),
		createTail(),
	)
	return torso
}

export function createHeadPlumage(
	aim: (feather: Feather, angle: number, height: number) => boolean,
) {
	const head = new THREE.Group()
	const random = createRandom(9)
	const plain: Feather[] = []
	const marked: Feather[] = []
	cover(headPoint, HEAD_COAT, random, (feather, angle, height) => {
		if (!aim(feather, angle, height)) return
		// Las del cuello son largas y caen sobre los hombros.
		const collar = 1 - THREE.MathUtils.smoothstep(height, -0.045, 0.02)
		feather.length *= 1 + collar * 0.9
		feather.width *= 1 + collar * 0.5
		feather.direction.addScaledVector(feather.normal, -0.1 * collar)
		const isCrown = height > 0.12 || Math.abs(angle) > 1.7
		const isMarked = isCrown && random() < 0.16
		;(isMarked ? marked : plain).push(feather)
	})
	head.add(
		createSkin(headPoint, -0.05, 0.188),
		createPlumage(plain, 'plain'),
		createPlumage(marked, 'marked'),
	)
	return head
}

/** Recorre la piel fila por fila y entrega cada pluma ya orientada. */
function cover(
	pointAt: typeof torsoPoint,
	coat: Coat,
	random: () => number,
	add: (feather: Feather, angle: number, height: number) => void,
) {
	for (let row = 0; row < coat.rows; row++) {
		const height = THREE.MathUtils.lerp(
			coat.from,
			coat.to,
			row / (coat.rows - 1),
		)
		const radius = Math.max(pointAt(Math.PI / 2, height).x, 0.004)
		const count = Math.max(5, Math.round((radius * Math.PI * 2) / coat.gap))
		for (let i = 0; i < count; i++) {
			const turn = (i + (row % 2) / 2 + (random() - 0.5) * 0.5) / count
			const angle = turn * Math.PI * 2 - Math.PI
			const { base, down, normal } = skinAt(pointAt, angle, height)
			const scale = 0.85 + random() * 0.35
			// Apenas despegada, con algo de desorden.
			const direction = down
				.addScaledVector(normal, 0.05 + random() * 0.1)
				.add(new THREE.Vector3((random() - 0.5) * 0.24, 0, 0))
			add(
				{
					base,
					direction,
					normal,
					length: coat.length * scale,
					width: coat.width * scale,
				},
				angle,
				height,
			)
		}
	}
}

/** Plumas largas del pecho que tapan el borde del ala cerrada. */
function createFlanks() {
	const random = createRandom(14)
	const feathers = Array.from({ length: 230 }, (_, i): Feather => {
		const side = i % 2 ? 1 : -1
		const height = 0.2 + (i / 229) * 0.225
		const angle = side * (0.78 + random() * 0.36)
		const { base, down, normal } = skinAt(torsoPoint, angle, height)
		const lift = 0.008 + (Math.abs(angle) - 0.78) * 0.045
		return {
			base: base.addScaledVector(normal, lift),
			direction: down
				.addScaledVector(normal, 0.04 + random() * 0.06)
				.add(new THREE.Vector3(0, 0, -0.1 - random() * 0.15)),
			normal,
			length: 0.05 + random() * 0.016,
			width: 0.028,
		}
	})
	return createPlumage(feathers, 'plain', 19)
}

/** Timoneras: el abanico corto de la cola. */
function createTail() {
	const feathers = Array.from({ length: 11 }, (_, i): Feather => {
		const side = i / 5 - 1
		return {
			base: new THREE.Vector3(side * 0.03, 0.13, -0.1 - (i % 2) * 0.006),
			direction: new THREE.Vector3(side * 0.24, -1, -0.34),
			normal: new THREE.Vector3(side * 0.3, 0.3, -1).normalize(),
			length: 0.22 - Math.abs(side) * 0.02,
			width: 0.046,
		}
	})
	return createPlumage(feathers, 'barred', 17)
}
