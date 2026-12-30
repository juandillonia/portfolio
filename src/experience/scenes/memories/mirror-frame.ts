import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createTube, traceLancet } from '../../objects/gothic'
import { carve, turnSmooth } from '../../objects/lathe'

/** Se lee de atrás para adelante, como corresponde a un espejo. */
const INSCRIPTION = 'No muestro tu rostro sino lo que soñás'
const LETTERS = [...INSCRIPTION.toUpperCase().replaceAll(' ', '')]
	.reverse()
	.join('')

/** Marco de oro viejo: columnas, arco grabado, hojas y garras. */
export function createMirrorFrame(width: number, height: number) {
	const gold = new THREE.MeshStandardMaterial({
		color: 0xb58a45,
		metalness: 1,
		roughness: 0.34,
	})
	const frame = new THREE.Group()
	const parts = [
		createMolding(width, height, 0.02, 0.05, 0.12),
		createMolding(width, height, 0.32, 0.055, 0.12),
		createMolding(width, height, 0.4, 0.03, 0.06),
		...createLeaves(width, height),
		...createCrown(height),
	]
	for (const side of [-1, 1]) {
		const x = side * (width / 2 + 0.56)
		parts.push(createTwistedColumn(height * 0.62).translate(x, 0, 0.06))
		parts.push(createPinnacle().translate(x, height * 0.62, 0.06))
		parts.push(...createClaw(side, x))
	}
	parts.push(...createPlinth(width))
	const flat = parts.map((part) => {
		const plain = part.index ? part.toNonIndexed() : part
		plain.computeVertexNormals()
		return plain
	})
	frame.add(new THREE.Mesh(mergeGeometries(flat), gold))
	frame.add(createEngravedBand(width, height))
	return frame
}

/** Contorno del espejo, agrandado hacia afuera. */
function outlineOf(width: number, height: number, grow: number) {
	return traceLancet(new THREE.Path(), width + grow * 2, height + grow * 1.6)
}

/** Moldura redonda que sigue el contorno. */
function createMolding(
	width: number,
	height: number,
	grow: number,
	radius: number,
	z: number,
) {
	const points = outlineOf(width, height, grow)
		.getSpacedPoints(120)
		.filter((point) => point.y > 0.001)
		.map((point) => new THREE.Vector3(point.x, point.y, z))
	return createTube(points, radius, 180)
}

/** Banda entre las molduras, con la inscripción grabada. */
function createEngravedBand(width: number, height: number) {
	const steps = 160
	const inner = outlineOf(width, height, 0.03).getSpacedPoints(steps)
	const outer = outlineOf(width, height, 0.31).getSpacedPoints(steps)
	const positions: number[] = []
	const uvs: number[] = []
	const index: number[] = []
	// El contorno cierra por abajo: ese tramo lo tapa la base.
	const last = inner.findLastIndex((point) => point.y > 0.02)
	for (let i = 0; i <= last; i++) {
		const along = i / last
		positions.push(inner[i]!.x, inner[i]!.y, 0.07)
		positions.push(outer[i]!.x, outer[i]!.y, 0.07)
		uvs.push(along, 0, along, 1)
		if (i === last) break
		const at = i * 2
		index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3)
	}
	const geometry = new THREE.BufferGeometry()
	geometry.setAttribute(
		'position',
		new THREE.Float32BufferAttribute(positions, 3),
	)
	geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
	geometry.setIndex(index)
	geometry.computeVertexNormals()

	const engraving = drawInscription()
	const material = new THREE.MeshStandardMaterial({
		color: 0xa87c38,
		map: engraving,
		bumpMap: engraving,
		bumpScale: 4,
		metalness: 0.95,
		roughness: 0.42,
		side: THREE.DoubleSide,
	})
	return new THREE.Mesh(geometry, material)
}

function drawInscription() {
	const canvas = document.createElement('canvas')
	canvas.width = 4096
	canvas.height = 128
	const pen = canvas.getContext('2d')!
	pen.fillStyle = '#ffffff'
	pen.fillRect(0, 0, canvas.width, canvas.height)
	pen.fillStyle = '#1d1206'
	pen.font = '700 78px Cinzel, serif'
	pen.textAlign = 'center'
	pen.textBaseline = 'middle'
	const gap = canvas.width / (LETTERS.length + 1)
	;[...LETTERS].forEach((letter, i) => {
		pen.fillText(letter, (i + 1) * gap, 68)
		pen.fillRect((i + 1.5) * gap - 4, 60, 8, 8)
	})
	pen.fillRect(0, 6, canvas.width, 4)
	pen.fillRect(0, 118, canvas.width, 4)
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 8
	return texture
}

