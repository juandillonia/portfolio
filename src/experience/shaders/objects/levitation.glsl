// Wingardium Leviosa para objetos repetidos (velas, libros de estante).
// `share` es la parte de los objetos que sube: 1 los levanta a todos.
uniform float levitate, magicTime;

float levitationSeed(mat4 slot) {
	return fract(sin(dot(slot[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
}

float levitation(mat4 slot, float share) {
	float seed = levitationSeed(slot);
	if (seed > share)
		return 0.;
	float own = seed / share;
	float bob = .12 * sin(magicTime * (1. + own) + own * 40.);
	return smoothstep(own * .5, own * .5 + .5, levitate) * (1. + bob);
}
