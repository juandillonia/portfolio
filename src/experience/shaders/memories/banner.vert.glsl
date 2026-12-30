varying vec2 vUv;
varying float vFold;
uniform float time, seed;
void main() {
	vUv = uv;
	vec3 p = position;
	float loose = 1. - uv.y;
	float wave = sin(uv.x * 9. + time * .9 + seed) * .06 +
	             sin(uv.y * 5. - time * 1.2 + seed) * .07 * loose;
	p.z += wave * (.4 + loose);
	vFold = cos(uv.x * 9. + time * .9 + seed) * (.4 + loose);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
