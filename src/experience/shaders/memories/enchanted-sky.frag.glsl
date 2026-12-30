// Techo encantado: muestra el cielo de afuera, con nubes, luna y estrellas.
varying vec3 vWorld;
uniform float time, light;
void main() {
	vec3 dir = normalize(vWorld - cameraPosition);
	vec2 p = dir.xz / (abs(dir.y) + .18);
	float clouds = smoothstep(.40, .82,
	                          fbm(p * 1.5 + vec2(time * .018, time * .009) +
	                              .6 * fbm(p * 2.4 - time * .01)));
	vec2 cell = floor(p * 55.);
	float pick = hash21(cell);
	vec2 inside = fract(p * 55.) - .5 - (hash22(cell) - .5) * .6;
	float star = step(.93, pick) * smoothstep(.16, .0, length(inside)) *
	             (.55 + .45 * sin(time * 2.4 + pick * 400.));
	vec3 color = mix(vec3(.008, .016, .045), vec3(.03, .06, .13), fbm(p * .8));
	color += vec3(.8, .88, 1.) * star * 1.3 * (1. - clouds);
	vec2 moonAt = p - vec2(.35, -1.15);
	float r = length(moonAt);
	color += vec3(1.25, 1.3, 1.35) * smoothstep(.15, .14, r) *
	         (.55 + .7 * fbm(moonAt * 18.));
	color += vec3(.25, .38, .62) * .018 / (r * r + .04);
	color = mix(color, vec3(.06, .085, .14) * (1. + .9 / (1. + r * 2.)),
	            clouds * .72);
	gl_FragColor = vec4(color * (.3 + .7 * light), 1.);
}
