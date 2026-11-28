// ==========================================================
// CogniVida - movil.js (versión final)
// Interacciones de las pantallas en formato celular que se añadieron
// para igualar los mockups de alta fidelidad:
//   Adulto mayor: AM-05 (escuchar instrucciones), AM-06 (memoria visual),
//   AM-07 (actividad completada), AM-08 (tipos de ejercicio),
//   AM-09/AM-10 (elegir ejercicio e instrucciones), AM-11 (lenguaje),
//   AM-13 (tamaño de elementos) y AM-14 (cancelar la solicitud).
//   Cuidador: pestañas, turnos, documentos, recursos de apoyo y perfil.
// Se carga antes de portal.js para preparar cada pantalla antes de mostrarla.
// ==========================================================
(function () {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const ir = id => (window.CogniPortal ? window.CogniPortal.ir(id) : (location.hash = id));
  const hablar = (texto, alTerminar) => {
    if (!('speechSynthesis' in window)) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-ES'; u.rate = .85;
    u.onend = u.onerror = alTerminar || null;
    speechSynthesis.speak(u);
    return true;
  };

  // Aviso breve para las acciones simuladas (sin alert())
  function aviso(texto) {
    const av = $('#aviso-portal');
    if (!av) return;
    av.textContent = texto;
    av.hidden = false;
    clearTimeout(av._t);
    av._t = setTimeout(() => { av.hidden = true; }, 4500);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-aviso]');
    if (b) aviso(b.dataset.aviso);
  });

  /* ========================= ADULTO MAYOR ========================= */
  const actual = { actividad: null, volver: '#orientador' };
  const adulto = () => window.CogniAdulto;

  function marcarVolver() {
    $$('[data-volver-ejercicio]').forEach(a => a.setAttribute('href', actual.volver));
  }

  // AM-07: pantalla «¡Actividad completada!»
  function completar(puntaje) {
    if (actual.actividad && adulto()) adulto().marcar(actual.actividad);
    const caja = $('#ac-resultado');
    caja.hidden = !puntaje;
    if (puntaje) {
      $('#ac-puntaje').textContent = puntaje.aciertos + ' de ' + puntaje.total + ' aciertos';
      $('#ac-barra').style.width = Math.round(puntaje.aciertos / puntaje.total * 100) + '%';
    }
    $('#ac-resumen').textContent = textoResumen();
    actual.actividad = null;
    ir('actividad-completada');
  }
  function textoResumen() {
    const r = window.cognividaResumenDia;
    return r ? 'Actividades terminadas hoy: ' + r.hechas + ' de ' + r.total : 'Actividad registrada';
  }

  // AM-06: ejercicio de figuras (memoria visual, rompecabezas y atención)
  const FIGURAS = {
    rombo: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/>',
    cuadrado: '<rect x="4" y="4" width="16" height="16" rx="2.5"/>',
    triangulo: '<path d="M12 3.5 21 20H3z"/>',
  };
  const NOMBRE_FIG = { rombo: 'rombo', cuadrado: 'cuadrado', triangulo: 'triángulo' };
  const ORDEN = ['rombo', 'cuadrado', 'triangulo', 'triangulo', 'cuadrado', 'rombo', 'cuadrado', 'triangulo', 'rombo'];
  const EJERCICIOS = {
    memoria: { titulo: 'Memoria visual', texto: 'Observa las figuras. Busca la imagen que se repite. Toca las imágenes iguales.', objetivo: 'rombo',
      pista: 'Indicación: la figura que buscas es el rombo (un cuadrado inclinado). Hay 3 rombos.' },
    rompecabezas: { titulo: 'Rompecabezas', texto: 'Busca las piezas iguales a la figura de ejemplo, el cuadrado, para completar la imagen.', objetivo: 'cuadrado',
      pista: 'Indicación: toca las 3 piezas cuadradas.' },
    atencion: { titulo: 'Atención', texto: 'Encuentra la diferencia: toca solo los triángulos.', objetivo: 'triangulo',
      pista: 'Indicación: los triángulos tienen 3 lados. Hay 3 triángulos.' },
  };
  let ejercicio = EJERCICIOS.memoria;

  function prepararFiguras(tipo) {
    ejercicio = EJERCICIOS[tipo] || EJERCICIOS.memoria;
    $('#mv-titulo').textContent = ejercicio.titulo;
    $('#mv-texto').textContent = ejercicio.texto;
    $('#mv-pista').hidden = true;
    $('#mv-pausa').hidden = true;
    $('#mv-pausar').setAttribute('aria-pressed', 'false');
    $('#mv-pausar span').textContent = 'Pausar';
    const caja = $('#mv-figuras');
    caja.innerHTML = '';
    ORDEN.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-fig';
      b.dataset.figura = f;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', 'Figura ' + (i + 1) + ': ' + NOMBRE_FIG[f]);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + FIGURAS[f] + '</svg>';
      caja.appendChild(b);
    });
  }
  $('#mv-figuras').addEventListener('click', e => {
    const b = e.target.closest('.m-fig');
    if (b && !b.disabled) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  });
  $('#mv-indicacion').addEventListener('click', () => {
    const p = $('#mv-pista');
    p.textContent = ejercicio.pista;
    p.hidden = false;
  });
  $('#mv-pausar').addEventListener('click', function () {
    const pausado = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', String(pausado));
    this.querySelector('span').textContent = pausado ? 'Continuar' : 'Pausar';
    $('#mv-pausa').hidden = !pausado;
    $$('#mv-figuras .m-fig').forEach(b => { b.disabled = pausado; });
    $('#mv-termine').disabled = pausado;
  });
  $('#mv-termine').addEventListener('click', () => {
    const figs = $$('#mv-figuras .m-fig');
    const elegidas = figs.filter(b => b.getAttribute('aria-pressed') === 'true');
    if (!elegidas.length) {
      const p = $('#mv-pista');
      p.textContent = 'Toca al menos una figura antes de terminar. Si lo necesitas, pulsa «Ver indicación».';
      p.hidden = false;
      return;
    }
    const aciertos = figs.filter(b => (b.getAttribute('aria-pressed') === 'true') === (b.dataset.figura === ejercicio.objetivo)).length;
    completar({ aciertos: aciertos, total: figs.length });
  });

  // AM-11: ejercicio de lenguaje
  const sinTildes = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  function prepararLenguaje() {
    $('#respuesta-animal').value = '';
    $('#lenguaje-pista').hidden = true;
  }
  $('#lenguaje-ayuda').addEventListener('click', () => {
    const p = $('#lenguaje-pista');
    p.textContent = 'Ayuda: vuela, tiene plumas y canta por las mañanas. Su nombre empieza con «pá…».';
    p.hidden = false;
  });
  $('#lenguaje-continuar').addEventListener('click', () => {
    const r = sinTildes($('#respuesta-animal').value);
    const p = $('#lenguaje-pista');
    if (!r) {
      p.textContent = 'Escribe el nombre del animal o pulsa «Recibir ayuda».';
      p.hidden = false;
      $('#respuesta-animal').focus();
      return;
    }
    if (/pajar|^ave|pollit|palom|gorrion|canari|pajaro/.test(r)) {
      completar({ aciertos: 1, total: 1 });
    } else {
      p.textContent = 'Casi. Mira el pico y las alas, e inténtalo otra vez. Puedes pulsar «Recibir ayuda».';
      p.hidden = false;
    }
  });

  // Cuestionario de orientación (#ejercicio, HU-014): reiniciar al entrar
  function prepararOrientacion() {
    $('#resultado-ejercicio').hidden = true;
    $('#cuestionario').hidden = false;
    $('#aviso-ejercicio').hidden = true;
    $$('#cuestionario input[type="radio"]').forEach(r => { r.checked = false; });
  }
  // Tras «Terminar» (resultado.js ya mostró AM-07) se registra la actividad y el resumen
  $('#btn-terminar').addEventListener('click', () => {
    if ($('#resultado-ejercicio').hidden) return;
    if (actual.actividad && adulto()) adulto().marcar(actual.actividad);
    actual.actividad = null;
    $('#resumen-dia').textContent = textoResumen();
  });

  // Inicia el ejercicio elegido (lo usan AM-05 «Comenzar» y AM-10 «Siguiente»)
  function iniciar(tipo) {
    marcarVolver();
    if (EJERCICIOS[tipo]) { prepararFiguras(tipo); ir('memoria-visual'); }
    else if (tipo === 'lenguaje') { prepararLenguaje(); ir('ejercicio-lenguaje'); }
    else { prepararOrientacion(); ir('ejercicio'); }
  }
  window.CogniMovil = { iniciar: function (tipo) { actual.actividad = null; actual.volver = '#orientador'; iniciar(tipo); } };

  // AM-09 / AM-10: al elegir un ejercicio se pasa a sus instrucciones
  const orientador = $('#orientador');
  function verLista() {
    orientador.dataset.paso = 'lista';
    $$('#orientador input[name="ejercicio"]').forEach(r => { r.checked = false; });
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  $$('#orientador input[name="ejercicio"]').forEach(r => r.addEventListener('change', () => {
    orientador.dataset.paso = 'instrucciones';
    orientador.querySelector('.resultados .m-titulo').setAttribute('tabindex', '-1');
    orientador.querySelector('.resultados .m-titulo').focus();
    window.scrollTo({ top: 0 });
  }));
  $('#volver-lista').addEventListener('click', verLista);

  // Clics que preparan una pantalla antes de que portal.js la muestre
  document.addEventListener('click', e => {
    const tipo = e.target.closest('[data-tipo]');
    if (tipo) {
      const t = tipo.dataset.tipo;
      if (t === 'lenguaje' || t === 'orientacion') {
        $('#' + t).checked = true;
        orientador.dataset.paso = 'instrucciones';
      } else verLista();
    }
    if (e.target.closest('[data-volver-ejercicio]') && actual.volver === '#orientador') verLista();
    if (e.target.closest('a[href="#ejercicios"]')) verLista();
    const ver = e.target.closest('[data-actividad]');
    if (ver && adulto()) adulto().verDetalle(ver.dataset.actividad);
  });

  // AM-05: «Comenzar» y «Escuchar instrucciones»
  $('#detalle-comenzar').addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const id = e.currentTarget.dataset.actividad;
    const act = adulto() && adulto().actividad(id);
    actual.actividad = id || null;
    actual.volver = '#detalle-actividad';
    if (act && act.ejercicio) iniciar(act.ejercicio);
    else completar(null);
  }, true);
  const btnDetalle = $('#btn-escuchar-detalle');
  if (!('speechSynthesis' in window)) btnDetalle.hidden = true;
  btnDetalle.addEventListener('click', () => {
    const span = btnDetalle.querySelector('span');
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const texto = $('#detalle-titulo').textContent + '. ' + $$('#detalle-pasos li').map((li, i) => 'Paso ' + (i + 1) + ': ' + li.textContent.replace(/^\d+/, '')).join(' ');
    btnDetalle.classList.add('reproduciendo');
    span.textContent = 'Reproduciendo...';
    hablar(texto, () => { btnDetalle.classList.remove('reproduciendo'); span.textContent = 'Escuchar instrucciones'; });
  });

  // AM-13: tamaño de los elementos y vista previa del texto
  const CLAVE_EL = 'cognivida-elementos';
  const aplicarElementos = v => { if (v && v !== 'normal') document.documentElement.dataset.elementos = v; else delete document.documentElement.dataset.elementos; };
  let guardadoEl = null;
  try { guardadoEl = localStorage.getItem(CLAVE_EL); } catch (e) { /* sin almacenamiento */ }
  aplicarElementos(guardadoEl);
  if (guardadoEl && $('#el-' + guardadoEl)) $('#el-' + guardadoEl).checked = true;
  const TAM_PREVIA = { 'tam-pequeno': '.9rem', 'tam-normal': '1.05rem', 'tam-grande': '1.3rem' };
  $$('input[name="tamano"]').forEach(r => r.addEventListener('change', () => { $('#vista-previa').style.fontSize = TAM_PREVIA[r.id]; }));
  $('#btn-guardar-tamano').addEventListener('click', () => {
    const el = $('input[name="elementos"]:checked');
    const v = el ? el.value : 'normal';
    aplicarElementos(v);
    try { if (v === 'normal') localStorage.removeItem(CLAVE_EL); else localStorage.setItem(CLAVE_EL, v); } catch (e) { /* solo en esta visita */ }
    $('#vista-previa').style.fontSize = '';
  });
  $('#btn-restablecer-tamano').addEventListener('click', () => {
    $('#el-normal').checked = true;
    aplicarElementos('normal');
    try { localStorage.removeItem(CLAVE_EL); } catch (e) { /* nada que borrar */ }
    $('#vista-previa').style.fontSize = '';
  });

  // AM-14: «Cancelar» vuelve al inicio (apoyo.js ya cerró el panel)
  $('#btn-cancelar-apoyo').addEventListener('click', () => {
    if (document.body.dataset.modo === 'adulto') ir('adulto-inicio');
  });

  /* ========================= CUIDADOR ========================= */
  // Turnos: «Relevar» muestra el editor de turnos de la semana (HU-028)
  $('#btn-relevar').addEventListener('click', function () {
    const panel = $('#panel-turnos');
    panel.hidden = !panel.hidden;
    this.setAttribute('aria-expanded', String(!panel.hidden));
    this.textContent = panel.hidden ? 'Relevar' : 'Cerrar';
    if (!panel.hidden) panel.querySelector('select').focus();
  });

  // Rutinas de hoy: marcar como realizada
  $('#lista-recordatorios').addEventListener('click', e => {
    const b = e.target.closest('.cu-check');
    if (!b) return;
    const hecho = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(hecho));
    aviso(hecho ? 'Rutina marcada como realizada.' : 'Rutina marcada como pendiente.');
  });

  // Filtros con chips y búsqueda (Historial y Apoyo)
  function filtro(idChips, idLista, idBuscar, idVacio) {
    const chips = $(idChips), lista = $(idLista), buscar = $(idBuscar);
    let tipo = 'todos';
    function aplicar() {
      const q = sinTildes(buscar.value);
      let n = 0;
      Array.from(lista.children).forEach(li => {
        const ok = (tipo === 'todos' || li.dataset.tipo === tipo) && (!q || sinTildes(li.textContent).includes(q));
        li.hidden = !ok;
        if (ok) n++;
      });
      if (idVacio) $(idVacio).hidden = n > 0;
    }
    chips.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      tipo = b.dataset.filtro;
      chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      aplicar();
    });
    buscar.addEventListener('input', aplicar);
  }
  filtro('#filtro-docs', '#lista-docs', '#buscar-doc', '#docs-vacio');
  filtro('#filtro-apoyo', '#lista-apoyo', '#buscar-apoyo');

  // Favoritos, intereses y guía rápida
  document.addEventListener('click', e => {
    const est = e.target.closest('.cu-estrella, .cu-intereses button');
    if (est) est.setAttribute('aria-pressed', String(est.getAttribute('aria-pressed') !== 'true'));
    const leer = e.target.closest('[data-leer]');
    if (leer) {
      const extra = leer.closest('li').querySelector('.cu-extra');
      extra.hidden = !extra.hidden;
      leer.textContent = extra.hidden ? 'Leer guía rápida' : 'Ocultar guía';
    }
  });

  // Respiración guiada 4×4 (texto y voz)
  let respirando = null;
  $('#btn-respirar').addEventListener('click', function () {
    const span = this.querySelector('span');
    if (respirando) { clearInterval(respirando); respirando = null; span.textContent = 'Iniciar ejercicio guiado'; return; }
    const fases = ['Inhala... 4 segundos', 'Sostén... 4 segundos', 'Exhala... 4 segundos'];
    let i = 0, vueltas = 0;
    const paso = () => {
      span.textContent = fases[i];
      i = (i + 1) % 3;
      if (i === 0 && ++vueltas > 4) { clearInterval(respirando); respirando = null; span.textContent = 'Ejercicio terminado. ¡Bien hecho!'; }
    };
    paso();
    respirando = setInterval(paso, 4000);
  });
  $('#btn-inscribirme').addEventListener('click', function () {
    this.textContent = 'Inscrito: te enviaremos el enlace del círculo';
    this.disabled = true;
  });

  // Voz afectiva: probar el mensaje
  $('#btn-probar-voz').addEventListener('click', () => {
    if (!hablar($('#texto-voz').textContent.replace(/"/g, ''))) aviso('Tu navegador no puede reproducir voz.');
  });
})();
