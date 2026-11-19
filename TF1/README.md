# CogniVida · TF1 (Trabajo Final TB2)

Versión final de **CogniVida**, landing page de estimulación cognitiva y monitoreo en el hogar
para adultos mayores con Deterioro Cognitivo Leve, sus cuidadores familiares y profesionales de la salud.
**ODS 3: Salud y Bienestar** · 1ASI0784 HCI for UX Design · UPC · 2026-20.

| | Enlace |
|---|---|
| Landing page (GitHub Pages) | https://saulmamaniponaylos.github.io/CogniVida-HCI/TF1/ |
| Pruebas de aceptación (PA-01 a PA-30) | https://saulmamaniponaylos.github.io/CogniVida-HCI/TF1/pruebas/ |
| Repositorio | https://github.com/saulmamaniponaylos/CogniVida-HCI |

## Estructura

```
TF1/
├── index.html            Landing con los tres módulos y las 30 HU core
├── recursos.html         Video y guía de uso (usa ../videos/presentacion.mp4 de la raíz)
├── confirmacion.html     Confirmación de la solicitud (HU-008)
├── css/estilos.css       Paleta AAA, componentes y media queries (900, 600, 400 y 360 px)
├── js/                   Un archivo por módulo, JavaScript puro con defer
├── imagenes/, iconos/    Recursos gráficos y favicon
├── pruebas/              Pruebas de aceptación automatizadas (abrir y pulsar «Ejecutar»)
└── docs/
    ├── Informe_Final_CogniVida_TF1.docx / .pdf
    ├── Presentacion_Final_CogniVida_TF1.pptx / .pdf
    ├── upc-pre-202620-1ASI0784-15280-CogniVida-Participacion-TB2.docx
    ├── capturas/         Capturas de escritorio y celular usadas en el informe
    └── validacion/       Protocolo, Excel SUS por segmento, importador de Forms y QR
```

`TF1` no contiene videos ni otros archivos multimedia pesados.

## 30 HU core implementadas

| Módulo | HU | Archivo |
|---|---|---|
| Adulto mayor (11) | HU-002, 003, 004, 005, 006, 007, 008, 011, 012, 013, 014 | adulto.js, recordatorio.js, apoyo.js, voz.js, resultado.js |
| Cuidador familiar (10) | HU-018, 021, 022, 023, 026, 027, 028, 029, 030, 032 | cuidador.js, medicamento.js |
| Profesional de la salud (9) | HU-033, 034, 035, 036, 038, 039, 042, 045, 046 | profesional.js |

HU-016 (tamaño de letra, `tamano.js`) se mantiene como apoyo de accesibilidad, pero no se cuenta entre las 30
porque el Final Project Handbook excluye las preferencias visuales.

Las acciones son simulaciones con datos de ejemplo: no hay servidor. Solo el avance del día y el tamaño de letra
se guardan en `localStorage` del navegador.

## Validación con usuarios

Pendiente de ejecución: 30 participantes (10 por segmento). Usar `docs/validacion/Protocolo_Validacion_Usuarios_TF1.docx`
y, al terminar, importar las respuestas de Forms:

```
cd TF1/docs/validacion
python importar_forms.py "Respuestas_Forms.xlsx"
```

## Entrega en el Aula Virtual

Renombrar según la sección VII del Handbook: `upc-pre-202620-1ASI0784-15280-CogniVida-Informe-TB2` (.docx y .pdf)
y `upc-pre-202620-1ASI0784-15280-CogniVida-Presentacion-TB2` (.pptx y .pdf).
