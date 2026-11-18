// En el entorno `node` de Vitest, globalThis no es un EventTarget: se le da uno para probar eventos como `sesion-caducada`.
const target = new EventTarget()
Object.assign(globalThis, {
  addEventListener: target.addEventListener.bind(target),
  removeEventListener: target.removeEventListener.bind(target),
  dispatchEvent: target.dispatchEvent.bind(target),
})
