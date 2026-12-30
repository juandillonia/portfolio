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
import { gpuDone } from './breathe'
import { compileMaterials } from './warm-up'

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
	color: THREE.WebGLRenderTarget
	normal: THREE.WebGLRenderTarget
	rough: THREE.WebGLRenderTarget
}

/**
 * Fábrica de materiales: dibuja las texturas en la GPU al arrancar, así el
 * sitio no descarga ni una sola imagen de piedra o madera.
 *
 * `create` devuelve el material enseguida, con las texturas en blanco, y
 * `finish` las dibuja todas juntas.
 */
export class MaterialForge {
	private baked = new Map<MaterialName, BakedMaps>()
	private created = new Map<string, THREE.MeshStandardMaterial>()
	private pending: MaterialName[] = []
	private quad = new FullScreenQuad()

	private readonly heightMap = { value: null as THREE.Texture | null }
	private readonly bump = { value: 1 }
	private readonly range = { value: new THREE.Vector2() }
	private readonly bakers: Record<keyof BakedMaps, THREE.ShaderMaterial>

	constructor(
		private renderer: THREE.WebGLRenderer,
		private size: number,
	) {
		const { heightMap, bump, range } = this
		const texel = { value: 1 / size }
		this.bakers = {
			color: createBaker(colorFrag, { heightMap }),
			normal: createBaker(normalFrag, { heightMap, texel, bump }),
			rough: createBaker(roughFrag, { heightMap, range }),
		}
	}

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

		const maps = this.mapsOf(name)
		const material = new THREE.MeshStandardMaterial({
			map: this.repeat(maps.color.texture, repeatX, repeatY),
			normalMap: this.repeat(maps.normal.texture, repeatX, repeatY),
			roughnessMap: this.repeat(maps.rough.texture, repeatX, repeatY),
			roughness: 1,
			metalness: 0,
			...extra,
		})
		this.created.set(key, material)
		return material
	}

	/** Dibuja las texturas que falten. Hay que esperarla antes de mostrar. */
	async finish() {
		const names = this.pending.splice(0)
		if (!names.length) return
		const surfaces = names.map((name) => createSurface(name))
		const { color, normal, rough } = this.bakers
		await compileMaterials(this.renderer, [
			...surfaces,
			color,
			normal,
			rough,
		])

		const relief = new THREE.WebGLRenderTarget(this.size, this.size, {
			type: THREE.HalfFloatType,
			depthBuffer: false,
			wrapS: THREE.RepeatWrapping,
			wrapT: THREE.RepeatWrapping,
		})
		for (const [i, name] of names.entries()) {
			// Una textura por vez: entre una y otra, la animación sigue.
			const previous = this.renderer.getRenderTarget()
			const maps = this.baked.get(name)!
			this.draw(surfaces[i]!, relief)
			this.heightMap.value = relief.texture
			this.bump.value = RECIPES[name].bump
			this.range.value.fromArray(RECIPES[name].rough)
			this.draw(color, maps.color)
			this.draw(normal, maps.normal)
			this.draw(rough, maps.rough)
			surfaces[i]!.dispose()
			this.renderer.setRenderTarget(previous)
			await gpuDone(this.renderer)
		}
		relief.dispose()
	}

	private mapsOf(name: MaterialName) {
		let maps = this.baked.get(name)
		if (!maps) {
			maps = {
				color: this.createMap(THREE.SRGBColorSpace),
				normal: this.createMap(),
				rough: this.createMap(),
			}
			this.baked.set(name, maps)
			this.pending.push(name)
		}
		return maps
	}

	private createMap(colorSpace: THREE.ColorSpace = THREE.NoColorSpace) {
		const map = new THREE.WebGLRenderTarget(this.size, this.size, {
			depthBuffer: false,
			colorSpace,
			wrapS: THREE.RepeatWrapping,
			wrapT: THREE.RepeatWrapping,
			magFilter: THREE.LinearFilter,
			minFilter: THREE.LinearMipmapLinearFilter,
			generateMipmaps: true,
			anisotropy: 8,
		})
		this.renderer.initRenderTarget(map)
		return map
	}

	/** La misma imagen de la placa de video, con otra repetición. */
	private repeat(texture: THREE.Texture, x: number, y: number) {
		const copy = texture.clone()
		copy.repeat.set(x, y)
		const { properties } = this.renderer
		const original = properties.get(texture) as GpuTexture
		const shared = properties.get(copy) as GpuTexture
		shared.__webglTexture = original.__webglTexture
		return copy
	}

	private draw(material: THREE.Material, target: THREE.WebGLRenderTarget) {
		this.quad.material = material
		this.renderer.setRenderTarget(target)
		this.quad.render(this.renderer)
	}
}

/** Lo que three.js anota de cada textura subida a la placa. */
interface GpuTexture {
	__webglTexture?: WebGLTexture
}

function createSurface(name: MaterialName) {
	return createBaker(`${noise}${tileNoise}${RECIPES[name].surface}
		varying vec2 vUv;
		void main() { gl_FragColor = surf(vUv); }`)
}

function createBaker(
	fragmentShader: string,
	uniforms: Record<string, THREE.IUniform> = {},
) {
	return new THREE.ShaderMaterial({
		vertexShader: fullscreenVert,
		fragmentShader,
		uniforms,
		depthTest: false,
		depthWrite: false,
		blending: THREE.NoBlending,
	})
}
