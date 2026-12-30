// Ondas reales sobre un disco: r = altura, g = velocidad.
varying vec2 vUv;
uniform sampler2D q;
uniform vec2 px;
uniform vec4 drop;

// El borde del cuenco devuelve las ondas en vez de tragarlas.
float neighbor(vec2 uv, float own) {
	return length(uv - .5) > .497 ? own : texture2D(q, uv).r;
}

void main() {
	vec2 state = texture2D(q, vUv).rg;
	float height = state.r;
	float around = neighbor(vUv + vec2(px.x, 0.), height) +
	               neighbor(vUv - vec2(px.x, 0.), height) +
	               neighbor(vUv + vec2(0., px.y), height) +
	               neighbor(vUv - vec2(0., px.y), height);
	float speed = (state.g + (around * .25 - height) * 1.1) * .988;
	height = (height + speed) * .9985;
	vec2 d = vUv - drop.xy;
	height -= drop.w * exp(-dot(d, d) / (drop.z * drop.z));
	gl_FragColor = vec4(clamp(height, -1., 1.), clamp(speed, -1., 1.), 0., 1.);
}
