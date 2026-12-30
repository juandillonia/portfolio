varying vec3 vNormalW, vWorld, vLocal;
void main() {
	vLocal = position;
	vec4 world = modelMatrix * vec4(position, 1.);
	vWorld = world.xyz;
	vNormalW = normalize(mat3(modelMatrix) * normal);
	gl_Position = projectionMatrix * viewMatrix * world;
}
