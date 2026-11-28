// ==========================================================
// CogniVida - Pruebas de aceptación automatizadas (TF1)
// Carga index.html en un iframe, ejecuta la acción de prueba de cada
// HU core y compara el resultado obtenido con el esperado.
// ==========================================================
(function () {
  const marco = document.querySelector('#landing');
  const cuerpo = document.querySelector('#resultados tbody');
  const resumen = document.querySelector('#resumen');
  const espera = ms => new Promise(r => setTimeout(r, ms));

  let d, w;   // documento y ventana de la landing
  const $ = s => d.querySelector(s);
  const $$ = s => [...d.querySelectorAll(s)];
  const escribir = (sel, valor) => { const el = $(sel); el.value = valor; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const enviar = sel => $(sel).dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const texto = sel => ($(sel) ? $(sel).textContent.trim().replace(/\s+/g, ' ') : '');

  // Cada caso: id, HU, criterio, acción, esperado y la comprobación (devuelve [cumple, obtenido])
  const CASOS = [
    { id: 'PA-01', hu: 'HU-002', ca: 'CA01', accion: 'Abrir «Mi día» y revisar los accesos', esperado: 'Cinco accesos grandes con texto que llevan a secciones existentes',
      prueba: async () => { const a = $$('.acceso'); const ok = a.length === 5 && a.every(x => x.textContent.trim().length > 3 && $(x.getAttribute('href'))); return [ok, a.length + ' accesos válidos: ' + a.map(x => x.textContent.trim()).join(', ')]; } },
    { id: 'PA-02', hu: 'HU-003', ca: 'CA01', accion: 'Consultar las actividades de hoy', esperado: 'Fecha actual completa y actividades ordenadas por hora',
      prueba: async () => { const h = $$('#lista-actividades .actividad-hora').map(x => x.dataset.hora); const ord = h.join() === h.slice().sort().join(); return [ord && h.length > 0 && texto('#fecha-hoy').length > 10, texto('#fecha-hoy') + ' · ' + h.join(', ')]; } },
    { id: 'PA-03', hu: 'HU-004', ca: 'CA01', accion: 'Pulsar «Ver actividad» en la primera actividad', esperado: 'Se muestran objetivo y pasos antes de comenzar',
      prueba: async () => { $('[data-ver]').click(); await espera(100); const pasos = $$('#detalle-pasos li').length; return [pasos >= 3 && !texto('#detalle-titulo').startsWith('Elige'), texto('#detalle-titulo') + ' · ' + pasos + ' pasos']; } },
    { id: 'PA-04', hu: 'HU-005', ca: 'CA01-CA03', accion: 'Esperar el recordatorio y pulsar «Cerrar»', esperado: 'Aparece el banner amarillo con actividad y hora; «Cerrar» lo oculta',
      prueba: async () => { await espera(3300); const vis = $('#banner-actividad').classList.contains('mostrar'); $('#btn-cerrar-banner').click(); await espera(50); const oculto = !$('#banner-actividad').classList.contains('mostrar'); return [vis && oculto, (vis ? 'Banner visible: «' + texto('#banner-actividad p') + '»' : 'Banner no apareció') + (oculto ? ' · se ocultó al cerrar' : '')]; } },
    { id: 'PA-05', hu: 'HU-006', ca: 'CA01', accion: 'Pulsar «Marcar como completada» en una actividad', esperado: 'La actividad pasa a «Completada» y se actualiza el avance',
      prueba: async () => { const b = $('[data-hecha]'); const id = b.dataset.hecha; b.click(); await espera(50); const est = $('[data-hecha="' + id + '"]').closest('li').querySelector('.actividad-estado').textContent.trim(); return [est.includes('Completada') && texto('#avance-hoy').startsWith('Llevas 1'), est + ' · ' + texto('#avance-hoy')]; } },
    { id: 'PA-06', hu: 'HU-007', ca: 'CA01-CA03', accion: 'Elegir cada día en el selector de la rutina', esperado: 'Muestra las actividades del día elegido o el aviso si no tiene',
      prueba: async () => { const chips = $$('.chip-dia'); let vacio = '', lleno = 0; for (const c of chips) { c.click(); await espera(20); if ($('#rutina-dia .vacio')) vacio = texto('#rutina-dia'); else lleno++; } return [chips.length === 7 && lleno > 0 && vacio.startsWith('No tienes'), chips.length + ' días · ' + lleno + ' con actividades · «' + vacio + '»']; } },
    { id: 'PA-07', hu: 'HU-008', ca: 'CA01-CA03', accion: 'Solicitar apoyo sin conexión simulada, luego reintentar con conexión', esperado: 'Muestra el error con «Reintentar» y luego «Solicitud enviada»',
      prueba: async () => { $('#btn-solicitar-apoyo').click(); $('#simular-sin-conexion').checked = true; $('#btn-enviar-solicitud').click(); const err = texto('#mensaje-apoyo'); const reint = $('#btn-enviar-solicitud').textContent; $('#simular-sin-conexion').checked = false; $('#btn-enviar-solicitud').click(); const ok = texto('#mensaje-apoyo'); return [err.startsWith('No pudimos') && reint === 'Reintentar' && ok.startsWith('Solicitud enviada'), '«' + err.slice(0, 32) + '…» → «' + ok + '»']; } },
    { id: 'PA-08', hu: 'HU-011', ca: 'CA01', accion: 'Consultar «Mi progreso de la semana»', esperado: 'Siete barras por día y un resumen del avance',
      prueba: async () => { const n = $$('#progreso-am .dia-barra').length; return [n === 7 && texto('#mensaje-progreso').includes('Completaste'), n + ' barras · ' + texto('#mensaje-progreso')]; } },
    { id: 'PA-09', hu: 'HU-012', ca: 'CA01-CA02', accion: 'Elegir «Atención» y pulsar «Escuchar instrucciones»', esperado: 'El botón cambia a «Reproduciendo…» y se lee el texto',
      prueba: async () => { if (!('speechSynthesis' in w)) return [!$('#aviso-voz').hidden, 'Navegador sin voz: se muestra el aviso']; $('#atencion').checked = true; $('#btn-escuchar').click(); await espera(600); const t = texto('#texto-btn-audio'); const hablando = w.speechSynthesis.speaking; const ok = t.startsWith('Reproduciendo') || hablando; w.speechSynthesis.cancel(); return [ok, 'Botón: «' + t + '» · lectura en voz alta activa: ' + (hablando ? 'sí' : 'no')]; } },
    { id: 'PA-10', hu: 'HU-013', ca: 'CA01', accion: 'Elegir «Atención» en el orientador', esperado: 'Se muestra la descripción y el nivel del ejercicio elegido',
      prueba: async () => { $('#atencion').checked = true; const vis = w.getComputedStyle($('.respuesta.atencion')).display !== 'none'; return [vis, vis ? 'Panel visible: ' + texto('.respuesta.atencion h3') : 'Panel oculto']; } },
    { id: 'PA-11', hu: 'HU-014', ca: 'CA01-CA03', accion: 'Pulsar «Terminar» sin responder; luego responder bien y terminar', esperado: 'Aviso amable; luego «¡Actividad completada!» con «3 de 3 aciertos»',
      prueba: async () => { $('#btn-terminar').click(); const aviso = texto('#aviso-ejercicio'); const correcta = $('#pregunta-dia').dataset.correcta; $$('#opciones-dia input').find(i => i.value === correcta).checked = true; $('#p2-peru').checked = true; $('#p3-desayuno').checked = true; $('#btn-terminar').click(); const res = !$('#resultado-ejercicio').hidden; return [aviso.startsWith('Te falta') && res && texto('#aciertos') === '3', '«' + aviso.slice(0, 40) + '…» → ' + texto('.puntaje')]; } },
    { id: 'PA-12', hu: 'HU-018', ca: 'CA01', accion: 'Revisar «Progreso de Elena» en el panel del cuidador', esperado: 'Resumen del día y estado por dominio con texto, no solo color',
      prueba: async () => { const items = $$('.semaforo li'); return [items.length === 3 && texto('#progreso-hoy-cuidador').includes(' de '), texto('#progreso-hoy-cuidador') + ' · ' + items.length + ' dominios']; } },
    { id: 'PA-13', hu: 'HU-021', ca: 'CA01-CA02', accion: 'Agregar contacto con celular inválido y luego válido', esperado: 'Rechaza el número inválido; agrega el válido con botón «Llamar»',
      prueba: async () => { const antes = $$('#lista-sos li').length; escribir('#sos-nombre', 'Carmen'); escribir('#sos-relacion', 'Hermano/a'); escribir('#sos-telefono', '12345'); enviar('#form-sos'); const err = texto('#msg-sos'); escribir('#sos-nombre', 'Carmen'); escribir('#sos-relacion', 'Hermano/a'); escribir('#sos-telefono', '912345678'); enviar('#form-sos'); const n = $$('#lista-sos li').length; return [err.includes('9 dígitos') && n === antes + 1, '«' + err + '» → ' + n + ' contactos']; } },
    { id: 'PA-14', hu: 'HU-022', ca: 'CA01-CA02', accion: 'En «Nueva rutina», programar sin días y luego con días', esperado: 'Pide marcar un día; luego lo agrega a la lista y al calendario',
      prueba: async () => { const antes = $$('#lista-recordatorios li').length; escribir('#rec-actividad', 'Hidratación'); escribir('#rec-hora', '11:00'); enviar('#form-recordatorio'); const err = texto('#msg-recordatorio'); escribir('#rec-actividad', 'Hidratación'); escribir('#rec-hora', '11:00'); $$('input[name="rec-dia"]')[0].checked = true; enviar('#form-recordatorio'); const n = $$('#lista-recordatorios li').length; const cal = texto('#calendario-semana').includes('Hidratación'); return [err.includes('al menos un día') && n === antes + 1 && cal, '«' + err + '» → ' + n + ' recordatorios · en calendario: ' + (cal ? 'sí' : 'no')]; } },
    { id: 'PA-15', hu: 'HU-023', ca: 'CA01-CA02', accion: 'Recibir la solicitud enviada en PA-07 y pulsar «Atender»', esperado: 'La solicitud aparece en el panel y pasa a «Atendida»',
      prueba: async () => { const li = $('#lista-solicitudes .solicitud'); if (!li) return [false, 'No llegó la solicitud']; li.querySelector('[data-atender]').click(); const est = li.querySelector('.estado-solicitud').textContent; return [est.includes('Atendida'), texto('#lista-solicitudes .solicitud-titulo') + ' · ' + est]; } },
    { id: 'PA-16', hu: 'HU-026', ca: 'CA01-CA03', accion: 'Pulsar «Simular 30 minutos sin actividad»', esperado: 'Alerta con la actividad pendiente, su hora y acceso al detalle',
      prueba: async () => { $('#btn-simular-omision').click(); const vis = !$('#alerta-omision').hidden; return [vis && texto('#texto-omision').includes('no inició') && $('#alerta-omision a[href="#cuidador-rutinas"]') !== null, texto('#texto-omision')]; } },
    { id: 'PA-17', hu: 'HU-027', ca: 'CA01-CA03', accion: 'Confirmar la toma del medicamento', esperado: 'Ventana con hora actual; queda «Administrado», botón deshabilitado y registro en bitácora',
      prueba: async () => { $('#btn-confirmar-toma').click(); const abierto = $('#dialogo-toma').open; const hora = texto('#hora-toma'); $('#btn-dialogo-confirmar').click(); return [abierto && texto('#estado-medicamento').includes('Administrado') && $('#btn-confirmar-toma').disabled && $$('#historial-tomas li:not(.vacio)').length === 1, 'Hora ' + hora + ' · ' + texto('#estado-medicamento')]; } },
    { id: 'PA-18', hu: 'HU-028', ca: 'CA01-CA02', accion: 'Guardar turnos con días libres y luego completos', esperado: 'Advierte los días sin responsable; luego confirma la semana completa',
      prueba: async () => { $('#btn-guardar-turnos').click(); const aviso = texto('#msg-turnos'); $$('#tabla-turnos select').forEach(s => { if (!s.value) s.value = 'Rosa'; }); $('#btn-guardar-turnos').click(); return [aviso.includes('faltan') && texto('#msg-turnos').startsWith('Turnos guardados. Toda'), '«' + aviso.slice(0, 50) + '…» → «' + texto('#msg-turnos') + '»']; } },
    { id: 'PA-19', hu: 'HU-029', ca: 'CA01-CA02', accion: 'Registrar cita con fecha pasada y luego una teleconsulta válida', esperado: 'Rechaza la fecha pasada; agrega la cita con «Unirse a la teleconsulta»',
      prueba: async () => { const antesTele = $$('#lista-citas [data-tele]').length; escribir('#cita-fecha', '2020-01-01'); escribir('#cita-hora', '09:00'); escribir('#cita-especialidad', 'Geriatría'); $$('input[name="cita-modalidad"]')[1].checked = true; enviar('#form-cita'); const err = texto('#msg-cita'); const f = new Date(); f.setDate(f.getDate() + 2); const iso = f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0'); escribir('#cita-fecha', iso); escribir('#cita-hora', '09:00'); escribir('#cita-especialidad', 'Geriatría'); $$('input[name="cita-modalidad"]')[1].checked = true; enviar('#form-cita'); const tele = $$('#lista-citas [data-tele]').length === antesTele + 1; return [err.includes('anterior a hoy') && tele, '«' + err + '» → teleconsulta: ' + (tele ? 'sí' : 'no')]; } },
    { id: 'PA-20', hu: 'HU-030', ca: 'CA01-CA02', accion: 'Guardar observación sin ánimo y luego completa', esperado: 'Pide elegir el ánimo; luego la agrega a la línea de tiempo',
      prueba: async () => { escribir('#animo-nota', 'Estuvo tranquila después de caminar.'); enviar('#form-animo'); const err = texto('#msg-animo'); $$('input[name="animo"]')[0].checked = true; escribir('#animo-nota', 'Estuvo tranquila después de caminar.'); enviar('#form-animo'); const n = $$('#lista-animo li:not(.vacio)').length; return [err.startsWith('Elige') && n === 1, '«' + err + '» → ' + n + ' observación']; } },
    { id: 'PA-21', hu: 'HU-032', ca: 'CA01-CA03', accion: 'Revisar el calendario tras cambiar turnos y citas', esperado: 'Siete días con turno, recordatorios y citas sincronizados',
      prueba: async () => { const dias = $$('.cal-dia').length; const libres = $$('.cal-turno.libre').length; const rec = texto('#calendario-semana').includes('Hidratación'); return [dias === 7 && libres === 0 && rec, dias + ' días · ' + libres + ' sin responsable · recordatorio de PA-14 visible: ' + (rec ? 'sí' : 'no') + ' · ' + $$('.cal-item').length + ' eventos']; } },
    { id: 'PA-22', hu: 'HU-033', ca: 'CA01-CA03', accion: 'Buscar «0987654» y luego «zzz»', esperado: 'Encuentra a los pacientes cuyo DNI coincide; sin coincidencias muestra aviso',
      prueba: async () => { escribir('#buscar-paciente', '0987654'); const uno = $$('#lista-pacientes .paciente').length; const nombre = texto('.paciente-nombre'); escribir('#buscar-paciente', 'zzz'); const msg = texto('#conteo-pacientes'); escribir('#buscar-paciente', ''); return [uno === 2 && msg.startsWith('No se encontraron'), uno + ' resultados; el primero: ' + nombre + ' · «' + msg + '»']; } },
    { id: 'PA-23', hu: 'HU-042', ca: 'CA01-CA02', accion: 'Filtrar por adherencia «Bajo»', esperado: 'Solo pacientes de adherencia baja con etiqueta de texto «Riesgo alto»',
      prueba: async () => { escribir('#filtro-adherencia', 'Bajo'); const b = $$('#lista-pacientes .badge').map(x => x.textContent); escribir('#filtro-adherencia', 'todas'); return [b.length > 0 && b.every(x => x.includes('Riesgo alto')), b.join(' | ')]; } },
    { id: 'PA-24', hu: 'HU-034', ca: 'CA01', accion: 'Pulsar «Ver historial» de Elena Ramos (DNI 09876543)', esperado: 'Dashboard con cuatro métricas estructuradas',
      prueba: async () => { $('[data-dni="09876543"]').click(); await espera(50); const m = $$('#metricas .metrica'); return [m.length === 4, m.map(x => x.textContent).join(' · ')]; } },
    { id: 'PA-25', hu: 'HU-035', ca: 'CA01-CA02', accion: 'Ver la evolución de Elena (30 días)', esperado: 'Gráfico con líneas de memoria y atención y tabla equivalente',
      prueba: async () => { const l = $$('#grafico-evolucion .g-memoria, #grafico-evolucion .g-atencion').length; const filas = $$('#tabla-evolucion tr').length; return [l === 2 && filas > 1, l + ' líneas · tabla con ' + (filas - 1) + ' sesiones']; } },
    { id: 'PA-26', hu: 'HU-036', ca: 'CA01-CA03', accion: 'Abrir a Julio Vargas con periodo de 7 días; luego 3 meses', esperado: 'Sin sesiones muestra aviso; con 3 meses dibuja el gráfico',
      prueba: async () => { $('[data-dni="06543210"]').click(); $$('input[name="periodo"]')[0].checked = true; $$('input[name="periodo"]')[0].dispatchEvent(new w.Event('change')); const vacio = !$('#grafico-vacio').hidden; $$('input[name="periodo"]')[2].checked = true; $$('input[name="periodo"]')[2].dispatchEvent(new w.Event('change')); const graf = !$('#grafico-evolucion').hidden; $$('input[name="periodo"]')[1].checked = true; return [vacio && graf, '7 días: ' + (vacio ? 'aviso sin sesiones' : 'sin aviso') + ' · 3 meses: ' + (graf ? 'gráfico' : 'sin gráfico')]; } },
    { id: 'PA-27', hu: 'HU-038', ca: 'CA01-CA02', accion: 'Abrir a Elena Ramos (DNI 09876543) y ver «Contexto familiar»', esperado: 'Alerta clínica por tres caídas seguidas en memoria',
      prueba: async () => { $('[data-dni="09876543"]').click(); await espera(30); return [!$('#alerta-clinica').hidden && texto('#alerta-texto').startsWith('Tendencia a la baja'), texto('#alerta-texto')]; } },
    { id: 'PA-28', hu: 'HU-045', ca: 'CA01-CA02', accion: 'Pulsar «Marcar alerta como revisada»', esperado: 'La alerta cambia a «Verificada / revisada» con fecha y médico',
      prueba: async () => { $('#btn-revisado').click(); return [texto('#estado-alerta').includes('Verificada') && $('#btn-revisado').hidden, texto('#estado-alerta')]; } },
    { id: 'PA-29', hu: 'HU-046', ca: 'CA01-CA02', accion: 'Guardar anotación corta y luego completa', esperado: 'Rechaza la corta; guarda la completa con fecha',
      prueba: async () => { escribir('#nota-medica', 'Ok'); enviar('#form-nota'); const err = texto('#msg-nota'); escribir('#nota-medica', 'Aumentar ejercicios de memoria a 4 por semana.'); enviar('#form-nota'); const n = $$('#lista-notas li:not(.vacio)').length; return [err.includes('10 caracteres') && n === 1, '«' + err + '» → ' + n + ' anotación']; } },
    { id: 'PA-30', hu: 'HU-039', ca: 'CA01-CA02', accion: 'Pulsar «Exportar reporte PDF» y luego «Descargar reporte PDF»', esperado: 'Se abre la ventana de contenido y se genera un archivo PDF',
      prueba: async () => { let blob = null; const original = w.URL.createObjectURL; w.URL.createObjectURL = b => { blob = b; return '#'; }; $('#btn-exportar').click(); const abierta = $('#dlg-exportar').open; $('#btn-descargar').click(); w.URL.createObjectURL = original; const cab = blob ? (await blob.text()).slice(0, 8) : ''; const m = texto('#msg-exportar'); $('#dlg-exportar').close(); return [abierta && cab.startsWith('%PDF-1.4') && m.startsWith('Reporte descargado'), m + ' · ' + (blob ? blob.size : 0) + ' bytes']; } },
  ];

  async function ejecutar() {
    try { ['cognivida-tamano'].forEach(k => localStorage.removeItem(k)); Object.keys(localStorage).filter(k => k.startsWith('cognivida-hechas')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* sin almacenamiento */ }
    marco.src = '../index.html';
    await new Promise(r => marco.addEventListener('load', r, { once: true }));
    d = marco.contentDocument; w = marco.contentWindow;
    await espera(300);
    const resultados = [];
    for (const c of CASOS) {
      let cumple = false, obtenido = '';
      try { [cumple, obtenido] = await c.prueba(); } catch (e) { obtenido = 'Error: ' + e.message; }
      resultados.push({ id: c.id, hu: c.hu, ca: c.ca, accion: c.accion, esperado: c.esperado, obtenido, estado: cumple ? 'Cumple' : 'No cumple' });
      const tr = document.createElement('tr');
      tr.className = cumple ? 'ok' : 'falla';
      [c.id, c.hu, c.ca, c.accion, c.esperado, obtenido, cumple ? 'Cumple' : 'No cumple'].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
      });
      cuerpo.appendChild(tr);
    }
    const ok = resultados.filter(r => r.estado === 'Cumple').length;
    resumen.textContent = ok + ' de ' + resultados.length + ' HU cumplen · ' + new Date().toLocaleString('es-PE') + ' · ' + navigator.userAgent.split(') ')[0] + ')';
    window.resultadosPruebas = resultados;
  }
  document.querySelector('#btn-ejecutar').addEventListener('click', function () {
    this.disabled = true;
    cuerpo.innerHTML = '';
    resumen.textContent = 'Ejecutando…';
    ejecutar();
  });
})();
