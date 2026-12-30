import * as THREE from 'three'
import { magic } from '../../core/magic'
import bannerFrag from '../../shaders/memories/banner.frag.glsl?raw'
import bannerVert from '../../shaders/memories/banner.vert.glsl?raw'

const WIDTH = 2.5
const HEIGHT = 3.9
/** Color de la tela y color del bordado. */
const PALETTES = [
	['#4a0f16', '#d9a441'],
	['#12263f', '#c3ccd8'],
	['#123528', '#c9b06a'],
	['#3a2a10', '#e0b95c'],
] as const

/** Estandarte de tela que flota en el salón con el nombre de la empresa. */
export class Banner {
	readonly object: THREE.Mesh
	isActive = false
	private material: THREE.ShaderMaterial

	constructor(company: string, index: number) {
		this.material = new THREE.ShaderMaterial({
			vertexShader: bannerVert,
			fragmentShader: bannerFrag,
			side: THREE.DoubleSide,
			uniforms: {
				art: { value: embroider(company, index) },
				time: magic.time,
				light: magic.light,
				seed: { value: index * 2.3 },
				awake: { value: 0 },
			},
		})
		this.object = new THREE.Mesh(
			new THREE.PlaneGeometry(WIDTH, HEIGHT, 40, 60),
			this.material,
		)
	}

	update(dt: number) {
		const awake = this.material.uniforms.awake!
		const target = this.isActive ? 1 : 0
		awake.value = THREE.MathUtils.damp(awake.value, target, 3, dt)
	}
}

/** Dibuja el bordado: borde, escudo con la inicial y nombre. */
function embroider(company: string, index: number) {
	const width = 768
	const height = Math.round((width * HEIGHT) / WIDTH)
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	const pen = canvas.getContext('2d')!
	const [cloth, thread] = PALETTES[index % PALETTES.length]!

	// La tela termina en dos puntas.
	pen.beginPath()
	pen.moveTo(0, 0)
	pen.lineTo(width, 0)
	pen.lineTo(width, height - 40)
	pen.lineTo(width / 2, height - 190)
	pen.lineTo(0, height - 40)
	pen.closePath()
	pen.fillStyle = cloth
	pen.fill()
	pen.clip()

	pen.strokeStyle = thread
	pen.fillStyle = thread
	pen.lineWidth = 34
	pen.stroke()
	pen.lineWidth = 4
	pen.strokeRect(46, 46, width - 92, height)

	drawCrest(pen, width / 2, height * 0.3, company[0]!)
	drawName(pen, company, width, height * 0.58)

	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 8
	return texture
}

function drawCrest(
	pen: CanvasRenderingContext2D,
	x: number,
	y: number,
	initial: string,
) {
	pen.lineWidth = 9
	pen.beginPath()
	pen.moveTo(x - 150, y - 170)
	pen.lineTo(x + 150, y - 170)
	pen.quadraticCurveTo(x + 165, y + 70, x, y + 190)
	pen.quadraticCurveTo(x - 165, y + 70, x - 150, y - 170)
	pen.stroke()
	pen.font = '700 230px Cinzel, serif'
	pen.textAlign = 'center'
	pen.textBaseline = 'middle'
	pen.fillText(initial, x, y - 5)

	// Cuatro estrellas alrededor del escudo.
	for (const [dx, dy] of [
		[-215, -120],
		[215, -120],
		[-215, 90],
		[215, 90],
	] as const) {
		drawStar(pen, x + dx, y + dy, 26)
	}
}

function drawStar(
	pen: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
) {
	pen.beginPath()
	for (let i = 0; i < 8; i++) {
		const reach = i % 2 ? radius * 0.3 : radius
		const angle = (i / 8) * Math.PI * 2 - Math.PI / 2
		pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)
	}
	pen.fill()
}

/** Escribe el nombre, una palabra por renglón, achicando si hace falta. */
function drawName(
	pen: CanvasRenderingContext2D,
	name: string,
	width: number,
	top: number,
) {
	const words = name.toUpperCase().split(' ')
	const maxWidth = width - 170
	let size = 96
	const fits = () => {
		pen.font = `700 ${size}px Cinzel, serif`
		return words.every((word) => pen.measureText(word).width < maxWidth)
	}
	while (!fits()) size -= 4
	words.forEach((word, row) => {
		pen.fillText(word, width / 2, top + row * size * 1.15)
	})
}
