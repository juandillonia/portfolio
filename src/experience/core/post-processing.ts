import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import fullscreenVert from '../shaders/lib/fullscreen.vert.glsl?raw'
import noise from '../shaders/lib/noise.glsl?raw'
import finalFrag from '../shaders/post/final.frag.glsl?raw'
import inkFrag from '../shaders/post/ink.frag.glsl?raw'
import lensFrag from '../shaders/post/lens.frag.glsl?raw'
import occlusionFrag from '../shaders/post/occlusion.frag.glsl?raw'
import veilFrag from '../shaders/post/veil.frag.glsl?raw'
import type { Grade } from './grade'
import { LayerPass } from './layer-pass'
import { magic } from './magic'
import type { Quality } from './quality'

/** Alcance de la sombra de contacto, en metros. */
const SHADE_REACH = 0.55
/** El humo es suave: alcanza con calcularlo a un tercio del tamaño. */
const SMOKE_SCALE = 0.34
const INK_SCALE = 0.45

/**
 * Cadena de imagen, como en el cine: se filma la escena, se le suma la
 * sombra de contacto, pasa por la lente, brilla y se corrige el color.
 */
export class PostProcessing {
	/** Efectos animables. Ver `final.frag.glsl` para qué hace cada uno. */
	readonly effects = { ink: 0, fall: 0, plunge: 0, memory: 0 }
	/** Punta de la varita en pantalla (0 a 1): aparta el humo del borde. */
	readonly wand = new THREE.Vector2(0.5, 0.5)
	/** Onda al tocar el recuerdo: lugar (xy) y segundos desde el toque (z). */
	readonly touch = new THREE.Vector3(0.5, 0.5, 10)
	/** Color y fuerza del destello de un hechizo. */
	readonly flash = new THREE.Vector4(0, 0, 0, 0)
	/** Distancia a la que la cámara tiene el foco, en metros. */
	focus = 6

	/** Donde se filma la escena, antes de los efectos. */
	readonly film: THREE.WebGLRenderTarget
	private occlusion: LayerPass
	private veil: LayerPass
	private ink: LayerPass
	private composer: EffectComposer
	private lens: ShaderPass
	private bloom: UnrealBloomPass
	private finish: ShaderPass

