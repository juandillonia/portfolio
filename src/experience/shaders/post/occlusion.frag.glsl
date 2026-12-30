// Sombra de contacto: oscurece rincones y apoyos mirando la profundidad.
varying vec2 vUv;
uniform sampler2D tDepth;
uniform mat4 inverseProjection;
uniform vec2 texel;
// Alcance de la sombra: en metros y en pantalla, a un metro de distancia.
uniform float reach, screenReach;

vec3 positionAt(vec2 uv) {
	float depth = texture2D(tDepth, uv).r;
	vec4 p = inverseProjection * vec4(vec3(uv, depth) * 2. - 1., 1.);
	return p.xyz / p.w;
}

// De los dos vecinos se usa el más cercano: así no se mezclan objetos.
vec3 slope(vec3 p, vec2 direction) {
	vec3 ahead = positionAt(vUv + direction) - p;
	vec3 behind = p - positionAt(vUv - direction);
	return abs(ahead.z) < abs(behind.z) ? ahead : behind;
}

void main() {
	if (texture2D(tDepth, vUv).r >= 1.) {
		gl_FragColor = vec4(1., 1000., 0., 1.);
		return;
	}
	vec3 p = positionAt(vUv);
	vec3 n = normalize(cross(slope(p, vec2(texel.x, 0.)),
	                         slope(p, vec2(0., texel.y))));
	float turn =
	    fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
	vec2 spread = vec2(texel.x / texel.y, 1.) * screenReach / -p.z;
	float limit = reach * reach;
	float shade = 0.;
	for (int i = 0; i < SAMPLES; i++) {
		float step = (float(i) + .5) / float(SAMPLES);
		float angle = float(i) * 2.4 + turn;
		vec2 offset = vec2(cos(angle), sin(angle)) * step * spread;
		vec3 v = positionAt(vUv + offset) - p;
		float d = dot(v, v);
		float near = max(1. - d / limit, 0.);
		shade += near * near * max(dot(v, n) - .012 - .002 * -p.z, 0.) /
		         sqrt(d + 1e-4);
	}
	float open = clamp(1. - shade * 2.6 / float(SAMPLES), 0., 1.);
	gl_FragColor = vec4(open, -p.z, 0., 1.);
}
