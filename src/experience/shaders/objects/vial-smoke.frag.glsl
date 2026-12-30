// Recuerdo guardado en el frasco: hebra plateada que nunca se queda quieta.
varying vec3 vLocal, vNormalW, vWorld;
uniform float time, seed, fill, glow;
uniform vec3 color;

void main() {
	vec3 view = normalize(cameraPosition - vWorld);
	float body = pow(abs(dot(normalize(vNormalW), view)), 1.3);
	vec3 p = vLocal * vec3(16., 9., 16.);
	float a = time * .6 + p.y;
	p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
	float n = fbm3(p + seed * 13. + vec3(0., -time * .35, 0.));
	float strand = pow(1. - abs(n * 2. - 1.02), 8.);
	float level =
	    smoothstep(fill, fill - .12, vLocal.y / .26 + .5 + (n - .5) * .3);
	vec3 light = color * (.10 + n * .25) + vec3(.8, .9, 1.) * strand * 1.4;
	gl_FragColor = vec4(light * body * level * glow, 1.);
}
