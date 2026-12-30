#include <common>
#include <skinning_pars_vertex>
varying vec3 vNormalW, vWorld, vLocal;

void main() {
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
	vLocal = position;
#include <skinning_vertex>
	vec4 world = modelMatrix * vec4(transformed, 1.);
	vWorld = world.xyz;
	vNormalW = normalize(mat3(modelMatrix) * objectNormal);
	gl_Position = projectionMatrix * viewMatrix * world;
}
