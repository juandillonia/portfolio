/** Ajustes que dependen de la potencia del dispositivo. */
export interface Quality {
	name: 'high' | 'low'
	maxPixelRatio: number
	antialiasSamples: number
	textureSize: number
	shadowSize: number
	/** Detalle de las ondas del pensadero. */
	waveSize: number
	fluidSize: number
	fluidIterations: number
	patronusParticles: number
	/** Muestras de la sombra de contacto. */
	occlusionSamples: number
	/** Lo que está lejos del foco se ve borroso, como en una cámara. */
	depthOfField: boolean
	/** Detalle de lo que reflejan el vidrio, el agua y los metales. */
	reflectionSize: number
	/** Tamaño del reflejo del lago, en relación a la pantalla. */
	mirrorSize: number
	/** Pasos del humo de la inmersión: más pasos, humo más denso. */
	smokeSteps: number
}

const HIGH: Quality = {
	name: 'high',
	maxPixelRatio: 1.75,
	antialiasSamples: 4,
	textureSize: 1024,
	shadowSize: 2048,
	waveSize: 256,
	fluidSize: 192,
	fluidIterations: 16,
	patronusParticles: 14000,
	occlusionSamples: 14,
	depthOfField: true,
	reflectionSize: 256,
	mirrorSize: 1024,
	smokeSteps: 26,
}

const LOW: Quality = {
	name: 'low',
	maxPixelRatio: 1.25,
	antialiasSamples: 0,
	textureSize: 512,
	shadowSize: 1024,
	waveSize: 160,
	fluidSize: 112,
	fluidIterations: 9,
	patronusParticles: 6000,
	occlusionSamples: 7,
	depthOfField: false,
	reflectionSize: 128,
	mirrorSize: 384,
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
