// Lago negro: refleja la luna en una estela de escamas de luz.
varying vec3 vWorld;
uniform float time, light;
float wave(vec2 p) {
	return fbm(p * 1.3 + vec2(time * .12, time * .05)) +
	       .5 * fbm(p * 3.1 - time * .1);
}
void main() {
	vec2 p = vWorld.xz;
	float e = .06;
	float h = wave(p);
	vec3 n = normalize(
	    vec3(h - wave(p + vec2(e, 0.)), e * 2.4, h - wave(p + vec2(0., e))));
	vec3 view = normalize(cameraPosition - vWorld);
	vec3 bounce = reflect(-view, n);
	vec3 moon = normalize(vec3(.12, .30, -1.));
	float path = pow(max(dot(bounce, moon), 0.), 90.) * 3. +
	             pow(max(dot(bounce, moon), 0.), 14.) * .16;
	float rim = pow(1. - max(dot(n, view), 0.), 4.);
	vec3 color = vec3(.003, .008, .014) + vec3(.03, .055, .095) * rim +
	             vec3(.75, .87, 1.) * path;
	float far = smoothstep(14., 60., length(vWorld - cameraPosition));
	color = mix(color, vec3(.012, .022, .042), far * .8);
	gl_FragColor = vec4(color * (.3 + .7 * light), 1.);
}
