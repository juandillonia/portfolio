import type { Texture } from 'three'
import type { MemoryId, Portfolio } from '../../../content/types'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import type { MemoryWorld } from '../stage'
import { Forest } from './forest/forest'
import { GreatHall } from './great-hall'
import { Library } from './library'
import { MirrorRoom } from './mirror-room'

/** Título en la tapa del libro de la formación. */
const STUDIES_TITLE = 'Formación'

/** Construye el lugar que corresponde a cada frasco. */
export async function createMemory(
	id: MemoryId,
	portfolio: Portfolio,
	forge: MaterialForge,
	environment: Texture,
	quality: Quality,
): Promise<MemoryWorld> {
	switch (id) {
		case 'experience':
			return new GreatHall(
				forge,
				environment,
				quality,
				portfolio.experiences,
			)
		case 'projects':
			return new Library(forge, environment, quality, portfolio.projects)
		case 'hobbies': {
			const forest = new Forest(forge, quality, portfolio.hobbies)
			await forest.load().catch(console.warn)
			return forest
		}
		case 'about': {
			const skills = portfolio.skills.flatMap((group) => group.items.es)
			return new MirrorRoom(
				forge,
				environment,
				quality,
				skills.length,
				STUDIES_TITLE,
			)
		}
	}
}
