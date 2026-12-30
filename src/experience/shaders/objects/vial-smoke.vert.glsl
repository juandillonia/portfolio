varying vec3 vLocal, vNormalW, vWorld;
void main() {
	vLocal = position;
	vNormalW = mat3(modelMatrix) * normal;
	vec4 world = modelMatrix * vec4(position, 1.);
	vWorld = world.xyz;
	gl_Position = projectionMatrix * viewMatrix * world;
}
