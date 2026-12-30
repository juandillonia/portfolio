/** Si un cuadro tarda más que esto (ms), la imagen va lenta. */
const SLOW_FRAME = 19
const FRAMES_TO_JUDGE = 24
/** Tandas seguidas sin problemas para volver a subir: unos 8 segundos. */
const STEADY_ROUNDS = 20
/** Si al subir vuelve a ir lento, no tiene sentido insistir para siempre. */
const MAX_RECOVERIES = 2

export type Verdict = { slow: true; frame: number } | { slow: false }

/** Mira cuánto tarda cada cuadro y avisa si conviene bajar o subir. */
export class Pace {
	private costs: number[] = []
	private steadyRounds = 0
	private recoveries = 0

	/** Olvida lo medido: lo que pasó mientras cargaba no cuenta. */
	reset() {
		this.costs.length = 0
	}

	/** Devuelve un veredicto cada tanto, y `null` mientras junta datos. */
	judge(elapsed: number): Verdict | null {
		// Un salto suelto (cambiar de pestaña) no dice nada.
		if (elapsed > 1000) return null
		this.costs.push(elapsed)
		if (this.costs.length < FRAMES_TO_JUDGE) return null

		const middle = FRAMES_TO_JUDGE >> 1
		const typical = this.costs.sort((a, b) => a - b)[middle]!
		this.costs.length = 0
		if (typical > SLOW_FRAME) {
			this.steadyRounds = 0
			return { slow: true, frame: typical }
		}
		this.steadyRounds++
		const canRecover = this.recoveries < MAX_RECOVERIES
		if (this.steadyRounds < STEADY_ROUNDS || !canRecover) return null
		this.steadyRounds = 0
		return { slow: false }
	}

	/** Anota que se devolvió calidad. */
	countRecovery() {
		this.recoveries++
	}
}
