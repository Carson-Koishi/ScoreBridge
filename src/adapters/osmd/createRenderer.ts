import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay'

export function createRenderer(container: HTMLElement) {
  const renderer = new OpenSheetMusicDisplay(container, { backend: 'svg', autoResize: false, drawTitle: true, drawComposer: false })
  renderer.setLogLevel('error')
  renderer.Zoom = 0.85
  return renderer
}
