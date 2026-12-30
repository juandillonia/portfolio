/**
 * Le devuelve el control al navegador un instante. Los trabajos largos se
 * parten con esto: entre parte y parte, la animación sigue.
 */
export const breathe = () =>
	new Promise<void>((resolve) => {
		requestAnimationFrame(() => setTimeout(resolve))
		// Con la pestaña oculta no hay cuadros: que igual termine.
		setTimeout(resolve, 200)
	})
