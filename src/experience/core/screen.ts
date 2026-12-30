/** Alto de imagen con el que se eligieron los tamaños de partículas. */
const REFERENCE_HEIGHT = 720

/**
 * Escala de las partículas, compartida como uniform. Su tamaño se define
 * en píxeles: sin esto se verían enormes al bajar la resolución.
 */
export const pointScale = { value: 1 }

export function updatePointScale(height: number, pixelRatio: number) {
	pointScale.value = (height * pixelRatio) / REFERENCE_HEIGHT
}
