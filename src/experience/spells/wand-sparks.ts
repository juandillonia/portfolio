import * as THREE from 'three'
import sparkFrag from '../shaders/wand/spark.frag.glsl?raw'
import sparkVert from '../shaders/wand/spark.vert.glsl?raw'

const COUNT = 128
const FORCE = 46

/**
 * Chispas que suelta la varita al moverse. Van en la misma imagen que el 3D:
 * otra capa del tamaño de la pantalla frenaba los cuadros.
 */
export class WandSparks {
	readonly material: THREE.ShaderMaterial
	private scene = new THREE.Scene()
	private camera = new THREE.Camera()
	private geometry = new THREE.BufferGeometry()
	private next = 0
	/** Momento en que se apaga la última. */
	private lastEnd = 0

	constructor(private time: THREE.IUniform<number>) {
		const add = (name: string, size: number) => {
			const values = new Float32Array(COUNT * size)
			const attribute = new THREE.BufferAttribute(values, size)
			attribute.setUsage(THREE.DynamicDrawUsage)
			this.geometry.setAttribute(name, attribute)
		}
		add('start', 2)
		add('speed', 2)
		add('life', 3)
		this.geometry.setDrawRange(0, COUNT)
		this.material = new THREE.ShaderMaterial({
			vertexShader: sparkVert,
			fragmentShader: sparkFrag,
			uniforms: {
				now: time,
				pixelRatio: { value: 1 },
				screen: { value: new THREE.Vector2(1, 1) },
			},
			blending: THREE.AdditiveBlending,
			depthTest: false,
			depthWrite: false,
		})
		const points = new THREE.Points(this.geometry, this.material)
		points.frustumCulled = false
		this.scene.add(points)
	}

	/** Suelta una chispa en un punto de la pantalla, en píxeles. */
	emit(x: number, y: number) {
		const angle = Math.random() * Math.PI * 2
		const speed = Math.random() * FORCE
		const lasts = 0.45 + Math.random() * 0.65
		const { start, speed: speeds, life } = this.geometry.attributes
		start!.setXY(this.next, x, y)
		speeds!.setXY(
			this.next,
			Math.cos(angle) * speed,
			Math.sin(angle) * speed,
		)
		life!.setXYZ(
			this.next,
			this.time.value,
			lasts,
			1.2 + Math.random() * 3.4,
		)
		for (const attribute of [start, speeds, life]) {
			attribute!.needsUpdate = true
		}
		this.next = (this.next + 1) % COUNT
		this.lastEnd = Math.max(this.lastEnd, this.time.value + lasts)
	}

	resize(width: number, height: number, pixelRatio: number) {
		this.material.uniforms.screen!.value.set(width, height)
		this.material.uniforms.pixelRatio!.value = pixelRatio
	}

	/** Las dibuja encima de la imagen terminada. */
	render(renderer: THREE.WebGLRenderer) {
		if (this.time.value > this.lastEnd) return
		const { autoClear } = renderer
		renderer.autoClear = false
		renderer.setRenderTarget(null)
		renderer.render(this.scene, this.camera)
		renderer.autoClear = autoClear
	}
}
