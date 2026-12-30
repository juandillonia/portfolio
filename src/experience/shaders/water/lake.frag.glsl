// Lago: el reflejo de la escena, quebrado por las olas y los anillos.
varying vec3 vWorld;
varying vec4 vMirror;
uniform sampler2D tDiffuse;
uniform float time, light;
uniform vec3 moon;
uniform vec3 rings[RINGS];

// Pendiente del agua: olas largas, viento fino y anillos de la varita.
vec2 slope(vec2 p, float near) {
	vec2 s = vec2(0.);
	s += vec2(.8, .6) * cos(dot(p, vec2(.8, .6)) * .9 + time * 1.1) * .035;
	s += vec2(-.5, .86) * cos(dot(p, vec2(-.5, .86)) * 1.7 - time * 1.4) * .03;
	s += vec2(.2, .98) * cos(dot(p, vec2(.2, .98)) * 3.1 + time * 1.9) * .022;
	vec2 gust = p * vec2(1.6, 2.6) + time * vec2(.35, .5);
	s += (vec2(vnoise(gust), vnoise(gust + 31.)) - .5) * .13;
	vec2 fine = p * vec2(5.5, 8.) - time * vec2(.7, .9);
	s += (vec2(vnoise(fine), vnoise(fine + 17.)) - .5) * .12 * near;
	for (int i = 0; i < RINGS; i++) {
		float age = time - rings[i].z;
		vec2 away = p - rings[i].xy;
		float d = length(away);
		float front = d - age * 1.15;
		float ring = sin(front * 9.) * exp(-front * front * 3.) *
		             exp(-age * .75) * step(age, 7.);
		s += away / max(d, .05) * ring * .42;
	}
	return s;
}

void main() {
	vec3 toEye = cameraPosition - vWorld;
	float distance = length(toEye);
	vec3 view = toEye / distance;
	float near = exp(-distance * .035);
	vec2 s = slope(vWorld.xz, near) * mix(.35, 1., near);
	vec3 n = normalize(vec3(-s.x, 1., -s.y));

	// La deformación crece hacia abajo, como en un reflejo real.
	vec2 mirror =
	    vMirror.xy / vMirror.w + s * vec2(.32, .55) * near + s * vec2(.05, .12);
	vec3 reflection = min(texture2D(tDiffuse, mirror).rgb, 6.);
	float fresnel = .04 + .96 * pow(1. - clamp(dot(n, view), 0., 1.), 4.);

	// El fondo se ve cerca de la orilla y se pierde en lo hondo.
	float depth = smoothstep(-3.4, -9., vWorld.z);
	vec3 deep = mix(vec3(.016, .030, .034), vec3(.002, .008, .013), depth);
	vec3 color = mix(deep * (.3 + .7 * light), reflection, fresnel);

	// Estela de la luna: miles de escamas que se prenden y se apagan.
	vec3 bounce = reflect(-view, normalize(vec3(n.x, n.y * .55, n.z)));
	float glint = pow(max(dot(bounce, moon), 0.), 420.) * 9. +
	              pow(max(dot(bounce, moon), 0.), 40.) * .22;
	color += vec3(.78, .88, 1.) * glint * light;

	float haze = smoothstep(18., 90., distance);
	color = mix(color, vec3(.022, .040, .070) * (.3 + .7 * light), haze * .5);
	float edge = smoothstep(-3.2, -6.4, vWorld.z);
	gl_FragColor = vec4(color, mix(.35, 1., edge));
}
