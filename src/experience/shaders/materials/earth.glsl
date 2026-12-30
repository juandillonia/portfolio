// Una capa de hojas secas: cada celda tiene una hoja girada a su manera.
vec3 leaves(vec2 uv, float count, float seed) {
	vec2 p = uv * count;
	vec2 cell = floor(p);
	vec3 best = vec3(0.);
	for (int i = 0; i < 9; i++) {
		vec2 at = cell + vec2(float(i % 3) - 1., float(i / 3) - 1.);
		vec2 id = mod(at, count) + seed;
		vec2 away = p - at - .5 - (hash22(id) - .5) * .9;
		float angle = hash21(id + 7.) * 6.28;
		vec2 leaf =
		    mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * away;
		float width = .20 * (1. - pow(abs(leaf.x) / .52, 1.6));
		float inside = smoothstep(0., .05, width - abs(leaf.y));
		float rib = smoothstep(.03, .0, abs(leaf.y));
		float order = hash21(id + 13.);
		if (inside > .3 && order > best.y) {
			best = vec3(inside * (.7 + .3 * rib), order, hash21(id + 21.));
		}
	}
	return best;
}

// Suelo de bosque: barro, hojas caídas y piedritas.
vec4 surf(vec2 uv) {
	float n = pfbm(uv, 4.), f = pfbm(uv + .4, 50.);
	vec3 mud =
	    mix(vec3(.018, .015, .010), vec3(.050, .038, .024), n) * (.6 + .8 * f);
	float h = n * .35 + f * .12;
	float wet = smoothstep(.55, .4, n);
	for (int i = 0; i < 2; i++) {
		vec3 leaf = leaves(uv, 13. + float(i) * 6., float(i) * 40.);
		float keep = step(.35 + wet * .5, leaf.y) * leaf.x;
		vec3 tone = mix(vec3(.060, .038, .020), vec3(.155, .100, .045), leaf.z);
		mud = mix(mud, tone * (.7 + .6 * f), keep * .85);
		h = max(h, keep * (.42 + leaf.y * .22));
	}
	return vec4(mud, h);
}
