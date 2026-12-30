attribute float seed;
varying vec2 vUv;
varying float vS;
varying float vOn;
uniform float time, flame, scale, levitating;
attribute float order;
void main() {
	vUv = uv;
	vS = seed;
	vOn = smoothstep(order, order + .12, flame);
	float boost = 1. + max(flame - 1., 0.) * 1.5;
	vec4 c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
	c.y += levitation(instanceMatrix, 1.) * levitating;
	vec3 right =
	    normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
	float s = scale * vOn * boost;
	float y = position.y + .32;
	c.xyz += right * position.x * s + vec3(0., 1., 0.) * y * s;
	c.x += sin(time * 5. + seed * 50.) * .012 * y * boost;
	gl_Position = projectionMatrix * viewMatrix * c;
}