	constructor(
		private renderer: THREE.WebGLRenderer,
		quality: Quality,
	) {
		this.film = new THREE.WebGLRenderTarget(1, 1, {
			type: THREE.HalfFloatType,
			samples: quality.antialiasSamples,
			depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
		})
		this.occlusion = createOcclusion(this.film, quality.occlusionSamples)
		this.veil = new LayerPass(noise + veilFrag, {
			time: magic.time,
			aspect: { value: 1 },
		})
		this.ink = new LayerPass(
			noise + inkFrag,
			{
				time: magic.time,
				aspect: { value: 1 },
				fall: { value: 0 },
			},
			{ SMOKE_STEPS: quality.smokeSteps },
		)

		this.composer = new EffectComposer(
			renderer,
			new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }),
		)
		this.lens = this.createLens(quality)
		this.bloom = new UnrealBloomPass(
			new THREE.Vector2(1, 1),
			0.42,
			0.75,
			0.95,
		)
		this.finish = this.createFinish()
		this.composer.addPass(this.lens)
		this.composer.addPass(this.bloom)
		this.composer.addPass(this.finish)
	}

	/** Shaders que se usan desde el primer cuadro. */
	get materials() {
		const { bloom } = this
		return [
			this.occlusion.material,
			this.lens.material,
			bloom.materialHighPassFilter,
			...bloom.separableBlurMaterials,
			bloom.compositeMaterial,
			bloom.blendMaterial,
			this.finish.material,
		]
	}

	/** Shaders del humo: recién hacen falta al entrar a un recuerdo. */
	get smokeMaterials() {
		return [this.veil.material, this.ink.material]
	}

	/**
	 * Si va lento, resigna un efecto por vez: el desenfoque de lente y
	 * después la sombra de contacto. Devuelve cómo recuperarlo, o `null` si
	 * ya no quedaba nada por sacar.
	 */
	simplify() {
		const { aperture, shading } = this.lens.uniforms
		const effect = [aperture!, shading!].find(({ value }) => value > 0)
		if (!effect) return null
		const before = effect.value
		effect.value = 0
		return () => {
			effect.value = before
		}
	}

	resize(width: number, height: number, pixelRatio: number) {
		const fullWidth = Math.floor(width * pixelRatio)
		const fullHeight = Math.floor(height * pixelRatio)
		this.film.setSize(fullWidth, fullHeight)
		this.occlusion.setSize(fullWidth, fullHeight, 0.5)
		this.veil.setSize(fullWidth, fullHeight, SMOKE_SCALE)
		this.ink.setSize(fullWidth, fullHeight, INK_SCALE)
		for (const { uniforms } of [this.occlusion, this.lens]) {
			uniforms.texel!.value.set(1 / fullWidth, 1 / fullHeight)
		}
		this.composer.setPixelRatio(pixelRatio)
		this.composer.setSize(width, height)
		const passes = [this.veil, this.ink, this.lens, this.finish]
		for (const { uniforms } of passes) {
			uniforms.aspect!.value = width / height
		}
	}

	/** Lleva la colorimetría a la de otra escena. */
	setGrade(grade: Grade) {
		const uniforms = this.finish.uniforms
		uniforms.shadowTint!.value.set(...grade.shadows)
		uniforms.lightTint!.value.set(...grade.lights)
		uniforms.saturation!.value = grade.saturation
		uniforms.exposure!.value = grade.exposure
	}

	render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
		this.renderer.setRenderTarget(this.film)
		this.renderer.render(scene, camera)
		// Sin sombra ni desenfoque, la distancia de cada punto no hace falta.
		if (this.lens.uniforms.shading!.value > 0) this.castShade(camera)

		const { effects } = this
		if (effects.memory > 0) this.veil.render(this.renderer)
		if (effects.ink > 0) {
			this.ink.uniforms.fall!.value = effects.fall
			this.ink.render(this.renderer)
		}

		this.lens.uniforms.focus!.value = this.focus
		const uniforms = this.finish.uniforms
		uniforms.ink!.value = effects.ink
		uniforms.plunge!.value = effects.plunge
		uniforms.memory!.value = effects.memory
		this.composer.render()
	}

	private castShade(camera: THREE.PerspectiveCamera) {
		const uniforms = this.occlusion.uniforms
		uniforms.inverseProjection!.value.copy(camera.projectionMatrixInverse)
		const zoom = camera.projectionMatrix.elements[5]!
		uniforms.screenReach!.value = (SHADE_REACH * zoom) / 2
		this.occlusion.render(this.renderer)
	}

	private createLens(quality: Quality) {
		const defines: Record<string, string> = {}
		if (quality.depthOfField) defines.DEPTH_OF_FIELD = ''
		const material = new THREE.ShaderMaterial({
			vertexShader: fullscreenVert,
			fragmentShader: lensFrag,
			defines,
			uniforms: {
				tScene: { value: null },
				tShade: { value: null },
				texel: { value: new THREE.Vector2() },
				focus: { value: 6 },
				aperture: { value: quality.depthOfField ? 0.022 : 0 },
				shading: { value: 1 },
				aspect: { value: 1 },
			},
		})
		const pass = new ShaderPass(material)
		// `ShaderPass` copia los uniforms: las texturas se asignan después.
		pass.uniforms.tScene!.value = this.film.texture
		pass.uniforms.tShade!.value = this.occlusion.texture
		return pass
	}

	private createFinish() {
		const pass = new ShaderPass(
			new THREE.ShaderMaterial({
				vertexShader: fullscreenVert,
				fragmentShader: noise + finalFrag,
				uniforms: {
					tDiffuse: { value: null },
					tVeil: { value: null },
					tInk: { value: null },
					time: magic.time,
					aspect: { value: 1 },
					ink: { value: 0 },
					plunge: { value: 0 },
					memory: { value: 0 },
					flash: { value: this.flash },
					wand: { value: this.wand },
					touch: { value: this.touch },
					shadowTint: { value: new THREE.Vector3(1, 1, 1) },
					lightTint: { value: new THREE.Vector3(1, 1, 1) },
					saturation: { value: 1 },
					exposure: { value: 1 },
				},
			}),
		)
		pass.uniforms.tVeil!.value = this.veil.texture
		pass.uniforms.tInk!.value = this.ink.texture
		return pass
	}
}

function createOcclusion(film: THREE.WebGLRenderTarget, samples: number) {
	return new LayerPass(
		occlusionFrag,
		{
			tDepth: { value: film.depthTexture },
			inverseProjection: { value: new THREE.Matrix4() },
			texel: { value: new THREE.Vector2() },
			reach: { value: SHADE_REACH },
			screenReach: { value: 0.5 },
		},
		{ SAMPLES: samples },
	)
}
