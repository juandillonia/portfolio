// Último paso de la imagen: inmersión en tinta, clima de recuerdo y color.
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform float time, aspect;
// Cuánta tinta cubre la pantalla (0 a 1) y cuánto se cayó dentro de ella.
uniform float ink, fall;
// Distorsión al atravesar la superficie del líquido.
uniform float plunge;
// Clima de recuerdo: bordes de humo y colores fríos.
uniform float memory;
// Un recuerdo es líquido: la varita aparta el humo y al tocar hace ondas.
uniform vec2 wand;
uniform vec3 touch;
// Destello de hechizo.
uniform vec4 flash;

vec3 aces(vec3 x) {
	return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.);
}

// Densidad de la tinta en un punto del espacio: humo plegado sobre sí mismo.
float smoke(vec3 p) {
	vec3 q = p + 1.6 * vec3(fbm3(p * .7 + 3.1), fbm3(p * .7 + 7.7), 0.);
	return fbm3(q * 1.15);
}

// Caída libre por el recuerdo: se marcha hacia adelante juntando humo.
vec4 inkWorld(vec2 p) {
	vec3 dir = normalize(vec3(p, 1.25));
	float spin = fall * .22;
	mat2 turn = mat2(cos(spin), -sin(spin), sin(spin), cos(spin));
	dir.xy = turn * dir.xy;
	vec3 color = vec3(0.);
	float clear = 1.;
	float jitter = hash21(gl_FragCoord.xy + time);
	for (int i = 0; i < SMOKE_STEPS; i++) {
		float depth =
		    .35 + (float(i) + jitter * .8) * (6.5 / float(SMOKE_STEPS));
		vec3 at = dir * depth;
		float around = length(at.xy);
		vec3 s = vec3(at.xy * 1.1, at.z * .55 + fall * 1.6);
		float d = smoke(s);
		float density =
		    smoothstep(.44, .74, d + .16 * smoothstep(.2, 2.2, around) - .06);
		// Filamentos de plata en los pliegues del humo.
		float thread =
		    pow(1. - abs(d * 2. - 1.02), 30.) * smoothstep(.1, .8, around);
		float below = exp(-around * 1.1);
		vec3 lit =
		    mix(vec3(.002, .006, .009), vec3(.028, .062, .075), below * .9);
		lit += vec3(.55, .78, .95) * thread * .55;
		float a = density * 11. / float(SMOKE_STEPS);
		color += clear * lit * min(a + thread * .22, 1.);
		clear *= 1. - min(a, 1.);
	}
	color += clear * vec3(.07, .15, .19) * exp(-length(p) * 3.);
	return vec4(color, 1.);
}

void main() {
	vec2 p = (vUv - .5) * vec2(aspect, 1.);
	float r = length(p);
	vec2 uv = vUv;

	// Atravesar el líquido: anillos que se abren y la imagen que se dobla.
	float ring = sin(r * 34. - time * 16.) * exp(-r * 1.6);
	uv += normalize(p + 1e-4) * ring * .035 * plunge;
	uv += (vec2(vnoise(p * 5. + time * 2.), vnoise(p * 5. - time * 2.)) - .5) *
	      .09 * plunge;

	// Los bordes de un recuerdo nunca terminan de formarse.
	float mist = fbm(p * 2.2 + vec2(time * .05, -time * .07));
	float curl = fbm(p * 3.1 + 2.4 * mist + vec2(-time * .04, time * .06));
	float edge = smoothstep(.40, .95, r + (mist - .5) * .6) * memory;
	float nearWand = length((vUv - wand) * vec2(aspect, 1.));
	edge *= 1. - .8 * exp(-nearWand * nearWand * 14.);

	// Onda que se abre desde el punto tocado.
	vec2 fromTouch = (vUv - touch.xy) * vec2(aspect, 1.);
	float spread = length(fromTouch) - touch.z * .75;
	float wave = exp(-spread * spread * 90.) * exp(-touch.z * 2.2) * memory;
	uv += normalize(fromTouch + 1e-4) * sin(spread * 40.) * wave * .03;
	uv += (vec2(mist, fbm(p * 2.2 + 9. - time * .06)) - .5) * .06 * edge;

	vec2 fringe = (uv - .5) * (.0016 + .012 * plunge + .003 * edge);
	vec3 color =
	    vec3(texture2D(tDiffuse, uv + fringe).r, texture2D(tDiffuse, uv).g,
	         texture2D(tDiffuse, uv - fringe).b);

	float gray = dot(color, vec3(.3, .59, .11));
	color =
	    mix(color, mix(vec3(gray), color, .74) * vec3(.90, 1.01, 1.05), memory);
	color = mix(color, vec3(.004, .011, .015) + .035 * mist * vec3(.5, .8, 1.),
	            edge);
	// Hebras de plata, como las que se vuelcan en el pensadero.
	float strand = pow(1. - abs(curl * 2. - 1.), 14.) * edge;
	color += vec3(.42, .62, .80) * strand * .30;
	color += vec3(.35, .55, .75) * wave * .45;

	if (ink > .001) {
		// La tinta entra y se retira como tentáculos, no como un fundido.
		float n = fbm(p * 3. + vec2(0., time * .15) + fbm(p * 5. - time * .1));
		float reach =
		    ink * 1.9 - .35 + (n - .5) * 1.1 - (.8 - r) * .35 * (1. - ink);
		float cover = smoothstep(.0, .42, reach);
		float rim = smoothstep(0., .2, reach) * smoothstep(.5, .2, reach);
		vec3 world = inkWorld(p).rgb;
		color = mix(color, world, cover) +
		        vec3(.35, .6, .8) * rim * .10 * (1. - ink * .5);
	}

	color += flash.rgb * flash.a * (1.1 - r * .7);
	color *= 1. - .42 * smoothstep(.35, 1.15, r);
	color = aces(color * 1.12);
	color = mix(color * 12.92, 1.055 * pow(color, vec3(1. / 2.4)) - .055,
	            step(.0031308, color));
	color += (hash21(gl_FragCoord.xy + fract(time) * 91.) - .5) * .022;
	gl_FragColor = vec4(color, 1.);
}
