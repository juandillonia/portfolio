// Espejo que no refleja: adentro gira la misma plata que en el pensadero.
varying vec2 vUv;
uniform float time, light, reveal;
void main() {
	vec2 p = (vUv - .5) * vec2(1., 1.9);
	float r = length(p);
	float a =
	    atan(p.y, p.x) + 1.4 * exp(-r * 2.2) * sin(time * .13) + time * .035;
	vec2 q = vec2(cos(a), sin(a)) * r;
	float n = fbm(q * 3.2 + fbm(q * 2.6 + time * .06) * 1.7);
	float strand = pow(1. - abs(n * 2. - 1.02), 9.);
	vec3 color = mix(vec3(.006, .012, .024), vec3(.10, .16, .23), n * n);
	color += vec3(.6, .76, .95) * strand * (.32 - .16 * reveal);
	color += vec3(.35, .5, .8) * exp(-r * 3.2) * .20;
	color *= 1. - .6 * smoothstep(.45, .95, r);
	gl_FragColor = vec4(color * (.35 + .65 * light), 1.);
}
