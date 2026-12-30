import * as THREE from 'three'
import { makeLevitable } from '../../core/levitation'
import type { MaterialForge } from '../../core/materials'
import { mergeStatic } from '../../core/static-scene'
import { createRandom } from '../../core/random'
import { Candles, type CandleSpot } from '../../objects/candles'
import { createShelvedBooks, type Shelf } from '../../objects/books'
import { turn, turnSmooth } from '../../objects/lathe'
import { createRuneTexture } from '../../objects/runes'
import { createWritingSet, SilverInstrument } from './instruments'

const GOLD = new THREE.MeshStandardMaterial({
	color: 0xc79a4b,
	metalness: 1,
	roughness: 0.28,
})

/** Velas que flotan en anillo sobre la sala. */
export function createFloatingCandles() {
	const random = createRandom(11)
	const spots: CandleSpot[] = []
	for (let i = 0; i < 64; i++) {
		const angle = random() * Math.PI * 2
		const distance = 1.9 + random() * 3.6
		spots.push({
			position: new THREE.Vector3(
				Math.cos(angle) * distance,
				3.1 + random() * 2.9,
				Math.sin(angle) * distance,
			),
			height: 0.16 + random() * 0.2,
			seed: random(),
		})
	}
	return new Candles(spots, { floating: true })
}

/** Esfera armilar: anillos dorados que giran en distintos ejes. */
export class Armillary {
	readonly object = new THREE.Group()
	private rings: THREE.Mesh[] = []

	constructor() {
		for (let i = 0; i < 5; i++) {
			const ring = new THREE.Mesh(createFlatRing(0.46 - i * 0.065), GOLD)
			ring.rotation.set(i * 0.7, i * 0.4, 0)
			this.rings.push(ring)
			this.object.add(ring)
		}
		const sun = new THREE.Mesh(
			new THREE.SphereGeometry(0.085, 32, 20),
			GOLD,
		)
		const axis = new THREE.Mesh(
			new THREE.CylinderGeometry(0.006, 0.006, 1.12, 8),
			GOLD,
		)
		axis.rotation.z = 0.41
		const horizon = new THREE.Mesh(createFlatRing(0.52), GOLD)
		horizon.rotation.x = Math.PI / 2
		// Medio aro que sostiene la esfera sobre el pie torneado.
		const cradle = new THREE.Mesh(
			new THREE.TorusGeometry(0.52, 0.012, 8, 40, Math.PI),
			GOLD,
		)
		cradle.rotation.z = Math.PI
		const stand = new THREE.Mesh(
			turn(
				[
					[0, -0.82],
					[0.17, -0.82],
					[0.18, -0.79],
					[0.09, -0.765],
					[0.045, -0.74],
					[0.03, -0.69],
					[0.05, -0.655],
					[0.022, -0.62],
					[0.018, -0.56],
					[0.04, -0.53],
					[0, -0.51],
				],
				32,
			),
			GOLD,
		)
		this.object.add(sun, axis, horizon, cradle, stand)
	}

	update(dt: number) {
		this.rings.forEach((ring, index) => {
			ring.rotation.x += dt * (0.12 + index * 0.05)
			ring.rotation.y += dt * (0.08 + index * 0.03)
		})
	}
}

/** Aro chato, como los de los instrumentos antiguos. */
function createFlatRing(radius: number) {
	const width = 0.012
	const thickness = 0.005
	const profile = [
		[radius - thickness, -width],
		[radius + thickness, -width],
		[radius + thickness, width],
		[radius - thickness, width],
		[radius - thickness, -width],
	] as const
	return turn(profile, 96)
}

/** Escritorio con velas, libros apilados y la esfera armilar. */
export function createDesk(forge: MaterialForge) {
	const desk = new THREE.Group()
	const wood = forge.create('wood', 2, 1)
	const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.85), wood)
	top.position.y = 0.95
	const apron = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 0.7), wood)
	apron.position.y = 0.82
	desk.add(top, apron)
	for (const x of [-0.72, 0.72]) {
		for (const z of [-0.32, 0.32]) {
			desk.add(createTurnedLeg(wood, x, z))
		}
	}
	mergeStatic(desk)

	const armillary = new Armillary()
	armillary.object.position.set(0.42, 1.8, -0.05)
	makeLevitable(armillary.object, 0.45)

	const books = createShelvedBooks(
		[{ matrix: new THREE.Matrix4(), width: 0.42, height: 0.32 }],
		21,
	)
	books.position.set(-0.55, 0.99, -0.22)
	makeLevitable(books, 0.7)

	const candles = new Candles(
		[
			[-0.75, 0.24, 0.1],
			[-0.68, 0.15, 0.45],
			[-0.62, 0.2, 0.75],
		].map(([x, height, seed], index) => ({
			position: new THREE.Vector3(x!, 0.985, 0.2 + index * 0.05),
			height: height!,
			seed: seed!,
		})),
	)
	const instrument = new SilverInstrument()
	instrument.object.position.set(-0.12, 0.985, -0.2)
	makeLevitable(instrument.object, 0.6)
	const writing = createWritingSet()
	writing.position.set(-0.2, 0.988, 0.16)
	writing.rotation.y = 0.25
	desk.add(armillary.object, books, candles.group, instrument.object, writing)
	return { desk, armillary, instrument }
}

