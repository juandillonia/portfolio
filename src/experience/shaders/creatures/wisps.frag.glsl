varying float vAge, vSeed;
uniform float presence;
uniform vec3 color;

void main() {
	float d = length(gl_PointCoord - .5) * 2.;
	float soft = pow(max(1. - d, 0.), 1.8);
	vec3 tint = mix(vec3(.85, .95, 1.), color, smoothstep(0., .5, vAge));
	float fade = pow(max(1. - vAge, 0.), 2.) * (.35 + .65 * vSeed);
	gl_FragColor = vec4(tint * soft * fade * presence * .30, 1.);
}
