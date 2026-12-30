// Lo que escapa al destapar: vapor que se enrosca y chispas.
attribute vec4 seed;
uniform float age, time, pointScale;
uniform vec3 origin;
// Carácter de cada pócima: subida, apertura, giro y peso.
uniform vec4 temper;
varying float vFade, vSpark, vSeed;

void main() {
	float delay = seed.x * 1.3;
	float life = 1.1 + seed.y * 1.9;
	float t = clamp((age - delay) / life, 0., 1.);
	vSpark = step(.62, seed.z);
	vSeed = seed.w;
	float push = 1. - exp(-t * 3.5);
	float angle = seed.w * 6.283 + temper.z * t * (1.5 + seed.y * 3.);
	float wide = temper.y * push * (.15 + seed.z * .85) * mix(.55, 1.3, vSpark);
	vec3 p = origin;
	p.x += cos(angle) * wide;
	p.z += sin(angle) * wide;
	p.y += temper.x * push * (.35 + seed.y) - temper.w * t * t * vSpark;
	p.x += .05 * sin(time * 2. + seed.w * 40.) * t;
	p.z += .05 * cos(time * 1.7 + seed.y * 40.) * t;
	vFade = t <= 0. || t >= 1. ? 0. : smoothstep(0., .08, t) * (1. - t);
	vec4 view = viewMatrix * vec4(p, 1.);
	gl_Position = projectionMatrix * view;
	float size = mix(70. + 190. * t, 5. + 9. * seed.y, vSpark);
	gl_PointSize = size * pointScale / -view.z;
}
