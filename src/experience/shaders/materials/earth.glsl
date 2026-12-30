vec4 surf(vec2 uv) {
	float n = pfbm(uv, 6.), f = pfbm(uv + .4, 60.),
	      l = smoothstep(.55, .7, pfbm(uv + .8, 34.));
	vec3 c =
	    mix(vec3(.022, .024, .018), vec3(.075, .07, .045), n) * (.6 + .8 * f);
	c = mix(c, vec3(.12, .075, .035), l * .4);
	return vec4(c, n * .4 + f * .4 + l * .2);
}
