import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { HIDDEN_IN_WATER } from '../../../core/layers'
import { magic } from '../../../core/magic'
import type { MaterialForge } from '../../../core/materials'
import type { Quality } from '../../../core/quality'
import { createRandom } from '../../../core/random'

/** Donde el suelo se mete en el lago. */
export const SHORE_Z = -6.6

/** Lomadas suaves que bajan hasta la orilla del lago. */
export function groundHeight(x: number, z: number) {
	const hills =
		0.22 * Math.sin(x * 0.45 + 1) * Math.cos(z * 0.4) +
		0.1 * Math.sin(x * 1.3 + z) +
		0.035 * Math.sin(x * 3.1 + z * 2.3)
	const clearing = Math.exp(-(x * x + z * z) / 22)
	const bay = shoreAt(x)
	const beach = THREE.MathUtils.smoothstep(-z, -bay - 3.2, -bay + 1.6)
	const sides = THREE.MathUtils.smoothstep(Math.abs(x), 6, 22) * 1.3
	return (hills + sides) * (1 - clearing) * (1 - beach) - beach * 0.6
}

/** La orilla no es recta: hace entradas y puntas. */
function shoreAt(x: number) {
	return SHORE_Z + 0.7 * Math.sin(x * 0.5) + 0.3 * Math.sin(x * 1.3 + 2)
}

export function createGround(forge: MaterialForge) {
	const geometry = new THREE.PlaneGeometry(60, 34, 160, 90)
	geometry.rotateX(-Math.PI / 2)
	const position = geometry.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const x = position.getX(i)
		const z = position.getZ(i) + 7
		position.setY(i, groundHeight(x, z))
		position.setZ(i, z)
	}
	geometry.computeVertexNormals()
	const ground = new THREE.Mesh(geometry, forge.create('earth', 20, 11.4))
	ground.layers.set(HIDDEN_IN_WATER)
	return ground
}

/** Pasto en matas, que el viento peina. */
export function createGrass(quality: Quality) {
	const count = quality.name === 'high' ? 18000 : 7000
	const random = createRandom(8)
	const grass = new THREE.InstancedMesh(
		createBlade(),
		createGrassMaterial(),
		count,
	)
	const slot = new THREE.Object3D()
	const color = new THREE.Color()
	let tuftX = 0
	let tuftZ = 0
	for (let i = 0; i < count; i++) {
		// Cada tantas hojas empieza una mata nueva.
		if (i % 28 === 0) {
			tuftX = (random() - 0.5) * 26
			tuftZ = 7 - random() * 12.4
		}
		const x = tuftX + (random() - 0.5) * 0.45
		const z = tuftZ + (random() - 0.5) * 0.45
		slot.position.set(x, groundHeight(x, z) - 0.03, z)
		slot.rotation.set(0, random() * 6.3, (random() - 0.5) * 0.5)
		slot.scale.setScalar(0.5 + random() * random() * 1.5)
		slot.updateMatrix()
		grass.setMatrixAt(i, slot.matrix)
		color.setHSL(0.2 + random() * 0.1, 0.26, 0.05 + random() * 0.07)
		grass.setColorAt(i, color)
	}
	grass.frustumCulled = false
	grass.layers.set(HIDDEN_IN_WATER)
	return grass
}

/** Una hoja de pasto: ancha abajo, en punta y arqueada. */
function createBlade() {
	const blade = new THREE.PlaneGeometry(0.026, 0.36, 1, 3)
	blade.translate(0, 0.18, 0)
	const position = blade.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const up = position.getY(i) / 0.36
		position.setX(i, position.getX(i) * (1 - up * 0.92))
		position.setZ(i, up * up * 0.13)
	}
	blade.computeVertexNormals()
	return blade
}

function createGrassMaterial() {
	const material = new THREE.MeshStandardMaterial({
		roughness: 0.7,
		side: THREE.DoubleSide,
	})
	material.onBeforeCompile = (shader) => {
		shader.uniforms.time = magic.time
		shader.vertexShader = shader.vertexShader
			.replace('void main() {', 'uniform float time;\nvoid main() {')
			.replace(
				'#include <begin_vertex>',
				`#include <begin_vertex>
				vec3 root = instanceMatrix[3].xyz;
				float gust = sin(time * 1.1 + root.x * 0.7 + root.z * 0.5);
				float shiver = sin(time * 4.3 + root.x * 9.0);
				float bend = position.y * position.y * 1.4;
				transformed.z += (gust * 0.3 + shiver * 0.06 + 0.2) * bend;`,
			)
	}
	return material
}

/** Roca de río: redondeada, con hombros y vetas. */
export function createRock(seed: number) {
	const smooth = new THREE.IcosahedronGeometry(1, 5)
	smooth.deleteAttribute('uv')
	smooth.deleteAttribute('normal')
	const geometry = mergeVertices(smooth, 1e-4)
	const position = geometry.attributes.position!
	const uv = new Float32Array(position.count * 2)
	const point = new THREE.Vector3()
	for (let i = 0; i < position.count; i++) {
		point.fromBufferAttribute(position, i)
		const { x, y, z } = point
		const lumps =
			0.16 * Math.sin(x * 2.3 + seed) * Math.cos(z * 2.7 + seed * 2) +
			0.09 * Math.sin(y * 5.1 + seed * 3 + x * 3) +
			0.04 * Math.sin(z * 9.7 + x * 7.3 + seed)
		// Un par de caras planas, como si se hubiera partido.
		const cut = Math.max(0, x * 0.6 + y * 0.7 - 0.62) * 0.7
		point.multiplyScalar(1 + lumps - cut)
		position.setXYZ(i, point.x, point.y, point.z)
		uv[i * 2] = x + z * 0.6
		uv[i * 2 + 1] = y + z * 0.3
	}
	geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
	geometry.computeVertexNormals()
	return geometry
}
