interface Spark {
	x: number
	y: number
	speedX: number
	speedY: number
	size: number
	/** De 1 (recién nacida) a 0 (apagada). */
	life: number
	fading: number
}

interface TrailPoint {
	x: number
	y: number
	life: number
}

const GRAVITY = 90

/**
 * Dibuja en un canvas 2D el trazo de un hechizo y sus chispas. El canvas
 * solo se muestra mientras hay algo encendido.
 */
export class SparkTrail {
	private pen: CanvasRenderingContext2D
	private sparks: Spark[] = []
	private points: TrailPoint[] = []
	private isDrawing = false
	private color = '150, 200, 255'
	private lastTime = 0
	private frameId = 0

	constructor(private canvas: HTMLCanvasElement) {
		this.pen = canvas.getContext('2d')!
		this.resize = this.resize.bind(this)
		this.resize()
		window.addEventListener('resize', this.resize)
	}

	begin(x: number, y: number) {
		this.isDrawing = true
		this.color = '150, 200, 255'
		this.points = [{ x, y, life: 1 }]
		this.wake()
	}

	draw(x: number, y: number) {
		this.points.push({ x, y, life: 1 })
		this.emit(x, y, 2)
	}

	/** Si el hechizo salió, el trazo estalla en chispas doradas. */
	end(success: boolean) {
		this.isDrawing = false
		if (!success) return
		this.color = '255, 214, 140'
		for (const { x, y } of this.points) this.emit(x, y, 3, 160)
	}

	emit(x: number, y: number, count: number, force = 46) {
		for (let i = 0; i < count; i++) {
			const angle = Math.random() * Math.PI * 2
			const speed = Math.random() * force
			this.sparks.push({
				x,
				y,
				speedX: Math.cos(angle) * speed,
				speedY: Math.sin(angle) * speed,
				size: 0.6 + Math.random() * 1.7,
				life: 1,
				fading: 0.9 + Math.random() * 1.4,
			})
		}
		this.wake()
	}

	dispose() {
		cancelAnimationFrame(this.frameId)
		window.removeEventListener('resize', this.resize)
	}

	private resize() {
		const ratio = Math.min(window.devicePixelRatio, 2)
		this.canvas.width = window.innerWidth * ratio
		this.canvas.height = window.innerHeight * ratio
		this.pen.setTransform(ratio, 0, 0, ratio, 0, 0)
	}

	/** El dibujo se detiene solo cuando no queda nada encendido. */
	private wake() {
		if (this.frameId) return
		this.canvas.hidden = false
		this.lastTime = performance.now()
		this.frameId = requestAnimationFrame((now) => this.frame(now))
	}

	private frame(now: number) {
		const dt = Math.min((now - this.lastTime) / 1000, 0.05)
		this.lastTime = now
		this.advance(dt)

		this.pen.clearRect(0, 0, window.innerWidth, window.innerHeight)
		this.pen.globalCompositeOperation = 'lighter'
		this.paintStroke()
		this.paintSparks()

		const isAlive = this.sparks.length > 0 || this.points.length > 0
		this.canvas.hidden = !isAlive
		this.frameId = isAlive
			? requestAnimationFrame((next) => this.frame(next))
			: 0
	}

	private advance(dt: number) {
		for (const spark of this.sparks) {
			spark.speedY += GRAVITY * dt
			spark.x += spark.speedX * dt
			spark.y += spark.speedY * dt
			spark.life -= spark.fading * dt
		}
		this.sparks = this.sparks.filter((spark) => spark.life > 0)

		const fading = this.isDrawing ? 0.12 : 1.5
		for (const point of this.points) point.life -= fading * dt
		this.points = this.points.filter((point) => point.life > 0)
	}

	private paintStroke() {
		if (this.points.length < 2) return
		const { pen } = this
		pen.lineCap = 'round'
		pen.lineJoin = 'round'
		// Tres pasadas: halo ancho, luz y centro blanco.
		for (const [width, alpha, color] of [
			[20, 0.08, this.color],
			[8, 0.28, this.color],
			[2.4, 0.95, '255, 255, 255'],
		] as const) {
			pen.lineWidth = width
			const life = this.points.at(-1)!.life
			pen.strokeStyle = `rgba(${color}, ${alpha * life})`
			pen.beginPath()
			for (const { x, y } of this.points) pen.lineTo(x, y)
			pen.stroke()
		}
	}

	private paintSparks() {
		const { pen } = this
		for (const { x, y, size, life } of this.sparks) {
			pen.fillStyle = `rgba(${this.color}, ${life})`
			pen.beginPath()
			pen.arc(x, y, size * (0.4 + life), 0, Math.PI * 2)
			pen.fill()
		}
	}
}
