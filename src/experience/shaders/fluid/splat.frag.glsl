varying vec2 vUv;
uniform vec2 px;
uniform float dt;
uniform sampler2D q;
uniform vec2 at;
uniform vec4 add;
uniform float r;
void main() {
	vec2 d = vUv - at;
	gl_FragColor = texture2D(q, vUv) + add * exp(-dot(d, d) / (r * r));
}
