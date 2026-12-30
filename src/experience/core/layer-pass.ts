import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import fullscreenVert from '../shaders/lib/fullscreen.vert.glsl?raw'

/** Capa de imagen que se calcula aparte, más chica que la pantalla. */
export class LayerPass {
	private target = new THREE.WebGLRenderTarget(1, 1, {
		type: THREE.HalfFloatType,
		depthBuffer: false,
	})
	private quad: FullScreenQuad

	constructor(
		fragmentShader: string,
		readonly uniforms: Record<string, THREE.IUniform>,
		defines: Record<string, number> = {},
	) {
		this.quad = new FullScreenQuad(
			new THREE.ShaderMaterial({
				vertexShader: fullscreenVert,
				fragmentShader,
				uniforms,
				defines,
				depthTest: false,
				depthWrite: false,
			}),
		)
	}

	get texture() {
		return this.target.texture
	}

	get material() {
		return this.quad.material as THREE.Material
	}

	setSize(width: number, height: number, scale: number) {
		this.target.setSize(
			Math.max(1, Math.round(width * scale)),
			Math.max(1, Math.round(height * scale)),
		)
	}

	render(renderer: THREE.WebGLRenderer) {
		renderer.setRenderTarget(this.target)
		this.quad.render(renderer)
	}
}
