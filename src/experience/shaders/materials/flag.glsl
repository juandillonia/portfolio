// Piso de losas: juntas finas, bordes gastados y centro pulido de pisarlo.
vec4 surf(vec2 uv) {
	vec2 w = (vec2(pfbm(uv, 7.), pfbm(uv + .4, 7.)) - .5) * .008;
	vec2 p = (uv + w) * 3.;
	p.x += .5 * mod(floor(p.y), 2.);
	vec2 id = vec2(mod(floor(p.x), 3.), mod(floor(p.y), 3.));
	vec2 f = abs(fract(p) - .5);
	vec2 corner = max(f - .5 + .06, 0.);
	float edge = .06 - length(corner);
	float wear = (pfbm(uv + .15, 30.) - .5) * .03;
	float face = smoothstep(.004, .030, edge + wear);
	float rnd = hash21(id + 9.);
	float n = pfbm(uv + rnd, 5.), fine = pfbm(uv, 64.);
	float crack =
	    smoothstep(.0, .012, abs(pfbm(uv + rnd * 2., 4.) - .5) + .002);
	crack = mix(1., crack, step(.62, hash21(id + 31.)));
	vec3 c = mix(vec3(.088, .088, .094), vec3(.205, .190, .172),
	             clamp(n * .8 + (rnd - .5) * .6, 0., 1.)) *
	         (.76 + .48 * fine);
	c = mix(vec3(.050, .046, .042), c, face) * mix(.6, 1., crack);
	float h = face * (.70 + .10 * rnd + .14 * n) + .05 * fine;
	return vec4(c, h * mix(.9, 1., crack));
}
