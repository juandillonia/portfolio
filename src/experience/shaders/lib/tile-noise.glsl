float pn(vec2 p, vec2 per) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3. - 2. * f);
#define H(o) hash21(mod(i + o, per))
	return mix(mix(H(vec2(0)), H(vec2(1, 0)), f.x),
	           mix(H(vec2(0, 1)), H(vec2(1)), f.x), f.y);
}
float pfbm(vec2 uv, float per) {
	float a = .5, s = 0.;
	for (int i = 0; i < 6; i++) {
		s += a * pn(uv * per + float(i) * 7., vec2(per));
		per *= 2.;
		a *= .5;
	}
	return s;
}
