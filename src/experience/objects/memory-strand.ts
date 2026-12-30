import * as THREE from 'three'
import { magic } from '../core/magic'
import strandFrag from '../shaders/pensieve/strand.frag.glsl?raw'
import strandVert from '../shaders/pensieve/strand.vert.glsl?raw'

/** Hebra plateada que cae del frasco al pensadero: ni líquido ni gas. */
export class MemoryStrand {
	readonly mesh: THREE.Mesh
	private material = new THREE.ShaderMaterial({
		vertexShader: strandVert,
		fragmentShader: strandFrag,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide,
		uniforms: {
			a: { value: new THREE.Vector3() },
			b: { value: new THREE.Vector3() },
			head: { value: 0 },
			tail: { value: 0 },
			time: magic.time,
		},
	})

	constructor() {
		const tube = new THREE.CylinderGeometry(1, 1, 1, 14, 90, true)
		this.mesh = new THREE.Mesh(tube, this.material)
		this.mesh.frustumCulled = false
		this.mesh.visible = false
	}

	/**
	 * Dibuja la hebra entre dos puntos. `head` es hasta dónde llegó la punta
	 * y `tail` dónde está la cola, las dos de 0 (frasco) a 1 (líquido).
	 */
	draw(from: THREE.Vector3, to: THREE.Vector3, head: number, tail: number) {
		const uniforms = this.material.uniforms
		uniforms.a!.value.copy(from)
		uniforms.b!.value.copy(to)
		uniforms.head!.value = head
		uniforms.tail!.value = tail
		this.mesh.visible = head > tail
	}
}
