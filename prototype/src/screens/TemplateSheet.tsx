import { useState, useEffect } from 'react';
import { useStore, addMeal, updateMeal } from '../state/store';
import { templateFromWeek, applyTemplate } from '../core/weekTemplate';
import { loadTemplates, deleteTemplate, saveTemplate, type SavedTemplate } from '../state/templates';
import { dayLabel } from '../state/dates';
import { useWeek } from '../state/week';
import { Sheet, FormRow, GroupedSection, ListRow, Chip, ChipBar, TextButton } from '../ui';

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
        <TextButton onClick={handleSave}>Guardar esta semana como plantilla</TextButton>
        {message && <p className="hint" role="status">{message}</p>}
        <GroupedSection header="Tus plantillas">
          {list.length === 0 ? (
            <p className="hint">Aún no has guardado ninguna.</p>
          ) : (
            list.map((t) => (
              <ListRow
                key={t.id}
                title={t.name}
                subtitle={`${t.meals.length} comidas`}
                onClick={() => setChosen(t)}
              />
            ))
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
