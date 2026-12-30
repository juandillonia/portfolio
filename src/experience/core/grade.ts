/** Corrección de color de una escena, como la que se hace en el cine. */
export interface Grade {
	/** Tinte de las sombras y de las luces: rojo, verde y azul. */
	shadows: [number, number, number]
	lights: [number, number, number]
	/** 0 es blanco y negro; 1, el color tal cual. */
	saturation: number
	exposure: number
}

/** Despacho: velas doradas contra sombras verdeazuladas. */
export const OFFICE_GRADE: Grade = {
	shadows: [0.86, 1, 1.1],
	lights: [1.05, 1, 0.92],
	saturation: 1.02,
	exposure: 2.1,
}

/** Gran Comedor: noche encantada y mucha luz de vela. */
export const HALL_GRADE: Grade = {
	shadows: [0.84, 0.98, 1.16],
	lights: [1.06, 1, 0.88],
	saturation: 1.02,
	exposure: 2,
}

/** Biblioteca: ámbar y madera, con un verde apagado de fondo. */
export const LIBRARY_GRADE: Grade = {
	shadows: [0.9, 1.02, 1],
	lights: [1.06, 1, 0.86],
	saturation: 0.98,
	exposure: 2,
}

/** Bosque: luna fría, casi sin color. */
export const FOREST_GRADE: Grade = {
	shadows: [0.8, 0.98, 1.16],
	lights: [0.94, 1, 1.08],
	saturation: 0.84,
	exposure: 1.9,
}

/** Sala del espejo: piedra gris y oro viejo. */
export const MIRROR_GRADE: Grade = {
	shadows: [0.86, 1, 1.1],
	lights: [1.05, 1, 0.9],
	saturation: 0.95,
	exposure: 2,
}
