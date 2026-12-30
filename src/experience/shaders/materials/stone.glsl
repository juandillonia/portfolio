vec4 surf(vec2 uv) {
	vec2 w = (vec2(pfbm(uv, 6.), pfbm(uv + .37, 6.)) - .5) * .018;
	vec2 g = vec2(4., 8.);
	vec2 p = (uv + w) * g;
	float row = floor(p.y);
	p.x += .5 * mod(row, 2.) + .18 * (hash11(mod(row, 8.)) - .5);
	vec2 id = vec2(mod(floor(p.x), 4.), mod(row, 8.));
	vec2 f = fract(p);
	vec2 d = min(f, 1. - f) / g * vec2(1., 1.);
	float e = min(d.x, d.y);
	float joint = smoothstep(.002, .013, e + (pfbm(uv + .1, 24.) - .5) * .01);
	float rnd = hash21(id + 3.1);
	float n = pfbm(uv + rnd, 8.);
	float fine = pfbm(uv, 48.);
	float pits = smoothstep(.62, .8, pfbm(uv + .7, 32.));
	vec3 c =
	    mix(vec3(.105, .098, .092), vec3(.25, .232, .205), n * .75 + rnd * .35);
	c *= .78 + .44 * fine;
	c = mix(c, vec3(.10, .115, .10),
	        .35 * smoothstep(.5, .75, pfbm(uv + .2, 3.)));
	c = mix(vec3(.028, .026, .024), c, joint * .9 + .1);
	c *= 1. - .35 * pits;
	float h = joint * (.62 + .2 * rnd + .16 * n + .08 * fine) - pits * .1;
	return vec4(c, h);
}
