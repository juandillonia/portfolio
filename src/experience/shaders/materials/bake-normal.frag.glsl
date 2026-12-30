varying vec2 vUv;
uniform sampler2D heightMap;
uniform float texel, bump;
float h(vec2 offset) {
	return texture2D(heightMap, vUv + offset * texel).a;
}
void main() {
	float dx = h(vec2(-1., 0.)) - h(vec2(1., 0.));
	float dy = h(vec2(0., -1.)) - h(vec2(0., 1.));
	vec3 n = normalize(vec3(dx * bump, dy * bump, 1.));
	gl_FragColor = vec4(n * .5 + .5, 1.);
}
