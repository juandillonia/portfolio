import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import fullscreenVert from '../shaders/lib/fullscreen.vert.glsl?raw'
import noise from '../shaders/lib/noise.glsl?raw'
import finalFrag from '../shaders/post/final.frag.glsl?raw'
import { magic } from './magic'
import type { Quality } from './quality'

/** Cadena de imagen: escena, resplandor y acabado final. */
export class PostProcessing {
	/** Efectos animables. Ver `final.frag.glsl` para qué hace cada uno. */
	readonly effects = { ink: 0, fall: 0, plunge: 0, memory: 0 }
	/** Punta de la varita en pantalla (0 a 1): aparta el humo del borde. */
	readonly wand = new THREE.Vector2(0.5, 0.5)
	/** Onda al tocar el recuerdo: lugar (xy) y segundos desde el toque (z). */
	readonly touch = new THREE.Vector3(0.5, 0.5, 10)
	/** Color y fuerza del destello de un hechizo. */
	readonly flash = new THREE.Vector4(0, 0, 0, 0)

	private composer: EffectComposer
	private renderPass: RenderPass
	private bloom: UnrealBloomPass
	private finish: ShaderPass

	constructor(renderer: THREE.WebGLRenderer, quality: Quality) {
		const target = new THREE.WebGLRenderTarget(1, 1, {
			type: THREE.HalfFloatType,
			samples: quality.antialiasSamples,
		})
		this.composer = new EffectComposer(renderer, target)
		this.renderPass = new RenderPass(
			new THREE.Scene(),
			new THREE.PerspectiveCamera(),
		)
		this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.7, 0.8)
		this.finish = new ShaderPass(
			new THREE.ShaderMaterial({
				vertexShader: fullscreenVert,
				fragmentShader: noise + finalFrag,
				defines: { SMOKE_STEPS: quality.smokeSteps },
				uniforms: {
					tDiffuse: { value: null },
					time: magic.time,
					aspect: { value: 1 },
					ink: { value: 0 },
					fall: { value: 0 },
					plunge: { value: 0 },
					memory: { value: 0 },
					flash: { value: this.flash },
					wand: { value: this.wand },
					touch: { value: this.touch },
				},
			}),
		)

		this.composer.addPass(this.renderPass)
		this.composer.addPass(this.bloom)
		this.composer.addPass(this.finish)
	}

	resize(width: number, height: number, pixelRatio: number) {
		this.composer.setPixelRatio(pixelRatio)
		this.composer.setSize(width, height)
		this.finish.uniforms.aspect!.value = width / height
	}

	render(scene: THREE.Scene, camera: THREE.Camera) {
		this.renderPass.scene = scene
		this.renderPass.camera = camera
		const uniforms = this.finish.uniforms
		uniforms.ink!.value = this.effects.ink
		uniforms.fall!.value = this.effects.fall
		uniforms.plunge!.value = this.effects.plunge
		uniforms.memory!.value = this.effects.memory
		this.composer.render()
	}
}
