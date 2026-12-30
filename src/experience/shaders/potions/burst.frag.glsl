varying float vFade, vSpark, vSeed;
uniform vec3 color;
uniform float time;
void main() {
	vec2 p = gl_PointCoord * 2. - 1.;
	float r = length(p);
	if (r > 1. || vFade <= 0.)
		discard;
	float turn = vSeed * 40. + time * .4;
	vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
	float puff = fbm(q * 1.8 + vSeed * 20.) * (1. - r) * (1. - r) * .20;
	float spark = pow(max(1. - r, 0.), 3.) * 3.;
	vec3 light = mix(mix(color, vec3(.8, .9, 1.), .25) * puff,
	                 mix(color, vec3(1.), .4) * spark, vSpark);
	gl_FragColor = vec4(light * vFade, 1.);
}
