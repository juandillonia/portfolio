import * as THREE from 'three'

/**
 * Entorno que reflejan los metales: un cuarto oscuro con velas cálidas a
 * los costados y una ventana azul de luna atrás.
 */
export function createEnvironment(
	generator: THREE.PMREMGenerator,
	size: number,
) {
	const room = new THREE.Scene()
	room.background = new THREE.Color(0x06080d)
	const addPanel = (
		color: number,
		power: number,
		size: [number, number],
		position: [number, number, number],
	) => {
		const panel = new THREE.Mesh(
			new THREE.PlaneGeometry(...size),
			new THREE.MeshBasicMaterial({
				color: new THREE.Color(color).multiplyScalar(power),
				side: THREE.DoubleSide,
			}),
		)
		panel.position.set(...position)
		panel.lookAt(0, 0, 0)
		room.add(panel)
	}
	addPanel(0x86b0ff, 7, [3, 5], [0, 3, -8])
	addPanel(0xff9548, 9, [1.2, 1.6], [-7, 2, 1])
	addPanel(0xff9548, 9, [1.2, 1.6], [7, 2.5, 2])
	addPanel(0xffb070, 5, [2, 1], [1, 6, 5])
	addPanel(0x2a1a10, 1, [20, 20], [0, -5, 0])

	// Con el tamaño de los reflejos reales, los shaders sirven para los dos.
	return generator.fromScene(room, 0.03, 0.1, 100, { size }).texture
}
