varying vec2 vUv;
uniform vec2 px;
uniform float dt;
uniform sampler2D q, v;
void main() {
	float L = texture2D(q, vUv - vec2(px.x, 0)).x,
	      R = texture2D(q, vUv + vec2(px.x, 0)).x,
	      B = texture2D(q, vUv - vec2(0, px.y)).x,
	      T = texture2D(q, vUv + vec2(0, px.y)).x;
	gl_FragColor = vec4(texture2D(v, vUv).xy - .5 * vec2(R - L, T - B), 0., 1.);
}
