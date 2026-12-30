import * as THREE from 'three'

const TOP_SPEED = 3.4
const STROLL_RADIUS = 1.1
const TURN_PACE = 4.5
/** Más cerca que esto se queda quieto, mirando la varita. */
const ARRIVAL = 0.55

/** Cómo se mueve un animal suelto: pasea por su lugar o va a un punto. */
export class Roamer {
	readonly position: THREE.Vector3
	heading = 0
	isRunning = true
	private time: number
	private speed = 0

	constructor(
		readonly home: THREE.Vector3,
		seed: number,
	) {
		this.position = home.clone()
		this.time = seed * 2.1
	}

	update(dt: number, goal: THREE.Vector3 | null) {
		this.time += dt
		const path = (goal ?? this.strollPoint()).clone().sub(this.position)
		const distance = path.length()

		// Arranca con ganas y frena de a poco, sin patinar.
		const wanted =
			distance < ARRIVAL ? 0 : Math.min(distance, 1) * TOP_SPEED
		this.speed = THREE.MathUtils.damp(this.speed, wanted, 3, dt)
		this.isRunning = this.speed > 0.5

		if (distance > 0.05) this.turnTo(Math.atan2(path.x, path.z), dt)
		if (!this.isRunning) return
		this.position.x += Math.sin(this.heading) * this.speed * dt
		this.position.z += Math.cos(this.heading) * this.speed * dt
	}

	/** Punto que gira alrededor de su lugar y siempre va adelante. */
	private strollPoint() {
		const angle = this.time * 0.9
		return new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle))
			.multiplyScalar(STROLL_RADIUS)
			.add(this.home)
	}

	private turnTo(angle: number, dt: number) {
		const turn = Math.PI * 2
		let change = (angle - this.heading) % turn
		if (change > Math.PI) change -= turn
		if (change < -Math.PI) change += turn
		this.heading += change * (1 - Math.exp(-TURN_PACE * dt))
	}
}
