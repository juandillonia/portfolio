import * as THREE from 'three'
import { createTube } from '../../objects/gothic'
import { turn, turnSmooth } from '../../objects/lathe'

const SILVER = new THREE.MeshStandardMaterial({
	color: 0xc5ccd2,
	metalness: 1,
	roughness: 0.22,
})

/** Instrumento de plata de patas finitas: gira y zumba, nadie sabe qué hace. */
export class SilverInstrument {
	readonly object = new THREE.Group()
	private wheels: THREE.Mesh[] = []

	constructor() {
		for (let i = 0; i < 3; i++) {
			const angle = (i / 3) * Math.PI * 2
			const at = (radius: number, y: number) =>
				new THREE.Vector3(
					Math.cos(angle) * radius,
					y,
					Math.sin(angle) * radius,
				)
			const leg = [
				at(0.13, 0),
				at(0.11, 0.05),
				at(0.03, 0.1),
				at(0.01, 0.17),
			]
			this.object.add(new THREE.Mesh(createTube(leg, 0.006, 20), SILVER))
		}
		const body = turnSmooth(
			[
				[0, 0.16],
				[0.03, 0.17],
				[0.055, 0.21],
				[0.03, 0.25],
				[0.012, 0.28],
				[0.01, 0.42],
				[0.022, 0.44],
				[0, 0.47],
			],
			28,
		)
		this.object.add(new THREE.Mesh(body, SILVER))
		for (let i = 0; i < 3; i++) {
			const wheel = new THREE.Mesh(
				new THREE.TorusGeometry(0.1 - i * 0.022, 0.005, 8, 40),
				SILVER,
			)
			wheel.position.y = 0.36
			this.wheels.push(wheel)
			this.object.add(wheel)
		}
	}

	update(dt: number) {
		this.wheels.forEach((wheel, index) => {
			wheel.rotation.x += dt * (0.7 + index * 0.5)
			wheel.rotation.y += dt * (0.4 - index * 0.55)
		})
	}
}

/** Tintero con pluma, pergamino abierto y un rollo atado. */
export function createWritingSet() {
	const set = new THREE.Group()
	const paper = new THREE.MeshStandardMaterial({
		color: 0xc8ac78,
		roughness: 0.95,
		side: THREE.DoubleSide,
	})
	const sheet = new THREE.PlaneGeometry(0.34, 0.46, 12, 16)
	sheet.rotateX(-Math.PI / 2)
	const position = sheet.attributes.position!
	for (let i = 0; i < position.count; i++) {
		// Las puntas se levantan: estuvo enrollado mucho tiempo.
		const edge = Math.abs(position.getZ(i)) / 0.23
		position.setY(i, Math.pow(edge, 5) * 0.05 + 0.004)
	}
	sheet.computeVertexNormals()
	set.add(new THREE.Mesh(sheet, paper))

	const roll = new THREE.Mesh(
		new THREE.CylinderGeometry(0.026, 0.026, 0.36, 18),
		paper,
	)
	roll.rotation.set(0, 0.7, Math.PI / 2)
	roll.position.set(0.36, 0.028, -0.1)
	set.add(roll)

	const ink = new THREE.Mesh(
		turn(
			[
				[0, 0],
				[0.045, 0],
				[0.05, 0.02],
				[0.04, 0.05],
				[0.022, 0.06],
				[0.026, 0.07],
				[0.014, 0.07],
				[0, 0.055],
			],
			24,
		),
		new THREE.MeshStandardMaterial({
			color: 0x0b1118,
			roughness: 0.12,
			metalness: 0.3,
		}),
	)
	ink.position.set(0.23, 0, -0.17)
	set.add(ink, createQuill(ink.position))
	return set
}

function createQuill(base: THREE.Vector3) {
	const shape = new THREE.Shape()
	shape.moveTo(0, 0)
	shape.quadraticCurveTo(-0.05, 0.12, -0.012, 0.32)
	shape.quadraticCurveTo(0.045, 0.2, 0.012, 0.06)
	shape.closePath()
	const feather = new THREE.Mesh(
		new THREE.ShapeGeometry(shape, 14),
		new THREE.MeshStandardMaterial({
			color: 0xd8d2c4,
			roughness: 0.9,
			side: THREE.DoubleSide,
		}),
	)
	feather.position.copy(base).y += 0.055
	feather.rotation.set(-0.25, 0.5, -0.4)
	return feather
}
