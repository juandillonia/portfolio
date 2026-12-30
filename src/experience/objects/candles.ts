import * as THREE from 'three'
import { magic } from '../core/magic'
import flameFrag from '../shaders/objects/flame.frag.glsl?raw'
import flameVert from '../shaders/objects/flame.vert.glsl?raw'
import levitation from '../shaders/objects/levitation.glsl?raw'
import noise from '../shaders/lib/noise.glsl?raw'

export interface CandleSpot {
	position: THREE.Vector3
	height: number
	/** Entre 0 y 1. Define el orden de encendido y el ritmo de la llama. */
	seed: number
}

interface CandleOptions {
	/** Flotan en el aire, como en el Gran Comedor. */
	floating?: boolean
	flameSize?: number
}

/** Grupo de velas dibujado en dos llamadas: una de cera y otra de llamas. */
export class Candles {
	readonly group = new THREE.Group()
	private wax: THREE.InstancedMesh
	private flames: THREE.InstancedMesh
	private slot = new THREE.Object3D()

	constructor(
		private spots: CandleSpot[],
		private options: CandleOptions = {},
	) {
		this.wax = new THREE.InstancedMesh(
			createWaxGeometry(),
			createWaxMaterial(options.floating ? 0 : 1),
			spots.length,
		)
		this.flames = new THREE.InstancedMesh(
			createFlameGeometry(spots),
			createFlameMaterial(
				options.flameSize ?? 0.17,
				options.floating ? 0 : 1,
			),
			spots.length,
		)
		this.wax.frustumCulled = false
		this.flames.frustumCulled = false
		this.group.add(this.wax, this.flames)
		this.place()
	}

	update() {
		if (this.options.floating) this.place()
	}

	private place() {
		this.spots.forEach(({ position, height, seed }, index) => {
			const drift = Math.sin(magic.time.value * 0.6 + seed * 40) * 0.09
			const base = position.y + (this.options.floating ? drift : 0)

			this.slot.position.set(position.x, base + height / 2, position.z)
			this.slot.scale.set(1, height, 1)
			this.slot.updateMatrix()
			this.wax.setMatrixAt(index, this.slot.matrix)

			this.slot.position.y = base + height
			this.slot.scale.setScalar(1)
			this.slot.updateMatrix()
			this.flames.setMatrixAt(index, this.slot.matrix)
		})
		this.wax.instanceMatrix.needsUpdate = true
		this.flames.instanceMatrix.needsUpdate = true
	}
}

/** Cilindro con chorreados de cera hacia la punta. */
function createWaxGeometry() {
	const geometry = new THREE.CylinderGeometry(0.03, 0.034, 1, 10, 6)
	const position = geometry.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i)
		const y = position.getY(i)
		const z = position.getZ(i)
		const drip = Math.max(0, Math.sin(Math.atan2(z, x) * 5 + y * 7))
		const swell = 1 + 0.16 * drip * (y + 0.5)
		position.setXYZ(i, x * swell, y, z * swell)
	}
	geometry.computeVertexNormals()
	return geometry
}

/** Cera que se ilumina desde adentro cerca de la mecha. */
function createWaxMaterial(levitating: number) {
	const material = new THREE.MeshStandardMaterial({
		color: 0xe4d5b2,
		roughness: 0.55,
		emissive: 0xff7a22,
		emissiveIntensity: 0.1,
	})
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, {
			flame: magic.flame,
			levitate: magic.levitate,
			magicTime: magic.time,
			levitating: { value: levitating },
		})
		shader.vertexShader = shader.vertexShader
			.replace(
				'void main() {',
				`${levitation}
				varying float vHeight;
				uniform float levitating;
				void main() {
					vHeight = position.y + 0.5;`,
			)
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				float rise = levitation(instanceMatrix, 1.0) * levitating;
				mvPosition += viewMatrix * vec4(0.0, rise, 0.0, 0.0);
				gl_Position = projectionMatrix * mvPosition;`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'void main() {',
				`varying float vHeight;
				uniform float flame;
				void main() {`,
			)
			.replace(
				'#include <emissivemap_fragment>',
				`float nearWick = 0.3 + 9.0 * pow(vHeight, 5.0);
				totalEmissiveRadiance *= min(flame, 1.6) * nearWick;`,
			)
	}
	return material
}

function createFlameGeometry(spots: CandleSpot[]) {
	const geometry = new THREE.PlaneGeometry(1.3, 1.3)
	const seeds = new Float32Array(spots.map((spot) => spot.seed))
	const order = seeds.map((seed) => seed * 0.8)
	geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 1))
	geometry.setAttribute('order', new THREE.InstancedBufferAttribute(order, 1))
	return geometry
}

function createFlameMaterial(size: number, levitating: number) {
	return new THREE.ShaderMaterial({
		vertexShader: levitation + flameVert,
		fragmentShader: noise + flameFrag,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		uniforms: {
			time: magic.time,
			flame: magic.flame,
			levitate: magic.levitate,
			magicTime: magic.time,
			levitating: { value: levitating },
			scale: { value: size },
		},
	})
}
