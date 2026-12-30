// Roca suelta: vetas, grietas finas y musgo en las partes altas.
vec4 surf(vec2 uv) {
	float n = pfbm(uv, 4.), fine = pfbm(uv + .3, 40.);
	float vein = abs(pfbm(uv + n * .15, 7.) - .5) * 2.;
	float crack = smoothstep(.0, .05, abs(pfbm(uv + .6, 5.) - .5));
	vec3 c = mix(vec3(.055, .058, .062), vec3(.17, .165, .155), n) *
	         (.7 + .6 * fine);
	float moss = smoothstep(.5, .66, pfbm(uv + .8, 6.));
	c = mix(c, vec3(.045, .065, .022) * (.6 + fine), moss * .8);
	c *= mix(.45, 1., crack);
	return vec4(c, (.4 * n + .3 * fine + .15 * vein) * mix(.7, 1., crack) +
	                   moss * fine * .2);
}
