import * as THREE from 'three'
import type { MaterialForge } from '../../core/materials'
import { createLightShaft } from '../../objects/atmosphere'
import { createShelvedBooks, type Shelf } from '../../objects/books'
import { createArchFrame, createTube, createWindow } from '../../objects/gothic'
import { turn } from '../../objects/lathe'
import { createPortrait } from './portraits'

export const ROOM_RADIUS = 6.6
const WALL_HEIGHT = 6.2
const VAULT_HEIGHT = 9.4
/** La sala es un polígono de doce paños; el 0 está frente a la cámara. */
const BAYS = 12
const MAIN_WINDOW_BAY = 0
/** A los lados del ventanal se guardan los frascos con recuerdos. */
const VIAL_BAYS = [1, 11]
const SMALL_WINDOW_BAYS = [2, 10]

/** Arquitectura del despacho: piso, muros, bóveda, ventanas y bibliotecas. */
export function buildRoom(forge: MaterialForge) {
	const room = new THREE.Group()
	room.add(buildFloor(forge), buildWalls(forge), buildVault(forge))

	const mainWindow = buildMainWindow(forge)
	room.add(mainWindow.group)

	const bookShelves: Shelf[] = []
	const vialShelves: Shelf[] = []
	for (let bay = 0; bay < BAYS; bay++) {
		if (bay === MAIN_WINDOW_BAY) continue
		if (SMALL_WINDOW_BAYS.includes(bay)) {
			room.add(buildSmallWindow(forge, bay))
		} else {
			const hasVials = VIAL_BAYS.includes(bay)
			const vials = hasVials ? vialShelves : bookShelves
			room.add(
				buildBookcase(forge, bay, bookShelves, vials),
				buildPortraits(bay),
			)
		}
	}
	room.add(createShelvedBooks(bookShelves))
	return { room, vialShelves, windowMaterial: mainWindow.material }
}

/** Orienta un objeto contra el muro de un paño, mirando al centro. */
function placeInBay(object: THREE.Object3D, bay: number, inset: number) {
	const angle = (bay / BAYS) * Math.PI * 2
	const distance = ROOM_RADIUS * Math.cos(Math.PI / BAYS) - inset
	object.position.x = Math.sin(angle) * distance
	object.position.z = -Math.cos(angle) * distance
	object.rotation.y = -angle
}

function buildFloor(forge: MaterialForge) {
	const floor = new THREE.Group()
	const slabs = new THREE.Mesh(
		new THREE.CircleGeometry(ROOM_RADIUS, 48),
		forge.create('flag', 4, 4),
	)
	slabs.rotation.x = -Math.PI / 2
	slabs.receiveShadow = true
	floor.add(slabs)

	// Dos escalones circulares levantan el pensadero.
	const steps = [
		[2.35, 0.15],
		[1.75, 0.3],
	] as const
	for (const [radius, top] of steps) {
		const step = new THREE.Mesh(
			new THREE.CylinderGeometry(radius, radius + 0.05, 0.15, 64),
			forge.create('carved', 6, 6),
		)
		step.position.y = top - 0.075
		step.receiveShadow = true
		step.castShadow = true
		floor.add(step)
	}
	return floor
}

function buildWalls(forge: MaterialForge) {
	const walls = new THREE.Group()
	const wall = new THREE.Mesh(
		new THREE.CylinderGeometry(
			ROOM_RADIUS,
			ROOM_RADIUS,
			WALL_HEIGHT,
			BAYS,
			1,
			true,
			Math.PI / BAYS,
		),
		forge.create('stone', 10, 3, { side: THREE.BackSide }),
	)
	wall.position.y = WALL_HEIGHT / 2
	wall.receiveShadow = true
	walls.add(wall)

	const shaft = new THREE.CylinderGeometry(0.13, 0.13, WALL_HEIGHT, 10)
	const stone = forge.create('carved', 1, 5)
	for (let i = 0; i < BAYS; i++) {
		const angle = ((i + 0.5) / BAYS) * Math.PI * 2
		for (const [offset, scale] of [
			[0, 1],
			[-0.035, 0.6],
			[0.035, 0.6],
		] as const) {
			const column = new THREE.Mesh(shaft, stone)
			const distance = ROOM_RADIUS - 0.1
			column.position.set(
				Math.sin(angle + offset) * distance,
				WALL_HEIGHT / 2,
				-Math.cos(angle + offset) * distance,
			)
			column.scale.set(scale, 1, scale)
			column.receiveShadow = true
			walls.add(column)
		}
	}
	return walls
}

function buildVault(forge: MaterialForge) {
	const vault = new THREE.Group()
	const profile: THREE.Vector2[] = []
	for (let i = 0; i <= 14; i++) {
		const angle = (i / 14) * (Math.PI / 2)
		profile.push(
			new THREE.Vector2(
				Math.cos(angle) * ROOM_RADIUS + 0.001,
				WALL_HEIGHT + Math.sin(angle) * (VAULT_HEIGHT - WALL_HEIGHT),
			),
		)
	}
	const shell = new THREE.Mesh(
		new THREE.LatheGeometry(profile, BAYS * 2),
		forge.create('stone', 12, 3, { side: THREE.DoubleSide }),
	)
	vault.add(shell)

	const stone = forge.create('carved', 1, 4)
	for (let i = 0; i < BAYS; i++) {
		const angle = ((i + 0.5) / BAYS) * Math.PI * 2
		const points = profile.map(
			({ x, y }) =>
				new THREE.Vector3(
					Math.sin(angle) * (x - 0.08),
					y - 0.06,
					-Math.cos(angle) * (x - 0.08),
				),
		)
		vault.add(new THREE.Mesh(createTube(points, 0.1, 30), stone))
	}
	const boss = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 12), stone)
	boss.position.y = VAULT_HEIGHT - 0.1
	boss.scale.y = 0.5
	vault.add(boss)
	return vault
}

