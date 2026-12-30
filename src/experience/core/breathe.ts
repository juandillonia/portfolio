/**
 * Con prisa se descansa menos: alguien ya eligió un recuerdo y lo espera.
 * Sin prisa, se prepara de fondo y manda la animación.
 */
export const haste = { value: false }
/** Trabajo de corrido con prisa (ms). */
const HASTY_SLICE = 14
let lastBreath = 0

/**
 * Le devuelve el control al navegador un instante. Los trabajos largos se
 * parten con esto: entre parte y parte, la animación sigue.
 */
export async function breathe() {
	if (haste.value && performance.now() - lastBreath < HASTY_SLICE) return
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => setTimeout(resolve))
		// Con la pestaña oculta no hay cuadros: que igual termine.
		setTimeout(resolve, 200)
	})
	lastBreath = performance.now()
}

/** Lo que se puede trabajar de corrido sin que se note (ms). */
const WORK_SLICE = 5

/** Para trabajos de muchos pasos chicos: descansa solo cuando hace falta. */
export function createPacer() {
	let start = performance.now()
	return async () => {
		if (performance.now() - start < WORK_SLICE) return
		await breathe()
		start = performance.now()
	}
}

/**
 * Espera a que la placa de video termine lo que se le pidió. Si no, los
 * pedidos se acumulan y es ella la que frena la animación.
 */
export async function gpuDone(renderer: { getContext(): unknown }) {
	if (haste.value) return breathe()
	const gl = renderer.getContext() as WebGL2RenderingContext
	const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
	gl.flush()
	await breathe()
	if (!fence) return
	// Con un tope, por si se pierde el contexto.
	for (let i = 0; i < 60; i++) {
		if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) break
		await breathe()
	}
	gl.deleteSync(fence)
}
