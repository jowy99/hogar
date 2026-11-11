# Distribución inicial y modelo gratuito con suscripción

**Confirmado.** España es el primer mercado. La primera distribución es para uso propio y pruebas con amigos y familiares. Por ahora se evita pagar la membresía de Apple. El objetivo posterior sigue siendo Google Play, App Store y descargas para macOS y Windows.

## Beta privada por enlace

**Propuesta recomendada.** Entregar una aplicación web instalable (PWA) por HTTPS. El enlace abre la app. La entrada al piloto y la pertenencia a cada hogar se autorizan por separado. Una invitación a la beta no concede acceso a los hogares de otras personas. Las actualizaciones se sirven desde la misma dirección.

| Destino | Instalación de la beta |
| --- | --- |
| iPhone | En Safari, usar Compartir, Añadir a pantalla de inicio y Abrir como app web. Abre desde su propio icono. [Apple, instalación en iPhone](https://support.apple.com/es-es/guide/iphone/iphea86e5236/27/ios/27). |
| Mac | Desde macOS Sonoma 14, Safari permite Archivo y Añadir al Dock. También puede abrirse en navegador. [Apple, apps web en Mac](https://support.apple.com/es-es/104996). |
| Windows | Microsoft Edge permite instalar la PWA y abrirla como aplicación. [Microsoft, instalación y experiencia de PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/ux). |
| Android | Probar la instalación desde un navegador compatible, como Chrome en un dispositivo con servicios de Google. [Compatibilidad de instalación](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/webappmanifests). |

La beta evita la cuota de distribución de Apple. Alojamiento, correo, fotos y llamadas a IA se presupuestan por separado. Empezar con usuarios invitados, un número acotado de hogares y un tope de gasto antes de activar un proveedor real.

La cuenta gratuita de Apple permite una instalación nativa de desarrollo con Xcode Personal Team. El perfil vence a los siete días y se vuelve a instalar. TestFlight usa App Store Connect con la membresía y cada compilación dura hasta 90 días. Apple publica 99 USD anuales para la membresía estándar y muestra el precio local al inscribirse. La distribución de binarios desde una web en la UE requiere autorización y condiciones de elegibilidad. La beta por enlace utiliza la web instalable de Safari. [Apple, Personal Team](https://developer.apple.com/help/account/basics/about-your-developer-account/) · [Apple, precio de membresía](https://developer.apple.com/programs/enroll/) · [Apple, TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/) · [Apple, distribución en la UE](https://developer.apple.com/support/apps-in-the-eu/).

**Criterio para elegir la PWA.** Instalarla desde el enlace en cada destino y probar en iPhone real el modo avión tras cerrar y reabrir. Comprobar fotos, cola persistente, cuotas de almacenamiento, pérdida de la caché y actualización del cliente con cambios pendientes. Los datos locales del navegador pueden eliminarse. La app pide almacenamiento persistente donde esté disponible, indica qué sigue pendiente, limita las fotos almacenadas y recupera del servicio lo que ya se sincronizó. Si la prueba pierde cambios habituales, reabrir la decisión de plataforma. [Política de almacenamiento de WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/).

## Plan gratuito y mensualidad

**Confirmado.** Habrá plan gratuito y suscripción mensual para poder tener más de un hogar. La IA generativa tendrá límites por periodo.

| Propuesta | Regla para probar |
| --- | --- |
| Un hogar propio en el plan gratuito | La persona puede crear un hogar e invitar a miembros. Aceptar invitaciones a hogares ajenos no consume su plaza. Dar el mismo rol de administración no transfiere el plan ni hace pagar a la persona invitada. |
| Mensualidad para hogares adicionales | Separar titular de la suscripción de administrador. Probar los permisos de plan con estados simulados en la beta. Definir precio, número de hogares incluidos y facturación antes de cobrar. |
| Cupo semanal compartido por hogar | La sesión del menú ocurre en bloque. Mostrar usos restantes y fecha de reinicio antes de enviar una petición. Contar solo respuestas completadas, una vez por identificador. Reservar una plaza mientras se procesa para que dos dispositivos no excedan el cupo. Al agotarlo, se conserva lo que ya se hizo y siguen disponibles el plan manual y el planificador local de limpieza. Probar cantidades con el uso real y el presupuesto. |
| Fotos | Aplicar un límite de tamaño por archivo y almacenamiento por hogar. Comprimir con vista previa y mostrar cuándo se alcanza el límite. Evitar límites arbitrarios de tareas o platos en el piloto. |
| Cancelación | Propuesta para debatir: elegir un hogar que siga editable. Los adicionales conservan lectura y exportación con los permisos vigentes durante un periodo informado. La cancelación por sí sola no dispara el borrado. |

El cobro efectivo se habilita después de fijar precio, condiciones de cancelación, titular de facturación y proveedor. La publicación futura en tiendas requiere revisar los canales de pago vigentes. El código de permisos del hogar consulta el estado del plan mediante una interfaz que permite cambiar de proveedor. Antes de empaquetar la versión iOS, comprobar la experiencia que exige la tienda. Apple pide funcionalidad suficiente más allá de un sitio web empaquetado. [App Review, funcionalidad mínima](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality).

## Acceso de menores en España

El piloto técnico usa perfiles ficticios. Antes de incorporar a menores reales, revisar el alta, qué datos hacen falta, cómo se verifica una autorización cuando proceda, qué capacidades concede y cómo se revoca. En España, si se basa en consentimiento el tratamiento de datos de una persona menor de 14 años, el artículo 7 de la LOPDGDD requiere el de quienes ejerzan patria potestad o tutela. Esa regla se refiere al tratamiento de datos. Crear un hogar, compartir datos o contratar una mensualidad son decisiones separadas. Propuesta de producto: facturación gestionada por una persona adulta. [BOE, LOPDGDD art. 7](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673#a7) · [RGPD, arts. 8 y 9](https://eur-lex.europa.eu/eli/reg/2016/679/spa).
