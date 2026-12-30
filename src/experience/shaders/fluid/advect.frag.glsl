varying vec2 vUv;
uniform vec2 px;
uniform float dt;
uniform sampler2D v, q;
uniform vec4 fade;
uniform vec4 rest;
void main() {
	vec2 c = vUv - dt * texture2D(v, vUv).xy;
	vec4 s = texture2D(q, c);
	gl_FragColor = rest + (s - rest) * exp(-fade * dt);
}
