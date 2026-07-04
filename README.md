# Buscador de Empleos — rama app-spanish (actualizado)

Se aplicaron correcciones para eliminar errores comunes en el despliegue y ejecución.

Cambios principales:
- package.json actualizado con dependencias y engines node >= 18.
- server/index.js: mejor manejo de SendGrid, Google Sheets, Twilio y webhook; validaciones y mensajes de error claros.
- Dockerfile: usa node:18 y npm install --production para evitar fallos si no existe package-lock.json.
- sw.js y manifest.json: eliminadas referencias a archivos no incluidos (favicon, icons) para evitar 404 en cache.

Variables de entorno requeridas (añadir en Settings > Secrets o exportar localmente):
- SENDGRID_API_KEY  (opcional, si no lo configuras los envíos por email fallarán)
- SENDGRID_FROM     (opcional; si no se da, se usará CONTACT_EMAIL como remitente)
- CONTACT_EMAIL     (email destino para las postulaciones)
- GOOGLE_SA_KEY     (JSON del service account; puede ser raw JSON o base64)
- SHEET_ID          (ID de la Google Sheet; compartir la hoja con client_email del service account)
- TWILIO_SID
- TWILIO_TOKEN
- TWILIO_WHATSAPP_FROM (formato: whatsapp:+123...)
- DESTINO_WHATSAPP      (formato: whatsapp:+58...)
- WEBHOOK_URL
- GCP_SA_KEY, GCP_PROJECT_ID, CLOUD_RUN_SERVICE, CLOUD_RUN_REGION (para workflow/Cloud Run deploy)

Notas importantes:
- Asegúrate de que la Google Sheet tenga una pestaña llamada "Sheet1" y que el service account tenga permiso de edición.
- Para SendGrid, el remitente (SENDGRID_FROM) deberá estar verificado en SendGrid o pertenecer a un dominio verificado.
- Node >= 18 es requerido en producción para que fetch esté disponible.

Cómo probar localmente:
1. Instala dependencias:
   npm install
2. Exporta variables de entorno necesarias (al menos CONTACT_EMAIL y SENDGRID_API_KEY si pruebas email).
3. Ejecuta:
   npm start
4. Abre http://localhost:8080 y prueba "Postularme" en una oferta. También puedes probar con curl:
   curl -X POST http://localhost:8080/apply -H "Content-Type: application/json" -d '{"jobId":"job-1","name":"Lorvin","email":"l@example.com","phone":"0424","message":"Me interesa"}'

Si quieres que añada icons placeholder y un favicon, o que agregue reCAPTCHA/rate limiting, dime y lo incluyo.
