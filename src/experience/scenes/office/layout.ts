import type { MemoryId } from '../../../content/types'

type Point = [x: number, y: number, z: number]

/** Dónde va cada cosa que se puede tocar en el despacho. */
export interface OfficeLayout {
	vials: Record<MemoryId, Point>
	/** Pie de la percha de la lechuza. */
	perch: Point
}

/** Pantallas anchas: frascos en arco y la percha a la derecha. */
const WIDE: OfficeLayout = {
	vials: {
		experience: [-1.38, 2.12, 0.62],
		projects: [-0.5, 2.42, 0.2],
		hobbies: [0.5, 2.42, 0.2],
		about: [1.38, 2.12, 0.62],
	},
	perch: [2.75, 0, 0.35],
}

/** Celular en vertical: frascos de a dos y la percha adelante. */
const TALL: OfficeLayout = {
	vials: {
		experience: [-0.58, 3.12, 0.2],
		projects: [0.58, 3.12, 0.2],
		hobbies: [-0.66, 2.24, 0.62],
		about: [0.66, 2.24, 0.62],
	},
	perch: [0.56, -0.35, 2.1],
}

export function layoutFor(width: number, height: number) {
	return width < height ? TALL : WIDE
}
