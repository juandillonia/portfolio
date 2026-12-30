import * as THREE from 'three'
import { createRandom } from '../../core/random'

const CANVAS_WIDTH = 256
const CANVAS_HEIGHT = 320

const ROBES = ['#3a1418', '#16283a', '#1d2f22', '#33204a', '#40300f']
const GOLD = new THREE.MeshStandardMaterial({
	color: 0x9a743a,
	metalness: 0.9,
	roughness: 0.42,
})

/** Retratos de antiguos directores, al óleo y dormidos en la penumbra. */
export function createPortrait(width: number, height: number, seed: number) {
	const portrait = new THREE.Group()
	const canvas = new THREE.Mesh(
		new THREE.PlaneGeometry(width, height),
		new THREE.MeshStandardMaterial({
			map: paintPortrait(seed),
			roughness: 0.5,
		}),
	)
	canvas.position.z = 0.02
	const frame = new THREE.Mesh(createFrame(width, height), GOLD)
	portrait.add(canvas, frame)
	// Cuelgan apenas inclinados hacia adelante.
	portrait.rotation.x = 0.06
	return portrait
}

/** Moldura dorada con perfil en escalones. */
function createFrame(width: number, height: number) {
	const border = 0.055
	const outline = rectangle(
		new THREE.Shape(),
		width / 2 + border,
		height / 2 + border,
	)
	outline.holes.push(rectangle(new THREE.Path(), width / 2, height / 2))
	return new THREE.ExtrudeGeometry(outline, {
		depth: 0.03,
		bevelThickness: 0.028,
		bevelSize: 0.022,
		bevelSegments: 4,
	})
}

function rectangle<T extends THREE.Path>(path: T, x: number, y: number) {
	path.moveTo(-x, -y)
	path.lineTo(x, -y)
	path.lineTo(x, y)
	path.lineTo(-x, y)
	path.closePath()
	return path
}

function paintPortrait(seed: number) {
	const canvas = document.createElement('canvas')
	canvas.width = CANVAS_WIDTH
	canvas.height = CANVAS_HEIGHT
	const pen = canvas.getContext('2d')!
	const random = createRandom(seed * 131 + 7)
	const between = (from: number, to: number) => from + random() * (to - from)

	const backdrop = pen.createRadialGradient(110, 120, 20, 128, 160, 230)
	backdrop.addColorStop(0, '#5a4526')
	backdrop.addColorStop(0.55, '#2a1f13')
	backdrop.addColorStop(1, '#0c0906')
	pen.fillStyle = backdrop
	pen.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

	const x = 128 + between(-12, 12)
	const headY = between(118, 134)
	const robe = ROBES[Math.floor(random() * ROBES.length)]!
	const blob = (
		color: string,
		cx: number,
		cy: number,
		rx: number,
		ry: number,
		softness: number,
	) => {
		pen.filter = `blur(${softness}px)`
		pen.fillStyle = color
		pen.beginPath()
		pen.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
		pen.fill()
	}
	// Hombros y túnica, con la luz viniendo de la izquierda.
	blob('#0a0705', x + 14, 310, 118, 118, 10)
	blob(robe, x, 312, 104, 108, 5)
	blob('rgb(255 210 150 / 14%)', x - 44, 268, 34, 60, 14)
	// Cabeza: sombra, piel, frente iluminada.
	blob('#2a170c', x + 5, headY + 4, 35, 46, 5)
	blob('#8a5f3e', x, headY, 30, 41, 3)
	blob('#c99a6c', x - 9, headY - 8, 16, 24, 7)
	blob('#5d3a24', x + 13, headY + 6, 13, 26, 7)
	// Párpados cerrados, nariz y barba.
	for (const side of [-1, 1]) {
		blob('#4a2d1b', x + side * 11 - 2, headY - 3, 7, 3.4, 1.5)
	}
	blob('#d9ab7c', x - 4, headY + 9, 4, 11, 2.5)
	const beard = random() < 0.7
	if (beard) {
		const length = between(26, 74)
		const gray = Math.floor(between(120, 190))
		const color = `rgb(${gray} ${gray - 10} ${gray - 26})`
		blob(color, x - 2, headY + 26 + length * 0.55, 23, length * 0.8, 4)
		blob('#5f564a', x + 10, headY + 34 + length * 0.5, 9, length * 0.6, 6)
	}
	paintHat(pen, x, headY, robe, random() < 0.6)

	// Barniz viejo: grietas finas y suciedad.
	pen.filter = 'none'
	pen.strokeStyle = 'rgb(0 0 0 / 16%)'
	for (let i = 0; i < 90; i++) {
		const startX = random() * CANVAS_WIDTH
		const startY = random() * CANVAS_HEIGHT
		pen.beginPath()
		pen.moveTo(startX, startY)
		pen.lineTo(startX + between(-14, 14), startY + between(-14, 14))
		pen.stroke()
	}
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 4
	return texture
}

function paintHat(
	pen: CanvasRenderingContext2D,
	x: number,
	headY: number,
	color: string,
	isPointed: boolean,
) {
	pen.filter = 'blur(3px)'
	pen.fillStyle = color
	pen.beginPath()
	if (isPointed) {
		pen.moveTo(x - 46, headY - 22)
		pen.quadraticCurveTo(x - 14, headY - 40, x + 4, headY - 112)
		pen.quadraticCurveTo(x + 22, headY - 44, x + 48, headY - 20)
		pen.quadraticCurveTo(x, headY - 34, x - 46, headY - 22)
	} else {
		pen.ellipse(x, headY - 34, 38, 20, 0, 0, Math.PI * 2)
	}
	pen.fill()
	pen.filter = 'blur(6px)'
	pen.fillStyle = 'rgb(255 214 150 / 20%)'
	pen.beginPath()
	pen.ellipse(x - 12, headY - 46, 8, 22, 0.3, 0, Math.PI * 2)
	pen.fill()
}
