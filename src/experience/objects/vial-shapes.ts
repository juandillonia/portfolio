import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { carve, type Profile, turn, turnSmooth } from './lathe'
import { createTube } from './gothic'

/** Los cuatro frascos del despacho, cada uno con su silueta. */
export type VialShape = 'flask' | 'decanter' | 'amphora' | 'phial'

/** Cómo se comporta lo que sale al destaparlo. */
export interface Temper {
	rise: number
	spread: number
	swirl: number
	weight: number
}

interface VialDesign {
	/** Vidrio de afuera. Las primeras `liquid` filas también son líquido. */
	outline: Profile
	liquid: number
	temper: Temper
	bubbles: number
}

export const VIAL_DESIGNS: Record<VialShape, VialDesign> = {
	/** Matraz redondo: burbujea y larga vapor alto. */
	flask: {
		outline: [
			[0, -0.178],
			[0.06, -0.176],
			[0.112, -0.15],
			[0.142, -0.098],
			[0.147, -0.04],
			[0.128, 0.02],
			[0.088, 0.064],
			[0.048, 0.092],
			[0.031, 0.125],
			[0.029, 0.19],
			[0.041, 0.2],
			[0.043, 0.212],
			[0.031, 0.218],
		],
		liquid: 9,
		temper: { rise: 0.75, spread: 0.3, swirl: 2, weight: 0.2 },
		bubbles: 1,
	},
	/** Licorera tallada: escupe brasas doradas que caen. */
	decanter: {
		outline: [
			[0, -0.18],
			[0.09, -0.18],
			[0.112, -0.158],
			[0.122, -0.02],
			[0.112, 0.03],
			[0.05, 0.1],
			[0.034, 0.118],
			[0.034, 0.178],
			[0.056, 0.19],
			[0.056, 0.208],
			[0.034, 0.214],
		],
		liquid: 7,
		temper: { rise: 0.5, spread: 0.5, swirl: 0.6, weight: 0.75 },
		bubbles: 0.2,
	},
	/** Ánfora con asas: luces verdes que suben en espiral. */
	amphora: {
		outline: [
			[0, -0.125],
			[0.045, -0.118],
			[0.092, -0.072],
			[0.114, -0.012],
			[0.104, 0.046],
			[0.062, 0.104],
			[0.031, 0.142],
			[0.025, 0.186],
			[0.04, 0.204],
			[0.041, 0.214],
			[0.027, 0.219],
		],
		liquid: 7,
		temper: { rise: 0.85, spread: 0.4, swirl: 7, weight: -0.1 },
		bubbles: 0.5,
	},
	/** Redoma alta y estriada: humo violeta, lento y pesado. */
	phial: {
		outline: [
			[0, -0.205],
			[0.052, -0.203],
			[0.066, -0.18],
			[0.06, -0.12],
			[0.073, -0.03],
			[0.066, 0.055],
			[0.037, 0.118],
			[0.024, 0.155],
			[0.022, 0.2],
			[0.036, 0.212],
			[0.036, 0.222],
			[0.023, 0.226],
		],
		liquid: 7,
		temper: { rise: 0.35, spread: 0.6, swirl: 3.4, weight: 0.05 },
		bubbles: 0,
	},
}

/** Altura de la boca: ahí va el tapón y por ahí sale la hebra. */
export function mouthOf(shape: VialShape) {
	return VIAL_DESIGNS[shape].outline.at(-1)![1]
}

export function createGlassGeometry(shape: VialShape) {
	return blow(shape, VIAL_DESIGNS[shape].outline)
}

/** El líquido ocupa la panza, apenas separado del vidrio. */
export function createContentGeometry(shape: VialShape) {
	const { outline, liquid } = VIAL_DESIGNS[shape]
	const inside = outline
		.slice(0, liquid)
		.map(([radius, y]) => [radius * 0.9, y * 0.96 + 0.002] as const)
	const lid = [0, inside.at(-1)![1]] as const
	return blow(shape, [...inside, lid])
}

function blow(shape: VialShape, outline: Profile) {
	if (shape === 'decanter') {
		// Ocho caras planas, como el cristal tallado.
		const facets = turn(outline, 8).toNonIndexed()
		facets.computeVertexNormals()
		return facets
	}
	const round = turnSmooth(outline, 64)
	if (shape !== 'phial') return round
	return carve(round, (angle, y) => 1 + 0.055 * Math.sin(angle * 7 + y * 22))
}

