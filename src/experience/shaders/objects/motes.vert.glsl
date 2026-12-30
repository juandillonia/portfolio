attribute float seed;
uniform float time, size, pointScale;
varying float vA;
void main() {
	vec3 p = position;
	p += vec3(sin(time * .13 + seed * 50.), sin(time * .1 + seed * 90.),
	          cos(time * .12 + seed * 70.)) *
	     .6;
	vec4 mv = modelViewMatrix * vec4(p, 1.);
	vA = .35 + .65 * sin(time * (.4 + seed) + seed * 60.);
	gl_PointSize = min(size * (1. + seed) * 6. / -mv.z, 26.) * pointScale;
	gl_Position = projectionMatrix * mv;
}
