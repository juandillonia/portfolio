varying float vT;
varying vec3 vN, vV;
uniform float time;
void main() {
	float f = abs(dot(vN, vV));
	gl_FragColor =
	    vec4(vec3(.7, .88, 1.) *
	             (.35 + 1.9 * pow(f, 3.) + .5 * sin(vT * 40. - time * 8.) * f),
	         1.);
}
