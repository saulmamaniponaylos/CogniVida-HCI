"""
Importa las respuestas del formulario SUS (Microsoft Forms) a la plantilla
CogniVida_SUS_resultados_TF1.xlsx, hoja «Ingreso SUS» (TF1: 30 participantes, 3 segmentos).

Uso (en la terminal, dentro de la carpeta TF1/docs/validacion):
    python importar_forms.py "Respuestas_Forms.xlsx"

- Convierte «Totalmente en desacuerdo … Totalmente de acuerdo» en 1 … 5.
- Escribe un participante por fila (P1, P2, …) desde la fila 5.
- Si el formulario tiene la pregunta de filtrado «¿Cuál es tu perfil?» (Adulto mayor /
  Cuidador familiar / Profesional de la salud), copia el segmento a la columna P.
- No toca las fórmulas: el SUS, el Dashboard y los gráficos se recalculan al abrir en Excel.
- Antes de escribir guarda una copia de respaldo de la plantilla.
"""
import shutil
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

import openpyxl

PLANTILLA = Path(__file__).with_name('CogniVida_SUS_resultados_TF1.xlsx')
SEGMENTOS = {'adulto mayor': 'Adulto mayor', 'cuidador familiar': 'Cuidador familiar',
             'profesional de la salud': 'Profesional de la salud'}

ESCALA = {
    'totalmente en desacuerdo': 1, 'muy en desacuerdo': 1,
    'en desacuerdo': 2,
    'neutral': 3, 'ni de acuerdo ni en desacuerdo': 3,
    'de acuerdo': 4,
    'totalmente de acuerdo': 5, 'muy de acuerdo': 5,
}

def normalizar(texto):
    texto = str(texto or '').strip().lower()
    texto = unicodedata.normalize('NFD', texto)
    return ''.join(c for c in texto if unicodedata.category(c) != 'Mn')


def valor(celda):
    if celda is None or celda == '':
        return None
    if isinstance(celda, (int, float)) and 1 <= celda <= 5:
        return int(celda)
    t = normalizar(celda)
    if t[:1].isdigit() and 1 <= int(t[0]) <= 5:          # «4 - De acuerdo»
        return int(t[0])
    return ESCALA.get(t)


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        pass
    if len(sys.argv) < 2:
        sys.exit('Uso: python importar_forms.py "Respuestas_Forms.xlsx"')
    origen = Path(sys.argv[1])

    ws_in = openpyxl.load_workbook(origen, data_only=True).active
    datos = [fila for fila in ws_in.iter_rows(min_row=2, values_only=True)
             if not all(v in (None, '') for v in fila)]
    if not datos:
        sys.exit('El archivo no tiene respuestas.')

    # Las 10 afirmaciones SUS son las columnas cuyas respuestas son de la escala 1-5
    # (Totalmente en desacuerdo ... Totalmente de acuerdo), en el orden del formulario.
    columnas = []
    for j in range(ws_in.max_column):
        celdas = [fila[j] for fila in datos if j < len(fila) and fila[j] not in (None, '')]
        if celdas and all(isinstance(c, str) and valor(c) is not None for c in celdas):
            columnas.append(j)
    if len(columnas) != 10:
        sys.exit(f'Encontré {len(columnas)} columnas con respuestas de escala y deben ser 10. '
                 'Revisa que el formulario mantenga las 10 afirmaciones SUS originales.')

    # Columna de segmento: todas sus respuestas son uno de los tres segmentos
    col_segmento = None
    for j in range(ws_in.max_column):
        celdas = [fila[j] for fila in datos if j < len(fila) and fila[j] not in (None, '')]
        if celdas and all(normalizar(c) in SEGMENTOS for c in celdas):
            col_segmento = j
            break

    filas = [[valor(fila[c]) for c in columnas] for fila in datos]
    segmentos = [SEGMENTOS.get(normalizar(fila[col_segmento])) if col_segmento is not None else None for fila in datos]
    if len(filas) > 30:
        sys.exit('La plantilla admite hasta 30 participantes.')

    respaldo = PLANTILLA.with_name(f'respaldo_{datetime.now():%Y%m%d_%H%M%S}_{PLANTILLA.name}')
    shutil.copy2(PLANTILLA, respaldo)

    wb = openpyxl.load_workbook(PLANTILLA)
    ws = wb['Ingreso SUS']
    for r in range(5, 35):                       # limpiar solo las celdas de ingreso
        ws.cell(row=r, column=2).value = None
        ws.cell(row=r, column=16).value = None
        for c in range(3, 13):
            ws.cell(row=r, column=c).value = None

    incompletas = []
    for k, respuestas in enumerate(filas):
        r = 5 + k
        ws.cell(row=r, column=2).value = f'P{k + 1}'
        ws.cell(row=r, column=16).value = segmentos[k]
        for j, v in enumerate(respuestas):
            ws.cell(row=r, column=3 + j).value = v
        if None in respuestas:
            incompletas.append(f'P{k + 1}')

    wb.save(PLANTILLA)
    print(f'Listo: {len(filas)} participantes importados en «Ingreso SUS».')
    print(f'Respaldo de la plantilla anterior: {respaldo.name}')
    if incompletas:
        print('Respuestas incompletas o no reconocidas (no tendrán puntaje SUS):', ', '.join(incompletas))
    if col_segmento is None:
        print('Aviso: no encontré la pregunta de segmento; completa la columna P a mano.')
    else:
        from collections import Counter
        print('Participantes por segmento:', dict(Counter(segmentos)))
    print('Abre el Excel: el SUS, el Dashboard y los gráficos se actualizan solos.')


if __name__ == '__main__':
    main()
