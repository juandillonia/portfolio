varying vec2 vUv;
varying vec3 vW;
void main() {
	vUv = uv;
	vec4 w = modelMatrix * vec4(position, 1.);
	vW = w.xyz;
	gl_Position = projectionMatrix * viewMatrix * w;
}
