/**
 * Estado mágico global.
 *
 * Los hechizos cambian estos valores y todas las escenas los leen. Cada uno
 * es un objeto `{ value }` para poder pasarlo directo como uniform.
 */
export const magic = {
	/** Segundos desde que empezó la experiencia. */
	time: { value: 0 },
	/** Luz ambiente: 0 es Nox, 1 es la luz normal. */
	light: { value: 0 },
	/** Velas: 0 apagadas, 1 normales, más de 1 con Incendio. */
	flame: { value: 0 },
	/** Wingardium Leviosa: 0 en el piso, 1 flotando. */
	levitate: { value: 0 },
	/** Lumos: brillo de la punta de la varita. */
	lumos: { value: 0 },
}
