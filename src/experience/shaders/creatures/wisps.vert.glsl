// Partículas que nacen en la piel del animal y quedan flotando en su estela.
attribute vec4 skinIndex, skinWeight;
attribute float seed;
uniform highp sampler2D boneTexture;
uniform mat4 rootInverse;
// Posiciones anteriores del animal: xyz y hacia dónde miraba.
uniform vec4 trail[TRAIL];
uniform float time, presence, size, spread, animalScale, pointScale;
varying float vAge, vSeed;

mat4 bone(float i) {
	int w = textureSize(boneTexture, 0).x;
	int j = int(i) * 4;
	int x = j % w;
	int y = j / w;
	return mat4(texelFetch(boneTexture, ivec2(x, y), 0),
	            texelFetch(boneTexture, ivec2(x + 1, y), 0),
	            texelFetch(boneTexture, ivec2(x + 2, y), 0),
	            texelFetch(boneTexture, ivec2(x + 3, y), 0));
}

void main() {
	mat4 skin =
	    bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y +
	    bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w;
	vec3 local = (rootInverse * skin * vec4(position, 1.)).xyz * animalScale;

	float age = fract(time * (.45 + seed * .5) + seed * 31.);
	age *= age;
	float slot = age * float(TRAIL - 1);
	int a = int(slot);
	int b = min(a + 1, TRAIL - 1);
	vec4 past = mix(trail[a], trail[b], fract(slot));
	float c = cos(past.w), s = sin(past.w);
	vec3 p = past.xyz + vec3(c * local.x + s * local.z, local.y,
	                         -s * local.x + c * local.z);

	vec3 q = p * 1.7 + time * .35 + seed * 3.;
	vec3 swirl = vec3(vnoise3(q), vnoise3(q + 19.), vnoise3(q + 41.)) - .5;
	p += swirl * (age * spread + (1. - presence) * 3.);
	p.y += age * age * .35 * spread;

	vAge = age;
	vSeed = seed;
	vec4 mv = viewMatrix * vec4(p, 1.);
	float point = size * (.5 + seed) * (1. + age * 1.8) / -mv.z;
	gl_PointSize = max(min(point, 34.) * pointScale, 1.);
	gl_Position = projectionMatrix * mv;
}
