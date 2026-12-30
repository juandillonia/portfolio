/** Ajustes que dependen de la potencia del dispositivo. */
export interface Quality {
	name: 'high' | 'medium' | 'low'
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
	maxPixelRatio: 1.5,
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

/** Computadora con la placa integrada en el procesador. */
const MEDIUM: Quality = {
	...HIGH,
	name: 'medium',
	maxPixelRatio: 1,
	antialiasSamples: 2,
	shadowSize: 1024,
	waveSize: 160,
	fluidSize: 128,
	fluidIterations: 9,
	patronusParticles: 9000,
	occlusionSamples: 8,
	depthOfField: false,
	reflectionSize: 128,
	mirrorSize: 512,
	smokeSteps: 16,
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

const FORCED: Record<string, Quality> = {
	alta: HIGH,
	media: MEDIUM,
	baja: LOW,
}
/** Placas de video que pueden con todo. */
const STRONG_GPU = /nvidia|geforce|quadro|radeon (rx|pro)|arc|apple m\d/i

/**
 * Se puede forzar con `?calidad=alta`, `media` o `baja` en la URL. Es el
 * punto de partida: si va lento, la imagen se simplifica sola.
 */
export function detectQuality(gpuName: string): Quality {
	const forced = new URLSearchParams(location.search).get('calidad')
	if (forced && FORCED[forced]) return FORCED[forced]

	const isTouch = matchMedia('(pointer: coarse)').matches
	const fewCores = (navigator.hardwareConcurrency ?? 8) <= 4
	if (isTouch || fewCores) return LOW
	return STRONG_GPU.test(gpuName) ? HIGH : MEDIUM
}
