// Roble viejo: tablas con vetas largas, nudos y juntas finas.
vec4 surf(vec2 uv) {
	float plank = floor(uv.x * 5.);
	float f = fract(uv.x * 5.);
	float r = hash11(plank + 2.);
	vec2 knotAt = vec2(plank * .2 + .1, fract(r * 7.3));
	vec2 toKnot = (uv - knotAt) * vec2(9., 5.);
	toKnot.y -= 5. * floor(toKnot.y / 5. + .5);
	float knot = exp(-dot(toKnot, toKnot) * 5.) * step(.45, r);
	float bend = pfbm(vec2(uv.x, uv.y + r), 3.) * .07 + knot * .05;
	float rings =
	    pn(vec2((uv.x + bend) * 60., uv.y * 3. + r * 9.), vec2(60., 3.));
	float pores = pn(vec2(uv.x * 260., uv.y * 12.), vec2(260., 12.));
	float gap = smoothstep(.0, .035, min(f, 1. - f));
	float worn = pfbm(uv + r, 5.);
	vec3 c = mix(vec3(.034, .018, .010), vec3(.150, .083, .043),
	             clamp(rings * .55 + r * .25 + worn * .25, 0., 1.));
	c *= .72 + .5 * pores;
	c = mix(c, vec3(.018, .010, .006), knot * .8);
	float h = gap * (.66 + .16 * rings + .12 * pores + .08 * worn);
	return vec4(c * mix(.3, 1., gap), h);
}
