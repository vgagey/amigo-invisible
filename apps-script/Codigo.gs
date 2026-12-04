/**
 * yori, Sorteo Navideño: datos, permisos y mails.
 * Ver README.md para instalarlo.
 */

// Dirección pública de la app, terminada en "/". Se usa en los links de los mails.
var URL_APP = 'https://yori.giwa-ia.com/';

var MAX_PERSONAS = 40;
var MAX_CREACIONES_POR_DIA = 30; // reserva cupo de mails para los sorteos
var MAX_CREACIONES_POR_MAIL = 3; // por día
var INTENTOS_PIN = 5;
var MINUTOS_ENTRE_PINES = 2; // espera para pedir otro PIN
var PINES_POR_PERSONA = 5; // por día
var PINES_POR_MAIL = 3; // por día
var PINES_POR_SORTEO = 60; // por día
var MINUTOS_PIN = 30; // validez de un PIN
var INTENTOS_TELEFONO = 5; // cada 15 minutos, por nombre
var INTENTOS_INVITACION = 10; // después hay que enviar otro PIN
var MAX_DATOS = 49000; // por sorteo: es lo que entra en una celda
var MAX_TEXTO_PERFIL = 500; // suma de los textos de una lista de deseos
var MAX_GUSTOS = 12;
var MAX_HIJOS = 5; // perfiles de hijos que no participan, por adulto
var DIAS_HASTA_BORRAR = 30;
var MAX_ESPECIALES = 20;
var ACCESOS_POR_MAIL = 5; // por día
var ACCESOS_POR_DIA = 60; // en total

/** Ejecutar una sola vez, a mano, desde el editor. */
function instalar() {
  hoja_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'borrarVencidos') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('borrarVencidos').timeBased().everyDays(1).atHour(4).create();
}

function doGet() {
  return responder_({ ok: true });
}

function doPost(e) {
  try {
    var pedido = JSON.parse(e.postData.contents);
    var accion = Object.prototype.hasOwnProperty.call(ACCIONES_, pedido.accion) && ACCIONES_[pedido.accion];
    if (!accion) throw aviso_('Acción desconocida.');
    return responder_({ ok: true, datos: accion(pedido) });
  } catch (error) {
    if (!error.paraMostrar) console.error(error.stack || error);
    return responder_({
      ok: false,
      error: error.paraMostrar ? error.message : 'Algo falló. Probá de nuevo en un rato.',
      sinAcceso: error.sinAcceso === true
    });
  }
}

function responder_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}

function aviso_(mensaje) {
  var error = new Error(mensaje);
  error.paraMostrar = true;
  return error;
}

function sinAcceso_(mensaje) {
  var error = aviso_(mensaje);
  error.sinAcceso = true;
  return error;
}

/* ---------- Acciones ---------- */

var ACCIONES_ = {
  // Sin cuenta
  crear: crear_,
  grupo: grupo_,
  pedirPin: pedirPin_,
  entrar: entrar_,
  pedirLink: pedirLink_,
  familia: familia_,
  acceder: acceder_,
  misEventos: misEventos_,
  existen: existen_,
  sinLeer: sinLeer_,
  entrarConClave: entrarConClave_,
  reclamar: reclamar_,
  claveConLink: claveConLink_,
  entrarConMail: entrarConMail_,
  // Quien organiza
  admin: function (p) { return verAdmin_(abrirAdmin_(p)); },
  guardarEvento: conAdmin_(guardarEvento_),
  agregarPersona: conAdmin_(agregarPersona_),
  editarPersona: conAdmin_(editarPersona_),
  quitarPersona: conAdmin_(quitarPersona_),
  agregarExclusion: conAdmin_(agregarExclusion_),
  quitarExclusion: conAdmin_(quitarExclusion_),
  limpiarExclusiones: conAdmin_(limpiarExclusiones_),
  aceptarPropuesta: conAdmin_(aceptarPropuesta_),
  descartarPropuesta: conAdmin_(descartarPropuesta_),
  mantenerExclusion: conAdmin_(mantenerExclusion_),
  reglaFamilia: conAdmin_(reglaFamilia_),
  guardarEspecial: conAdmin_(guardarEspecial_),
  quitarEspecial: conAdmin_(quitarEspecial_),
  proponerMail: conAdmin_(proponerMail_),
  corregirTelefono: conAdmin_(corregirTelefono_),
  liberar: conAdmin_(liberar_),
  reabrir: conAdmin_(reabrir_),
  sortear: sortear_,
  reenviar: reenviar_,
  invitar: invitar_,
  simular: simular_,
  linkFamilia: linkFamilia_,
  linkPersonal: linkPersonal_,
  pedirEmergencia: pedirEmergencia_,
  verSorteo: verSorteo_,
  // Participantes
  yo: yo_,
  descubrir: descubrir_,
  nucleo: nucleo_,
  mensajes: mensajes_,
  hilo: hilo_,
  escribir: escribir_,
  conectarTelegram: conectarTelegram_,
  jugar: conAdmin_(jugar_),
  guardarClave: guardarClave_,
  guardarDeseos: guardarDeseos_,
  guardarPerfil: guardarPerfil_,
  quitarPerfil: quitarPerfil_,
  dejarDeCompartir: dejarDeCompartir_,
  compartirGestion: compartirGestion_,
  confirmarMail: confirmarMail_,
  rechazarMail: rechazarMail_,
  salir: salir_,
  eliminarEvento: eliminarEvento_,
  // Cuenta
  miFamilia: miFamilia_,
  guardarMiFamilia: guardarMiFamilia_,
  darseDeBaja: darseDeBaja_
};

function crear_(pedido) {
  var nombre = validarNombre_(pedido.nombre);
  var mail = validarMail_(pedido.mail);
  if (!mail) throw aviso_('Completá tu mail.');
  if (pedido.acepta !== true) throw aviso_('Para seguir, aceptá el aviso de privacidad.');
  var evento = leerEvento_(pedido);

  return conCandado_(function () {
    contarCreacion_(huella_(mail));
    exigirCupo_(1);

    var token = nuevoToken_();
    var sorteo = {
      id: 's' + nuevoToken_().slice(0, 16),
      admin: huella_(token),
      organizador: { nombre: nombre, mail: mail },
      evento: evento,
      personas: [],
      exclusiones: [],
      propuestas: true, // los sorteos anteriores no tienen esta marca y siguen sin propuestas
      descartadas: [],
      reglaFamilia: true, // no se regala dentro de la familia
      especiales: [],
      estado: 'abierto',
      parejas: ''
    };
    enviarMail_({
      para: mail,
      asunto: 'Tu sorteo ' + evento.nombre + ' en yori',
      titulo: 'Hola, ' + nombre,
      texto: 'Con este link administrás tu sorteo. Es privado: no lo reenvíes. Si no creaste ningún sorteo, ignorá este mail.',
      boton: 'Administrar mi sorteo',
      url: URL_APP + '#/a/' + sorteo.id + '/' + token
    });
    guardar_(sorteo);
    return {};
  });
}

function verAdmin_(s) {
  return {
    id: s.id,
    organizador: s.organizador.nombre,
    evento: s.evento,
    estado: s.estado,
    ingreso: s.ingreso === 'clave' ? 'clave' : 'mail',
    personas: s.personas.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, tipo: p.tipo, telefono: p.telefono || '', correo: p.correo || '', mail: p.mail, responsable: p.responsable || '', acargo: aCargo_(p),
        pareja: p.pareja || '', padres: p.padres || [], mailPropuesto: p.mailPropuesto || '',
        validada: p.validada || '', entro: p.entro === true, vio: p.vio === true, envio: p.envio || ''
      };
    }),
    exclusiones: s.exclusiones,
    reglaFamilia: s.reglaFamilia === true,
    especiales: s.especiales || [],
    verificacion: s.estado === 'abierto' ? verificar_(s, s.exclusiones) : null,
    propuestas: propuestas_(s),
    verificacionConPropuestas: propuestas_(s).length ? verificar_(s, s.exclusiones.concat(comoExclusiones_(propuestas_(s)))) : null,
    sinRelacion: sinRelacion_(s),
    juego: verJuego_(s)
  };
}

/** Usa la misma función que el sorteo real, sin guardar nada. */
function verificar_(s, exclusiones) {
  if (esRobar_(s)) return s.personas.length >= 3 ? { ok: true, motivo: '' } : { ok: false, motivo: 'Hacen falta al menos 3 participantes.' };
  try {
    repartirRegalos_(s, exclusiones);
    return { ok: true, motivo: '' };
  } catch (error) {
    return { ok: false, motivo: error.message };
  }
}

/** Ejemplo de emparejamiento: no se guarda ni influye en el sorteo. */
function simular_(pedido) {
  var s = abrirAdmin_(pedido);
  exigirAbierto_(s);
  var parejas;
  try {
    parejas = repartirRegalos_(s, s.exclusiones);
  } catch (error) {
    throw aviso_(error.message);
  }
  return detalle_(s, parejas);
}

/* ---------- Reglas del sorteo: familia, exclusiones y regalos especiales ----------
 * Son tres cosas distintas y se guardan por separado. Acá se juntan solo para sortear,
 * siempre con la misma función de Sorteo.gs. */

/** De cada persona, a qué familia pertenece. Sale de la pareja y de madre o padre. */
function familias_(s) {
  var de = {};
  var raiz = function (id) { while (de[id] !== id) id = de[id]; return id; };
  s.personas.forEach(function (p) { de[p.id] = p.id; });
  s.personas.forEach(function (p) {
    [p.pareja].concat(p.padres || []).forEach(function (id) { if (id && de[id]) de[raiz(p.id)] = raiz(id); });
  });
  var grupo = {};
  s.personas.forEach(function (p) { grupo[p.id] = raiz(p.id); });
  return grupo;
}

function mismaFamilia_(s, a, b) {
  if (s.reglaFamilia !== true) return false;
  var grupo = familias_(s);
  return grupo[a] === grupo[b];
}

function reglaFamilia_(s, pedido) {
  exigirAbierto_(s);
  s.reglaFamilia = pedido.activa === true;
}

/** Quien recibe un regalo especial adicional y no recibe otro del sorteo. Solo quienes no regalan. */
function cubierta_(s, p) {
  // Un menor con regalo especial adicional, sin "también recibe del sorteo", queda fuera del sorteo (no regala ni recibe por sorteo).
  return p.tipo === 'nino' && (s.especiales || []).some(function (e) {
    return e.modo === 'adicional' && e.a === p.id && !e.tambien;
  }) && !s.especiales.some(function (e) { return e.modo === 'reemplaza' && e.a === p.id; });
}

function repartirRegalos_(s, exclusiones) {
  var personas = s.personas.filter(function (p) { return !cubierta_(s, p); });
  var reglas = exclusiones.slice();
  if (s.reglaFamilia === true) {
    var grupo = familias_(s);
    personas.forEach(function (x) {
      personas.forEach(function (y) { if (x.id !== y.id && grupo[x.id] === grupo[y.id]) reglas.push({ de: x.id, a: y.id }); });
    });
  }
  (s.especiales || []).forEach(function (e) {
    if (e.modo === 'adicional') {
      reglas.push({ de: e.de, a: e.a }); // su regalo del sorteo va a otra persona
      return;
    }
    var tipo = buscarPersona_(s, e.a).tipo;
    if (!cruza_(s, buscarPersona_(s, e.de), buscarPersona_(s, e.a))) throw new Error('Un regalo especial reemplaza a uno que esta modalidad no sortea. Revisalo en Especiales.');
    reglas = reglas.filter(function (x) { return !(x.de === e.de && x.a === e.a); });
    personas.forEach(function (x) { if (x.tipo === tipo && x.id !== e.a) reglas.push({ de: e.de, a: x.id }); });
  });
  // Sin niños por sortear, los adultos se regalan entre sí.
  var hayNinos = personas.some(function (p) { return p.tipo === 'nino'; });
  return sortearPersonas(personas, reglas, hayNinos ? s.evento.modalidad : 'A');
}

/** Lo que da una persona, con lo especial aparte de lo que salió del sorteo. */
function regalosDe_(s, parejas, id) {
  var propios = (s.especiales || []).filter(function (e) { return e.de === id; });
  var reemplazos = propios.filter(function (e) { return e.modo === 'reemplaza'; }).map(function (e) { return e.a; });
  return (parejas[id] || []).map(function (a) { return { a: a, especial: reemplazos.indexOf(a) !== -1 }; })
    .concat(propios.filter(function (e) { return e.modo === 'adicional'; }).map(function (e) { return { a: e.a, especial: true, aparte: true }; }));
}

function detalle_(s, parejas) {
  return s.personas.filter(function (p) { return parejas[p.id]; }).map(function (p) {
    var regalos = regalosDe_(s, parejas, p.id);
    var nombres = function (especial) {
      return regalos.filter(function (x) { return x.especial === especial; }).map(function (x) { return buscarPersona_(s, x.a).nombre; });
    };
    return { nombre: p.nombre, regalaA: nombres(false), especiales: nombres(true) };
  });
}

function guardarEspecial_(s, pedido) {
  exigirAbierto_(s);
  var de = buscarPersona_(s, pedido.de);
  var a = buscarPersona_(s, pedido.a);
  var modo = pedido.modo === 'reemplaza' ? 'reemplaza' : 'adicional';
  if (de.tipo !== 'adulto') throw aviso_('Quien regala tiene que ser un adulto.');
  if (de.id === a.id) throw aviso_('Elegí dos personas distintas.');
  var otros = (s.especiales || []).filter(function (e) { return e.id !== pedido.especial; });
  if (otros.length >= MAX_ESPECIALES) throw aviso_('El máximo es de ' + MAX_ESPECIALES + ' regalos especiales.');
  if (otros.some(function (e) { return e.de === de.id && e.a === a.id; })) throw aviso_('Ese regalo especial ya está cargado.');
  if (modo === 'reemplaza') {
    if (!cruza_(s, de, a)) throw aviso_('En esta modalidad ese regalo no sale del sorteo: elegí Adicional.');
    otros.forEach(function (e) {
      if (e.modo !== 'reemplaza') return;
      if (e.a === a.id && a.tipo === 'adulto') throw aviso_(a.nombre + ' ya tiene un regalo que reemplaza al del sorteo.');
      if (e.de === de.id && buscarPersona_(s, e.a).tipo === a.tipo) throw aviso_(de.nombre + ' ya tiene reemplazado ese regalo.');
    });
  }
  s.especiales = otros.concat({ id: pedido.especial || 'e' + nuevoToken_().slice(0, 8), de: de.id, a: a.id, modo: modo, tambien: pedido.tambien === true });
}

function quitarEspecial_(s, pedido) {
  exigirAbierto_(s);
  s.especiales = (s.especiales || []).filter(function (e) { return e.id !== pedido.especial; });
}

function guardarEvento_(s, pedido) {
  exigirAbierto_(s);
  s.evento = leerEvento_(pedido, s.evento.ocasion);
}

var OCASIONES_ = { navidad: 'Navidad en familia', amigo: 'Amigo Invisible', oficina: 'Regalos en la oficina', distancia: 'Amigo Invisible a distancia', robar: 'Robar regalos' };

function leerEvento_(pedido, ocasionActual) {
  var ocasion = OCASIONES_[pedido.ocasion] ? pedido.ocasion : ocasionActual || 'navidad';
  return {
    nombre: validarTexto_(pedido.encuentro, 60) || OCASIONES_[ocasion],
    fecha: validarFecha_(pedido.fecha),
    presupuesto: validarPresupuesto_(pedido.presupuesto),
    mensaje: validarTexto_(pedido.mensaje, 500),
    modalidad: pedido.modalidad === 'B' ? 'B' : 'A',
    ocasion: ocasion
  };
}

function agregarPersona_(s, pedido) {
  exigirAbierto_(s);
  if (s.personas.length >= MAX_PERSONAS) throw aviso_('El máximo es de ' + MAX_PERSONAS + ' personas.');
  var nombre = validarNombre_(pedido.nombre);
  exigirNombreLibre_(s, nombre, null);
  var tipo = validarTipo_(pedido.tipo);
  var responsable = leerResponsable_(s, pedido, tipo, null);
  var contacto = leerContacto_(pedido, responsable);
  s.personas.push({
    id: 'p' + nuevoToken_().slice(0, 8),
    nombre: nombre,
    tipo: tipo,
    telefono: contacto.telefono,
    correo: contacto.correo,
    mail: '',
    responsable: responsable,
    deseos: '',
    sesiones: []
  });
  leerOtroACargo_(s, s.personas[s.personas.length - 1], pedido);
  guardarRelaciones_(s, s.personas[s.personas.length - 1], pedido);
}

