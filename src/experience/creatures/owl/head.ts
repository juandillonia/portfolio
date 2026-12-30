import * as THREE from 'three'
import { createHeadPlumage, headPoint, skinAt } from './body'
import { createPlumage, type Feather } from './plumage'
import { createRandom } from '../../core/random'

/** Los ojos miran casi al frente. */
const EYE_ANGLE = 0.37
const EYE_HEIGHT = 0.082
const EYE_RADIUS = 0.0195
const BEAK = new THREE.Vector3(0, 0.052, 0.116)

/** Cabeza con disco facial, ojos dorados y pico oculto entre cerdas. */
export function createHead() {
	const head = new THREE.Group()
	const eyes = [-1, 1].map((side) => {
		const skin = skinAt(headPoint, side * EYE_ANGLE, EYE_HEIGHT)
		return { side, center: skin.base, normal: skin.normal }
	})
	head.add(
		createHeadPlumage((feather) => {
			const eye = eyes[feather.base.x < 0 ? 0 : 1]!
			const away = feather.base.clone().sub(eye.center)
			const distance = away.length()
			if (feather.base.z < 0.02) return true
			if (distance < EYE_RADIUS * 0.88) return false
			// Alrededor de cada ojo, las plumas salen como rayos.
			const pull = 1 - THREE.MathUtils.smoothstep(distance, 0.04, 0.075)
			away.normalize().addScaledVector(eye.normal, 0.2)
			feather.direction.normalize().lerp(away, pull * 0.92)
			feather.length *= 1 - pull * 0.28
			feather.width *= 1 - pull * 0.4
			return true
		}),
		createBristles(),
		createBrows(),
		createBeak(),
	)
	for (const { center, normal } of eyes) {
		const eye = createEye()
		eye.position.copy(center).addScaledVector(normal, -0.0112)
		eye.lookAt(
			center
				.clone()
				.add(normal)
				.setY(center.y - 0.06),
		)
		head.add(eye)
	}
	return head
}

/** Cejas: caen sobre el ojo y le dan la mirada severa de una rapaz. */
function createBrows() {
	const random = createRandom(52)
	const perEye = 66
	const brows = Array.from({ length: perEye * 2 }, (_, i): Feather => {
		const side = i % 2 ? 1 : -1
		// De adentro (el pico) hacia afuera, en tres capas.
		const spot = Math.floor(i / 2)
		const along = (spot % 22) / 21
		const layer = Math.floor(spot / 22)
		const turn = THREE.MathUtils.lerp(2.7, 0.3, along)
		const reach = EYE_RADIUS * (1 + layer * 0.3)
		const { base, normal } = skinAt(
			headPoint,
			side * (EYE_ANGLE + (Math.cos(turn) * reach) / 0.119),
			EYE_HEIGHT + Math.sin(turn) * reach * 0.95,
		)
		// Siguen la piel: ninguna sale disparada de la silueta.
		const direction = new THREE.Vector3(
			side * (0.15 + along * 0.75),
			-0.75 + along * 0.3 + (random() - 0.5) * 0.2,
			0,
		)
			.projectOnPlane(normal)
			.normalize()
			.addScaledVector(normal, 0.12)
		return {
			base: base.addScaledVector(normal, 0.0065 - layer * 0.0015),
			direction,
			normal,
			length: 0.013 + layer * 0.003 + random() * 0.003,
			width: 0.0085,
		}
	})
	return createPlumage(brows, 'plain', 14)
}

/** Globo con iris dorado, pupila grande, córnea y párpado oscuro. */
function createEye() {
	const eye = new THREE.Group()
	const ball = new THREE.Mesh(
		new THREE.SphereGeometry(EYE_RADIUS, 32, 24).rotateX(Math.PI / 2),
		new THREE.MeshPhysicalMaterial({
			map: drawIris(),
			roughness: 0.22,
			clearcoat: 1,
			clearcoatRoughness: 0.04,
		}),
	)
	const lid = new THREE.Mesh(
		new THREE.TorusGeometry(EYE_RADIUS * 0.86, 0.0022, 10, 36),
		new THREE.MeshStandardMaterial({ color: 0x17120f, roughness: 0.6 }),
	)
	lid.position.z = EYE_RADIUS * 0.5
	// El párpado de arriba cae un poco y le da la mirada seria.
	const brow = new THREE.Mesh(
		new THREE.SphereGeometry(
			EYE_RADIUS * 1.07,
			28,
			10,
			0,
			Math.PI * 2,
			0,
			Math.PI * 0.27,
		),
		new THREE.MeshStandardMaterial({ color: 0xa09a8e, roughness: 0.95 }),
	)
	brow.rotation.x = 0.4
	eye.add(ball, lid, brow)
	return eye
}

/** El iris va en el polo de la esfera, que mira hacia adelante. */
function drawIris() {
	const width = 512
	const height = 256
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	const pen = canvas.getContext('2d')!
	const random = createRandom(31)
	pen.fillStyle = '#0a0706'
	pen.fillRect(0, 0, width, height)
	const pupil = height * 0.165
	const edge = height * 0.335
	const iris = pen.createLinearGradient(0, pupil, 0, edge)
	iris.addColorStop(0, '#ffcf3a')
	iris.addColorStop(0.55, '#f2a313')
	iris.addColorStop(1, '#8a4a06')
	pen.fillStyle = iris
	pen.fillRect(0, pupil, width, edge - pupil)
	for (let i = 0; i < 420; i++) {
		const x = random() * width
		pen.strokeStyle = `rgba(90, 40, 0, ${random() * 0.4})`
		pen.beginPath()
		pen.moveTo(x, pupil + random() * 12)
		pen.lineTo(x + (random() - 0.5) * 5, edge - random() * 14)
		pen.stroke()
	}
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	return texture
}

/** Pico corto: redondo arriba y ganchudo en la punta. */
function createBeak() {
	const beak = new THREE.SphereGeometry(1, 20, 20)
	const position = beak.attributes.position!
	for (let i = 0; i < position.count; i++) {
		// 0 arriba, 1 en la punta.
		const down = (1 - position.getY(i)) / 2
		const slim = 1 - 0.72 * down * down
		position.setXYZ(
			i,
			position.getX(i) * 0.0085 * slim,
			(0.5 - down) * 0.034,
			position.getZ(i) * 0.012 * slim + 0.007 * Math.sin(down * 2.6),
		)
	}
	beak.computeVertexNormals()
	const mesh = new THREE.Mesh(
		beak,
		new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.3 }),
	)
	mesh.position.copy(BEAK).add(new THREE.Vector3(0, -0.01, 0.002))
	return mesh
}

/** Cerdas finas que nacen junto al pico y lo tapan a medias. */
function createBristles() {
	const random = createRandom(77)
	const bristles = Array.from({ length: 72 }, (_, i): Feather => {
		const side = i % 2 ? 1 : -1
		const out = 0.3 + random() * 0.8
		return {
			base: new THREE.Vector3(
				side * (0.003 + random() * 0.009),
				BEAK.y + 0.018 - random() * 0.02,
				BEAK.z + 0.001 + random() * 0.004,
			),
			direction: new THREE.Vector3(
				side * out,
				-0.9 + random() * 0.5,
				0.12,
			),
			normal: new THREE.Vector3(side * 0.3, 0.1, 1).normalize(),
			length: 0.015 + random() * 0.012,
			width: 0.007,
		}
	})
	return createPlumage(bristles, 'plain', 6)
}
