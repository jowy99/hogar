import { useState, useEffect } from 'react';
import { useStore, addMeal, updateMeal } from '../state/store';
import { templateFromWeek, applyTemplate } from '../core/weekTemplate';
import { loadTemplates, deleteTemplate, saveTemplate, type SavedTemplate } from '../state/templates';
import { dayLabel } from '../state/dates';
import { useWeek } from '../state/week';
import type { DishKind } from '../core/dishKind';
import { Sheet, FormRow, GroupedSection, ListRow, Chip, ChipBar, TextButton } from '../ui';
import { Plate } from '../ui/RecipeArt/RecipeArt';
import './TemplateSheet.css';

export function TemplateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [list, setList] = useState(loadTemplates());
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<SavedTemplate | null>(null);
  const [replace, setReplace] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const week = useWeek();

  // Al abrir, refresca la lista y resetea estados
  useEffect(() => {
    if (open) {
      setList(loadTemplates());
      setChosen(null);
      setReplace(false);
      setMessage('');
    }
  }, [open]);

  // Al cerrar, reinicia chosen, replace y message
  useEffect(() => {
    if (!open) {
      setChosen(null);
      setReplace(false);
      setMessage('');
    }
  }, [open]);

  const handleSave = () => {
    if (s.meals.filter((m) => week.dates.includes(m.date)).length === 0) {
      setMessage('Esta semana no tiene comidas que guardar.');
      return;
    }
    const template = templateFromWeek(name, week.dates, s.meals);
    saveTemplate(template);
    setList(loadTemplates());
    setMessage('Plantilla guardada.');
  };

  const handleDelete = () => {
    if (chosen) {
      if (!confirm(`¿Borrar la plantilla «${chosen.name}»? No se puede deshacer.`)) return
      deleteTemplate(chosen.id);
      setList(loadTemplates());
      setChosen(null);
    }
  };

  const handleApply = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      const plan = applyTemplate(chosen, week.dates, s.meals, { replace });
      for (const m of plan.create) {
        await addMeal(m);
      }
      if (replace) {
        for (const r of plan.replace) {
          await updateMeal(r.meal, r.with);
        }
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  // Si no hay plantilla elegida: formulario + lista
  if (!chosen) {
    return (
      <Sheet open={open} title="Plantillas" onCancel={onClose}>
        <FormRow label="Nombre">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre de la plantilla"
          />
        </FormRow>
        <button type="button" className="tpl-hl" onClick={handleSave}>
          <span>Guardar esta semana</span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>
        {message && <p className="hint" role="status">{message}</p>}
        <GroupedSection header="Tus plantillas">
          {list.length === 0 ? (
            <div className="tpl-empty">
              <Plate kind="otro" className="rart-sm" />
              <p>Guarda una semana con comidas para crear tu primera plantilla.</p>
              <button type="button" onClick={handleSave}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                Guardar esta semana
              </button>
            </div>
          ) : (
            list.map((t) => {
              const kinds = t.meals.map((m) => {
                const d = m.kind as DishKind | undefined
                return d ?? 'otro' as DishKind
              }).slice(0, 5);
              return (
                <div key={t.id} className="tpl-card">
                  <div className="tpl-row">
                    <div className="tpl-info" onClick={() => setChosen(t)}>
                      <div className="tpl-name">{t.name}</div>
                      <div className="tpl-count">{t.meals.length} comidas</div>
                    </div>
                    <button type="button" className="tpl-apply" onClick={() => setChosen(t)}>
                      Aplicar
                    </button>
                    <button type="button" className="tpl-del" aria-label="Borrar plantilla" onClick={() => {
                      setChosen(t);
                      setTimeout(() => handleDelete(), 0);
                    }}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14zM10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                  <div className="tpl-plates">
                    {kinds.map((kind, i) => (
                      <Plate key={i} kind={kind} className="tpl-plate rart-sm" />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </GroupedSection>
      </Sheet>
    );
  }

  // Con plantilla elegida: preview + aplicar
  const plan = applyTemplate(chosen, week.dates, s.meals, { replace });

  return (
    <Sheet
      open={open}
      title={chosen.name}
      onCancel={onClose}
      onConfirm={busy ? undefined : handleApply}
      confirmLabel="Aplicar"
    >
      <p className="hint">{plan.create.length === 1 ? "Se añadirá 1 comida." : `Se añadirán ${plan.create.length} comidas.`}</p>

      {plan.skipped.length > 0 && !replace && (
        <GroupedSection header="Ya ocupados (no se tocan)">
          {plan.skipped.map((sk, i) => (
            <ListRow
              key={i}
              title={`${dayLabel(sk.date)} · ${sk.slot === 'comida' ? 'Comida' : 'Cena'}`}
              subtitle={sk.existingTitle}
            />
          ))}
        </GroupedSection>
      )}

      <ChipBar label="Opciones">
        <Chip
          label="Sustituir las comidas que ya hay"
          selected={replace}
          onToggle={() => setReplace((r) => !r)}
        />
      </ChipBar>

      {replace && plan.replace.length > 0 && (
        <GroupedSection header="Se sustituyen">
          {plan.replace.map((r, i) => (
            <ListRow
              key={i}
              title={r.with.title}
              subtitle={`→ ${r.meal.title}`}
            />
          ))}
        </GroupedSection>
      )}

      <div style={{ display: 'flex', gap: 'var(--sp-3)', marginTop: 'var(--sp-3)' }}>
        <TextButton onClick={() => setChosen(null)}>Volver</TextButton>
        <TextButton onClick={handleDelete} danger>
          Borrar plantilla
        </TextButton>
      </div>
    </Sheet>
  );
}
