# Envío de consultas en Hostinger

El endpoint `hosting/contact.php` recibe el formulario bajo el mismo origen y envía la consulta al correo profesional mediante SMTP. Requiere PHP 8.1 o superior con OpenSSL y un buzón real. Mantén `display_errors` desactivado en la configuración de PHP de producción y `contactEndpoint` vacío en la demo de GitHub Pages.

1. Sube `hosting/contact.php` bajo `public_html/hosting/`.
2. Fuera de `public_html/`, crea un directorio `mabel-mailer/`, copia allí `composer.json` y ejecuta `composer install --no-dev --optimize-autoloader` desde ese directorio. Composer genera `mabel-mailer/vendor/autoload.php`. [Instalación oficial de PHPMailer](https://github.com/PHPMailer/PHPMailer#installation--loading)
3. En el directorio que contiene `public_html/`, crea `mabel-contact-config.php` con los datos definitivos. Limita la lectura al usuario de PHP y guarda el archivo fuera de Git y de cualquier carpeta pública. PHP también necesita permiso de escritura en ese directorio para el límite temporal de envíos.

```php
<?php
return [
    'origin' => 'https://mabelsanchezabogada.com',
    'smtp_host' => 'smtp.hostinger.com',
    'smtp_port' => '465',
    'smtp_encryption' => 'smtps',
    'smtp_user' => 'contacto@tu-dominio.example',
    'smtp_password' => 'REEMPLAZAR_EN_EL_SERVIDOR',
    'from' => 'contacto@tu-dominio.example',
    'to' => 'buzon-profesional@tu-dominio.example',
];
```

El origen debe coincidir con la URL final del sitio, incluyendo `www` si se usa y sin barra al final. Para Hostinger Email se puede usar el puerto 465 con `smtps` o el 587 con `starttls`. [Configuración oficial de Hostinger Email](https://www.hostinger.com/support/4305847-set-up-hostinger-email-on-your-applications-and-devices/)

Cada clave se puede definir como variable de entorno con el prefijo `MABEL_CONTACT_` y el nombre en mayúsculas, por ejemplo `MABEL_CONTACT_SMTP_PASSWORD`. Para rutas distintas a las de arriba, configura `MABEL_CONTACT_CONFIG` y `MABEL_CONTACT_AUTOLOAD` con rutas absolutas privadas.

4. En la configuración del sitio en Hostinger, asigna `./hosting/contact.php` a `contactEndpoint`. Envía una consulta ficticia y confirma que llega al buzón y que «Responder» apunta al correo de prueba.

El endpoint responde con JSON `{"ok":true}` al aceptar un envío y `{"ok":false}` ante un error. El límite temporal registra identificadores de red mediante HMAC y conteos de intentos en un archivo privado. El endpoint no almacena los datos del formulario en el servidor.
