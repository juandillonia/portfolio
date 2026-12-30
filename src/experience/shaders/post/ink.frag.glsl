// Mundo de tinta por el que se cae al entrar a un recuerdo. Es lo más caro
// de calcular del sitio, así que se dibuja en chico y después se agranda.
varying vec2 vUv;
uniform float time, aspect, fall;

// Densidad de la tinta en un punto del espacio: humo plegado sobre sí mismo.
float smoke(vec3 p) {
	vec3 q = p + 1.6 * vec3(fbm3(p * .7 + 3.1), fbm3(p * .7 + 7.7), 0.);
	return fbm3(q * 1.15);
}

// Caída libre por el recuerdo: se marcha hacia adelante juntando humo.
vec3 inkWorld(vec2 p) {
	vec3 dir = normalize(vec3(p, 1.25));
	float spin = fall * .22;
	mat2 turn = mat2(cos(spin), -sin(spin), sin(spin), cos(spin));
	dir.xy = turn * dir.xy;
	vec3 color = vec3(0.);
	float clear = 1.;
	// Ruido parejo entre vecinos: al agrandar la imagen no deja grano.
	float jitter =
	    fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
	for (int i = 0; i < SMOKE_STEPS; i++) {
		float depth =
		    .35 + (float(i) + jitter * .5) * (6.5 / float(SMOKE_STEPS));
		vec3 at = dir * depth;
		float around = length(at.xy);
		vec3 s = vec3(at.xy * 1.1, at.z * .55 + fall * 1.6);
		float d = smoke(s);
		float density =
		    smoothstep(.44, .74, d + .16 * smoothstep(.2, 2.2, around) - .06);
		// Filamentos de plata en los pliegues del humo.
		float thread = pow(max(1. - abs(d * 2. - 1.02), 0.), 30.) *
		               smoothstep(.1, .8, around);
		float below = exp(-around * 1.1);
		vec3 lit =
		    mix(vec3(.002, .006, .009), vec3(.028, .062, .075), below * .9);
		lit += vec3(.55, .78, .95) * thread * .55;
		float a = density * 11. / float(SMOKE_STEPS);
		color += clear * lit * min(a + thread * .22, 1.);
		clear *= 1. - min(a, 1.);
	}
	color += clear * vec3(.07, .15, .19) * exp(-length(p) * 3.);
	return color * .62;
}

void main() {
	vec2 p = (vUv - .5) * vec2(aspect, 1.);
	float reach = fbm(p * 3. + vec2(0., time * .15) + fbm(p * 5. - time * .1));
	gl_FragColor = vec4(inkWorld(p), reach);
}
