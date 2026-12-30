/** Hechizos que entiende la varita. */
export type SpellId =
	'lumos' | 'nox' | 'incendio' | 'leviosa' | 'patronum' | 'accio' | 'finite'

export interface Spell {
	id: SpellId
	/** Nombre completo, tal como se pronuncia. */
	incantation: string
	/** Lo que alcanza con escribir en el teclado. */
	keyword: string
	/** Movimiento de varita, como puntos en una caja de 0 a 100. */
	gesture: [number, number][]
}

/** Puntos de una curva, para los gestos redondos. */
function curve(
	steps: number,
	at: (t: number) => [number, number],
): [number, number][] {
	return Array.from({ length: steps + 1 }, (_, i) => at(i / steps))
}

export const SPELLS: Spell[] = [
	{
		id: 'lumos',
		incantation: 'Lumos',
		keyword: 'lumos',
		gesture: [
			[15, 85],
			[50, 15],
			[85, 85],
		],
	},
	{
		id: 'nox',
		incantation: 'Nox',
		keyword: 'nox',
		gesture: [
			[15, 15],
			[50, 85],
			[85, 15],
		],
	},
	{
		id: 'incendio',
		incantation: 'Incendio',
		keyword: 'incendio',
		gesture: [
			[50, 12],
			[88, 85],
			[12, 85],
			[50, 12],
		],
	},
	{
		id: 'leviosa',
		incantation: 'Wingardium Leviosa',
		keyword: 'leviosa',
		gesture: curve(24, (t) => [
			10 + t * 80,
			50 - Math.sin(t * Math.PI * 2) * 34,
		]),
	},
	{
		id: 'patronum',
		incantation: 'Expecto Patronum',
		keyword: 'patronum',
		gesture: curve(28, (t) => [
			50 + Math.sin(t * Math.PI * 2) * 38,
			50 - Math.cos(t * Math.PI * 2) * 38,
		]),
	},
	{
		id: 'accio',
		incantation: 'Accio',
		keyword: 'accio',
		gesture: [
			[88, 50],
			[12, 50],
		],
	},
	{
		id: 'finite',
		incantation: 'Finite Incantatem',
		keyword: 'finite',
		gesture: [
			[15, 18],
			[85, 18],
			[15, 82],
			[85, 82],
		],
	},
]
