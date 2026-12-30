varying vec2 vP;
uniform float aspect;
void main() {
	vP = position.xy;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
