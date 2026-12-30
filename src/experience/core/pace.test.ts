import { describe, expect, it } from 'vitest'
import { Pace } from './pace'

function run(pace: Pace, frame: number, count: number) {
	const verdicts = []
	for (let i = 0; i < count; i++) {
		const verdict = pace.judge(frame)
		if (verdict) verdicts.push(verdict)
	}
	return verdicts
}

describe('Pace', () => {
	it('avisa que va lento a los pocos cuadros', () => {
		expect(run(new Pace(), 33, 24)).toEqual([{ slow: true, frame: 33 }])
	})

	it('no se asusta por un tirón suelto', () => {
		const pace = new Pace()
		pace.judge(300)
		expect(run(pace, 16.7, 47)).toEqual([])
	})

	it('propone recuperar calidad cuando va parejo', () => {
		expect(run(new Pace(), 16.7, 480)).toEqual([{ slow: false }])
	})

	it('deja de insistir después de dos intentos', () => {
		const pace = new Pace()
		pace.countRecovery()
		pace.countRecovery()
		expect(run(pace, 16.7, 2000)).toEqual([])
	})
})
