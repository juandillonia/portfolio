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
