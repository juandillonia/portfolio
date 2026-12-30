varying vec2 vUv;
uniform vec2 px;
uniform float dt;
uniform sampler2D v;
uniform float swirl, t;
void main() {
	vec2 p = vUv * 2. - 1.;
	float r = length(p);
	vec2 u = texture2D(v, vUv).xy;
	float L = texture2D(v, vUv - vec2(px.x, 0)).y,
	      R = texture2D(v, vUv + vec2(px.x, 0)).y,
	      B = texture2D(v, vUv - vec2(0, px.y)).x,
	      T = texture2D(v, vUv + vec2(0, px.y)).x;
	vec2 tang = vec2(-p.y, p.x) * (1.1 - r) * 1.2;
	vec2 eddy = vec2(sin(p.y * 9. + t * .7) + sin(p.y * 17. - t),
	                 cos(p.x * 8. - t * .6) + cos(p.x * 15. + t * 1.1)) *
	            .05;
	u += dt * (tang * swirl * .35 + eddy * (.35 + swirl));
	float w = R - L - T + B;
	u += dt * w * .9 * vec2(-p.y, p.x) * 0.2;
	u *= exp(-dt * .75) * smoothstep(1., .9, r);
	gl_FragColor = vec4(u, 0., 1.);
}
