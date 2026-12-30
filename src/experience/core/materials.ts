import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import fullscreenVert from '../shaders/lib/fullscreen.vert.glsl?raw'
import noise from '../shaders/lib/noise.glsl?raw'
import tileNoise from '../shaders/lib/tile-noise.glsl?raw'
import bark from '../shaders/materials/bark.glsl?raw'
import carved from '../shaders/materials/carved.glsl?raw'
import earth from '../shaders/materials/earth.glsl?raw'
import fabric from '../shaders/materials/fabric.glsl?raw'
import colorFrag from '../shaders/materials/bake-color.frag.glsl?raw'
import flag from '../shaders/materials/flag.glsl?raw'
import normalFrag from '../shaders/materials/bake-normal.frag.glsl?raw'
import roughFrag from '../shaders/materials/bake-rough.frag.glsl?raw'
import rock from '../shaders/materials/rock.glsl?raw'
import stone from '../shaders/materials/stone.glsl?raw'
import wood from '../shaders/materials/wood.glsl?raw'

/**
 * Cada receta es un shader con `vec4 surf(vec2 uv)`: color y altura.
 * `bump` exagera el relieve; `rough` es la rugosidad en lo hondo y lo alto.
 */
const RECIPES = {
	stone: { surface: stone, bump: 10, rough: [1, 0.72] },
	rock: { surface: rock, bump: 8, rough: [1, 0.7] },
	flag: { surface: flag, bump: 7, rough: [0.95, 0.36] },
	wood: { surface: wood, bump: 4, rough: [0.85, 0.42] },
	carved: { surface: carved, bump: 5, rough: [0.9, 0.5] },
	bark: { surface: bark, bump: 12, rough: [1, 0.8] },
	earth: { surface: earth, bump: 5, rough: [0.72, 0.9] },
	fabric: { surface: fabric, bump: 3, rough: [1, 0.85] },
} as const

export type MaterialName = keyof typeof RECIPES

interface BakedMaps {
	color: THREE.Texture
	normal: THREE.Texture
	rough: THREE.Texture
}

/**
 * Fábrica de materiales: hornea las texturas en la GPU al arrancar, así el
 * sitio no descarga ni una sola imagen de piedra o madera.
 */
export class MaterialForge {
	private baked = new Map<MaterialName, BakedMaps>()
	private created = new Map<string, THREE.MeshStandardMaterial>()

	constructor(
		private renderer: THREE.WebGLRenderer,
		private size: number,
	) {}

	/** Material con la textura repetida `repeatX` por `repeatY` veces. */
	create(
		name: MaterialName,
		repeatX = 1,
		repeatY = 1,
		extra: THREE.MeshStandardMaterialParameters = {},
	) {
		// Con el mismo material, las mallas se pueden fundir en una.
		const key = JSON.stringify([name, repeatX, repeatY, extra])
		const existing = this.created.get(key)
		if (existing) return existing

		const maps = this.bake(name)
		const repeated = (texture: THREE.Texture) => {
			const copy = texture.clone()
			copy.repeat.set(repeatX, repeatY)
			return copy
		}
		const material = new THREE.MeshStandardMaterial({
			map: repeated(maps.color),
			normalMap: repeated(maps.normal),
			roughnessMap: repeated(maps.rough),
			roughness: 1,
			metalness: 0,
			...extra,
		})
		this.created.set(key, material)
		return material
	}

	private bake(name: MaterialName): BakedMaps {
		const cached = this.baked.get(name)
		if (cached) return cached

		const { surface, bump, rough } = RECIPES[name]
		const relief = this.createTarget(THREE.HalfFloatType)
		this.draw(
			relief,
			`${noise}${tileNoise}${surface}
			varying vec2 vUv;
			void main() { gl_FragColor = surf(vUv); }`,
		)
		const heightMap = { value: relief.texture }
		const maps = {
			color: this.bakeMap(colorFrag, { heightMap }),
			normal: this.bakeMap(normalFrag, {
				heightMap,
				texel: { value: 1 / this.size },
				bump: { value: bump },
			}),
			rough: this.bakeMap(roughFrag, {
				heightMap,
				range: { value: new THREE.Vector2(...rough) },
			}),
		}
		maps.color.colorSpace = THREE.SRGBColorSpace
		relief.dispose()
		this.baked.set(name, maps)
		return maps
	}

	/**
	 * Dibuja un mapa y lo lee como textura común. Una textura común se
	 * puede clonar con distintas repeticiones sin ocupar más memoria.
	 */
	private bakeMap(
		fragmentShader: string,
		uniforms: Record<string, THREE.IUniform>,
	) {
		const { size } = this
		const target = this.createTarget(THREE.UnsignedByteType)
		this.draw(target, fragmentShader, uniforms)
		const pixels = new Uint8Array(size * size * 4)
		this.renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels)
		target.dispose()

		const texture = new THREE.DataTexture(pixels, size, size)
		texture.wrapS = texture.wrapT = THREE.RepeatWrapping
		texture.minFilter = THREE.LinearMipmapLinearFilter
		texture.magFilter = THREE.LinearFilter
		texture.generateMipmaps = true
		texture.anisotropy = 8
		texture.needsUpdate = true
		return texture
	}

	private createTarget(type: THREE.TextureDataType) {
		return new THREE.WebGLRenderTarget(this.size, this.size, {
			type,
			depthBuffer: false,
			wrapS: THREE.RepeatWrapping,
			wrapT: THREE.RepeatWrapping,
		})
	}

	private draw(
		target: THREE.WebGLRenderTarget,
		fragmentShader: string,
		uniforms: Record<string, THREE.IUniform> = {},
	) {
		const quad = new FullScreenQuad(
			new THREE.ShaderMaterial({
				vertexShader: fullscreenVert,
				fragmentShader,
				uniforms,
				depthTest: false,
				depthWrite: false,
				blending: THREE.NoBlending,
			}),
		)
		this.renderer.setRenderTarget(target)
		quad.render(this.renderer)
		this.renderer.setRenderTarget(null)
		quad.material.dispose()
		quad.dispose()
	}
}
