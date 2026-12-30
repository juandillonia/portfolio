varying vec2 vUv;
varying float vFold;
uniform sampler2D art;
uniform float light, awake;
void main() {
	vec4 ink = texture2D(art, vUv);
	if (ink.a < .5)
		discard;
	float shade = .62 + .32 * vFold;
	float thread = .92 + .08 * sin(vUv.y * 900.);
	gl_FragColor = vec4(ink.rgb * shade * thread * (.15 + .85 * light) *
	                        (.42 + .85 * awake),
	                    1.);
}