/** Percha de bronce donde espera la lechuza. */
export function createPerch() {
	const perch = new THREE.Group()
	const add = (geometry: THREE.BufferGeometry, y: number) => {
		const part = new THREE.Mesh(geometry, GOLD)
		part.position.y = y
		part.castShadow = true
		perch.add(part)
		return part
	}
	add(new THREE.CylinderGeometry(0.24, 0.3, 0.07, 32), 0.035)
	add(new THREE.CylinderGeometry(0.02, 0.05, 1.45, 14), 0.77)
	add(new THREE.SphereGeometry(0.045, 16, 12), 1.0)
	add(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 12), 1.5).rotation.z =
		Math.PI / 2
	for (const x of [-0.32, 0.32]) {
		add(new THREE.SphereGeometry(0.035, 16, 12), 1.5).position.x = x
	}
	const tray = add(new THREE.TorusGeometry(0.2, 0.012, 8, 40), 1.22)
	tray.rotation.x = Math.PI / 2
	return mergeStatic(perch)
}

/** Frascos con recuerdos ajenos, en fila sobre los estantes. */
export function createShelvedVials(shelves: Shelf[]) {
	const random = createRandom(5)
	const slot = new THREE.Object3D()
	const matrices: THREE.Matrix4[] = []
	for (const { matrix, width, height } of shelves) {
		for (let x = -width / 2 + 0.08; x < width / 2; x += 0.105) {
			if (random() < 0.12) continue
			const size = height * (0.55 + random() * 0.3)
			slot.position.set(x + random() * 0.02, 0, random() * 0.05)
			slot.rotation.y = random() * 6
			slot.scale.set(size * 0.85, size, size * 0.85)
			slot.updateMatrix()
			matrices.push(slot.matrix.clone().premultiply(matrix))
		}
	}
	const glass = new THREE.MeshStandardMaterial({
		color: 0x9db4c0,
		roughness: 0.06,
		transparent: true,
		opacity: 0.32,
		depthWrite: false,
	})
	const memory = new THREE.MeshStandardMaterial({
		color: 0x0c1218,
		emissive: 0x9fc8ea,
		emissiveIntensity: 0.55,
	})
	const cork = new THREE.MeshStandardMaterial({
		color: 0x6d4a28,
		roughness: 1,
	})
	const outline = [
		[0, 0],
		[0.15, 0.005],
		[0.17, 0.06],
		[0.16, 0.5],
		[0.07, 0.68],
		[0.06, 0.88],
		[0.09, 0.9],
	] as const
	const inside = [
		[0, 0.03],
		[0.12, 0.03],
		[0.13, 0.32],
		[0.05, 0.42],
		[0, 0.4],
	] as const
	const plug = new THREE.CylinderGeometry(0.07, 0.055, 0.16, 8)
	plug.translate(0, 0.94, 0)

	const vials = new THREE.Group()
	for (const [geometry, material] of [
		[turnSmooth(inside, 10, 2), memory],
		[plug, cork],
		[turnSmooth(outline, 12, 2), glass],
	] as const) {
		const mesh = new THREE.InstancedMesh(
			geometry,
			material,
			matrices.length,
		)
		matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
		vials.add(mesh)
	}
	return vials
}

/** Círculo de runas que brilla en el escalón, alrededor del pensadero. */
export function createRuneCircle(height: number) {
	const inner = 1.34
	const outer = 1.5
	const segments = 128
	const ring = new THREE.RingGeometry(inner, outer, segments, 1)
	// Las runas recorren el anillo en vez de estirarse sobre él.
	const uv = ring.attributes.uv!
	for (let i = 0; i < uv.count; i++) {
		const column = i % (segments + 1)
		uv.setXY(i, (column / segments) * 2, i > segments ? 1 : 0)
	}
	const material = new THREE.MeshBasicMaterial({
		map: createRuneTexture(),
		color: 0x3f7fc0,
		transparent: true,
		opacity: 0.55,
		blending: THREE.AdditiveBlending,
		depthWrite: false,
	})
	const circle = new THREE.Mesh(ring, material)
	circle.rotation.x = -Math.PI / 2
	circle.position.y = height + 0.004
	return circle
}

function createTurnedLeg(wood: THREE.Material, x: number, z: number) {
	const profile = [
		[0.035, 0],
		[0.05, 0.05],
		[0.03, 0.12],
		[0.045, 0.3],
		[0.028, 0.5],
		[0.05, 0.62],
		[0.05, 0.75],
	].map(([radius, y]) => new THREE.Vector2(radius, y))
	const leg = new THREE.Mesh(new THREE.LatheGeometry(profile, 14), wood)
	leg.position.set(x, 0, z)
	return leg
}
