vec4 surf(vec2 uv) {
	vec2 w = (vec2(pfbm(uv, 5.), pfbm(uv + .4, 5.)) - .5) * .012;
	vec2 p = (uv + w) * 3.;
	p.x += .5 * mod(floor(p.y), 2.);
	vec2 id = vec2(mod(floor(p.x), 3.), mod(floor(p.y), 3.));
	vec2 f = fract(p);
	float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
	float joint = smoothstep(.006, .03, e);
	float rnd = hash21(id + 9.);
	float n = pfbm(uv + rnd, 7.), fine = pfbm(uv, 64.);
	float crack = smoothstep(.0, .02, abs(pfbm(uv + rnd * 2., 5.) - .5) + .004);
	vec3 c =
	    mix(vec3(.075, .072, .076), vec3(.2, .188, .175), n * .7 + rnd * .35) *
	    (.8 + .4 * fine);
	c *= mix(.3, 1., joint) * mix(.65, 1., crack);
	return vec4(c, joint * (.72 + .1 * rnd + .12 * n + .05 * fine) *
	                   mix(.9, 1., crack));
}
