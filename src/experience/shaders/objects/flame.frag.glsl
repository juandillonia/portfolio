varying vec2 vUv;
varying float vS, vOn;
uniform float time;
void main() {
	vec2 p = vUv * 2. - 1.;
	p.y = p.y * .5 + .5;
	float n = vnoise(vec2(p.x * 3., p.y * 4. - time * 4.) + vS * 90.) - .5;
	p.x += n * .30 * p.y;
	float w = .30 * pow(max(p.y + .02, 0.), .45) * (1. - p.y) * 1.75;
	float d = abs(p.x) / max(w, .001);
	float body = smoothstep(1., .25, d) * smoothstep(0., .08, p.y);
	float core = smoothstep(.65, 0., d) * smoothstep(.75, .1, p.y);
	vec3 c = mix(vec3(1., .30, .05), vec3(1., .80, .42), core) * body * 2.6;
	c += vec3(.08, .18, .7) * body * smoothstep(.22, 0., p.y);
	float halo = exp(-dot(vec2(p.x, p.y - .42) * vec2(1.6, 1.9),
	                      vec2(p.x, p.y - .42) * vec2(1.6, 1.9)) *
	                 3.2);
	c += vec3(1., .45, .14) * halo * .13;
	gl_FragColor = vec4(c * vOn, 1.);
}
