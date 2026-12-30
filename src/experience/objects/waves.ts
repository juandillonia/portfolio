import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import fullscreenVert from '../shaders/lib/fullscreen.vert.glsl?raw'
import wavesFrag from '../shaders/pensieve/waves.frag.glsl?raw'

/** Pasos de la simulación por segundo. */
const RATE = 90
const MAX_STEPS = 3

/**
 * Superficie de agua que ondula de verdad: cada gota levanta anillos que
 * viajan, rebotan en el borde y se cruzan entre sí.
 */
export class WaveSurface {
	private front: THREE.WebGLRenderTarget
	private back: THREE.WebGLRenderTarget
	private drops: THREE.Vector4[] = []
	private pending = 0
	readonly material: THREE.ShaderMaterial
	private quad: FullScreenQuad

	constructor(
		private renderer: THREE.WebGLRenderer,
		readonly size: number,
	) {
		this.front = createTarget(size)
		this.back = createTarget(size)
		this.material = new THREE.ShaderMaterial({
			vertexShader: fullscreenVert,
			fragmentShader: wavesFrag,
			uniforms: {
				q: { value: null },
				px: { value: new THREE.Vector2(1 / size, 1 / size) },
				drop: { value: new THREE.Vector4() },
			},
			depthTest: false,
			depthWrite: false,
			blending: THREE.NoBlending,
		})
		this.quad = new FullScreenQuad(this.material)
	}

	/** Alturas del agua, para leer desde otro shader. */
	get heights() {
		return this.front.texture
	}

	/** Una gota en (x, y), con coordenadas de 0 a 1. */
	drop(x: number, y: number, radius: number, strength: number) {
		if (this.drops.length > 40) return
		this.drops.push(new THREE.Vector4(x, y, radius, strength))
	}

	update(dt: number) {
		this.pending = Math.min(this.pending + dt * RATE, MAX_STEPS)
		const previous = this.renderer.getRenderTarget()
		while (this.pending >= 1) {
			this.pending--
			this.step()
		}
		this.renderer.setRenderTarget(previous)
	}

	private step() {
		const { uniforms } = this.material
		uniforms.q!.value = this.front.texture
		const drop = this.drops.shift()
		if (drop) uniforms.drop!.value.copy(drop)
		else uniforms.drop!.value.set(0, 0, 1, 0)
		this.renderer.setRenderTarget(this.back)
		this.quad.render(this.renderer)
		;[this.front, this.back] = [this.back, this.front]
	}
}

function createTarget(size: number) {
	return new THREE.WebGLRenderTarget(size, size, {
		type: THREE.HalfFloatType,
		depthBuffer: false,
	})
}
