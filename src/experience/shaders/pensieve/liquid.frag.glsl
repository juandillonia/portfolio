varying vec2 vUv;
varying vec3 vW;
uniform sampler2D dye, vel, mem;
uniform float time, memMix, power;
uniform vec4 ripple;
float flow(vec2 p, vec2 v, float ph) {
	return fbm((p - v * (ph - .5) * 1.1) * vec2(5.5) +
	           vec2(ph * .2, time * .03));
}
float height(vec2 uv) {
	vec2 v = texture2D(vel, uv).xy;
	float a = fract(time * .25), b = fract(time * .25 + .5);
	float f = mix(flow(uv, v, a), flow(uv + .31, v, b), abs(a * 2. - 1.));
	float r = length(uv - ripple.xy), age = time - ripple.z;
	float rip = ripple.w * sin(r * 70. - age * 13.) * exp(-age * 1.4) *
	            exp(-r * 4.) * smoothstep(0., .05, age * .45 - r + .05);
	return f * .9 + texture2D(dye, uv).r * .45 + rip * .35;
}
void main() {
	vec4 d = texture2D(dye, vUv);
	float e = .0045;
	float h = height(vUv);
	vec3 n = normalize(vec3(h - height(vUv + vec2(e, 0)), .035,
	                        -(h - height(vUv + vec2(0, e)))));
	vec3 V = normalize(cameraPosition - vW);
	float fr = pow(1. - max(dot(n, V), 0.), 4.);
	vec3 R = reflect(-V, n);
	float r = length(vUv - .5) * 2.;
	// Hebras: crestas finas de plata líquida sobre un azul casi negro.
	float ridge = pow(1. - abs(h * 2. - 1.12), 7.);
	float veil = smoothstep(.25, 1.15, h);
	vec3 deep = vec3(.004, .014, .028), silver = vec3(.62, .80, .98);
	vec3 c = mix(deep, silver * .15, veil * .8) +
	         silver * ridge * (.22 + .75 * min(d.r, 1.4));
	c += silver * pow(max(dot(R, normalize(vec3(.25, .9, -.35))), 0.), 120.) *
	     .8;
	c +=
	    mix(vec3(.05, .09, .16), vec3(.5, .28, .10), smoothstep(-.4, .7, R.z)) *
	    fr * .7;
	// Tinta: los tentáculos negros abren una ventana al recuerdo.
	float ink = smoothstep(.05, .42, d.g);
	vec2 q = vUv + clamp(n.xz, -1., 1.) * .014;
	vec3 m = texture2D(mem, q).rgb;
	m = mix(vec3(dot(m, vec3(.3, .6, .1))), m, .45) * vec3(.8, 1.02, 1.1);
	float window = smoothstep(.35, 1.05, d.g + memMix * .5) * memMix *
	               smoothstep(1., .55, r);
	c = mix(c, vec3(.001, .004, .007), ink * (.96 - .22 * ridge));
	c = mix(c, m * 1.25, window);
	c += silver * d.b * .10 * (1. - ink);
	c *= mix(1., .45, smoothstep(.82, 1., r));
	gl_FragColor = vec4(c * power, 1.);
}
