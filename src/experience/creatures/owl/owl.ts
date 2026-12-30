import * as THREE from 'three'
import { createTorso } from './body'
import { createHead } from './head'
import { createLegs } from './legs'
import { Wing } from './wing'

/** Altura del cuello: alrededor de ese punto gira la cabeza. */
const NECK = new THREE.Vector3(0, 0.41, 0.01)
/** Cuánto se acuesta el cuerpo para volar, en radianes. */
const FLYING_PITCH = 1.2
/** Aleteos por segundo, en radianes. */
const FLAP_SPEED = 13

/** Lechuza nival: posa, despega y vuela con la carta en las garras. */
export class Owl {
	readonly object = new THREE.Group()
	/** Se inclina en las curvas y al volar. Gira en el centro del pecho. */
	private body = new THREE.Group()
	private torso = createTorso()
	private head = createHead()
	private wings = [new Wing(1), new Wing(-1)]
	private letter = createLetter()

	private isFlying = false
	/** 0 = alas plegadas, 1 = abiertas. */
	private open = 0
	private bank = 0
	private time = 0
	private look = { yaw: 0, tilt: 0, wantedYaw: 0, wantedTilt: 0, wait: 1 }

	constructor() {
		this.head.position.copy(NECK)
		this.letter.visible = false
		this.body.add(
			this.torso,
			this.head,
			createLegs(),
			this.letter,
			...this.wings.map((wing) => wing.object),
		)
		this.object.add(this.body)
	}

	perch() {
		this.isFlying = false
		this.bank = 0
	}

	takeOff(withLetter: boolean) {
		this.letter.visible = withLetter
		this.isFlying = true
	}

	/** Ubica a la lechuza sobre su ruta, mirando hacia donde avanza. */
	flyAlong(path: THREE.Curve<THREE.Vector3>, progress: number) {
		const position = path.getPointAt(progress)
		const direction = path.getTangentAt(Math.min(progress, 0.999))
		const ahead = path.getTangentAt(Math.min(progress + 0.04, 0.999))
		const turn = direction.x * ahead.z - direction.z * ahead.x

		this.object.position.copy(position)
		this.object.lookAt(position.clone().add(direction))
		this.bank = THREE.MathUtils.clamp(turn * 4, -0.9, 0.9)
	}

	dropLetter() {
		this.letter.visible = false
	}

	update(dt: number) {
		this.time += dt
		const { damp } = THREE.MathUtils
		this.open = damp(this.open, this.isFlying ? 1 : 0, 5, dt)
		if (this.open < 0.001) this.open = 0

		const pitch = FLYING_PITCH * this.open
		this.body.rotation.x = pitch
		this.body.rotation.z = damp(this.body.rotation.z, this.bank, 4, dt)
		this.flap()
		this.lookAround(dt)
		this.head.rotation.x -= pitch * 0.85

		// Respira: el pecho se infla apenas.
		const breath = 1 + 0.012 * Math.sin(this.time * 1.9)
		this.torso.scale.set(breath, 1, breath)
	}

	private flap() {
		const phase = this.time * FLAP_SPEED
		const beat = Math.sin(phase)
		const lag = Math.sin(phase - 0.9)
		for (const wing of this.wings) wing.pose(this.open, beat, lag)
		// Cada aletazo hacia abajo la empuja un poco hacia arriba.
		this.body.position.y = -0.03 * beat * this.open
	}

	/** Gira la cabeza de golpe y se queda mirando, como las de verdad. */
	private lookAround(dt: number) {
		const { look } = this
		look.wait -= dt
		if (look.wait < 0) {
			look.wait = 1.2 + Math.random() * 3.5
			look.wantedYaw = (Math.random() - 0.4) * 1.5
			look.wantedTilt = (Math.random() - 0.5) * 0.5
		}
		const calm = 1 - this.open
		const { damp } = THREE.MathUtils
		look.yaw = damp(look.yaw, look.wantedYaw * calm, 9, dt)
		look.tilt = damp(look.tilt, look.wantedTilt * calm, 7, dt)
		this.head.rotation.set(0, look.yaw, look.tilt)
	}
}

/** Sobre de pergamino con lacre rojo, sujeto bajo las garras. */
function createLetter() {
	const letter = new THREE.Group()
	const paper = new THREE.Mesh(
		new THREE.BoxGeometry(0.2, 0.006, 0.13),
		new THREE.MeshStandardMaterial({ color: 0xd9c08f, roughness: 0.9 }),
	)
	const seal = new THREE.Mesh(
		new THREE.CylinderGeometry(0.018, 0.02, 0.01, 16),
		new THREE.MeshStandardMaterial({ color: 0x7a0d12, roughness: 0.35 }),
	)
	seal.position.y = -0.006
	letter.add(paper, seal)
	letter.position.set(0, -0.014, 0.03)
	return letter
}
