import type { Group, AnimationClip } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

export type ModelName =
	'stag' | 'horse' | 'fox' | 'wolf' | 'hare' | 'cat' | 'owl'

export interface Model {
	scene: Group
	animations: AnimationClip[]
}

const FOLDER = `${import.meta.env.BASE_URL}models`
const loader = new GLTFLoader()
const downloads = new Map<ModelName, Promise<Model>>()

/** Descarga un modelo una sola vez y entrega copias independientes. */
export async function loadModel(name: ModelName): Promise<Model> {
	if (!downloads.has(name)) {
		downloads.set(name, loader.loadAsync(`${FOLDER}/${name}.glb`))
	}
	const { scene, animations } = await downloads.get(name)!
	return { scene: clone(scene) as Group, animations }
}