function editarPersona_(s, pedido) {
  exigirAbierto_(s);
  var p = buscarPersona_(s, pedido.persona);
  var nombre = validarNombre_(pedido.nombre);
  exigirNombreLibre_(s, nombre, p.id);
  var tipo = validarTipo_(pedido.tipo);
  if (tipo !== 'adulto') {
    exigirSinNinos_(s, p);
    exigirSinRelaciones_(s, p);
    if ((s.especiales || []).some(function (e) { return e.de === p.id; })) throw aviso_(p.nombre + ' da un regalo especial. Quitalo primero.');
    if (leerLista_(p.deseos).hijos.length) throw aviso_(p.nombre + ' tiene menores a cargo en su lista. Primero tiene que quitarlos desde Mi regalo.');
  }
  var responsable = leerResponsable_(s, pedido, tipo, p.id);
  var contacto = leerContacto_(pedido, responsable);
  if (p.validada && responsable && !p.responsable) throw aviso_('Ya validó su acceso. Si va a quedar a cargo de otra persona, primero usá Liberar.');
  if (p.validada && contacto.correo !== (p.correo || '')) throw aviso_('Ya validó su mail. Para corregirlo usá Corregir mail; si cambia la persona, usá Liberar.');
  if ((p.responsable || '') !== responsable && (p.responsable || tieneLista_(p))) {
    if (pedido.vaciar !== true) throw aviso_('Cambia quién está a cargo de ' + p.nombre + '. Para seguir hay que confirmarlo: si tiene deseos cargados, se borran.');
    p.deseos = '';
  }
  if (responsable !== (p.responsable || '')) p.gestores = [];
  if (contacto.correo !== (p.correo || '')) quitarAccesos_(p);
  p.telefono = contacto.telefono;
  p.correo = contacto.correo;
  p.nombre = nombre;
  p.tipo = tipo;
  p.responsable = responsable;
  leerOtroACargo_(s, p, pedido);
  guardarRelaciones_(s, p, pedido);
}

/** Un menor está a cargo de uno o dos adultos. El primero es interno (sostiene la gestión); para el usuario son iguales. */
function aCargo_(p) {
  return p.responsable ? [p.responsable].concat((p.gestores || []).filter(function (id) { return id !== p.responsable; })) : [];
}

function nombresACargo_(s, p) {
  return aCargo_(p).map(function (id) { return buscarPersona_(s, id).nombre; }).join(' y ');
}

/** Segundo adulto a cargo, opcional. Si el pedido no lo trae, no se toca. */
function leerOtroACargo_(s, p, pedido) {
  if (p.tipo !== 'nino' || pedido.otroACargo === undefined) return;
  if (!pedido.otroACargo) { p.gestores = []; return; }
  if (pedido.otroACargo === p.responsable) throw aviso_('Elegí a otro adulto.');
  p.gestores = [adulto_(s, pedido.otroACargo, p.id, 'Quien está a cargo').id];
}

/** Un adulto deja de estar a cargo: si había otro, sigue ese. Si era el único, no se puede. */
function soltarACargo_(s, adulto) {
  var solos = s.personas.filter(function (x) { var a = aCargo_(x); return a.length === 1 && a[0] === adulto.id; });
  if (solos.length) throw aviso_(adulto.nombre + ' es quien está a cargo de ' + solos.map(function (x) { return x.nombre; }).join(', ') + '. Primero sumá a otro adulto a cargo.');
  s.personas.forEach(function (x) {
    if (x.gestores) x.gestores = x.gestores.filter(function (id) { return id !== adulto.id; });
    if (x.responsable === adulto.id) x.responsable = x.gestores.shift();
  });
}

/** Todo menor está a cargo de un único adulto. */
function leerResponsable_(s, pedido, tipo, idPropio) {
  if (tipo !== 'nino') return '';
  if (!pedido.responsable) throw aviso_('Elegí quién está a cargo.');
  var adulto = buscarPersona_(s, pedido.responsable);
  if (adulto.tipo !== 'adulto' || adulto.id === idPropio) throw aviso_('Quien está a cargo tiene que ser un adulto.');
  return adulto.id;
}

/** Mail, teléfono o los dos. Con mail recibe link y PIN; sin mail, entra con su teléfono. */
function leerContacto_(pedido, responsable) {
  // Un menor puede tener mail y acceso propio; igual sigue a cargo de su responsable.
  if (responsable) return { telefono: '', correo: validarMail_(pedido.correo) };
  var correo = validarMail_(pedido.correo);
  var telefono = correo && !pedido.telefono ? '' : validarTelefono_(pedido.telefono);
  return { telefono: telefono, correo: correo };
}

/**
 * Pareja y madre o padre son datos familiares: no dan acceso a nada. El único
 * permiso es p.responsable, que es uno solo. Si el pedido no trae relaciones, no se tocan.
 */
function guardarRelaciones_(s, p, pedido) {
  if (p.tipo !== 'adulto') {
    if (pedido.padre1 !== undefined || pedido.padre2 !== undefined) {
      var ids = [pedido.padre1, pedido.padre2].filter(Boolean);
      if (ids.length === 2 && ids[0] === ids[1]) ids.pop();
      p.padres = ids.map(function (id) { return adulto_(s, id, p.id, 'Madre / Padre').id; });
    }
  } else {
    p.padres = [];
    if (pedido.pareja !== undefined) {
      var otra = pedido.pareja ? adulto_(s, pedido.pareja, p.id, 'La pareja') : null;
      if (otra && otra.pareja && otra.pareja !== p.id) throw aviso_(otra.nombre + ' ya tiene otra pareja cargada.');
      s.personas.forEach(function (x) { if (x.pareja === p.id) x.pareja = ''; });
      p.pareja = otra ? otra.id : '';
      if (otra) otra.pareja = p.id;
    }
  }
  limpiarDescartes_(s);
}

function adulto_(s, id, idPropio, quien) {
  var x = buscarPersona_(s, id);
  if (x.tipo !== 'adulto' || x.id === idPropio) throw aviso_(quien + ' tiene que ser otro adulto.');
  return x;
}

function exigirSinRelaciones_(s, p) {
  if (p.pareja) throw aviso_('Primero quitá la pareja de ' + p.nombre + '.');
  var hijos = s.personas.filter(function (x) { return (x.padres || []).indexOf(p.id) !== -1; });
  if (hijos.length) throw aviso_(p.nombre + ' figura como Madre / Padre de ' + hijos.map(function (x) { return x.nombre; }).join(', ') + '. Cambialo primero.');
}

function exigirSinNinos_(s, p) {
  var ninos = s.personas.filter(function (x) { return aCargo_(x).indexOf(p.id) !== -1; });
  if (ninos.length) throw aviso_(p.nombre + ' está a cargo de ' + ninos.map(function (x) { return x.nombre; }).join(', ') + '. Cambialo primero.');
}

/* ---------- Propuestas de exclusión ----------
 * Salen solo de relaciones cargadas y no influyen en el sorteo hasta que se aceptan.
 * Cada descarte se guarda como "idMenor|idMayor|motivo", nunca con nombres. */

function clavePar_(a, b) {
  return a < b ? a + '|' + b : b + '|' + a;
}

function relaciones_(s) {
  var lista = [];
  var sumar = function (a, b, motivo) { lista.push({ a: a, b: b, motivo: motivo, clave: clavePar_(a, b) + '|' + motivo }); };
  s.personas.forEach(function (p) {
    if (p.pareja && p.id < p.pareja) sumar(p.id, p.pareja, 'pareja');
    (p.padres || []).forEach(function (id) { sumar(id, p.id, 'progenitor'); });
    if (p.responsable) sumar(p.responsable, p.id, 'a_cargo');
  });
  return lista;
}

function motivosDe_(s, a, b) {
  var par = clavePar_(a, b);
  return relaciones_(s).filter(function (x) { return clavePar_(x.a, x.b) === par; }).map(function (x) { return x.motivo; });
}

/** Qué cruces usa cada modalidad. */
function cruza_(s, de, a) {
  return s.evento.modalidad === 'B' ? de.tipo === 'adulto' : de.tipo === a.tipo;
}

function propuestas_(s) {
  if (!s.propuestas || s.estado !== 'abierto' || esRobar_(s)) return [];
  var pares = {};
  var orden = [];
  relaciones_(s).forEach(function (x) {
    if ((s.descartadas || []).indexOf(x.clave) !== -1) return;
    var a = buscarPersona_(s, x.a);
    var b = buscarPersona_(s, x.b);
    var falta = [[a, b], [b, a]].some(function (c) { return cruza_(s, c[0], c[1]) && !excluida_(s, c[0].id, c[1].id) && !mismaFamilia_(s, c[0].id, c[1].id); });
    if (!falta) return;
    var par = clavePar_(x.a, x.b);
    if (!pares[par]) {
      pares[par] = { de: x.a, a: x.b, motivos: [] };
      orden.push(par);
    }
    pares[par].motivos.push(x.motivo);
  });
  return orden.map(function (par) { return pares[par]; });
}

function excluida_(s, de, a) {
  return s.exclusiones.some(function (e) { return e.de === de && e.a === a; });
}

function comoExclusiones_(propuestas) {
  return propuestas.reduce(function (lista, x) { return lista.concat({ de: x.de, a: x.a }, { de: x.a, a: x.de }); }, []);
}

/** Sin par indicado, acepta todas. */
function aceptarPropuesta_(s, pedido) {
  exigirAbierto_(s);
  elegirPropuestas_(s, pedido).forEach(function (x) {
    var motivos = motivosDe_(s, x.de, x.a);
    sumarExclusion_(s, x.de, x.a, motivos);
    sumarExclusion_(s, x.a, x.de, motivos);
  });
}

function descartarPropuesta_(s, pedido) {
  exigirAbierto_(s);
  elegirPropuestas_(s, pedido).forEach(function (x) { descartar_(s, x.de, x.a); });
}

function elegirPropuestas_(s, pedido) {
  var todas = propuestas_(s);
  if (!pedido.de) return todas;
  var par = clavePar_(String(pedido.de), String(pedido.a));
  var elegidas = todas.filter(function (x) { return clavePar_(x.de, x.a) === par; });
  if (!elegidas.length) throw aviso_('Esa propuesta ya no está. Actualizá la página.');
  return elegidas;
}

function descartar_(s, a, b) {
  var par = clavePar_(a, b);
  s.descartadas = s.descartadas || [];
  relaciones_(s).forEach(function (x) {
    if (clavePar_(x.a, x.b) === par && s.descartadas.indexOf(x.clave) === -1) s.descartadas.push(x.clave);
  });
}

/** Un descarte vale mientras exista la relación que lo originó. */
function limpiarDescartes_(s) {
  if (!s.propuestas) return;
  var vigentes = relaciones_(s).map(function (x) { return x.clave; });
  s.descartadas = (s.descartadas || []).filter(function (k) { return vigentes.indexOf(k) !== -1; });
}

/** Exclusiones aprobadas por una relación que ya no figura: se avisa, no se borran. */
function sinRelacion_(s) {
  if (!s.propuestas || s.estado !== 'abierto') return [];
  var vistos = {};
  return s.exclusiones.filter(function (e) {
    var par = clavePar_(e.de, e.a);
    if (!e.motivos || vistos[par]) return false;
    var actuales = motivosDe_(s, e.de, e.a);
    if (e.motivos.some(function (m) { return actuales.indexOf(m) !== -1; })) return false;
    vistos[par] = true;
    return true;
  }).map(function (e) { return { de: e.de, a: e.a, motivos: e.motivos }; });
}

/** La exclusión queda como decisión manual. */
function mantenerExclusion_(s, pedido) {
  exigirAbierto_(s);
  var par = clavePar_(String(pedido.de), String(pedido.a));
  s.exclusiones.forEach(function (e) { if (clavePar_(e.de, e.a) === par) delete e.motivos; });
}

function quitarPersona_(s, pedido) {
  exigirAbierto_(s);
  var p = buscarPersona_(s, pedido.persona);
  soltarACargo_(s, p);
  s.personas = s.personas.filter(function (x) { return x.id !== p.id; });
  s.exclusiones = s.exclusiones.filter(function (e) { return e.de !== p.id && e.a !== p.id; });
  s.especiales = (s.especiales || []).filter(function (e) { return e.de !== p.id && e.a !== p.id; });
  s.personas.forEach(function (x) {
    if (x.pareja === p.id) x.pareja = '';
    if (x.padres) x.padres = x.padres.filter(function (id) { return id !== p.id; });
    if (x.gestores) x.gestores = x.gestores.filter(function (id) { return id !== p.id; });
  });
  s.enlacesFamilia = (s.enlacesFamilia || []).filter(function (e) { return e.ancla !== p.id; });
  limpiarDescartes_(s);
}

function agregarExclusion_(s, pedido) {
  exigirAbierto_(s);
  var de = buscarPersona_(s, pedido.de).id;
  var a = buscarPersona_(s, pedido.a).id;
  if (de === a) throw aviso_('Elegí dos personas distintas.');
  var motivos = s.propuestas ? motivosDe_(s, de, a) : [];
  sumarExclusion_(s, de, a, motivos);
  if (pedido.ambos === true) sumarExclusion_(s, a, de, motivos);
}

function sumarExclusion_(s, de, a, motivos) {
  var existe = s.exclusiones.some(function (e) { return e.de === de && e.a === a; });
  if (existe) return;
  var nueva = { de: de, a: a };
  if (motivos.length) nueva.motivos = motivos;
  s.exclusiones.push(nueva);
}

function quitarExclusion_(s, pedido) {
  exigirAbierto_(s);
  s.exclusiones = s.exclusiones.filter(function (e) {
    return !(e.de === pedido.de && e.a === pedido.a) && !(pedido.ambos === true && e.de === pedido.a && e.a === pedido.de);
  });
  // Quitar a mano es una decisión: no se vuelve a proponer.
  if (s.propuestas) descartar_(s, pedido.de, pedido.a);
}

function limpiarExclusiones_(s) {
  exigirAbierto_(s);
  s.exclusiones = [];
}

function corregirTelefono_(s, pedido) {
  var p = buscarPersona_(s, pedido.persona);
  // Un menor a cargo puede recibir un mail propio para entrar y gestionar sus mensajes.
  if (p.responsable && !p.correo && !pedido.correo) throw aviso_('Escribí el mail de ' + p.nombre + '.');
  if (p.validada) throw aviso_('Este nombre ya fue validado.');
  var contacto = leerContacto_(pedido, p.responsable);
  if (contacto.correo !== p.correo) quitarAccesos_(p);
  p.telefono = contacto.telefono;
  p.correo = contacto.correo;
}

/** Si validó la persona equivocada: corta su acceso y el nombre vuelve a quedar disponible. */
function liberar_(s, pedido) {
  var p = buscarPersona_(s, pedido.persona);
  if (!p.validada) throw aviso_('Este nombre todavía no fue validado.');
  quitarAccesos_(p);
  p.vio = false;
  p.reinicio = ahora_();
  // Cambia quién ocupa el lugar: no recibe nada de lo que cargó la persona anterior.
  p.mailPropuesto = '';
  p.deseos = '';
  s.personas.forEach(function (x) {
    if (x.responsable === p.id) x.deseos = '';
    if (x.gestores) x.gestores = x.gestores.filter(function (id) { return id !== p.id; });
  });
}

/* Corregir el mail de quien ya validó: lo propone quien organiza y lo confirma la propia
 * persona desde su acceso abierto. Sin esa confirmación no cambia nada. */

function proponerMail_(s, pedido) {
  var p = buscarPersona_(s, pedido.persona);
  if (!p.validada) throw aviso_('Todavía no validó: corregí el mail desde sus datos.');
  var mail = validarMail_(pedido.mail);
  if (!mail) throw aviso_('Completá el mail nuevo.');
  if (mail === p.mail) throw aviso_('Es el mismo mail que ya validó.');
  exigirMailDeNadie_(s, p, mail);
  p.mailPropuesto = mail;
}

function exigirMailDeNadie_(s, p, mail) {
  var otro = s.personas.some(function (x) { return x.id !== p.id && (x.mail === mail || x.correo === mail); });
  if (otro) throw aviso_('Ese mail ya corresponde a otro nombre de este sorteo.');
}

/** Primero envía un código al mail nuevo; con ese código, el cambio se confirma. */
function confirmarMail_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaConToken_(s, pedido.token);
    if (!p.mailPropuesto || p.mailPropuesto !== pedido.mail) throw aviso_('Ese cambio de mail ya no está pendiente. Recargá la página.');
    exigirMailDeNadie_(s, p, p.mailPropuesto);
    var clave = 'mail:' + s.id + ':' + p.id + ':' + huella_(p.mailPropuesto);
    if (!pedido.pin) {
      contarEnvio_(clave, 1, MINUTOS_ENTRE_PINES * 60, 'Ya te enviamos el código. Revisá ese mail o esperá ' + MINUTOS_ENTRE_PINES + ' minutos.');
      exigirCupo_(1);
      var pin = nuevoPin_();
      enviarMail_({
        para: p.mailPropuesto,
        asunto: 'Tu código de yori',
        titulo: 'Hola, ' + p.nombre,
        texto: 'Con este código confirmás que este mail es tuyo. Vence en ' + MINUTOS_PIN + ' minutos. Si no lo pediste, ignorá este mail.',
        destacado: pin,
        boton: 'Ir a yori',
        url: URL_APP
      });
      guardarPin_(clave, pin);
      return { codigo: true };
    }
    validarPin_(clave, pedido.pin);
    if (enSupabase_()) {
      llamar_('select yori.vincular_mail(?, ?, ?, true)::text', [s.id, p.id, p.mailPropuesto]);
      s = abrir_(pedido.id);
      p = buscarPersona_(s, p.id);
    }
    p.mail = p.mailPropuesto;
    if (p.correo) p.correo = p.mailPropuesto;
    p.mailPropuesto = '';
    p.enlace = ''; // el link que llegó al mail anterior deja de servir
    return abrirSesion_(s, p);
  });
}

function rechazarMail_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaConToken_(s, pedido.token);
    p.mailPropuesto = '';
    guardar_(s);
    return {};
  });
}

/**
 * Salir de un sorteo: la persona, o un menor a su cargo, deja de participar de ese evento. La cuenta
 * de yori sigue. Sin sortear, sale del evento; ya sorteado, queda solo el nombre para no cambiar regalos.
 */