/** Tapón de cada frasco, con el origen en la boca. */
export function createStopper(
	shape: VialShape,
	metals: { gold: THREE.Material; silver: THREE.Material },
) {
	const stopper = new THREE.Group()
	const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
		const part = new THREE.Mesh(geometry, material)
		stopper.add(part)
		return part
	}
	switch (shape) {
		case 'flask': {
			const cork = new THREE.MeshStandardMaterial({
				color: 0x8a6238,
				roughness: 1,
			})
			const body = new THREE.CylinderGeometry(0.034, 0.026, 0.062, 18, 4)
			add(carve(body, roughen), cork).position.y = 0.012
			break
		}
		case 'decanter': {
			const jewel = new THREE.OctahedronGeometry(0.052)
			add(jewel, metals.gold).position.y = 0.068
			const neck = new THREE.CylinderGeometry(0.03, 0.026, 0.05, 8)
			add(neck, metals.gold)
			break
		}
		case 'amphora': {
			const profile = [
				[0, -0.02],
				[0.022, -0.02],
				[0.024, 0.006],
				[0.04, 0.012],
				[0.036, 0.022],
				[0.014, 0.034],
				[0.012, 0.046],
				[0.024, 0.062],
				[0.018, 0.08],
				[0, 0.104],
			] as const
			add(turnSmooth(profile, 24), metals.gold)
			break
		}
		case 'phial': {
			const ball = new THREE.SphereGeometry(0.036, 24, 18)
			add(ball, metals.silver).position.y = 0.042
			const cap = new THREE.CylinderGeometry(0.036, 0.028, 0.03, 20)
			add(cap, metals.silver).position.y = 0.006
		}
	}
	return stopper
}

/** Lacre, asas, filigrana y etiqueta: lo que distingue a cada frasco. */
export function createTrim(
	shape: VialShape,
	metals: { gold: THREE.Material; silver: THREE.Material },
) {
	const trim = new THREE.Group()
	const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
		const part = new THREE.Mesh(geometry, material)
		trim.add(part)
		return part
	}
	const ring = (radius: number, thickness: number, y: number) =>
		new THREE.TorusGeometry(radius, thickness, 10, 48)
			.rotateX(Math.PI / 2)
			.translate(0, y, 0)

	switch (shape) {
		case 'flask': {
			const string = new THREE.MeshStandardMaterial({
				color: 0x9c8460,
				roughness: 1,
			})
			add(
				mergeGeometries([
					ring(0.034, 0.005, 0.128),
					ring(0.034, 0.005, 0.137),
				]),
				string,
			)
			add(createLabelGeometry(), createParchmentMaterial())
			break
		}
		case 'decanter':
			add(
				mergeGeometries([
					ring(0.04, 0.007, 0.128),
					ring(0.115, 0.006, -0.168),
				]),
				metals.gold,
			)
			break
		case 'amphora': {
			const handle = (side: number) =>
				createTube(
					[
						[0.03, 0.17],
						[0.1, 0.178],
						[0.142, 0.12],
						[0.128, 0.05],
						[0.1, 0.03],
					].map(([x, y]) => new THREE.Vector3(x! * side, y!, 0)),
					0.0075,
					32,
				)
			const base = [
				[0, -0.2],
				[0.074, -0.2],
				[0.076, -0.19],
				[0.03, -0.176],
				[0.014, -0.158],
				[0.02, -0.142],
				[0.046, -0.12],
			] as const
			add(mergeGeometries([handle(1), handle(-1)]), metals.gold)
			add(turnSmooth(base, 32), metals.gold)
			add(ring(0.033, 0.006, 0.15), metals.gold)
			break
		}
		case 'phial': {
			// Jaula de plata que envuelve el vidrio en espiral.
			const strands = [0, 1, 2, 3].map((index) => {
				const points = Array.from({ length: 12 }, (_, i) => {
					const t = i / 11
					const angle = (index / 4 + t * 0.8) * Math.PI * 2
					const swell = 0.078 - 0.045 * Math.pow(t, 3)
					return new THREE.Vector3(
						Math.cos(angle) * swell,
						-0.19 + t * 0.3,
						Math.sin(angle) * swell,
					)
				})
				return createTube(points, 0.0036, 48)
			})
			add(
				mergeGeometries([
					...strands,
					ring(0.07, 0.007, -0.196),
					ring(0.036, 0.006, 0.112),
				]),
				metals.silver,
			)
		}
	}
	return trim
}

/** El corcho no es un cilindro perfecto. */
function roughen(angle: number, y: number) {
	return 1 + 0.03 * Math.sin(angle * 5 + y * 130) + 0.02 * Math.sin(angle * 9)
}

/** Etiqueta curva, pegada a la panza del matraz. */
function createLabelGeometry() {
	const label = new THREE.CylinderGeometry(
		0.1475,
		0.1475,
		0.075,
		20,
		1,
		true,
		-0.42,
		0.84,
	)
	return label.translate(0, -0.05, 0)
}

/** Pergamino con renglones escritos a mano. */
function createParchmentMaterial() {
	const canvas = document.createElement('canvas')
	canvas.width = 256
	canvas.height = 160
	const pen = canvas.getContext('2d')!
	pen.fillStyle = '#c9ab74'
	pen.fillRect(0, 0, 256, 160)
	pen.strokeStyle = '#6b4a22'
	pen.lineWidth = 3
	pen.strokeRect(9, 9, 238, 142)
	pen.strokeStyle = '#2d1b0c'
	for (const [row, width] of [150, 180, 110].entries()) {
		pen.beginPath()
		for (let x = 0; x <= width; x += 4) {
			const y = 52 + row * 32 + Math.sin(x * 0.5 + row) * 7
			pen.lineTo(128 - width / 2 + x, y)
		}
		pen.stroke()
	}
	const map = new THREE.CanvasTexture(canvas)
	map.colorSpace = THREE.SRGBColorSpace
	return new THREE.MeshStandardMaterial({ map, roughness: 0.95 })
}
