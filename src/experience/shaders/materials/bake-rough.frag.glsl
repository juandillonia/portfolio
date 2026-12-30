varying vec2 vUv;
uniform sampler2D heightMap;
uniform vec2 range;
void main() {
	float height = texture2D(heightMap, vUv).a;
	// three.js lee la rugosidad del canal verde.
	gl_FragColor = vec4(1., mix(range.x, range.y, height), 0., 1.);
}
