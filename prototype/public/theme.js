// Aplica el aspecto y el modo elegidos en Ajustes › Apariencia antes de pintar. Sin elección: Costa y el modo del sistema.
(function () {
  var d = document.documentElement
  d.dataset.look = 'costa'
  d.dataset.skin = 'postal'
  try {
    var t = localStorage.getItem('tema')
    if (t === 'light' || t === 'dark') d.dataset.theme = t
    var a = (localStorage.getItem('aspecto') || '').split('|')
    if (a.length === 2 && /^[a-z]+$/.test(a[0]) && /^[a-z]+$/.test(a[1])) { d.dataset.look = a[0]; d.dataset.skin = a[1] }
    if (localStorage.getItem('titulos') === 'serif') d.dataset.type = 'serif'
  } catch (e) { /* almacenamiento bloqueado */ }
})()
