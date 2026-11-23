# TASK-020 (U2) · Hojas como diálogo centrado en escritorio

DOS archivos.

1. `prototype/src/ui/Sheet/Sheet.css`: sustituye el bloque completo que empieza por `@media (min-width:900px){` (debajo del comentario «Escritorio: hoja centrada…») por:
```css
@media (min-width:900px){
  .sheet-bg{background:rgb(12 16 14 / .55);transition-duration:.2s}
  .sheet{inset:0;margin:auto;width:min(520px,100vw - 48px);height:fit-content;max-height:min(760px,100dvh - 96px);border:1px solid var(--line);border-radius:20px;box-shadow:0 24px 64px rgb(0 0 0 / .3);opacity:0;transform:translateY(8px) scale(.98);transition:opacity .15s ease-in,transform .15s ease-in,visibility 0s .15s}
  .sheet.open{opacity:1;transform:none;transition:opacity .2s ease-out,transform .2s ease-out}
  .grab{display:none}
  .sheet-h{padding-top:10px}
}
```
   No toques el resto del archivo.

2. `prototype/src/ui/Sheet/Sheet.tsx`, dentro del `useEffect` existente:
   - justo después de `document.documentElement.classList.add('sheet-open')` añade:
```ts
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')
```
   - sustituye el `return () => {…}` por:
```ts
    return () => {
      window.clearTimeout(t)
      // Con otra hoja aún abierta, el fondo sigue bloqueado.
      if (!document.querySelector('.sheet.open')) {
        document.documentElement.classList.remove('sheet-open')
        root?.removeAttribute('inert')
      }
      prev?.focus?.({ preventScroll: true })
    }
```

Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
