import * as THREE from 'three'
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
