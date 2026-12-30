import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Candles, type CandleSpot } from './candles'
import { createTube } from './gothic'
import { turn } from './lathe'

export const IRON = new THREE.MeshStandardMaterial({
	color: 0x2b2622,
	metalness: 0.85,
	roughness: 0.52,
})

/** Candelabro de pie, de hierro forjado, con brazos en voluta. */
export function createCandelabra(height: number, arms: number, seed: number) {
	const candelabra = new THREE.Group()
	const parts: THREE.BufferGeometry[] = [
		turn(
			[
				[0, 0],
				[0.24, 0],
				[0.25, 0.03],
				[0.12, 0.07],
				[0.05, 0.12],
				[0.026, 0.2],
				[0.024, height * 0.46],
				[0.05, height * 0.48],
				[0.05, height * 0.5],
				[0.024, height * 0.52],
				[0.022, height * 0.94],
				[0.05, height * 0.97],
				[0, height],
			],
			24,
		),
	]
	const spots: CandleSpot[] = []
	const addHolder = (x: number, y: number, z: number, index: number) => {
		const cup = [
			[0, 0],
			[0.03, 0.005],
			[0.075, 0.02],
			[0.078, 0.028],
			[0.036, 0.024],
			[0.034, 0.05],
			[0.03, 0.05],
		] as const
		parts.push(turn(cup, 20).translate(x, y, z))
		spots.push({
			position: new THREE.Vector3(x, y + 0.03, z),
			height: 0.15 + ((index * 7 + seed) % 5) * 0.028,
			seed: ((index * 0.37 + seed * 0.21) % 1) * 0.9,
		})
	}
	addHolder(0, height, 0, 0)
	for (let i = 0; i < arms; i++) {
		const angle = (i / arms) * Math.PI * 2 + seed
		const x = Math.cos(angle)
		const z = Math.sin(angle)
		const curve = [
			[0.02, height * 0.72],
			[0.14, height * 0.66],
			[0.28, height * 0.72],
			[0.31, height * 0.86],
		].map(([out, y]) => new THREE.Vector3(x * out!, y!, z * out!))
		parts.push(createTube(curve, 0.013, 24))
		addHolder(x * 0.31, height * 0.86, z * 0.31, i + 1)
	}
	const flat = parts.map((part) => part.toNonIndexed())
	candelabra.add(new THREE.Mesh(mergeGeometries(flat), IRON))
	const candles = new Candles(spots)
	candelabra.add(candles.group)
	return candelabra
}
