// ==========================================================
// CogniVida - profesional.js (TF1)
// Módulo del profesional de la salud: «Panel clínico»
//   HU-033 Búsqueda rápida de paciente por DNI o nombre
//   HU-034 Dashboard clínico con métricas estructuradas
//   HU-035 Gráficos longitudinales por dominio cognitivo
//   HU-036 Filtrado del historial por periodos
//   HU-038 Identificación de alertas clínicas y tendencias negativas
//   HU-039 Exportación del resumen clínico en PDF (impresión del navegador)
//   HU-042 Clasificación visual de pacientes por adherencia y riesgo
//   HU-045 Confirmación de revisión médica de alertas
//   HU-046 Registro de anotaciones médicas
// Pacientes y puntajes FICTICIOS generados para la demostración.
// ==========================================================
(function () {
  const panel = document.querySelector('#profesional');
  if (!panel) return;

  // PASO 1. Datos ficticios: sesiones de los últimos 90 días por paciente
  function generarSesiones(semilla, base, tendencia, caidaFinal, sinRecientes) {
    const sesiones = [];
    let x = semilla;
    const azar = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    for (let dia = 89; dia >= 0; dia -= 3) {
      if (sinRecientes && dia < 10) continue;
      const avance = (89 - dia) / 89;
      let memoria = base + tendencia * avance * 20 + (azar() - 0.5) * 8;
      const atencion = base + 4 + tendencia * avance * 15 + (azar() - 0.5) * 8;
      if (caidaFinal && dia <= 11) memoria = base + 20 - (11 - dia) * 3;   // tres caídas seguidas
      sesiones.push({ dia, memoria: Math.round(memoria), atencion: Math.round(atencion),
        minutos: Math.round(12 + azar() * 10) });
    }
    return sesiones;
  }
  const PACIENTES = [
    { dni: '08451236', nombre: 'Elena Quispe Rojas', edad: 72, adherencia: 'Media', sesiones: generarSesiones(7, 66, 0.6, true) },
    { dni: '10293847', nombre: 'Jorge Huamán Torres', edad: 68, adherencia: 'Alta', sesiones: generarSesiones(3, 70, 1, false) },
    { dni: '07562918', nombre: 'Rosa Mendoza Castillo', edad: 79, adherencia: 'Baja', sesiones: generarSesiones(11, 58, -0.2, false, true) },
    { dni: '09874512', nombre: 'Víctor Salas Paredes', edad: 75, adherencia: 'Alta', sesiones: generarSesiones(5, 74, 0.4, false) },
    { dni: '06128473', nombre: 'Teresa Ramos Vílchez', edad: 81, adherencia: 'Media', sesiones: generarSesiones(13, 61, 0.2, false) },
  ];
  const RIESGO = { Alta: 'Riesgo bajo', Media: 'En observación', Baja: 'Riesgo alto' };

  // PASO 2. DOM
  const buscar = document.querySelector('#buscar-paciente');
  const filtro = document.querySelector('#filtro-adherencia');
  const lista = document.querySelector('#lista-pacientes');
  const conteo = document.querySelector('#conteo-pacientes');
  const ficha = document.querySelector('#ficha-clinica');
  const fichaVacia = document.querySelector('#ficha-vacia');
  const fichaContenido = document.querySelector('#ficha-contenido');
  const fichaNombre = document.querySelector('#ficha-nombre');
  const fichaDatos = document.querySelector('#ficha-datos');
  const metricas = document.querySelector('#metricas');
  const grafico = document.querySelector('#grafico-evolucion');
  const graficoVacio = document.querySelector('#grafico-vacio');
  const tablaDatos = document.querySelector('#tabla-evolucion');
  const alerta = document.querySelector('#alerta-clinica');
  const alertaTexto = document.querySelector('#alerta-texto');
  const btnRevisado = document.querySelector('#btn-revisado');
  const estadoAlerta = document.querySelector('#estado-alerta');
  const periodos = document.querySelectorAll('input[name="periodo"]');
  const formNota = document.querySelector('#form-nota');
  const listaNotas = document.querySelector('#lista-notas');
  const msgNota = document.querySelector('#msg-nota');

  let actual = null;
  const revisadas = {};
  const notas = {};

  // PASO 3. HU-033 + HU-042: lista filtrable con badges de adherencia
  function pintarLista() {
    const texto = buscar.value.trim().toLowerCase();
    const nivel = filtro.value;
    const visibles = PACIENTES.filter(p =>
      (!texto || p.dni.includes(texto) || p.nombre.toLowerCase().includes(texto)) &&
      (nivel === 'todas' || p.adherencia === nivel));
    lista.innerHTML = '';
    visibles.forEach(p => {
      const li = document.createElement('li');
      li.innerHTML = '<button type="button" class="paciente' + (actual === p ? ' activo' : '') + '" data-dni="' + p.dni + '">' +
        '<span class="paciente-nombre">' + p.nombre + '</span>' +
        '<span class="paciente-dni">DNI ' + p.dni + ' · ' + p.edad + ' años</span>' +
        '<span class="badge badge-' + p.adherencia.toLowerCase() + '">Adherencia ' + p.adherencia.toLowerCase() + ' · ' + RIESGO[p.adherencia] + '</span>' +
        '</button>';
      lista.appendChild(li);
    });
    conteo.textContent = visibles.length
      ? visibles.length + (visibles.length === 1 ? ' paciente encontrado.' : ' pacientes encontrados.')
      : 'No se encontraron pacientes con ese DNI o nombre.';
  }
  buscar.addEventListener('input', pintarLista);
  filtro.addEventListener('change', pintarLista);
  lista.addEventListener('click', function (e) {
    const b = e.target.closest('[data-dni]');
    if (!b) return;
    actual = PACIENTES.find(p => p.dni === b.dataset.dni);
    pintarLista();
    abrirFicha();
  });

  // PASO 4. HU-036: periodo seleccionado
  const diasPeriodo = () => Number([...periodos].find(r => r.checked).value);
  periodos.forEach(r => r.addEventListener('change', () => actual && pintarFicha()));

  function abrirFicha() {
    fichaVacia.hidden = true;
    fichaContenido.hidden = false;
    pintarFicha();
    pintarNotas();
    ficha.focus();
  }

  // PASO 5. HU-034, HU-035, HU-038: métricas, gráfico y alertas
  function pintarFicha() {
    const p = actual;
    fichaNombre.textContent = p.nombre;
    fichaDatos.textContent = 'DNI ' + p.dni + ' · ' + p.edad + ' años · Adherencia ' + p.adherencia.toLowerCase();
    const dias = diasPeriodo();
    const ses = p.sesiones.filter(s => s.dia < dias).sort((a, b) => b.dia - a.dia);

    // Métricas (HU-034)
    const prom = k => ses.length ? Math.round(ses.reduce((t, s) => t + s[k], 0) / ses.length) : null;
    const esperadas = Math.round(dias / 3);
    const datosMetricas = [
      ['Sesiones realizadas', ses.length + ' de ' + esperadas],
      ['Precisión en memoria', prom('memoria') === null ? '—' : prom('memoria') + '%'],
      ['Precisión en atención', prom('atencion') === null ? '—' : prom('atencion') + '%'],
      ['Tiempo promedio', prom('minutos') === null ? '—' : prom('minutos') + ' min'],
    ];
    metricas.innerHTML = datosMetricas.map(m =>
      '<div class="metrica"><p class="metrica-valor">' + m[1] + '</p><p class="metrica-etq">' + m[0] + '</p></div>').join('');

    // Gráfico (HU-035) y vacío (HU-036)
    if (!ses.length) {
      grafico.innerHTML = '';
      grafico.hidden = true;
      graficoVacio.hidden = false;
      tablaDatos.innerHTML = '';
    } else {
      grafico.hidden = false;
      graficoVacio.hidden = true;
      dibujarGrafico(ses, dias);   // ses ya va de la más antigua a la más reciente
    }

    // Alerta (HU-038): tres sesiones consecutivas con caída en memoria
    // Las 4 sesiones más recientes (dia = días atrás: menor es más reciente)
    const ultimas = p.sesiones.slice().sort((a, b) => a.dia - b.dia).slice(0, 4);
    const caida = ultimas.length === 4 && ultimas[0].memoria < ultimas[1].memoria &&
      ultimas[1].memoria < ultimas[2].memoria && ultimas[2].memoria < ultimas[3].memoria;
    const sinRecientes = !p.sesiones.some(s => s.dia < 7);
    if (caida || sinRecientes) {
      alerta.hidden = false;
      alertaTexto.textContent = caida
        ? 'Tendencia a la baja detectada en memoria a corto plazo en las últimas 3 sesiones (' +
          ultimas[3].memoria + '% → ' + ultimas[0].memoria + '%).'
        : 'Sin sesiones de estimulación registradas en los últimos 7 días.';
      const revision = revisadas[p.dni];
      btnRevisado.hidden = !!revision;
      estadoAlerta.textContent = revision ? '✔ Verificada / revisada por Dr. Ramírez el ' + revision : 'Pendiente de revisión';
      estadoAlerta.className = 'estado ' + (revision ? 'estado-administrado' : 'estado-pendiente');
      alerta.classList.toggle('revisada', !!revision);
    } else {
      alerta.hidden = true;
    }
  }

  // Gráfico SVG de líneas: memoria y atención en el periodo
  function dibujarGrafico(ses, dias) {
    const W = 640, H = 260, m = { l: 44, r: 16, t: 16, b: 34 };
    const x = d => m.l + ((dias - 1 - d) / Math.max(dias - 1, 1)) * (W - m.l - m.r);
    const y = v => m.t + (1 - (v - 30) / 70) * (H - m.t - m.b);
    const linea = k => ses.map(s => x(s.dia).toFixed(1) + ',' + y(s[k]).toFixed(1)).join(' ');
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="titulo-grafico">' +
      '<title id="titulo-grafico">Evolución de la precisión en memoria y atención en los últimos ' + dias + ' días</title>';
    [40, 60, 80, 100].forEach(v => {
      svg += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g-guia"/>' +
        '<text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" class="g-eje" text-anchor="end">' + v + '%</text>';
    });
    svg += '<text x="' + m.l + '" y="' + (H - 8) + '" class="g-eje">Hace ' + (dias - 1) + ' días</text>' +
      '<text x="' + (W - m.r) + '" y="' + (H - 8) + '" class="g-eje" text-anchor="end">Hoy</text>';
    svg += '<polyline points="' + linea('memoria') + '" class="g-memoria"/>' +
      '<polyline points="' + linea('atencion') + '" class="g-atencion"/>';
    ses.forEach(s => {
      svg += '<circle cx="' + x(s.dia) + '" cy="' + y(s.memoria) + '" r="4" class="g-p-memoria"><title>Hace ' + s.dia + ' días · memoria ' + s.memoria + '%</title></circle>' +
        '<circle cx="' + x(s.dia) + '" cy="' + y(s.atencion) + '" r="4" class="g-p-atencion"><title>Hace ' + s.dia + ' días · atención ' + s.atencion + '%</title></circle>';
    });
    grafico.innerHTML = svg + '</svg>';
    // Tabla equivalente para lectores de pantalla (últimas 5 sesiones)
    tablaDatos.innerHTML = '<caption>Últimas sesiones del periodo</caption><tr><th>Sesión</th><th>Memoria</th><th>Atención</th></tr>' +
      ses.slice(-5).reverse().map(s => '<tr><td>Hace ' + s.dia + ' días</td><td>' + s.memoria + '%</td><td>' + s.atencion + '%</td></tr>').join('');
  }

  // PASO 6. HU-045: marcar la alerta como revisada
  btnRevisado.addEventListener('click', function () {
    revisadas[actual.dni] = new Date().toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
    pintarFicha();
    estadoAlerta.setAttribute('tabindex', '-1');
    estadoAlerta.focus();
  });

  // PASO 7. HU-046: anotaciones médicas
  function pintarNotas() {
    const lst = notas[actual.dni] || [];
    listaNotas.innerHTML = lst.length ? '' : '<li class="vacio">Sin anotaciones para este paciente.</li>';
    lst.forEach(n => {
      const li = document.createElement('li');
      li.innerHTML = '<strong>' + n.fecha + '</strong> — ' + n.texto;
      listaNotas.appendChild(li);
    });
  }
  formNota.addEventListener('submit', function (e) {
    e.preventDefault();
    const campo = formNota.querySelector('#nota-medica');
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
    msgNota.textContent = '✔ Anotación guardada en la ficha de ' + actual.nombre.split(' ')[0] + '.';
    msgNota.classList.remove('error');
    pintarNotas();
  });

  // PASO 8. HU-039: exportar el resumen clínico (el navegador permite «Guardar como PDF»)
  document.querySelector('#btn-exportar').addEventListener('click', function () {
    document.body.classList.add('imprimiendo-ficha');
    window.print();
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('imprimiendo-ficha'));

  pintarLista();
})();
