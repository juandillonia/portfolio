import { describe, expect, it } from 'vitest'
import { recognizeGesture, type Point } from './gesture-recognizer'
import { SPELLS } from './spells'

/** Agranda el gesto y le suma un temblor, como lo haría una mano. */
function drawByHand(gesture: [number, number][], shake = 5): Point[] {
	return gesture.map(([x, y], i) => ({
		x: 200 + x * 3 + Math.sin(i * 12.9) * shake,
		y: 120 + y * 3 + Math.cos(i * 7.3) * shake,
	}))
}

describe('recognizeGesture', () => {
	it.each(SPELLS)('reconoce $incantation', ({ id, gesture }) => {
		expect(recognizeGesture(drawByHand(gesture))).toBe(id)
	})

	it('acepta el círculo del patronus hacia el otro lado', () => {
		const patronum = SPELLS.find(({ id }) => id === 'patronum')!
		const stroke = drawByHand([...patronum.gesture].reverse())
		expect(recognizeGesture(stroke)).toBe('patronum')
	})

	it('reconoce Accio hacia los dos lados y algo torcido', () => {
		const right: [number, number][] = [
			[10, 40],
			[50, 52],
			[90, 62],
		]
		expect(recognizeGesture(drawByHand(right))).toBe('accio')
		expect(recognizeGesture(drawByHand(right.reverse()))).toBe('accio')
	})

	it('reconoce una onda desprolija que empieza bajando', () => {
		const wave = Array.from({ length: 30 }, (_, i): [number, number] => {
			const t = i / 29
			const height = t < 0.4 ? 22 : 34
			return [t * 110, 50 + Math.sin(t * t * 2 + t * 4.3) * height]
		})
		expect(recognizeGesture(drawByHand(wave, 3))).toBe('leviosa')
	})

	it('ignora un clic', () => {
		const click = [
			{ x: 10, y: 10 },
			{ x: 14, y: 12 },
		]
		expect(recognizeGesture(click)).toBeNull()
	})
})
