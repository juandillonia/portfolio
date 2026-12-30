varying vec2 vUv;
uniform sampler2D heightMap;
void main() {
	// La textura es sRGB: la placa hace sola la conversión al guardar.
	gl_FragColor = vec4(texture2D(heightMap, vUv).rgb, 1.);
}
