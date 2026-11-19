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

  // Fecha local en formato AAAA-MM-DD (toISOString usaría UTC y en Perú cambiaría el día de noche)
  const isoLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const DIAS = ['Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.', 'Dom.'];
  const FAMILIARES = ['Diego', 'Carmen', 'Rosa'];
  const horaActual = () => new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

  // Estado compartido del panel (alimenta el calendario consolidado, HU-032)
  const estado = {
    turnos: ['Diego', 'Diego', 'Carmen', 'Carmen', 'Rosa', '', ''],
    recordatorios: [{ actividad: 'Medicación (Donepezilo)', hora: '08:00', dias: [0, 1, 2, 3, 4, 5, 6] }],
    citas: [],
  };

  // Utilidad: mensaje de estado bajo un formulario
  function avisar(el, texto, error) {
    el.textContent = texto;
    el.classList.toggle('error', !!error);
  }

  // ---------- HU-018: progreso simplificado ----------
  const progresoHoy = document.querySelector('#progreso-hoy-cuidador');
  function pintarResumen(resumen) {
    if (!resumen || !progresoHoy) return;
    progresoHoy.textContent = 'Hoy Elena completó ' + resumen.hechas + ' de ' + resumen.total + ' actividades.';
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
  function agregarSolicitud(detalle) {
    const vacio = listaSolicitudes.querySelector('.vacio');
    if (vacio) vacio.remove();
    const li = document.createElement('li');
    li.className = 'solicitud';
    li.innerHTML = '<p><strong>Elena necesita ayuda</strong> con «' + detalle.actividad + '» · ' + horaActual() + '</p>' +
      '<p class="estado-solicitud estado-pendiente">Pendiente</p>' +
      '<button type="button" class="boton" data-atender>Atender solicitud</button>';
    listaSolicitudes.prepend(li);
  }
  document.addEventListener('cognivida:apoyo', e => agregarSolicitud(e.detail));
  listaSolicitudes.addEventListener('click', function (e) {
    const b = e.target.closest('[data-atender]');
    if (!b) return;
    const li = b.closest('li');
    const est = li.querySelector('.estado-solicitud');
    est.textContent = '✔ Atendida por Diego a las ' + horaActual();
    est.classList.replace('estado-pendiente', 'estado-administrado');
    b.remove();
  });

  // ---------- HU-021: contactos SOS ----------
  const formSos = document.querySelector('#form-sos');
  const listaSos = document.querySelector('#lista-sos');
  const msgSos = document.querySelector('#msg-sos');
  function agregarContacto(nombre, relacion, telefono) {
    const li = document.createElement('li');
    li.innerHTML = '<span><strong>' + nombre + '</strong> · ' + relacion + ' · ' + telefono + '</span>' +
      '<a class="boton boton-sm" href="tel:+51' + telefono + '">Llamar</a>';
    listaSos.appendChild(li);
  }
  agregarContacto('Diego', 'Hijo', '987654321');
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
    avisar(msgSos, '✔ Contacto agregado. Aparecerá en el botón SOS de la tablet de Elena.');
  });

  // ---------- HU-022: recordatorios de rutina ----------
  const formRec = document.querySelector('#form-recordatorio');
  const listaRec = document.querySelector('#lista-recordatorios');
  const msgRec = document.querySelector('#msg-recordatorio');
  function pintarRecordatorios() {
    listaRec.innerHTML = '';
    estado.recordatorios.slice().sort((a, b) => a.hora.localeCompare(b.hora)).forEach(r => {
      const li = document.createElement('li');
      li.textContent = r.hora + ' · ' + r.actividad + ' · ' +
        (r.dias.length === 7 ? 'todos los días' : r.dias.map(d => DIAS[d]).join(' '));
      listaRec.appendChild(li);
    });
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
    avisar(msgRec, '✔ Recordatorio programado. La tablet de Elena lo mostrará a las ' + hora + '.');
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
      avisar(msgTurnos, '✔ Turnos guardados. Toda la semana tiene un responsable.');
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
      li.innerHTML = '<span><strong>' + c.especialidad + '</strong> · ' + fecha + ' · ' + c.hora + ' · ' + c.modalidad + '</span>' +
        (c.modalidad === 'Teleconsulta' ? '<a class="boton boton-sm" href="#cuidador" data-tele>Unirse a la teleconsulta</a>' : '');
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
    avisar(msgCita, '✔ Cita registrada. Se enviará un aviso 24 horas antes.');
  });
  listaCitas.addEventListener('click', function (e) {
    if (e.target.closest('[data-tele]')) {
      e.preventDefault();
      avisar(msgCita, 'Simulación: aquí se abriría la sala de teleconsulta geriátrica.');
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
    li.innerHTML = '<strong>' + horaActual() + ' · ' + animo.value + '</strong> — ' + nota.replace(/</g, '&lt;');
    listaAnimo.prepend(li);
    formAnimo.reset();
    avisar(msgAnimo, '✔ Observación guardada. El profesional de salud la verá en el contexto familiar.');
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
      let html = '<p class="cal-titulo">' + d + ' ' + fecha.getDate() + '</p>' +
        '<p class="cal-turno' + (estado.turnos[i] ? '' : ' libre') + '">' + (estado.turnos[i] ? 'Turno: ' + estado.turnos[i] : 'Sin responsable') + '</p>';
      estado.recordatorios.filter(r => r.dias.includes(i)).forEach(r => { html += '<p class="cal-item">⏰ ' + r.hora + ' ' + r.actividad + '</p>'; });
      estado.citas.filter(c => c.fecha === iso).forEach(c => { html += '<p class="cal-item cal-cita">🩺 ' + c.hora + ' ' + c.especialidad + '</p>'; });
      col.innerHTML = html;
      calendario.appendChild(col);
    });
  }

  pintarRecordatorios();
  pintarCitas();
  pintarCalendario();
})();
