// ==========================================================
// CogniVida - asistente.js (Semana 14)
// Asistente conversacional para orientar al usuario (Saul Mamani)
// Código base generado con Gemini. Las líneas con "CAMBIO" son
// correcciones hechas al probarlo en la landing.
// ==========================================================
(function () {
  "use strict";

  // PASO 1: Constantes de configuración y diccionario de intenciones
  // CAMBIO: Gemini usaba 145 px fijos; en celular el encabezado mide la mitad
  function alturaEncabezado() {
    var cabecera = document.querySelector(".cabecera");
    return (cabecera ? cabecera.offsetHeight : 130) + 15;
  }

  var INTENCIONES = [
    { id: "actividades-hoy", nombre: "Actividades de hoy",
      palabras: ["actividad", "actividades", "tareas", "pendientes", "que hago hoy"] },      // CAMBIO: sin "hoy" ni "hacer", daban falsos positivos
    { id: "medicamentos", nombre: "Registro de medicamentos",
      palabras: ["pastilla", "pastillas", "medicamento", "medicamentos", "medicina", "medicinas", "remedio", "remedios", "dosis", "toma"] },
    { id: "tamano", nombre: "Tamaño de letra y lectura",
      palabras: ["letra", "letras", "agrandar", "tamano", "texto", "grande", "leer", "fuente", "no veo"] },
    { id: "cuidador", nombre: "Panel del cuidador",
      palabras: ["familiar", "familia", "cuidador", "seguimiento", "monitoreo", "turno", "turnos", "cita", "citas", "sos"] },
    { id: "contacto", nombre: "Contacto y ayuda",
      palabras: ["ayuda", "apoyo", "contacto", "soporte", "telefono", "emergencia", "hablar", "pedir ayuda"] },
    { id: "mi-dia", nombre: "Mi día",
      palabras: ["mi dia", "resumen", "agenda", "empezar"] },
    { id: "rutina-semana", nombre: "Mi rutina",
      palabras: ["rutina", "semana", "semanal", "calendario", "horario"] },
    { id: "progreso-am", nombre: "Mi progreso",
      palabras: ["progreso", "avance", "avances", "resultados", "como voy"] },
    // CAMBIO: en la landing, #orientador sirve para elegir ejercicio y #ejercicio para resolverlo
    { id: "orientador", nombre: "Elegir un ejercicio",
      palabras: ["ejercicio", "ejercicios", "memoria", "juego", "entrenar", "mente", "atencion"] },
    { id: "ejercicio", nombre: "Ejercicio de orientación",
      palabras: ["orientacion", "fecha", "donde estoy", "preguntas", "cuestionario"] },
    // CAMBIO: los pacientes están en el panel clínico, no en el del cuidador
    { id: "profesional", nombre: "Panel clínico del profesional",
      palabras: ["paciente", "pacientes", "historial", "reporte", "dni", "profesional", "medico", "doctora", "doctor", "especialista", "clinico"] },
    { id: "servicios", nombre: "Servicios de CogniVida",
      palabras: ["servicio", "servicios", "ofrece", "funciones", "modulos"] },
    { id: "nosotros", nombre: "Quiénes somos",
      palabras: ["nosotros", "quienes somos", "equipo", "mision", "vision"] },
    { id: "inicio", nombre: "Inicio de la página",
      palabras: ["inicio", "arriba", "principio", "portada"] }
  ];

  // Tres opciones seguras cuando el asistente no entiende (Confianza calibrada)
  var OPCIONES_RESCATE = [
    { id: "actividades-hoy", nombre: "Actividades de hoy" },
    { id: "medicamentos", nombre: "Medicamentos" },
    { id: "contacto", nombre: "Contacto y ayuda" }
  ];

  if(document.body.classList.contains('portal-v2')){var permitidas=['actividades-hoy','tamano','contacto','mi-dia','rutina-semana','progreso-am','orientador','ejercicio'];INTENCIONES=INTENCIONES.filter(i=>permitidas.includes(i.id));OPCIONES_RESCATE=OPCIONES_RESCATE.filter(i=>permitidas.includes(i.id));OPCIONES_RESCATE.push({id:'orientador',nombre:'Ejercicios'});}
  // CAMBIO (versión final): se ocultan las sugerencias de otros perfiles
  if (document.body.classList.contains('portal-v2')) {
    document.querySelectorAll('.asis-sugerencia').forEach(function (b) {
      if (!buscarPermitida(b.getAttribute('data-consulta'))) b.hidden = true;
    });
  }
  function buscarPermitida(t) { return ['registrar una pastilla', 'ver a un paciente'].indexOf(t) === -1; }
  // PASO 2: Referencias al DOM y estado interno
  var btnAbrir = document.getElementById("asis-btn-abrir");
  var panel = document.getElementById("asis-panel");
  var btnCerrar = document.getElementById("asis-btn-cerrar");
  var avisoSoporte = document.getElementById("asis-aviso-soporte");
  var formulario = document.getElementById("asis-formulario");
  var entrada = document.getElementById("asis-entrada");
  var respuesta = document.getElementById("asis-respuesta");
  var bloqueConfirmacion = document.getElementById("asis-confirmacion");
  var preguntaConfirmacion = document.getElementById("asis-pregunta-confirmacion");
  var btnSi = document.getElementById("asis-btn-si");
  var btnNo = document.getElementById("asis-btn-no");
  var bloqueRecuperacion = document.getElementById("asis-recuperacion");
  var btnVolverPanel = document.getElementById("asis-btn-volver-panel");
  var barraVolver = document.getElementById("asis-barra-volver");
  var textoVolver = document.getElementById("asis-texto-volver");
  var btnVolverFlotante = document.getElementById("asis-btn-volver-flotante");
  var botonesSugerencia = document.querySelectorAll(".asis-sugerencia");

  // Si falta la estructura básica, salimos sin romper la página
  if (!btnAbrir || !panel || !formulario || !entrada || !respuesta) {
    return;
  }

  var intencionPendiente = null;
  var posicionAnterior = null;
  var pantallaAnterior = null;

  // PASO 3: Verificación de compatibilidad del navegador (degradación elegante)
  var soportaDesplazamiento = typeof window.scrollTo === "function";
  if (!soportaDesplazamiento && avisoSoporte) {
    avisoSoporte.hidden = false;
    avisoSoporte.textContent =
      "Tu navegador no permite el desplazamiento automático. Puedes usar el menú superior de la página para ir a cada sección.";
  }

  // PASO 4: Funciones auxiliares de texto y navegación
  function normalizarTexto(texto) {
    var limpio = String(texto || "").toLowerCase().trim();
    if (typeof limpio.normalize === "function") {
      limpio = limpio.normalize("NFD").replace(/[̀-ͯ]/g, "");
    }
    return limpio.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  function buscarIntencion(consulta) {
    var texto = normalizarTexto(consulta);
    if (!texto) {
      return null;
    }
    // CAMBIO: se comparan palabras completas. Antes «solamente» contenía «mente» y abría ejercicios
    texto = " " + texto + " ";

    var mejorCoincidencia = null;
    var mayorPuntaje = 0;

    for (var i = 0; i < INTENCIONES.length; i++) {
      var item = INTENCIONES[i];
      var puntaje = 0;

      for (var j = 0; j < item.palabras.length; j++) {
        var palabra = normalizarTexto(item.palabras[j]);
        if (texto.indexOf(" " + palabra + " ") !== -1) {
          puntaje += palabra.length;
        }
      }

      if (puntaje > mayorPuntaje) {
        mayorPuntaje = puntaje;
        mejorCoincidencia = item;
      }
    }

    return mejorCoincidencia;
  }

  function desplazarA(yDestino) {
    if (!soportaDesplazamiento) {
      return false;
    }
    // CAMBIO: respeta la preferencia de menos movimiento
    var menosMovimiento = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      window.scrollTo({ top: Math.max(0, yDestino), behavior: menosMovimiento ? "auto" : "smooth" });
    } catch (e) {
      // Alternativa para navegadores antiguos sin soporte para objeto options
      window.scrollTo(0, Math.max(0, yDestino));
    }
    return true;
  }

  // PASO 5: Gestión de apertura, cierre y foco accesible
  function abrirPanel() {
    panel.hidden = false;
    panel.scrollTop = 0;                        // CAMBIO: siempre se ve primero cómo funciona
    btnAbrir.setAttribute("aria-expanded", "true");
    entrada.focus({ preventScroll: true });     // CAMBIO: sin mover el panel
  }

  function cerrarPanel() {
    panel.hidden = true;
    btnAbrir.setAttribute("aria-expanded", "false");
    btnAbrir.focus();
  }

  // PASO 6: Renderizado de respuestas, confirmación y rescate
  function limpiarEstadoRespuesta() {
    respuesta.classList.remove("asis-exito", "asis-aviso");
    respuesta.innerHTML = "";
    bloqueConfirmacion.hidden = true;
    intencionPendiente = null;
  }

  function mostrarPropuesta(intencion) {
    limpiarEstadoRespuesta();
    var destino = document.getElementById(intencion.id);

    if (!destino) {
      respuesta.classList.add("asis-aviso");
      respuesta.innerHTML =
        "<p>Reconocí la sección <strong>" + intencion.nombre +
        "</strong>, pero no está disponible en esta página. Usa el menú superior para navegar manualmente.</p>";
      return;
    }

    intencionPendiente = intencion;
    respuesta.classList.add("asis-exito");
    respuesta.innerHTML = "<p>Encontré una sección relacionada con tu búsqueda.</p>";
    preguntaConfirmacion.textContent = "Puedo llevarte a «" + intencion.nombre + "». ¿Vamos?";
    bloqueConfirmacion.hidden = false;
    btnSi.focus();
    bloqueConfirmacion.scrollIntoView({ block: "nearest" });   // CAMBIO: la pregunta queda a la vista
  }

  function mostrarNoEntendido() {
    limpiarEstadoRespuesta();
    respuesta.classList.add("asis-aviso");

    var texto = document.createElement("p");
    texto.textContent =
      "No pude identificar la sección con esas palabras. Prueba con una de estas tres opciones:";
    respuesta.appendChild(texto);

    var contenedorOpciones = document.createElement("div");
    contenedorOpciones.className = "asis-opciones-rescate";

    for (var i = 0; i < OPCIONES_RESCATE.length; i++) {
      (function (opcion) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "boton secundario";
        btn.textContent = opcion.nombre;
        btn.addEventListener("click", function () {
          mostrarPropuesta(opcion);
        });
        contenedorOpciones.appendChild(btn);
      })(OPCIONES_RESCATE[i]);
    }

    respuesta.appendChild(contenedorOpciones);
    respuesta.scrollIntoView({ block: "nearest" });            // CAMBIO
  }

  function procesarConsulta(textoConsulta) {
    var limpio = String(textoConsulta || "").trim();
    if (!limpio) {
      limpiarEstadoRespuesta();
      respuesta.classList.add("asis-aviso");
      respuesta.innerHTML = "<p>Escribe una palabra o toca una de las opciones frecuentes.</p>";
      entrada.focus();
      return;
    }

    var encontrada = buscarIntencion(limpio);
    if (encontrada) {
      mostrarPropuesta(encontrada);
    } else {
      mostrarNoEntendido();
    }
  }

  // PASO 7: Navegación confirmada y recuperación
  function ejecutarNavegacion() {
    if (!intencionPendiente) {
      return;
    }

    var destino = document.getElementById(intencionPendiente.id);
    if (!destino) {
      return;
    }

    // Guardar posición actual antes de mover la página
    posicionAnterior = window.pageYOffset || document.documentElement.scrollTop || 0;
    pantallaAnterior = location.hash;                 // CAMBIO (versión final)

    var rect = destino.getBoundingClientRect();
    var yObjetivo = rect.top + posicionAnterior - alturaEncabezado();
    var nombreDestino = intencionPendiente.nombre;
    var idDestino = intencionPendiente.id;

    // CAMBIO (versión final): en el portal cada sección es una pantalla; se cambia de vista
    var movido;
    if (window.CogniPortal) {
      window.CogniPortal.ir(idDestino);
      movido = true;
    } else {
      movido = desplazarA(yObjetivo);
    }
    if (!movido) {
      // Alternativa manual si el navegador no soporta scrollTo
      window.location.hash = "#" + idDestino;
    }

    // Permitir foco en la sección destino para lectores de pantalla
    if (!destino.hasAttribute("tabindex")) {
      destino.setAttribute("tabindex", "-1");
    }
    destino.focus({ preventScroll: true });

    // Actualizar UI de recuperación
    limpiarEstadoRespuesta();
    respuesta.classList.add("asis-exito");
    respuesta.innerHTML = "<p>Ya estás en <strong>" + nombreDestino + "</strong>.</p>";
    bloqueRecuperacion.hidden = false;

    if (barraVolver && textoVolver) {
      textoVolver.textContent = "Estás en: " + nombreDestino;
      barraVolver.hidden = false;
    }

    // CAMBIO: el panel se cierra también en escritorio para no tapar la sección;
    // la barra «Volver a donde estaba» queda visible
    panel.hidden = true;
    btnAbrir.setAttribute("aria-expanded", "false");
  }

  function volverDondeEstaba() {
    if (posicionAnterior === null) {
      return;
    }
    if (window.CogniPortal && pantallaAnterior) {     // CAMBIO (versión final)
      history.back();
    }

    desplazarA(posicionAnterior);
    posicionAnterior = null;
    bloqueRecuperacion.hidden = true;
    if (barraVolver) {
      barraVolver.hidden = true;
    }

    limpiarEstadoRespuesta();
    respuesta.classList.add("asis-exito");
    respuesta.innerHTML = "<p>Volviste al lugar donde estabas antes.</p>";
    btnAbrir.focus({ preventScroll: true });    // CAMBIO: el botón presionado desaparece, el foco no se pierde
  }

  // PASO 8: Registro de eventos
  btnAbrir.addEventListener("click", function () {
    if (panel.hidden) {
      abrirPanel();
    } else {
      cerrarPanel();
    }
  });

  btnCerrar.addEventListener("click", cerrarPanel);

  document.addEventListener("keydown", function (evento) {
    // CAMBIO: si hay una ventana (dialog) abierta, Escape la cierra a ella y no al asistente
    if (evento.key === "Escape" && !panel.hidden && !document.querySelector("dialog[open]")) {
      cerrarPanel();
    }
  });

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    procesarConsulta(entrada.value);
  });

  for (var k = 0; k < botonesSugerencia.length; k++) {
    botonesSugerencia[k].addEventListener("click", function () {
      var consulta = this.getAttribute("data-consulta");
      entrada.value = consulta;
      procesarConsulta(consulta);
    });
  }

  btnSi.addEventListener("click", ejecutarNavegacion);

  btnNo.addEventListener("click", function () {
    limpiarEstadoRespuesta();
    respuesta.innerHTML = "<p>De acuerdo, nos quedamos aquí. Puedes elegir otra opción cuando quieras.</p>";
    entrada.focus();
  });

  // CAMBIO: la persona puede cerrar la barra si decide quedarse en la sección
  document.getElementById("asis-btn-quedarme").addEventListener("click", function () {
    barraVolver.hidden = true;
    btnAbrir.focus({ preventScroll: true });
  });

  btnVolverPanel.addEventListener("click", volverDondeEstaba);
  if (btnVolverFlotante) {
    btnVolverFlotante.addEventListener("click", volverDondeEstaba);
  }
})();
