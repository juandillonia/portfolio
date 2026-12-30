vec4 surf(vec2 uv) {
	float a = sin(uv.x * 800.) * .5 + .5, b = sin(uv.y * 800.) * .5 + .5;
	float n = pfbm(uv, 8.);
	return vec4(vec3(.5 + .35 * n) * (.8 + .2 * a * b), a * b * .4 + n * .4);
}
