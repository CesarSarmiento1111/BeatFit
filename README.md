# BeatFit

### Team members

- Julio Cesar Albadan Sarmiento 
- Alejandro Argüello Muñoz
- Angie Gabriela Mesa Cardenas
- Juan Camilo Páez Guaspud 

## Software System
### Name
- BeatFit

### Description
- BeatFit es una plataforma fitness que acompaña el entrenamiento con música de una biblioteca configurada en el servidor. El reproductor obtiene su catálogo automáticamente y adapta la siguiente canción a la frecuencia cardíaca simulada. No requiere cuenta ni conexión con Spotify.


## Instructions for deploying the software system locally.

### Requisitos previos:
- Docker Desktop instalado y corriendo

### Paso a paso:
1. Clonar el repositorio y configurar variables de entorno
Crear un archivo `.env` en la raíz a partir de `.env.example`. 

2. Levantar todos los servicios con el comando: docker-compose up --build

3. Verificar que todo esté corriendo docker-compose ps

### Flujo:
1. Abrir http://localhost:5173 (frontend web)
2. Registrarse o iniciar sesión
3. Iniciar un entrenamiento desde el dashboard
4. Elegir modo manual o wearable y luego una actividad
5. El reproductor obtiene automáticamente las canciones desde la biblioteca configurada en el servidor
