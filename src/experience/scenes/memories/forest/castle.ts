import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { magic } from '../../../core/magic'
import { createRandom } from '../../../core/random'

/** Torre: posición, radio y altura, en metros. */
type Tower = readonly [x: number, z: number, radius: number, height: number]

const TOWERS: Tower[] = [
	[0, 0, 2.1, 21],
	[-3.2, 1, 1.2, 15],
	[2.9, -1, 1.4, 17],
	[-6.5, 0, 1.5, 12],
	[-9.4, 1, 1, 14.5],
	[6.4, 0.5, 1.1, 12.5],
	[9.2, 0, 1.7, 9.5],
	[12.6, 1, 0.9, 11.5],
	[-13, 0.5, 1.3, 8],
	[1.2, 2.4, 0.8, 13],
	[-1.7, 2.2, 0.6, 17.5],
]
/** Cuerpos largos entre las torres: x, ancho y alto. */
const WINGS = [
	[-5, 12, 7],
	[4.5, 11, 8],
	[10, 8, 5.5],
	[-11, 6, 4.6],
] as const
const CLIFF_HEIGHT = 6

/** Castillo lejano, sobre un peñasco del otro lado del lago. */
export function createCastle() {
	const parts: THREE.BufferGeometry[] = [createCliff()]
	for (const [x, z, radius, height] of TOWERS) {
		const wall = new THREE.CylinderGeometry(radius, radius, height, 10)
		const top = CLIFF_HEIGHT + height
		wall.translate(x, CLIFF_HEIGHT + height / 2, z)
		const ledge = new THREE.CylinderGeometry(
			radius * 1.18,
			radius,
			radius * 0.5,
			10,
		)
		ledge.translate(x, top, z)
		const roof = new THREE.ConeGeometry(radius * 1.28, radius * 3.4, 10)
		roof.translate(x, top + radius * 1.95, z)
		parts.push(wall, ledge, roof)
	}
	for (const [x, width, height] of WINGS) {
		const body = new THREE.BoxGeometry(width, height, 3)
		body.translate(x, CLIFF_HEIGHT + height / 2, 0)
		// Techo a dos aguas: un prisma de tres lados acostado.
		const roof = new THREE.CylinderGeometry(1.9, 1.9, width, 3)
		roof.rotateX(-Math.PI / 2)
		roof.rotateY(Math.PI / 2)
		roof.translate(x, CLIFF_HEIGHT + height + 0.9, 0)
		parts.push(body, roof)
	}

	const castle = new THREE.Group()
	const stone = new THREE.MeshStandardMaterial({
		color: 0x1a2130,
		roughness: 1,
		fog: false,
	})
	castle.add(new THREE.Mesh(mergeGeometries(parts), stone), createWindows())
	return castle
}

/** Peñasco irregular que baja hasta el agua. */
function createCliff() {
	const cliff = new THREE.CylinderGeometry(15, 27, CLIFF_HEIGHT + 2, 64, 9)
	const position = cliff.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i)
		const z = position.getZ(i)
		const angle = Math.atan2(z, x)
		const rough =
			1 +
			0.09 * Math.sin(angle * 7 + position.getY(i)) +
			0.06 * Math.sin(angle * 17 + position.getY(i) * 2.3) +
			0.03 * Math.sin(angle * 41 + position.getY(i) * 5)
		position.setX(i, x * rough)
		position.setZ(i, z * rough * 0.3)
	}
	cliff.translate(0, CLIFF_HEIGHT / 2 - 1, 0)
	cliff.computeVertexNormals()
	return cliff
}

/** Ventanas encendidas: cada una titila apenas, a su ritmo. */
function createWindows() {
	const random = createRandom(12)
	const spots: THREE.Vector3[] = []
	for (const [x, z, radius, height] of TOWERS) {
		for (let i = 0; i < height * 0.9; i++) {
			const angle = (random() - 0.5) * 1.9
			spots.push(
				new THREE.Vector3(
					x + Math.sin(angle) * radius * 1.02,
					CLIFF_HEIGHT + 1.5 + random() * (height - 2),
					z + Math.cos(angle) * radius * 1.02,
				),
			)
		}
	}
	for (const [x, width, height] of WINGS) {
		for (let i = 0; i < width * 2.4; i++) {
			const row = Math.floor(random() * 3) + 0.6
			spots.push(
				new THREE.Vector3(
					x + (random() - 0.5) * (width - 0.6),
					CLIFF_HEIGHT + (row / 3.4) * height,
					1.54,
				),
			)
		}
	}
	const pane = new THREE.PlaneGeometry(0.2, 0.42)
	const material = new THREE.MeshBasicMaterial({ fog: false })
	const windows = new THREE.InstancedMesh(pane, material, spots.length)
	const slot = new THREE.Object3D()
	const color = new THREE.Color()
	spots.forEach((spot, i) => {
		slot.position.copy(spot)
		slot.updateMatrix()
		windows.setMatrixAt(i, slot.matrix)
		const glow = 0.35 + random() * 1.5
		windows.setColorAt(i, color.setRGB(glow, glow * 0.55, glow * 0.2))
	})
	windows.onBeforeRender = () => {
		material.color.setScalar(0.25 + 0.75 * magic.light.value)
	}
	return windows
}
