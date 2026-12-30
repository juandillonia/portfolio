varying vec2 vUv;
varying vec3 vWorld;
uniform sampler2D waves;
void main() {
	vUv = uv;
	vec4 world = modelMatrix * vec4(position, 1.);
	world.y += texture2D(waves, uv).r * .055;
	vWorld = world.xyz;
	gl_Position = projectionMatrix * viewMatrix * world;
}
