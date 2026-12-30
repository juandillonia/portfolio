// Espejo que no refleja: adentro gira la misma plata que en el pensadero.
varying vec2 vUv;
uniform float time, light, reveal;
// Punto tocado con la varita (xy) y fuerza de la onda (z).
uniform vec3 ripple;
// La foto y cuánto se formó en la plata (0 a 1).
uniform sampler2D portrait;
uniform float face;
void main() {
	vec2 p = (vUv - .5) * vec2(1., 1.9);
	vec2 away = (vUv - ripple.xy) * vec2(1., 1.9);
	float reach = length(away);
	float wave = sin(reach * 46. - time * 11.) * exp(-reach * 5.) * ripple.z;
	p += normalize(away + 1e-4) * wave * .07;
	float r = length(p);
	float a =
	    atan(p.y, p.x) + 1.4 * exp(-r * 2.2) * sin(time * .13) + time * .035;
	vec2 q = vec2(cos(a), sin(a)) * r;
	float n = fbm(q * 3.2 + fbm(q * 2.6 + time * .06) * 1.7);
	float strand = pow(max(1. - abs(n * 2. - 1.02), 0.), 9.);
	vec3 color = mix(vec3(.006, .012, .024), vec3(.10, .16, .23), n * n);
	color += vec3(.6, .76, .95) * strand * (.32 - .16 * reveal);
	color += vec3(.35, .5, .8) * exp(-r * 3.2) * .20;
	color += vec3(.45, .7, 1.) * max(wave, 0.) * .5;

	// El rostro se arma de a jirones y se deshace en los bordes.
	vec2 at = p / 1.04 + .5;
	float shape = smoothstep(.52, .30, length((at - .5) * vec2(1.05, 1.)));
	float formed = smoothstep(0., .35, face * 1.4 - fbm(p * 5. + time * .05));
	vec3 photo = texture2D(portrait, at).rgb;
	float gray = dot(photo, vec3(.3, .59, .11));
	photo = mix(vec3(gray) * vec3(.86, .97, 1.1), photo, .62) * .85;
	photo += vec3(.5, .7, .95) * strand * .10;
	color = mix(color, photo, shape * formed);
	color *= 1. - .6 * smoothstep(.45, .95, r);
	gl_FragColor = vec4(color * (.35 + .65 * light), 1.);
}
