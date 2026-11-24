import type { CSSProperties } from 'react'
import { SegmentedControl, areaStyle } from '../ui'
import { cx } from '../ui/cx'
import { LOOKS } from '../themes/temas'
import { setLook, setMode, setTitles, useLook, useMode, useTitles, type Mode } from '../state/look'
import './LookPicker.css'

const GROUPS = [
  { label: 'Con paisaje en Hoy', looks: LOOKS.filter((l) => l.skin === 'postal') },
  { label: 'Sin paisaje', looks: LOOKS.filter((l) => l.skin !== 'postal') },
]

/** Aspecto personal: nueve temas en tres estilos y modo claro u oscuro. Solo cambia lo que ve esta persona. */
export function LookPicker() {
  const look = useLook()
  const mode = useMode()
  const titles = useTitles()
  return (
    <section className="gsec" style={areaStyle('ajustes')} aria-labelledby="h-aspecto">
      <h3 className="ghead" id="h-aspecto">Apariencia</h3>
      <div className="lookp" role="radiogroup" aria-labelledby="h-aspecto">
        {GROUPS.map((group) => (
          <fieldset key={group.label} className="lookp-set">
            <legend>{group.label}</legend>
            {group.looks.map((l) => (
              <label key={l.id} className="lookp-item" style={{ '--a': `light-dark(${l.swatch[0]},${l.swatchDark[0]})`, '--b': `light-dark(${l.swatch[1]},${l.swatchDark[1]})`, '--d': `light-dark(${l.swatch[2]},${l.swatchDark[2]})` } as CSSProperties}>
                <input type="radio" name="aspecto" value={l.id} checked={look.id === l.id} onChange={() => setLook(l.id)} />
                <span className={cx('lookp-sw', l.skin === 'postal' ? 'sw-postal' : 'sw-color')} aria-hidden="true"><i /><i /><i /></span>
                {l.label}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <SegmentedControl label="Modo" value={mode} onChange={(m: Mode) => setMode(m)} options={[{ value: 'system', label: 'Sistema' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} />
      <div className="group lookp-more"><label className="frow"><span>Títulos con remates</span><input type="checkbox" checked={titles === 'serif'} onChange={(e) => setTitles(e.target.checked ? 'serif' : 'sans')} /></label></div>
    </section>
  )
}
