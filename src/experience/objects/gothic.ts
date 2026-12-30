import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { magic } from '../core/magic'
import noise from '../shaders/lib/noise.glsl?raw'
import windowFrag from '../shaders/objects/window.frag.glsl?raw'
import windowVert from '../shaders/objects/window.vert.glsl?raw'

/** Traza un arco ojival (gótico) con la base centrada en el origen. */
export function traceLancet<T extends THREE.Path>(
	path: T,
	width: number,
	height: number,
): T {
	const half = width / 2
	const radius = width
	const rise = Math.sqrt(radius * radius - (radius - half) ** 2)
	const spring = height - rise
	const sweep = Math.acos((radius - half) / radius)

	path.moveTo(-half, 0)
	path.lineTo(-half, spring)
	path.absarc(radius - half, spring, radius, Math.PI, Math.PI - sweep, true)
	path.absarc(half - radius, spring, radius, sweep, 0, true)
	path.lineTo(half, 0)
	path.closePath()
	return path
}

/** Marco de piedra tallada para un arco. */
export function createArchFrame(
	width: number,
	height: number,
	thickness: number,
	depth: number,
) {
	const outline = traceLancet(
		new THREE.Shape(),
		width + thickness * 2,
		height + thickness * 1.5,
	)
	outline.holes.push(traceLancet(new THREE.Path(), width, height))
	return new THREE.ExtrudeGeometry(outline, {
		depth,
		bevelEnabled: true,
		bevelThickness: 0.04,
		bevelSize: 0.04,
		bevelSegments: 2,
		curveSegments: 18,
	})
}

/** Tracería: el parante, los dos arcos menores y el rosetón de piedra. */
export function createTracery(width: number, height: number, bar = 0.05) {
	const half = width / 2
	const lower = height - width * 1.02
	const parts: THREE.BufferGeometry[] = []
	const mullion = new THREE.CylinderGeometry(bar, bar, lower, 8)
	parts.push(mullion.translate(0, lower / 2, 0))
	for (const side of [-1, 1]) {
		const arch = traceLancet(new THREE.Path(), half, lower)
		const points = arch
			.getSpacedPoints(40)
			.filter((point) => point.y > 0.02)
			.map((p) => new THREE.Vector3(p.x + (side * half) / 2, p.y, 0))
		parts.push(createTube(points, bar * 0.8, 40))
	}
	const radius = width * 0.2
	const rose = new THREE.TorusGeometry(radius, bar * 0.8, 6, 28)
	parts.push(rose.translate(0, lower + radius * 0.9, 0))
	for (let i = 0; i < 4; i++) {
		const angle = (i / 4) * Math.PI * 2 + Math.PI / 4
		const lobe = new THREE.TorusGeometry(radius * 0.42, bar * 0.5, 5, 16)
		lobe.translate(
			Math.cos(angle) * radius * 0.5,
			lower + radius * 0.9 + Math.sin(angle) * radius * 0.5,
			0,
		)
		parts.push(lobe)
	}
	return mergeGeometries(parts)
}

/** Ventanal con vista al cielo nocturno. `moon` va en metros locales. */
export function createWindow(
	width: number,
	height: number,
	moon: [number, number],
) {
	const material = new THREE.ShaderMaterial({
		vertexShader: windowVert,
		fragmentShader: noise + windowFrag,
		uniforms: {
			time: magic.time,
			light: magic.light,
			moon: { value: new THREE.Vector2(...moon) },
			aspect: { value: height },
			stained: { value: 1 },
			/** 1 = abierta de par en par, para que salga la lechuza. */
			open: { value: 0 },
		},
	})
	const shape = traceLancet(new THREE.Shape(), width, height)
	return new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), material)
}

/** Tubo que pasa por varios puntos: nervaduras, marcos y ramas. */
export function createTube(
	points: THREE.Vector3[],
	radius: number,
	segments = 24,
) {
	const curve = new THREE.CatmullRomCurve3(points)
	return new THREE.TubeGeometry(curve, segments, radius, 8)
}
