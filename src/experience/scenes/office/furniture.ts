import * as THREE from 'three'
import { makeLevitable } from '../../core/levitation'
import type { MaterialForge } from '../../core/materials'
import { createRandom } from '../../core/random'
import { Candles, type CandleSpot } from '../../objects/candles'
import { createShelvedBooks } from '../../objects/books'
import { createRuneTexture } from '../../objects/runes'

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
			const ring = new THREE.Mesh(
				new THREE.TorusGeometry(0.46 - i * 0.065, 0.011, 8, 72),
				GOLD,
			)
			ring.rotation.set(i * 0.7, i * 0.4, 0)
			ring.castShadow = true
			this.rings.push(ring)
			this.object.add(ring)
		}
		const sun = new THREE.Mesh(
			new THREE.SphereGeometry(0.085, 24, 16),
			GOLD,
		)
		const axis = new THREE.Mesh(
			new THREE.CylinderGeometry(0.007, 0.007, 1.1, 8),
			GOLD,
		)
		axis.rotation.z = 0.41
		const stem = new THREE.Mesh(
			new THREE.CylinderGeometry(0.018, 0.09, 0.4, 14),
			GOLD,
		)
		stem.position.y = -0.62
		this.object.add(sun, axis, stem)
	}

	update(dt: number) {
		this.rings.forEach((ring, index) => {
			ring.rotation.x += dt * (0.12 + index * 0.05)
			ring.rotation.y += dt * (0.08 + index * 0.03)
		})
	}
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
	desk.traverse((node) => {
		node.castShadow = true
		node.receiveShadow = true
	})

	const armillary = new Armillary()
	armillary.object.position.set(0.32, 1.8, 0)
	makeLevitable(armillary.object, 0.45)

	const books = createShelvedBooks(
		[{ matrix: new THREE.Matrix4(), width: 0.5, height: 0.32 }],
		21,
	)
	books.position.set(-0.42, 0.99, -0.15)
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
	desk.add(armillary.object, books, candles.group)
	return { desk, armillary }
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
	return perch
}

/** Frasquitos con recuerdos ajenos que brillan al pie de la sala. */
export function createSmallVials() {
	const random = createRandom(5)
	const count = 46
	const glass = new THREE.MeshStandardMaterial({
		color: 0x9fc4dd,
		emissive: 0x6fb0ff,
		emissiveIntensity: 0.9,
		roughness: 0.15,
		transparent: true,
		opacity: 0.75,
	})
	const vials = new THREE.InstancedMesh(
		new THREE.CapsuleGeometry(0.022, 0.07, 4, 10),
		glass,
		count,
	)
	const slot = new THREE.Object3D()
	for (let i = 0; i < count; i++) {
		// Dos hileras en semicírculo, apoyadas en el primer escalón.
		const angle = Math.PI * (0.08 + 0.84 * random())
		const distance = 1.92 + (i % 2) * 0.22 + random() * 0.06
		slot.position.set(
			Math.cos(angle) * distance,
			0.2,
			-Math.sin(angle) * distance,
		)
		slot.scale.setScalar(0.8 + random() * 0.6)
		slot.updateMatrix()
		vials.setMatrixAt(i, slot.matrix)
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
