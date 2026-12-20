# Luis Barber: reservas y panel privado

## Reservas que se guardan en Google Calendar

La web pública ya tiene configurado el enlace de reservas de Google Calendar. Al reservar un espacio desde esa agenda, Google lo bloquea en el calendario y envía la confirmación al cliente. La configuración acordada es ofrecer inicios cada hora, todos los días de 10:00 a 20:00, citas de 60 minutos y reservas hasta 14 días adelante. La última cita empezará a las 20:00 y terminará aproximadamente a las 21:00.

1. Inicia sesión en Google Calendar con la cuenta de Luis y edita la agenda existente, actualmente llamada «Agenda clientes». No crees una segunda agenda para evitar enlaces duplicados.
2. Cámbiale el nombre a «Cita Luis Barber» y verifica duración de 60 minutos, inicios diarios cada hora entre 10:00 y 20:00 (disponibilidad hasta las 21:00) y reservas hasta 14 días adelante.
3. Configura la zona horaria propia de la agenda como **America/Lima (GMT−05)**. La página de reserva puede mostrar a cada cliente su propia zona horaria local; confirma la configuración desde la agenda propietaria.
4. En las preguntas del formulario, solicita teléfono/WhatsApp y, si Calendar lo permite, el servicio que desea. Google recopila el nombre y correo para enviar la confirmación.
5. Revisa que la página muestre los horarios correctos. Si al guardar Google genera otro enlace, reemplaza `CALENDAR_BOOKING_URL` en `app.js`. Los enlaces `calendar.app.google` abren la agenda en una pestaña; un URL de inserción de `calendar.google.com` que termine en `/embed` se muestra dentro de la web. No hagas una reserva real de prueba.

Las solicitudes por WhatsApp siguen siendo una alternativa: Luis debe confirmar el horario y agregarlo manualmente al calendario. La web lo indica para no presentar una solicitud de WhatsApp como una cita confirmada.

## Panel privado de clientes

El panel no se publica en GitHub Pages ni tiene enlace desde la web de clientes. Usa una hoja de cálculo y una carpeta de Google Drive privadas.

1. En Google Drive, crea una hoja de cálculo nueva para Luis Barber.
2. En la hoja, abre **Extensiones → Apps Script**.
3. Reemplaza el contenido de `Código.gs` con `Code.gs` y crea un archivo HTML llamado exactamente `Index`, pegando `Index.html`.
4. Guarda. Ejecuta `setup` desde el editor y acepta los permisos de Google Sheets y Drive. La función crea las pestañas de clientes, atenciones, fotos y registro, y una carpeta privada para las fotos.
5. **Implementar → Nueva implementación → Aplicación web**. Elige **Ejecutar como: Usuario que accede a la aplicación web** y **Quién tiene acceso: Solo yo**. Esto permite validar la cuenta de Luis y mantiene el panel privado. Abre la URL `/exec` con la cuenta propietaria y guárdala como marcador privado. No la añadas a la web pública ni la compartas.
6. La primera autorización la debe completar Luis en su propia cuenta de Google. No compartas la contraseña por chat.

En cada ficha se guardan nombre, teléfono, correo opcional, última atención y próxima cita aproximada. El formulario de atención permite anotar servicio, detalle y sugerencia de próxima visita; Luis la ingresa manualmente. Las reservas de Calendar aparecen en el calendario, pero no se copian automáticamente a la hoja: registra al cliente en el panel cuando corresponda. Las fotos JPG, PNG o WEBP se guardan en la carpeta privada de Drive del cliente (máximo 8 MB); no se hacen públicas.

Registra o publica fotos de clientes solo con su autorización. No compartas la hoja ni la carpeta de Drive. La aplicación no reemplaza una política de privacidad, respaldo ni asesoría legal.

## Actualizar el panel

Cuando cambies el código, edita la implementación web existente, selecciona **Nueva versión** y vuelve a implementar. La URL `/exec` se conserva.
