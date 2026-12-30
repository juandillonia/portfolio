varying vec2 vUv;
uniform float time, power, light;
uniform vec3 color;
void main() {
	float e = smoothstep(0., .35, vUv.x) * smoothstep(1., .65, vUv.x);
	float n = fbm(vec2(vUv.x * 5. + time * .03, vUv.y * 1.5 - time * .02));
	gl_FragColor = vec4(color * e * pow(max(vUv.y, 0.), 1.4) * (.35 + n) *
	                        power * (.4 + .6 * light),
	                    1.);
}
