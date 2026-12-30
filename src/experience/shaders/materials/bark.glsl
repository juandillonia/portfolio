vec4 surf(vec2 uv) {
	float w = pfbm(uv, 4.);
	float r =
	    abs(pn(vec2(uv.x * 26. + w * 6., uv.y * 5.), vec2(26., 5.)) - .5) * 2.;
	float f = pfbm(uv, 40.);
	vec3 c = mix(vec3(.018, .016, .014), vec3(.10, .09, .078), r * .8 + f * .2);
	c = mix(c, vec3(.05, .075, .045),
	        .5 * smoothstep(.52, .72, pfbm(uv + .5, 5.)));
	return vec4(c, r * .75 + f * .25);
}
