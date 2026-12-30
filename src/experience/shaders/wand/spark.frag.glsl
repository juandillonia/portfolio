varying float vLife;
void main() {
	float far = length(gl_PointCoord - .5) * 2.;
	float glow = 1. - smoothstep(.35, 1., far);
	gl_FragColor = vec4(vec3(.59, .78, 1.) * glow * vLife, 1.);
}