function salir_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaPedida_(s, pedido, true);
    if (p.tipo === 'adulto') soltarACargo_(s, p);
    if (s.estado === 'abierto') {
      quitarPersona_(s, { persona: p.id });
    } else {
      quitarAccesos_(p);
      p.correo = '';
      p.telefono = '';
      p.mailPropuesto = '';
      p.deseos = '';
    }
    guardar_(s);
    return {};
  });
}

function eliminarEvento_(pedido) {
  return conCandado_(function () {
    var s = abrirAdmin_(pedido);
    if (enSupabase_()) llamar_('select yori.eliminar_evento(?)::text', [s.id]);
    else hoja_().deleteRow(buscarFila_(hoja_(), s.id));
    return {};
  });
}

function reabrir_(s) {
  if (s.estado !== 'sorteado') return;
  s.estado = 'abierto';
  s.parejas = '';
  s.juego = null;
  s.personas.forEach(function (p) { p.envio = ''; p.vio = false; });
}

function sortear_(pedido) {
  var envios = [];
  var sorteo = conCandado_(function () {
    var s = abrirAdmin_(pedido);
    exigirAbierto_(s);
    validarFecha_(s.evento.fecha);
    var sinRevisar = propuestas_(s).length;
    if (sinRevisar) throw aviso_('Hay ' + sinRevisar + (sinRevisar === 1 ? ' exclusión propuesta' : ' exclusiones propuestas') + ' sin revisar. Aceptalas o descartalas primero.');

    var parejas = {};
    if (esRobar_(s)) s.juego = sortearTurnos_(s);
    else try {
      parejas = repartirRegalos_(s, s.exclusiones);
    } catch (error) {
      throw aviso_(error.message);
    }
    var conMail = s.personas.filter(function (p) { return p.mail || p.correo; });
    exigirCupo_(conMail.length);

    s.parejas = ocultar_(parejas);
    s.estado = 'sorteado';
    conMail.forEach(function (p) {
      envios.push(p.validada ? { persona: p, token: darLink_(p) } : { persona: p, pin: darPin_(p) });
    });
    guardar_(s);
    return s;
  });
  enviarLinks_(sorteo, envios);
  return verAdmin_(abrir_(sorteo.id));
}

function reenviar_(pedido) {
  var envio;
  var sorteo = conCandado_(function () {
    var s = abrirAdmin_(pedido);
    if (s.estado !== 'sorteado') throw aviso_('Los links se envían al sortear.');
    var p = buscarPersona_(s, pedido.persona);
    if (!p.mail) throw aviso_('Esta persona todavía no validó su mail.');
    exigirCupo_(1);
    envio = { persona: p, token: darLink_(p) };
    guardar_(s);
    return s;
  });
  enviarLinks_(sorteo, [envio]);
  return verAdmin_(abrir_(sorteo.id));
}

/** Envía link y PIN al mail cargado: a una persona, o a todas las que falte invitar. */
function invitar_(pedido) {
  var envios;
  var sorteo = conCandado_(function () {
    var s = abrirAdmin_(pedido);
    var personas = s.personas.filter(function (p) {
      return p.correo && !p.validada && (pedido.persona ? p.id === pedido.persona : p.envio !== 'enviado');
    });
    if (!personas.length) throw aviso_('No hay invitaciones para enviar.');
    if (pedido.persona) {
      contarEnvio_('invitar:' + pedido.persona + personas[0].correo, 1, MINUTOS_ENTRE_PINES * 60, 'Ya le enviamos un PIN. Esperá ' + MINUTOS_ENTRE_PINES + ' minutos.');
      contarEnvio_('dia:' + pedido.persona + hoy_(), PINES_POR_PERSONA, 21600, 'Ya le enviamos varios PIN hoy. Probá más tarde.');
    }
    exigirCupo_(personas.length);
    envios = personas.map(function (p) { return { persona: p, pin: darPin_(p) }; });
    guardar_(s);
    return s;
  });
  enviarLinks_(sorteo, envios);
  return verAdmin_(abrir_(sorteo.id));
}

function darPin_(p) {
  var pin = nuevoPin_();
  p.pin = huella_(p.id + ':' + pin);
  p.fallos = 0;
  p.envio = 'pendiente';
  CacheService.getScriptCache().remove('invitacion:' + p.id);
  return pin;
}

/** PIN de la invitación: no vence, pero se anula después de varios intentos fallidos. */
function validarInvitacion_(s, p, pin) {
  if (!p.pin) throw aviso_('Todavía no se envió tu PIN. Consultale a quien organiza.');
  if (p.fallos >= INTENTOS_INVITACION) throw aviso_('Este PIN se anuló por demasiados intentos. Pedile otro a quien organiza.');
  var cache = CacheService.getScriptCache();
  var clave = 'invitacion:' + p.id;
  var recientes = Number(cache.get(clave) || 0);
  if (recientes >= INTENTOS_PIN) throw aviso_('Demasiados intentos. Probá de nuevo en 15 minutos.');
  if (p.pin !== huella_(p.id + ':' + String(pin || ''))) {
    cache.put(clave, String(recientes + 1), 900);
    p.fallos++;
    guardar_(s);
    throw aviso_('El PIN no es correcto.');
  }
  p.pin = '';
}

function grupo_(pedido) {
  var s = abrir_(pedido.id);
  return {
    organizador: s.organizador.nombre,
    encuentro: s.evento.nombre, ocasion: s.evento.ocasion || 'navidad',
    ingreso: s.ingreso === 'clave' ? 'clave' : 'mail',
    personas: s.personas.filter(function (p) { return !p.responsable || p.correo; }).map(function (p) {
      return { id: p.id, nombre: p.nombre, validada: !!p.validada, conMail: !!p.correo, conClave: !!p.clave };
    })
  };
}

/** La persona escribe el teléfono que cargó quien organiza y su propio mail, donde recibe el PIN. */
function pedirPin_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaLibre_(s, pedido.persona);
    if (p.correo) throw aviso_('Tu PIN llega al mail que cargó quien organiza.');
    exigirTelefono_(p, pedido.telefono);
    var mail = mailLibre_(s, pedido.mail);
    var clave = clavePin_(s, p, mail);
    contarEnvio_(clave, 1, MINUTOS_ENTRE_PINES * 60, 'Ya te enviamos un PIN. Revisá tu mail o esperá ' + MINUTOS_ENTRE_PINES + ' minutos.');
    contarEnvio_('dia:' + huella_(mail) + hoy_(), PINES_POR_MAIL, 21600, 'Ya enviamos varios PIN a ese mail. Probá más tarde.');
    contarEnvio_('dia:' + p.id + hoy_(), PINES_POR_PERSONA, 21600, 'Ya se pidieron varios PIN para este nombre. Probá más tarde.');
    contarEnvio_('dia:' + s.id + hoy_(), PINES_POR_SORTEO, 21600, 'Este sorteo ya envió muchos PIN hoy. Probá más tarde.');
    exigirCupo_(1);
    var pin = nuevoPin_();
    enviarMail_({
      para: mail,
      de: s.organizador.nombre,
      responderA: s.organizador.mail,
      asunto: 'Tu PIN de yori',
      titulo: 'Hola, ' + p.nombre,
      texto: 'Este es tu PIN para validar tu nombre en el sorteo que organiza ' + s.organizador.nombre + '. Vence en ' + MINUTOS_PIN + ' minutos. No lo compartas.',
      destacado: pin,
      boton: 'Entrar',
      url: URL_APP + '#/g/' + s.id + '/elegir'
    });
    guardarPin_(clave, pin);
    return { mail: mail };
  });
}

function entrar_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaLibre_(s, pedido.persona);
    var mail = p.correo;
    if (mail) {
      validarInvitacion_(s, p, pedido.pin);
    } else {
      mail = mailLibre_(s, pedido.mail);
      validarPin_(clavePin_(s, p, mail), pedido.pin);
    }
    p.mail = mail;
    p.validada = ahora_();
    return abrirSesion_(s, p);
  });
}

/** Para volver desde otro dispositivo: el link va siempre al mail ya validado. */
function pedirLink_(pedido) {
  var envio;
  var sorteo = conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = buscarPersona_(s, pedido.persona);
    if (!p.mail) throw aviso_('Este nombre todavía no fue validado.');
    contarEnvio_('link:' + p.id, 1, MINUTOS_ENTRE_PINES * 60, 'Ya te enviamos el link. Revisá tu mail.');
    contarEnvio_('dia:' + p.id + hoy_(), PINES_POR_PERSONA, 21600, 'Ya te enviamos varios mails. Usá el último link.');
    exigirCupo_(1);
    envio = { persona: p, token: darLink_(p) };
    guardar_(s);
    return s;
  });
  enviarLinks_(sorteo, [envio]);
  return { mail: ocultarMail_(envio.persona.mail) };
}

/**
 * Ingreso con el mail: envía a ese mail los accesos que le correspondan. La respuesta es
 * siempre la misma, así nadie puede averiguar si un mail participa.
 */
function acceder_(pedido) {
  return conCandado_(function () {
    var mail = validarMail_(pedido.mail);
    if (!mail) throw aviso_('Completá tu mail.');
    contarEnvio_('acceso:' + huella_(mail), 1, MINUTOS_ENTRE_PINES * 60, 'Ya te enviamos tu acceso. Revisá tu mail o esperá ' + MINUTOS_ENTRE_PINES + ' minutos.');
    contarEnvio_('acceso:' + huella_(mail) + hoy_(), ACCESOS_POR_MAIL, 21600, 'Ya pediste tu acceso varias veces hoy. Usá el último mail.');
    exigirCupo_(1);
    var lista = [];
    var cambios = [];
    (enSupabase_() ? delMail_(mail) : todos_()).forEach(function (s) {
      var antes = lista.length;
      if (s.organizador.mail === mail) {
        var token = nuevoToken_();
        s.admins = (s.admins || []).concat(huella_(token)).slice(-5);
        lista.push({ texto: s.evento.nombre + ', que organizás', url: URL_APP + '#/a/' + s.id + '/' + token });
      }
      s.personas.forEach(function (p) {
        if (p.responsable && !p.correo) return;
        if (p.validada && p.mail === mail) {
          var envio = p.envio;
          lista.push({ texto: s.evento.nombre + ', como ' + p.nombre, url: URL_APP + '#/s/' + s.id + '/' + darLink_(p) });
          p.envio = envio;
        } else if (!p.validada && p.correo === mail) {
          lista.push({ texto: s.evento.nombre + ', como ' + p.nombre + '. Tu PIN:', destacado: darPin_(p), url: URL_APP + '#/g/' + s.id + '/' + p.id });
          p.envio = 'enviado';
        }
      });
      if (lista.length > antes) cambios.push(s);
    });
    if (!lista.length) return {};
    // Sin aviso propio: no debe distinguir si el mail participa.
    try { contarEnvio_('accesos:' + hoy_(), ACCESOS_POR_DIA, 21600, 'cupo de accesos'); } catch (error) { console.error(error); return {}; }
    cambios.forEach(guardar_);
    var eventos = nuevoToken_();
    CacheService.getScriptCache().put('eventos:' + huella_(eventos), mail, 21600);
    lista.unshift({ texto: 'Todos tus eventos en un solo lugar. Sirve por 6 horas.', boton: 'Ver mis eventos', url: URL_APP + '#/e/' + eventos });
    enviarMail_({
      para: mail,
      asunto: 'Tu acceso a yori',
      titulo: 'Hola',
      texto: 'Estos son tus accesos. Son privados: no los reenvíes. Si no los pediste, ignorá este mail.',
      lista: lista
    });
    return {};
  });
}

/** Cuáles de estos eventos siguen existiendo. Solo responde por IDs que el dispositivo ya conoce. */
function existen_(pedido) {
  var ids = (Array.isArray(pedido.ids) ? pedido.ids : []).slice(0, 50).map(String);
  if (enSupabase_()) return { ids: ids.filter(function (id) { return !!(llamar_('select yori.abrir(?)::text', [id])[0] || traerDePlanilla_(id)); }) };
  var hoja = hoja_();
  return { ids: ids.filter(function (id) { return !!buscarFila_(hoja, id); }) };
}

/** Desde el link "Ver mis eventos": abre en este dispositivo todos los eventos de ese mail. */
function misEventos_(pedido) {
  return conCandado_(function () {
    var mail = CacheService.getScriptCache().get('eventos:' + huella_(String(pedido.token || '')));
    if (!mail) throw sinAcceso_('Este link ya venció. Pedí uno nuevo con tu mail.');
    var lista = [];
    (enSupabase_() ? delMail_(mail) : todos_()).forEach(function (s) {
      var antes = lista.length;
      var datos = { id: s.id, encuentro: s.evento.nombre, ocasion: s.evento.ocasion || 'navidad', fecha: s.evento.fecha };
      if (s.organizador.mail === mail) {
        var token = nuevoToken_();
        s.admins = (s.admins || []).concat(huella_(token)).slice(-5);
        lista.push(Object.assign({ admin: true, token: token }, datos));
      }
      s.personas.forEach(function (p) {
        if (!p.validada || p.mail !== mail || (p.responsable && !p.correo)) return;
        var token = nuevoToken_();
        p.sesiones = p.sesiones.concat(huella_(token)).slice(-5);
        lista.push(Object.assign({ persona: p.id, nombre: p.nombre, token: token }, datos));
      });
      if (lista.length > antes) guardar_(s);
    });
    return { eventos: lista };
  });
}

function personaLibre_(s, id) {
  var p = buscarPersona_(s, id);
  if (p.responsable && !p.correo) throw aviso_('Esta persona está a cargo de un adulto.');
  if (p.validada) throw aviso_('Este nombre ya fue validado. Si no fuiste vos, avisale a quien organiza.');
  return p;
}

/** Compara los últimos 6 números: cada uno escribe el suyo con o sin 54, 9, 0 o 15. */
function exigirTelefono_(p, valor) {
  var cache = CacheService.getScriptCache();
  var clave = 'telefono:' + p.id;
  var fallos = Number(cache.get(clave) || 0);
  if (fallos >= INTENTOS_TELEFONO) throw aviso_('Demasiados intentos. Probá de nuevo en 15 minutos.');
  var escrito = validarTelefono_(valor);
  if (!p.telefono || escrito.slice(-6) !== p.telefono.slice(-6)) {
    cache.put(clave, String(fallos + 1), 900);
    throw aviso_('El teléfono no coincide con el que cargó quien organiza.');
  }
}

/** Un mismo mail no puede validar dos nombres del mismo sorteo. */
function mailLibre_(s, valor) {
  var mail = validarMail_(valor);
  if (!mail) throw aviso_('Completá tu mail.');
  if (s.personas.some(function (p) { return p.mail === mail || p.correo === mail; })) throw aviso_('Ese mail ya corresponde a otro nombre de este sorteo.');
  return mail;
}

function clavePin_(s, p, mail) {
  return 'pin:' + s.id + ':' + p.id + ':' + huella_(mail);
}

function nuevoPin_() {
  return ('00000' + parseInt(nuevoToken_().slice(0, 8), 16) % 1000000).slice(-6);
}

function guardarPin_(clave, pin) {
  CacheService.getScriptCache().put('valor:' + clave, JSON.stringify({ huella: huella_(clave + pin), fallos: 0 }), MINUTOS_PIN * 60);
}

/** Un PIN sirve una sola vez y se anula después de varios intentos fallidos. */
function validarPin_(clave, pin) {
  var cache = CacheService.getScriptCache();
  var guardado = JSON.parse(cache.get('valor:' + clave) || 'null');
  if (!guardado) throw aviso_('El PIN venció o no existe. Pedí otro.');
  if (guardado.huella !== huella_(clave + String(pin || ''))) {
    guardado.fallos++;
    if (guardado.fallos >= INTENTOS_PIN) {
      cache.remove('valor:' + clave);
      throw aviso_('Demasiados intentos. Pedí otro PIN.');
    }
    cache.put('valor:' + clave, JSON.stringify(guardado), MINUTOS_PIN * 60);
    throw aviso_('El PIN no es correcto.');
  }
  cache.remove('valor:' + clave);
}

function contarEnvio_(clave, maximo, segundos, mensaje) {
  var cache = CacheService.getScriptCache();
  var cantidad = Number(cache.get('envio:' + clave) || 0);
  if (cantidad >= maximo) throw aviso_(mensaje);
  cache.put('envio:' + clave, String(cantidad + 1), segundos);
}

/* Acceso de emergencia: solo quien organiza, con un PIN que llega a su mail. */

function pedirEmergencia_(pedido) {
  return conCandado_(function () {
    var s = abrirAdmin_(pedido);
    if (s.estado !== 'sorteado') throw aviso_('Todavía no se hizo el sorteo.');
    contarEnvio_('emergencia:' + s.id, 1, MINUTOS_ENTRE_PINES * 60, 'Ya te enviamos un PIN. Revisá tu mail o esperá ' + MINUTOS_ENTRE_PINES + ' minutos.');
    exigirCupo_(1);
    var pin = nuevoPin_();
    enviarMail_({
      para: s.organizador.mail,
      asunto: 'PIN de emergencia de yori',
      titulo: 'Hola, ' + s.organizador.nombre,
      texto: 'Este PIN permite ver el sorteo completo. Vence en ' + MINUTOS_PIN + ' minutos. Si no lo pediste, no lo uses ni lo compartas.',
      destacado: pin,
      boton: 'Ir a yori',
      url: URL_APP
    });
    guardarPin_('emergencia:' + s.id, pin);
    return { mail: ocultarMail_(s.organizador.mail) };
  });
}

