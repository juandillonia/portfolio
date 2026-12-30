attribute float seed;
uniform float time, reveal, pointScale;
varying float vGlow;
void main() {
	float born = smoothstep(seed * .7, seed * .7 + .3, reveal);
	vGlow = born * (.65 + .35 * sin(time * 2. + seed * 80.));
	vec4 mv = modelViewMatrix * vec4(position, 1.);
	gl_PointSize = min(150. * born / -mv.z, 80.) * pointScale;
	gl_Position = projectionMatrix * mv;
}
