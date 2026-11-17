// Aplica el tema elegido en Ajustes › Apariencia antes de pintar. Sin elección, sigue al sistema.
(function () {
  try {
    var t = localStorage.getItem('tema')
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t
  } catch (e) { /* almacenamiento bloqueado: sigue al sistema */ }
})()