function verSorteo_(pedido) {
  return conCandado_(function () {
    var s = abrirAdmin_(pedido);
    if (s.estado !== 'sorteado') throw aviso_('Todavía no se hizo el sorteo.');
    validarPin_('emergencia:' + s.id, pedido.pin);
    return detalle_(s, mostrar_(s.parejas));
  });
}

/* ---------- Link familiar ----------
 * Un solo link por familia: muestra qué regala cada integrante y las preferencias de quien
 * recibe. Solo esa familia; no cambia asignaciones. Generar otro anula el anterior. */

function linkFamilia_(pedido) {
  return conCandado_(function () {
    var s = abrirAdmin_(pedido);
    var ancla = buscarPersona_(s, pedido.persona);
    if (ancla.tipo !== 'adulto') throw aviso_('Elegí un adulto de la familia.');
    var token = nuevoToken_();
    s.enlacesFamilia = (s.enlacesFamilia || []).filter(function (e) { return e.ancla !== ancla.id; }).concat({ ancla: ancla.id, huella: huella_(token) });
    guardar_(s);
    return { url: URL_APP + '#/f/' + s.id + '/' + token };
  });
}

function familia_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var h = huella_(pedido.token);
    var enlace = (s.enlacesFamilia || []).filter(function (e) { return e.huella === h; })[0];
    if (!enlace) throw sinAcceso_('Este link familiar ya no es válido. Pedile uno nuevo a quien organiza.');
    var grupo = familias_(s);
    var miembros = s.personas.filter(function (p) { return grupo[p.id] === grupo[enlace.ancla]; });
    var sorteado = s.estado === 'sorteado';
    var parejas = sorteado ? mostrar_(s.parejas) : {};
    var regalan = miembros.filter(function (p) { return sorteado && regalosDe_(s, parejas, p.id).length; });
    var revelar = pedido.revelar === true || regalan.some(function (p) { return p.vio; });
    if (revelar && regalan.some(function (p) { return !p.vio; })) {
      regalan.forEach(function (p) { p.vio = true; });
      guardar_(s);
    }
    return {
      encuentro: s.evento.nombre, ocasion: s.evento.ocasion || 'navidad', fecha: s.evento.fecha, organizador: s.organizador.nombre, sorteado: sorteado,
      miembros: miembros.map(function (p) { return { nombre: p.nombre, tipo: p.tipo }; }),
      revelado: revelar && regalan.length > 0,
      regalos: !revelar ? [] : regalan.map(function (p) {
        return { de: p.nombre, a: regalosDe_(s, parejas, p.id).map(function (x) { return verRegalo_(s, x); }) };
      })
    };
  });
}

/**
 * "Mi familia" en un sorteo familiar: a quién le regala cada integrante del núcleo. Nunca quién le regala.
 * Solo con sesión propia y si el evento tiene la regla familiar.
 */
function nucleo_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var yo = personaConToken_(s, pedido.token);
    if (s.reglaFamilia !== true) throw aviso_('Este sorteo no es familiar.');
    if (s.estado !== 'sorteado') return { sorteado: false, revelado: false, regalos: [] };
    var grupo = familias_(s);
    var parejas = mostrar_(s.parejas);
    var regalan = s.personas.filter(function (p) { return grupo[p.id] === grupo[yo.id] && regalosDe_(s, parejas, p.id).length; });
    var revelar = pedido.revelar === true || regalan.some(function (p) { return p.vio; });
    if (revelar && regalan.some(function (p) { return !p.vio; })) {
      regalan.forEach(function (p) { p.vio = true; });
      guardar_(s);
    }
    return {
      sorteado: true, revelado: revelar,
      regalos: !revelar ? [] : regalan.map(function (p) {
        return { de: p.nombre, yo: p.id === yo.id, a: regalosDe_(s, parejas, p.id).map(function (x) { return verRegalo_(s, x); }) };
      })
    };
  });
}

/* ---------- Mensajes anónimos ----------
 * Cada asignación (también los regalos especiales) tiene una conversación entre quien regala y quien recibe.
 * Quien recibe nunca recibe el nombre ni el id de quien regala: solo una clave opaca, que depende de un
 * secreto del evento. Los menores escriben y leen a través de los adultos que los gestionan. */
var MAX_MENSAJE = 500;
var MENSAJES_POR_HORA = 30;

function exigirMensajes_(s) {
  if (!enSupabase_()) throw aviso_('Los mensajes todavía no están disponibles.');
  if (s.estado !== 'sorteado') throw aviso_('Todavía no se hizo el sorteo.');
}

function claveHilo_(s, de, a) {
  return huella_('hilo:' + s.admin + ':' + de + ':' + a).slice(0, 24);
}

/** Las conversaciones de una persona, de los menores que gestiona y, en sorteos familiares, de su pareja. */
function hilosDe_(s, yo) {
  var parejas = mostrar_(s.parejas);
  var lados = aCargoDe_(s, yo);
  var hilos = [];
  lados.forEach(function (p) {
    regalosDe_(s, parejas, p.id).forEach(function (x) { hilos.push({ de: p.id, a: x.a, lado: 'regala', especial: x.especial, por: p }); });
  });
  s.personas.forEach(function (g) {
    regalosDe_(s, parejas, g.id).forEach(function (x) {
      lados.forEach(function (p) { if (x.a === p.id) hilos.push({ de: g.id, a: p.id, lado: 'recibe', especial: x.especial, por: p }); });
    });
  });
  return hilos;
}

function sinLeerDe_(s) {
  return llamar_('select yori.mensajes_sin_leer(?)::text', [s.id]).map(function (x) { return JSON.parse(x); });
}

function contarHilo_(sin, h) {
  return sin.filter(function (m) { return m.de === h.de && m.a === h.a && m.autor !== h.lado; })
    .reduce(function (total, m) { return total + Number(m.n); }, 0);
}

function verHilo_(s, yo, h, sin) {
  return {
    clave: claveHilo_(s, h.de, h.a),
    lado: h.lado,
    titulo: h.lado === 'regala' ? buscarPersona_(s, h.a).nombre : h.especial ? 'Tu regalo especial' : 'Tu Amigo Invisible',
    para: h.por.id === yo.id ? '' : h.por.nombre,
    especial: h.especial,
    sinLeer: contarHilo_(sin, h)
  };
}

function hiloPedido_(s, yo, clave) {
  var h = hilosDe_(s, yo).filter(function (x) { return claveHilo_(s, x.de, x.a) === clave; })[0];
  if (!h) throw aviso_('Esta conversación ya no está disponible.');
  return h;
}

function mensajes_(pedido) {
  var s = abrir_(pedido.id);
  var yo = personaConToken_(s, pedido.token);
  exigirMensajes_(s);
  var sin = sinLeerDe_(s);
  return { hilos: hilosDe_(s, yo).map(function (h) { return verHilo_(s, yo, h, sin); }) };
}

/** Abre una conversación y marca como leído lo que escribió la otra parte. */
function hilo_(pedido) {
  var s = abrir_(pedido.id);
  var yo = personaConToken_(s, pedido.token);
  exigirMensajes_(s);
  var h = hiloPedido_(s, yo, pedido.clave);
  var lista = llamar_('select yori.mensajes_hilo(?, ?, ?, ?)::text', [s.id, h.de, h.a, h.lado]).map(function (x) { return JSON.parse(x); });
  return { mensajes: lista.map(function (m) { return { mio: m.autor === h.lado, texto: m.texto, fecha: m.fecha }; }) };
}

function escribir_(pedido) {
  var s = abrir_(pedido.id);
  var yo = personaConToken_(s, pedido.token);
  exigirMensajes_(s);
  escribirEnHilo_(s, yo, hiloPedido_(s, yo, pedido.clave), pedido.texto);
  return hilo_(pedido);
}

/** Desde la app o desde Telegram. */
function escribirEnHilo_(s, yo, h, valor) {
  if (hoy_() > s.evento.fecha) throw aviso_('El evento ya pasó.');
  var texto = validarTexto_(valor, MAX_MENSAJE);
  if (!texto) throw aviso_('Escribí un mensaje.');
  contarEnvio_('mensajes:' + s.id + ':' + yo.id, MENSAJES_POR_HORA, 3600, 'Mandaste muchos mensajes seguidos. Probá en un rato.');
  var previos = Number(llamar_('select yori.mensaje_agregar(?, ?, ?, ?, ?)::text', [s.id, h.de, h.a, h.lado, texto])[0]);
  // Un solo aviso mientras haya mensajes sin leer: si llegan varios seguidos, no se manda otro mail.
  if (!previos) avisarMensaje_(s, h);
  avisarTelegram_(s, h, texto);
}

/** Aviso por mail a quien lee (o a los adultos que gestionan al menor). Nunca dice quién escribió. */
function avisarMensaje_(s, h) {
  var lector = buscarPersona_(s, h.lado === 'regala' ? h.a : h.de);
  var para = (lector.mail || lector.correo) ? [lector] : s.personas.filter(function (x) { return gestiona_(lector, x) && (x.mail || x.correo); });
  para.forEach(function (d) {
    try {
      if (MailApp.getRemainingDailyQuota() < 1) return;
      var deQuien = h.lado === 'regala' ? (h.especial ? 'quien te hace el regalo especial' : 'tu Amigo Invisible') : 'la persona a la que le regalás';
      enviarMail_({
        para: d.mail || d.correo,
        asunto: 'Tenés un mensaje nuevo en yori',
        titulo: 'Hola, ' + d.nombre,
        texto: (d.id === lector.id ? 'Te escribió ' : 'Hay un mensaje para ' + lector.nombre + ' de ') + deQuien + ' en ' + s.evento.nombre + '.',
        boton: 'Ver mensaje',
        url: URL_APP + '#/m/' + s.id + '/' + d.id + '/mensajes'
      });
    } catch (error) {
      console.error('aviso de mensaje: ' + error.message);
    }
  });
}

/** Para "Mis eventos": cuántos mensajes sin leer tiene cada acceso guardado en el dispositivo. */
function sinLeer_(pedido) {
  var cuentas = {};
  if (!enSupabase_()) return { cuentas: cuentas };
  (Array.isArray(pedido.sesiones) ? pedido.sesiones.slice(0, 10) : []).forEach(function (x) {
    try {
      var s = abrir_(String(x.id || ''));
      var yo = personaConToken_(s, String(x.token || ''));
      if (s.estado !== 'sorteado') return;
      var sin = sinLeerDe_(s);
      cuentas[s.id + ':' + yo.id] = hilosDe_(s, yo).reduce(function (total, h) { return total + contarHilo_(sin, h); }, 0);
    } catch (error) { /* acceso vencido u otro evento: se ignora */ }
  });
  return { cuentas: cuentas };
}

/* ---------- Robar regalos ----------
 * Cada persona trae un regalo. Se sortea solo el orden de turnos (no usa Sorteo.gs).
 * En su turno, cada uno abre un regalo nuevo o roba uno abierto; a quien le roban, juega de nuevo.
 * Un regalo se roba hasta MAX_ROBOS_ veces y no se puede recuperar en el acto el que te acaban de robar. */

var MAX_ROBOS_ = 3;

function esRobar_(s) { return s.evento.ocasion === 'robar'; }

function sortearTurnos_(s) {
  if (s.personas.length < 3) throw aviso_('Hacen falta al menos 3 participantes.');
  var ids = s.personas.map(function (p) { return p.id; });
  for (var i = ids.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = ids[i]; ids[i] = ids[j]; ids[j] = t;
  }
  return partidaNueva_(ids);
}

function partidaNueva_(turnos) {
  return { turnos: turnos, regalos: [], actual: turnos[0], siguiente: 1, bloqueado: -1, anterior: null };
}

/** Lo que ven quien organiza y los participantes: el juego es a la vista de todos. */
function verJuego_(s) {
  var j = s.juego;
  if (!j || !esRobar_(s)) return null;
  var nombre = function (id) { var p = s.personas.filter(function (x) { return x.id === id; })[0]; return p ? p.nombre : ''; };
  return {
    turnos: j.turnos.map(function (id) { return { id: id, nombre: nombre(id) }; }),
    regalos: j.regalos.map(function (r) { return { nombre: r.nombre, tiene: r.tiene, de: nombre(r.tiene), robos: r.robos }; }),
    actual: j.actual, deActual: nombre(j.actual), bloqueado: j.bloqueado, maxRobos: MAX_ROBOS_, puedeDeshacer: !!j.anterior
  };
}

function jugar_(s, pedido) {
  if (!esRobar_(s) || s.estado !== 'sorteado' || !s.juego) throw aviso_('Primero sorteá los turnos.');
  var j = s.juego;
  if (pedido.jugada === 'deshacer') {
    if (!j.anterior) throw aviso_('No hay nada para deshacer.');
    s.juego = j.anterior;
    return;
  }
  if (pedido.jugada === 'reiniciar') {
    s.juego = partidaNueva_(j.turnos);
    return;
  }
  if (!j.actual) throw aviso_('La partida terminó.');
  var antes = JSON.parse(JSON.stringify(j));
  antes.anterior = null;
  if (pedido.jugada === 'abrir') {
    var regalo = validarTexto_(pedido.regalo, 60);
    if (!regalo) throw aviso_('Escribí qué regalo abrió.');
    j.regalos.push({ nombre: regalo, tiene: j.actual, robos: 0 });
    j.actual = j.siguiente < j.turnos.length ? j.turnos[j.siguiente++] : '';
    j.bloqueado = -1;
  } else if (pedido.jugada === 'robar') {
    var i = Number(pedido.regalo);
    var r = j.regalos[i];
    if (!r) throw aviso_('Ese regalo no existe.');
    if (r.robos >= MAX_ROBOS_) throw aviso_('Ese regalo ya se robó ' + MAX_ROBOS_ + ' veces: queda fijo.');
    if (i === j.bloqueado) throw aviso_('No se puede recuperar en el acto el regalo que le acaban de robar.');
    if (r.tiene === j.actual) throw aviso_('Ese regalo ya es suyo.');
    var robado = r.tiene;
    r.tiene = j.actual;
    r.robos++;
    j.actual = robado;
    j.bloqueado = i;
  } else {
    throw aviso_('Jugada desconocida.');
  }
  j.anterior = antes;
}

function textoTurnos_(s, yo) {
  var j = s.juego || { turnos: [] };
  var lineas = ['🎲 ' + s.evento.nombre.toUpperCase(), '📅 ' + fechaLarga_(s.evento.fecha), ''];
  aCargoDe_(s, yo).forEach(function (p, k) {
    var n = j.turnos.indexOf(p.id) + 1;
    if (n) lineas.push((k ? p.nombre + ': turno ' : 'Tu turno: ') + n + ' de ' + j.turnos.length);
  });
  lineas.push('', 'Cada uno trae un regalo envuelto. En tu turno abrís uno nuevo o le robás uno ya abierto a otra persona. A quien le roban, vuelve a jugar. Un regalo se roba hasta ' + MAX_ROBOS_ + ' veces.');
  return lineas.join('\n');
}

/* ---------- Telegram ----------
 * La clave del bot va en Propiedades del script (TELEGRAM_TOKEN). Cada persona conecta su chat desde Mi regalo.
 * Un disparador revisa el bot cada minuto (se crea solo con la primera conexión). Los vínculos viven en yori.telegram;
 * si se libera el nombre ("validada" cambia), el chat deja de valer. */

function tgPropiedades_() {
  return PropertiesService.getScriptProperties();
}

function tg_(metodo, datos) {
  var token = tgPropiedades_().getProperty('TELEGRAM_TOKEN');
  if (!token) throw aviso_('Telegram todavía no está activado.');
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + metodo, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(datos || {}), muteHttpExceptions: true
  });
  var x = JSON.parse(r.getContentText());
  if (!x.ok) throw new Error('telegram ' + metodo + ': ' + x.description);
  return x.result;
}

function tgDecir_(chat, texto) {
  return tg_('sendMessage', { chat_id: chat, text: String(texto).slice(0, 4000), disable_web_page_preview: true });
}

/** Desde Mi regalo: link de un solo uso (30 minutos) que abre el bot y vincula el chat a esta persona. */
function conectarTelegram_(pedido) {
  var s = abrir_(pedido.id);
  var p = personaConToken_(s, pedido.token);
  if (!enSupabase_()) throw aviso_('Telegram todavía no está disponible.');
  var props = tgPropiedades_();
  if (!props.getProperty('TELEGRAM_TOKEN')) throw aviso_('Telegram todavía no está activado. Avisale a quien organiza.');
  var bot = props.getProperty('TELEGRAM_BOT');
  if (!bot) {
    bot = tg_('getMe').username;
    tg_('setMyCommands', { commands: [
      { command: 'regalo', description: 'A quién le regalás y sus deseos' },
      { command: 'mensajes', description: 'Tus conversaciones' },
      { command: 'link', description: 'Entrar a yori' },
      { command: 'ayuda', description: 'Qué podés hacer acá' }
    ] });
    props.setProperty('TELEGRAM_BOT', bot);
  }
  var hay = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'revisarTelegram'; });
  if (!hay) ScriptApp.newTrigger('revisarTelegram').timeBased().everyMinutes(1).create();
  var codigo = nuevoToken_().slice(0, 24);
  CacheService.getScriptCache().put('tg:' + codigo, JSON.stringify({ id: s.id, persona: p.id, marca: p.validada || '' }), 1800);
  return { url: 'https://t.me/' + bot + '?start=' + codigo };
}

