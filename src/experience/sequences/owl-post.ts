import gsap from 'gsap'
import * as THREE from 'three'
import type { AudioEngine } from '../audio/audio-engine'
import type { Office } from '../scenes/office/office'

const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/**
 * La lechuza toma la carta, da una vuelta por la sala y sale por el
 * ventanal hacia la luna. Un rato después vuelve a su percha.
 */
export function sendOwl(office: Office, audio: AudioEngine) {
	const owl = office.owl
	const timeline = gsap.timeline()
	if (!owl) return timeline

	const home = office.owlHome.clone()
	const leave = new THREE.CatmullRomCurve3([
		home,
		home.clone().add(point(-0.6, 0.8, 0.6)),
		point(-0.6, 2.75, 2),
		point(-2.6, 3.2, 0.2),
		point(-1.5, 3.5, -2.6),
		point(0.2, 3.7, -4.8),
		point(0.35, 4.1, -7.5),
		point(0.6, 5.2, -13),
	])
	const comeBack = new THREE.CatmullRomCurve3([
		point(0.6, 5.2, -13),
		point(0.3, 4, -6.5),
		point(1.5, 3, -2.5),
		home.clone().add(point(-0.15, 0.88, -0.95)),
		home,
	])
	const flight = { out: 0, back: 0, window: 0 }
	const applyWindow = () => office.setWindowOpen(flight.window)

	timeline
		.call(() => {
			owl.takeOff(true)
			audio.play('owl')
		})
		.to(flight, {
			window: 1,
			duration: 1.4,
			ease: 'power2.inOut',
			onUpdate: applyWindow,
		})
		.call(() => audio.play('wings'), undefined, 0.2)
		.to(
			flight,
			{
				out: 1,
				duration: 5.6,
				ease: 'power1.in',
				onUpdate: () => owl.flyAlong(leave, flight.out),
			},
			0.25,
		)
		.addLabel('gone')
		.set(owl.object, { visible: false })
		.call(
			() => {
				owl.dropLetter()
				owl.object.visible = true
			},
			undefined,
			'gone+=5',
		)
		.to(
			flight,
			{
				back: 1,
				duration: 4,
				ease: 'power1.out',
				onUpdate: () => owl.flyAlong(comeBack, flight.back),
			},
			'gone+=5',
		)
		.call(() => {
			owl.perch()
			owl.object.rotation.set(0, -0.65, 0)
		})
		.to(flight, { window: 0, duration: 1.6, onUpdate: applyWindow })
	return timeline
}
