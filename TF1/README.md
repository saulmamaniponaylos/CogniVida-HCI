# CogniVida · Versión final (TB2)

Landing page de **CogniVida** (ODS 3: Salud y Bienestar) con **acceso de demostración por perfil**:
adulto mayor con Deterioro Cognitivo Leve, cuidador familiar y profesional de la salud.
1ASI0784 HCI for UX Design · UPC · 2026-20.

| | Enlace |
|---|---|
| Landing (GitHub Pages) | https://saulmamaniponaylos.github.io/CogniVida-HCI/TF1/ |
| Pruebas de aceptación (PA-01 a PA-30) | https://saulmamaniponaylos.github.io/CogniVida-HCI/TF1/pruebas/ |

## Cómo probarla
1. Pulsa **Iniciar sesión** y elige un perfil.
2. Los datos de prueba ya están escritos; la contraseña de demostración es **1234**. Es un acceso simulado: no hay servidor ni seguridad real y no se deben ingresar datos reales.
3. Usa el menú del perfil y **Cerrar sesión** para probar otro.

## Alineación con los mockups (Capítulo IV)
- Acceso del adulto mayor según **AM-01** y del profesional según **WW-PS-01**.
- Adulto mayor (AM-02 a AM-14) y cuidador: formato de **celular** también en computadora, porque sus mockups son móviles.
- Profesional: formato de **escritorio** (WW-PS-02 a WW-PS-05), con descarga del reporte en PDF.
- Paleta de la guía de estilos (#2563EA, #17A34A, #F3C84B, #1E293B, #F9FAFB) y tipografía Inter.

## Estructura
```
TF1/
├── index.html         Landing pública, acceso y los tres módulos
├── recursos.html      Video y guía (usa ../videos/presentacion.mp4)
├── confirmacion.html
├── css/               estilos.css (base) y portal.css (acceso y formato por perfil)
├── js/                portal.js (acceso y vistas) y un archivo por módulo
├── imagenes/, iconos/
└── pruebas/           Pruebas de aceptación automatizadas
```
