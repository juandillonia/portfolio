vec4 surf(vec2 uv) {
	float pl = floor(uv.x * 5.);
	float f = fract(uv.x * 5.);
	float r = hash11(pl + 2.);
	float g = pn(vec2(uv.x * 70. + pfbm(uv + r, 4.) * 7., uv.y * 4. + r * 9.),
	             vec2(70., 4.));
	float fine = pn(vec2(uv.x * 220., uv.y * 10.), vec2(220., 10.));
	float gap = smoothstep(0., .03, min(f, 1. - f));
	vec3 c =
	    mix(vec3(.035, .017, .009), vec3(.135, .066, .031), g * .7 + r * .3) *
	    (.75 + .5 * fine);
	return vec4(c * mix(.25, 1., gap), gap * (.7 + .2 * g + .1 * fine));
}
