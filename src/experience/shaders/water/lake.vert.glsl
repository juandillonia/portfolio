varying vec3 vWorld;
varying vec4 vMirror;
uniform mat4 textureMatrix;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.);
	vWorld = world.xyz;
	vMirror = textureMatrix * vec4(position, 1.);
	gl_Position = projectionMatrix * viewMatrix * world;
}
