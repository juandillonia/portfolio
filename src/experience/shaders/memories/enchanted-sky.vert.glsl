varying vec3 vWorld;
void main() {
	vec4 w = modelMatrix * vec4(position, 1.);
	vWorld = w.xyz;
	gl_Position = projectionMatrix * viewMatrix * w;
}
