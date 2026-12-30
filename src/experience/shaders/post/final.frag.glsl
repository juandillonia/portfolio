// Último paso de la imagen: inmersión en tinta, clima de recuerdo y color.
varying vec2 vUv;
// `tVeil` y `tInk` son humo ya calculado en chico. Ver `veil` e `ink`.
uniform sampler2D tDiffuse, tVeil, tInk;
uniform float time, aspect;
// Cuánta tinta cubre la pantalla (0 a 1).
uniform float ink;
// Distorsión al atravesar la superficie del líquido.
uniform float plunge;
// Clima de recuerdo: bordes de humo y colores fríos.
uniform float memory;
// Un recuerdo es líquido: la varita aparta el humo y al tocar hace ondas.
uniform vec2 wand;
uniform vec3 touch;
// Destello de hechizo.
uniform vec4 flash;

// Colorimetría de la escena: tinte de sombras y luces, saturación y brillo.
uniform vec3 shadowTint, lightTint;
uniform float saturation, exposure;

// AgX: la curva de color que imita la película de cine. Las luces fuertes se
// aclaran en vez de quemarse en naranja.
vec3 film(vec3 color) {
	const mat3 toFilm =
	    mat3(.8424, .0423, .0424, .0784, .8785, .0784, .0792, .0792, .8791);
	const mat3 fromFilm = mat3(1.1969, -.0529, -.0530, -.0980, 1.1519, -.0980,
	                           -.0990, -.0990, 1.1511);
	vec3 x = log2(max(toFilm * color, 1e-6));
	x = clamp((x + 12.47) / 16.5, 0., 1.);
	vec3 x2 = x * x, x4 = x2 * x2;
	x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x +
	    .4298 * x2 + .1191 * x - .00232;
	x = pow(max(x, 0.), vec3(1.32));
	float gray = dot(x, vec3(.2126, .7152, .0722));
	x *= mix(shadowTint, lightTint, smoothstep(.04, .6, gray));
	x = mix(vec3(gray), x, saturation);
	return clamp(fromFilm * x, 0., 1.);
}

// La tinta viene en chico y punteada: se promedia con sus vecinos.
vec4 softInk(vec2 uv) {
	vec2 pixel = 1. / vec2(textureSize(tInk, 0));
	vec4 sum = vec4(0.);
	for (int i = 0; i < 9; i++) {
		vec2 step = vec2(float(i % 3) - 1., float(i / 3) - 1.);
		sum += texture2D(tInk, uv + step * pixel);
	}
	return sum / 9.;
}

void main() {
	vec2 p = (vUv - .5) * vec2(aspect, 1.);
	float r = length(p);
	vec2 uv = vUv;

	// Atravesar el líquido: anillos que se abren y la imagen que se dobla.
	if (plunge > 0.) {
		float ring = sin(r * 34. - time * 16.) * exp(-r * 1.6);
		uv += normalize(p + 1e-4) * ring * .035 * plunge;
		vec2 bend = vec2(vnoise(p * 5. + time * 2.), vnoise(p * 5. - time * 2.));
		uv += (bend - .5) * .09 * plunge;
	}

	// Los bordes de un recuerdo nunca terminan de formarse.
	vec3 veil = texture2D(tVeil, vUv).rgb;
	float mist = veil.r, curl = veil.g;
	float edge = smoothstep(.56, 1.12, r + (mist - .5) * .5) * memory;
	float nearWand = length((vUv - wand) * vec2(aspect, 1.));
	edge *= 1. - .8 * exp(-nearWand * nearWand * 14.);

	// Onda que se abre desde el punto tocado.
	vec2 fromTouch = (vUv - touch.xy) * vec2(aspect, 1.);
	float spread = length(fromTouch) - touch.z * .75;
	float wave = exp(-spread * spread * 90.) * exp(-touch.z * 2.2) * memory;
	uv += normalize(fromTouch + 1e-4) * sin(spread * 40.) * wave * .03;
	uv += (veil.rb - .5) * .06 * edge;

	vec2 fringe = (uv - .5) * (.0016 + .012 * plunge + .003 * edge);
	vec3 color =
	    vec3(texture2D(tDiffuse, uv + fringe).r, texture2D(tDiffuse, uv).g,
	         texture2D(tDiffuse, uv - fringe).b);

	float gray = dot(color, vec3(.3, .59, .11));
	color =
	    mix(color, mix(vec3(gray), color, .92) * vec3(.97, 1., 1.03), memory);
	color = mix(color, vec3(.002, .005, .008) + .018 * mist * vec3(.5, .8, 1.),
	            edge);
	// Hebras de plata, como las que se vuelcan en el pensadero.
	float strand = pow(max(1. - abs(curl * 2. - 1.), 0.), 14.) * edge;
	color += vec3(.42, .62, .80) * strand * .20;
	color += vec3(.35, .55, .75) * wave * .45;

	if (ink > .001) {
		// La tinta entra y se retira como tentáculos, no como un fundido.
		vec4 world = softInk(vUv);
		float n = world.a;
		float reach =
		    ink * 1.9 - .35 + (n - .5) * 1.1 - (.8 - r) * .35 * (1. - ink);
		float cover = smoothstep(.0, .42, reach);
		float rim = smoothstep(0., .2, reach) * smoothstep(.5, .2, reach);
		color = mix(color, world.rgb, cover) +
		        vec3(.35, .6, .8) * rim * .10 * (1. - ink * .5);
	}

	color += flash.rgb * flash.a * (1.1 - r * .7);
	color *= 1. - .42 * smoothstep(.35, 1.15, r);
	color = film(color * exposure);
	color += (hash21(gl_FragCoord.xy + fract(time) * 91.) - .5) * .028;
	gl_FragColor = vec4(color, 1.);
}