/** Disparador de cada minuto. */
function revisarTelegram() {
  var cache = CacheService.getScriptCache();
  if (cache.get('tg:corriendo')) return;
  cache.put('tg:corriendo', '1', 55);
  try {
    var props = tgPropiedades_();
    if (!props.getProperty('TELEGRAM_TOKEN')) return;
    var novedades = tg_('getUpdates', { offset: Number(props.getProperty('TELEGRAM_OFFSET') || 0), timeout: 0, allowed_updates: ['message'] });
    novedades.forEach(function (u) {
      props.setProperty('TELEGRAM_OFFSET', String(u.update_id + 1));
      var m = u.message;
      if (!m || !m.chat || m.chat.type !== 'private') return;
      try {
        atenderTelegram_(m);
      } catch (error) {
        if (!error.paraMostrar) console.error('telegram: ' + (error.stack || error));
        try { tgDecir_(String(m.chat.id), error.paraMostrar ? error.message : 'Algo falló. Probá de nuevo en un rato.'); } catch (e) { /* sin respuesta */ }
      }
    });
  } finally {
    cache.remove('tg:corriendo');
  }
}

function atenderTelegram_(m) {
  var chat = String(m.chat.id);
  var texto = String(m.text || '').trim();
  var primera = texto.split(/\s+/)[0];
  var orden = texto.charAt(0) === '/' ? primera.slice(1).split('@')[0].toLowerCase() : '';
  var resto = texto.slice(primera.length).trim();
  if (orden === 'start' && resto) return tgVincular_(chat, resto);
  var vinculos = vinculosDe_(chat);
  if (!vinculos.length) return tgDecir_(chat, 'Para usar este bot, entrá a yori y tocá "Conectar Telegram" en Mi regalo.');
  if (orden === 'regalo') return tgRegalo_(chat, vinculos);
  if (orden === 'mensajes') return tgMensajes_(chat, vinculos);
  if (orden === 'ver') return tgVer_(chat, vinculos, resto);
  if (orden === 'link' && !resto) return tgDecir_(chat, linksDe_(vinculos));
  if (orden === 'link' || orden === 'estado' || orden === 'recordar') return tgOrganizar_(chat, vinculos, orden, resto);
  if (orden === 'salir') {
    llamar_('select yori.telegram_quitar(?)::text', [chat]);
    return tgDecir_(chat, 'Listo, desconecté este chat de yori.');
  }
  if (!orden && texto) return tgContestar_(chat, vinculos, m, texto);
  return tgAyuda_(chat, vinculos);
}

function tgVincular_(chat, codigo) {
  var cache = CacheService.getScriptCache();
  var dato = cache.get('tg:' + codigo);
  if (!dato) return tgDecir_(chat, 'Este link venció o ya se usó. Volvé a tocar "Conectar Telegram" en yori.');
  cache.remove('tg:' + codigo);
  var v = JSON.parse(dato);
  llamar_('select yori.telegram_vincular(?, ?, ?, ?)::text', [chat, v.id, v.persona, v.marca]);
  var s = abrir_(v.id);
  var p = buscarPersona_(s, v.persona);
  var vinculos = [{ s: s, yo: p }];
  tgDecir_(chat, 'Hola, ' + p.nombre + '. Conectaste yori con Telegram para ' + s.evento.nombre + '.\n\n' +
    'Acá te llegan los mensajes de tu Amigo Invisible y los podés contestar.\n\n' + linksDe_(vinculos));
  if (s.estado === 'sorteado') tgRegalo_(chat, vinculos);
  return tgAyuda_(chat, vinculosDe_(chat));
}

/** Los vínculos vigentes de un chat: si se liberó el nombre, no cuentan. */
function vinculosDe_(chat) {
  return llamar_('select yori.telegram_de(?)::text', [chat]).map(function (t) { return JSON.parse(t); }).map(function (v) {
    try {
      var s = abrir_(v.evento);
      var p = buscarPersona_(s, v.persona);
      return (p.validada || '') === v.marca ? { s: s, yo: p } : null;
    } catch (error) {
      return null;
    }
  }).filter(Boolean);
}

function linksDe_(vinculos) {
  return vinculos.map(function (v) { return 'Entrar a yori (' + v.s.evento.nombre + '): ' + URL_APP + '#/m/' + v.s.id + '/' + v.yo.id; }).join('\n');
}

function tgAyuda_(chat, vinculos) {
  var lineas = ['Qué podés hacer acá:', '/regalo: a quién le regalás y sus deseos', '/mensajes: tus conversaciones',
    'Para contestar un mensaje, respondelo acá mismo.', '/link: entrar a yori'];
  if (vinculos.some(function (v) { return esOrganizador_(v.s, v.yo); })) {
    lineas.push('', 'Como organizadora o organizador:', '/estado: quién entró, quién vio su regalo y mensajes sin leer',
      '/link Nombre: link personal para crear su contraseña', '/recordar Nombre: recordatorio por Telegram o mail');
  }
  lineas.push('', '/salir: desconectar este chat');
  return tgDecir_(chat, lineas.join('\n'));
}

/** Uno mismo, los menores que gestiona y, en sorteos familiares, su pareja. */
function aCargoDe_(s, yo) {
  return [yo].concat(s.personas.filter(function (x) { return x.id !== yo.id && (gestiona_(x, yo) || parejaFamiliar_(s, x, yo)); }));
}

function tgRegalo_(chat, vinculos) {
  vinculos.forEach(function (v) {
    var s = v.s;
    if (s.estado !== 'sorteado') return tgDecir_(chat, s.evento.nombre + ': todavía no se hizo el sorteo.');
    if (esRobar_(s)) return tgDecir_(chat, textoTurnos_(s, v.yo));
    var parejas = mostrar_(s.parejas);
    var icono = { navidad: '🎄', amigo: '🎁', oficina: '✨', distancia: '📦', robar: '🎲' }[s.evento.ocasion] || '🎄';
    var lineas = [icono + ' ' + s.evento.nombre.toUpperCase(), '📅 ' + fechaLarga_(s.evento.fecha)];
    var nombre = function (x) { return buscarPersona_(s, x.a).nombre; };
    var deseos = function (otra) {
      var pistas = textoPistas_(otra);
      return pistas || 'Todavía no compartió su lista de deseos.';
    };
    var vieron = [];
    // Lo propio primero.
    var mios = regalosDe_(s, parejas, v.yo.id);
    var delSorteo = mios.filter(function (x) { return !x.aparte; });
    var aparte = mios.filter(function (x) { return x.aparte; });
    if (mios.length) {
      vieron.push(v.yo.id);
      lineas.push('', '🎁 TU AMIGO INVISIBLE', '¡Este año te toca sorprender!');
      if (delSorteo.length) lineas.push('Le regalás a:', delSorteo.map(nombre).join(' y '));
      if (aparte.length) lineas.push((delSorteo.length ? 'Y también tenés' : 'Tenés') + ' un regalo especial para ' + aparte.map(nombre).join(' y ') + ' 💜');
      delSorteo.forEach(function (x) { var o = buscarPersona_(s, x.a); lineas.push('', '💝 Los deseos de ' + o.nombre, deseos(o)); });
      aparte.forEach(function (x) { var o = buscarPersona_(s, x.a); lineas.push('', '🎁 ' + o.nombre, deseos(o)); });
    }
    // Después, la familia que gestiona.
    var familia = [];
    aCargoDe_(s, v.yo).slice(1).forEach(function (p) {
      regalosDe_(s, parejas, p.id).forEach(function (x) {
        var o = buscarPersona_(s, x.a);
        familia.push('', p.nombre + ' → ' + o.nombre + (x.especial ? ' (regalo especial)' : ''), deseos(o));
      });
      if (regalosDe_(s, parejas, p.id).length) vieron.push(p.id);
    });
    if (familia.length) lineas = lineas.concat('', '👨‍👩‍👧‍👦 LOS REGALOS DE TU FAMILIA', familia);
    if (!vieron.length) lineas.push('', 'En este sorteo no tenés regalos asignados.');
    else marcarVisto_(s.id, vieron);
    lineas.push('', '❤️ Lo más lindo no es el regalo, sino la sorpresa de compartirlo.');
    tgDecir_(chat, lineas.join('\n'));
  });
}

function marcarVisto_(id, ids) {
  conCandado_(function () {
    var s = abrir_(id);
    var cambio = false;
    ids.forEach(function (x) {
      var p = buscarPersona_(s, x);
      if (!p.vio) { p.vio = true; cambio = true; }
    });
    if (cambio) guardar_(s);
  });
}

/** Los datos tal como los cargó la persona, en viñetas. */
function textoPistas_(p) {
  var talles = { superior: 'arriba', inferior: 'abajo', calzado: 'calzado', otro: 'otro' };
  var textos = [['recibir', 'Le gustaría recibir'], ['preferencias', 'Preferencias'], ['personajes', 'Personajes favoritos'], ['pistas', 'Pistas'], ['evitar', 'Mejor evitar'], ['direccion', 'Dirección de envío']];
  var lista = function (xs) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : xs.join(''); };
  return pistasDe_(p).map(function (x) {
    var l = [];
    if (x.hijo) l.push('Para ' + x.hijo + ':');
    if (x.talles) l.push('• Talles: ' + Object.keys(x.talles).map(function (t) { return talles[t] + ' ' + x.talles[t]; }).join(' · '));
    if (x.gustos) l.push('• Le gusta: ' + lista(x.gustos));
    textos.forEach(function (t) { if (x[t[0]]) l.push('• ' + t[1] + ': ' + x[t[0]]); });
    return l.join('\n');
  }).join('\n\n');
}

function fechaLarga_(f) {
  var meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var p = String(f).slice(0, 10).split('-');
  return Number(p[2]) + ' de ' + meses[Number(p[1]) - 1] + ' de ' + p[0];
}

function tituloHilo_(s, yo, h) {
  var x = verHilo_(s, yo, h, []);
  return (h.lado === 'regala' ? 'Con ' + x.titulo : x.titulo) + (x.para ? (h.lado === 'regala' ? ' (regala ' : ' (para ') + x.para + ')' : '');
}

function tgMensajes_(chat, vinculos) {
  var lista = [];
  var lineas = [];
  vinculos.forEach(function (v) {
    if (v.s.estado !== 'sorteado') return;
    var sin = sinLeerDe_(v.s);
    hilosDe_(v.s, v.yo).forEach(function (h) {
      var n = contarHilo_(sin, h);
      lista.push({ id: v.s.id, persona: v.yo.id, de: h.de, a: h.a, lado: h.lado });
      lineas.push(lista.length + '. ' + tituloHilo_(v.s, v.yo, h) + (n ? ' · ' + n + ' sin leer' : ''));
    });
  });
  if (!lista.length) return tgDecir_(chat, 'Todavía no hay conversaciones.');
  CacheService.getScriptCache().put('tgl:' + chat, JSON.stringify(lista), 21600);
  return tgDecir_(chat, 'Tus conversaciones:\n' + lineas.join('\n') + '\n\nEscribí /ver y el número para leer y contestar. Por ejemplo: /ver 1');
}

/** Una conversación guardada en el chat, si la persona todavía la tiene. */
function hiloDeRef_(vinculos, ref) {
  var v = vinculos.filter(function (x) { return x.s.id === ref.id && x.yo.id === ref.persona; })[0];
  var h = v && hilosDe_(v.s, v.yo).filter(function (x) { return x.de === ref.de && x.a === ref.a && x.lado === ref.lado; })[0];
  if (!h) throw aviso_('Esta conversación ya no está disponible.');
  exigirMensajes_(v.s);
  return { s: v.s, yo: v.yo, h: h };
}

function tgActivar_(chat, ref) {
  CacheService.getScriptCache().put('tga:' + chat, JSON.stringify(ref), 21600);
}

function tgVer_(chat, vinculos, resto) {
  var lista = JSON.parse(CacheService.getScriptCache().get('tgl:' + chat) || '[]');
  var ref = lista[Number(resto) - 1];
  if (!ref) return tgDecir_(chat, 'Primero escribí /mensajes y después /ver con el número.');
  var x = hiloDeRef_(vinculos, ref);
  var mensajes = llamar_('select yori.mensajes_hilo(?, ?, ?, ?)::text', [x.s.id, x.h.de, x.h.a, x.h.lado]).map(function (t) { return JSON.parse(t); });
  var otro = x.h.lado === 'regala' ? buscarPersona_(x.s, x.h.a).nombre : x.h.especial ? 'Regalo especial' : 'Amigo Invisible';
  var cuerpo = mensajes.length ? mensajes.slice(-15).map(function (m) {
    var f = m.fecha.slice(0, 10).split('-').reverse().slice(0, 2).join('/') + ' ' + m.fecha.slice(11);
    return (m.autor === x.h.lado ? 'Vos' : otro) + ' · ' + f + '\n' + m.texto;
  }).join('\n\n') : 'Todavía no hay mensajes.';
  tgActivar_(chat, ref);
  return tgDecir_(chat, tituloHilo_(x.s, x.yo, x.h) + '\n\n' + cuerpo + '\n\nLo que escribas ahora se manda a esta conversación.');
}

function tgContestar_(chat, vinculos, m, texto) {
  var cache = CacheService.getScriptCache();
  var ref = (m.reply_to_message && cache.get('tgm:' + chat + ':' + m.reply_to_message.message_id)) || cache.get('tga:' + chat);
  if (!ref) return tgDecir_(chat, 'Para contestar, respondé a un mensaje o escribí /mensajes y elegí la conversación.');
  ref = JSON.parse(ref);
  var x = hiloDeRef_(vinculos, ref);
  escribirEnHilo_(x.s, x.yo, x.h, texto);
  tgActivar_(chat, ref);
  return tgDecir_(chat, 'Enviado: ' + tituloHilo_(x.s, x.yo, x.h) + '.');
}

/** Cada mensaje nuevo llega completo a quien lo lee (y a los adultos que gestionan al menor). Nunca dice quién escribe. */
function avisarTelegram_(s, h, texto) {
  try {
    if (!tgPropiedades_().getProperty('TELEGRAM_TOKEN')) return;
    var lector = buscarPersona_(s, h.lado === 'regala' ? h.a : h.de);
    var lado = h.lado === 'regala' ? 'recibe' : 'regala';
    var cache = CacheService.getScriptCache();
    llamar_('select yori.telegram_del_evento(?)::text', [s.id]).map(function (t) { return JSON.parse(t); }).forEach(function (c) {
      var yo = s.personas.filter(function (x) { return x.id === c.persona; })[0];
      if (!yo || (yo.validada || '') !== c.marca || (yo.id !== lector.id && !gestiona_(lector, yo))) return;
      var propio = yo.id === lector.id;
      var titulo = lado === 'recibe'
        ? (h.especial ? 'Quien ' + (propio ? 'te' : 'le') + ' hace el regalo especial' : (propio ? 'Tu' : 'El') + ' Amigo Invisible') + (propio ? ' te escribió:' : ' de ' + lector.nombre + ' escribió:')
        : buscarPersona_(s, h.a).nombre + (propio ? ' te contestó:' : ' le contestó a ' + lector.nombre + ':');
      var r = tgDecir_(c.chat, titulo + '\n\n' + texto + '\n\nRespondé a este mensaje para contestar.');
      cache.put('tgm:' + c.chat + ':' + r.message_id, JSON.stringify({ id: s.id, persona: yo.id, de: h.de, a: h.a, lado: lado }), 21600);
    });
  } catch (error) {
    console.error('aviso por telegram: ' + error.message);
  }
}

function esOrganizador_(s, p) {
  var mail = s.organizador && s.organizador.mail;
  return !!mail && (p.mail === mail || p.correo === mail);
}

function buscarNombre_(s, texto) {
  var normal = function (t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };
  var p = s.personas.filter(function (x) { return normal(x.nombre) === normal(texto); })[0];
  if (!p) throw aviso_('No encontré a "' + texto + '" en ' + s.evento.nombre + '. Escribilo como figura en el sorteo.');
  return p;
}

function tgOrganizar_(chat, vinculos, orden, resto) {
  var mios = vinculos.filter(function (v) { return esOrganizador_(v.s, v.yo); });
  if (!mios.length) return tgDecir_(chat, 'Esta opción es solo para quien organiza.');
  if (orden !== 'estado' && !resto) return tgDecir_(chat, 'Escribí también el nombre. Por ejemplo: /' + orden + ' Lucas');
  mios.forEach(function (v) {
    if (orden === 'estado') return tgDecir_(chat, estadoTelegram_(v.s));
    if (orden === 'link') {
      var url = conCandado_(function () { var s = abrir_(v.s.id); return nuevoLinkPersonal_(s, buscarNombre_(s, resto)); });
      return tgDecir_(chat, 'Link personal de ' + buscarNombre_(v.s, resto).nombre + ' (sirve una vez, para crear su contraseña):\n' + url);
    }
    tgDecir_(chat, recordar_(v.s, buscarNombre_(v.s, resto)));
  });
}

function estadoTelegram_(s) {
  var sin = s.estado === 'sorteado' ? sinLeerDe_(s) : [];
  var lineas = s.personas.map(function (p) {
    var n = sin.filter(function (m) { return (m.a === p.id && m.autor === 'regala') || (m.de === p.id && m.autor === 'recibe'); })
      .reduce(function (t, m) { return t + Number(m.n); }, 0);
    var partes = [p.nombre, p.responsable && !p.correo ? 'a cargo de ' + nombresACargo_(s, p) : p.validada ? 'entró' : 'no entró'];
    if (regala_(s, p)) partes.push(p.vio ? 'vio su regalo' : 'no vio su regalo');
    if (n) partes.push(n + ' sin leer');
    return partes.join(' · ');
  });
  return s.evento.nombre + '\n\n' + lineas.join('\n');
}

