import * as THREE from 'three'
import { magic } from '../core/magic'
import { createRandom } from '../core/random'
import { pointScale } from '../core/screen'
import noise from '../shaders/lib/noise.glsl?raw'
import burstFrag from '../shaders/potions/burst.frag.glsl?raw'
import burstVert from '../shaders/potions/burst.vert.glsl?raw'
import type { Temper } from './vial-shapes'

const PARTICLES = 420
/** Segundos que tarda en disiparse del todo. */
const LIFETIME = 4.4

/** Vapor y chispas que escapan cuando salta el tapón. */
export class VialBurst {
	readonly object: THREE.Points
	private material: THREE.ShaderMaterial

	constructor(color: THREE.Color, temper: Temper) {
		const random = createRandom(PARTICLES)
		const seeds = Float32Array.from({ length: PARTICLES * 4 }, random)
		const geometry = new THREE.BufferGeometry()
		geometry.setAttribute(
			'position',
			new THREE.BufferAttribute(new Float32Array(PARTICLES * 3), 3),
		)
		geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4))
		const { rise, spread, swirl, weight } = temper
		this.material = new THREE.ShaderMaterial({
			vertexShader: burstVert,
			fragmentShader: noise + burstFrag,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			uniforms: {
				time: magic.time,
				pointScale,
				age: { value: LIFETIME },
				origin: { value: new THREE.Vector3() },
				color: { value: color },
				temper: {
					value: new THREE.Vector4(rise, spread, swirl, weight),
				},
			},
		})
		this.object = new THREE.Points(geometry, this.material)
		this.object.frustumCulled = false
		this.object.visible = false
	}

	/** 1 al destapar, 0 cuando ya se disipó. */
	get strength() {
		const age = this.material.uniforms.age!.value as number
		return Math.max(0, 1 - age / 1.4)
	}

	start(origin: THREE.Vector3) {
		this.material.uniforms.origin!.value.copy(origin)
		this.material.uniforms.age!.value = 0
		this.object.visible = true
	}

	update(dt: number) {
		if (!this.object.visible) return
		const age = this.material.uniforms.age!
		age.value += dt
		if (age.value > LIFETIME) this.object.visible = false
	}
}
