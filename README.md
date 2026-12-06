# Mabel Sánchez · Abogada

Landing de Mabel Sánchez. La portada es `index.html`. El repositorio permite revisar la web en local y preparar una vista previa en GitHub Pages. El lanzamiento previsto es en Hostinger con `mabelsanchezabogada.com` como dominio principal y `mslegal.com` como dominio de redirección.

## Vista previa local

Con Python 3 instalado, inicia el servidor desde la carpeta del repositorio.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre [la portada local](http://127.0.0.1:8000/) y [la página 404 local](http://127.0.0.1:8000/404.html).

Para comprobar la misma subruta de GitHub Pages, inicia un segundo servidor desde la misma carpeta.

```powershell
python -m http.server 8001 --bind 127.0.0.1 --directory ..
```

Con el repositorio guardado en la carpeta `mabelsanchezabogada`, abre [la portada en subruta](http://127.0.0.1:8001/mabelsanchezabogada/) y [la página 404 en subruta](http://127.0.0.1:8001/mabelsanchezabogada/404.html). El servidor de Python usa su propia página de error cuando se solicita una URL inexistente. Los enlaces anteriores permiten revisar el diseño y los enlaces de nuestra 404.

## Publicación temporal en GitHub Pages

Una vez aprobada la revisión local, sube los archivos a `main`. En **Settings → Pages**, conserva **Deploy from a branch → main → / (root)**. GitHub Pages busca `index.html` en la raíz del origen seleccionado y `.nojekyll` permite servir los archivos estáticos directamente. [Guía de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

Comprueba el despliegue en **Actions** y abre la [URL temporal](https://elias0902.github.io/mabelsanchezabogada/). Prueba una ruta inexistente dentro del sitio, por ejemplo `/mabelsanchezabogada/pruebas/ruta-inexistente/`. Debe mostrar `404.html` con enlaces al inicio y a contacto. [Página 404 personalizada en GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site)

La etiqueta `noindex` en la portada pide a los buscadores que excluyan la vista previa del índice. Una vez publicada, cualquier persona con el enlace puede acceder.

## Contacto y medición

La configuración está en `assets/js/site-config.js`.

- `whatsappNumber` recibe el número profesional en formato internacional, con código de país y solo dígitos. Con el campo vacío, los botones usan la demostración o llevan a la sección de contacto.
- `formSubmitAlias` recibe el identificador público entregado al verificar el buzón en FormSubmit. El repositorio nunca necesita la dirección destinataria. La versión publicada queda con el envío deshabilitado hasta configurar el identificador. Con el envío activo, prueba una solicitud ficticia y confirma su recepción. [Activación y alias](https://formsubmit.co/documentation) · [Retención de envíos](https://formsubmit.co/help)
- `contactEndpoint` se reserva para un endpoint del mismo origen. En Hostinger, usa `./hosting/contact.php` después de [configurar el servidor y SMTP](hosting/README.md). Deja `formSubmitAlias` vacío cuando sustituyas el intermediario.
- `ga4MeasurementId` recibe el ID del flujo web de GA4 aprobado por Mabel. Con el campo vacío, la medición y sus controles permanecen desactivados.

Antes de configurar el ID, completa y revisa [la política de privacidad](privacidad.html) y [el aviso legal](aviso-legal.html). Desactiva **Medición mejorada** en **Administrar → Flujos de datos → flujo web** para que los eventos automáticos de enlaces y formularios no recojan destinos ni se dupliquen. Conserva la política de medición acordada en la propiedad de GA4. [Configuración de medición mejorada](https://support.google.com/analytics/answer/9216061)

La portada usa el modo de consentimiento básico. El navegador pide la etiqueta de Google únicamente tras aceptar. El panel permite cambiar la elección desde **Preferencias de cookies** y conserva la última elección durante 180 días. Los permisos de publicidad permanecen en modo denegado. [Modo de consentimiento básico](https://developers.google.com/tag-platform/security/concepts/consent-mode)

| Evento | Cuándo se registra | Parámetros de la web |
| --- | --- | --- |
| `whatsapp_click` | Clic en un enlace activo de WhatsApp | `button_location`, `service_area` |
| `phone_click` | Clic en un enlace `tel:` | — |
| `email_click` | Clic en un enlace `mailto:` | — |
| `service_open` | Apertura de una tarjeta de servicio | `service_area` |
| `form_success` | Envío aceptado por el servidor de correo | — |

El formulario emite `mabel:form-success` cuando el endpoint confirma el envío real. Los eventos personalizados tienen parámetros de lista cerrada y la configuración usa una URL de portada limpia, sin parámetros de consulta.

### Comprobar y marcar eventos clave en GA4

1. Con un flujo autorizado, abre una ventana privada y confirma en **Network** que la etiqueta de Google se carga al aceptar. Repite con **Rechazar medición** y retira una aceptación anterior desde el pie de página. Verifica que la medición posterior queda bloqueada.
2. Usa Tag Assistant para activar la depuración de tu navegador. Acepta las cookies, realiza las acciones habilitadas y revisa los nombres de los eventos en **Administrar → DebugView**. [Guía de DebugView](https://support.google.com/analytics/answer/7201382)
3. En **Administrar → Visualización de datos → Eventos**, busca el evento que quieras marcar y activa su estrella. Por ejemplo, `form_success` es un envío aceptado y `whatsapp_click` registra la apertura del enlace. [Marcar eventos clave](https://support.google.com/analytics/answer/13128484)
4. Para usar `button_location` y `service_area` en los informes, regístralos como dimensiones personalizadas con ámbito de evento. [Dimensiones personalizadas](https://support.google.com/analytics/answer/14240153)

## Lanzamiento en Hostinger

- Confirmar el WhatsApp profesional, el **[CORREO PROFESIONAL DE CONTACTO PUBLICABLE]** y los datos de identidad y habilitación. El buzón receptor del formulario ya está confirmado y se configura de forma privada en el servidor. Mabel debe completar o revisar los textos de aviso legal, privacidad y cookies antes de publicarlos. [Información exigida a prestadores en España](https://www.boe.es/eli/es/l/2002/07/11/34) · [Deber de informar según la AEPD](https://www.aepd.es/preguntas-frecuentes/2-tus-obligaciones-como-responsable-del-tratamiento/6-el-deber-de-informacion/FAQ-0247-como-debo-cumplir-con-el-deber-de-informar)
- Con acceso autorizado a Hostinger y al DNS, preparar `mabelsanchezabogada.com` y subir los archivos públicos a su carpeta `public_html`. Configurar `404.html` como documento de error del sitio. [Gestor de archivos de Hostinger](https://www.hostinger.com/support/4548688-basic-actions-in-the-file-manager-in-hostinger/)
- Actualizar las URL absolutas de la portada, incluidos el canonical, los metadatos sociales y el JSON-LD, así como `sitemap.xml` y `robots.txt`, a `https://mabelsanchezabogada.com/`. Cambiar el atributo `href` de `<base>` en `404.html` a `/` al alojar el sitio en la raíz del dominio definitivo.
- Cuando el dominio principal responda por HTTPS, configurar la redirección permanente de `mslegal.com` a `https://mabelsanchezabogada.com/` desde el proveedor que gestione ese dominio. Probar ambos dominios por HTTPS. [Redirecciones en Hostinger](https://www.hostinger.com/support/1583406-how-to-set-up-a-redirect-in-hostinger/)
- Probar una solicitud real con datos ficticios y confirmar su recepción en el buzón configurado en el servidor. Mantener el modo demostración en la vista previa.
- Al aprobar la indexación, retirar `noindex, nofollow` de `index.html` en el dominio final y conservar `noindex` en `404.html` y en los borradores legales. Mantener la etiqueta de la portada de revisión. En GitHub Pages, `robots.txt` queda en la subruta del repositorio. Los buscadores aplican el archivo servido en `/robots.txt` en la raíz del host definitivo. [Alcance de robots.txt](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec)
- Pegar el HTML de la portada en el modo de código del **Schema Markup Validator** para validar el vocabulario de `LegalService` y `FAQPage`. Usar la prueba de resultados enriquecidos para comprobar los tipos admitidos por Google. Google retiró los resultados enriquecidos de preguntas frecuentes en mayo de 2026. [Validador de Schema.org](https://validator.schema.org/) · [Prueba de Google](https://search.google.com/test/rich-results) · [Actualización de Google Search](https://developers.google.com/search/updates)
- Verificar el dominio final en Search Console con el registro DNS que indique Google. Para una propiedad de prefijo de URL que use verificación HTML, agregar la etiqueta de verificación con el token real. Después, enviar `sitemap.xml` desde **Sitemaps**. Actualizar `lastmod` con la fecha de cambios significativos de la portada. Las secciones de la landing forman parte de la misma URL. [Guía de sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- Preparar la Ficha de Empresa de Google con la cuenta de Mabel, verificar su elegibilidad y confirmar con ella los datos que se publicarán. Si el perfil ya existe, corresponde a su titular otorgar acceso de gestión. [Añadir o reclamar una ficha](https://support.google.com/business/answer/2911778) · [Elegibilidad y titularidad](https://support.google.com/business/answer/13763036)
