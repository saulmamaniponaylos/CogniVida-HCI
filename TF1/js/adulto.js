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
  // Ícono de línea del sprite de index.html
  const ico = n => '<svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  // PASO 1. Datos de ejemplo (rutina de Elena; mismas actividades de los mockups AM-03 y AM-04)
  const ACTIVIDADES = [
    { id: 'memoria', hora: '09:00', nombre: 'Ejercicio de memoria', tipo: 'Ejercicio cognitivo', icono: 'cerebro',
      objetivo: 'Entrenar la memoria encontrando figuras iguales, sin límite de tiempo.',
      pasos: ['Observa la figura de ejemplo.', 'Busca una figura igual entre las opciones.', 'Toca la figura que elegiste.'],
      enlace: '#orientador', ejercicio: 'memoria' },
    { id: 'lectura', hora: '11:00', nombre: 'Lectura breve', tipo: 'Actividad cotidiana', icono: 'libro',
      objetivo: 'Leer unos minutos para ejercitar el lenguaje y la concentración.',
      pasos: ['Elige una lectura que te guste.', 'Lee en voz alta durante 10 minutos.', 'Marca la actividad como completada.'],
      enlace: null },
    { id: 'caminata', hora: '12:00', nombre: 'Caminata corta', tipo: 'Actividad física', icono: 'caminar',
      objetivo: 'Mover el cuerpo 15 minutos para mejorar la circulación y el ánimo.',
      pasos: ['Ponte zapatos cómodos.', 'Camina 15 minutos dentro de casa o en el parque.', 'Al volver, marca la actividad como completada.'],
      enlace: null },
    { id: 'atencion', hora: '15:00', nombre: 'Ejercicio de atención', tipo: 'Ejercicio cognitivo', icono: 'ojo',
      objetivo: 'Entrenar la atención y la orientación con preguntas sencillas.',
      pasos: ['Lee o escucha cada pregunta.', 'Elige la respuesta que creas correcta.', 'Presiona «Terminar» para ver tu resultado.'],
      enlace: '#ejercicio', ejercicio: 'atencion' },
  ];
  // Hora en formato de 12 horas, como en los mockups
  const hora12 = h => { const [a, b] = h.split(':').map(Number); return ((a + 11) % 12 + 1) + ':' + String(b).padStart(2, '0') + (a < 12 ? ' a. m.' : ' p. m.'); };
  // Rutina por día de la semana (0 = domingo). El domingo no tiene actividades.
  const RUTINA = {
    0: [],
    1: ['memoria', 'lectura', 'atencion'],
    2: ['memoria', 'lectura', 'atencion'],
    3: ['memoria', 'lectura', 'caminata'],
    4: ['memoria', 'lectura', 'atencion'],
    5: ['memoria', 'lectura', 'caminata'],
    6: ['lectura', 'caminata'],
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
    hoy.toLocaleDateString('es-PE', { month: 'long' }).toLowerCase();   // CAMBIO (versión final): como el mockup AM-03

  // PASO 3. HU-003 + HU-006: lista de actividades de hoy, ordenadas por hora
  function pintarActividades() {
    lista.innerHTML = '';
    idsHoy.map(actividadPorId)
      .sort((a, b) => a.hora.localeCompare(b.hora))
      .forEach(act => {
        const hecha = hechas.includes(act.id);
        const li = document.createElement('li');
        // CAMBIO (versión final): tarjeta igual al mockup AM-03. El registro de HU-006
        // se hace al terminar la actividad (pantalla AM-07); el botón queda para lectores de pantalla.
        li.className = 'm-caja m-act actividad' + (hecha ? ' hecha' : '');
        li.innerHTML =
          '<div class="m-act-cab"><span class="m-ficha azul">' + ico(act.icono) + '</span><div>' +
          '<p class="m-act-nombre actividad-nombre">' + act.nombre + '</p>' +
          '<p class="m-act-hora actividad-hora" data-hora="' + act.hora + '">Hora: ' + hora12(act.hora) + '</p></div></div>' +
          '<p class="m-pildora actividad-estado ' + (hecha ? 'verde' : 'ambar') + '">' + ico(hecha ? 'check' : 'reloj') + ' ' + (hecha ? 'Completada' : 'Pendiente') + '</p>' +
          '<button type="button" class="m-boton" data-ver="' + act.id + '">Ver actividad</button>' +
          '<button type="button" class="solo-lector" data-hecha="' + act.id + '" aria-pressed="' + hecha + '">' +
          (hecha ? 'Deshacer: ' : 'Marcar como completada: ') + act.nombre + '</button>';
        lista.appendChild(li);
      });
    const total = idsHoy.length;
    avance.textContent = 'Llevas ' + hechas.length + ' de ' + total + ' actividades completadas hoy.';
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
  function mostrarDetalle(act, sinFoco) {
    detalleTitulo.textContent = act.nombre;
    detalleTexto.textContent = act.tipo + ' · ' + hora12(act.hora) + '. ' + act.objetivo;
    detallePasos.innerHTML = '';
    act.pasos.forEach((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="num-paso" aria-hidden="true">' + (i + 1) + '</span><span>' + p + '</span>';
      detallePasos.appendChild(li);
    });
    // CAMBIO (versión final): «Comenzar» siempre visible; movil.js decide a qué ejercicio ir (AM-06)
    detalleComenzar.hidden = false;
    detalleComenzar.dataset.actividad = act.id;
    detalleComenzar.textContent = 'Comenzar';
    if (!sinFoco) { if (window.CogniPortal) window.CogniPortal.ir('detalle-actividad'); else detalle.focus(); }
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
      b.dataset.titulo = DIAS[d.getDay()].charAt(0).toUpperCase() + DIAS[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + d.toLocaleDateString('es-PE', { month: 'long' }).toLowerCase();
      b.dataset.fecha = d.getDate() + ' ' + MESES_CORTOS[d.getMonth()];
      b.textContent = (i === 0 ? 'Hoy' : DIAS_CORTOS[d.getDay()]) + ', ' + d.getDate() + ' ' + MESES_CORTOS[d.getMonth()];
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      chips.appendChild(b);
    }
    pintarRutina(chips.firstChild);
  }
  function pintarRutina(chip) {
    chips.querySelectorAll('.chip-dia').forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    const ids = RUTINA[chip.dataset.dia];
    rutinaDia.innerHTML = '';
    document.querySelector('#rutina-titulo').textContent = chip.dataset.titulo;
    if (!ids.length) {
      const li = document.createElement('li');
      li.className = 'vacio';
      li.textContent = 'No tienes actividades programadas para el ' + DIAS[chip.dataset.dia] + ' ' + chip.dataset.fecha.replace(/\.$/, '') + '.';
      rutinaDia.appendChild(li);
      return;
    }
    ids.map(actividadPorId).sort((a, b) => a.hora.localeCompare(b.hora)).forEach(act => {
      const li = document.createElement('li');
      li.className = 'm-caja m-act actividad';
      li.innerHTML = '<div class="m-act-cab"><span class="m-ficha azul">' + ico(act.icono) + '</span><div>' +
        '<p class="m-act-nombre actividad-nombre">' + act.nombre + '</p><p class="m-act-hora">' + hora12(act.hora) + '</p></div></div>' +
        '<button type="button" class="m-boton" data-ver="' + act.id + '">Ver actividad</button>';
      rutinaDia.appendChild(li);
    });
  }
  chips.addEventListener('click', function (evento) {
    const chip = evento.target.closest('.chip-dia');
    if (chip) pintarRutina(chip);
  });

  rutinaDia.addEventListener('click', function (evento) {
    const ver = evento.target.closest('[data-ver]');
    if (ver) mostrarDetalle(actividadPorId(ver.dataset.ver));
  });

  // PASO 6. HU-011: progreso semanal (días anteriores con datos de ejemplo)
  const EJEMPLO_SEMANA = [1, 0.67, 1, 0.67, 1, 0.5, 0];  // proporción hecha, lunes a domingo
  function pintarProgreso() {
    barras.innerHTML = '';
    const LETRAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    let sumaHechas = 0, sumaTotal = 0;
    const dias = [];
    for (let i = 6; i >= 0; i--) {                          // de hace 6 días a hoy
      const f = new Date(hoy);
      f.setDate(hoy.getDate() - i);
      const dia = f.getDay();
      const totalDia = i === 0 ? idsHoy.length : RUTINA[dia].length;
      const hechasDia = i === 0 ? hechas.length : Math.round(totalDia * EJEMPLO_SEMANA[(dia + 6) % 7]);
      sumaHechas += hechasDia;
      sumaTotal += totalDia;
      const pct = totalDia ? Math.round((hechasDia / totalDia) * 100) : 0;
      dias.push({ nombre: i === 0 ? 'Hoy' : LETRAS[dia], pct: pct, hoy: i === 0 });
      const col = document.createElement('div');
      col.className = 'dia-barra' + (i === 0 ? ' hoy' : '');
      col.innerHTML = '<div class="barra-pista"><div class="barra-valor' + (pct ? '' : ' cero') + '" style="height:' + pct + '%"></div></div><p class="barra-etq">' + LETRAS[dia] + '</p>';
      barras.appendChild(col);
    }
    let porHacer = 0;                                       // resto de la semana, hasta el domingo
    for (let d = hoy.getDay() + 1; hoy.getDay() && d <= 6; d++) porHacer += RUTINA[d].length;
    document.querySelector('#cifra-hechas').textContent = sumaHechas;
    document.querySelector('#cifra-hoy').textContent = idsHoy.length - hechas.length;
    document.querySelector('#cifra-semana').textContent = porHacer;
    window.cognividaSemana = dias;      // lo usa el gráfico del panel del cuidador (HU-018)
    barras.setAttribute('aria-label', 'Actividades completadas en los últimos 7 días: ' + sumaHechas + ' de ' + sumaTotal + '.');
    const pctSemana = sumaTotal ? Math.round((sumaHechas / sumaTotal) * 100) : 0;
    // CAMBIO (versión final): el mockup AM-12 muestra solo el mensaje; la cifra queda para lectores de pantalla
    mensajeProgreso.innerHTML = (pctSemana >= 60 ? '¡Vas muy bien esta semana!' : '¡Cada actividad cuenta, sigue así!') +
      '<span class="solo-lector"> Completaste ' + sumaHechas + ' de ' + sumaTotal + '.</span>';
    // CAMBIO (versión final): barras de lunes a domingo de la semana actual, como el mockup AM-12
    barras.innerHTML = '';
    const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((letra, k) => {
      const f = new Date(lunes); f.setDate(lunes.getDate() + k);
      const dia = f.getDay(), esHoy = isoLocal(f) === isoLocal(hoy), futuro = f > hoy && !esHoy;
      const totalDia = esHoy ? idsHoy.length : RUTINA[dia].length;
      const hechasDia = futuro ? 0 : esHoy ? hechas.length : Math.round(totalDia * EJEMPLO_SEMANA[k]);
      const pct = totalDia ? Math.round(hechasDia / totalDia * 100) : 0;
      const col = document.createElement('div');
      col.className = 'dia-barra' + (esHoy ? ' hoy' : '');
      col.innerHTML = '<div class="barra-pista"><div class="barra-valor' + (pct ? '' : ' cero') + '" style="height:' + pct + '%"></div></div><p class="barra-etq">' + letra + '</p>';
      barras.appendChild(col);
    });
  }

  // CAMBIO (versión final): funciones que usa movil.js (banner, «Comenzar» y AM-07)
  window.CogniAdulto = {
    actividad: id => actividadPorId(id),
    verDetalle: id => { const a = actividadPorId(id); if (a) mostrarDetalle(a, true); },
    marcar: id => {
      if (!idsHoy.includes(id) || hechas.includes(id)) return;
      hechas = hechas.concat(id);
      guardarHechas(hechas);
      pintarActividades();
    },
  };

  pintarChips();
  pintarActividades();
  mostrarDetalle(actividadPorId(idsHoy[0]), true);   // se muestra la primera actividad del día
})();
