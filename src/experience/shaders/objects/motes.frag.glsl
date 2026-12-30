uniform vec3 color;
uniform float glow, light;
varying float vA;
void main() {
	float d = length(gl_PointCoord - .5) * 2.;
	gl_FragColor = vec4(color * pow(max(1. - d, 0.), 2.) * max(vA, 0.) * glow *
	                        (.25 + .75 * light),
	                    1.);
}
