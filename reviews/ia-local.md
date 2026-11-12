# IA local (Q-15) · Recomendación

Revisión 0.1 · 12-11-2026 · **Propuesta**. El usuario ha decidido que la IA sea local, sin proveedor externo. Falta elegir la máquina y el alojamiento.

## Qué cambia con una IA local

- Los datos del hogar (menús, gustos, restricciones) no salen de una máquina propia. Así no hace falta contrato de encargado con un proveedor de IA ni transferencia internacional. Las restricciones siguen siendo datos de salud (RGPD art. 9) y se tratan igual dentro de casa.
- No se paga por cada petición. El coste es el de la máquina y la electricidad. El cupo de chat (REQ-17) sigue teniendo sentido, pero para no saturar la máquina, no por dinero.
- La disponibilidad depende de esa máquina: si está apagada, el chat no responde. La app ya lo contempla (DEC-05): sin IA se conservan el plan manual, las recetas y la limpieza local.

## Opciones

| Opción | Cómo funciona | Coste | Pros | Contras |
| --- | --- | --- | --- | --- |
| **A. Tu Mac con LM Studio** | El servidor de la app llama a la API compatible con OpenAI de LM Studio (`/v1/chat/completions`) por una red privada (p. ej. Tailscale), sin abrir puertos a Internet. | 0 € extra | Ya funciona hoy con el modelo que usas. Ideal para la beta. | Solo responde con el Mac encendido y LM Studio abierto. |
| **B. Mac mini u ordenador dedicado en casa** | Igual que A, pero en una máquina siempre encendida (LM Studio en modo servidor, Ollama o llama.cpp). | Compra única | Disponible 24 h; el mismo código que A. | Inversión inicial; depende de la conexión de casa. |
| **C. Servidor alquilado con GPU** | El modelo corre en un VPS con GPU. | Alto y mensual | No depende de casa. | Caro para un hogar; no compensa en la beta. |
| **D. Servidor alquilado sin GPU** | Modelo pequeño en CPU. | Bajo | Barato. | Lento; respuestas peores para menús. |

## Recomendación

1. **Beta: opción A.** Es gratis y ya está montada. Si funciona bien con uso real, pasar a **B**. C y D no compensan ahora.
2. **El servidor solo habla «API compatible con OpenAI»**, con la URL y el modelo en configuración (`AI_BASE_URL`, `AI_MODEL`). Así LM Studio, Ollama y llama.cpp son intercambiables sin tocar código.
3. **Salida estructurada:** se pide JSON con el esquema `contracts/schemas/planner-response.json` (LM Studio admite `response_format` con `json_schema`) y el servidor lo valida con Ajv antes de usarlo. Si no valida, se reintenta una vez y después se responde con error controlado, nunca con datos inventados.
4. **Contexto mínimo:** solo se envían etiquetas de restricciones y gustos («sin gluten», «no le gustan las setas»), sin nombres ni diagnósticos.
5. **Límites:** tiempo máximo por petición (p. ej. 60 s), una petición a la vez por hogar y un cupo por periodo (REQ-17).
6. **Pruebas:** un adaptador simulado para las pruebas automáticas; el adaptador real solo se prueba a mano con LM Studio encendido.

## Alojamiento del servidor de la app

El servidor (`server/`) es Node con PostgreSQL. Un alojamiento web normal con Apache sirve la PWA, pero normalmente **no ejecuta Node**. Hay dos caminos:

- un VPS pequeño con Node y PostgreSQL, unidos al Mac por Tailscale;
- o, en la beta, todo en casa (servidor y modelo en la misma máquina) con la PWA en tu alojamiento.

**Dato del usuario (12-11-2026):** su alojamiento es compartido con Apache, sin VPS «que sepa». Se asume que no ejecuta Node.

**Propuesta para la beta:**
- La PWA va en el alojamiento actual.
- El servidor y el modelo corren en el Mac de casa y se publican con un túnel HTTPS (p. ej. Tailscale Funnel o Cloudflare Tunnel), sin abrir puertos del router.
- Cuando haya usuarios fuera de casa de forma continua, pasar el servidor a un VPS pequeño y dejar el modelo en casa, unido por Tailscale.

**Pendiente:** confirmar el plan de alojamiento en el panel del proveedor (si permite aplicaciones Node.js o no) y elegir el túnel.
