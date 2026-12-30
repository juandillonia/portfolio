// Muro de sillares: hiladas de piedra tallada, gastada y con humedad.
const float ROWS = 6.;

// Ancho de los bloques de cada hilada: no hay dos iguales seguidas.
float blocksIn(float row) {
	return 2. + floor(hash11(row + 4.) * 2.99);
}

vec4 surf(vec2 uv) {
	vec2 w = (vec2(pfbm(uv, 9.), pfbm(uv + .37, 9.)) - .5) * .010;
	vec2 p = uv + w;
	float row = floor(p.y * ROWS);
	float turn = mod(row, ROWS);
	float count = blocksIn(turn);
	float x = p.x * count + hash11(turn + 9.);
	vec2 f = vec2(fract(x), fract(p.y * ROWS));
	float id = hash21(vec2(mod(floor(x), count), turn) + 3.1);

	// Distancia a la junta, con las esquinas redondeadas por los siglos.
	vec2 size = vec2(1. / count, 1. / ROWS);
	vec2 corner = max(abs(f - .5) * size - size * .5 + .016, 0.);
	float edge = .016 - length(corner);
	float wear = (pfbm(uv + .1, 28.) - .5) * .009;
	float face = smoothstep(.0015, .0095, edge + wear);

	float broad = pfbm(uv + id, 5.);
	float grain = pfbm(uv + .5, 64.);
	float pits = smoothstep(.60, .80, pfbm(uv + .7, 36.));
	float chisel =
	    pn(vec2(uv.x * 90. + uv.y * 60., uv.y * 14.), vec2(90., 14.));

	vec3 cool = vec3(.115, .118, .122), warm = vec3(.235, .215, .185);
	vec3 c = mix(cool, warm, clamp(broad * .75 + (id - .5) * .7, 0., 1.));
	c *= .74 + .52 * grain;
	// Hollín y humedad que chorrean por el muro.
	float streak = pfbm(vec2(uv.x * 2., uv.y * .5), 6.);
	c *= mix(1., .55, smoothstep(.48, .74, streak));
	c = mix(c, vec3(.085, .10, .075),
	        .4 * smoothstep(.56, .78, pfbm(uv + .2, 3.)));
	vec3 mortar = vec3(.105, .098, .088) * (.6 + .6 * grain);
	c = mix(mortar, c, face) * (1. - .4 * pits);

	float h = face * (.50 + .16 * (id - .3) + .20 * broad + .05 * chisel) +
	          .10 * grain - pits * .09;
	return vec4(c, h);
}
