varying vec2 vUv;
void main() {
	vUv = uv;
	vec3 p = position;
	p.x *= 1. + (1. - uv.y) * .8;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
