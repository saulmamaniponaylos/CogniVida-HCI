// ==========================================================
// CogniVida - profesional.js (TF1)
// Módulo del profesional de la salud: «Panel clínico» (mockups WW-PS-02 a WW-PS-05)
//   HU-033 Búsqueda rápida de paciente por DNI o nombre
//   HU-034 Dashboard clínico con métricas estructuradas
//   HU-035 Gráficos longitudinales por dominio cognitivo
//   HU-036 Filtrado del historial por periodos
//   HU-038 Identificación de alertas clínicas y tendencias negativas
//   HU-039 Exportación del resumen clínico en PDF (se descarga un archivo .pdf)
//   HU-042 Clasificación visual de pacientes por adherencia y riesgo
//   HU-045 Confirmación de revisión médica de alertas
//   HU-046 Registro de anotaciones médicas
// Pacientes y puntajes FICTICIOS generados para la demostración.
// ==========================================================
(function () {
  const panel = document.querySelector('#profesional');
  if (!panel) return;
  const $ = s => document.querySelector(s);
  // CAMBIO (versión final): usa el nombre que escribió el profesional al ingresar (dato de demostración)
  const medico = () => ((window.CogniPortal && window.CogniPortal.nombre && window.CogniPortal.nombre('profesional')) || 'Dr. Ricardo Galleno').replace(/</g, '&lt;');
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const haceDias = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
  const corta = d => d.getDate() + ' ' + MESES[d.getMonth()];

  // PASO 1. Datos ficticios: sesiones de los últimos 90 días por paciente (una cada 3 días)
  const EJERCICIOS = ['Memoria de rostros', 'Secuencias numéricas', 'Atención selectiva'];
  function generarSesiones(semilla, base, tendencia, tipo) {
    const sesiones = [];
    let x = semilla;
    const azar = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    for (let dia = 89; dia >= 2; dia -= 3) {
      if (tipo === 'ausente' && dia < 10) continue;
      const avance = (89 - dia) / 89;
      let memoria = base + tendencia * avance * 20 + (azar() - 0.5) * 5;
      const atencion = base + 8 + tendencia * avance * 8 + (azar() - 0.5) * 5;
      if (tipo === 'elena') {
        memoria = dia > 29 ? 55 + azar() * 4 : 58 + (29 - dia) / 18 * 28 + (azar() - 0.5) * 3;
        if (dia <= 11) memoria = { 11: 87, 8: 85, 5: 81, 2: 78 }[dia];   // tres caídas seguidas
      }
      if (tipo === 'caida' && dia <= 11) memoria = base + 12 - (11 - dia);  // descenso leve y sostenido
      sesiones.push({ dia, memoria: Math.round(memoria), atencion: Math.round(tipo === 'elena' ? 72 + avance * 7 + (azar() - 0.5) * 4 : atencion),
        minutos: Math.round(12 + azar() * 8) });
    }
    return sesiones;
  }
  const BITACORA = [
    { dia: 5, hora: '18:00', animo: 'Neutral', texto: 'Cambio de medicación el martes.' },
    { dia: 3, hora: '20:00', animo: 'Triste', texto: 'Lloró un poco al no recordar el nombre de su nieto.' },
    { dia: 2, hora: '08:30', animo: 'Tranquila', texto: 'Desayunó bien, completó sus rutinas de higiene sin ayuda.' },
    { dia: 1, hora: '19:00', animo: 'Irritable', texto: 'Estuvo muy confundida buscando sus lentes de lectura toda la tarde.' },
  ];
  const P = (dni, nombre, edad, adherencia, pct, ultima, contacto, tel, animo, sesiones, bitacora) =>
    ({ dni, nombre, edad, adherencia, pct, ultima, contacto, tel, animo, sesiones, bitacora: bitacora || [] });
  const PACIENTES = [
    P('09876543', 'Elena Ramos', 70, 'Alto', 92, 'Hoy, 09:15', 'Diego Martínez (hijo / cuidador)', '+51 987 654 321', 'Satisfecha', generarSesiones(7, 60, 1, 'elena'), BITACORA),
    P('08459281', 'Daniel Zapata', 70, 'Medio', 71, 'Hoy, 08:40', 'Lucía Zapata (hija)', '+51 945 210 334', 'Tranquilo', generarSesiones(3, 66, .3, 'caida')),
    P('07123984', 'Elena Ramos', 68, 'Alto', 90, 'Hoy, 10:05', 'Jorge Ramos (esposo)', '+51 912 774 008', 'Tranquila', generarSesiones(11, 68, .6)),
    P('09876541', 'Carlos Quispe', 75, 'Medio', 68, 'Ayer, 17:30', 'Ana Quispe (hija)', '+51 934 118 560', 'Neutral', generarSesiones(5, 62, .2)),
    P('10234567', 'Marta Huamán', 71, 'Alto', 94, 'Hoy, 07:55', 'Luis Huamán (hermano)', '+51 956 320 417', 'Satisfecha', generarSesiones(13, 72, .5)),
    P('06543210', 'Julio Vargas', 77, 'Bajo', 38, 'Hace 11 días', 'Rosa Vargas (hija)', '+51 967 885 102', 'Triste', generarSesiones(17, 58, -.2, 'ausente')),
    P('08812345', 'Melvin Tapia', 69, 'Alto', 88, 'Ayer, 11:20', 'Carla Tapia (hija)', '+51 921 663 745', 'Tranquilo', generarSesiones(19, 70, .4)),
    P('09345612', 'Pedro Salazar', 74, 'Medio', 65, 'Hoy, 09:50', 'Iris Salazar (esposa)', '+51 998 041 276', 'Neutral', generarSesiones(23, 61, .2)),
  ];
  const TOTAL = 24;   // pacientes activos del médico; la demostración muestra 8
  const RIESGO = { Alto: ['Riesgo bajo', 'verde'], Medio: ['En observación', 'ambar'], Bajo: ['Riesgo alto', 'roja'] };
  const COLOR_ANIMO = { Neutral: ['', 'p-gris'], Triste: ['ambar', 'p-ambar'], Irritable: ['ambar', 'p-ambar'], Tranquila: ['verde', 'p-verde'] };
  const iniciales = n => n.split(' ').map(t => t[0]).join('').slice(0, 2);

  // PASO 2. DOM
  const buscar = $('#buscar-paciente');
  const filtro = $('#filtro-adherencia');
  const lista = $('#lista-pacientes');
  const conteo = $('#conteo-pacientes');
  const vistaPacientes = $('#vista-pacientes');
  const ficha = $('#ficha-clinica');
  const vistaHistorial = $('#vista-historial');
  const vistaContexto = $('#vista-contexto');
  const metricas = $('#metricas');
  const grafico = $('#grafico-evolucion');
  const graficoVacio = $('#grafico-vacio');
  const tablaDatos = $('#tabla-evolucion');
  const alerta = $('#alerta-clinica');
  const btnRevisado = $('#btn-revisado');
  const estadoAlerta = $('#estado-alerta');
  const periodos = document.querySelectorAll('input[name="periodo"]');
  const formNota = $('#form-nota');
  const listaNotas = $('#lista-notas');
  const msgNota = $('#msg-nota');
  const dlg = $('#dlg-exportar');

  let actual = null;
  const revisadas = {};
  const notas = {};
  const hoyTxt = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#fecha-clinica').textContent = hoyTxt.charAt(0).toUpperCase() + hoyTxt.slice(1);

  // PASO 3. HU-038: alerta por tres caídas seguidas en memoria o por inactividad
  function alertaDe(p) {
    const u = p.sesiones.slice().sort((a, b) => a.dia - b.dia).slice(0, 4);   // u[0] es la más reciente
    const caida = u.length === 4 && u[0].memoria < u[1].memoria && u[1].memoria < u[2].memoria && u[2].memoria < u[3].memoria;
    if (caida) return 'Tendencia a la baja detectada en Memoria de Trabajo en las últimas 3 sesiones consecutivas (' + u[3].memoria + '% → ' + u[0].memoria + '%).';
    if (!p.sesiones.some(s => s.dia < 7)) return 'Sin sesiones de estimulación registradas en los últimos 7 días.';
    return null;
  }

  // PASO 4. HU-033 + HU-042: tabla filtrable con adherencia y riesgo
  function pintarLista() {
    const texto = buscar.value.trim().toLowerCase();
    const nivel = filtro.value;
    const visibles = PACIENTES.filter(p =>
      (!texto || p.dni.includes(texto) || p.nombre.toLowerCase().includes(texto)) && (nivel === 'todas' || p.adherencia === nivel));
    lista.innerHTML = visibles.map(p => {
      const r = RIESGO[p.adherencia];
      return '<tr class="paciente">' +
        '<td class="c-foto"><span class="avatar av-' + (PACIENTES.indexOf(p) % 6) + '" aria-hidden="true">' + iniciales(p.nombre) + '</span></td>' +
        '<td class="paciente-nombre">' + p.nombre + '</td><td class="c-dni">' + p.dni + '</td><td class="c-edad">' + p.edad + '</td>' +
        '<td class="c-diag">DCL incipiente</td>' +
        '<td class="c-adh"><span class="pildora badge ' + r[1] + '" title="' + r[0] + '"><span class="punto p-' + { verde: 'verde', ambar: 'ambar', roja: 'rojo' }[r[1]] + '"></span>' + p.adherencia + '<span class="solo-lector"> · ' + r[0] + '</span></span></td>' +
        '<td class="c-ult txt-sec">' + p.ultima + '</td>' +
        '<td><button type="button" class="boton secundario" data-dni="' + p.dni + '">Ver historial<span class="solo-lector"> de ' + p.nombre + ', DNI ' + p.dni + '</span></button></td></tr>';
    }).join('');
    conteo.textContent = visibles.length ? 'Mostrando ' + visibles.length + ' de ' + TOTAL : 'No se encontraron pacientes con ese DNI o nombre.';
    $('#kpi-alertas').textContent = PACIENTES.filter(p => alertaDe(p) && !revisadas[p.dni]).length;
  }
  buscar.addEventListener('input', pintarLista);
  filtro.addEventListener('change', pintarLista);
  lista.addEventListener('click', function (e) {
    const b = e.target.closest('[data-dni]');
    if (!b) return;
    actual = PACIENTES.find(p => p.dni === b.dataset.dni);
    vistaPacientes.hidden = true;
    ficha.hidden = false;
    verHistorial();
  });

  // PASO 5. Navegación entre vistas: pacientes → historial → alertas y contexto
  function verHistorial() {
    vistaHistorial.hidden = false;
    vistaContexto.hidden = true;
    pintarFicha();
    pintarNotas();
    ficha.focus({ preventScroll: true });
  }
  ficha.addEventListener('click', function (e) {
    if (e.target.closest('[data-volver]')) {
      ficha.hidden = true;
      vistaPacientes.hidden = false;
      pintarLista();
      vistaPacientes.focus({ preventScroll: true });
    } else if (e.target.closest('[data-historial]')) {
      verHistorial();
    } else if (e.target.closest('[data-contexto]')) {
      vistaHistorial.hidden = true;
      vistaContexto.hidden = false;
      vistaContexto.focus({ preventScroll: true });
    }
  });

  // PASO 6. HU-036: periodo seleccionado
  const diasPeriodo = () => Number([...periodos].find(r => r.checked).value);
  periodos.forEach(r => r.addEventListener('change', () => actual && pintarFicha()));
  const signo = n => (n > 0 ? '+' : '') + n;

  // PASO 7. HU-034, HU-035 y HU-038: ficha del paciente
  function pintarFicha() {
    const p = actual;
    const dias = diasPeriodo();
    const ses = p.sesiones.filter(s => s.dia < dias).sort((a, b) => b.dia - a.dia);   // de la más antigua a la más reciente
    const rotulo = dias === 90 ? '3 meses' : dias + ' días';

    $('#miga-paciente').textContent = p.nombre + ' (' + p.edad + ' años) - DNI: ' + p.dni;
    $('#miga-historial').textContent = p.nombre;
    $('#contexto-titulo').textContent = p.nombre + ' - Registro de incidentes y contexto del hogar';
    $('#ficha-avatar').textContent = iniciales(p.nombre);
    $('#ficha-nombre').textContent = p.nombre;
    $('#ficha-datos').textContent = p.edad + ' años · DNI ' + p.dni;
    $('#ficha-contacto').textContent = p.contacto;
    $('#ficha-telefono').textContent = p.tel;
    $('#animo-prom').textContent = p.animo;
    $('#bitacora-cuidador').textContent = p.contacto.split(' (')[0];
    $('#grafico-rango').textContent = 'Sesiones autónomas en casa · ' + corta(haceDias(dias - 1)) + ' – ' + corta(new Date()) + ' ' + new Date().getFullYear();

    // Adherencia (dona) y estado de ánimo promedio
    const L = 2 * Math.PI * 40;
    $('#dona').innerHTML = '<svg viewBox="0 0 100 100" role="img" aria-label="Adherencia ' + p.pct + '%"><circle cx="50" cy="50" r="40" fill="none" stroke="#E2E8F0" stroke-width="9"/>' +
      '<circle cx="50" cy="50" r="40" fill="none" stroke="' + (p.pct >= 80 ? '#16A34A' : p.pct >= 60 ? '#D97706' : '#B91C1C') + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (L * p.pct / 100).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 50 50)"/>' +
      '<text x="50" y="57" text-anchor="middle" font-size="22" font-weight="700" fill="#1E293B">' + p.pct + '%</text></svg>';
    const boca = p.animo === 'Triste' ? 'M20 46 Q32 34 44 46' : p.animo === 'Neutral' ? 'M21 43 L43 43' : 'M20 40 Q32 52 44 40';
    $('#cara-animo').innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#F3C84B"/><circle cx="22" cy="26" r="3.5" fill="#1E293B"/><circle cx="42" cy="26" r="3.5" fill="#1E293B"/><path d="' + boca + '" fill="none" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round"/></svg>';

    // Métricas (HU-034)
    const cambio = k => (ses.length > 1 ? ses[ses.length - 1][k] - ses[0][k] : 0);
    const texto = alertaDe(p);
    const esperadas = Math.round(dias / 3);
    const prom = ses.length ? Math.round(ses.reduce((t, s) => t + s.minutos, 0) / ses.length) : 0;
    metricas.innerHTML = [
      ['m-memoria', 'Memoria de trabajo', ses.length ? signo(cambio('memoria')) + ' puntos en ' + rotulo + (texto && texto.startsWith('Tendencia') ? ' · baja en las últimas 3 sesiones' : '') : 'Sin datos'],
      ['m-atencion', 'Atención', ses.length ? signo(cambio('atencion')) + ' puntos en ' + rotulo : 'Sin datos'],
      ['m-sesiones', 'Sesiones completadas', ses.length + ' de ' + esperadas + ' programadas'],
      ['m-tiempo', 'Tiempo promedio', ses.length ? prom + ' min por sesión' : 'Sin datos'],
    ].map(m => '<div class="metrica ' + m[0] + '"><p class="metrica-etq">' + m[1] + '</p><p class="metrica-valor">' + m[2] + '</p></div>').join('');
    $('#notas-rapidas').innerHTML = (ses.length ? [
      'Memoria: ' + (cambio('memoria') >= 3 ? 'tendencia ascendente' : cambio('memoria') <= -3 ? 'tendencia descendente' : 'sin cambios relevantes') + ' (' + signo(cambio('memoria')) + ' puntos)' + (texto && texto.startsWith('Tendencia') ? ', con descenso en las últimas 3 sesiones.' : '.'),
      'Atención: ' + (Math.abs(cambio('atencion')) <= 8 ? 'desempeño estable dentro del rango esperado.' : 'variación de ' + signo(cambio('atencion')) + ' puntos en el periodo.'),
      'Última sesión registrada: ' + p.ultima.toLowerCase() + '.',
    ] : ['No hay sesiones en el periodo elegido.']).map(t => '<li>' + t + '</li>').join('');

    // Gráfico (HU-035) y aviso de periodo vacío (HU-036)
    grafico.hidden = !ses.length;
    graficoVacio.hidden = !!ses.length;
    if (ses.length) dibujarGrafico(ses, dias); else { grafico.innerHTML = ''; tablaDatos.innerHTML = ''; }

    // Registro de actividad en casa
    const rec = p.sesiones.slice().sort((a, b) => a.dia - b.dia).slice(0, 4);
    $('#registro-casa').innerHTML = rec.map((s, i) => {
      const v = i % 3 === 2 ? s.atencion : s.memoria;
      return '<li><span class="punto ' + (v >= 80 ? '' : 'p-ambar') + '"></span><span class="crece"><strong>' + EJERCICIOS[i % 3] + '</strong><small>' + corta(haceDias(s.dia)) + ' · 09:' + String(10 + i * 7).padStart(2, '0') + '</small></span><span class="pildora ' + (v >= 80 ? 'verde' : 'ambar') + '">' + v + '%</span></li>';
    }).join('');

    // Alerta (HU-038 y HU-045)
    const revision = revisadas[p.dni];
    $('#aviso-alerta').hidden = !texto || !!revision;
    $('#sin-alerta').hidden = !!texto;
    alerta.hidden = !texto;
    if (texto) {
      $('#alerta-texto').textContent = texto;
      btnRevisado.hidden = !!revision;
      estadoAlerta.textContent = revision ? 'Verificada / revisada por ' + medico() + ' el ' + revision : 'Detectada el ' + new Date().toLocaleDateString('es-PE') + ' · Requiere evaluación clínica';
      estadoAlerta.className = 'estado ' + (revision ? 'estado-administrado' : 'estado-pendiente');
      alerta.classList.toggle('revisada', !!revision);
    }
    pintarDesglose(p, !!texto);
    pintarBitacora(p);
  }

  // Curva suave (Catmull-Rom convertida a Bézier)
  function curva(pts) {
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] || c;
      d += ' C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }

  // HU-035: gráfico con área, dos series y detalle del punto
  function dibujarGrafico(ses, dias) {
    const W = 680, H = 360, m = { l: 46, r: 18, t: 14, b: 34 };
    const x = d => m.l + ((dias - 1 - d) / Math.max(dias - 1, 1)) * (W - m.l - m.r);
    const y = v => m.t + (1 - (Math.max(40, Math.min(100, v)) - 40) / 60) * (H - m.t - m.b);
    const pts = k => ses.map(s => [x(s.dia), y(s[k])]);
    const mem = curva(pts('memoria'));
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="titulo-grafico">' +
      '<title id="titulo-grafico">Evolución de memoria de trabajo y atención en los últimos ' + dias + ' días</title>';
    [40, 55, 70, 85, 100].forEach(v => {
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g-guia"/><text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" class="g-eje" text-anchor="end">' + v + '%</text>';
    });
    for (let i = 0; i <= 5; i++) {
      const d = Math.round((dias - 1) * (1 - i / 5));
      svg += '<text x="' + x(d).toFixed(1) + '" y="' + (H - 8) + '" class="g-eje" text-anchor="' + (i === 0 ? 'start' : i === 5 ? 'end' : 'middle') + '">' + corta(haceDias(d)) + '</text>';
    }
    svg += '<path d="' + mem + ' L' + x(ses[ses.length - 1].dia).toFixed(1) + ' ' + y(40) + ' L' + x(ses[0].dia).toFixed(1) + ' ' + y(40) + ' Z" class="g-area"/>' +
      '<path d="' + mem + '" class="g-memoria"/><path d="' + curva(pts('atencion')) + '" class="g-atencion"/><g id="g-detalle"></g>';
    ses.forEach((s, i) => {
      svg += '<circle cx="' + x(s.dia).toFixed(1) + '" cy="' + y(s.memoria).toFixed(1) + '" r="4.5" class="g-p-memoria" data-i="' + i + '"/>' +
        '<circle cx="' + x(s.dia).toFixed(1) + '" cy="' + y(s.atencion).toFixed(1) + '" r="4.5" class="g-p-atencion" data-i="' + i + '"/>';
    });
    grafico.innerHTML = svg + '</svg>';
    const detalle = grafico.querySelector('#g-detalle');
    function mostrarPunto(i) {
      const s = ses[i], px = x(s.dia), bx = Math.max(m.l, Math.min(px - 176, W - m.r - 170)), by = y(Math.max(s.memoria, s.atencion)) > 110 ? y(Math.max(s.memoria, s.atencion)) - 84 : y(Math.min(s.memoria, s.atencion)) + 16;
      const f = haceDias(s.dia);
      detalle.innerHTML = '<line x1="' + px + '" x2="' + px + '" y1="' + m.t + '" y2="' + y(40) + '" class="g-cursor"/>' +
        '<rect x="' + bx + '" y="' + by + '" width="170" height="66" rx="8" class="g-tip"/>' +
        '<text x="' + (bx + 12) + '" y="' + (by + 19) + '" class="g-tip-1">' + corta(f) + ' ' + f.getFullYear() + '</text>' +
        '<text x="' + (bx + 12) + '" y="' + (by + 37) + '" class="g-tip-2">Memoria: ' + s.memoria + '%</text>' +
        '<text x="' + (bx + 12) + '" y="' + (by + 55) + '" class="g-tip-3">Atención: ' + s.atencion + '%</text>';
    }
    mostrarPunto(Math.max(0, ses.length - 3));
    grafico.querySelectorAll('[data-i]').forEach(c => c.addEventListener('pointerenter', () => mostrarPunto(Number(c.dataset.i))));
    // Tabla equivalente para lectores de pantalla (últimas 5 sesiones)
    tablaDatos.innerHTML = '<caption>Últimas sesiones del periodo</caption><tr><th scope="col">Sesión</th><th scope="col">Memoria</th><th scope="col">Atención</th></tr>' +
      ses.slice(-5).reverse().map(s => '<tr><td>' + corta(haceDias(s.dia)) + '</td><td>' + s.memoria + '%</td><td>' + s.atencion + '%</td></tr>').join('');
  }

  // Desglose por tipo de ejercicio: esperado vs. real
  function pintarDesglose(p, conAlerta) {
    const k = conAlerta ? 1 : 0.7;
    const grupos = ['Rostros', 'Secuencias', 'Atención', 'Orientación'];
    const DATOS = [
      ['Tiempo de respuesta (segundos)', 9, 's', [4, 5, 3.5, 3], [5.8, 6.9, 4.1, 3.2].map((v, i) => (conAlerta ? v : [4.2, 5.1, 3.6, 3.1][i]))],
      ['Tasa de error (%)', 40, '%', [10, 12, 8, 6], [24, 28, 12, 7].map(v => Math.round(v * (conAlerta ? 1 : k * 0.6)))],
    ];
    $('#desglose').innerHTML = DATOS.map(([titulo, max, u, esp, real]) => {
      const W = 300, H = 230, b = 28, t = 18, y = v => t + (1 - v / max) * (H - t - b);
      let s = '<div><p class="caja-titulo">' + titulo + '</p><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + titulo + ': ' + grupos.map((g, i) => g + ' real ' + real[i] + ', esperado ' + esp[i]).join('; ') + '">';
      [0, max / 2, max].forEach(v => { s += '<line x1="34" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g-guia"/><text x="28" y="' + (y(v) + 4) + '" class="g-eje" text-anchor="end">' + Math.round(v) + u + '</text>'; });
      grupos.forEach((g, i) => {
        const x = 44 + i * 65, fuera = real[i] > esp[i] * 1.3;
        s += '<rect x="' + x + '" y="' + y(esp[i]) + '" width="17" height="' + (y(0) - y(esp[i])) + '" rx="3" class="b-esperado"/>' +
          '<rect x="' + (x + 20) + '" y="' + y(real[i]) + '" width="17" height="' + (y(0) - y(real[i])) + '" rx="3" class="' + (fuera ? 'b-fuera' : 'b-real') + '"/>' +
          '<text x="' + (x + 28.5) + '" y="' + (y(real[i]) - 5) + '" class="g-valor" text-anchor="middle">' + real[i] + '</text>' +
          '<text x="' + (x + 18) + '" y="' + (H - 8) + '" class="g-eje" text-anchor="middle">' + g + '</text>';
      });
      return s + '</svg></div>';
    }).join('');
  }

  // Bitácora del cuidador: ejemplos y lo registrado en el panel del cuidador (HU-030)
  function pintarBitacora(p) {
    const dia = d => ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d.getDay()] + ' ' + corta(d);
    $('#bitacora-familiar').innerHTML = p.bitacora.length ? p.bitacora.map(b => {
      const c = COLOR_ANIMO[b.animo] || COLOR_ANIMO.Neutral;
      return '<li><span class="punto ' + c[1] + '"></span><span class="crece"><span class="fila-ani"><strong>' + dia(haceDias(b.dia)) + ' · ' + b.hora + '</strong><span class="pildora ' + c[0] + '">Ánimo: ' + b.animo + '</span></span>"' + b.texto + '"</span></li>';
    }).join('') : '<li class="vacio">El cuidador aún no registra observaciones.</li>';
  }
  document.addEventListener('cognivida:animo', function (e) {
    PACIENTES[0].bitacora.push({ dia: 0, hora: e.detail.hora, animo: e.detail.animo, texto: e.detail.texto });
    if (actual) pintarBitacora(actual);
  });

  // PASO 8. HU-045: marcar la alerta como revisada
  btnRevisado.addEventListener('click', function () {
    revisadas[actual.dni] = new Date().toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
    pintarFicha();
    estadoAlerta.setAttribute('tabindex', '-1');
    estadoAlerta.focus();
  });

  // PASO 9. HU-046: anotaciones médicas
  function pintarNotas() {
    const lst = notas[actual.dni] || [];
    listaNotas.innerHTML = lst.length ? '' : '<li class="vacio">Sin anotaciones para este paciente.</li>';
    lst.forEach(n => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="punto p-azul"></span><span class="crece"><strong>' + n.fecha + ' · ' + medico() + '</strong>' + n.texto + '</span>';
      listaNotas.appendChild(li);
    });
    msgNota.textContent = '';
  }
  formNota.addEventListener('submit', function (e) {
    e.preventDefault();
    const campo = $('#nota-medica');
    const texto = campo.value.trim();
    if (texto.length < 10) {
      msgNota.textContent = 'La anotación debe tener al menos 10 caracteres.';
      msgNota.classList.add('error');
      return;
    }
    (notas[actual.dni] = notas[actual.dni] || []).unshift({
      fecha: new Date().toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }),
      texto: texto.replace(/</g, '&lt;'),
    });
    campo.value = '';
    pintarNotas();
    msgNota.textContent = 'Nota guardada en la historia clínica de ' + actual.nombre.split(' ')[0] + '.';
    msgNota.classList.remove('error');
  });

  // PASO 10. HU-039: exportar el reporte. Se arma un archivo PDF con el contenido elegido
  function construirPDF(p, op) {
    const dias = diasPeriodo();
    const ses = p.sesiones.filter(s => s.dia < dias).sort((a, b) => b.dia - a.dia);
    const limpio = t => String(t).replace(/[–—]/g, '-').replace(/→/g, 'a').replace(/…/g, '...').replace(/[“”«»]/g, '"').replace(/[\\()]/g, '\\$&');
    const paginas = [];
    let o, y;
    const nueva = () => { o = []; paginas.push(o); y = 790; };
    const txt = (x, yy, t, tam, negrita, color) => o.push('BT ' + (color || '0.12 0.16 0.23') + ' rg /' + (negrita ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + x + ' ' + yy + ' Td (' + limpio(t) + ') Tj ET');
    const parrafo = (t, negrita) => {
      const palabras = String(t).split(' ');
      let l = '';
      palabras.concat('\n').forEach(w => {
        if (w === '\n' || (l + ' ' + w).length > 92) { if (y < 60) nueva(); if (l) { txt(48, y, l, 10.5, negrita); y -= 15; } l = w === '\n' ? '' : w; } else l = l ? l + ' ' + w : w;
      });
    };
    const titulo = t => { if (y < 110) nueva(); y -= 10; txt(48, y, t, 13, true, '0.11 0.31 0.85'); y -= 20; };
    nueva();
    o.push('0.145 0.388 0.918 rg 0 782 595 60 re f');
    txt(48, 806, 'CogniVida', 18, true, '1 1 1');
    txt(390, 808, 'Reporte clínico de evolución', 11, false, '1 1 1');
    y = 752;
    txt(48, y, p.nombre + ' · ' + p.edad + ' años · DNI ' + p.dni, 14, true); y -= 18;
    parrafo('Diagnóstico: DCL incipiente. Adherencia general: ' + p.pct + '% (' + p.adherencia + '). Contacto familiar: ' + p.contacto + '.');
    parrafo('Emitido por ' + medico() + ' (CMP 48213) el ' + new Date().toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) + '. Periodo: ' + dias + ' días.');
    if (op.graficos) {
      titulo('Evolución del puntaje cognitivo');
      if (!ses.length) parrafo('No se registran sesiones en el periodo.');
      else {
        const x0 = 82, an = 460, al = 150, base = y - al;
        const px = s => (x0 + ((dias - 1 - s.dia) / Math.max(dias - 1, 1)) * an).toFixed(1);
        const py = v => (base + (Math.max(40, Math.min(100, v)) - 40) / 60 * al).toFixed(1);
        [40, 55, 70, 85, 100].forEach(v => { o.push('0.88 0.91 0.94 RG 0.6 w ' + x0 + ' ' + py(v) + ' m ' + (x0 + an) + ' ' + py(v) + ' l S'); txt(50, Number(py(v)) - 3, v + '%', 8.5); });
        [['memoria', '0.145 0.388 0.918'], ['atencion', '0.086 0.639 0.29']].forEach(([k, c]) => o.push(c + ' RG 1.8 w ' + ses.map((s, i) => px(s) + ' ' + py(s[k]) + (i ? ' l' : ' m')).join(' ') + ' S'));
        y = base - 18;
        txt(x0, y, 'Azul: memoria de trabajo    Verde: atención', 9.5); y -= 18;
        const u = ses[ses.length - 1];
        parrafo('Última sesión del periodo: memoria ' + u.memoria + '%, atención ' + u.atencion + '%. Sesiones completadas: ' + ses.length + ' de ' + Math.round(dias / 3) + '.');
      }
    }
    if (op.alertas) { titulo('Registro de alertas'); parrafo((alertaDe(p) || 'Sin alertas clínicas.') + (revisadas[p.dni] ? ' Revisada el ' + revisadas[p.dni] + '.' : '')); }
    if (op.bitacora) { titulo('Bitácora del cuidador'); if (!p.bitacora.length) parrafo('Sin observaciones registradas.'); p.bitacora.forEach(b => parrafo(corta(haceDias(b.dia)) + ' ' + b.hora + ' - Ánimo: ' + b.animo + '. ' + b.texto)); }
    if (op.notas) { titulo('Notas de diagnóstico'); const l = notas[p.dni] || []; if (!l.length) parrafo('Sin notas registradas.'); l.forEach(n => parrafo(n.fecha + ' - ' + n.texto.replace(/&lt;/g, '<'))); }
    paginas.forEach((pg, i) => { o = pg; txt(48, 34, 'Datos ficticios de demostración · CogniVida 2026 · Página ' + (i + 1) + ' de ' + paginas.length, 8.5, false, '0.28 0.33 0.41'); });

    // Objetos del archivo PDF (texto en WinAnsi: un byte por carácter)
    const obj = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [' + paginas.map((_, i) => (5 + i * 2) + ' 0 R').join(' ') + '] /Count ' + paginas.length + ' >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    paginas.forEach((pg, i) => {
      const c = pg.join('\n').replace(/[^\x00-\xFF]/g, '?');
      obj.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (6 + i * 2) + ' 0 R >>', '<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream');
    });
    let pdf = '%PDF-1.4\n';
    const pos = obj.map((t, i) => { const a = pdf.length; pdf += (i + 1) + ' 0 obj\n' + t + '\nendobj\n'; return a; });
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n' + pos.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer << /Size ' + (obj.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([Uint8Array.from(pdf, ch => ch.charCodeAt(0))], { type: 'application/pdf' });
  }
  $('#btn-exportar').addEventListener('click', function () {
    $('#mini-paciente').textContent = 'Paciente: ' + actual.nombre + ' · ' + actual.edad + ' años';
    $('#msg-exportar').textContent = '';
    dlg.showModal();
  });
  $('#btn-descargar').addEventListener('click', function () {
    const op = { graficos: $('#exp-graficos').checked, bitacora: $('#exp-bitacora').checked, alertas: $('#exp-alertas').checked, notas: $('#exp-notas').checked };
    if (!Object.values(op).some(Boolean)) { $('#msg-exportar').textContent = 'Marca al menos un contenido para el reporte.'; return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(construirPDF(actual, op));
    a.download = 'Reporte_CogniVida_' + actual.nombre.replace(/ /g, '_') + '_' + actual.dni + '.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    $('#msg-exportar').textContent = 'Reporte descargado: ' + a.download;
  });
  dlg.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', () => dlg.close()));

  pintarLista();
})();
