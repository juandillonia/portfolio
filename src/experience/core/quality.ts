/** Ajustes que dependen de la potencia del dispositivo. */
export interface Quality {
	name: 'high' | 'low'
	maxPixelRatio: number
	antialiasSamples: number
	textureSize: number
	shadowSize: number
	fluidSize: number
	fluidIterations: number
	patronusParticles: number
	/** Pasos del humo de la inmersión: más pasos, humo más denso. */
	smokeSteps: number
}

const HIGH: Quality = {
	name: 'high',
	maxPixelRatio: 1.75,
	antialiasSamples: 4,
	textureSize: 1024,
	shadowSize: 2048,
	fluidSize: 192,
	fluidIterations: 16,
	patronusParticles: 14000,
	smokeSteps: 26,
}

const LOW: Quality = {
	name: 'low',
	maxPixelRatio: 1.25,
	antialiasSamples: 0,
	textureSize: 512,
	shadowSize: 1024,
	fluidSize: 112,
	fluidIterations: 9,
	patronusParticles: 6000,
	smokeSteps: 14,
}

/** Se puede forzar con `?calidad=alta` o `?calidad=baja` en la URL. */
export function detectQuality(): Quality {
	const forced = new URLSearchParams(location.search).get('calidad')
	if (forced) return forced === 'alta' ? HIGH : LOW

	const isTouch = matchMedia('(pointer: coarse)').matches
	const fewCores = (navigator.hardwareConcurrency ?? 8) <= 4
	return isTouch || fewCores ? LOW : HIGH
}
