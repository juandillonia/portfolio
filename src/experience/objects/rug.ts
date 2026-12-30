import * as THREE from 'three'

const BASE = '#4a1014'
const DARK = '#260a10'
const THREAD = '#a5793a'
/** Metros de alfombra que cubre cada repetición del dibujo. */
const PATTERN_LENGTH = 1.7

/** Alfombra larga de lana, con guarda doble y rombos tejidos. */
export function createRug(width: number, length: number) {
	const texture = drawPattern()
	texture.repeat.set(1, length / PATTERN_LENGTH)
	const rug = new THREE.Mesh(
		new THREE.PlaneGeometry(width, length),
		new THREE.MeshStandardMaterial({
			map: texture,
			bumpMap: texture,
			bumpScale: 1.5,
			roughness: 1,
		}),
	)
	rug.rotation.x = -Math.PI / 2
	return rug
}

function drawPattern() {
	const size = 512
	const canvas = document.createElement('canvas')
	canvas.width = canvas.height = size
	const pen = canvas.getContext('2d')!
	const fill = (color: string, x: number, width: number) => {
		pen.fillStyle = color
		pen.fillRect(x, 0, width, size)
	}
	fill(BASE, 0, size)
	for (const mirror of [false, true]) {
		const band = (color: string, x: number, width: number) =>
			fill(color, mirror ? size - x - width : x, width)
		band(DARK, 0, 70)
		band(THREAD, 12, 5)
		band(THREAD, 58, 4)
	}
	const diamond = (x: number, y: number, w: number, h: number) => {
		pen.beginPath()
		pen.moveTo(x, y - h)
		pen.lineTo(x + w, y)
		pen.lineTo(x, y + h)
		pen.lineTo(x - w, y)
		pen.closePath()
	}
	pen.strokeStyle = THREAD
	pen.lineWidth = 4
	for (let i = 0; i < 8; i++) {
		for (const x of [37, size - 37]) {
			diamond(x, i * 64 + 32, 12, 24)
			pen.stroke()
		}
	}
	const middle = size / 2
	for (const [w, h, color] of [
		[150, 236, DARK],
		[104, 164, BASE],
		[56, 90, DARK],
		[22, 36, THREAD],
	] as const) {
		diamond(middle, middle, w, h)
		pen.fillStyle = color
		pen.fill()
		pen.stroke()
	}
	// Trama de la lana: hilos más claros y más oscuros.
	for (let i = 0; i < 9000; i++) {
		const shade = Math.random() < 0.5 ? '0, 0, 0' : '255, 220, 180'
		pen.fillStyle = `rgba(${shade}, ${Math.random() * 0.16})`
		pen.fillRect(Math.random() * size, Math.random() * size, 7, 2)
	}
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.wrapT = THREE.RepeatWrapping
	texture.anisotropy = 8
	return texture
}
