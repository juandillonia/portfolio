import * as THREE from 'three'
import { magic } from '../core/magic'
import { createRandom } from '../core/random'
import { pointScale } from '../core/screen'
import noise from '../shaders/lib/noise.glsl?raw'
import motesFrag from '../shaders/objects/motes.frag.glsl?raw'
import motesVert from '../shaders/objects/motes.vert.glsl?raw'
import shaftFrag from '../shaders/objects/shaft.frag.glsl?raw'
import shaftVert from '../shaders/objects/shaft.vert.glsl?raw'

interface MotesOptions {
	count: number
	/** Tamaño de la caja donde flotan. */
	area: [number, number, number]
	center: [number, number, number]
	color: number
	size?: number
	glow?: number
}

/** Polvo, cenizas o luciérnagas suspendidas en el aire. */
export function createMotes(options: MotesOptions) {
	const { count, area, center, color, size = 5, glow = 0.5 } = options
	const random = createRandom(count)
	const positions = new Float32Array(count * 3)
	const seeds = new Float32Array(count)
	for (let i = 0; i < count; i++) {
		positions[i * 3] = (random() - 0.5) * area[0]
		positions[i * 3 + 1] = (random() - 0.5) * area[1]
		positions[i * 3 + 2] = (random() - 0.5) * area[2]
		seeds[i] = random()
	}

	const geometry = new THREE.BufferGeometry()
	geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
	geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1))
	const material = new THREE.ShaderMaterial({
		vertexShader: motesVert,
		fragmentShader: motesFrag,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		uniforms: {
			time: magic.time,
			pointScale,
			light: magic.light,
			color: { value: new THREE.Color(color) },
			size: { value: size },
			glow: { value: glow },
		},
	})

	const motes = new THREE.Points(geometry, material)
	motes.position.set(...center)
	motes.frustumCulled = false
	return motes
}

/** Haz de luz que nace arriba y se desvanece hacia abajo. */
export function createLightShaft(
	width: number,
	length: number,
	color: number,
	power: number,
) {
	const geometry = new THREE.PlaneGeometry(1, 1)
	geometry.translate(0, -0.5, 0)
	const material = new THREE.ShaderMaterial({
		vertexShader: shaftVert,
		fragmentShader: noise + shaftFrag,
		transparent: true,
		depthWrite: false,
		side: THREE.DoubleSide,
		blending: THREE.AdditiveBlending,
		uniforms: {
			time: magic.time,
			light: magic.light,
			color: { value: new THREE.Color(color) },
			power: { value: power },
		},
	})
	const shaft = new THREE.Mesh(geometry, material)
	shaft.scale.set(width, length, 1)
	return shaft
}
