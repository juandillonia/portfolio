varying vec2 vUv;
uniform sampler2D heightMap;
void main() {
	// Se guarda en sRGB para no perder detalle en los tonos oscuros.
	vec3 color = texture2D(heightMap, vUv).rgb;
	vec3 dark = color * 12.92;
	vec3 bright = 1.055 * pow(color, vec3(1. / 2.4)) - .055;
	gl_FragColor = vec4(mix(dark, bright, step(.0031308, color)), 1.);
}
