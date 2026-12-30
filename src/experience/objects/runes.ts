import * as THREE from 'three'

const WIDTH = 2048
const HEIGHT = 96
const RUNE_COUNT = 40

/** Banda de runas inventadas, dibujada en un canvas. */
export function createRuneTexture() {
	const canvas = document.createElement('canvas')
	canvas.width = WIDTH
	canvas.height = HEIGHT

	const pen = canvas.getContext('2d')!
	pen.fillStyle = '#000'
	pen.fillRect(0, 0, WIDTH, HEIGHT)
	pen.strokeStyle = '#fff'
	pen.lineWidth = 3
	for (let i = 0; i < RUNE_COUNT; i++) {
		const x = ((i + 0.5) / RUNE_COUNT) * WIDTH
		drawRune(pen, x, HEIGHT / 2, HEIGHT * 0.3, (i * 7919) % 24)
	}
	pen.fillStyle = '#fff'
	pen.fillRect(0, 2, WIDTH, 3)
	pen.fillRect(0, HEIGHT - 5, WIDTH, 3)

	const texture = new THREE.CanvasTexture(canvas)
	texture.wrapS = THREE.RepeatWrapping
	texture.anisotropy = 8
	return texture
}

/** Un asta vertical más las ramas que indiquen los bits de `shape`. */
function drawRune(
	pen: CanvasRenderingContext2D,
	x: number,
	y: number,
	size: number,
	shape: number,
) {
	// Cada rama: desde (x1, y1) hasta (x2, y2), en proporción al tamaño.
	const branches = [
		[0, -1, 0.7, -0.35],
		[0, -0.1, 0.7, 0.45],
		[0, -0.4, -0.7, 0.1],
		[0.7, -0.35, 0, 0.15],
		[0, 1, -0.6, 0.4],
	] as const

	pen.beginPath()
	pen.moveTo(x, y - size)
	pen.lineTo(x, y + size)
	branches.forEach(([x1, y1, x2, y2], bit) => {
		if (!(shape & (1 << bit))) return
		pen.moveTo(x + x1 * size, y + y1 * size)
		pen.lineTo(x + x2 * size, y + y2 * size)
	})
	pen.stroke()
}
