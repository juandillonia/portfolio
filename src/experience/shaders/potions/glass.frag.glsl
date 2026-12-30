// Cristal soplado: refleja la sala, dobla lo que hay atrás y se tiñe.
varying vec3 vNormalW, vWorld, vLocal;
uniform samplerCube surroundings;
uniform vec3 color;
uniform float glow;
void main() {
	vec3 n = normalize(vNormalW) * (gl_FrontFacing ? 1. : -1.);
	vec3 view = normalize(cameraPosition - vWorld);
	float facing = max(dot(n, view), 0.);
	float fresnel = .04 + .96 * pow(1. - facing, 4.);
	vec3 bounce = min(textureCube(surroundings, reflect(-view, n)).rgb, 8.);
	vec3 behind = textureCube(surroundings, refract(-view, n, .67)).rgb;
	// En los bordes se mira a través de más vidrio: ahí el color se junta.
	float thick = pow(1. - facing, 1.7);
	vec3 light = bounce * fresnel * 1.5 +
	             min(behind, 2.) * mix(vec3(.10), color * .5, thick) +
	             color * thick * (.05 + .30 * glow);
	float alpha = clamp(.07 + thick * .55 + dot(bounce, vec3(.2)) * fresnel,
	                    0., 1.);
	gl_FragColor = vec4(light, alpha);
}
