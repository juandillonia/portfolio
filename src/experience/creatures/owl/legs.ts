import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createRandom } from '../../core/random'
import { createPlumage, type Feather } from './plumage'

/** Tres dedos adelante y uno atrás, cerrados sobre la percha. */
const TOES = [-0.5, 0, 0.5, Math.PI]
const LEG_X = 0.045

/** Patas emplumadas hasta los dedos, con garras negras. */
export function createLegs() {
	const legs = new THREE.Group()
	const claws: THREE.BufferGeometry[] = []
	const down: Feather[] = []
	const random = createRandom(71)
	for (const side of [-1, 1]) {
		const x = side * LEG_X
		for (const toe of TOES) {
			const forward = new THREE.Vector3(Math.sin(toe), 0, Math.cos(toe))
			const at = (reach: number, y: number) =>
				new THREE.Vector3(x, y, 0.012).addScaledVector(forward, reach)
			claws.push(
				createClaw([
					at(0.044, 0.014),
					at(0.06, 0.008),
					at(0.062, -0.02),
				]),
			)
			for (let i = 0; i < 13; i++) {
				const reach = 0.004 + (i / 12) * 0.036
				const lean = (random() - 0.5) * 1.6
				down.push({
					base: at(reach, 0.02 - reach * 0.12),
					direction: forward
						.clone()
						.add(new THREE.Vector3(lean * 0.5, -0.55, 0)),
					normal: new THREE.Vector3(lean, 1, 0.1).normalize(),
					length: 0.022,
					width: 0.018,
				})
			}
		}
		for (let i = 0; i < 90; i++) {
			const angle = random() * Math.PI * 2
			const height = 0.018 + (i / 90) * 0.09
			const radius = 0.017 + height * 0.2
			const normal = new THREE.Vector3(
				Math.sin(angle),
				0,
				Math.cos(angle),
			)
			down.push({
				base: normal
					.clone()
					.multiplyScalar(radius)
					.add(new THREE.Vector3(x, height, 0.008)),
				direction: normal.clone().multiplyScalar(0.3).setY(-1),
				normal,
				length: 0.034,
				width: 0.02,
			})
		}
	}
	// Por dentro son lisas: así no se ve el vacío entre las plumas.
	const cores = [-1, 1].map((side) =>
		new THREE.CylinderGeometry(0.034, 0.018, 0.1, 14).translate(
			side * LEG_X,
			0.066,
			0.008,
		),
	)
	const skin = new THREE.MeshStandardMaterial({
		color: 0xb9b4aa,
		roughness: 1,
	})
	const horn = new THREE.MeshStandardMaterial({
		color: 0x15110f,
		roughness: 0.35,
	})
	legs.add(
		new THREE.Mesh(mergeGeometries(claws), horn),
		new THREE.Mesh(mergeGeometries(cores), skin),
		createPlumage(down, 'plain', 8),
	)
	return legs
}

/** Uña curva que termina en punta. */
function createClaw(points: THREE.Vector3[]) {
	const curve = new THREE.CatmullRomCurve3(points)
	const rings = 8
	const sides = 7
	const claw = new THREE.TubeGeometry(curve, rings, 1, sides)
	const position = claw.attributes.position!
	const center = new THREE.Vector3()
	const point = new THREE.Vector3()
	for (let i = 0; i < position.count; i++) {
		const along = Math.floor(i / (sides + 1)) / rings
		curve.getPointAt(along, center)
		point.fromBufferAttribute(position, i).sub(center)
		point.multiplyScalar(0.0062 * (1 - along * 0.93)).add(center)
		position.setXYZ(i, point.x, point.y, point.z)
	}
	claw.computeVertexNormals()
	return claw
}
