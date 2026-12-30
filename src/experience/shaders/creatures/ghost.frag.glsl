// Cuerpo del patronus: luz concentrada en el contorno, humo por dentro.
varying vec3 vNormalW, vWorld, vLocal;
uniform float time, presence;
uniform vec3 color;

void main() {
	vec3 view = normalize(cameraPosition - vWorld);
	float facing = abs(dot(normalize(vNormalW), view));
	float rim = pow(max(1. - facing, 0.), 2.2);
	float flow = fbm3(vLocal * 5. + vec3(0., -time * .5, time * 1.1));
	float veins = pow(max(1. - abs(flow * 2. - 1.), 0.), 9.);
	// Se forma y se deshace en jirones de humo.
	float shape = smoothstep(0., .25, presence * 1.3 - fbm3(vLocal * 3.5 + 5.));
	vec3 light = color * (.07 + rim * 1.15 + veins * .5 + flow * .10);
	light += vec3(1.) * pow(rim, 3.) * .7;
	gl_FragColor = vec4(light * shape, 1.);
}
