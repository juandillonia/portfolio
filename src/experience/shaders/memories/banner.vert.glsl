varying vec2 vUv;
varying float vFold;
uniform float time, seed, unrolled, wind;
uniform vec2 windPoint;
const float HEIGHT = 3.9;
const float ROLL = .13;
void main() {
	vUv = uv;
	vec3 p = position;
	float loose = (1. - uv.y) * unrolled;
	float wave = sin(uv.x * 9. + time * .9 + seed) * .06 +
	             sin(uv.y * 5. - time * 1.2 + seed) * .07 * loose;
	p.z += wave * (.4 + loose);
	vFold = cos(uv.x * 9. + time * .9 + seed) * (.4 + loose);

	// El viento de la varita hunde la tela y la hace ondular alrededor.
	float reach = distance(uv * vec2(1., 1.56), windPoint * vec2(1., 1.56));
	float gust = wind * exp(-reach * reach * 9.);
	p.z -= gust * .38;
	p.z += wind * sin(reach * 22. - time * 9.) * exp(-reach * 4.) * .06;
	vFold += gust * 1.1;

	// Lo que falta desenrollar gira alrededor de un cilindro.
	float below = (1. - uv.y) * HEIGHT - unrolled * HEIGHT;
	if (below > 0.) {
		float turn = below / ROLL;
		float radius = ROLL * (1. + turn * .012);
		p.y = HEIGHT * (.5 - unrolled) - sin(turn) * radius;
		p.z += radius - cos(turn) * radius;
		vFold = sin(turn) * .8;
	}
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
