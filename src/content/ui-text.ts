import type { Language } from './types'

/** Textos de la interfaz en español. El inglés debe tener las mismas claves. */
const es = {
	skipToScroll: 'Versión de lectura',
	backToCastle: 'Volver a la experiencia',
	otherLanguage: 'English',
	soundOn: 'Activar sonido',
	soundOff: 'Silenciar',
	spellBook: 'Libro de hechizos',

	loading: 'Preparando la varita',
	invitation: 'Mis recuerdos están guardados en un pensadero.',
	lumos: 'Lumos',
	lumosHint: 'Encendé tu varita para entrar',
	withSound: 'Con sonido',

	officeHint: 'Elegí un frasco para entrar en el recuerdo',
	wandHint: 'Podés dibujar hechizos con la varita',
	memories: {
		experience: 'Experiencia laboral',
		projects: 'Proyectos',
		hobbies: 'Hobbies',
		about: 'Sobre mí',
	},
	owl: 'Enviar una lechuza',
	skip: 'Acelerar',

	leaveMemory: 'Salir del recuerdo',
	backToMemory: 'Seguir explorando',
	previous: 'Anterior',
	next: 'Siguiente',
	walkBack: 'Retroceder',
	walkOn: 'Avanzar',
	memoryHints: {
		experience: 'Recorré el salón y tocá un estandarte',
		projects: 'Recorré la biblioteca y tocá un libro',
		hobbies: 'Llamá a un patronus con la varita y tocalo',
		about: 'Tocá el espejo, la esfera o el libro',
	},
	/** Solo se muestra si hay teclado. */
	walkKeys: 'Con W y S caminás',
	patronusHint: 'Mové la varita: el patronus te sigue',
	starsHint: 'Pasá la varita por las estrellas del espejo',
	whoIAm: 'Quién soy',
	builtWith: 'Hecho con',
	visitSite: 'Visitar el sitio',
	seeCode: 'Ver el código',
	skills: 'Habilidades',
	education: 'Formación',
	downloadCv: 'Descargar CV',
	stopOf: 'de',

	letterTitle: 'Una lechuza para Juan Cruz',
	letterGreeting: 'Estimado Juan Cruz:',
	letterMessage: 'Tu mensaje',
	letterPlaceholder: 'Escribí acá lo que quieras contarme…',
	letterName: 'Tu nombre',
	letterEmail: 'Tu mail, para responderte',
	letterSend: 'Lacrar y enviar',
	letterSending: 'Lacrando…',
	letterCancel: 'Guardar para después',
	letterSent: 'Tu lechuza está en camino.',
	letterSentDetail: 'La carta le llega a Juan Cruz por mail.',
	letterPreview: 'Vista previa: esta carta no se envía.',
	letterFailed:
		'La lechuza no pudo salir. Tu carta sigue acá: probá de nuevo en un rato.',
	letterTooMany:
		'Las lechuzas necesitan descansar. Probá de nuevo en unos minutos.',
	needName: 'Falta tu nombre.',
	needEmail: 'Ese mail no parece completo.',
	needMessage: 'Contame un poco más: al menos 10 letras.',

	spellsIntro:
		'Mantené apretado y dibujá la forma en el aire, escribí la palabra en el teclado, o tocá el hechizo.',
	spells: {
		lumos: 'Enciende la varita y toda la sala.',
		nox: 'Apaga las luces.',
		incendio: 'Aviva el fuego de las velas.',
		leviosa: 'Hace flotar lo que no está atado.',
		patronum: 'Convoca al ciervo de plata.',
		accio: 'Trae a la lechuza o, en un recuerdo, lo más cercano.',
		finite: 'Deshace todo, o te saca del recuerdo.',
	},
	close: 'Cerrar',
	credits:
		'Homenaje de un fan, sin relación con los dueños de la saga. Modelos de animales de Polyfork, CC BY 4.0, modificados. Voces: Piper, con VCTK (CC BY 4.0) en inglés.',
	noWebgl:
		'Tu navegador no puede mostrar la experiencia 3D, así que acá está todo en un pergamino.',
	contact: 'Contacto',
}

export type UiText = typeof es

const en: UiText = {
	skipToScroll: 'Reading version',
	backToCastle: 'Back to the experience',
	otherLanguage: 'Español',
	soundOn: 'Turn sound on',
	soundOff: 'Mute',
	spellBook: 'Spell book',

	loading: 'Preparing the wand',
	invitation: 'My memories are kept in a Pensieve.',
	lumos: 'Lumos',
	lumosHint: 'Light your wand to come in',
	withSound: 'With sound',

	officeHint: 'Choose a vial to step into the memory',
	wandHint: 'You can draw spells with your wand',
	memories: {
		experience: 'Work experience',
		projects: 'Projects',
		hobbies: 'Hobbies',
		about: 'About me',
	},
	owl: 'Send an owl',
	skip: 'Speed up',

	leaveMemory: 'Leave the memory',
	backToMemory: 'Keep exploring',
	previous: 'Previous',
	next: 'Next',
	walkBack: 'Step back',
	walkOn: 'Step forward',
	memoryHints: {
		experience: 'Walk down the hall and touch a banner',
		projects: 'Walk through the library and touch a book',
		hobbies: 'Call a Patronus with your wand and touch it',
		about: 'Touch the mirror, the sphere or the book',
	},
	walkKeys: 'Press W and S to walk',
	patronusHint: 'Move your wand: the Patronus follows you',
	starsHint: 'Pass your wand over the stars in the mirror',
	whoIAm: 'Who I am',
	builtWith: 'Built with',
	visitSite: 'Visit the site',
	seeCode: 'See the code',
	skills: 'Skills',
	education: 'Education',
	downloadCv: 'Download résumé',
	stopOf: 'of',

	letterTitle: 'An owl for Juan Cruz',
	letterGreeting: 'Dear Juan Cruz,',
	letterMessage: 'Your message',
	letterPlaceholder: 'Write whatever you would like to tell me…',
	letterName: 'Your name',
	letterEmail: 'Your email, so I can write back',
	letterSend: 'Seal and send',
	letterSending: 'Sealing…',
	letterCancel: 'Save for later',
	letterSent: 'Your owl is on its way.',
	letterSentDetail: 'Juan Cruz receives the letter by email.',
	letterPreview: 'Preview: this letter is not sent.',
	letterFailed:
		'The owl could not take off. Your letter is still here: try again in a while.',
	letterTooMany: 'The owls need some rest. Try again in a few minutes.',
	needName: 'Your name is missing.',
	needEmail: 'That email does not look complete.',
	needMessage: 'Tell me a bit more: at least 10 letters.',

	spellsIntro:
		'Press and hold to draw the shape in the air, type the word on your keyboard, or tap the spell.',
	spells: {
		lumos: 'Lights your wand and the whole room.',
		nox: 'Puts out the lights.',
		incendio: 'Feeds the fire of the candles.',
		leviosa: 'Lifts whatever is not tied down.',
		patronum: 'Summons the silver stag.',
		accio: 'Brings the owl or, in a memory, the nearest object.',
		finite: 'Undoes everything, or takes you out of the memory.',
	},
	close: 'Close',
	credits:
		'A fan tribute, not affiliated with the owners of the saga. Animal models by Polyfork, CC BY 4.0, modified. Voices: Piper, with VCTK (CC BY 4.0) in English.',
	noWebgl:
		'Your browser cannot show the 3D experience, so here is everything on a parchment.',
	contact: 'Contact',
}

export const UI_TEXT: Record<Language, UiText> = { es, en }
