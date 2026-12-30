import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { magic } from '../core/magic'
import noise from '../shaders/lib/noise.glsl?raw'
import lakeFrag from '../shaders/water/lake.frag.glsl?raw'
import lakeVert from '../shaders/water/lake.vert.glsl?raw'

/** Anillos que pueden estar abriéndose a la vez. */
const RING_COUNT = 6
/** Tiempo mínimo entre un anillo de la varita y el siguiente. */
const RING_GAP = 0.35

interface LakeOptions {
	width: number
	length: number
	/** Altura del agua. */
	level: number
	/** Hacia dónde está la luna, para su estela de brillos. */
	moon: THREE.Vector3
	/** Ancho del reflejo, en píxeles. */
	mirrorSize: number
}

/**
 * Lago: refleja la escena de verdad (la vuelve a dibujar dada vuelta) y la
 * deforma con olas. La varita abre anillos donde lo toca.
 */
export class Lake {
	readonly object: THREE.Mesh
	/** x, z y momento en que nació cada anillo. */
	private rings = Array.from(
		{ length: RING_COUNT },
		() => new THREE.Vector3(0, 0, -100),
	)
	private nextRing = 0
	private lastRing = 0
	private surface: THREE.Plane

	constructor({ width, length, level, moon, mirrorSize }: LakeOptions) {
		const lake = new Reflector(new THREE.PlaneGeometry(width, length), {
			textureWidth: mirrorSize,
			textureHeight: mirrorSize,
			multisample: 0,
			clipBias: 0.02,
			shader: {
				name: 'Lake',
				uniforms: {
					// Estos tres los completa el reflector.
					color: { value: null },
					tDiffuse: { value: null },
					textureMatrix: { value: null },
					time: { value: 0 },
					light: { value: 0 },
					moon: { value: moon.clone().normalize() },
					rings: { value: this.rings },
				},
				vertexShader: lakeVert,
				fragmentShader:
					`#define RINGS ${RING_COUNT}\n` + noise + lakeFrag,
			},
		})
		lake.rotation.x = -Math.PI / 2
		lake.position.y = level
		const material = lake.material as THREE.ShaderMaterial
		material.transparent = true
		material.depthWrite = false
		// Va antes que la niebla y los patronus, que flotan por delante.
		lake.renderOrder = -1
		// El reflector copia los uniformes: se vuelven a compartir.
		material.uniforms.time = magic.time
		material.uniforms.light = magic.light
		material.uniforms.rings = { value: this.rings }
		skipOddFrames(lake)
		this.object = lake
		this.surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), -level)
	}

	/** La varita roza el agua: abre un anillo si pasó un momento. */
	touch(ray: THREE.Ray) {
		const now = magic.time.value
		if (now - this.lastRing < RING_GAP) return
		const hit = ray.intersectPlane(this.surface, new THREE.Vector3())
		if (!hit || hit.distanceTo(ray.origin) > 40) return
		this.lastRing = now
		this.rings[this.nextRing]!.set(hit.x, hit.z, now)
		this.nextRing = (this.nextRing + 1) % RING_COUNT
	}
}

/** El reflejo se redibuja cuadro por medio: no se nota y cuesta la mitad. */
function skipOddFrames(lake: THREE.Mesh) {
	const drawReflection = lake.onBeforeRender.bind(lake)
	let frame = 0
	lake.onBeforeRender = (...parameters) => {
		if (frame++ % 2 === 0) drawReflection(...parameters)
	}
}
