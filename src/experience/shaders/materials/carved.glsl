vec4 surf(vec2 uv) {
	float n = pfbm(uv, 4.), m = pfbm(uv + .3, 18.), f = pfbm(uv, 70.);
	float pit = smoothstep(.6, .78, pfbm(uv + .6, 30.));
	vec3 c =
	    mix(vec3(.10, .098, .10), vec3(.27, .255, .235), n * .8 + m * .25) *
	    (.75 + .5 * f) * (1. - .4 * pit);
	return vec4(c, .5 * m + .3 * n + .2 * f - .25 * pit);
}
