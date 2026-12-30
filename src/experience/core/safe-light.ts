import { ShaderChunk } from 'three'

/**
 * Tope de luz para todos los materiales. En los bordes de una malla la placa
 * de video puede dar un resultado imposible o un destello de un solo punto;
 * sin este freno se verían como puntos negros o blancos que titilan.
 */
const MAX_LIGHT = '20.0'

ShaderChunk.opaque_fragment = `
	if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) {
		outgoingLight = vec3(0.0);
	}
	outgoingLight = min(max(outgoingLight, vec3(0.0)), vec3(${MAX_LIGHT}));
	${ShaderChunk.opaque_fragment}`

/**
 * Una luz apagada, lejana o que da de atrás no suma nada: three.js igual hace
 * toda la cuenta. Con esta pregunta se saltea, y la imagen es la misma.
 */
const REACHES =
	'directLight.visible && dot(geometryNormal, directLight.direction) > 0.0'

ShaderChunk.lights_fragment_begin = ShaderChunk.lights_fragment_begin
	.replaceAll(
		'directLight.visible && receiveShadow',
		`${REACHES} && receiveShadow`,
	)
	.replaceAll(
		'RE_Direct( directLight,',
		`if (${REACHES}) RE_Direct( directLight,`,
	)
