import * as React from 'react'
import { PreferencesContext } from '../components/infoview/context'
import { nextVisualStyleSetting } from '../state/local_storage'

/** Ctrl+, steps the "Visual Style" setting on, on the map and in a level alike, to
 * compare colours without leaving the level. The app renders this for games with the
 * neutral palette, the ones that have the setting. */
export function VisualStyleHotkey() {
  const { visualStyleSetting, setVisualStyleSetting } = React.useContext(PreferencesContext)
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ',' || !event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) setVisualStyleSetting(nextVisualStyleSetting(visualStyleSetting))
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [visualStyleSetting, setVisualStyleSetting])
  return null
}
