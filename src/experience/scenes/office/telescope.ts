import * as THREE from 'three'
import { turn } from '../../objects/lathe'

/** Telescopio de bronce sobre trípode, apuntando al ventanal. */
export function createTelescope(wood: THREE.Material) {
	const brass = new THREE.MeshStandardMaterial({
		color: 0xb98d45,
		metalness: 1,
		roughness: 0.27,
	})
	const lens = new THREE.MeshStandardMaterial({
		color: 0x0a1420,
		metalness: 0.4,
		roughness: 0.05,
	})
	const telescope = new THREE.Group()

	// Caña en tres tramos, con molduras en cada unión.
	const barrel = new THREE.Mesh(
		turn(
			[
				[0, -0.72],
				[0.045, -0.72],
				[0.052, -0.69],
				[0.03, -0.66],
				[0.03, -0.56],
				[0.062, -0.55],
				[0.062, -0.52],
				[0.05, -0.51],
				[0.05, -0.18],
				[0.084, -0.165],
				[0.084, -0.13],
				[0.072, -0.12],
				[0.072, 0.38],
				[0.108, 0.4],
				[0.108, 0.44],
				[0.094, 0.45],
				[0.094, 0.84],
				[0.118, 0.86],
				[0.118, 0.93],
				[0.1, 0.94],
				[0.098, 0.9],
			],
			40,
		),
		brass,
	)
	const glass = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), lens)
	glass.rotation.x = -Math.PI / 2
	glass.position.y = 0.905
	const tube = new THREE.Group()
	tube.add(barrel, glass)
	tube.position.y = 1.55
	tube.rotation.x = -0.95
	telescope.add(tube)

	const hub = new THREE.Mesh(
		turn(
			[
				[0, 1.24],
				[0.09, 1.24],
				[0.11, 1.28],
				[0.05, 1.32],
				[0.035, 1.42],
				[0.06, 1.48],
				[0, 1.5],
			],
			28,
		),
		brass,
	)
	const wheel = new THREE.Mesh(
		new THREE.TorusGeometry(0.17, 0.011, 10, 48),
		brass,
	)
	wheel.position.set(0.1, 1.5, 0)
	wheel.rotation.y = Math.PI / 2
	telescope.add(hub, wheel)

	for (let i = 0; i < 3; i++) {
		const angle = (i / 3) * Math.PI * 2 + 0.4
		const foot = new THREE.Vector3(
			Math.cos(angle) * 0.56,
			0,
			Math.sin(angle) * 0.56,
		)
		telescope.add(createLeg(foot, wood, brass))
	}
	return telescope
}

function createLeg(
	foot: THREE.Vector3,
	wood: THREE.Material,
	brass: THREE.Material,
) {
	const top = new THREE.Vector3(foot.x * 0.12, 1.28, foot.z * 0.12)
	const length = top.distanceTo(foot)
	const leg = new THREE.Group()
	const bar = new THREE.Mesh(
		new THREE.CylinderGeometry(0.03, 0.02, length, 10),
		wood,
	)
	const tip = new THREE.Mesh(
		new THREE.CylinderGeometry(0.026, 0.008, 0.14, 10),
		brass,
	)
	tip.position.y = -length / 2 + 0.05
	leg.add(bar, tip)
	leg.position.copy(top).lerp(foot, 0.5)
	leg.quaternion.setFromUnitVectors(
		new THREE.Vector3(0, 1, 0),
		top.clone().sub(foot).normalize(),
	)
	return leg
}
