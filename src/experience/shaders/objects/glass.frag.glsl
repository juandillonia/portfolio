varying vec3 vLocal, vNormalW, vWorld;
uniform vec3 color;
uniform float glow;
void main() {
	vec3 n = normalize(vNormalW);
	vec3 view = normalize(cameraPosition - vWorld);
	float rim = pow(1. - abs(dot(n, view)), 2.6);
	vec3 bounce = reflect(-view, n);
	float shine = pow(max(dot(bounce, normalize(vec3(-.5, .7, .6))), 0.), 40.);
	float candle = pow(max(dot(bounce, normalize(vec3(.7, .4, .5))), 0.), 24.);
	vec3 light = vec3(.35, .45, .55) * rim + vec3(.9, .95, 1.) * shine +
	             vec3(1., .6, .25) * candle * .6;
	gl_FragColor =
	    vec4(light + color * rim * glow * .5, .10 + rim * .5 + shine);
}
