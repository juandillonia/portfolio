import * as THREE from 'three'
import { createRandom } from '../../core/random'

/** Una pluma apoyada en el cuerpo. */
export interface Feather {
	/** Dónde nace. */
	base: THREE.Vector3
	/** Hacia dónde apunta la punta. */
	direction: THREE.Vector3
	/** Hacia afuera del cuerpo. */
	normal: THREE.Vector3
	length: number
	width: number
}

/**
 * `plain` es blanca lisa; `marked` tiene una sola mota cerca de la punta, y
 * `barred`, las barras de las alas y la cola.
 */
export type Pattern = 'plain' | 'marked' | 'barred'

/** Dónde va cada barra a lo largo de la pluma. */
const BARS: Record<Pattern, readonly number[]> = {
	plain: [],
	marked: [0.86],
	barred: [0.36, 0.6, 0.84],
}

const materials = new Map<Pattern, THREE.MeshStandardMaterial>()
const slot = new THREE.Matrix4()
const across = new THREE.Vector3()
const up = new THREE.Vector3()
const outward = new THREE.Vector3()
const size = new THREE.Vector3()

/** Muchas plumas en una sola orden de dibujo. */
export function createPlumage(feathers: Feather[], pattern: Pattern, seed = 3) {
	const random = createRandom(seed)
	const plumage = new THREE.InstancedMesh(
		createFeatherShape(),
		featherMaterial(pattern),
		feathers.length,
	)
	const tint = new THREE.Color()
	feathers.forEach((feather, i) => {
		placeFeather(plumage, i, feather)
		const shade = 0.5 + random() * 0.12
		tint.setRGB(shade, shade * 0.985, shade * 0.95)
		plumage.setColorAt(i, tint)
	})
	plumage.frustumCulled = false
	plumage.receiveShadow = true
	return plumage
}

export function placeFeather(
	plumage: THREE.InstancedMesh,
	index: number,
	{ base, direction, normal, length, width }: Feather,
) {
	up.copy(direction).normalize().negate()
	across.crossVectors(up, normal).normalize()
	outward.crossVectors(across, up)
	slot.makeBasis(across, up, outward)
	slot.scale(size.set(width, length, length))
	slot.setPosition(base)
	plumage.setMatrixAt(index, slot)
}

/** Hoja de 1x1 que cuelga desde el origen, curvada a lo largo y a lo ancho. */
function createFeatherShape() {
	const shape = new THREE.PlaneGeometry(1, 1, 2, 4)
	shape.translate(0, -0.5, 0)
	const position = shape.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i)
		const y = position.getY(i)
		position.setZ(i, -0.16 * y * y - x * x * 0.3)
	}
	shape.computeVertexNormals()
	return shape
}

function featherMaterial(pattern: Pattern) {
	const existing = materials.get(pattern)
	if (existing) return existing
	const texture = drawFeather(pattern)
	const material = new THREE.MeshStandardMaterial({
		map: texture,
		bumpMap: texture,
		bumpScale: 0.25,
		alphaTest: 0.42,
		roughness: 0.92,
		side: THREE.DoubleSide,
	})
	materials.set(pattern, material)
	return material
}

/** Dibuja la pluma barba por barba, a los dos lados del cañón. */
function drawFeather(pattern: Pattern) {
	const width = 128
	const height = 256
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	const pen = canvas.getContext('2d')!
	const random = createRandom(pattern === 'plain' ? 11 : 23)
	const middle = width / 2

	// Contorno: angosta en la base, ancha y redonda en la punta.
	const halfWidth = (along: number) => {
		const opening = Math.pow(Math.min(along / 0.35, 1), 0.6)
		const tip = Math.sqrt(Math.max(0, 1 - ((along - 0.6) / 0.4) ** 2))
		return (width / 2 - 5) * opening * (along > 0.6 ? tip : 1)
	}
	pen.lineCap = 'round'
	for (const side of [-1, 1]) {
		for (let y = 4; y < height - 3; y += 1.1) {
			const reach = halfWidth(y / height) * (0.8 + random() * 0.2)
			const tone = 205 + random() * 45
			const isMark = isInBar(pattern, y / height, random())
			pen.strokeStyle = isMark
				? `rgb(${92 + random() * 40}, ${78 + random() * 34}, 66)`
				: `rgb(${tone}, ${tone - 3}, ${tone - 10})`
			pen.lineWidth = 1.7
			pen.beginPath()
			pen.moveTo(middle, y - 10)
			pen.quadraticCurveTo(
				middle + side * reach * 0.5,
				y - 6,
				middle + side * reach,
				Math.min(y + 5, height - 2),
			)
			pen.stroke()
		}
	}
	pen.strokeStyle = 'rgb(196, 184, 160)'
	pen.lineWidth = 2.4
	pen.beginPath()
	pen.moveTo(middle, 0)
	pen.lineTo(middle, height * 0.93)
	pen.stroke()

	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 4
	return texture
}

/** El borde de la barra es irregular: cada barba llega distinto. */
function isInBar(pattern: Pattern, along: number, chance: number) {
	const half = 0.016 + chance * 0.018
	return BARS[pattern].some((bar) => Math.abs(along - bar) < half)
}
