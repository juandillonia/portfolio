// Humo de los bordes de un recuerdo. Es suave: se calcula en chico.
varying vec2 vUv;
uniform float time, aspect;
void main() {
	vec2 p = (vUv - .5) * vec2(aspect, 1.);
	float mist = fbm(p * 2.2 + vec2(time * .05, -time * .07));
	float curl = fbm(p * 3.1 + 2.4 * mist + vec2(-time * .04, time * .06));
	float other = fbm(p * 2.2 + 9. - time * .06);
	gl_FragColor = vec4(mist, curl, other, 1.);
}
