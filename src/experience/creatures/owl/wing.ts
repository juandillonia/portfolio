import * as THREE from 'three'
import { createRandom } from '../../core/random'
import { skinAt, torsoPoint } from './body'
import { createPlumage, placeFeather, type Feather } from './plumage'

/** Una fila de plumas del ala, de la más corta a las remeras. */
interface Row {
	count: number
	length: number
	width: number
	/** Tramo del brazo donde nace: 0 es el hombro y 1 la punta. */
	arm: readonly [from: number, to: number]
	/** Con el ala cerrada: altura en el cuerpo y ángulo desde el frente. */
	height: readonly [from: number, to: number]
	angle: readonly [from: number, to: number]
}

const ROWS: Row[] = [
	{
		// Remeras primarias: las largas de la punta.
		count: 10,
		length: 0.3,
		width: 0.054,
		arm: [0.6, 1],
		height: [0.25, 0.2],
		angle: [1.5, 2.35],
	},
	{
		count: 13,
		length: 0.2,
		width: 0.056,
		arm: [0.04, 0.6],
		height: [0.27, 0.27],
		angle: [1.15, 2.3],
	},
	{
		count: 17,
		length: 0.125,
		width: 0.05,
		arm: [0.03, 0.93],
		height: [0.31, 0.3],
		angle: [0.98, 2.4],
	},
	{
		count: 19,
		length: 0.085,
		width: 0.044,
		arm: [0.02, 0.9],
		height: [0.345, 0.34],
		angle: [0.92, 2.45],
	},
	{
		count: 20,
		length: 0.062,
		width: 0.038,
		arm: [0.01, 0.88],
		height: [0.375, 0.37],
		angle: [0.95, 2.5],
	},
]
/** Hombro, codo, muñeca y punta con el ala abierta (lado derecho). */
const ARM = [
	new THREE.Vector3(0.09, 0.35, -0.03),
	new THREE.Vector3(0.23, 0.32, -0.05),
	new THREE.Vector3(0.42, 0.38, -0.05),
	new THREE.Vector3(0.57, 0.34, -0.04),
]

interface Pose {
	base: THREE.Vector3
	direction: THREE.Vector3
	normal: THREE.Vector3
}

interface WingFeather {
	folded: Pose
	open: Pose
	/** Lugar en el brazo: la punta se atrasa al aletear. */
	along: number
	length: number
	width: number
}

/** Ala que se pliega contra el cuerpo o se abre pluma por pluma. */
export class Wing {
	readonly object: THREE.InstancedMesh
	private feathers: WingFeather[]
	private lastPose = ''
	private current: Feather = {
		base: new THREE.Vector3(),
		direction: new THREE.Vector3(),
		normal: new THREE.Vector3(),
		length: 1,
		width: 1,
	}

	constructor(private side: 1 | -1) {
		this.feathers = ROWS.flatMap((row, index) => growRow(row, index, side))
		const resting = this.feathers.map(({ folded, length, width }) => ({
			...folded,
			length,
			width,
		}))
		this.object = createPlumage(resting, 'barred', 40 + side)
	}

	/** `open` va de 0 a 1; `flap`, de -1 (abajo) a 1 (arriba). */
	pose(open: number, flap: number, lag: number) {
		// Quieta no hay nada que recalcular.
		const key = open < 0.001 ? 'folded' : `${open} ${flap}`
		if (key === this.lastPose) return
		this.lastPose = key

		const { base, direction, normal } = this.current
		this.feathers.forEach((feather, i) => {
			const { folded, along } = feather
			base.lerpVectors(folded.base, feather.open.base, open)
			direction.lerpVectors(
				folded.direction,
				feather.open.direction,
				open,
			)
			normal.lerpVectors(folded.normal, feather.open.normal, open)

			// El ala gira en el hombro y la punta llega tarde.
			const beat = THREE.MathUtils.lerp(flap, lag, along)
			const angle = this.side * beat * open * (0.55 + 0.4 * along)
			this.swing(base, angle, true)
			this.swing(direction, angle, false)
			this.swing(normal, angle, false)
			this.current.length = feather.length * (1 + 0.12 * open)
			this.current.width = feather.width * (1 + 0.2 * open)
			placeFeather(this.object, i, this.current)
		})
		this.object.instanceMatrix.needsUpdate = true
	}

	/** Gira alrededor del eje del cuerpo, con centro en el hombro. */
	private swing(vector: THREE.Vector3, angle: number, isPoint: boolean) {
		const x = isPoint ? this.side * ARM[0]!.x : 0
		const z = isPoint ? ARM[0]!.z : 0
		const dx = vector.x - x
		const dz = vector.z - z
		vector.x = x + dx * Math.cos(angle) + dz * Math.sin(angle)
		vector.z = z - dx * Math.sin(angle) + dz * Math.cos(angle)
	}
}

function growRow(row: Row, index: number, side: number): WingFeather[] {
	const random = createRandom(60 + index)
	const arm = new THREE.CatmullRomCurve3(ARM)
	const isPrimary = index === 0
	return Array.from({ length: row.count }, (_, i) => {
		const t = i / (row.count - 1)
		const between = ([from, to]: readonly [number, number]) =>
			THREE.MathUtils.lerp(from, to, t)
		const mess = () => (random() - 0.5) * 0.08

		// Cerrada: se apoya en el costado, con las puntas hacia la cola.
		const angle = side * between(row.angle)
		const skin = skinAt(torsoPoint, angle, between(row.height))
		const lift = 0.006 + index * 0.0022 + (isPrimary ? t * 0.004 : 0)
		const folded: Pose = {
			base: skin.base.addScaledVector(skin.normal, lift),
			direction: skin.down
				.multiplyScalar(0.5)
				.add(new THREE.Vector3(-side * 0.12 * t, -0.8, -0.42))
				.addScaledVector(skin.normal, 0.1 + mess()),
			normal: skin.normal,
		}

		// Abierta: las secundarias van hacia atrás y las primarias se abren.
		const along = between(row.arm)
		const fan = isPrimary ? 0.25 + t * 1.75 : 0.02 + along * 0.22
		const base = arm.getPoint(along)
		base.x *= side
		base.y += index * 0.012
		base.z -= index * 0.004
		const open: Pose = {
			base,
			direction: new THREE.Vector3(side * fan, -1, mess() * 0.4),
			normal: new THREE.Vector3(side * 0.05, 0.12, -1).normalize(),
		}
		const tip = isPrimary ? 1 - Math.pow(Math.abs(t - 0.6), 2) * 0.5 : 1
		return {
			folded,
			open,
			along,
			length: row.length * tip * (0.95 + random() * 0.1),
			width: row.width,
		}
	})
}
