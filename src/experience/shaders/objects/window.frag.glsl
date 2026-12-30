varying vec2 vP;
uniform float time, light, stained, aspect, open;
uniform vec2 moon;
float line(float x, float w) {
	return 1. - smoothstep(w, w + .012, abs(x));
}
void main() {
	vec2 p = vP;
	vec2 q = p - moon;
	float r = length(q);
	vec3 sky = mix(vec3(.035, .075, .15), vec3(.006, .012, .035),
	               clamp(p.y / aspect, 0., 1.));
	float st = step(.9965, hash21(floor(p * 70.)));
	sky += st * (.5 + .5 * sin(time * 2. + hash21(floor(p * 70.)) * 40.)) * .7;
	float disk = smoothstep(.31, .30, r);
	float cr = fbm(q * 9. + 4.);
	sky = mix(sky, vec3(1.5, 1.55, 1.5) * (.62 + .6 * cr), disk);
	sky += vec3(.35, .5, .75) * .10 / (r * r + .10) * .8;
	float cl =
	    smoothstep(.45, .85, fbm(vec2(p.x * .9 - time * .02, p.y * 1.6) + 3.));
	sky = mix(sky, vec3(.10, .15, .24) * (1. + 1.2 / (1. + r * 3.)), cl * .65);
	// Rombos de plomo y borde de vidrio de color.
	vec2 g = vec2(p.x * 3.6 + p.y * 2.4, p.x * 3.6 - p.y * 2.4);
	vec2 f = abs(fract(g) - .5);
	float lead = 1. - smoothstep(.0, .05, .5 - max(f.x, f.y));
	vec2 id = floor(g);
	float tint = hash21(id + 2.);
	vec3 glass = mix(vec3(.75, .9, 1.05), vec3(1.05, .92, .7), step(.8, tint));
	sky *=
	    mix(vec3(1.), glass * (.75 + .5 * hash21(id)), stained * (1. - open));
	lead *= 1. - open;
	lead = max(lead, line(p.x, .028) * (1. - open));
	gl_FragColor = vec4(mix(sky, vec3(.004), lead) * mix(.45, 1., light), 1.);
}
