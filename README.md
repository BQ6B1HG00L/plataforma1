# Buscador de Empleos — rama app-spanish

Esta rama contiene una versión lista para desplegar de la app (todo en español).

Archivos añadidos:
- index.html (interfaz en español)
- manifest.json (PWA)
- sw.js (service worker simple)
- Dockerfile (sirve los archivos estáticos con nginx, ajustado para Cloud Run)
- .dockerignore
- .github/workflows/deploy-cloudrun.yml (workflow para desplegar a Cloud Run)

Cómo desplegar manualmente con gcloud
1. Autenticar:
   gcloud auth login
2. Seleccionar proyecto:
   gcloud config set project YOUR_PROJECT_ID
3. Construir y enviar imagen (Cloud Build):
   gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/plataforma1:latest
4. Desplegar a Cloud Run:
   gcloud run deploy plataforma1 --image gcr.io/YOUR_PROJECT_ID/plataforma1:latest --region us-west2 --platform managed --allow-unauthenticated

Secrets necesarios para el workflow de GitHub Actions
- GCP_SA_KEY : JSON de la cuenta de servicio con permisos para Cloud Run y Cloud Build
- GCP_PROJECT_ID : id del proyecto GCP
- CLOUD_RUN_SERVICE : nombre del servicio Cloud Run (ej. plataforma1)
- CLOUD_RUN_REGION : región (ej. us-west2)

Notas y próximos pasos
- Añade icon-192.png e icon-512.png si deseas los iconos PWA.
- Revisa y actualiza el nombre del servicio en los secretos si usas otro.
- Si quieres que el formulario envíe postulaciones a un backend (email, webhook, Google Sheets), dime y lo integro.
