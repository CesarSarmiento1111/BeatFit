# BeatFit Frontend

Frontend en React + Vite para autenticacion contra Componente A (FastAPI).

## Lo implementado hasta ahora

- Pantalla de autenticacion con 2 modos: login y registro.
- Prueba sin registro con selección de modo y actividad, limitada a cinco canciones.
- Validaciones en frontend:
  - Registro: `firstName`, `lastName`, `email`, `password`.
  - Login: `email`, `password`.
  - Email valido y password de minimo 6 caracteres.
- Integracion con backend:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
- Manejo de errores del backend (`message` y `details`).
- Persistencia de sesion en `localStorage` (`fitbeat-user`).
- Ruta protegida `/dashboard` y redireccion si no hay sesion.
- Logout con limpieza de sesion local.
- Reproductor para el catálogo y audio servidos por el music-service Go desde la biblioteca del servidor.
- Modos manual y wearable con BPM manuales o automáticos y selección musical por zonas de 10 BPM con histéresis.
- La reproducción y la simulación no requieren Spotify ni conexión con el servicio de música.

## Como probarlo

1. Instala dependencias:

```bash
npm install
```

2. Configura las URLs de los servicios (opcional):

```bash
# archivo .env
VITE_AUTH_API_URL=http://localhost:8000
VITE_MUSIC_API_URL=http://localhost:8081
```

Si no configuras `.env`, el frontend usa el mismo host desde el que abriste la página. Así funciona tanto en `localhost` como desde otro equipo de la red local.

3. Levanta el frontend:

```bash
npm run dev
```

4. Flujo de prueba:

- Abre la URL de Vite (normalmente `http://localhost:5173`).
- Prueba registro con datos validos.
- Verifica que redirige a `/dashboard`.
- Inicia entrenamiento; no es necesario conectar Spotify.
- Elige el modo manual o wearable y después el tipo de actividad.
- El reproductor consulta la biblioteca del servidor automáticamente. En Windows, la ruta predeterminada del proceso servidor es `%USERPROFILE%\Music\FitBeat`; esa ruta no se muestra en la interfaz del usuario.
- El administrador del servidor puede añadir MP3, WAV u otros formatos compatibles a la biblioteca; pulsa “Actualizar” (o espera el refresco automático).
- Reproduce, pausa, cambia de pista y ajusta el volumen.
- Mueve el control de BPM (por ejemplo, de 90 a 100), comprueba que el pulso y el rango cambian al instante y que la canción actual termina antes de adaptar la siguiente. Los nombres que incluyan un tempo como `145bpm` ayudan a clasificar con más precisión.
- Activa la variación automática en modo wearable para simular cambios graduales.
- Recarga la pagina y confirma que mantiene sesion.
- Cierra sesion y confirma que vuelve al login.
- Prueba datos invalidos para ver mensajes de validacion y errores de API.

## Scripts

- `npm run dev`: desarrollo.
- `npm run build`: build de produccion.
- `npm run preview`: previsualizar build.
