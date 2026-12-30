import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { magic } from '../core/magic'
import { createRandom } from '../core/random'
import levitation from '../shaders/objects/levitation.glsl?raw'

const LEATHERS = [
	0x4a1712, 0x15302a, 0x1b2440, 0x3b2a14, 0x2a1430, 0x56401d, 0x1d1b1b,
	0x5a2a16, 0x213a22,
]

/** Parte de los libros que sale volando con Wingardium Leviosa. */
const FLYING_SHARE = 0.09

export interface Shelf {
	/** Centro del estante, con su orientación. Los lomos miran a +Z. */
	matrix: THREE.Matrix4
	width: number
	height: number
}

/** Llena los estantes con libros de tamaños y colores variados. */
export function createShelvedBooks(shelves: Shelf[], seed = 7) {
	const random = createRandom(seed)
	const matrices: THREE.Matrix4[] = []
	const colors: THREE.Color[] = []
	const slot = new THREE.Object3D()

	for (const { matrix, width, height } of shelves) {
		let x = -width / 2
		while (x < width / 2 - 0.05) {
			const thickness = 0.03 + random() * 0.055
			const isGap = random() > 0.94
			if (isGap) {
				x += random() * 0.12
				continue
			}
			const leans = random() < 0.07
			slot.position.set(x + thickness / 2, 0, random() * 0.03)
			slot.rotation.z = leans ? (random() - 0.5) * 0.3 : 0
			slot.scale.set(
				thickness * 0.96,
				height * (0.62 + random() * 0.3),
				0.2 + random() * 0.05,
			)
			slot.updateMatrix()
			matrices.push(slot.matrix.clone().premultiply(matrix))

			const leather = Math.floor(random() * LEATHERS.length)
			const shade = 0.7 + random() * 0.8
			colors.push(
				new THREE.Color(LEATHERS[leather]).multiplyScalar(shade),
			)
			x += thickness
		}
	}

	const books = new THREE.InstancedMesh(
		createBookGeometry(),
		createLeatherMaterial(),
		matrices.length,
	)
	matrices.forEach((matrix, index) => {
		books.setMatrixAt(index, matrix)
		books.setColorAt(index, colors[index]!)
	})
	books.receiveShadow = true
	books.renderOrder = -1
	books.frustumCulled = false
	return books
}

/** Libro de 1x1x1 apoyado en y=0, con el lomo redondeado hacia +Z. */
function createBookGeometry() {
	const spine = new THREE.CylinderGeometry(
		0.5,
		0.5,
		1,
		10,
		1,
		false,
		-Math.PI / 2,
		Math.PI,
	)
	spine.scale(1, 1, 0.35)
	spine.translate(0, 0.5, 0.42)
	const block = new THREE.BoxGeometry(1, 1, 0.84)
	block.translate(0, 0.5, 0)
	return mergeGeometries([spine.toNonIndexed(), block.toNonIndexed()])
}

/** Cuero con filetes dorados en el lomo y hojas claras arriba. */
function createLeatherMaterial() {
	const material = new THREE.MeshStandardMaterial({ roughness: 0.62 })
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, {
			levitate: magic.levitate,
			magicTime: magic.time,
			share: { value: FLYING_SHARE },
		})
		shader.vertexShader = shader.vertexShader
			.replace(
				'void main() {',
				`${levitation}
				varying vec3 vBook;
				uniform float share;
				void main() {
					vBook = position;`,
			)
			// Primero sale del estante (+Z del libro) y después sube.
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				float rise = levitation(instanceMatrix, share);
				vec3 outward = normalize(instanceMatrix[2].xyz) * rise * 0.75;
				mvPosition += modelViewMatrix * vec4(outward, 0.0);
				mvPosition += viewMatrix * vec4(0.0, rise * 0.3, 0.0, 0.0);
				gl_Position = projectionMatrix * mvPosition;`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace('void main() {', 'varying vec3 vBook;\nvoid main() {')
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				float fromMiddle = abs(vBook.y - 0.5);
				float bands = smoothstep(0.012, 0.0, abs(fromMiddle - 0.36))
					+ smoothstep(0.012, 0.0, abs(fromMiddle - 0.31));
				float title = smoothstep(0.02, 0.0, abs(vBook.y - 0.62))
					* step(abs(vBook.x), 0.3);
				float gilding = step(0.4, vBook.z)
					* clamp(bands + title, 0., 1.);
				vec3 gold = vec3(0.55, 0.36, 0.12);
				diffuseColor.rgb = mix(diffuseColor.rgb, gold, gilding * 0.85);
				vec3 paper = vec3(0.42, 0.34, 0.22);
				if (vBook.y > 0.985) diffuseColor.rgb = paper;`,
			)
	}
	return material
}
