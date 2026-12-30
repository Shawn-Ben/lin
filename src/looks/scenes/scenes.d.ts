// scenes.js, wilds.js and starry.js come from Bukas as they are. This is all Lin needs to know about them.
export type SceneColors = { ink: string; sheet: string; hdr: string; today: string; key: string; pink: string; green: string; dark: boolean; acc: string }
type Stop = () => void
type Loop = (draw: (now?: number) => void, fps: number) => Stop
export const SCENES: Record<string, { dark?: boolean; fps: number }>
export function startScene(id: string, canvas: HTMLCanvasElement, colors: SceneColors, loop: Loop, hover?: boolean): Stop | null
