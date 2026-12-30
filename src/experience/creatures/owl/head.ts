import * as THREE from 'three'
import { createHeadPlumage, headPoint, skinAt } from './body'
import { createPlumage, type Feather } from './plumage'
import { createRandom } from '../../core/random'

/** Los ojos miran casi al frente. */
const EYE_ANGLE = 0.37
const EYE_HEIGHT = 0.082
const EYE_RADIUS = 0.0195
const BEAK = new THREE.Vector3(0, 0.052, 0.122)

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
		createBrows(eyes),
		createBeak(),
	)
	for (const { center, normal } of eyes) {
		const eye = createEye()
		eye.position.copy(center).addScaledVector(normal, -0.0095)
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
function createBrows(
	eyes: { side: number; center: THREE.Vector3; normal: THREE.Vector3 }[],
) {
	const random = createRandom(52)
	const brows = eyes.flatMap(({ side, center, normal }) =>
		Array.from({ length: 46 }, (_, i): Feather => {
			// De adentro (el pico) hacia afuera, en dos capas.
			const along = (i % 23) / 22
			const angle = THREE.MathUtils.lerp(2.75, 0.45, along)
			const reach = 0.026 + (i < 23 ? 0 : 0.006)
			const base = center.clone().addScaledVector(normal, 0.006)
			base.x += side * Math.cos(angle) * reach
			base.y += Math.sin(angle) * reach * 0.86
			return {
				base,
				direction: new THREE.Vector3(
					side * (0.35 + along * 0.7),
					-0.55 + along * 0.35 + (random() - 0.5) * 0.2,
					0.12,
				),
				normal: normal.clone().add(new THREE.Vector3(0, 0.5, 0)),
				length: 0.019 + random() * 0.006,
				width: 0.0095,
			}
		}),
	)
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
		new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.95 }),
	)
	brow.rotation.x = 0.3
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

/** Pico corto y ganchudo, negro. */
function createBeak() {
	const beak = new THREE.ConeGeometry(0.0085, 0.034, 16, 10)
	beak.rotateX(Math.PI)
	const position = beak.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const down = 0.5 - position.getY(i) / 0.034
		position.setZ(i, position.getZ(i) * 1.25 + 0.009 * (1 - down * down))
	}
	beak.computeVertexNormals()
	const mesh = new THREE.Mesh(
		beak,
		new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 0.34 }),
	)
	mesh.position.copy(BEAK).add(new THREE.Vector3(0, -0.012, 0.004))
	return mesh
}

/** Cerdas finas que nacen junto al pico y lo tapan a medias. */
function createBristles() {
	const random = createRandom(77)
	const bristles = Array.from({ length: 54 }, (_, i): Feather => {
		const side = i % 2 ? 1 : -1
		const out = 0.25 + random() * 0.9
		return {
			base: new THREE.Vector3(
				side * (0.005 + random() * 0.007),
				BEAK.y + 0.02 - random() * 0.022,
				BEAK.z - 0.002 + random() * 0.005,
			),
			direction: new THREE.Vector3(side * out, -0.75 + random(), 0.32),
			normal: new THREE.Vector3(side * 0.3, 0.1, 1).normalize(),
			length: 0.018 + random() * 0.017,
			width: 0.007,
		}
	})
	return createPlumage(bristles, 'plain', 6)
}