/** Por Telegram si tiene el chat conectado; si no, por mail. Un menor sin contacto propio: a sus adultos. */
function recordar_(s, p) {
  var chats = llamar_('select yori.telegram_del_evento(?)::text', [s.id]).map(function (t) { return JSON.parse(t); });
  var chatDe = function (x) { var c = chats.filter(function (c) { return c.persona === x.id && (x.validada || '') === c.marca; })[0]; return c && c.chat; };
  var para = chatDe(p) || p.mail || p.correo ? [p] : s.personas.filter(function (x) { return gestiona_(p, x); });
  var hechos = [];
  para.forEach(function (d) {
    var texto = s.organizador.nombre + ' te recuerda entrar a yori' + (d.id === p.id ? '' : ' por ' + p.nombre) + ' para ver el Amigo Invisible de ' + s.evento.nombre + ' y los mensajes.';
    var url = URL_APP + '#/m/' + s.id + '/' + d.id;
    var chat = chatDe(d);
    if (chat) {
      tgDecir_(chat, 'Hola, ' + d.nombre + '. ' + texto + '\n\n' + url);
      hechos.push(d.nombre + ' por Telegram');
    } else if (d.mail || d.correo) {
      if (MailApp.getRemainingDailyQuota() < 1) throw aviso_('Hoy ya no quedan mails disponibles.');
      enviarMail_({ para: d.mail || d.correo, asunto: 'Recordatorio de yori', titulo: 'Hola, ' + d.nombre, texto: texto, boton: 'Entrar a yori', url: url, de: s.organizador.nombre });
      hechos.push(d.nombre + ' por mail');
    }
  });
  return hechos.length ? 'Recordatorio enviado a ' + hechos.join(' y ') + '.' : p.nombre + ' no tiene mail ni Telegram cargado.';
}

/* ---------- Contraseña opcional ----------
 * Se crea con la sesión abierta (después del PIN). Sirve para volver a entrar desde el link del grupo
 * con el mail validado y la contraseña. Se guarda solo una huella con sal; si se olvida, se entra con
 * "Enviarme mi acceso" y se crea otra. */
var MIN_CLAVE = 8;
var INTENTOS_CLAVE = 5; // cada 15 minutos, por persona

function huellaClave_(sal, clave) {
  var h = sal + ':' + clave;
  for (var i = 0; i < 500; i++) h = huella_(sal + h);
  return h;
}

function guardarClave_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaConToken_(s, pedido.token);
    p.clave = nuevaClave_(pedido.clave);
    guardar_(s);
    return {};
  });
}

function nuevaClave_(valor) {
  var clave = String(valor || '');
  if (clave.length < MIN_CLAVE) throw aviso_('La contraseña necesita al menos ' + MIN_CLAVE + ' caracteres.');
  if (clave.length > 100) throw aviso_('La contraseña es demasiado larga.');
  if (/^(\d)\1*$/.test(clave) || /^(?:0123456789|123456789|12345678)/.test(clave)) throw aviso_('Elegí una contraseña más difícil de adivinar.');
  var sal = nuevoToken_().slice(0, 16);
  return sal + '$' + huellaClave_(sal, clave);
}

/**
 * Eventos con ingreso por contraseña (elegido por quien organiza, sin mail ni PIN): la primera persona que
 * elige un nombre libre crea su contraseña y ese nombre queda tomado. Si alguien tomó un nombre ajeno,
 * quien organiza lo libera desde Participantes.
 */
function reclamar_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    if (s.ingreso !== 'clave') throw aviso_('En este sorteo se entra con el PIN del mail.');
    var p = personaLibre_(s, pedido.persona);
    // Si quien organiza cargó su mail, tiene que coincidir: nadie toma un nombre ajeno.
    if (p.correo && validarMail_(pedido.mail) !== p.correo) throw aviso_('Ese mail no es el que cargó quien organiza para ' + p.nombre + '.');
    p.clave = nuevaClave_(pedido.clave);
    p.validada = ahora_();
    return abrirSesion_(s, p);
  });
}

/** Link personal que genera quien organiza (para mandar por privado): abre la creación de contraseña de esa
 * persona. Sirve una vez; generar otro anula el anterior. Si ya tenía contraseña, la reemplaza. */
function linkPersonal_(pedido) {
  return conCandado_(function () {
    var s = abrirAdmin_(pedido);
    return { url: nuevoLinkPersonal_(s, buscarPersona_(s, pedido.persona)) };
  });
}

function nuevoLinkPersonal_(s, p) {
  if (s.ingreso !== 'clave') throw aviso_('El link personal es para sorteos con ingreso por contraseña.');
  if (p.tipo !== 'adulto' && !p.correo) throw aviso_('Primero cargá el mail de ' + p.nombre + ' en Corregir datos.');
  var token = nuevoToken_();
  p.enlace = huella_(token);
  guardar_(s);
  return URL_APP + '#/c/' + s.id + '/' + p.id + '/' + token;
}

function claveConLink_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = buscarPersona_(s, pedido.persona);
    if (!p.enlace || p.enlace !== huella_(String(pedido.token || ''))) throw sinAcceso_('Este link ya se usó o fue reemplazado. Pedile uno nuevo a quien organiza.');
    p.clave = nuevaClave_(pedido.clave);
    p.enlace = '';
    if (!p.validada) p.validada = ahora_();
    return abrirSesion_(s, p);
  });
}

/** Desde el inicio: mail + contraseña abre todos los eventos de esa persona (y su panel si organiza). */
function entrarConMail_(pedido) {
  return conCandado_(function () {
    var mail = validarMail_(pedido.mail);
    if (!mail) throw aviso_('Completá tu mail.');
    var cache = CacheService.getScriptCache();
    var clave = 'clavemail:' + huella_(mail);
    var fallos = Number(cache.get(clave) || 0);
    if (fallos >= INTENTOS_CLAVE) throw aviso_('Demasiados intentos. Esperá 15 minutos.');
    var eventos = [];
    (enSupabase_() ? delMail_(mail) : todos_()).forEach(function (s) {
      var suyas = s.personas.filter(function (p) {
        if (!p.validada || !p.clave || (p.mail !== mail && p.correo !== mail)) return false;
        var partes = String(p.clave).split('$');
        return huellaClave_(partes[0], String(pedido.clave || '')) === partes[1];
      });
      if (!suyas.length) return;
      suyas.forEach(function (p) {
        var r = abrirSesion_(s, p);
        eventos.push({ id: s.id, persona: r.persona, nombre: r.nombre, token: r.token, encuentro: s.evento.nombre, ocasion: s.evento.ocasion || 'navidad', fecha: s.evento.fecha });
      });
      if (s.organizador.mail === mail) {
        var token = nuevoToken_();
        s.admins = (s.admins || []).concat(huella_(token)).slice(-5);
        guardar_(s);
        eventos.push({ id: s.id, admin: true, token: token, encuentro: s.evento.nombre, ocasion: s.evento.ocasion || 'navidad', fecha: s.evento.fecha });
      }
    });
    if (!eventos.length) {
      cache.put(clave, String(fallos + 1), 900);
      throw aviso_('El mail o la contraseña no coinciden.');
    }
    cache.remove(clave);
    return { eventos: eventos };
  });
}

function entrarConClave_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = buscarPersona_(s, pedido.persona);
    var mail = validarMail_(pedido.mail);
    var cache = CacheService.getScriptCache();
    var clave = 'clave:' + s.id + ':' + p.id;
    var fallos = Number(cache.get(clave) || 0);
    if (fallos >= INTENTOS_CLAVE) throw aviso_('Demasiados intentos. Esperá 15 minutos o pedí tu acceso por mail.');
    var partes = String(p.clave || '').split('$');
    var ok = p.validada && p.clave && (s.ingreso === 'clave' || (mail && mail === p.mail)) && huellaClave_(partes[0], String(pedido.clave || '')) === partes[1];
    if (!ok) {
      cache.put(clave, String(fallos + 1), 900);
      throw aviso_('El mail o la contraseña no coinciden.');
    }
    cache.remove(clave);
    return abrirSesion_(s, p);
  });
}

function ocultarMail_(mail) {
  var partes = mail.split('@');
  return partes[0].slice(0, 1) + '•••@' + partes[1];
}

function yo_(pedido) {
  var s = abrir_(pedido.id);
  var p = personaConToken_(s, pedido.token);
  // En Robar regalos, entrar ya es ver el turno (propio y de los menores a cargo).
  var veTurno = esRobar_(s) && s.estado === 'sorteado';
  if (!p.entro || (veTurno && !p.vio)) {
    conCandado_(function () {
      s = abrir_(pedido.id);
      p = personaConToken_(s, pedido.token);
      p.entro = true;
      if (veTurno) s.personas.forEach(function (x) { if (x.id === p.id || gestiona_(x, p)) x.vio = true; });
      guardar_(s);
    });
  }
  return {
    persona: p.id,
    nombre: p.nombre,
    organizador: s.organizador.nombre,
    evento: { nombre: s.evento.nombre, fecha: s.evento.fecha, presupuesto: s.evento.presupuesto, mensaje: s.evento.mensaje, modalidad: s.evento.modalidad, ocasion: s.evento.ocasion || 'navidad' },
    sorteado: s.estado === 'sorteado',
    juego: verJuego_(s),
    regala: regala_(s, p),
    vio: p.vio === true,
    // Evento con gestión familiar: la persona ve también "Mi familia".
    familia: s.reglaFamilia === true,
    miFamilia: s.reglaFamilia !== true ? [] : (function (grupo) {
      return s.personas.filter(function (x) { return x.id !== p.id && grupo[x.id] === grupo[p.id]; }).map(function (x) { return x.nombre; });
    })(familias_(s)),
    aCargo: s.personas.filter(function (x) { return gestiona_(x, p) || parejaFamiliar_(s, x, p); }).map(function (x) {
      if (parejaFamiliar_(s, x, p)) return { persona: x.id, nombre: x.nombre, pareja: true, deseos: textoDeseos_(x), lista: leerLista_(x.deseos), regala: regala_(s, x), vio: x.vio === true, responsable: '', compartible: [] };
      var con = s.personas.filter(function (y) { return y.tipo === 'adulto' && y.id !== p.id && y.id !== x.responsable && (y.id === p.pareja || (x.padres || []).indexOf(y.id) !== -1); });
      return {
        persona: x.id, nombre: x.nombre, deseos: textoDeseos_(x), lista: leerLista_(x.deseos), regala: regala_(s, x), vio: x.vio === true,
        otros: aCargo_(x).filter(function (id) { return id !== p.id; }).map(function (id) { return buscarPersona_(s, id).nombre; }).join(' y '),
        compartible: con.map(function (y) { return { persona: y.id, nombre: y.nombre, activo: (x.gestores || []).indexOf(y.id) !== -1 }; })
      };
    }),
    // Hijos que están a cargo de otro adulto, para explicar por qué no aparecen.
    deOtro: s.personas.filter(function (x) { return (x.padres || []).indexOf(p.id) !== -1 && !gestiona_(x, p) && x.responsable; }).map(function (x) {
      return { nombre: x.nombre, acargo: nombresACargo_(s, x) };
    }),
    // Los especiales adicionales no son sorpresa para quien los da.
    especiales: s.estado !== 'sorteado' ? [] : regalosDe_(s, {}, p.id).map(function (x) { return verRegalo_(s, x); }),
    reinicio: p.reinicio || '',
    conClave: !!p.clave,
    mailPropuesto: p.mailPropuesto || '',
    editable: hoy_() <= s.evento.fecha,
    puedeSumarHijos: p.tipo === 'adulto',
    deseos: textoDeseos_(p),
    lista: leerLista_(p.deseos)
  };
}

function regala_(s, p) {
  return s.estado === 'sorteado' && !!mostrar_(s.parejas)[p.id];
}

/** La propia persona o un niño que gestiona. */
function personaPedida_(s, pedido, sinPareja) {
  var yo = personaConToken_(s, pedido.token);
  if (!pedido.persona || pedido.persona === yo.id) return yo;
  var otra = buscarPersona_(s, pedido.persona);
  if (!gestiona_(otra, yo) && (sinPareja || !parejaFamiliar_(s, otra, yo))) throw aviso_('Esta persona no está a tu cargo.');
  return otra;
}

/** En sorteos familiares, cada adulto gestiona también a su pareja (no puede eliminar sus datos). */
function parejaFamiliar_(s, otra, yo) {
  return s.reglaFamilia === true && otra.tipo === 'adulto' && !!yo.pareja && yo.pareja === otra.id && otra.pareja === yo.id;
}

/** El responsable, o un adulto de la familia con quien compartió la gestión. */
function gestiona_(menor, adulto) {
  return menor.responsable === adulto.id || (menor.gestores || []).indexOf(adulto.id) !== -1;
}

/** Quien está a cargo de un menor suma, o quita, a su pareja o al otro progenitor. Como máximo dos adultos a cargo. */
function compartirGestion_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var yo = personaConToken_(s, pedido.token);
    var menor = buscarPersona_(s, pedido.persona);
    if (!gestiona_(menor, yo)) throw aviso_('Esta persona no está a tu cargo.');
    var otro = buscarPersona_(s, pedido.con);
    if (otro.id === menor.responsable) throw aviso_(otro.nombre + ' ya está a cargo de ' + menor.nombre + '.');
    if (otro.tipo !== 'adulto' || otro.id === yo.id || (yo.pareja !== otro.id && (menor.padres || []).indexOf(otro.id) === -1)) {
      throw aviso_('Solo se comparte con tu pareja o con su otro progenitor.');
    }
    menor.gestores = (menor.gestores || []).filter(function (id) { return id !== otro.id; }).concat(pedido.activo === true ? [otro.id] : []);
    if (aCargo_(menor).length > 2) throw aviso_('Ya hay dos adultos a cargo de ' + menor.nombre + '.');
    guardar_(s);
    return {};
  });
}

function descubrir_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaPedida_(s, pedido);
    if (s.estado !== 'sorteado') throw aviso_('Todavía no se hizo el sorteo.');
    if (!p.vio) {
      p.vio = true;
      guardar_(s);
    }
    return regalosDe_(s, mostrar_(s.parejas), p.id).filter(function (x) { return !x.aparte; }).map(function (x) {
      return verRegalo_(s, x);
    });
  });
}

function verRegalo_(s, x) {
  var otra = buscarPersona_(s, x.a);
  return { nombre: otra.nombre, especial: x.especial, deseos: textoDeseos_(otra), pistas: pistasDe_(otra) };
}

/** Formato anterior, de un solo texto: se conserva para páginas que quedaron abiertas. */
function guardarDeseos_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaPedida_(s, pedido);
    if (p.deseos && typeof p.deseos === 'object') throw aviso_('Recargá la página para editar tu lista de deseos.');
    exigirEditable_(s);
    var texto = validarTexto_(pedido.deseos, MAX_TEXTO_PERFIL);
    var achica = texto.length <= textoDeseos_(p).length;
    p.deseos = texto;
    if (achica) guardar_(s); else guardarConReserva_(s);
    return {};
  });
}

/* ---------- Lista de deseos ---------- */

// Se guarda en persona.deseos: { compartir, talles, gustos, preferencias, recibir, evitar, pistas, personajes, direccion, hijos }.
// Los hijos viven acá y nunca en s.personas, que es lo único que recibe el sorteo.

var TALLES_ = ['superior', 'inferior', 'calzado', 'otro'];
var TEXTOS_ = ['preferencias', 'recibir', 'evitar', 'pistas', 'personajes'];

/** Acepta el texto anterior, el objeto nuevo y datos vacíos o incompletos. */
function leerLista_(valor) {
  if (typeof valor === 'string') return leerPerfil_(valor ? { recibir: valor } : {}, true);
  return leerPerfil_(valor, true);
}

function leerPerfil_(valor, conHijos) {
  var x = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  var talles = x.talles && typeof x.talles === 'object' ? x.talles : {};
  // Solo true comparte. Los registros anteriores al campo se siguen leyendo como compartidos.
  var perfil = { compartir: x.compartir === undefined || x.compartir === true, talles: {}, gustos: [] };
  TALLES_.forEach(function (t) { perfil.talles[t] = texto_(talles[t]); });
  if (Array.isArray(x.gustos)) perfil.gustos = x.gustos.map(texto_).filter(String);
  TEXTOS_.forEach(function (t) { perfil[t] = texto_(x[t]); });
  perfil.direccion = texto_(x.direccion);
  if (conHijos) {
    perfil.hijos = (Array.isArray(x.hijos) ? x.hijos : []).filter(function (h) { return h && h.id; }).map(function (h) {
      var hijo = leerPerfil_(h, false);
      hijo.id = texto_(h.id);
      hijo.nombre = texto_(h.nombre);
      return hijo;
    });
  }
  return perfil;
}

function texto_(valor) {
  return typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : '';
}

function textoDeseos_(p) {
  return typeof p.deseos === 'string' ? p.deseos : '';
}

