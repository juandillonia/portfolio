// Agua del pensadero: ondas simuladas, reflejo de la sala, recuerdos de
// plata suspendidos a distinta profundidad y el fondo tallado del cuenco.
varying vec2 vUv;
varying vec3 vWorld;
uniform sampler2D dye, vel, mem, waves, runes;
uniform samplerCube surroundings;
uniform float time, memMix, power;
uniform vec2 wavePx;

vec3 surfaceNormal(vec2 uv) {
	float left = texture2D(waves, uv - vec2(wavePx.x, 0.)).r;
	float right = texture2D(waves, uv + vec2(wavePx.x, 0.)).r;
	float down = texture2D(waves, uv - vec2(0., wavePx.y)).r;
	float up = texture2D(waves, uv + vec2(0., wavePx.y)).r;
	// Respiración lenta: el líquido nunca está del todo quieto.
	vec2 calm = vec2(vnoise(uv * 7. + time * .23), vnoise(uv * 7. - time * .2));
	vec2 fine =
	    vec2(vnoise(uv * 19. - time * .5), vnoise(uv * 19. + time * .46));
	vec2 tilt = vec2(left - right, down - up) * 2.6;
	tilt += (calm - .5) * .09 + (fine - .5) * .035;
	return normalize(vec3(tilt.x, 1., -tilt.y));
}

// Hebras de recuerdo: humo de plata estirado por la corriente.
float wisps(vec2 uv, float layer) {
	vec2 flow = texture2D(vel, uv).xy;
	float phase = fract(time * .22 + layer * .37);
	float other = fract(phase + .5);
	vec2 a = (uv - flow * (phase - .5)) * (4.5 + layer * 1.7) + layer * 9.;
	vec2 b = (uv - flow * (other - .5)) * (4.5 + layer * 1.7) + layer * 9.;
	float n = mix(fbm(a + phase * .2), fbm(b + other * .2),
	              abs(phase * 2. - 1.));
	return pow(1. - abs(n * 2. - 1.02), 9.);
}

void main() {
	vec3 n = surfaceNormal(vUv);
	vec3 view = normalize(cameraPosition - vWorld);
	vec3 inside = refract(-view, n, .75);
	vec2 drift = vec2(inside.x, -inside.z) / max(-inside.y, .3);
	float r = length(vUv - .5) * 2.;

	// Fondo: piedra oscura con un anillo de runas, visto a través del agua.
	float depth = .16 * (1. - r * r) + .02;
	vec2 deep = vUv + drift * depth * .55;
	float deepR = length(deep - .5) * 2.;
	float around = atan(deep.y - .5, deep.x - .5) / 6.2832 + .5;
	float ring = smoothstep(.60, .63, deepR) * smoothstep(.80, .77, deepR);
	float carved =
	    texture2D(runes, vec2(around * 2., (deepR - .6) / .2)).r * ring;
	float caustic = pow(1. - abs(vnoise(deep * 13. + n.xz * 3. + time * .3) *
	                                 2. - 1.), 6.);
	vec3 bed = vec3(.020, .030, .038) * (.5 + fbm(deep * 14.)) +
	           vec3(.10, .17, .22) * caustic * .35 +
	           vec3(.35, .62, .85) * carved * (.7 + .3 * sin(time * .8));
	vec3 color = bed * exp(-vec3(5.5, 3.2, 2.4) * depth * 3.);

	// Plata en tres capas: con el paralaje se siente la profundidad.
	vec3 silver = vec3(.60, .80, .98);
	float veil = 0.;
	for (int i = 0; i < 3; i++) {
		float layer = float(i);
		vec2 at = vUv + drift * depth * (.42 - layer * .19);
		float amount = min(texture2D(dye, at).r, 1.5);
		veil += wisps(at, layer) * (.10 + amount) * (.32 + layer * .24);
	}
	color += silver * veil * .85;
	vec4 d = texture2D(dye, vUv + drift * depth * .12);
	color += silver * d.b * .09;

	// Tinta: los tentáculos negros abren una ventana al recuerdo.
	float ink = smoothstep(.05, .42, d.g);
	vec3 memory = texture2D(mem, vUv + n.xz * .05).rgb;
	memory = mix(vec3(dot(memory, vec3(.3, .6, .1))), memory, .5) *
	         vec3(.8, 1.02, 1.1);
	float window = smoothstep(.35, 1.05, d.g + memMix * .5) * memMix *
	               smoothstep(1., .55, r);
	color = mix(color, vec3(.001, .003, .005) + silver * veil * .05, ink * .96);
	color = mix(color, memory * 1.2, window);

	// Reflejo de las velas y el ventanal, más fuerte al mirar de costado.
	vec3 bounce = reflect(-view, n);
	bounce.y = abs(bounce.y);
	float fresnel = .03 + .97 * pow(1. - max(dot(n, view), 0.), 5.);
	vec3 room = min(textureCube(surroundings, bounce).rgb, 9.);
	color = mix(color, room, fresnel * (1. - window * .7));

	// Menisco: el agua trepa apenas por el borde y brilla.
	color += silver * smoothstep(.972, .995, r) * .10;
	gl_FragColor = vec4(color * power, 1.);
}
