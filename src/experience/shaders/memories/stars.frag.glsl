varying float vGlow;
void main() {
	vec2 p = gl_PointCoord - .5;
	float d = length(p) * 2.;
	float core = smoothstep(.16, .0, d) * 2.2;
	float halo = pow(max(1. - d, 0.), 3.) * .5;
	float rays = smoothstep(.03, .0, min(abs(p.x), abs(p.y))) *
	             pow(max(1. - d, 0.), 2.) * .8;
	gl_FragColor = vec4(vec3(.8, .9, 1.) * (core + halo + rays) * vGlow, 1.);
}
