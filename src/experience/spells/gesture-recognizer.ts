import { SPELLS, type SpellId } from './spells'

export interface Point {
	x: number
	y: number
}

const SAMPLES = 48
/** Trazos más cortos que esto (en píxeles) son clics, no hechizos. */
const MIN_LENGTH = 110
/** Distancia media máxima para aceptar un gesto (0 = idéntico). */
const MAX_DISTANCE = 0.24
/** Un trazo casi recto, en cualquier dirección, es siempre Accio. */
const STRAIGHTNESS = 0.94
/** Más finito que esta proporción, se lo trata como una línea recta. */
const LINE_RATIO = 0.22

const templates = SPELLS.map(({ id, gesture }) => ({
	id,
	points: normalize(gesture.map(([x, y]) => ({ x, y }))),
}))

/**
 * Compara el trazo con cada hechizo: reparte los puntos a la misma
 * distancia, los lleva a la misma escala y mide cuánto se separan.
 */
export function recognizeGesture(stroke: Point[]): SpellId | null {
	if (strokeLength(stroke) < MIN_LENGTH) return null

	if (isStraight(stroke)) return 'accio'

	const drawn = normalize(stroke)
	const isLoop = isClosed(stroke)
	let best: SpellId | null = null
	let bestDistance = MAX_DISTANCE

	for (const { id, points } of templates) {
		// Vale empezar por cualquiera de las dos puntas.
		const candidates = [points, [...points].reverse()]
		// La onda también vale si empieza bajando.
		if (id === 'leviosa') {
			candidates.push(...candidates.map(flipUpsideDown))
		}
		for (const points of candidates) {
			const candidate = isLoop ? alignStart(points, drawn) : points
			const distance = averageDistance(drawn, candidate)
			if (distance < bestDistance) {
				bestDistance = distance
				best = id
			}
		}
	}
	return best
}

function distanceBetween(a: Point, b: Point) {
	return Math.hypot(a.x - b.x, a.y - b.y)
}

export function strokeLength(points: Point[]) {
	return points
		.slice(1)
		.reduce((sum, point, i) => sum + distanceBetween(points[i]!, point), 0)
}

function isStraight(points: Point[]) {
	const reach = distanceBetween(points[0]!, points.at(-1)!)
	return reach > strokeLength(points) * STRAIGHTNESS
}

function flipUpsideDown(points: Point[]) {
	return points.map(({ x, y }) => ({ x, y: -y }))
}

function isClosed(points: Point[]) {
	const gap = distanceBetween(points[0]!, points.at(-1)!)
	return gap < strokeLength(points) * 0.16
}

function normalize(points: Point[]): Point[] {
	const spread = resample(points)
	const xs = spread.map((point) => point.x)
	const ys = spread.map((point) => point.y)
	const left = Math.min(...xs)
	const top = Math.min(...ys)
	const width = Math.max(...xs) - left
	const height = Math.max(...ys) - top
	const size = Math.max(width, height)

	// Las líneas conservan su proporción; el resto se estira a un cuadrado.
	const isLine = Math.min(width, height) < size * LINE_RATIO
	const scaleX = isLine ? size : width
	const scaleY = isLine ? size : height
	return spread.map(({ x, y }) => ({
		x: (x - left - width / 2) / scaleX,
		y: (y - top - height / 2) / scaleY,
	}))
}

/** Redistribuye el trazo en puntos equidistantes. */
function resample(points: Point[]): Point[] {
	const step = strokeLength(points) / (SAMPLES - 1)
	const result: Point[] = [points[0]!]
	let previous = points[0]!
	let travelled = 0

	for (let i = 1; i < points.length; i++) {
		const next = points[i]!
		let remaining = distanceBetween(previous, next)
		while (travelled + remaining >= step && remaining > 0) {
			const ratio = (step - travelled) / remaining
			previous = {
				x: previous.x + (next.x - previous.x) * ratio,
				y: previous.y + (next.y - previous.y) * ratio,
			}
			result.push(previous)
			remaining = distanceBetween(previous, next)
			travelled = 0
			if (result.length === SAMPLES) return result
		}
		travelled += remaining
		previous = next
	}
	while (result.length < SAMPLES) result.push(points.at(-1)!)
	return result
}

/** Rota la lista para que empiece donde empezó la persona. */
function alignStart(template: Point[], drawn: Point[]) {
	const start = drawn[0]!
	let nearest = 0
	template.forEach((point, i) => {
		const current = distanceBetween(template[nearest]!, start)
		if (distanceBetween(point, start) < current) nearest = i
	})
	return [...template.slice(nearest), ...template.slice(0, nearest)]
}

function averageDistance(a: Point[], b: Point[]) {
	const total = a.reduce(
		(sum, point, i) => sum + distanceBetween(point, b[i]!),
		0,
	)
	return total / a.length
}