function buildMainWindow(forge: MaterialForge) {
	const group = new THREE.Group()
	const pane = createWindow(2.5, 4.9, [0.45, 3.35])
	pane.position.z = 0.02
	const frame = new THREE.Mesh(
		createArchFrame(2.5, 4.9, 0.24, 0.22),
		forge.create('carved', 0.7, 0.7),
	)
	group.add(pane, frame)

	for (const [x, tilt] of [
		[-0.75, 0.1],
		[0, 0],
		[0.75, -0.1],
	] as const) {
		const shaft = createLightShaft(0.85, 6.5, 0x7fa8e0, 0.13)
		shaft.position.set(x, 4.2, 0.3)
		shaft.rotation.set(-0.85, 0, tilt)
		group.add(shaft)
	}
	placeInBay(group, MAIN_WINDOW_BAY, 0.05)
	group.position.y = 0.95
	return { group, material: pane.material }
}

function buildSmallWindow(forge: MaterialForge, bay: number) {
	const group = new THREE.Group()
	const pane = createWindow(1.3, 3.4, [bay === 2 ? -1.4 : 1.6, 2.6])
	pane.position.z = 0.02
	const frame = new THREE.Mesh(
		createArchFrame(1.3, 3.4, 0.18, 0.18),
		forge.create('carved', 0.7, 0.7),
	)
	group.add(pane, frame)
	placeInBay(group, bay, 0.05)
	group.position.y = 1.5
	return group
}

/** Retratos de distintos tamaños, colgados arriba de la biblioteca. */
function buildPortraits(bay: number) {
	const group = new THREE.Group()
	const layout = [
		[-0.82, 3.98, 0.62, 0.8],
		[0, 4.16, 0.74, 1],
		[0.84, 3.94, 0.62, 0.76],
		[-0.6, 5.1, 0.66, 0.72],
		[0.52, 5.2, 0.8, 0.86],
	] as const
	layout.forEach(([x, y, width, height], index) => {
		const portrait = createPortrait(width, height, bay * 5 + index)
		portrait.position.set(x, y, 0.06)
		group.add(portrait)
	})
	placeInBay(group, bay, 0.1)
	return group
}

/** Columnita torneada que divide el frente de la biblioteca. */
function createPostGeometry(height: number) {
	return turn(
		[
			[0.05, 0],
			[0.05, 0.1],
			[0.028, 0.13],
			[0.036, 0.17],
			[0.026, 0.21],
			[0.024, height - 0.2],
			[0.036, height - 0.16],
			[0.028, height - 0.12],
			[0.05, height - 0.08],
			[0.05, height],
		],
		14,
	)
}

/** Biblioteca de madera con cornisa. Suma sus estantes a las listas. */
function buildBookcase(
	forge: MaterialForge,
	bay: number,
	books: Shelf[],
	vials: Shelf[],
) {
	const width = 2.5
	const height = 3
	const depth = 0.42
	const rows = 6
	const wood = forge.create('wood', 1, 2)
	const group = new THREE.Group()

	const addBoard = (size: number[], position: number[]) => {
		const [w, h, d] = size as [number, number, number]
		const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood)
		board.position.set(...(position as [number, number, number]))
		board.receiveShadow = true
		group.add(board)
	}
	addBoard([width, height, 0.04], [0, height / 2, 0.02])
	addBoard([0.1, height, depth], [-width / 2, height / 2, depth / 2])
	addBoard([0.1, height, depth], [width / 2, height / 2, depth / 2])
	addBoard([width + 0.14, 0.08, depth + 0.06], [0, height - 0.02, depth / 2])
	addBoard([width + 0.24, 0.07, depth + 0.12], [0, height + 0.05, depth / 2])
	addBoard([width + 0.32, 0.045, depth + 0.18], [0, height + 0.1, depth / 2])
	for (const x of [-width / 2, 0, width / 2]) {
		const post = new THREE.Mesh(createPostGeometry(height - 0.2), wood)
		post.position.set(x, 0.16, depth + 0.01)
		group.add(post)
	}
	addBoard([width + 0.16, 0.22, depth + 0.06], [0, 0.11, depth / 2])

	placeInBay(group, bay, 0.12)
	group.updateMatrixWorld(true)

	const spacing = (height - 0.35) / rows
	for (let row = 0; row < rows; row++) {
		const y = 0.24 + row * spacing
		addBoard([width - 0.08, 0.035, depth - 0.04], [0, y, depth / 2])
		const local = new THREE.Matrix4().makeTranslation(0, y + 0.02, 0.26)
		// Los recuerdos van a la altura de los ojos.
		const target = row === 2 || row === 3 ? vials : books
		target.push({
			matrix: local.premultiply(group.matrixWorld),
			width: width - 0.14,
			height: spacing - 0.05,
		})
	}
	return group
}
