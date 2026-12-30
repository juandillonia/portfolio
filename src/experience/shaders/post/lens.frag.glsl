// Lente: aplica la sombra de contacto y desenfoca lo que está fuera de foco.
varying vec2 vUv;
uniform sampler2D tScene, tShade;
uniform vec2 texel;
uniform float focus, aperture, aspect;
// 1 = con sombra de contacto, 0 = sin ella (equipos lentos).
uniform float shading;

// Promedia la sombra solo entre puntos a una distancia parecida.
float softShade(vec2 uv, float depth) {
	float total = 0., weight = 0.;
	for (int x = -2; x <= 1; x++) {
		for (int y = -2; y <= 1; y++) {
			vec2 at = uv + (vec2(x, y) + .5) * texel * 2.;
			vec2 shade = texture2D(tShade, at).rg;
			float w = exp(-abs(shade.g - depth) * 6. / max(depth, .2));
			total += shade.r * w;
			weight += w;
		}
	}
	return total / max(weight, 1e-4);
}

float blurAt(float depth) {
	return min(abs(1. / focus - 1. / max(depth, .1)) * aperture, .012);
}

// Un punto roto (una cuenta imposible) se reemplaza por su vecino, para que
// el desenfoque y el resplandor no lo agranden. También frena los destellos.
vec3 filmAt(vec2 uv) {
	vec3 color = texture2D(tScene, uv).rgb;
	if (any(isnan(color)) || any(isinf(color))) {
		color = texture2D(tScene, uv + vec2(0., 2.) * texel).rgb;
	}
	return min(max(color, vec3(0.)), vec3(24.));
}

// Un giro distinto por píxel: sin él, cada brillo desenfocado se rompe en
// una rueda de puntitos.
float turnAt(vec2 pixel) {
	return 6.283 * fract(52.98 * fract(dot(pixel, vec2(.0671, .00584))));
}

// Los brillos pesan menos en el promedio, para que no salpiquen.
float calm(vec3 color) {
	return 1. / (1. + max(color.r, max(color.g, color.b)));
}

vec3 developed(vec2 uv, float depth) {
	vec3 color = filmAt(uv);
	if (shading < .5)
		return color;
	float light = dot(color, vec3(.3, .59, .11));
	// Las llamas y la magia no se oscurecen.
	float shade = mix(softShade(uv, depth), 1., smoothstep(.7, 1.8, light));
	// La sombra tira a frío, como en la película.
	return color * mix(vec3(.10, .12, .15), vec3(1.), shade);
}

void main() {
	float depth = texture2D(tShade, vUv).g;
	vec3 color = developed(vUv, depth);
#ifdef DEPTH_OF_FIELD
	float radius = aperture > 0. ? blurAt(depth) : 0.;
	if (radius > .0006) {
		float weight = calm(color);
		float turn = turnAt(gl_FragCoord.xy);
		color *= weight;
		for (int i = 1; i <= 24; i++) {
			float step = sqrt((float(i) - .5) / 24.);
			float angle = float(i) * 2.4 + turn;
			vec2 offset = vec2(cos(angle) / aspect, sin(angle)) * step * radius;
			float there = texture2D(tShade, vUv + offset).g;
			// Lo que está en foco no mancha lo borroso de atrás.
			float w = there < depth - .3 ? blurAt(there) / radius : 1.;
			vec3 sampled = min(filmAt(vUv + offset), 6.);
			w *= calm(sampled);
			color += sampled * w;
			weight += w;
		}
		color /= weight;
	}
#endif
	gl_FragColor = vec4(color, 1.);
}
