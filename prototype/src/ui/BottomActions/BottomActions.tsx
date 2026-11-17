import './BottomActions.css'

export function BottomActions({ secondary, primary }: { secondary?: { label: string; onClick: () => void }; primary: { label: string; onClick: () => void; disabled?: boolean } }) {
  return (
    <div className="bactions">
      {secondary && (
        <button type="button" className="bact bact-2" onClick={secondary.onClick}>
          {secondary.label}
        </button>
      )}
      <button type="button" className="bact bact-1" disabled={primary.disabled} onClick={primary.onClick}>
        {primary.label}
      </button>
    </div>
  )
}
