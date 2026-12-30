// Lo que hay en el frasco: líquido con hebras de recuerdo, burbujas y una
// superficie que se mantiene horizontal aunque el frasco se incline.
varying vec3 vNormalW, vWorld, vLocal;
uniform vec3 color;
uniform vec3 center;
uniform vec2 slosh;
uniform float level, glow, seed, time, bubbles;

float threads(vec3 p) {
	float a = time * .5 + p.y * 7. + seed;
	p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
	float n =
	    fbm3(p * vec3(17., 9., 17.) + seed * 13. - vec3(0., time * .3, 0.));
	return pow(max(1. - abs(n * 2. - 1.02), 0.), 10.);
}

void main() {
	vec3 fromCenter = vWorld - center;
	float surface = level + dot(fromCenter.xz, slosh);
	if (fromCenter.y > surface)
		discard;
	vec3 view = normalize(cameraPosition - vWorld);
	float below = surface - fromCenter.y;
	vec3 silver = vec3(.80, .92, 1.);

	if (!gl_FrontFacing) {
		// Por atrás de la boca del líquido se ve la superficie.
		float shine = .30 + .25 * vnoise(vWorld.xz * 60. + time);
		gl_FragColor = vec4(mix(color, silver, .35) * shine * glow, 1.);
		return;
	}
	vec3 n = normalize(vNormalW);
	float facing = clamp(dot(n, view), 0., 1.);
	// Se avanza hacia adentro juntando hebras: eso le da volumen.
	vec3 ray = normalize(refract(-view, n, .75)) * .028;
	float strands = 0., pearls = 0.;
	for (int i = 0; i < 4; i++) {
		vec3 p = vLocal + ray * (float(i) + .5);
		strands += threads(p) * (1. - float(i) * .18);
	}
	vec2 cell = vec2(atan(vLocal.z, vLocal.x) * 5., vLocal.y * 34. - time * .9);
	vec2 inside = fract(cell) - .5;
	float pick = hash21(floor(cell) + seed);
	pearls = smoothstep(.20, .06, length(inside)) * step(.80, pick) * bubbles;

	// La luz que cruza el líquido vuelve más saturada y más oscura.
	vec3 deep = color * color * 1.3;
	float up = smoothstep(.30, .0, below);
	vec3 body = deep * (.10 + .42 * pow(facing, 1.6)) * (.55 + .75 * up);
	vec3 light =
	    body + color * strands * .42 + silver * strands * strands * .07;
	light += silver * pearls * .5;
	// Línea brillante donde el líquido toca el vidrio.
	light += mix(color, silver, .5) * smoothstep(.011, .0, below) * .9;
	gl_FragColor = vec4(light * glow, 1.);
}
