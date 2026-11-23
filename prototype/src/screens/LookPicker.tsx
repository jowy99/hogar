import type { CSSProperties } from 'react'
import { SegmentedControl, areaStyle } from '../ui'
import { LOOKS, type Skin } from '../themes/temas'
import { setLook, setMode, useLook, useMode, type Mode } from '../state/look'
import './LookPicker.css'

const SKIN: Record<Skin, string> = { postal: 'Postal', mosaico: 'Mosaico', revista: 'Revista' }

/** Aspecto personal: nueve temas en tres estilos y modo claro u oscuro. Solo cambia lo que ve esta persona. */
export function LookPicker() {
  const look = useLook()
  const mode = useMode()
  return (
    <section className="gsec" style={areaStyle('ajustes')} aria-labelledby="h-aspecto">
      <h3 className="ghead" id="h-aspecto">Apariencia</h3>
      <div className="lookp" role="radiogroup" aria-labelledby="h-aspecto">
        {(Object.keys(SKIN) as Skin[]).map((skin) => (
          <fieldset key={skin} className="lookp-set">
            <legend>{SKIN[skin]}</legend>
            {LOOKS.filter((l) => l.skin === skin).map((l) => (
              <label key={l.id} className="lookp-item" style={{ '--a': `light-dark(${l.swatch[0]},${l.swatchDark[0]})`, '--b': `light-dark(${l.swatch[1]},${l.swatchDark[1]})`, '--d': `light-dark(${l.swatch[2]},${l.swatchDark[2]})` } as CSSProperties}>
                <input type="radio" name="aspecto" value={l.id} checked={look.id === l.id} onChange={() => setLook(l.id)} />
                <span className={`lookp-sw sw-${skin}`} aria-hidden="true"><i /><i /><i /></span>
                {l.label}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <SegmentedControl label="Modo" value={mode} onChange={(m: Mode) => setMode(m)} options={[{ value: 'system', label: 'Sistema' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} />
    </section>
  )
}