/** Lo que ve quien regala: solo perfiles compartidos y bloques completos. */
function pistasDe_(p) {
  var lista = leerLista_(p.deseos);
  return [lista].concat(lista.hijos).filter(function (x) { return x.compartir; }).map(function (x) {
    var visible = { hijo: x.nombre || '' };
    var talles = {};
    TALLES_.forEach(function (t) { if (x.talles[t]) talles[t] = x.talles[t]; });
    if (Object.keys(talles).length) visible.talles = talles;
    if (x.gustos.length) visible.gustos = x.gustos;
    TEXTOS_.forEach(function (t) { if (x[t]) visible[t] = x[t]; });
    if (x.direccion) visible.direccion = x.direccion;
    return visible;
  }).filter(function (x) { return Object.keys(x).length > 1; });
}

/** Guarda un solo perfil: el propio, o el de un hijo que no participa ("nuevo" lo crea). */
function guardarPerfil_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaPedida_(s, pedido);
    exigirEditable_(s);
    var lista = leerLista_(p.deseos);
    var perfil = validarPerfil_(pedido.datos);
    var achica = false;
    if (!pedido.perfil) {
      conservar_(perfil, lista, pedido.datos);
      achica = largoPerfil_(perfil) <= largoPerfil_(lista);
      perfil.hijos = lista.hijos;
      lista = perfil;
    } else {
      if (p.tipo !== 'adulto') throw aviso_('Solo un adulto puede sumar menores a cargo.');
      perfil.nombre = validarNombre_(pedido.nombre);
      if (pedido.perfil === 'nuevo') {
        if (lista.hijos.length >= MAX_HIJOS) throw aviso_('El máximo es de ' + MAX_HIJOS + ' menores a cargo.');
        exigirHijoLibre_(s, p, perfil.nombre);
        perfil.id = 'h' + nuevoToken_().slice(0, 8);
        lista.hijos.push(perfil);
      } else {
        var lugar = lugarDeHijo_(lista, pedido.perfil);
        if (perfil.nombre !== lista.hijos[lugar].nombre) exigirHijoLibre_(s, p, perfil.nombre);
        perfil.id = lista.hijos[lugar].id;
        conservar_(perfil, lista.hijos[lugar], pedido.datos);
        achica = largoPerfil_(perfil) <= largoPerfil_(lista.hijos[lugar]);
        lista.hijos[lugar] = perfil;
      }
    }
    p.deseos = lista;
    if (achica) guardar_(s); else guardarConReserva_(s);
    return { perfil: perfil.id || '' };
  });
}

/** Una página abierta antes de existir un dato no lo envía: no se borra. */
function conservar_(perfil, anterior, datos) {
  if (datos && datos.personajes === undefined) perfil.personajes = anterior.personajes;
  if (datos && datos.direccion === undefined) perfil.direccion = anterior.direccion || '';
}

function quitarPerfil_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaPedida_(s, pedido);
    exigirEditable_(s);
    var lista = leerLista_(p.deseos);
    lista.hijos.splice(lugarDeHijo_(lista, pedido.perfil), 1);
    p.deseos = lista;
    guardar_(s);
    return {};
  });
}

/** Revocar es privacidad: no depende de la fecha ni del espacio. No edita nada más. */
function dejarDeCompartir_(pedido) {
  return conCandado_(function () {
    var s = abrir_(pedido.id);
    var p = personaPedida_(s, pedido);
    var lista = leerLista_(p.deseos);
    (pedido.perfil ? lista.hijos[lugarDeHijo_(lista, pedido.perfil)] : lista).compartir = false;
    p.deseos = lista;
    guardar_(s);
    return {};
  });
}

/** Tamaño del contenido, sin contar el permiso de compartir ni los perfiles de hijos. */
function largoPerfil_(x) {
  return JSON.stringify([x.nombre || '', x.talles, x.gustos, x.preferencias, x.recibir, x.evitar, x.pistas, x.personajes, x.direccion || '']).length;
}

function tieneLista_(p) {
  if (!p.deseos) return false;
  var lista = leerLista_(p.deseos);
  return lista.hijos.length > 0 || largoPerfil_(lista) > largoPerfil_(leerPerfil_({}, false));
}

/**
 * El primer progenitor que incorpora a un niño es su único responsable: ni su pareja ni
 * el otro progenitor pueden incorporarlo de nuevo. No se muestra quién lo gestiona.
 */
function exigirHijoLibre_(s, p, nombre) {
  var igual = function (x) { return x.toLowerCase() === nombre.toLowerCase(); };
  var propios = s.personas.filter(function (x) { return x.responsable === p.id || (x.padres || []).indexOf(p.id) !== -1; });
  if (propios.some(function (x) { return igual(x.nombre); })) throw aviso_(nombre + ' ya participa del sorteo y tiene adultos a cargo.');
  var vinculados = [p.pareja].concat(propios.reduce(function (l, x) { return l.concat(x.padres || []); }, []));
  var repetido = s.personas.some(function (x) {
    return x.id !== p.id && vinculados.indexOf(x.id) !== -1 && leerLista_(x.deseos).hijos.some(function (h) { return igual(h.nombre); });
  });
  if (repetido) throw aviso_(nombre + ' ya fue incorporado por otra persona, que está a cargo.');
}

function lugarDeHijo_(lista, id) {
  for (var i = 0; i < lista.hijos.length; i++) {
    if (lista.hijos[i].id === id) return i;
  }
  throw aviso_('Ese perfil ya no existe. Recargá la página.');
}

function validarPerfil_(datos) {
  var perfil = leerPerfil_(datos, false);
  perfil.compartir = !!datos && datos.compartir === true;
  TALLES_.forEach(function (t) { if (perfil.talles[t].length > 30) throw aviso_('Cada talle admite hasta 30 caracteres.'); });
  if (perfil.direccion.length > 200) throw aviso_('La dirección admite hasta 200 caracteres.');
  if (perfil.gustos.length > MAX_GUSTOS) throw aviso_('Elegí hasta ' + MAX_GUSTOS + ' gustos.');
  perfil.gustos.forEach(function (g) { if (g.length > 30) throw aviso_('Cada gusto admite hasta 30 caracteres.'); });
  var largo = TEXTOS_.reduce(function (suma, t) { return suma + perfil[t].length; }, 0);
  if (largo > MAX_TEXTO_PERFIL) throw aviso_('Los textos suman ' + largo + ' caracteres y el máximo es ' + MAX_TEXTO_PERFIL + '. No se guardó: acortá alguno.');
  return perfil;
}

function exigirEditable_(s) {
  if (hoy_() > s.evento.fecha) throw aviso_('El encuentro ya pasó: la lista no se puede editar.');
}

/** Las listas nunca ocupan el espacio que necesitan el sorteo y los accesos. */
function guardarConReserva_(s) {
  if (JSON.stringify(s).length > MAX_DATOS - 5000 - 100 * s.personas.length) {
    throw aviso_('Este sorteo no tiene más espacio para listas de deseos. No se guardó este cambio; lo anterior sigue igual.');
  }
  guardar_(s);
}

/* ---------- Accesos ---------- */

function conAdmin_(cambio) {
  return function (pedido) {
    return conCandado_(function () {
      var s = abrirAdmin_(pedido);
      cambio(s, pedido);
      guardar_(s);
      return verAdmin_(s);
    });
  };
}

function abrirAdmin_(pedido) {
  var s = abrir_(pedido.id);
  var h = huella_(pedido.token);
  if (s.admin !== h && (s.admins || []).indexOf(h) === -1) throw sinAcceso_('Este link no es válido.');
  return s;
}

function personaConToken_(s, token) {
  var h = huella_(token);
  var p = s.personas.filter(function (x) {
    return x.enlace === h || x.sesiones.indexOf(h) !== -1;
  })[0];
  if (!p) throw sinAcceso_('Este acceso ya no es válido.');
  return p;
}

function abrirSesion_(s, p) {
  var token = nuevoToken_();
  p.sesiones = p.sesiones.concat(huella_(token)).slice(-5); // hasta 5 dispositivos
  p.entro = true;
  guardar_(s);
  return { token: token, persona: p.id, nombre: p.nombre };
}

function darLink_(p) {
  var token = nuevoToken_();
  p.enlace = huella_(token);
  p.envio = 'pendiente';
  return token;
}

function quitarAccesos_(p) {
  p.mail = '';
  p.pin = '';
  p.validada = '';
  p.enlace = '';
  p.sesiones = [];
  p.entro = false;
  p.envio = '';
  p.clave = '';
}

function nuevoToken_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function huella_(texto) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(texto), Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes);
}

// No es cifrado: evita leer las parejas sin querer al abrir la planilla.
function ocultar_(objeto) {
  return Utilities.base64Encode(JSON.stringify(objeto));
}

function mostrar_(texto) {
  return JSON.parse(Utilities.newBlob(Utilities.base64Decode(texto)).getDataAsString());
}

/* ---------- Validaciones ---------- */

