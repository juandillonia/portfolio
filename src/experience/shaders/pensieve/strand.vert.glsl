uniform vec3 a, b;
uniform float time, head, tail;
varying float vT;
varying vec3 vN, vV;
void main() {
	float t = .5 - position.y;
	vT = t;
	float s = mix(tail, head, t);
	vec3 c = mix(a, b,
	             vec3(1. - pow(1. - s, 2.), s * s * .75 + s * .25,
	                  1. - pow(1. - s, 2.)));
	float w = .055 * sin(3.1416 * s);
	c.x += w * (sin(s * 9. - time * 4.) + .5 * sin(s * 21. - time * 7.));
	c.z += w * (cos(s * 8. - time * 3.5) + .5 * cos(s * 19. - time * 6.));
	float rad = (.007 + .016 * (.5 + .5 * sin(s * 26. - time * 9.))) *
	            smoothstep(0., .05, t) * smoothstep(1., .93, t) *
	            (head > tail + .001 ? 1. : 0.);
	vec3 p = c + vec3(position.x, 0., position.z) * rad;
	vN = normalize(vec3(position.x, 0., position.z));
	vec4 mv = viewMatrix * vec4(p, 1.);
	vV = normalize(cameraPosition - p);
	gl_Position = projectionMatrix * mv;
}
