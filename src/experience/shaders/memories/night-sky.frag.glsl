varying vec3 vWorld;
uniform float time, light;

// Perfil de una cadena de montañas en cada dirección del horizonte.
float ridge(float around, float seed) {
	float n = fbm(vec2(around * 3.4 + seed, seed));
	float peaks = 1. - abs(vnoise(vec2(around * 9. + seed * 3., 1.)) * 2. - 1.);
	return n * .7 + peaks * .2 + vnoise(vec2(around * 60., seed)) * .012;
}

void main() {
	vec3 dir = normalize(vWorld - cameraPosition);
	float up = max(dir.y, 0.);
	vec3 color = mix(vec3(.022, .042, .075), vec3(.004, .008, .022),
	                 smoothstep(0., .55, up));
	vec2 p = dir.xz / (dir.y + .35);
	vec2 cell = floor(p * 70.);
	float pick = hash21(cell);
	color +=
	    step(.965, pick) * smoothstep(.3, 0., length(fract(p * 70.) - .5)) *
	    (.5 + .5 * sin(time * 2. + pick * 300.)) * .9 * smoothstep(.02, .2, up);
	vec3 moon = normalize(vec3(.12, .30, -1.));
	float d = distance(dir, moon);
	color += vec3(1.7, 1.75, 1.8) * smoothstep(.062, .058, d) *
	         (.5 + .7 * fbm((dir.xy - moon.xy) * 45.));
	color += vec3(.3, .45, .7) * (.006 / (d * d + .012));
	float cl =
	    smoothstep(.5, .85, fbm(vec2(dir.x * 3. + time * .012, dir.y * 9.)));
	color = mix(color, vec3(.045, .07, .11) * (1. + .5 / (.3 + d)), cl * .6);
	// Tres cordones de montañas: cuanto más lejos, más los come la bruma.
	float around = atan(dir.x, -dir.z);
	float valley = 1. - .5 * exp(-pow((around - .12) * 4., 2.));
	float mist = fbm(vec2(around * 6. + time * .02, dir.y * 14.));
	for (int i = 0; i < 3; i++) {
		float layer = float(i);
		float top =
		    ridge(around, 3. + layer * 5.) * valley * (.30 - layer * .075) -
		    .015;
		float inside = smoothstep(top + .003, top - .003, dir.y);
		vec3 rock =
		    mix(vec3(.030, .050, .085), vec3(.008, .014, .024), layer * .5);
		float low = smoothstep(top, 0., dir.y);
		rock = mix(rock, vec3(.045, .072, .115), low * (.35 + mist * .5));
		color = mix(color, rock, inside);
	}
	gl_FragColor = vec4(color * (.3 + .7 * light), 1.);
}