function validarNombre_(valor) {
  var nombre = String(valor || '').replace(/\s+/g, ' ').trim();
  if (!nombre) throw aviso_('Completá el nombre.');
  if (nombre.length > 40) throw aviso_('El nombre es demasiado largo.');
  // Sin símbolos ni puntos internos: los nombres van en mails y no deben formar links.
  if (!/^[\p{L}\p{M}\p{N} '’.\-]+$/u.test(nombre) || /\.\S/.test(nombre)) throw aviso_('El nombre tiene caracteres no permitidos.');
  return nombre;
}

function validarMail_(valor) {
  var mail = String(valor || '').trim().toLowerCase();
  if (!mail) return '';
  if (mail.length > 100 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(mail)) throw aviso_('Revisá el mail: no parece válido.');
  return mail;
}

function validarTelefono_(valor) {
  var numeros = String(valor || '').replace(/\D/g, '');
  if (numeros.length < 8 || numeros.length > 15) throw aviso_('Revisá el teléfono: escribilo con código de área.');
  return numeros;
}

function validarTipo_(valor) {
  if (valor !== 'adulto' && valor !== 'nino') throw aviso_('Elegí adulto o niño.');
  return valor;
}

function validarTexto_(valor, maximo) {
  var texto = String(valor || '').trim();
  if (texto.length > maximo) throw aviso_('El texto es demasiado largo (máximo ' + maximo + ' caracteres).');
  return texto;
}

function validarFecha_(valor) {
  var fecha = String(valor || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(Date.parse(fecha))) throw aviso_('Completá la fecha.');
  if (fecha < hoy_()) throw aviso_('La fecha ya pasó.');
  if (fecha > sumarDias_(hoy_(), 366)) throw aviso_('La fecha tiene que ser dentro del próximo año.');
  return fecha;
}

function validarPresupuesto_(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  var numero = Number(valor);
  if (!isFinite(numero) || numero <= 0 || numero > 1e9) throw aviso_('Revisá el presupuesto.');
  return Math.round(numero * 100) / 100;
}

function exigirAbierto_(s) {
  if (s.estado !== 'abierto') throw aviso_('El sorteo ya se hizo. Para cambiar algo, volvé a sortear.');
}

function exigirNombreLibre_(s, nombre, idPropio) {
  var repetido = s.personas.some(function (p) {
    return p.id !== idPropio && p.nombre.toLowerCase() === nombre.toLowerCase();
  });
  if (repetido) throw aviso_('Ya hay alguien con ese nombre. Agregá un apellido o apodo.');
}

function buscarPersona_(s, id) {
  var p = s.personas.filter(function (x) { return x.id === id; })[0];
  if (!p) throw aviso_('Esa persona ya no está en el sorteo.');
  return p;
}

function exigirCupo_(cantidad) {
  var cupo = MailApp.getRemainingDailyQuota();
  if (cupo < cantidad) {
    throw aviso_('Hoy quedan ' + cupo + ' mails disponibles y hacen falta ' + cantidad + '. No se envió nada: probá mañana.');
  }
}

function contarCreacion_(quien) {
  var propiedades = PropertiesService.getScriptProperties();
  var cuenta = JSON.parse(propiedades.getProperty('creaciones') || '{}');
  if (cuenta.fecha !== hoy_()) cuenta = { fecha: hoy_(), total: 0, porMail: {} };
  var propias = cuenta.porMail[quien] || 0;
  if (propias >= MAX_CREACIONES_POR_MAIL) throw aviso_('Ya creaste varios sorteos hoy. Revisá tu mail.');
  if (cuenta.total >= MAX_CREACIONES_POR_DIA) throw aviso_('Hoy ya se crearon muchos sorteos. Probá mañana.');
  cuenta.total++;
  cuenta.porMail[quien] = propias + 1;
  propiedades.setProperty('creaciones', JSON.stringify(cuenta));
}

/* ---------- Fechas ---------- */

function hoy_() {
  return Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
}

function ahora_() {
  return Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', "yyyy-MM-dd'T'HH:mm");
}

function sumarDias_(fecha, dias) {
  return new Date(Date.parse(fecha) + dias * 86400000).toISOString().slice(0, 10);
}

/* ---------- Mails ---------- */

function enviarLinks_(sorteo, envios) {
  if (!envios.length) return;
  var estados = {};
  var sorteado = sorteo.estado === 'sorteado';
  var organiza = sorteo.organizador.nombre;
  envios.forEach(function (envio) {
    try {
      enviarMail_({
        para: envio.pin ? envio.persona.correo : envio.persona.mail,
        de: organiza,
        responderA: sorteo.organizador.mail,
        asunto: sorteado ? 'Ya se hizo el Sorteo Navideño' : envio.pin ? 'Te invitaron a un Sorteo Navideño' : 'Tu link de yori',
        titulo: 'Hola, ' + envio.persona.nombre,
        texto: (sorteo.evento.mensaje ? sorteo.evento.mensaje + '\n\n' : '') + (sorteado ? (esRobar_(sorteo) ? organiza + ' sorteó los turnos de Robar regalos. Entrá para ver tu turno y cómo se juega.' : organiza + ' hizo el sorteo de Navidad. Entrá para ver a quién le regalás y cargar tu lista de deseos.')
          : envio.pin ? organiza + ' te invitó a participar de su sorteo de Navidad.'
            : 'Con este link volvés a entrar al sorteo que organiza ' + organiza + '.') +
          (envio.pin ? ' Abrí el link y escribí este PIN para validar tu nombre. Es personal: no lo compartas. Una vez adentro, podés crear una contraseña para volver a entrar con tu mail.' : ' El link es privado: no lo reenvíes.'),
        destacado: envio.pin,
        boton: 'Entrar',
        url: URL_APP + (envio.pin ? '#/g/' + sorteo.id + '/' + envio.persona.id : '#/s/' + sorteo.id + '/' + envio.token)
      });
      estados[envio.persona.id] = 'enviado';
    } catch (error) {
      console.error(error.stack || error);
      estados[envio.persona.id] = 'error';
    }
  });
  conCandado_(function () {
    var s = abrir_(sorteo.id);
    s.personas.forEach(function (p) { if (estados[p.id]) p.envio = estados[p.id]; });
    guardar_(s);
  });
}

function enviarMail_(m) {
  var accesos = m.lista || [{ destacado: m.destacado, texto: '', boton: m.boton, url: m.url }];
  var opciones = {
    to: m.para,
    subject: m.asunto,
    name: m.de ? m.de + ' (yori)' : 'yori',
    body: m.titulo + '\n\n' + m.texto + '\n\n' + accesos.map(function (x) {
      return (x.texto ? x.texto + '\n' : '') + (x.destacado ? x.destacado + '\n\n' : '') + (x.boton || 'Entrar') + ': ' + x.url;
    }).join('\n\n') + '\n\nyori · Powered by GIWA',
    htmlBody:
      '<div style="font-family:Montserrat,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a;font-size:15px;line-height:1.6">' +
      '<p style="font-size:18px;font-weight:600;margin:0 0 16px">' + escapar_(m.titulo) + '</p>' +
      '<p style="margin:0 0 24px;white-space:pre-line">' + escapar_(m.texto) + '</p>' +
      accesos.map(function (x) {
        return (x.texto ? '<p style="margin:0 0 10px">' + escapar_(x.texto) + '</p>' : '') +
          (x.destacado ? '<p style="margin:0 0 20px;font-family:Courier New,monospace;font-size:30px;letter-spacing:4px">' + escapar_(x.destacado) + '</p>' : '') +
          '<p style="margin:0 0 28px"><a href="' + escapar_(x.url) + '" style="background:#4b4be0;color:#ffffff;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:12px;display:inline-block">' + escapar_(x.boton || 'Entrar') + '</a></p>';
      }).join('') +
      '<p style="margin:0;font-size:11px;color:#4a5875">yori · Powered by GIWA</p></div>'
  };
  if (m.responderA) opciones.replyTo = m.responderA;
  // Primero desde el alias. Sin permiso de Gmail o sin el alias habilitado en la cuenta, sale como siempre.
  try {
    GmailApp.sendEmail(opciones.to, opciones.subject, opciones.body, { htmlBody: opciones.htmlBody, name: opciones.name, replyTo: opciones.replyTo, from: REMITENTE_ });
    return;
  } catch (error) {
    console.warn('Alias no disponible: ' + error.message);
  }
  MailApp.sendEmail(opciones);
}

/** Remitente de los mails. Tiene que estar en "Enviar como" de la cuenta que publica el script. */
var REMITENTE_ = 'do_not_reply@giwa-ia.com';

/** Ejecutar una vez desde el editor: autoriza Gmail y muestra si el alias está habilitado. */
function autorizarRemitente() {
  var alias = GmailApp.getAliases();
  console.log(alias.indexOf(REMITENTE_) >= 0 ? 'Alias listo: ' + REMITENTE_ : 'Falta habilitar ' + REMITENTE_ + '. Alias: ' + alias.join(', '));
}

function escapar_(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------- Planilla: una fila por sorteo (id, fecha de borrado, datos) ---------- */

function hoja_() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName('Sorteos');
  if (!hoja) {
    hoja = libro.insertSheet('Sorteos');
    hoja.getRange('A:C').setNumberFormat('@');
    hoja.appendRow(['id', 'borrar', 'datos']);
  }
  return hoja;
}

function buscarFila_(hoja, id) {
  var ultima = hoja.getLastRow();
  if (ultima < 2) return 0;
  var ids = hoja.getRange(2, 1, ultima - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === id) return i + 2;
  }
  return 0;
}

/* ---------- Mi Familia ----------
 * Familia permanente de la cuenta: la persona del mail de quien entra (el de quien organiza, o el
 * comprobado de quien participa). Se prueba con un acceso propio ya guardado en el dispositivo.
 * No depende de ningún sorteo ni cambia los existentes. Los miembros son contactos, no identidades:
 * no crean personas y nunca se reconocen por el nombre. */

function mailDeCuenta_(pedido) {
  if (pedido.persona === 'admin') return abrirAdmin_(pedido).organizador.mail;
  var p = personaConToken_(abrir_(pedido.id), pedido.token);
  if (!p.mail) throw aviso_('Para guardar tu familia, entrá con tu mail.');
  return p.mail;
}

function leerFamilia_(mail) {
  if (enSupabase_()) return JSON.parse(llamar_('select yori.familia_leer(?)::text', [mail])[0]);
  return JSON.parse(PropertiesService.getScriptProperties().getProperty('familia:' + mail) || '{"miembros":[],"relaciones":[]}');
}

/** Pareja, madre o padre, y uno o dos adultos a cargo de cada menor. */
function comoPersonas_(f) {
  var por = {};
  var personas = f.miembros.map(function (m) {
    return por[m.id] = { id: m.id, nombre: m.nombre, tipo: m.tipo, mail: m.mail || '', pareja: '', padres: [], acargo: [] };
  });
  f.relaciones.forEach(function (r) {
    var de = por[r.de], a = por[r.a];
    if (!de || !a) return;
    if (r.tipo === 'pareja') de.pareja = a.id;
    else if (r.tipo === 'progenitor') a.padres.push(de.id);
    else if (r.tipo === 'responsable') a.acargo.push(de.id);
  });
  return { personas: personas };
}

function miFamilia_(pedido) {
  return comoPersonas_(leerFamilia_(mailDeCuenta_(pedido)));
}

/** Guarda la familia completa. Los nuevos traen una clave provisoria como id. */
function guardarMiFamilia_(pedido) {
  return conCandado_(function () {
    var mail = mailDeCuenta_(pedido);
    var f = validarFamilia_(pedido.personas);
    if (enSupabase_()) return comoPersonas_(JSON.parse(llamar_('select yori.familia_guardar(?, ?::jsonb)::text', [mail, JSON.stringify(f)])[0]));
    var antes = leerFamilia_(mail).miembros.map(function (m) { return m.id; });
    var ids = {};
    f.miembros.forEach(function (m) { ids[m.clave] = antes.indexOf(m.clave) !== -1 ? m.clave : Utilities.getUuid(); });
    var guardada = {
      miembros: f.miembros.map(function (m) { return { id: ids[m.clave], nombre: m.nombre, tipo: m.tipo, mail: m.mail }; }),
      relaciones: f.relaciones.map(function (r) { return { tipo: r.tipo, de: ids[r.de], a: ids[r.a] }; })
    };
    PropertiesService.getScriptProperties().setProperty('familia:' + mail, JSON.stringify(guardada));
    return comoPersonas_(guardada);
  });
}

function validarFamilia_(personas) {
  if (!Array.isArray(personas) || personas.length > 80) throw aviso_('Revisá la familia: tiene demasiadas personas.');
  var por = {}, entrada = {}, nombres = {};
  var miembros = personas.map(function (x) {
    var m = { clave: String(x.id || ''), nombre: validarNombre_(x.nombre), tipo: validarTipo_(x.tipo), mail: validarMail_(x.mail) };
    if (!m.clave || por[m.clave]) throw aviso_('Revisá la familia: hay una persona repetida.');
    if (nombres[m.nombre.toLowerCase()]) throw aviso_('Ya hay alguien llamado ' + m.nombre + '. Usá otro nombre.');
    nombres[m.nombre.toLowerCase()] = true;
    por[m.clave] = m;
    entrada[m.clave] = x;
    return m;
  });
  var adulto = function (clave, yo, quien) {
    if (!por[clave] || por[clave].tipo !== 'adulto' || clave === yo) throw aviso_(quien + ' tiene que ser otro adulto de la familia.');
    return clave;
  };
  var relaciones = [];
  miembros.forEach(function (m) {
    var x = entrada[m.clave], yo = m.clave;
    if (m.tipo === 'adulto') {
      if (!x.pareja) return;
      adulto(x.pareja, yo, 'La pareja');
      if (entrada[x.pareja].pareja !== yo) throw aviso_(por[x.pareja].nombre + ' ya tiene otra pareja cargada.');
      relaciones.push({ tipo: 'pareja', de: yo, a: x.pareja });
      return;
    }
    var acargo = (x.acargo || []).filter(function (id, i, lista) { return lista.indexOf(id) === i; });
    if (!acargo.length) throw aviso_('Elegí quién está a cargo de ' + m.nombre + '.');
    if (acargo.length > 2) throw aviso_('Como máximo dos adultos a cargo de ' + m.nombre + '.');
    acargo.forEach(function (a) { relaciones.push({ tipo: 'responsable', de: adulto(a, yo, 'Quien está a cargo'), a: yo }); });
    (x.padres || []).slice(0, 2).forEach(function (p) { relaciones.push({ tipo: 'progenitor', de: adulto(p, yo, 'Madre / Padre'), a: yo }); });
  });
  return { miembros: miembros, relaciones: relaciones };
}

/**
 * Darme de baja de yori: borra la cuenta y sus datos personales en todo yori, también de los Mi Familia
 * de otras personas. En sorteos ya hechos queda solo el nombre, para no cambiar regalos. No sale de
 * ningún sorteo por separado ni avisa a nadie.
 */
function darseDeBaja_(pedido) {
  return conCandado_(function () {
    if (pedido.confirmar !== true) throw aviso_('Falta confirmar la baja.');
    var mail = mailDeCuenta_(pedido);
    if (!enSupabase_()) throw aviso_('Todavía no se puede desde acá.');
    llamar_('select yori.dar_de_baja(?)::text', [mail]);
    return {};
  });
}

/* ---------- Supabase (schema yori) ----------
 * Se usa cuando la propiedad ALMACEN es "supabase". Apps Script entra como yori_app, que
 * solo puede ejecutar las funciones de yori. Los datos van y vienen con la misma forma. */

/** Supabase es el almacenamiento desde la versión 8. Con ALMACEN = "planilla" se vuelve a la planilla. */
function enSupabase_() {
  return PropertiesService.getScriptProperties().getProperty('ALMACEN') !== 'planilla';
}

var conexion_ = null;

function llamar_(sql, valores) {
  if (!conexion_) {
    var p = PropertiesService.getScriptProperties();
    conexion_ = Jdbc.getConnection(p.getProperty('SUPABASE_URL'), p.getProperty('SUPABASE_USUARIO'), p.getProperty('SUPABASE_CLAVE'));
  }
  var consulta = conexion_.prepareStatement(sql);
  try {
    (valores || []).forEach(function (v, i) {
      if (typeof v === 'number') consulta.setInt(i + 1, v); else consulta.setString(i + 1, v);
    });
    var filas = [];
    var r = consulta.executeQuery();
    while (r.next()) filas.push(r.getString(1));
    r.close();
    return filas;
  } catch (error) {
    var texto = String(error.message || error);
    var avisos = [
      ['conflicto', 'Otra persona guardó cambios recién. Recargá y probá de nuevo.'],
      ['mail sin vincular', 'Ese mail tiene que confirmarse con un código.'],
      ['organiza un evento', 'Primero eliminá los eventos que organizás.'],
      ['es responsable de un menor', 'Sos responsable de un menor en un evento vigente. Pedile a quien organiza que lo pase a otro adulto.'],
      ['unico a cargo', 'Sos el único adulto a cargo de un menor en un sorteo vigente. Primero sumá a otro adulto a cargo o sacalo del sorteo.'],
      ['sin identidad', 'Esta persona todavía no entró a yori.'],
      ['participantes_evento_id_persona_id_key', 'Ese mail ya es de otra persona de este sorteo.']
    ].filter(function (x) { return texto.indexOf(x[0]) !== -1; })[0];
    if (avisos) { var e = aviso_(avisos[1]); e.detalle = (texto.match(/Key \([^)]*\)=\([^)]*\)/) || [''])[0]; throw e; }
    throw error;
  } finally {
    consulta.close();
  }
}

/** Las asignaciones viajan como objeto; en el código siguen guardadas como antes. */
function desdeBase_(texto) {
  var s = JSON.parse(texto);
  s.parejas = s.asignaciones ? ocultar_(s.asignaciones) : '';
  delete s.asignaciones;
  return s;
}

function haciaBase_(s) {
  var copia = JSON.parse(JSON.stringify(s));
  copia.asignaciones = s.parejas ? mostrar_(s.parejas) : null;
  delete copia.parejas;
  delete copia.version;
  return JSON.stringify(copia);
}

function delMail_(mail) {
  return llamar_('select yori.abrir_por_mail(?)::text', [mail]).map(desdeBase_);
}

function abrir_(id) {
  if (enSupabase_()) {
    var texto = llamar_('select yori.abrir(?)::text', [String(id || '')])[0] || traerDePlanilla_(String(id || ''));
    if (!texto) throw sinAcceso_('Este sorteo no existe o ya se borró.');
    return desdeBase_(texto);
  }
  var hoja = hoja_();
  var fila = buscarFila_(hoja, String(id || ''));
  if (!fila) throw sinAcceso_('Este sorteo no existe o ya se borró.');
  return JSON.parse(hoja.getRange(fila, 3).getValue());
}

/** Pase a Supabase sin pasos manuales: un sorteo que solo está en la planilla se copia tal cual la primera vez que se abre. La planilla no se toca. */
function traerDePlanilla_(id) {
  var hoja = hoja_();
  var fila = id && buscarFila_(hoja, id);
  if (!fila) return null;
  var s = JSON.parse(hoja.getRange(fila, 3).getValue());
  delete s.version;
  try {
    llamar_('select yori.guardar(?::jsonb, ?)::text', [haciaBase_(s), 0]);
  } catch (error) {
    if (String(error.message).indexOf('Otra persona') === -1) throw error; // otro pedido lo copió recién
  }
  return llamar_('select yori.abrir(?)::text', [id])[0];
}

function todos_() {
  var hoja = hoja_();
  var ultima = hoja.getLastRow();
  if (ultima < 2) return [];
  return hoja.getRange(2, 3, ultima - 1, 1).getValues().map(function (f) { return JSON.parse(f[0]); });
}

function guardar_(s) {
  var datos = JSON.stringify(s);
  if (datos.length > MAX_DATOS) throw aviso_('El sorteo tiene demasiados datos. Acortá las listas de deseos.');
  if (enSupabase_()) {
    s.version = Number(llamar_('select yori.guardar(?::jsonb, ?)::text', [haciaBase_(s), s.version || 0])[0]);
    return;
  }
  var hoja = hoja_();
  var fila = buscarFila_(hoja, s.id) || hoja.getLastRow() + 1;
  if (fila > hoja.getMaxRows()) hoja.insertRowAfter(hoja.getMaxRows());
  hoja.getRange(fila, 1, 1, 3).setValues([[s.id, sumarDias_(s.evento.fecha, DIAS_HASTA_BORRAR), datos]]);
  SpreadsheetApp.flush();
}

function borrarVencidos() {
  conCandado_(function () {
    if (enSupabase_()) {
      llamar_('select yori.borrar_vencidos()::text');
      return;
    }
    var hoja = hoja_();
    var hoy = hoy_();
    for (var fila = hoja.getLastRow(); fila >= 2; fila--) {
      if (String(hoja.getRange(fila, 2).getValue()) < hoy) hoja.deleteRow(fila);
    }
  });
}

function conCandado_(tarea) {
  var candado = LockService.getScriptLock();
  if (!candado.tryLock(20000)) throw aviso_('Hay muchas personas usando la app. Probá de nuevo en unos segundos.');
  try {
    return tarea();
  } finally {
    candado.releaseLock();
  }
}

/* ---------- Pasaje de la planilla a Supabase ----------
 * Se ejecutan a mano, desde el editor, en este orden. Ninguna borra la planilla. */

/** Primer paso: autoriza la conexión externa y comprueba usuario y clave. Solo lee; no cambia nada. */
function probarSupabase() {
  llamar_('select yori.abrir(?)::text', ['prueba-de-conexion']);
  console.log('Conexión con Supabase correcta.');
}

/** Copia a Supabase los sorteos que falten y comprueba cada uno. No cambia lo que usa la app. */
function migrarASupabase() {
  var anterior = PropertiesService.getScriptProperties().getProperty('ALMACEN');
  PropertiesService.getScriptProperties().setProperty('ALMACEN', 'supabase');
  var informe = { copiados: 0, yaEstaban: 0, iguales: 0, distintos: [], errores: [] };
  try {
    conCandado_(function () {
      todos_().forEach(function (s) {
        try {
          if (llamar_('select yori.abrir(?)::text', [s.id])[0]) informe.yaEstaban++;
          else { delete s.version; guardar_(JSON.parse(JSON.stringify(s))); informe.copiados++; }
          var campos = diferencias_(normalizar_(s), normalizar_(abrir_(s.id)));
          if (campos.length) informe.distintos.push(s.id + ': ' + campos.join(', ')); else informe.iguales++;
        } catch (error) {
          informe.errores.push(s.id + ': ' + (error.message || error) + (error.detalle ? ' ' + error.detalle : ''));
        }
      });
    });
  } finally {
    PropertiesService.getScriptProperties().setProperty('ALMACEN', anterior || 'planilla');
  }
  console.log(JSON.stringify(informe)); // solo IDs y nombres de campos: nunca datos
  return informe;
}

/** Pasa la app a Supabase. Si algo no coincide, no cambia nada. */
function usarSupabase() {
  var informe = migrarASupabase();
  if (informe.distintos.length || informe.errores.length) throw new Error('No se cambió: revisá el informe.');
  PropertiesService.getScriptProperties().setProperty('ALMACEN', 'supabase');
}

/** Vuelve a la planilla con lo último guardado en Supabase. Los eventos creados después del cambio no vuelven. */
function volverAPlanilla() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('ALMACEN', 'supabase');
  props.setProperty('ALMACEN', 'planilla');
  var ids = todos_().map(function (s) { return s.id; });
  props.setProperty('ALMACEN', 'supabase');
  var lista = [];
  conCandado_(function () {
    ids.forEach(function (id) { var x = llamar_('select yori.abrir(?)::text', [id])[0]; if (x) lista.push(desdeBase_(x)); });
  });
  props.setProperty('ALMACEN', 'planilla');
  conCandado_(function () { lista.forEach(function (s) { delete s.version; guardar_(s); }); });
}

/** La misma lectura que usa la app, para comparar sin depender del formato guardado. */
function normalizar_(s) {
  var t = function (x) { return x || ''; };
  return {
    id: s.id, estado: s.estado, reglaFamilia: s.reglaFamilia === true, propuestas: s.propuestas === true, ingreso: s.ingreso === 'clave' ? 'clave' : 'mail',
    organizador: s.organizador, admin: s.admin, admins: s.admins || [], parejas: s.parejas ? mostrar_(s.parejas) : null,
    evento: { nombre: s.evento.nombre, fecha: s.evento.fecha, presupuesto: s.evento.presupuesto === null || s.evento.presupuesto === undefined ? null : Number(s.evento.presupuesto), mensaje: t(s.evento.mensaje), modalidad: s.evento.modalidad || 'A' },
    personas: s.personas.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, tipo: p.tipo, telefono: t(p.telefono), correo: t(p.correo), mail: t(p.mail), mailPropuesto: t(p.mailPropuesto),
        validada: t(p.validada), reinicio: t(p.reinicio), envio: t(p.envio), entro: !!p.entro, vio: !!p.vio, clave: t(p.clave), pareja: t(p.pareja), responsable: t(p.responsable),
        padres: p.padres || [], gestores: (p.gestores || []).slice().sort(), enlace: t(p.enlace), pin: t(p.pin), fallos: p.pin ? p.fallos || 0 : 0, sesiones: p.sesiones || [],
        deseos: typeof p.deseos === 'string' ? p.deseos : leerLista_(p.deseos)
      };
    }),
    exclusiones: s.exclusiones, descartadas: s.descartadas || [], especiales: s.especiales || [], enlacesFamilia: s.enlacesFamilia || []
  };
}

function diferencias_(a, b) {
  return Object.keys(a).filter(function (k) { return canonico_(a[k]) !== canonico_(b[k]); });
}

/** JSON con las claves ordenadas: la base no conserva el orden de las claves. */
function canonico_(x) {
  if (Array.isArray(x)) return '[' + x.map(canonico_).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ':' + canonico_(x[k]); }).join(',') + '}';
  return JSON.stringify(x === undefined ? null : x);
}
