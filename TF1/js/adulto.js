// ==========================================================
// CogniVida - adulto.js (TF1)
// Módulo del adulto mayor: «Mi día en CogniVida»
//   HU-002 Identificar qué puedo hacer en el inicio (accesos grandes)
//   HU-003 Consultar mis actividades del día
//   HU-004 Comprender una actividad antes de comenzar
//   HU-006 Registrar una actividad cotidiana como completada
//   HU-007 Consultar mi rutina de los próximos días
//   HU-011 Consultar mi progreso
// Simulación con datos de ejemplo: el avance del día se guarda en localStorage.
// ==========================================================
(function () {
  // PASO 1. Datos de ejemplo (rutina de Elena)
  const ACTIVIDADES = [
    { id: 'memoria', hora: '09:00', nombre: 'Memoria visual', tipo: 'Ejercicio cognitivo',
      objetivo: 'Entrenar la memoria encontrando parejas de tarjetas, sin límite de tiempo.',
      pasos: ['Observa las 4 tarjetas con calma.', 'Cuando estés listo, tócalas para darles la vuelta.', 'Encuentra las parejas iguales.'],
      enlace: '#orientador' },
    { id: 'caminata', hora: '10:30', nombre: 'Caminata corta', tipo: 'Actividad física',
      objetivo: 'Mover el cuerpo 15 minutos para mejorar la circulación y el ánimo.',
      pasos: ['Ponte zapatos cómodos.', 'Camina 15 minutos dentro de casa o en el parque.', 'Al volver, marca la actividad como hecha.'],
      enlace: null },
    { id: 'almuerzo', hora: '13:00', nombre: 'Almuerzo saludable', tipo: 'Nutrición',
      objetivo: 'Comer a la hora y con verduras, como recomienda el modelo LatAm-FINGERS.',
      pasos: ['Sirve tu plato con verduras.', 'Toma un vaso de agua.', 'Marca la actividad al terminar.'],
      enlace: null },
    { id: 'orientacion', hora: '16:00', nombre: 'Ejercicio de orientación', tipo: 'Ejercicio cognitivo',
      objetivo: 'Recordar el día, el lugar y tu rutina con preguntas sencillas.',
      pasos: ['Lee o escucha cada pregunta.', 'Elige la respuesta que creas correcta.', 'Presiona «Terminar» para ver tu resultado.'],
      enlace: '#ejercicio' },
    { id: 'llamada', hora: '18:00', nombre: 'Llamar a un familiar', tipo: 'Actividad social',
      objetivo: 'Conversar unos minutos con alguien cercano.',
      pasos: ['Elige a quién llamar.', 'Conversa sobre tu día.', 'Marca la actividad como hecha.'],
      enlace: null },
  ];
  // Rutina por día de la semana (0 = domingo). El domingo no tiene actividades.
  const RUTINA = {
    0: [],
    1: ['memoria', 'caminata', 'almuerzo', 'orientacion', 'llamada'],
    2: ['memoria', 'almuerzo', 'llamada'],
    3: ['memoria', 'caminata', 'almuerzo', 'orientacion', 'llamada'],
    4: ['orientacion', 'almuerzo', 'llamada'],
    5: ['memoria', 'caminata', 'almuerzo', 'orientacion', 'llamada'],
    6: ['caminata', 'almuerzo'],
  };
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_CORTOS = ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'];
  const MESES_CORTOS = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];

  const hoy = new Date();
  // Fecha local en formato AAAA-MM-DD (toISOString usaría UTC y en Perú cambiaría el día de noche)
  const isoLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const claveHoy = 'cognivida-hechas-' + isoLocal(hoy);
  const actividadPorId = id => ACTIVIDADES.find(a => a.id === id);

  // PASO 2. DOM
  const fechaHoy = document.querySelector('#fecha-hoy');
  const lista = document.querySelector('#lista-actividades');
  const avance = document.querySelector('#avance-hoy');
  const detalle = document.querySelector('#detalle-actividad');
  const detalleTitulo = document.querySelector('#detalle-titulo');
  const detalleTexto = document.querySelector('#detalle-texto');
  const detallePasos = document.querySelector('#detalle-pasos');
  const detalleComenzar = document.querySelector('#detalle-comenzar');
  const chips = document.querySelector('#chips-dias');
  const rutinaDia = document.querySelector('#rutina-dia');
  const barras = document.querySelector('#barras-progreso');
  const mensajeProgreso = document.querySelector('#mensaje-progreso');
  if (!lista) return;

  // Actividades de hoy: si hoy es domingo se muestra la rutina del lunes como ejemplo
  const idsHoy = RUTINA[hoy.getDay()].length ? RUTINA[hoy.getDay()] : RUTINA[1];

  function leerHechas() {
    try { return JSON.parse(localStorage.getItem(claveHoy)) || []; } catch (e) { return []; }
  }
  function guardarHechas(ids) {
    try { localStorage.setItem(claveHoy, JSON.stringify(ids)); } catch (e) { /* solo en memoria */ }
  }
  let hechas = leerHechas();

  // HU-002: fecha actual completa en el saludo
  fechaHoy.textContent = DIAS[hoy.getDay()] + ' ' + hoy.getDate() + ' de ' +
    hoy.toLocaleDateString('es-PE', { month: 'long' }).toLowerCase() + ' de ' + hoy.getFullYear();

  // PASO 3. HU-003 + HU-006: lista de actividades de hoy, ordenadas por hora
  function pintarActividades() {
    lista.innerHTML = '';
    idsHoy.map(actividadPorId)
      .sort((a, b) => a.hora.localeCompare(b.hora))
      .forEach(act => {
        const hecha = hechas.includes(act.id);
        const li = document.createElement('li');
        li.className = 'actividad' + (hecha ? ' hecha' : '');
        li.innerHTML =
          '<div class="actividad-info">' +
          '<p class="actividad-hora">' + act.hora + '</p>' +
          '<p class="actividad-nombre">' + act.nombre + '</p>' +
          '<p class="actividad-estado">' + (hecha ? '✔ Hecha' : 'Pendiente') + '</p>' +
          '</div>' +
          '<div class="actividad-acciones">' +
          '<button type="button" class="boton secundario" data-ver="' + act.id + '">Ver actividad</button>' +
          '<button type="button" class="boton" data-hecha="' + act.id + '" aria-pressed="' + hecha + '">' +
          (hecha ? 'Deshacer' : 'Marcar como hecha') + '</button>' +
          '</div>';
        lista.appendChild(li);
      });
    const total = idsHoy.length;
    avance.textContent = 'Llevas ' + hechas.length + ' de ' + total + ' actividades hechas hoy.';
    pintarProgreso();
    // Aviso para el panel del cuidador (HU-018 / HU-026). Se guarda también en
    // window para que cuidador.js lo lea aunque se cargue después.
    const resumen = {
      hechas: hechas.length, total: total,
      pendientes: idsHoy.filter(id => !hechas.includes(id)).map(id => actividadPorId(id))
    };
    window.cognividaResumenDia = resumen;
    document.dispatchEvent(new CustomEvent('cognivida:actividades', { detail: resumen }));
  }

  lista.addEventListener('click', function (evento) {
    const ver = evento.target.closest('[data-ver]');
    const marcar = evento.target.closest('[data-hecha]');
    if (ver) mostrarDetalle(actividadPorId(ver.dataset.ver));
    if (marcar) {
      const id = marcar.dataset.hecha;
      hechas = hechas.includes(id) ? hechas.filter(x => x !== id) : hechas.concat(id);
      guardarHechas(hechas);
      pintarActividades();
      // Mantener el foco en el botón de la misma actividad
      const nuevo = lista.querySelector('[data-hecha="' + id + '"]');
      if (nuevo) nuevo.focus();
    }
  });

  // PASO 4. HU-004: objetivo y pasos antes de comenzar
  function mostrarDetalle(act) {
    detalleTitulo.textContent = act.nombre + ' · ' + act.hora;
    detalleTexto.textContent = act.tipo + '. ' + act.objetivo;
    detallePasos.innerHTML = '';
    act.pasos.forEach(p => {
      const li = document.createElement('li');
      li.textContent = p;
      detallePasos.appendChild(li);
    });
    if (act.enlace) {
      detalleComenzar.hidden = false;
      detalleComenzar.setAttribute('href', act.enlace);
      detalleComenzar.textContent = 'Comenzar ' + act.nombre.toLowerCase();
    } else {
      detalleComenzar.hidden = true;
    }
    detalle.focus();
  }

  // PASO 5. HU-007: rutina de los próximos 7 días con selector de días
  function pintarChips() {
    chips.innerHTML = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date(hoy);
      d.setDate(hoy.getDate() + i);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-dia';
      b.dataset.dia = d.getDay();
      b.dataset.fecha = d.getDate() + ' ' + MESES_CORTOS[d.getMonth()];
      b.textContent = (i === 0 ? 'Hoy' : DIAS_CORTOS[d.getDay()]) + ' ' + d.getDate() + ' ' + MESES_CORTOS[d.getMonth()];
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      chips.appendChild(b);
    }
    pintarRutina(chips.firstChild);
  }
  function pintarRutina(chip) {
    chips.querySelectorAll('.chip-dia').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    const ids = RUTINA[chip.dataset.dia];
    rutinaDia.innerHTML = '';
    if (!ids.length) {
      const li = document.createElement('li');
      li.className = 'vacio';
      li.textContent = 'No tienes actividades programadas para el ' + DIAS[chip.dataset.dia] + ' ' + chip.dataset.fecha + '.';
      rutinaDia.appendChild(li);
      return;
    }
    ids.map(actividadPorId).sort((a, b) => a.hora.localeCompare(b.hora)).forEach(act => {
      const li = document.createElement('li');
      li.textContent = act.hora + ' · ' + act.nombre;
      rutinaDia.appendChild(li);
    });
  }
  chips.addEventListener('click', function (evento) {
    const chip = evento.target.closest('.chip-dia');
    if (chip) pintarRutina(chip);
  });

  // PASO 6. HU-011: progreso semanal (días anteriores con datos de ejemplo)
  const EJEMPLO_SEMANA = [0.6, 1, 0.8, 0.4, 1, 0.5, 0];  // proporción hecha, lunes a domingo
  function pintarProgreso() {
    barras.innerHTML = '';
    const indiceHoy = (hoy.getDay() + 6) % 7;               // lunes = 0
    let sumaHechas = 0, sumaTotal = 0;
    ['Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.', 'Dom.'].forEach((nombre, i) => {
      const diaSemana = (i + 1) % 7;
      const total = RUTINA[diaSemana].length || 0;
      let hechasDia = 0;
      if (i < indiceHoy) hechasDia = Math.round(total * EJEMPLO_SEMANA[i]);
      if (i === indiceHoy) hechasDia = hechas.length;
      const totalDia = i === indiceHoy ? idsHoy.length : total;
      if (i <= indiceHoy) { sumaHechas += hechasDia; sumaTotal += totalDia; }
      const pct = totalDia ? Math.round((hechasDia / totalDia) * 100) : 0;
      const col = document.createElement('div');
      col.className = 'dia-barra' + (i === indiceHoy ? ' hoy' : '') + (i > indiceHoy ? ' futura' : '');
      col.innerHTML = '<div class="barra-pista"><div class="barra-valor" style="height:' + pct + '%"></div></div>' +
        '<p class="barra-etq">' + nombre + '</p><p class="barra-num">' + (i > indiceHoy ? '—' : hechasDia + '/' + totalDia) + '</p>';
      barras.appendChild(col);
    });
    barras.setAttribute('aria-label', 'Actividades hechas por día esta semana: ' + sumaHechas + ' de ' + sumaTotal + ' hasta hoy.');
    const pctSemana = sumaTotal ? Math.round((sumaHechas / sumaTotal) * 100) : 0;
    mensajeProgreso.textContent = 'Esta semana completaste ' + sumaHechas + ' de ' + sumaTotal +
      ' actividades (' + pctSemana + '%). ' + (pctSemana >= 70 ? '¡Excelente constancia!' : '¡Cada actividad cuenta, sigue así!');
  }

  pintarChips();
  pintarActividades();
})();
