varying vec2 vUv;
uniform vec2 px;
uniform float dt;
uniform sampler2D v;
void main() {
	float L = texture2D(v, vUv - vec2(px.x, 0)).x,
	      R = texture2D(v, vUv + vec2(px.x, 0)).x,
	      B = texture2D(v, vUv - vec2(0, px.y)).y,
	      T = texture2D(v, vUv + vec2(0, px.y)).y;
	gl_FragColor = vec4(.5 * (R - L + T - B), 0., 0., 1.);
}
