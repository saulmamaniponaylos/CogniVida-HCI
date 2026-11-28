// ==========================================================
// CogniVida - cuidador.js (TF1)
// Módulo del cuidador familiar: «Panel del cuidador»
//   HU-018 Visualización simplificada del progreso cognitivo
//   HU-021 Directorio de contactos de emergencia (SOS)
//   HU-022 Programación de recordatorios de rutinas
//   HU-023 Recepción y gestión de la solicitud de apoyo
//   HU-026 Notificación de omisión de rutina o inactividad
//   HU-028 Asignación y relevo de turnos de cuidado
//   HU-029 Avisos de citas médicas y teleconsulta
//   HU-030 Registro de observaciones de estado de ánimo
//   HU-032 Calendario consolidado de cuidados familiares
// Simulación: los datos viven solo en esta visita (no se envían ni se guardan).
// ==========================================================
(function () {
  const panel = document.querySelector('#cuidador');
  if (!panel) return;

  // Ícono de línea del sprite de index.html
  const ico = n => '<svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  // Fecha local en formato AAAA-MM-DD (toISOString usaría UTC y en Perú cambiaría el día de noche)
  const isoLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const DIAS = ['Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.', 'Dom.'];
  const FAMILIARES = ['Diego', 'Carmen', 'Rosa'];
  const horaActual = () => new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

  // Estado compartido del panel (alimenta el calendario consolidado, HU-032)
  const estado = {
    turnos: ['Diego', 'Diego', 'Carmen', 'Carmen', 'Rosa', '', ''],
    recordatorios: [
      { actividad: 'Medicación (Donepezilo)', hora: '08:00', dias: [0, 1, 2, 3, 4, 5, 6] },
      { actividad: 'Hidratación y caminata ligera', hora: '10:00', dias: [0, 2, 4] },
      { actividad: 'Almuerzo saludable', hora: '13:30', dias: [0, 1, 2, 3, 4] },
    ],
    citas: [(function () {   // ejemplo del mockup: teleconsulta geriátrica de mañana
      const f = new Date(); f.setDate(f.getDate() + 1);
      return { fecha: f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0'), hora: '16:30', especialidad: 'Geriatría RIS Lima', modalidad: 'Teleconsulta', medico: 'Con Dr. Ricardo Galleno · evaluación mensual' };
    })()],
  };

  // Utilidad: mensaje de estado bajo un formulario
  function avisar(el, texto, error) {
    el.textContent = texto;
    el.classList.toggle('error', !!error);
  }

  // Ventanas: abrir, cerrar y avisar el resultado en la tarjeta
  document.querySelectorAll('#cuidador [data-abrir]').forEach(b => b.addEventListener('click', () => document.querySelector(b.dataset.abrir).showModal()));
  document.querySelectorAll('#cuidador dialog').forEach(d => d.addEventListener('click', e => { if (e.target.closest('[data-cerrar]')) d.close(); }));
  function exito(form, idAviso, texto) {
    const d = form.closest('dialog');
    if (d && d.open) d.close();
    document.querySelector(idAviso).textContent = texto;
  }

  // ---------- HU-018: progreso simplificado ----------
  const progresoHoy = document.querySelector('#progreso-hoy-cuidador');
  function pintarResumen(resumen) {
    if (!resumen || !progresoHoy) return;
    progresoHoy.textContent = 'Hoy Elena completó ' + resumen.hechas + ' de ' + resumen.total + ' actividades.';
    document.querySelector('#pct-hoy-cuidador').textContent = Math.round(resumen.hechas / resumen.total * 100) + '% hoy';
    document.querySelector('#barras-cuidador').innerHTML = (window.cognividaSemana || []).map(d =>
      '<div class="dia-barra' + (d.hoy ? ' hoy' : '') + '"><div class="barra-pista"><div class="barra-valor" style="height:' + Math.max(d.pct, 4) + '%"></div></div><p class="barra-etq">' + d.nombre + '</p></div>').join('');
  }
  pintarResumen(window.cognividaResumenDia);
  document.addEventListener('cognivida:actividades', e => pintarResumen(e.detail));

  // ---------- HU-026: alerta de omisión ----------
  const alertaOmision = document.querySelector('#alerta-omision');
  const textoOmision = document.querySelector('#texto-omision');
  document.querySelector('#btn-simular-omision').addEventListener('click', function () {
    const resumen = window.cognividaResumenDia;
    const pendiente = resumen && resumen.pendientes[0];
    if (!pendiente) {
      alertaOmision.hidden = false;
      textoOmision.textContent = 'Elena completó todas sus actividades de hoy. No hay omisiones.';
      alertaOmision.classList.add('ok');
      return;
    }
    alertaOmision.classList.remove('ok');
    alertaOmision.hidden = false;
    textoOmision.innerHTML = '<strong>Actividad sin iniciar:</strong> Elena no inició «' + pendiente.nombre +
      '» programada a las ' + pendiente.hora + ' (hace 30 minutos). La tarea quedó «Pendiente de atención».';
    alertaOmision.focus();
  });
  document.querySelector('#btn-cerrar-omision').addEventListener('click', function () {
    alertaOmision.hidden = true;
    document.querySelector('#btn-simular-omision').focus();
  });

  // ---------- HU-023: solicitudes de apoyo recibidas ----------
  const listaSolicitudes = document.querySelector('#lista-solicitudes');
  const numAvisos = document.querySelector('#num-avisos');
  function contarAvisos() {
    const n = listaSolicitudes.querySelectorAll('[data-atender]').length;
    numAvisos.textContent = n;
    numAvisos.hidden = !n;
  }
  function agregarSolicitud(detalle) {
    const vacio = listaSolicitudes.querySelector('.vacio');
    if (vacio) vacio.remove();
    const li = document.createElement('li');
    // CAMBIO (versión final): tarjeta roja del mockup «Dashboard de Inicio»
    li.className = 'solicitud';
    li.innerHTML = '<p class="cu-alerta-rotulo"><span class="cu-alerta-ico">' + ico('sirena') + '</span>ALERTA PRIORITARIA RIS <span class="cu-hace">' + (detalle.hace || 'Ahora, ' + horaActual()) + '</span></p>' +
      '<p class="solicitud-titulo">¡Elena solicita asistencia!</p>' +
      '<p class="solicitud-detalle">Tiene dudas con el ejercicio de estimulación «' + detalle.actividad + '».</p>' +
      '<p class="estado-solicitud estado-pendiente">Pendiente de atención</p>' +
      '<div class="solicitud-acc"><button type="button" class="m-boton azul-osc" data-atender>' + ico('mano') + ' Atender solicitud</button>' +
      '<a class="m-boton blanco" href="tel:+51987654321">' + ico('telefono') + ' Llamar a Tablet</a></div>';
    listaSolicitudes.prepend(li);
    contarAvisos();
  }
  agregarSolicitud({ actividad: 'Memoria visual', hace: 'Hace 3 min' });   // ejemplo del mockup
  document.addEventListener('cognivida:apoyo', e => agregarSolicitud(e.detail));
  listaSolicitudes.addEventListener('click', function (e) {
    const b = e.target.closest('[data-atender]');
    if (!b) return;
    const li = b.closest('li');
    const est = li.querySelector('.estado-solicitud');
    // CAMBIO (versión final): firma con el nombre que escribió el cuidador al ingresar
    const quien = (window.CogniPortal && window.CogniPortal.nombre && window.CogniPortal.nombre('cuidador', true)) || 'Diego';
    est.textContent = 'Atendida por ' + quien + ' a las ' + horaActual();
    est.classList.replace('estado-pendiente', 'estado-administrado');
    li.classList.add('atendida');
    li.querySelector('.solicitud-acc').remove();
    contarAvisos();
  });

  // ---------- HU-021: contactos SOS ----------
  const formSos = document.querySelector('#form-sos');
  const listaSos = document.querySelector('#lista-sos');
  const msgSos = document.querySelector('#msg-sos');
  function agregarContacto(nombre, relacion, telefono) {
    const li = document.createElement('li');
    const emergencia = telefono.length < 9;
    if (emergencia) li.className = 'emergencia';
    // CAMBIO (versión final): fila del mockup «Botones SOS en la Tablet»
    li.innerHTML = '<span class="orden">' + (listaSos.children.length + 1) + '</span><span class="cu-sos-av" aria-hidden="true">' + nombre.charAt(0) + '</span><span class="crece"><strong>' + nombre + '</strong><small>' +
      (emergencia ? '' : '+51 ' + telefono.replace(/(\d{3})(?=\d)/g, '$1 ') + ' · ') + relacion + '</small></span>' +
      '<a class="cu-llamar" href="tel:' + (emergencia ? '' : '+51') + telefono + '" aria-label="Llamar a ' + nombre + '">' + ico('telefono') + '</a>';
    listaSos.appendChild(li);
  }
  agregarContacto('Diego Martínez (tú)', 'Llamada directa', '987654321');
  agregarContacto('Dr. Ricardo Galleno', 'Médico asignado', '912345678');
  agregarContacto('SAMU 106 / Central RIS', 'Emergencias', '106');
  formSos.addEventListener('submit', function (e) {
    e.preventDefault();
    const nombre = formSos.querySelector('#sos-nombre').value.trim();
    const relacion = formSos.querySelector('#sos-relacion').value;
    const telefono = formSos.querySelector('#sos-telefono').value.trim();
    if (listaSos.children.length >= 5) return avisar(msgSos, 'Ya tienes 5 contactos, el máximo permitido.', true);
    if (!nombre || !relacion) return avisar(msgSos, 'Completa el nombre y la relación.', true);
    if (!/^9\d{8}$/.test(telefono)) return avisar(msgSos, 'El celular debe tener 9 dígitos y empezar con 9.', true);
    agregarContacto(nombre, relacion, telefono);
    formSos.reset();
    avisar(msgSos, '');
    exito(formSos, '#ok-sos', 'Contacto agregado. Aparecerá en el botón SOS de la tablet de Elena.');
  });

  // ---------- HU-022: recordatorios de rutina ----------
  const formRec = document.querySelector('#form-recordatorio');
  const listaRec = document.querySelector('#lista-recordatorios');
  const msgRec = document.querySelector('#msg-recordatorio');
  function pintarRecordatorios() {
    listaRec.innerHTML = '';
    estado.recordatorios.slice().sort((a, b) => a.hora.localeCompare(b.hora)).forEach(r => {
      const li = document.createElement('li');
      // CAMBIO (versión final): tarjeta del mockup «Calendario y Rutinas»
      li.className = 'm-caja cu-rutina';
      li.innerHTML = '<span class="m-ficha verde">' + ico(/Medica/.test(r.actividad) ? 'pastilla' : /memoria/i.test(r.actividad) ? 'cerebro' : /Llamar/.test(r.actividad) ? 'telefono' : /Almuerzo/.test(r.actividad) ? 'cubiertos' : 'caminar') + '</span>' +
        '<span class="crece"><small>' + r.hora + ' hrs</small><strong>' + r.actividad + '</strong><small>' + (r.dias.length === 7 ? 'Todos los días' : r.dias.map(d => DIAS[d]).join(' ')) + '</small></span>' +
        '<button type="button" class="cu-check" aria-pressed="false" aria-label="Marcar como realizado: ' + r.actividad + '">' + ico('check') + '</button>';
      listaRec.appendChild(li);
    });
    const num = document.querySelector('#num-rutinas');
    if (num) num.textContent = estado.recordatorios.length + ' tareas';
  }
  formRec.addEventListener('submit', function (e) {
    e.preventDefault();
    const actividad = formRec.querySelector('#rec-actividad').value;
    const hora = formRec.querySelector('#rec-hora').value;
    const dias = [...formRec.querySelectorAll('input[name="rec-dia"]:checked')].map(c => Number(c.value));
    if (!actividad || !hora) return avisar(msgRec, 'Elige la actividad y la hora.', true);
    if (!dias.length) return avisar(msgRec, 'Marca al menos un día de la semana.', true);
    estado.recordatorios.push({ actividad, hora, dias });
    formRec.reset();
    pintarRecordatorios();
    pintarCalendario();
    avisar(msgRec, '');
    exito(formRec, '#ok-recordatorio', 'Rutina guardada. La tablet de Elena la mostrará a las ' + hora + '.');
  });

  // ---------- HU-028: turnos de cuidado ----------
  const tablaTurnos = document.querySelector('#tabla-turnos');
  const msgTurnos = document.querySelector('#msg-turnos');
  DIAS.forEach((d, i) => {
    const fila = document.createElement('div');
    fila.className = 'turno';
    const id = 'turno-' + i;
    fila.innerHTML = '<label for="' + id + '">' + d + '</label>' +
      '<select id="' + id + '" data-dia="' + i + '"><option value="">Sin asignar</option>' +
      FAMILIARES.map(f => '<option' + (estado.turnos[i] === f ? ' selected' : '') + '>' + f + '</option>').join('') +
      '</select>';
    tablaTurnos.appendChild(fila);
  });
  document.querySelector('#btn-guardar-turnos').addEventListener('click', function () {
    tablaTurnos.querySelectorAll('select').forEach(s => { estado.turnos[s.dataset.dia] = s.value; });
    const libres = estado.turnos.map((t, i) => (t ? null : DIAS[i])).filter(Boolean);
    pintarCalendario();
    if (libres.length) {
      avisar(msgTurnos, 'Turnos guardados. Atención: faltan responsables para ' + libres.join(', ') + '.', true);
    } else {
      avisar(msgTurnos, 'Turnos guardados. Toda la semana tiene un responsable.');
    }
  });

  // ---------- HU-029: citas médicas ----------
  const formCita = document.querySelector('#form-cita');
  const listaCitas = document.querySelector('#lista-citas');
  const msgCita = document.querySelector('#msg-cita');
  const inputFecha = formCita.querySelector('#cita-fecha');
  const hoyISO = isoLocal(new Date());
  inputFecha.min = hoyISO;
  function pintarCitas() {
    listaCitas.innerHTML = '';
    if (!estado.citas.length) {
      listaCitas.innerHTML = '<li class="vacio">No hay citas programadas.</li>';
      return;
    }
    estado.citas.slice().sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).forEach(c => {
      const li = document.createElement('li');
      const fecha = new Date(c.fecha + 'T00:00').toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
      // CAMBIO (versión final): tarjeta del mockup (teleconsulta RIS)
      li.className = 'm-caja cu-rutina cita';
      li.innerHTML = '<span class="m-ficha azul">' + ico(c.modalidad === 'Teleconsulta' ? 'video' : 'estetoscopio') + '</span><span class="crece"><small>' + fecha + ' · ' + c.hora + ' hrs</small><strong>' + (c.modalidad === 'Teleconsulta' ? 'Teleconsulta ' : 'Cita de ') + c.especialidad + '</strong><small>' + (c.medico || c.modalidad) + '</small>' +
        (c.modalidad === 'Teleconsulta' ? '<a class="m-boton chico" href="#cuidador-rutinas" data-tele>' + ico('video') + ' Unirse a Teleconsulta</a>' : '') + '</span>';
      listaCitas.appendChild(li);
    });
  }
  formCita.addEventListener('submit', function (e) {
    e.preventDefault();
    const fecha = inputFecha.value;
    const hora = formCita.querySelector('#cita-hora').value;
    const especialidad = formCita.querySelector('#cita-especialidad').value;
    const modalidad = formCita.querySelector('input[name="cita-modalidad"]:checked');
    if (!fecha || !hora || !especialidad || !modalidad) return avisar(msgCita, 'Completa fecha, hora, especialidad y modalidad.', true);
    if (fecha < hoyISO) return avisar(msgCita, 'La fecha no puede ser anterior a hoy.', true);
    estado.citas.push({ fecha, hora, especialidad, modalidad: modalidad.value });
    formCita.reset();
    pintarCitas();
    pintarCalendario();
    avisar(msgCita, '');
    exito(formCita, '#ok-cita', 'Cita registrada. Se enviará un aviso 24 horas antes.');
  });
  listaCitas.addEventListener('click', function (e) {
    if (e.target.closest('[data-tele]')) {
      e.preventDefault();
      exito(formCita, '#ok-cita', 'Simulación: aquí se abriría la sala de teleconsulta geriátrica.');
    }
  });

  // ---------- HU-030: observaciones de estado de ánimo ----------
  const formAnimo = document.querySelector('#form-animo');
  const listaAnimo = document.querySelector('#lista-animo');
  const msgAnimo = document.querySelector('#msg-animo');
  formAnimo.addEventListener('submit', function (e) {
    e.preventDefault();
    const animo = formAnimo.querySelector('input[name="animo"]:checked');
    const nota = formAnimo.querySelector('#animo-nota').value.trim();
    if (!animo) return avisar(msgAnimo, 'Elige cómo estuvo Elena hoy.', true);
    if (nota.length < 10) return avisar(msgAnimo, 'Escribe una nota de al menos 10 caracteres.', true);
    const vacio = listaAnimo.querySelector('.vacio');
    if (vacio) vacio.remove();
    const li = document.createElement('li');
    const limpia = nota.replace(/</g, '&lt;');
    li.innerHTML = '<span class="punto"></span><span class="crece"><strong>' + horaActual() + ' · ' + animo.value + '</strong>' + limpia + '</span>';
    document.dispatchEvent(new CustomEvent('cognivida:animo', { detail: { hora: horaActual(), animo: animo.value, texto: limpia } }));
    listaAnimo.prepend(li);
    formAnimo.reset();
    avisar(msgAnimo, 'Observación guardada. El médico la verá en la bitácora del cuidador.');
  });

  // ---------- HU-032: calendario consolidado ----------
  const calendario = document.querySelector('#calendario-semana');
  function pintarCalendario() {
    calendario.innerHTML = '';
    const lunes = new Date();
    lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
    DIAS.forEach((d, i) => {
      const fecha = new Date(lunes);
      fecha.setDate(lunes.getDate() + i);
      const iso = isoLocal(fecha);
      const col = document.createElement('div');
      col.className = 'cal-dia' + (iso === hoyISO ? ' hoy' : '');
      const t = estado.turnos[i];
      // CAMBIO (versión final): franja semanal del mockup; turno y eventos quedan para lectores de pantalla
      let html = '<p class="cal-titulo">' + d.replace('.', '').toUpperCase() + '</p><p class="cal-num">' + String(fecha.getDate()).padStart(2, '0') + '</p>' +
        (iso === hoyISO ? '<small>HOY</small>' : '') +
        '<span class="avatar t-' + (t ? t.toLowerCase() : 'libre') + '" aria-hidden="true">' + (t ? t[0] : '?') + '</span>' +
        '<p class="cal-turno solo-lector' + (t ? '' : ' libre') + '">' + (t || 'Sin responsable') + '</p>';
      estado.recordatorios.filter(r => r.dias.includes(i)).sort((a, b) => a.hora.localeCompare(b.hora)).forEach(r => { html += '<p class="cal-item solo-lector">' + r.hora + ' ' + r.actividad + '</p>'; });
      estado.citas.filter(c => c.fecha === iso).forEach(c => { html += '<p class="cal-item cal-cita solo-lector">' + c.hora + ' ' + c.especialidad + '</p>'; });
      if (iso === hoyISO) document.querySelector('#turno-hoy-nombre').textContent = t || 'sin responsable';
      col.innerHTML = html;
      calendario.appendChild(col);
    });
  }

  (function rango() {
    const l = new Date();
    l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
    const f = new Date(l);
    f.setDate(l.getDate() + 6);
    const largo = d => d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
    document.querySelector('#cal-rango').textContent = 'Semana del ' + largo(l) + ' al ' + largo(f) + ', ' + f.getFullYear();
  })();
  pintarRecordatorios();
  pintarCitas();
  pintarCalendario();
})();