/** Hojas de acanto que trepan por afuera del arco. */
function createLeaves(width: number, height: number) {
	const points = outlineOf(width, height, 0.47).getSpacedPoints(70)
	const leaves: THREE.BufferGeometry[] = []
	points.forEach((point, i) => {
		const next = points[i + 1]
		if (!next || point.y < height * 0.62) return
		const angle = Math.atan2(next.y - point.y, next.x - point.x)
		const outward = angle + Math.PI / 2
		const size = i % 3 === 0 ? 1.25 : 0.8
		const leaf = new THREE.SphereGeometry(1, 10, 8)
		leaf.scale(0.036 * size, 0.1 * size, 0.032)
		leaf.translate(0, 0.06 * size, 0)
		leaf.rotateX(0.35)
		leaf.rotateZ(outward - Math.PI / 2 + (i % 2 ? 0.45 : -0.45))
		leaves.push(leaf.translate(point.x, point.y, 0.07))
	})
	return leaves
}

/** Remate del arco: un florón entre dos volutas. */
function createCrown(height: number) {
	const top = height + 0.78
	const finial = turnSmooth(
		[
			[0, -0.12],
			[0.1, -0.06],
			[0.05, 0.02],
			[0.12, 0.12],
			[0.09, 0.22],
			[0.03, 0.3],
			[0.045, 0.34],
			[0, 0.44],
		],
		16,
	)
	const scrolls = [-1, 1].map((side) => {
		const points = Array.from({ length: 22 }, (_, i) => {
			const turn = i * 0.42
			const radius = 0.17 * Math.exp(-i * 0.075)
			return new THREE.Vector3(
				side * (0.23 + Math.cos(turn) * radius - 0.05),
				top - 0.08 + Math.sin(turn) * radius,
				0.08,
			)
		})
		return createTube(points, 0.026, 60)
	})
	return [finial.translate(0, top, 0.08), ...scrolls]
}

/** Columna salomónica, retorcida, con base y capitel. */
function createTwistedColumn(height: number) {
	const shaft = new THREE.CylinderGeometry(0.075, 0.085, height, 28, 90)
	carve(shaft, (angle, y) => 1 + 0.17 * Math.sin(angle * 2 + y * 9))
	shaft.translate(0, height / 2, 0)
	const ring = (y: number, size: number) =>
		turnSmooth(
			[
				[0.08, 0],
				[0.13 * size, 0.02],
				[0.1 * size, 0.06],
				[0.15 * size, 0.1],
				[0.15 * size, 0.13],
				[0, 0.13],
			],
			20,
			3,
		).translate(0, y, 0)
	return mergeGeometries([shaft, ring(0, 1.1), ring(height - 0.12, 1.2)])
}

/** Pináculo gótico que corona cada columna. */
function createPinnacle() {
	return turnSmooth(
		[
			[0.12, 0],
			[0.1, 0.08],
			[0.13, 0.12],
			[0.08, 0.2],
			[0.045, 0.5],
			[0.07, 0.56],
			[0.03, 0.62],
			[0, 0.8],
		],
		14,
	)
}

/** Garra de león que apoya en el piso, con sus uñas. */
function createClaw(side: number, x: number) {
	const leg = createTube(
		[
			new THREE.Vector3(x, 0.02, 0.05),
			new THREE.Vector3(x + side * 0.09, -0.16, 0.14),
			new THREE.Vector3(x + side * 0.04, -0.34, 0.2),
			new THREE.Vector3(x + side * 0.05, -0.46, 0.3),
		],
		0.075,
		20,
	)
	const paw = new THREE.SphereGeometry(0.13, 18, 12)
	paw.scale(1, 0.62, 1.15)
	paw.translate(x + side * 0.05, -0.47, 0.32)
	const toes = [-1, 0, 1].flatMap((toe) => {
		const at = x + side * 0.05 + toe * 0.075
		const knuckle = new THREE.SphereGeometry(0.052, 12, 10)
		const nail = new THREE.ConeGeometry(0.02, 0.09, 8)
		nail.rotateX(Math.PI * 0.62)
		return [
			knuckle.translate(at, -0.49, 0.45),
			nail.translate(at, -0.52, 0.51),
		]
	})
	return [leg, paw, ...toes]
}

/** Travesaño de abajo, con molduras y un medallón. */
function createPlinth(width: number) {
	const full = width + 1.36
	const bar = new THREE.BoxGeometry(full, 0.16, 0.24)
	const lip = new THREE.BoxGeometry(full + 0.08, 0.045, 0.3)
	const low = new THREE.BoxGeometry(full - 0.2, 0.05, 0.28)
	const medal = new THREE.SphereGeometry(0.14, 20, 12)
	medal.scale(1.5, 0.8, 0.5)
	return [
		bar.translate(0, -0.09, 0.08),
		lip.translate(0, 0.01, 0.08),
		low.translate(0, -0.19, 0.08),
		medal.translate(0, -0.09, 0.2),
	]
}
