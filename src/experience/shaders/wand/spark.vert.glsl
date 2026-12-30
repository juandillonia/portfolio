// Cada chispa cae sola: la placa calcula dónde está según su edad.
attribute vec2 start, speed;
// Nacimiento (en segundos), cuánto vive y tamaño (en píxeles).
attribute vec3 life;
uniform float now, pixelRatio;
uniform vec2 screen;
varying float vLife;
void main() {
	float age = now - life.x;
	vLife = 1. - age / life.y;
	vec2 at = start + speed * age + vec2(0., 45.) * age * age;
	gl_Position =
	    vec4(at.x / screen.x * 2. - 1., 1. - at.y / screen.y * 2., 0., 1.);
	gl_PointSize = life.z * (.4 + max(vLife, 0.)) * 3. * pixelRatio;
	// Las apagadas se mandan fuera de la pantalla.
	if (vLife <= 0. || age < 0.)
		gl_Position.x = 9.;
}
