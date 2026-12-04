'use strict';

/* ---------- Base ---------- */

const raiz = document.getElementById('app');
let turno = 0; // evita que una pantalla vieja pise a la nueva

/** Crea un elemento. Los números del texto van siempre con su tipografía. */
function h(etiqueta, atributos, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    if (hijo instanceof Node) el.append(hijo);
    else if (etiqueta === 'option' || etiqueta === 'textarea') el.append(String(hijo));
    else {
      for (const parte of String(hijo).split(/((?:\$ )?\d(?:[\d.,:/]*\d)?)/)) {
        if (!parte) continue;
        if (/^(\$ )?\d/.test(parte)) {
          const n = document.createElement('span');
          n.className = 'num';
          n.textContent = parte;
          el.append(n);
        } else el.append(parte);
      }
    }
  }
  return el;
}

/** Dibujos propios y fijos (marca.js, tema.js): nunca contenido cargado por personas. */
function dibujo(clase, svg) {
  const el = h('span', { class: clase });
  el.innerHTML = svg;
  return el;
}

/* ---------- Pantallas ---------- */

const imagen = (clase, src, estilo) => h('img', { class: clase, src, alt: '', style: estilo });
const icono = (nombre) => dibujo('icono', ICONOS[nombre]);
const marca = () => h('a', { class: 'marca', href: sesiones.length ? '#/inicio' : '#/' }, dibujo('', MARCA.simbolo), h('span', { class: 'marca-texto' }, MARCA.nombre));
const marcaNavidad = () => {
  const el = marca();
  if (NAVIDAD.decoracion) el.append(imagen('estrella', NAVIDAD.estrella), imagen('estrella', NAVIDAD.estrella));
  return el;
};
const firma = () => h('a', { class: 'firma-giwa', href: MARCA.web, target: '_blank', rel: 'noopener' }, MARCA.firma);
const pie = () => h('footer', { class: 'pie' }, firma());
const ilustracion = (ocasion, clase) => imagen(clase || 'ilustra', ocasionDe(ocasion).dibujo);
const copos = () => NAVIDAD.decoracion
  ? [[22, 8, 0, 14], [14, 24, 4, 18], [26, 41, 9, 16], [16, 58, 2, 20], [24, 76, 12, 14], [15, 91, 7, 17]]
    .map(([ancho, x, antes, dura]) => imagen('copo', NAVIDAD.copo, `width:${ancho}px;left:${x}%;animation-delay:-${antes}s;animation-duration:${dura}s`))
  : null;

function montar(...partes) {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  raiz.replaceChildren(...partes.flat(Infinity).filter(Boolean));
  window.scrollTo(0, 0);
}

/** Ficha centrada, con la identidad general. */
function mostrar(...hijos) {
  montar(h('header', { class: 'barra' }, marca()), h('main', { class: 'centro' }, h('div', { class: 'ficha vidrio entra' }, hijos)), pie());
}

/** Ficha centrada, con la ambientación de la experiencia. */
function mostrarNavidad(titulo, bajada, ...hijos) {
  montar(copos(), h('header', { class: 'barra' }, marcaNavidad()),
    h('main', { class: 'centro' },
      NAVIDAD.decoracion ? imagen('flota', NAVIDAD.regalo) : null,
      h('div', { class: 'ficha vidrio entra' }, h('div', {}, h('h1', {}, titulo), bajada ? h('p', { class: 'suave' }, bajada) : null), hijos)),
    pie());
}

const itemMenu = (nombre, texto, atributos) =>
  h(atributos.href ? 'a' : 'button', { class: 'item', 'aria-label': texto, ...(atributos.href ? {} : { type: 'button' }), ...atributos }, icono(nombre), h('span', {}, texto));

/** Ventana sobre la pantalla. Se cierra con la cruz o con Escape. */
function ventana(titulo, ...hijos) {
  const d = h('dialog', { class: 'ventana', 'aria-label': titulo },
    h('header', {}, h('h2', {}, titulo), h('button', { type: 'button', class: 'cruz', 'aria-label': 'Cerrar', onclick: () => d.close() }, icono('cerrar'))), hijos);
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

/** Opciones excluyentes: guarda el valor en un campo oculto del formulario. */
function segmento(nombre, opciones, valor, alCambiar) {
  const campoOculto = h('input', { type: 'hidden', name: nombre, value: valor });
  const botones = opciones.map(([v, texto, dib]) => h('button', {
    type: 'button', 'aria-pressed': String(v === valor), onclick: () => {
      campoOculto.value = v;
      botones.forEach((b, i) => b.setAttribute('aria-pressed', String(opciones[i][0] === v)));
      alCambiar(v);
    }
  }, dib ? icono(dib) : null, texto));
  return h('div', { class: 'seg', role: 'group' }, botones, campoOculto);
}

function llave(texto, activa, alCambiar) {
  const b = h('button', {
    type: 'button', class: 'llave', role: 'switch', 'aria-checked': String(activa), onclick: () => {
      activa = !activa;
      b.setAttribute('aria-checked', String(activa));
      alCambiar(activa, b);
    }
  }, h('i'), h('span', {}, texto));
  return b;
}

function rafaga() {
  if (!NAVIDAD.decoracion) return null;
  return h('div', { class: 'rafaga' }, Array.from({ length: 12 }, (_, i) =>
    imagen('', NAVIDAD.estrella, `--x:${Math.round(Math.cos(i * Math.PI / 6) * (120 + i % 3 * 30))}px;--y:${Math.round(Math.sin(i * Math.PI / 6) * (90 + i % 2 * 30))}px`)));
}

/** Destellos y copos que caen una sola vez, al sortear. */
function festejo() {
  if (!NAVIDAD.decoracion) return;
  const el = h('div', { class: 'festejo' }, Array.from({ length: 28 }, (_, i) =>
    imagen('', i % 3 ? NAVIDAD.estrella : NAVIDAD.copo, `left:${(i * 37) % 100}%;width:${12 + i % 4 * 5}px;animation-delay:${(i % 7) / 6}s`)));
  document.body.append(el);
  setTimeout(() => el.remove(), 4200);
}

async function pedir(accion, datos) {
  let respuesta;
  try {
    // text/plain evita la consulta previa de CORS, que Apps Script no responde.
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, ...datos })
    });
    respuesta = await r.json();
  } catch {
    throw new Error('No se pudo conectar. Revisá tu conexión y probá de nuevo.');
  }
  if (!respuesta.ok) {
    const error = new Error(respuesta.error);
    error.sinAcceso = respuesta.sinAcceso;
    throw error;
  }
  return respuesta.datos;
}

/** Zona de avisos de un formulario o sección. */
function zonaAviso() {
  const el = h('p', { class: 'chico', role: 'status', hidden: true });
  el.decir = (texto, clase) => {
    el.className = 'chico ' + (clase || '');
    el.textContent = texto || '';
    el.hidden = !texto;
  };
  return el;
}

/** Ejecuta una acción con el botón bloqueado y muestra el error si falla. */
async function ejecutar(boton, aviso, tarea) {
  if (boton.disabled) return;
  boton.disabled = true;
  aviso.decir('');
  try {
    await tarea();
  } catch (error) {
    aviso.decir(error.message, 'rojo');
  } finally {
    boton.disabled = false;
  }
}

function formulario(aviso, alEnviar, ...hijos) {
  const form = h('form', {
    novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      ejecutar(form.querySelector('button[type=submit]'), aviso, () => alEnviar(Object.fromEntries(new FormData(form))));
    }
  }, ...hijos);
  return form;
}

const campo = (texto, control) => h('label', { class: 'campo' }, texto, control);
const enviar = (texto) => h('button', { type: 'submit', class: 'boton' }, texto);
const enlace = (texto, alTocar) => h('button', { type: 'button', class: 'enlace', onclick: alTocar }, texto);
const opcion = (atributos, ...texto) => h('label', { class: 'opcion' }, h('input', atributos), h('span', {}, ...texto));
const selector = (atributos, opciones, elegido) =>
  h('select', atributos, opciones.map(([v, t]) => h('option', { value: v, selected: v === elegido }, t)));

const fechaCorta = (f) => f.slice(0, 10).split('-').reverse().join('/');
const importe = (n) => '$ ' + new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const fechaDe = (f) => new Date(f + 'T12:00:00');
const parteFecha = (f, opciones) => new Intl.DateTimeFormat('es-AR', opciones).format(fechaDe(f));
const linkGrupo = (id) => location.href.split('#')[0] + '#/g/' + id;

/* ---------- Accesos recordados en este dispositivo ---------- */

let sesiones = [];
try { sesiones = JSON.parse(localStorage.getItem('amigo-invisible') || '[]'); } catch { /* sin memoria */ }

function recordar(sesion) {
  sesiones = sesiones.filter((s) => !(s.id === sesion.id && s.persona === sesion.persona)).concat(sesion);
  guardarSesiones();
}
function olvidar(id, persona) {
  sesiones = sesiones.filter((s) => !(s.id === id && s.persona === persona));
  guardarSesiones();
}
function guardarSesiones() {
  try { localStorage.setItem('amigo-invisible', JSON.stringify(sesiones)); } catch { /* sin memoria */ }
}

/* ---------- Rutas ---------- */

function ir(ruta) {
  if (location.hash === ruta) navegar();
  else location.hash = ruta;
}

async function navegar() {
  const mio = ++turno;
  const vigente = () => mio === turno;
  const [, ruta, id, extra, otro] = location.hash.split('/');
  try {
    if (ruta === 'a') await pantallaAdmin(id, extra, vigente, otro);
    else if (ruta === 'g') await pantallaGrupo(id, extra, vigente);
    else if (ruta === 's') await abrirLink(id, extra, vigente);
    else if (ruta === 'c') await pantallaLinkPersonal(id, extra, otro, vigente);
    else if (ruta === 'm') await pantallaRegalo(id, extra, vigente, otro);
    else if (ruta === 'f') await pantallaFamilia(id, extra, vigente);
    else if (ruta === 'e') await abrirMisEventos(id, vigente);
    else if (ruta === 'entrar') pantallaIngreso();
    else if (ruta === 'inicio') await pantallaInicio(vigente);
    else if (ruta === 'administro' || ruta === 'participo') await pantallaSorteos(ruta, vigente);
    else if (ruta === 'familia') await pantallaMiFamilia(vigente);
    else if (ruta === 'perfil') pantallaPerfil();
    else if (ruta === 'crear') pantallaCrear(id);
    // Rutas anteriores: siguen funcionando.
    else if (ruta === 'modos' || ruta === 'reglas') { history.replaceState(null, '', '#/crear'); pantallaCrear(); }
    else if (conSesion()) { history.replaceState(null, '', '#/inicio'); await pantallaInicio(vigente); }
    else pantallaPortada();
  } catch (error) {
    if (!vigente()) return;
    mostrar(
      h('h1', {}, 'No pudimos entrar'),
      h('p', {}, error.message),
      error.sinAcceso
        ? h('p', { class: 'suave' }, 'Si entrabas con el link de tu mail, pedí uno nuevo con tu mail.')
        : h('button', { type: 'button', class: 'boton', onclick: navegar }, 'Reintentar'),
      error.sinAcceso ? h('a', { class: 'boton', href: '#/entrar' }, 'Entrar con mi mail') : null
    );
  }
}
window.addEventListener('hashchange', navegar);

function cargando() { mostrar(h('p', { class: 'suave' }, 'Cargando…')); }

/* ---------- Cuenta en este dispositivo ---------- */

// Mismo acceso de siempre: mail y contraseña, o el link por mail. Acá solo se recuerda el mail escrito.
let cuenta = {};
try { cuenta = JSON.parse(localStorage.getItem('yori-cuenta') || '{}'); } catch { /* sin memoria */ }
function guardarCuenta(datos) {
  cuenta = { ...cuenta, ...datos };
  try { localStorage.setItem('yori-cuenta', JSON.stringify(cuenta)); } catch { /* sin memoria */ }
}
const conSesion = () => sesiones.length > 0;

/** Nombre de quien entró: el de quien organiza o el que más se repite en sus accesos. */
function miNombre() {
  const admin = sesiones.find((s) => s.admin && s.nombre);
  if (admin) return admin.nombre;
  const veces = {};
  sesiones.filter((s) => !s.admin && !s.familia && s.nombre).forEach((s) => { veces[s.nombre] = (veces[s.nombre] || 0) + 1; });
  return Object.keys(veces).sort((a, b) => veces[b] - veces[a])[0] || '';
}

function cerrarSesion() {
  if (!confirm('¿Cerrar sesión en este dispositivo? Para volver, entrá con tu mail.')) return;
  sesiones = [];
  guardarSesiones();
  cuenta = {};
  try { localStorage.removeItem('yori-cuenta'); } catch { /* sin memoria */ }
  ir('#/');
}

/* ---------- Marco global ---------- */

const DESTINOS = [['inicio', 'Inicio', 'inicio'], ['crear', 'Crear sorteo', 'mas'], ['administro', 'Administro', 'evento'],
  ['participo', 'Participo', 'destello'], ['familia', 'Mi Familia', 'familias'], ['perfil', 'Mi Perfil', 'persona']];

/** Menú global fijo y contenido. Las secciones de un sorteo van dentro del contenido, nunca en el menú. */
function marcoGlobal(actual, contenido, clase) {
  const nombre = miNombre();
  montar(h('div', { class: 'marco vidrio entra' },
    h('aside', { class: 'lado' }, marca(),
      h('nav', { class: 'global', 'aria-label': 'Principal' }, DESTINOS.map(([c, texto, dib]) =>
        itemMenu(dib, texto, { href: '#/' + c, class: 'item item-' + c, 'aria-current': actual === c ? 'page' : null }))),
      h('div', { class: 'quien' },
        h('a', { class: 'yo', href: '#/perfil', 'aria-label': 'Mi Perfil' }, h('span', { class: 'inicial' }, (nombre || '·').charAt(0).toUpperCase()), h('span', { class: 'yo-nombre' }, nombre || 'Mi cuenta')),
        enlace('Cerrar sesión', cerrarSesion)),
      h('p', { class: 'firma' }, firma())),
    h('div', { class: 'cont ' + (clase || ''), role: 'main' }, contenido)));
}

const hoyTexto = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const pasado = (e) => !!e.fecha && e.fecha.slice(0, 10) < hoyTexto();
const nombreModo = (ocasion) => ocasion ? ocasionDe(ocasion).nombre : '';

/** Estado visible: Finalizado (por fecha), Sin sortear o Sorteado. */
function estadoDe(e) {
  if (pasado(e)) return ['Finalizado', 'suave'];
  return { abierto: ['Sin sortear', 'ambar'], sorteado: ['Sorteado', 'verde'] }[e.estado] || null;
}
const lineaEvento = (e) => [[nombreModo(e.ocasion), e.fecha ? fechaCorta(e.fecha) : ''].filter(Boolean).join(' · '),
  estadoDe(e) ? [' · ', h('span', { class: estadoDe(e)[1] }, estadoDe(e)[0])] : null];

/** Encabezado de un sorteo: nombre, modo, fecha y estado; volver y, si hay dos roles, el otro. */
function cabeceraSorteo(id, volverA, datos, otroRol) {
  const linea = h('p', { class: 'suave' }, lineaEvento(datos));
  // Si este dispositivo todavía no conoce el modo, lo pide a la lectura pública del sorteo.
  if (!datos.ocasion) pedir('grupo', { id }).then((g) => { datos.ocasion = g.ocasion; linea.replaceChildren(...lineaEvento(datos)); }, () => {});
  return h('header', { class: 'sorteo-cab' },
    h('a', { class: 'volver chico', href: '#/' + volverA }, icono('volver'), volverA === 'administro' ? 'Administro' : 'Participo'),
    h('div', { class: 'cab' }, h('div', {}, h('h1', {}, datos.nombre), linea),
      otroRol ? h('a', { class: 'segundo', href: otroRol[1] }, otroRol[0]) : null));
}

/* ---------- Mis sorteos ---------- */

/** Un evento por sorteo, con todos los roles de este dispositivo. Próximos primero, después los pasados. */
function misEventos() {
  return [...new Set(sesiones.map((s) => s.id))].map((id) => {
    const suyas = sesiones.filter((s) => s.id === id);
    const datos = {};
    for (const s of suyas) for (const k of ['encuentro', 'fecha', 'ocasion', 'estado']) if (s[k] && (!datos[k] || s.admin)) datos[k] = s[k];
    return { id, ...datos, admin: suyas.find((s) => s.admin), familia: suyas.find((s) => s.familia), propias: suyas.filter((s) => !s.admin && !s.familia) };
  }).sort((a, b) => (pasado(a) - pasado(b)) || (pasado(a) ? (b.fecha || '').localeCompare(a.fecha || '') : (a.fecha || '9').localeCompare(b.fecha || '9')));
}

/** Trae del servidor qué sorteos siguen, su modo y su estado. Solo lecturas que ya existen. */
async function actualizarEventos() {
  const ids = [...new Set(sesiones.map((s) => s.id))];
  if (!ids.length) return {};
  const vivos = await pedir('existen', { ids }).then((r) => r.ids, () => ids);
  sesiones = sesiones.filter((s) => vivos.includes(s.id));
  const cambios = {};
  const sumar = (id, datos) => { cambios[id] = { ...cambios[id], ...datos }; };
  const propias = sesiones.filter((s) => !s.admin && !s.familia).slice(0, 10);
  let sinLeer = {};
  await Promise.all([
    ...sesiones.filter((s) => s.admin).map((s) => pedir('admin', { id: s.id, token: s.token }).then((a) => {
      sumar(s.id, { encuentro: a.evento.nombre, fecha: a.evento.fecha, ocasion: a.evento.ocasion || 'navidad', estado: a.estado });
      s.nombre = a.organizador;
    }, () => {})),
    propias.length ? pedir('sinLeer', { sesiones: propias.map(({ id, token }) => ({ id, token })) }).then((r) => { sinLeer = r.cuentas; }, () => { sinLeer = null; }) : null
  ]);
  // Mensajes solo responde por sorteos ya hechos: así se sabe el estado de los sorteos en los que participo.
  if (sinLeer) for (const s of propias) if (!cambios[s.id]?.estado) sumar(s.id, { estado: `${s.id}:${s.persona}` in sinLeer ? 'sorteado' : 'abierto' });
  const sinModo = vivos.filter((id) => !cambios[id]?.ocasion && !sesiones.some((s) => s.id === id && s.ocasion));
  await Promise.all(sinModo.map((id) => pedir('grupo', { id }).then((g) => sumar(id, { ocasion: g.ocasion }), () => {})));
  sesiones = sesiones.map((s) => cambios[s.id] ? { ...s, ...cambios[s.id] } : s);
  guardarSesiones();
  return sinLeer || {};
}

function tarjetaEvento(e, i, sinLeer) {
  const n = (p) => sinLeer[`${e.id}:${p.persona}`];
  return h('div', { class: 'evento tarjeta entra', style: `animation-delay:${i * 0.05}s` },
    ilustracion(e.ocasion),
    h('div', { class: 'evento-datos' },
      h('h3', {}, e.encuentro || 'Sorteo'),
      h('p', { class: 'suave chico' }, lineaEvento(e)),
      h('div', { class: 'acciones', style: 'gap: 0 18px' },
        e.admin ? h('a', { class: 'enlace', href: `#/a/${e.id}/${e.admin.token}` }, 'Administrar') : null,
        e.propias.map((p) => h('a', { class: 'enlace', href: `#/m/${e.id}/${p.persona}` }, e.propias.length > 1 ? 'Mi regalo · ' + p.nombre : 'Mi regalo',
          n(p) ? h('span', { class: 'contador num', title: 'Mensajes sin leer' }, String(n(p))) : null)),
        e.familia ? h('a', { class: 'enlace', href: `#/f/${e.id}/${e.familia.token}` }, 'Familia') : null)));
}

const botonCrear = () => h('a', { class: 'boton', href: '#/crear' }, icono('mas'), 'Crear sorteo');
const titulo = (texto, bajada, accion) => h('div', { class: 'cab entra' }, h('div', {}, h('h1', {}, texto), bajada ? h('p', { class: 'suave' }, bajada) : null), accion || null);

/** Inicio: próximos eventos y pendientes. */
async function pantallaInicio(vigente) {
  if (!conSesion()) return ir('#/entrar');
  const zona = h('div', { class: 'columna' });
  let sinLeer = {};
  const pintar = () => {
    const eventos = misEventos();
    const proximos = eventos.filter((e) => !pasado(e)).slice(0, 3);
    const fila = (href, texto, detalle, clase) => h('a', { class: 'fila', href }, h('span', {}, texto), h('span', { class: clase || '' }, detalle, icono('seguir')));
    const pendientes = [
      ...eventos.filter((e) => e.admin && e.estado === 'abierto' && !pasado(e)).map((e) => fila(`#/a/${e.id}/${e.admin.token}`, e.encuentro, 'Falta sortear', 'ambar')),
      ...eventos.flatMap((e) => e.propias.filter((p) => sinLeer[`${e.id}:${p.persona}`]).map((p) =>
        fila(`#/m/${e.id}/${p.persona}/mensajes`, e.encuentro, `${sinLeer[`${e.id}:${p.persona}`]} sin leer`)))];
    zona.replaceChildren(
      h('h2', { class: 'seccion' }, 'Próximos eventos'),
      proximos.length ? h('div', { class: 'eventos' }, proximos.map((e, i) => tarjetaEvento(e, i, sinLeer))) : h('p', { class: 'suave' }, 'No tenés eventos próximos.'),
      ...(pendientes.length ? [h('h2', { class: 'seccion' }, 'Pendientes'), h('div', {}, pendientes)] : []));
  };
  pintar();
  marcoGlobal('inicio', h('div', {}, titulo(miNombre() ? 'Hola, ' + miNombre() : 'Hola', 'Tus próximos eventos y lo que tenés pendiente.', botonCrear()), zona));
  const antes = JSON.stringify(misEventos());
  sinLeer = await actualizarEventos();
  // Solo se vuelve a dibujar si el servidor trajo algo nuevo.
  if (vigente() && (antes !== JSON.stringify(misEventos()) || Object.values(sinLeer).some(Boolean))) pintar();
}

/** Administro o Participo: cada sorteo una sola vez. Si administro y participo, va en Administro con las dos entradas. */
async function pantallaSorteos(rol, vigente) {
  if (!conSesion()) return ir('#/entrar');
  const administro = rol === 'administro';
  const zona = h('div', { class: 'columna' });
  let sinLeer = {};
  const pintar = () => {
    const lista = misEventos().filter((e) => administro ? e.admin : !e.admin);
    zona.replaceChildren(lista.length ? h('div', { class: 'eventos' }, lista.map((e, i) => tarjetaEvento(e, i, sinLeer)))
      : h('p', { class: 'suave' }, administro ? 'Todavía no organizaste sorteos.' : 'Todavía no participás en sorteos de otras personas.'));
  };
  pintar();
  marcoGlobal(rol, h('div', {},
    titulo(administro ? 'Sorteos que administro' : 'Sorteos en los que participo',
      administro ? 'Los que organizaste. Si también participás, entrás a tu regalo desde la misma tarjeta.' : 'Los sorteos a los que te invitaron.',
      administro ? botonCrear() : null), zona));
  const antes = JSON.stringify(misEventos());
  sinLeer = await actualizarEventos();
  // Solo se vuelve a dibujar si el servidor trajo algo nuevo.
  if (vigente() && (antes !== JSON.stringify(misEventos()) || Object.values(sinLeer).some(Boolean))) pintar();
}

/**
 * Mi Familia: la familia permanente de la cuenta, para usar en sorteos nuevos. No cambia los sorteos
 * existentes. Se entra con un acceso propio ya guardado: el de quien organiza o el de quien participa.
 */
/** Un acceso propio guardado en el dispositivo prueba la cuenta: el de quien organiza o el de quien participa. */
function accesoDeCuenta() {
  const x = sesiones.find((s) => s.admin) || sesiones.find((s) => !s.admin && !s.familia);
  return { id: x.id, persona: x.persona, token: x.token };
}

async function pantallaMiFamilia(vigente) {
  if (!conSesion()) return ir('#/entrar');
  const llave_ = accesoDeCuenta();
  const zona = h('div', { class: 'grupo' }, h('p', { class: 'suave' }, 'Cargando…'));
  marcoGlobal('familia', h('div', {},
    titulo('Mi Familia', 'Queda guardada en tu cuenta para usarla en sorteos nuevos.', h('button', { type: 'button', class: 'boton', onclick: () => editar() }, icono('mas'), 'Sumar persona')),
    zona));
  let personas = [];
  const adultos = () => personas.filter((p) => p.tipo === 'adulto');
  const nombreDe = (id) => personas.find((p) => p.id === id)?.nombre || '';

  /** Grupos por pareja, madre o padre y quien está a cargo. */
  function grupos() {
    const de = new Map(personas.map((p) => [p.id, p.id]));
    const raiz = (x) => { while (de.get(x) !== x) x = de.get(x); return x; };
    for (const p of personas) for (const otro of [p.pareja, ...p.padres, ...p.acargo]) if (otro && de.has(otro)) de.set(raiz(p.id), raiz(otro));
    const g = new Map();
    for (const p of personas) { const r = raiz(p.id); if (!g.has(r)) g.set(r, []); g.get(r).push(p); }
    return [...g.values()].map((lista) => {
      const mayores = [];
      for (const p of lista.filter((x) => x.tipo === 'adulto')) if (!mayores.includes(p)) mayores.push(p, ...lista.filter((x) => x.id === p.pareja && !mayores.includes(x)));
      return { mayores, hijos: lista.filter((x) => x.tipo === 'nino') };
    }).filter((x) => x.mayores.length);
  }

  function pintar() {
    const n = adultos().length, m = personas.length - n;
    const per = (p, clase) => h('button', { type: 'button', class: 'per ' + clase, onclick: () => editar(p) }, p.nombre);
    zona.replaceChildren(...(personas.length ? [
      h('p', { class: 'suave' }, h('span', { class: 'num' }, String(n)), n === 1 ? ' adulto y ' : ' adultos y ', h('span', { class: 'num' }, String(m)), m === 1 ? ' niño' : ' niños'),
      h('div', { class: 'arboles' }, grupos().map(({ mayores, hijos }) => h('div', { class: 'arbol' },
        h('div', { class: 'par' + (mayores.length === 1 ? ' solo' : '') }, mayores.map((p, i) => [
          i ? h('span', { class: 'lazo' + (p.pareja === mayores[i - 1].id ? '' : ' suelto') }, p.pareja === mayores[i - 1].id ? icono('corazon') : null) : null,
          per(p, 'adulto')])),
        h('div', { class: 'hijos' },
          hijos.map((p) => h('div', { class: 'rama' }, per(p, ''))),
          h('div', { class: 'rama' }, h('button', { type: 'button', class: 'per mas', 'aria-label': 'Sumar hijo', onclick: () => editar({ tipo: 'nino', acargo: mayores.slice(0, 2).map((x) => x.id), padres: mayores.slice(0, 2).map((x) => x.id) }) }, '+'))))))]
      : [h('p', { class: 'suave' }, 'Todavía no cargaste tu familia. Sumá a las personas una vez y usala en cada sorteo nuevo.')]));
  }

  async function guardar(nuevas) {
    personas = (await pedir('guardarMiFamilia', { ...llave_, personas: nuevas })).personas;
    pintar();
  }

  /** Sumar o editar a una persona. Los cambios se guardan en la cuenta, no en los sorteos. */
  function editar(p = {}) {
    const aviso = zonaAviso();
    const otros = adultos().filter((x) => x.id !== p.id);
    const opciones = (lista) => lista.map((x) => [x.id, x.nombre]);
    const libres = otros.filter((x) => !x.pareja || x.pareja === p.id);
    const deAdulto = h('div', { class: 'plegado' }, campo('Pareja', selector({ name: 'pareja' }, [['', 'Sin pareja'], ...opciones(libres)], p.pareja || '')));
    const deMenor = h('div', { class: 'plegado' }, otros.length ? [
      campo('A cargo de', selector({ name: 'acargo0' }, [['', 'Elegir'], ...opciones(otros)], (p.acargo || [])[0] || '')),
      campo('Otro adulto a cargo (opcional)', selector({ name: 'acargo1' }, [['', 'Nadie más'], ...opciones(otros)], (p.acargo || [])[1] || '')),
      h('div', { class: 'dos' }, [0, 1].map((i) => campo('Madre / Padre', selector({ name: 'padre' + i }, [['', 'Sin indicar'], ...opciones(otros)], (p.padres || [])[i] || ''))))]
      : h('p', { class: 'ambar chico' }, 'Primero sumá al adulto que va a estar a cargo.'));
    const acomodar = (tipo) => { deAdulto.hidden = tipo === 'nino'; deMenor.hidden = tipo !== 'nino'; };
    acomodar(p.tipo || 'adulto');
    const nombre = h('input', { name: 'nombre', maxlength: 40, autocomplete: 'off', value: p.nombre || '' });
    const d = ventana(p.id ? 'Editar a ' + p.nombre : 'Sumar persona', formulario(aviso, async (x) => {
      const id = p.id || 'n' + Date.now();
      const tipo = p.id ? p.tipo : x.tipo;
      const yo = tipo === 'adulto'
        ? { id, nombre: x.nombre, tipo, mail: x.mail, pareja: x.pareja || '', padres: [], acargo: [] }
        : { id, nombre: x.nombre, tipo, mail: x.mail, pareja: '', padres: [...new Set([x.padre0, x.padre1].filter(Boolean))], acargo: [...new Set([x.acargo0, x.acargo1].filter(Boolean))] };
      const nuevas = personas.filter((y) => y.id !== id).map((y) => {
        // La pareja es de a dos: quien la tenía con alguno de los dos la deja.
        if (tipo === 'adulto' && (y.pareja === id || (yo.pareja && y.pareja === yo.pareja))) return { ...y, pareja: y.id === yo.pareja ? id : '' };
        if (tipo === 'adulto' && y.id === yo.pareja) return { ...y, pareja: id };
        return y;
      });
      await guardar(p.id ? personas.map((y) => y.id === id ? yo : nuevas.find((z) => z.id === y.id)) : [...nuevas, yo]);
      d.close();
    },
      p.id ? null : segmento('tipo', [['adulto', 'Adulto'], ['nino', 'Menor']], p.tipo || 'adulto', acomodar),
      campo('Nombre', nombre),
      campo('Mail (opcional)', h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'off', value: p.mail || '' })),
      deAdulto, deMenor, aviso,
      h('div', { class: 'acciones' }, enviar(p.id ? 'Guardar' : 'Sumar'), p.id ? enlace('Quitar de mi familia', () => quitar(p, aviso, d)) : null)));
    nombre.focus();
  }

  function quitar(p, aviso, d) {
    const solos = personas.filter((x) => x.acargo.length === 1 && x.acargo[0] === p.id);
    if (solos.length) return aviso.decir(`Primero elegí a otro adulto a cargo de ${solos.map((x) => x.nombre).join(' y ')}.`, 'rojo');
    if (!confirm(`¿Quitar a ${p.nombre} de tu familia? Los sorteos no cambian.`)) return;
    const nuevas = personas.filter((x) => x.id !== p.id).map((x) => ({
      ...x, pareja: x.pareja === p.id ? '' : x.pareja, padres: x.padres.filter((y) => y !== p.id), acargo: x.acargo.filter((y) => y !== p.id)
    }));
    guardar(nuevas).then(() => d.close(), (error) => aviso.decir(error.message, 'rojo'));
  }

  try {
    personas = (await pedir('miFamilia', llave_)).personas;
  } catch (error) {
    if (vigente()) zona.replaceChildren(h('p', { class: 'rojo' }, error.message));
    return;
  }
  if (vigente()) pintar();
}

/** Mi Perfil: datos, acceso y las preferencias que dejaste en cada sorteo. */
function pantallaPerfil() {
  if (!conSesion()) return ir('#/entrar');
  const conRegalo = misEventos().filter((e) => e.propias.length);
  marcoGlobal('perfil', h('div', {},
    titulo('Mi Perfil', 'Tus datos y tu acceso.'),
    h('div', { class: 'grupo' }, h('h2', {}, 'Datos'),
      h('dl', {}, h('dt', {}, 'Nombre'), h('dd', {}, miNombre() || '—'), h('dt', {}, 'Mail'), h('dd', {}, cuenta.mail || 'Entraste con un link desde tu mail.'))),
    h('div', { class: 'grupo' }, h('h2', {}, 'Acceso'),
      h('p', { class: 'suave' }, 'Entrás con tu mail y la contraseña que creaste. Si no tenés, te mandamos un link a tu mail.'),
      h('p', { class: 'suave chico' }, 'La contraseña y Telegram se cambian dentro de cada sorteo, en Mi regalo.')),
    conRegalo.length ? h('div', { class: 'grupo' }, h('h2', {}, 'Mis preferencias en cada sorteo'),
      h('div', {}, conRegalo.flatMap((e) => e.propias.map((p) => h('a', { class: 'fila', href: `#/m/${e.id}/${p.persona}/preferencias` },
        h('span', {}, e.encuentro || 'Sorteo'), h('span', { class: 'suave' }, p.nombre, icono('seguir'))))))) : null,
    h('div', { class: 'acciones' }, h('button', { type: 'button', class: 'segundo', onclick: cerrarSesion }, 'Cerrar sesión'), enlace('Darme de baja de yori', darmeDeBaja))));
}

/** Baja global: borra la cuenta y sus datos en todo yori. No es lo mismo que salir de un sorteo. */
function darmeDeBaja() {
  const aviso = zonaAviso();
  const boton = h('button', { type: 'button', class: 'segundo rojo' }, 'Darme de baja');
  boton.onclick = () => ejecutar(boton, aviso, async () => {
    await pedir('darseDeBaja', { ...accesoDeCuenta(), confirmar: true });
    cerrarSesion();
  });
  ventana('Darme de baja de yori',
    h('p', {}, 'Se borran tu cuenta, tus mails, accesos y preferencias en todo yori, y dejás de figurar en el Mi Familia de otras personas.'),
    h('p', { class: 'suave' }, 'En los sorteos que ya se hicieron queda solo tu nombre, para no cambiar los regalos. No se puede deshacer.'),
    h('p', { class: 'suave chico' }, 'Si solo querés dejar un sorteo, usá Salir del sorteo dentro de ese sorteo.'),
    aviso, h('div', { class: 'acciones' }, boton));
}

/* ---------- Portada e ingreso ---------- */

const barraPublica = () => h('header', { class: 'barra' }, marca(), conSesion()
  ? h('a', { class: 'segundo', href: '#/inicio' }, 'Ir a mis sorteos')
  : h('a', { class: 'segundo', href: '#/entrar' }, 'Iniciar sesión'));

/** Portada pública: qué es yori, cómo funciona, sus modos, crear e iniciar sesión. */
function pantallaPortada() {
  montar(barraPublica(),
    h('main', { class: 'publica' },
      h('section', { class: 'heroe entra' },
        h('div', { class: 'portada' },
          h('p', { class: 'suave' }, MARCA.lema),
          h('h1', {}, 'Conecta momentos, crea encuentros.'),
          h('p', { class: 'suave' }, 'Organizá el sorteo de regalos de tu familia, tus amigos o tu equipo. yori sortea, avisa a cada uno y cuida el secreto.'),
          h('div', { class: 'acciones' }, h('a', { class: 'boton', href: '#/crear' }, icono('destello'), 'Crear sorteo'), h('a', { class: 'enlace', href: '#/entrar' }, 'Iniciar sesión'))),
        imagen('flor heroe-flor', 'img/flor.svg')),
      h('section', { class: 'columna entra e2' }, h('h2', { class: 'seccion' }, 'Cómo funciona'),
        h('ol', { class: 'pasos' }, ['Elegí el modo y creá tu sorteo.', 'Invitá a tu gente por mail o WhatsApp.', 'Sorteá: cada uno ve solo a quién le regala.'].map((t) => h('li', {}, t)))),
      h('section', { class: 'columna entra e3' }, h('h2', { class: 'seccion' }, 'Modos de juego'),
        h('div', { class: 'modos' }, Object.values(OCASIONES).map((o) => h('div', { class: 'modo tarjeta' }, imagen('ilustra', o.dibujo), h('h3', {}, o.nombre), h('p', { class: 'suave chico' }, o.descripcion)))))),
    pie());
}

/** Mismo acceso de siempre: mail y contraseña, o link por mail. */
function pantallaIngreso(motivo) {
  const aviso = zonaAviso();
  const zona = h('div', { class: 'grupo' }, formulario(aviso, async (d) => {
    const mail = String(d.mail || '').trim().toLowerCase();
    if (d.clave) {
      const r = await pedir('entrarConMail', { mail: d.mail, clave: d.clave });
      r.eventos.forEach(({ admin, ...s }) => recordar(admin ? { ...s, admin: true, persona: 'admin' } : s));
      guardarCuenta({ mail });
      return ir('#/inicio');
    }
    await pedir('acceder', { mail: d.mail });
    guardarCuenta({ mail });
    zona.replaceChildren(h('p', { class: 'entra' }, 'Listo. Si ese mail participa de un sorteo, te llega tu acceso.'), h('p', { class: 'suave chico' }, 'Si no lo ves, buscalo en correo no deseado.'));
  },
    campo('Tu mail', h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'email', placeholder: 'nombre@mail.com', value: cuenta.mail || '' })),
    campo('Tu contraseña', h('input', { name: 'clave', type: 'password', maxlength: 100, autocomplete: 'current-password' })),
    aviso, enviar('Entrar'),
    h('p', { class: 'suave chico' }, 'Si todavía no creaste tu contraseña, dejala vacía y te llega tu acceso por mail.')));
  montar(h('header', { class: 'barra' }, marca()),
    h('main', { class: 'centro' },
      h('div', { class: 'bienvenida entra' }, imagen('flor', 'img/flor.svg'), h('p', { class: 'suave' }, MARCA.lema), h('p', { class: 'chico suave significado' }, MARCA.significado)),
      h('div', { class: 'ficha vidrio entra e2' },
        h('h1', {}, 'Iniciar sesión'),
        motivo ? h('p', { class: 'ambar chico' }, motivo) : null,
        conSesion() ? h('a', { class: 'boton', href: '#/inicio', style: 'align-self: flex-start' }, 'Ir a mis sorteos') : null,
        conSesion() ? h('p', { class: 'suave chico' }, 'Ya entraste en este dispositivo. Para entrar con otro mail, completá abajo.') : null,
        zona,
        h('p', { class: 'suave chico' }, 'Si te invitaron, también entrás con el link de tu mail o del grupo.'),
        h('div', { class: 'raya' }, h('span', { class: 'suave' }, '¿Primera vez?'), h('a', { class: 'enlace', href: '#/crear/primera' }, 'Creá tu primer sorteo')))),
    pie());
}

/** Link "Ver mis eventos" del mail: deja abiertos en este dispositivo todos los eventos de ese mail. */
async function abrirMisEventos(token, vigente) {
  cargando();
  const r = await pedir('misEventos', { token });
  if (!vigente()) return;
  r.eventos.forEach(({ admin, ...s }) => recordar(admin ? { ...s, admin: true, persona: 'admin' } : s));
  history.replaceState(null, '', '#/inicio');
  await pantallaInicio(vigente);
}

function proximaFecha() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  return (new Date(`${anio}-${NAVIDAD.fecha}T23:59:59`) >= hoy ? anio : anio + 1) + '-' + NAVIDAD.fecha;
}

function enDosSemanas() {
  const d = new Date(Date.now() + 14 * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function avisoPrivacidad() {
  ventana('Aviso de privacidad',
    h('p', {}, 'Guardamos los nombres, teléfonos, mails, relaciones familiares y listas de deseos que se carguen, y los usamos únicamente para organizar estos sorteos. Los datos se guardan en Supabase y los mails se envían a través de Google.'),
    h('p', {}, 'Cada evento se elimina 30 días después de su fecha, con sus participantes, regalos y listas. Conservamos tus mails comprobados y los nombres de los menores que tuviste a cargo, para reconocerte en otros eventos.'),
    h('p', {}, 'Podés eliminar tus datos desde Mi regalo. Si el sorteo ya se hizo, en ese evento queda solo tu nombre hasta que se elimine. Las copias de seguridad pueden conservar los datos un tiempo más.'),
    h('p', {}, 'Quien organiza ve con qué mail entró cada persona y quién ya vio su regalo. En una emergencia, puede ver el sorteo completo. Quien administra la base puede acceder a los datos guardados.'),
    h('p', {}, 'Cargá solo a personas que estén de acuerdo. De los niños, alcanza con el nombre de pila. El mail de un menor es opcional.'));
}

/** Crear: 1) el modo, con sus reglas; 2) los datos, con nombre, monto y mensaje ya propuestos. Pide sesión, salvo el primer sorteo. */
function pantallaCrear(elegida) {
  const primera = elegida === 'primera';
  if (!conSesion() && !primera) return pantallaIngreso('Para crear un sorteo, iniciá sesión. Si es tu primera vez, creá tu primer sorteo desde acá abajo.');
  const claves = Object.keys(OCASIONES);
  const zonaDatos = h('div', { class: 'columna' });
  const tarjetas = claves.map((c) => {
    const o = OCASIONES[c];
    return h('button', { type: 'button', class: 'modo tarjeta', 'aria-pressed': 'false', onclick: () => elegir(c, true) },
      imagen('ilustra', o.dibujo), h('h3', {}, o.nombre), h('p', { class: 'suave chico' }, o.descripcion));
  });

  function elegir(c, mover) {
    tarjetas.forEach((b, i) => b.setAttribute('aria-pressed', String(claves[i] === c)));
    if (!primera) history.replaceState(null, '', '#/crear/' + c);
    zonaDatos.replaceChildren(...formularioCrear(c));
    if (mover) zonaDatos.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function formularioCrear(c) {
    const o = OCASIONES[c];
    const aviso = zonaAviso();
    const encuentro = h('input', { name: 'encuentro', maxlength: 60, autocomplete: 'off', value: o.evento });
    const fecha = h('input', { class: 'num', type: 'date', name: 'fecha', value: c === 'navidad' ? proximaFecha() : enDosSemanas() });
    const presupuesto = h('input', { class: 'num', name: 'presupuesto', type: 'number', min: 0, step: 500, inputmode: 'numeric', value: o.presupuesto });
    const mensaje = h('textarea', { name: 'mensaje', maxlength: 500, rows: 4 }, o.mensaje);
    const form = formulario(aviso, async (d) => {
      await pedir('crear', { ...d, ocasion: c, modalidad: 'B', acepta: d.acepta === 'on' });
      guardarCuenta({ mail: String(d.mail).trim().toLowerCase() });
      zonaDatos.replaceChildren(h('div', { class: 'tarjeta calido entra' }, h('h2', {}, 'Revisá tu mail'),
        h('p', {}, 'Te enviamos el acceso a ', d.mail.trim(), '. Abrilo para sumar a los participantes y sortear.'),
        h('p', { class: 'suave chico' }, 'Si no llega, buscalo en correo no deseado.')));
    },
      h('div', { class: 'dos' },
        campo('Tu nombre', h('input', { name: 'nombre', maxlength: 40, autocomplete: 'name', value: miNombre() })),
        campo('Tu mail', h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'email', value: cuenta.mail || '' }))),
      h('div', { class: 'dos' }, campo('Nombre del sorteo', encuentro), campo('Fecha', fecha)),
      campo('Monto sugerido por regalo', presupuesto),
      campo('Mensaje para los invitados', mensaje),
      h('div', { class: 'acciones', style: 'gap: 0 6px' }, opcion({ type: 'checkbox', name: 'acepta' }, 'Acepto el'), h('button', { type: 'button', class: 'enlace chico', onclick: avisoPrivacidad }, 'aviso de privacidad')),
      aviso,
      h('div', {}, enviar('Crear ' + o.evento)));
    return [
      h('h2', { class: 'seccion' }, '2. ' + o.nombre + ': reglas y datos'),
      h('ul', { class: 'reglas-robar' }, o.reglas.map((t) => h('li', {}, t))),
      h('p', { class: 'suave chico' }, 'El sorteo lo hace un algoritmo al azar. Nadie se regala a sí mismo. Después de crearlo, sumás a los participantes' + (c === 'navidad' ? ', las familias, exclusiones y regalos especiales.' : c === 'robar' ? ' y sorteás los turnos.' : ' y las exclusiones.')),
      form];
  }

  const contenido = h('div', {},
    titulo('Crear sorteo', primera ? 'Tu primer sorteo: te llega el acceso a tu mail.' : null),
    h('h2', { class: 'seccion' }, '1. Elegí el modo'),
    h('div', { class: 'modos' }, tarjetas),
    zonaDatos);
  if (conSesion()) marcoGlobal('crear', contenido);
  else montar(barraPublica(), h('main', { class: 'publica' }, contenido), pie());
  if (OCASIONES[elegida]) elegir(elegida, false);
}

/* ---------- Quien organiza ---------- */

const regalosEnTexto = (x) => [
  x.regalaA.length ? 'le regala a ' + x.regalaA.join(' y ') : '',
  x.especiales.length ? h('span', { class: 'violeta' }, (x.regalaA.length ? ' · ' : '') + 'Especial: ' + x.especiales.join(' y ')) : null];
const listaSorteo = (lista) => h('div', {}, lista.map((x) => h('div', { class: 'suma' }, h('span', {}, x.nombre), h('span', {}, regalosEnTexto(x)))));

async function pantallaAdmin(id, token, vigente, abrir) {
  cargando();
  let s = await pedir('admin', { id, token });
  if (!vigente()) return;
  const recordarme = () => recordar({ id, persona: 'admin', admin: true, token, nombre: s.organizador, encuentro: s.evento.nombre, fecha: s.evento.fecha, ocasion: s.evento.ocasion || 'navidad', estado: s.estado });
  recordarme();

  let cola = Promise.resolve(); // las acciones van de a una, en orden
  const pedirAdmin = (accion, datos) => {
    const turnoEnCola = cola.then(() => pedir(accion, { id, token, ...datos }));
    cola = turnoEnCola.catch(() => {});
    return turnoEnCola;
  };
  let eventoSinGuardar = '';
  const SECCIONES = [['resumen', 'Resumen', 'resumen'], ['participantes', 'Participantes', 'personas'], ['familias', 'Familias', 'familias'], ['exclusiones', 'Exclusiones', 'exclusiones'], ['especiales', 'Especiales', 'especiales'], ['evento', 'Configuración', 'evento']];
  const zonas = Object.fromEntries(SECCIONES.map(([z]) => [z, h('div', { class: 'zona' })]));
  const botones = {};
  function ver(cual) {
    for (const z in zonas) {
      zonas[z].hidden = z !== cual;
      if (z === cual) botones[z].setAttribute('aria-current', 'page'); else botones[z].removeAttribute('aria-current');
    }
    window.scrollTo(0, 0);
  }
  const abierto = () => s.estado === 'abierto';
  const nombreDe = (pid) => s.personas.find((p) => p.id === pid)?.nombre || '';
  const adultos = () => s.personas.filter((p) => p.tipo === 'adulto');
  // Un menor con regalo especial adicional (sin "también recibe del sorteo") queda fuera del sorteo: no regala.
  const cubierta = (p) => p.tipo === 'nino' && s.especiales.some((e) => e.a === p.id && e.modo === 'adicional' && !e.tambien)
    && !s.especiales.some((e) => e.a === p.id && e.modo === 'reemplaza');
  const robar = s.evento.ocasion === 'robar';
  const regala = (p) => robar || ((s.evento.modalidad === 'A' || p.tipo === 'adulto') && !cubierta(p));

  async function cambiar(accion, datos) {
    const antes = s.estado;
    s = await pedirAdmin(accion, datos);
    if (!vigente()) return;
    fallaMatriz = '';
    pintar(antes !== s.estado);
  }

  function pintar(todo) {
    pintarCabeza();
    if (todo) pintarEvento();
    pintarParticipantes();
    pintarFamilias();
    pintarExclusiones();
    pintarEspeciales();
    pintarResumen();
  }

  function pintarEvento() {
    const e = s.evento;
    const aviso = zonaAviso();
    const guardar = async () => {
      const d = Object.fromEntries(new FormData(form));
      try {
        aviso.decir('Guardando…', 'suave');
        s = await pedirAdmin('guardarEvento', d);
        eventoSinGuardar = '';
        if (s.evento.presupuesto !== null) form.presupuesto.value = s.evento.presupuesto.toFixed(2);
        aviso.decir('Guardado', 'verde');
        recordarme();
        pintar(false);
      } catch (error) {
        eventoSinGuardar = error.message;
        aviso.decir(error.message, 'rojo');
      }
    };
    const form = h('form', { style: 'max-width: 560px', onsubmit: (ev) => ev.preventDefault(), onchange: guardar },
      campo('Nombre del encuentro', h('input', { name: 'encuentro', maxlength: 60, autocomplete: 'off', value: e.nombre })),
      h('div', { class: 'dos' },
        campo('Fecha', h('input', { class: 'num', type: 'date', name: 'fecha', value: e.fecha })),
        campo('Presupuesto (opcional)', h('input', { class: 'num', type: 'number', name: 'presupuesto', min: 0, step: '0.01', inputmode: 'decimal', value: e.presupuesto === null ? '' : e.presupuesto.toFixed(2) }))),
      campo('Mensaje (opcional)', h('textarea', { name: 'mensaje', maxlength: 500, value: e.mensaje })),
      robar ? null : h('fieldset', {},
        h('legend', {}, 'Cómo se reparten los regalos'),
        opcion({ type: 'radio', name: 'modalidad', value: 'B', checked: e.modalidad === 'B' }, 'Cada adulto regala a un adulto y a un niño'),
        opcion({ type: 'radio', name: 'modalidad', value: 'A', checked: e.modalidad === 'A' }, 'Adultos entre sí y niños entre sí')),
      aviso);
    const borrar = enlace('Eliminar evento', (ev) => {
      if (!confirm(`¿Eliminar "${e.nombre}"? Se borran participantes, regalos y listas. No se puede deshacer.`)) return;
      ejecutar(ev.currentTarget, aviso, async () => {
        await pedir('eliminarEvento', { id, token });
        olvidar(id, 'admin');
        ir('#/');
      });
    });
    zonas.evento.replaceChildren(h('h2', {}, 'Configuración'), abierto() ? form : datosEvento(e), h('div', {}, borrar), abierto() ? null : aviso);
  }

  /* ---------- Participantes ---------- */

  function sinValidar(p) {
    if (p.envio === 'error') return ['No se pudo enviar el mail', 'rojo'];
    if (p.envio === 'enviado') return ['Invitación enviada', 'ambar'];
    return [p.correo ? 'Falta invitar' : 'Todavía no entró', 'ambar'];
  }

  function estadoPersona(p) {
    if (p.responsable && p.correo && abierto()) return p.validada ? ['Entró · a cargo de ' + nombresACargo(p), 'verde'] : [sinValidar(p)[0] + ' · a cargo de ' + nombresACargo(p), 'ambar'];
    if (p.responsable && !(regala(p) && !abierto())) return ['A cargo de ' + nombresACargo(p), 'suave'];
    if (!abierto()) {
      if (regala(p) && p.vio) return ['Vio su regalo', 'verde'];
      if (p.responsable) return ['Todavía no se vio su regalo', 'ambar'];
      if (!p.validada) return sinValidar(p);
      if (p.envio === 'error') return ['No se pudo enviar el link', 'rojo'];
      return regala(p) ? ['Todavía no vio su regalo', 'ambar'] : ['Entró', 'verde'];
    }
    return p.validada ? ['Entró', 'verde'] : sinValidar(p);
  }

  const nombresACargo = (p) => (p.acargo || []).map(nombreDe).join(' y ');
  const entro = (p) => p.responsable ? (p.acargo || []).some((id) => s.personas.find((x) => x.id === id)?.validada) : !!p.validada;

  /** Datos completos de una persona y qué se puede hacer con ella. */
  function verPersona(p) {
    const aviso = zonaAviso();
    const [estado, clase] = estadoPersona(p);
    const dato = (titulo, valor) => valor ? [h('dt', {}, titulo), h('dd', {}, valor)] : [];
    const accion = (texto, pregunta, cual) => enlace(texto, (ev) => {
      if (pregunta && !confirm(pregunta)) return;
      ejecutar(ev.target, aviso, async () => {
        await cambiar(cual, { persona: p.id });
        d.close();
      });
    });
    const abrir = (texto, otra) => enlace(texto, () => { d.close(); otra(p); });
    const d = ventana(p.nombre,
      h('p', { class: clase }, estado),
      h('dl', {},
        dato('Es', p.tipo === 'adulto' ? 'Adulto' : regala(p) ? 'Participante menor de edad' : 'Destinatario adicional'),
        dato('A cargo de', nombresACargo(p)),
        dato('Mail', p.correo || p.mail), dato('Teléfono', p.telefono),
        dato('Pareja', nombreDe(p.pareja)), dato('Madre / Padre', p.padres.map(nombreDe).join(' y ')),
        dato('Entró', p.validada ? `${fechaCorta(p.validada)} a las ${p.validada.slice(11)}` : ''),
        dato('Cambio de mail', p.mailPropuesto ? `${p.mailPropuesto}, falta que lo confirme` : '')),
      aviso,
      h('div', { class: 'acciones' },
        abierto() ? abrir('Editar', formularioPersona) : null,
        p.correo && !p.validada ? accion(p.envio === 'enviado' ? 'Reenviar invitación' : 'Invitar', '', 'invitar') : null,
        !abierto() && !p.validada ? abrir('Corregir datos', corregir) : null,
        !abierto() && p.validada ? accion('Reenviar link', '', 'reenviar') : null,
        s.ingreso === 'clave' && (p.tipo === 'adulto' || p.correo) ? enlace('Link personal', () => { d.close(); linkPersonal(p); }) : null,
        p.validada ? abrir('Corregir mail', corregirMail) : null,
        p.validada ? accion('Liberar', `¿Liberar el nombre de ${p.nombre}? Se corta el acceso de ${p.mail}. Se borran su lista y las de todos los menores a su cargo.`, 'liberar') : null,
        abierto() ? accion('Quitar', `¿Quitar a ${p.nombre}?`, 'quitarPersona') : null));
  }

  function corregirMail(p) {
    const aviso = zonaAviso();
    const d = ventana('Corregir mail', formulario(aviso, async (x) => { await cambiar('proponerMail', { persona: p.id, mail: x.mail }); d.close(); },
      campo('Mail nuevo de ' + p.nombre, h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'off', value: p.mailPropuesto })),
      h('p', { class: 'chico suave' }, 'Cambia recién cuando lo confirma desde su Mi regalo. No se pierde ningún dato.'), aviso, enviar('Proponer cambio')));
  }

  function corregir(p) {
    const aviso = zonaAviso();
    const d = ventana('Corregir datos', formulario(aviso, async (x) => { await cambiar('corregirTelefono', { persona: p.id, ...x }); d.close(); },
      campo('Mail de ' + p.nombre, h('input', { name: 'correo', type: 'email', maxlength: 100, autocomplete: 'off', value: p.correo })),
      p.responsable ? null : campo('Teléfono de ' + p.nombre, h('input', { class: 'num', name: 'telefono', type: 'tel', maxlength: 25, autocomplete: 'off', value: p.telefono })), aviso, enviar('Guardar')));
  }

  /** Cambiar quién está a cargo es un paso aparte, siempre confirmado. */
  const confirmaResponsable = (p, nuevo) => !p.id || !p.responsable || p.responsable === nuevo
    || confirm(`¿Cambiar quién está a cargo de ${p.nombre}? Si tiene deseos cargados, se borran.`);
  const otroACargo = (p, opciones) => campo('Otro adulto a cargo (opcional)', selector({ name: 'otroACargo' }, [['', 'Nadie más'], ...opciones], (p.acargo || [])[1] || ''));

  async function guardarPersona(p, d) {
    await cambiar(p.id ? 'editarPersona' : 'agregarPersona', { ...(p.id ? { persona: p.id, vaciar: !!p.responsable && p.responsable !== d.responsable } : {}), ...d });
  }

  function formularioPersona(p = {}) {
    const aviso = zonaAviso();
    const mayores = adultos().filter((x) => x.id !== p.id).map((x) => [x.id, x.nombre]);
    const elegir = (nombre, texto, valor) => campo(texto, selector({ name: nombre }, [['', 'Sin indicar'], ...mayores], valor || ''));
    const nombre = h('input', { name: 'nombre', maxlength: 40, autocomplete: 'off', value: p.nombre || '' });
    const deAdulto = h('div', { class: 'plegado' },
      p.validada ? h('input', { type: 'hidden', name: 'correo', value: p.correo }) : campo('Mail', h('input', { name: 'correo', type: 'email', maxlength: 100, autocomplete: 'off', value: p.correo || '' })),
      h('details', { open: !!p.telefono && !p.correo }, h('summary', {}, 'Más datos'), h('div', { class: 'plegado' },
        campo('Teléfono, con código de área', h('input', { class: 'num', name: 'telefono', type: 'tel', maxlength: 25, autocomplete: 'off', value: p.telefono || '' })),
        mayores.length ? elegir('pareja', 'Pareja', p.pareja) : null)));
    const deMenor = h('div', { class: 'plegado' }, mayores.length ? [
      campo('A cargo de', selector({ name: 'responsable' }, [['', 'Elegir'], ...mayores], p.responsable || '')),
      otroACargo(p, mayores),
      p.validada ? h('input', { type: 'hidden', name: 'correoMenor', value: p.correo }) : campo('Mail (opcional, para que entre por su cuenta)', h('input', { name: 'correoMenor', type: 'email', maxlength: 100, autocomplete: 'off', value: p.correo || '' })),
      h('details', {}, h('summary', {}, 'Más datos'), h('div', { class: 'dos' }, [0, 1].map((i) => elegir('padre' + (i + 1), 'Madre / Padre', (p.padres || [])[i]))))]
      : h('p', { class: 'ambar chico' }, 'Primero sumá al adulto que va a estar a cargo.'));
    const acomodar = (tipo) => { deAdulto.hidden = tipo === 'nino'; deMenor.hidden = tipo !== 'nino'; };
    acomodar(p.tipo || 'adulto');
    const form = formulario(aviso, async (d) => {
      const nino = d.tipo === 'nino';
      if (nino && !confirmaResponsable(p, d.responsable)) return;
      await guardarPersona(p, nino ? { nombre: d.nombre, tipo: 'nino', responsable: d.responsable || '', otroACargo: d.otroACargo || '', correo: d.correoMenor || '', padre1: d.padre1 || '', padre2: d.padre2 || '' }
        : { nombre: d.nombre, tipo: 'adulto', correo: d.correo, telefono: d.telefono, pareja: d.pareja });
      if (p.id) return d_.close();
      // Queda abierta para seguir sumando.
      const tipo = d.tipo, responsable = d.responsable;
      d_.close();
      const otra = formularioPersona({ tipo, responsable });
      otra.decir(`${d.nombre.trim()} ya está. Podés sumar a otra persona.`);
    },
      segmento('tipo', [['adulto', 'Adulto'], ['nino', 'Menor']], p.tipo || 'adulto', acomodar),
      campo('Nombre', nombre), deAdulto, deMenor, aviso, enviar(p.id ? 'Guardar' : 'Sumar'));
    const d_ = ventana(p.id ? 'Editar a ' + p.nombre : 'Personas que querés sumar', form);
    nombre.focus();
    d_.decir = (texto) => aviso.decir(texto, 'verde');
    return d_;
  }

  function pintarParticipantes() {
    const columna = (titulo, color, lista) => lista.length ? h('div', {},
      h('h2', {}, h('span', { class: 'punto', style: 'background:' + color }), titulo),
      lista.map((p) => {
        const [texto, clase] = estadoPersona(p);
        return h('button', { type: 'button', class: 'fila', onclick: () => verPersona(p) }, h('span', {}, p.nombre), h('span', { class: clase }, texto === 'Entró' ? '' : texto, icono('seguir')));
      })) : null;
    const n = s.personas.length;
    zonas.participantes.replaceChildren(...[
      h('div', { class: 'cab' },
        h('div', {}, h('h2', {}, 'Participantes'), h('p', { class: 'suave' }, n === 1 ? '1 participante' : `${n} participantes`)),
        abierto() ? h('button', { type: 'button', class: 'boton', onclick: () => formularioPersona() }, icono('mas'), 'Sumar') : null),
      n ? h('div', { class: 'partes' }, columna('Ya entraron', '#00c896', s.personas.filter(entro)), columna('Invitados', '#f2b84b', s.personas.filter((p) => !entro(p))))
        : h('p', { class: 'suave' }, 'Sumá a tu familia, tus amigos o tus compañeros. Si participás, sumate también.')].filter(Boolean));
  }

  /* ---------- Familias ---------- */

  const cerradas = new Set(); // familias plegadas, por el id de su primer adulto

  /** Grupos según pareja y madre o padre. Cada adulto está en uno solo. */
  function familias() {
    const de = new Map(s.personas.map((p) => [p.id, p.id]));
    const raizDe = (x) => { while (de.get(x) !== x) x = de.get(x); return x; };
    for (const p of s.personas) for (const otro of [p.pareja, ...p.padres]) if (otro && de.has(otro)) de.set(raizDe(p.id), raizDe(otro));
    const grupos = new Map();
    for (const p of s.personas) {
      const r = raizDe(p.id);
      if (!grupos.has(r)) grupos.set(r, []);
      grupos.get(r).push(p);
    }
    return [...grupos.values()].map((g) => {
      const mayores = [];
      for (const p of g.filter((x) => x.tipo === 'adulto')) if (!mayores.includes(p)) mayores.push(p, ...g.filter((x) => x.id === p.pareja && !mayores.includes(x)));
      return { mayores, hijos: g.filter((x) => x.tipo === 'nino') };
    }).filter((g) => g.mayores.length).sort((a, b) => (b.mayores.length + b.hijos.length > 1) - (a.mayores.length + a.hijos.length > 1));
  }
  const mismaFamilia = (a, b) => s.reglaFamilia && familias().some((g) => [a, b].every((x) => g.mayores.concat(g.hijos).some((p) => p.id === x)));

  function editarAdulto(p) {
    const aviso = zonaAviso();
    const libres = adultos().filter((x) => x.id !== p.id && (!x.pareja || x.pareja === p.id)).map((x) => [x.id, x.nombre]);
    const d = ventana('Editar a ' + p.nombre, formulario(aviso, async (x) => {
      await guardarPersona(p, { tipo: 'adulto', nombre: x.nombre, correo: p.correo, telefono: p.telefono, pareja: x.pareja });
      d.close();
    },
      campo('Nombre', h('input', { name: 'nombre', maxlength: 40, autocomplete: 'off', value: p.nombre })),
      campo('Pareja', selector({ name: 'pareja' }, [['', 'Sin pareja'], ...libres], p.pareja || '')), aviso, enviar('Guardar')));
  }

  /** Sumar, vincular o editar un hijo. Quién está a cargo se elige: el parentesco no da acceso. */
  function formularioHijo(mayores, p = {}) {
    const aviso = zonaAviso();
    const sueltos = s.personas.filter((x) => x.tipo === 'nino' && !x.padres.length);
    const quien = !p.id && sueltos.length ? selector({ name: 'existe', onchange: () => acomodar() }, [['', 'Niño nuevo'], ...sueltos.map((x) => [x.id, x.nombre])], '') : null;
    const nombre = campo('Nombre', h('input', { name: 'nombre', maxlength: 40, autocomplete: 'off', value: p.nombre || '' }));
    const mail = p.validada ? null : campo('Mail (opcional, para que entre por su cuenta)', h('input', { name: 'correo', type: 'email', maxlength: 100, autocomplete: 'off', value: p.correo || '' }));
    const posibles = (x) => [...mayores, ...adultos().filter((a) => a.id === x.responsable && !mayores.includes(a))].map((a) => [a.id, a.nombre]);
    const responsable = h('select', { name: 'responsable' });
    const acomodar = () => {
      const x = s.personas.find((y) => y.id === quien?.value) || p;
      nombre.hidden = !!quien?.value;
      if (mail) mail.hidden = !!quien?.value;
      responsable.replaceChildren(...selector({}, [['', 'Elegir'], ...posibles(x)], x.responsable || '').children);
      responsable.value = x.responsable || '';
    };
    acomodar();
    const d = ventana(p.id ? 'Editar a ' + p.nombre : 'Sumar hijo', formulario(aviso, async (x) => {
      const actual = s.personas.find((y) => y.id === x.existe) || p;
      if (!confirmaResponsable(actual, x.responsable)) return;
      const padres = p.id ? p.padres : mayores.map((m) => m.id);
      await guardarPersona(actual, { tipo: 'nino', nombre: x.existe ? actual.nombre : x.nombre, responsable: x.responsable, otroACargo: x.otroACargo || '', correo: x.existe ? actual.correo : (x.correo ?? actual.correo ?? ''), padre1: padres[0] || '', padre2: padres[1] || '' });
      d.close();
    },
      quien ? campo('Quién es', quien) : null, nombre, mail, campo('A cargo de', responsable), otroACargo(p, posibles(p)),
      h('p', { class: 'chico suave' }, 'Quienes están a cargo gestionan su participación.'), aviso, enviar(p.id ? 'Guardar' : 'Sumar')));
  }

  function formularioFamilia() {
    const aviso = zonaAviso();
    const libres = adultos().filter((x) => !x.pareja).map((x) => [x.id, x.nombre]);
    const uno = (n, texto, vacio) => {
      const nuevo = h('div', { class: 'plegado' }, campo('Nombre', h('input', { name: 'nombre' + n, maxlength: 40, autocomplete: 'off' })), campo('Mail', h('input', { name: 'correo' + n, type: 'email', maxlength: 100, autocomplete: 'off' })));
      const cual = selector({ name: 'persona' + n, onchange: () => { nuevo.hidden = cual.value !== 'nueva'; } }, [...(vacio ? [['', 'Sin pareja']] : []), ['nueva', 'Nueva persona'], ...libres], vacio ? '' : 'nueva');
      nuevo.hidden = cual.value !== 'nueva';
      return h('div', { class: 'plegado' }, campo(texto, cual), nuevo);
    };
    const d = ventana('Sumar familia', formulario(aviso, async (x) => {
      const alta = async (n) => {
        if (x['persona' + n] !== 'nueva') return x['persona' + n];
        await cambiar('agregarPersona', { tipo: 'adulto', nombre: x['nombre' + n], correo: x['correo' + n] });
        const creada = s.personas.at(-1).id;
        x['persona' + n] = creada; // si falla lo que sigue, no se carga dos veces
        return creada;
      };
      const a = await alta(1), b = await alta(2);
      if (b) {
        const p = s.personas.find((y) => y.id === a);
        await guardarPersona(p, { tipo: 'adulto', nombre: p.nombre, correo: p.correo, telefono: p.telefono, pareja: b });
      }
      d.close();
    }, uno(1, 'Adulto', false), uno(2, 'Pareja', true), aviso, enviar('Sumar')));
  }

  /** Link para que una persona cree su contraseña y entre. Se manda por privado. */
  function linkPersonal(p) {
    const pregunta = p.validada
      ? `${p.nombre} ya entró. Con este link crea una contraseña nueva y la anterior deja de servir. ¿Generarlo?`
      : `¿Generar el link personal de ${p.nombre}? Quien lo tenga entra como ${p.nombre}. Si ya había uno, deja de servir.`;
    if (!confirm(pregunta)) return;
    pedirAdmin('linkPersonal', { persona: p.id }).then(({ url }) => {
      const aviso = zonaAviso();
      const texto = `${s.evento.nombre}: entrá con este link, creá tu contraseña y mirá a quién le regalás. Es solo para vos. ${url}`;
      ventana('Link personal de ' + p.nombre,
        h('p', {}, `Mandáselo solo a ${p.nombre}, por privado. Sirve una vez: crea su contraseña y entra.`),
        h('div', { class: 'acciones' },
          h('a', { class: 'boton', href: 'https://wa.me/?text=' + encodeURIComponent(texto), target: '_blank', rel: 'noopener' }, 'WhatsApp'),
          enlace('Copiar link', async () => { try { await navigator.clipboard.writeText(url); aviso.decir('Copiado', 'verde'); } catch { aviso.decir(url); } })),
        aviso);
    }, (error) => ventana('No se pudo generar', h('p', {}, error.message)));
  }

  /** Un solo link para toda la familia: muestra sus regalos. También sirve para verificarlos. */
  function linkFamiliar(mayores) {
    const nombres = mayores.map((p) => p.nombre).join(' y ');
    if (!confirm(`¿Generar el link familiar de ${nombres}? Quien lo tenga ve los regalos de toda esa familia. Si ya había uno, deja de servir.`)) return;
    pedirAdmin('linkFamilia', { persona: mayores[0].id }).then(({ url }) => {
      const aviso = zonaAviso();
      const texto = `${s.evento.nombre}: con este link ves los regalos de tu familia. ${url}`;
      ventana('Link familiar',
        h('p', {}, `Mandalo a ${nombres}. Muestra qué le regala cada integrante y las preferencias de quien recibe. No cambia nada del sorteo.`),
        h('div', { class: 'acciones' },
          h('a', { class: 'boton', href: 'https://wa.me/?text=' + encodeURIComponent(texto), target: '_blank', rel: 'noopener' }, 'WhatsApp'),
          enlace('Copiar link', async () => { try { await navigator.clipboard.writeText(url); aviso.decir('Copiado', 'verde'); } catch { aviso.decir(url); } }),
          h('a', { class: 'enlace', href: url, target: '_blank', rel: 'noopener' }, 'Ver como la familia')),
        aviso);
    }, (error) => ventana('No se pudo generar', h('p', {}, error.message)));
  }

  function pintarFamilias() {
    const aviso = zonaAviso();
    const n = adultos().length, m = s.personas.length - n;
    const per = (p, clase, alTocar) => h('button', { type: 'button', class: 'per ' + clase, disabled: !abierto(), onclick: alTocar }, p.nombre);
    const arbol = ({ mayores, hijos }) => {
      const clave = mayores[0].id;
      const cuerpo = h('div', { class: 'arbol', hidden: cerradas.has(clave) },
        h('div', { class: 'par' + (mayores.length === 1 ? ' solo' : '') }, mayores.map((p, i) => [
          i ? h('span', { class: 'lazo' + (p.pareja === mayores[i - 1].id ? '' : ' suelto') }, p.pareja === mayores[i - 1].id ? icono('corazon') : null) : null,
          per(p, 'adulto', () => editarAdulto(p))])),
        hijos.length || abierto() ? h('div', { class: 'hijos' },
          hijos.map((p) => h('div', { class: 'rama' }, per(p, '', () => formularioHijo(p.padres.length ? adultos().filter((a) => p.padres.includes(a.id)) : mayores, p)))),
          abierto() ? h('div', { class: 'rama' }, h('button', { type: 'button', class: 'per mas', 'aria-label': 'Sumar hijo', onclick: () => formularioHijo(mayores.slice(0, 2)) }, '+')) : null) : null);
      cuerpo.append(h('div', { class: 'acciones', style: 'justify-content: center' }, enlace('Link familiar', () => linkFamiliar(mayores))));
      const boton = h('button', {
        type: 'button', class: 'fila', 'aria-expanded': String(!cerradas.has(clave)), onclick: () => {
          if (!cerradas.delete(clave)) cerradas.add(clave);
          cuerpo.hidden = cerradas.has(clave);
          boton.setAttribute('aria-expanded', String(!cuerpo.hidden));
        }
      }, h('b', { style: 'font-weight: 600' }, mayores.map((p) => p.nombre).join(' y ')), h('span', {}, icono('seguir')));
      return h('section', {}, boton, cuerpo);
    };
    const lista = familias();
    if (!pintarFamilias.vista && matchMedia('(max-width: 760px)').matches) lista.slice(1).forEach((g) => cerradas.add(g.mayores[0].id));
    pintarFamilias.vista = true;
    zonas.familias.replaceChildren(...[
      h('div', { class: 'cab' },
        h('div', {}, h('h2', {}, 'Familias'), h('p', { class: 'suave' }, `${n} ${n === 1 ? 'adulto' : 'adultos'} y ${m} ${m === 1 ? 'niño' : 'niños'}`)),
        abierto() ? h('button', { type: 'button', class: 'boton', onclick: formularioFamilia }, icono('mas'), 'Sumar familia') : null),
      abierto() ? llave('No regalar dentro de la familia', s.reglaFamilia, async (activa, b) => {
        try { await cambiar('reglaFamilia', { activa }); } catch (error) { aviso.decir(error.message, 'rojo'); b.setAttribute('aria-checked', String(!activa)); }
      }) : h('p', { class: 'suave' }, s.reglaFamilia ? 'Nadie regala dentro de su familia.' : 'Se puede regalar dentro de la familia.'),
      aviso,
      h('div', { class: 'arboles' }, lista.map(arbol))].filter(Boolean));
  }

  /* Matriz: los toques se ven al instante y se guardan de a uno, en orden. Si una misma
     celda cambia varias veces, solo se guarda el último valor. El estado se muestra
     cuando no queda nada por guardar, así nunca corresponde a una versión vieja. */
  const porGuardar = new Map(); // par de ids -> excluida
  let enCurso = null; // [par, excluida] que se está guardando
  let guardado = Promise.resolve();
  let guardando = false;
  let fallaMatriz = '';
  const celdas = new Map(); // 'de>a' -> botón
  const par = (de, a) => de < a ? de + '>' + a : a + '>' + de;
  const guardada = (de, a) => s.exclusiones.some((e) => e.de === de && e.a === a);
  function excluida(de, a) {
    const k = par(de, a);
    if (porGuardar.has(k)) return porGuardar.get(k);
    if (enCurso && enCurso[0] === k) return enCurso[1];
    return guardada(de, a);
  }
  function propuesta(de, a) {
    const k = par(de, a);
    if (porGuardar.has(k) || (enCurso && enCurso[0] === k)) return null;
    return s.propuestas.find((x) => par(x.de, x.a) === k) || null;
  }
  const MOTIVOS = { pareja: 'Pareja', progenitor: 'Madre / Padre', a_cargo: 'A cargo' };
  const motivos = (x) => x.motivos.map((m) => MOTIVOS[m] || m).join(', ');
  /** Los cruces que la modalidad no usa nunca se sortean. */
  const aplica = (de, a) => de.id !== a.id && (s.evento.modalidad === 'A' ? de.tipo === a.tipo : de.tipo === 'adulto');

  function alternar(de, a) {
    porGuardar.set(par(de.id, a.id), !excluida(de.id, a.id));
    fallaMatriz = '';
    for (const [x, y] of [[de, a], [a, de]]) {
      const boton = celdas.get(x.id + '>' + y.id);
      if (boton) pintarCelda(boton, x, y);
    }
    pintarEstadoMatriz();
    if (!guardando) guardado = guardarMatriz();
  }

  async function guardarMatriz() {
    guardando = true;
    const propuestasAntes = JSON.stringify(s.propuestas);
    try {
      while (porGuardar.size) {
        const [k, valor] = porGuardar.entries().next().value;
        porGuardar.delete(k);
        const [de, a] = k.split('>');
        if (valor === guardada(de, a) && valor === guardada(a, de)) continue;
        enCurso = [k, valor];
        s = await pedirAdmin(valor ? 'agregarExclusion' : 'quitarExclusion', { de, a, ambos: true });
        enCurso = null;
      }
    } catch (error) {
      enCurso = null;
      porGuardar.clear();
      fallaMatriz = error.message + ' Se muestra lo último guardado.';
      try { s = await pedirAdmin('admin'); } catch { /* queda lo último recibido */ }
    } finally {
      guardando = false;
      if (vigente()) {
        if (fallaMatriz || JSON.stringify(s.propuestas) !== propuestasAntes) pintarExclusiones(); else pintarEstadoMatriz();
        if (!fallaMatriz) pintarResumen();
      }
    }
  }

  /** Espera a que la matriz termine de guardar; si algo falló, lo informa. */
  async function matrizLista() {
    await guardado;
    if (fallaMatriz) throw new Error('Revisá las exclusiones: ' + fallaMatriz);
  }

  function pintarCelda(boton, de, a) {
    const no = excluida(de.id, a.id);
    const sugerida = no ? null : propuesta(de.id, a.id);
    boton.setAttribute('aria-pressed', no);
    boton.classList.toggle('sugerida', !!sugerida);
    boton.setAttribute('aria-label', no ? `${de.nombre} no le regala a ${a.nombre}`
      : sugerida ? `Propuesta, ${motivos(sugerida)}: ${de.nombre} no le regala a ${a.nombre}. Tocá para aceptarla.` : `${de.nombre} puede regalarle a ${a.nombre}`);
    boton.textContent = no ? '✕' : sugerida ? '?' : '○';
  }

  const estadoMatriz = h('div', { role: 'status' });
  function pintarEstadoMatriz() {
    const cruces = s.personas.flatMap((de) => s.personas.filter((a) => aplica(de, a)).map((a) => [de, a]));
    const n = cruces.filter(([de, a]) => excluida(de.id, a.id)).length;
    const cuenta = n === 1 ? '1 exclusión activa' : `${n} exclusiones activas`;
    const v = s.verificacion;
    const [texto, clase] = fallaMatriz ? [fallaMatriz, 'rojo']
      : guardando || porGuardar.size ? ['Verificando…', 'suave']
        : !v ? ['', 'suave']
          : v.ok ? ['Resoluble: el sorteo se puede hacer.', 'verde'] : ['Conflicto: ' + v.motivo, 'rojo'];
    const vp = guardando || porGuardar.size || fallaMatriz ? null : s.verificacionConPropuestas;
    estadoMatriz.replaceChildren(...[h('p', { class: clase }, texto),
      vp ? h('p', { class: 'chico ' + (vp.ok ? 'verde' : 'rojo') }, vp.ok ? 'Si aceptás todas las propuestas, sigue siendo resoluble.' : 'Si aceptás todas las propuestas, hay conflicto.') : null,
      h('p', { class: 'chico suave' }, cuenta)].filter(Boolean));
  }

  /** Propuestas y relaciones que ya no figuran: nada cambia sin una decisión. */
  function revisar(aviso) {
    const decidir = (texto, accion, x) => enlace(texto, (ev) => ejecutar(ev.currentTarget, aviso, async () => {
      await matrizLista();
      await cambiar(accion, x);
    }));
    const renglon = (x, texto, ...botones) => h('div', { class: 'suma' },
      h('div', {}, h('p', {}, `${nombreDe(x.de)} y ${nombreDe(x.a)}`), h('p', { class: 'chico suave' }, texto)), h('div', { class: 'acciones' }, botones));
    if (!s.propuestas.length && !s.sinRelacion.length) return null;
    return h('div', { class: 'tarjeta' },
      s.propuestas.length ? [
        h('h3', {}, 'Exclusiones propuestas'),
        h('p', { class: 'chico suave' }, 'Salen de las relaciones que cargaste. No cuentan hasta que las aceptes.'),
        s.propuestas.map((x) => renglon(x, motivos(x),
          decidir('Aceptar', 'aceptarPropuesta', { de: x.de, a: x.a }), decidir('Descartar', 'descartarPropuesta', { de: x.de, a: x.a }))),
        s.propuestas.length > 1 ? decidir('Aceptar todas', 'aceptarPropuesta', {}) : null] : null,
      s.sinRelacion.length ? [
        h('h3', {}, 'La relación ya no figura'),
        s.sinRelacion.map((x) => renglon(x, 'Aprobada por: ' + motivos(x),
          decidir('Mantener', 'mantenerExclusion', { de: x.de, a: x.a }), decidir('Quitar', 'quitarExclusion', { de: x.de, a: x.a, ambos: true })))] : null);
  }

  function pintarExclusiones() {
    const aviso = zonaAviso();
    const ejemplo = h('div');
    celdas.clear();
    const filas = s.personas.filter((de) => s.personas.some((a) => aplica(de, a)));
    const celda = (de, a) => {
      if (!aplica(de, a)) return h('td', {}, h('span', { 'aria-label': 'No corresponde' }, '—'));
      if (mismaFamilia(de.id, a.id)) return h('td', {}, h('span', { class: 'familia', 'aria-label': 'Misma familia', title: 'Misma familia' }, icono('familias')));
      if (!abierto()) return h('td', {}, h('span', {}, guardada(de.id, a.id) ? '✕' : '○'));
      const boton = h('button', { type: 'button', onclick: () => alternar(de, a) });
      celdas.set(de.id + '>' + a.id, boton);
      pintarCelda(boton, de, a);
      return h('td', {}, boton);
    };
    zonas.exclusiones.replaceChildren(...[
      h('div', {}, h('h2', {}, 'Exclusiones'),
        h('p', { class: 'suave', style: 'margin-top: 4px' }, !filas.length ? 'Sumá participantes para ver los cruces.' : abierto() ? 'Opcional. La fila regala, la columna recibe. Tocá un cruce para bloquearlo.' : 'El sorteo está hecho: las exclusiones quedan fijas.')),
      revisar(aviso),
      filas.length ? h('div', { class: 'matriz', tabindex: 0, role: 'region', 'aria-label': 'Matriz de exclusiones' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Regala'), s.personas.map((a) => h('th', { scope: 'col' }, a.nombre)))),
        h('tbody', {}, filas.map((de) => h('tr', {}, h('th', { scope: 'row' }, de.nombre), s.personas.map((a) => celda(de, a))))))) : null,
      filas.length ? h('p', { class: 'chico suave' }, ['○ permitido', '✕ excluido', s.propuestas.length ? '? propuesta sin revisar' : '', '— no corresponde', s.reglaFamilia ? 'violeta: misma familia' : ''].filter(Boolean).join(' · ')) : null,
      abierto() && filas.length ? estadoMatriz : null,
      aviso,
      abierto() && filas.length ? h('div', { class: 'acciones' },
        h('button', {
          type: 'button', class: 'segundo', onclick: (ev) => ejecutar(ev.currentTarget, aviso, async () => {
            ejemplo.replaceChildren();
            await matrizLista();
            const lista = await pedirAdmin('simular');
            ejemplo.replaceChildren(
              h('p', { class: 'ambar' }, 'Esto es un ejemplo. El sorteo real va a ser otro.' + (s.propuestas.length ? ' No incluye las propuestas sin revisar.' : '')),
              listaSorteo(lista));
          })
        }, 'Simular'),
        enlace('Limpiar exclusiones', (ev) => {
          if (!confirm('¿Quitar todas las exclusiones?')) return;
          ejecutar(ev.currentTarget, aviso, async () => { await matrizLista(); await cambiar('limpiarExclusiones'); });
        })) : null,
      ejemplo].filter(Boolean));
    pintarEstadoMatriz();
  }

  /* ---------- Regalos especiales ---------- */

  function formularioEspecial(e = { modo: 'adicional', tambien: false }) {
    const aviso = zonaAviso();
    const mayores = adultos().map((p) => [p.id, p.nombre]);
    const todos = s.personas.map((p) => [p.id, p.nombre]);
    const nota = h('p', { class: 'chico suave' });
    let modo = e.modo, tambien = e.tambien;
    const tambienRecibe = llave('También recibe uno del sorteo', tambien, (v) => { tambien = v; });
    const recibe = selector({ name: 'a', onchange: () => acomodar() }, [['', 'Elegir'], ...todos], e.a || '');
    const acomodar = () => {
      const a = s.personas.find((p) => p.id === recibe.value);
      nota.textContent = modo === 'adicional' ? 'Quien regala mantiene sus regalos del sorteo y suma este.' : 'Este regalo ocupa el lugar del que le tocaba por sorteo.';
      tambienRecibe.hidden = modo !== 'adicional' || !a || a.tipo === 'adulto'; // los adultos siempre reciben del sorteo
    };
    acomodar();
    const d = ventana('Regalo especial', formulario(aviso, async (x) => {
      if (!x.de || !x.a) throw new Error('Elegí quién regala y quién recibe.');
      await cambiar('guardarEspecial', { especial: e.id, de: x.de, a: x.a, modo, tambien });
      d.close();
    },
      campo('Quién regala', selector({ name: 'de' }, [['', 'Elegir'], ...mayores], e.de || '')),
      campo('Quién recibe', recibe),
      segmento('modo', [['adicional', 'Adicional'], ['reemplaza', 'Reemplaza']], modo, (v) => { modo = v; acomodar(); }),
      nota, tambienRecibe, aviso,
      h('div', { class: 'cierre' }, enviar('Guardar'), e.id ? enlace('Quitar', (ev) => ejecutar(ev.target, aviso, async () => { await cambiar('quitarEspecial', { especial: e.id }); d.close(); })) : null)));
  }

  /** Cuántos regalos hay, con lo especial aparte de lo que sale del sorteo. */
  function cuentas() {
    const ninos = s.personas.filter((p) => p.tipo === 'nino');
    const n = adultos().length;
    const tipoDe = (pid) => s.personas.find((p) => p.id === pid)?.tipo;
    const reemplaza = (tipo) => s.especiales.filter((e) => e.modo === 'reemplaza' && tipoDe(e.a) === tipo).length;
    const cubiertos = ninos.filter((p) => s.especiales.some((e) => e.a === p.id && e.modo === 'adicional' && !e.tambien) && !s.especiales.some((e) => e.a === p.id && e.modo === 'reemplaza')).length;
    const libres = ninos.length - cubiertos;
    const aNinos = !libres ? 0 : s.evento.modalidad === 'B' ? Math.max(n, libres) : libres;
    return { adultos: n - reemplaza('adulto'), ninos: Math.max(0, aNinos - reemplaza('nino')), especiales: s.especiales.length };
  }

  function pintarEspeciales() {
    const fila = (e) => {
      const solo = e.modo === 'adicional' && !e.tambien && s.personas.some((p) => p.id === e.a && p.tipo === 'nino');
      return h(abierto() ? 'button' : 'div', { class: 'especial', ...(abierto() ? { type: 'button', onclick: () => formularioEspecial(e) } : {}) },
        imagen('flota', NAVIDAD.regalo),
        h('span', {}, h('b', {}, nombreDe(e.de), icono('flecha'), nombreDe(e.a)),
          h('span', { class: 'chico suave' }, e.modo === 'reemplaza' ? 'Reemplaza al regalo del sorteo.' : solo ? `Adicional. ${nombreDe(e.a)} recibe solo este regalo.` : 'Adicional.')));
    };
    const c = cuentas();
    const suma = (texto, n, clase) => h('div', { class: 'suma ' + (clase || '') }, h('span', {}, texto), h('span', {}, typeof n === 'number' ? String(n) : n));
    const primero = s.especiales[0];
    zonas.especiales.replaceChildren(...[
      h('div', { class: 'cab' },
        h('div', {}, h('h2', {}, 'Regalos especiales'), h('p', { class: 'suave' }, 'Los elegís vos. Van aparte del sorteo.')),
        abierto() && adultos().length ? h('button', { type: 'button', class: 'boton', onclick: () => formularioEspecial() }, icono('mas'), 'Sumar') : null),
      ...s.especiales.map(fila),
      s.personas.length ? h('div', { class: 'partes' },
        h('div', {}, h('h3', {}, 'Regalos en total'),
          suma('Del sorteo, entre adultos', c.adultos),
          s.personas.some((p) => p.tipo === 'nino') ? suma('Del sorteo, a niños', c.ninos) : null,
          suma(c.especiales === 1 ? 'Especial' : 'Especiales', c.especiales, 'violeta'),
          suma('Total', c.adultos + c.ninos + c.especiales)),
        primero ? h('div', {}, h('h3', {}, 'Así lo ve ' + nombreDe(primero.de)),
          suma('Regalos del sorteo', 'Mantener para revelar'),
          suma('Regalo especial', primero.modo === 'reemplaza' ? 'Mantener para revelar' : s.especiales.filter((e) => e.de === primero.de && e.modo === 'adicional').map((e) => nombreDe(e.a)).join(', '), 'violeta')) : null) : null].filter(Boolean));
  }

  /* ---------- Resumen ---------- */

  /** Avance según el momento: antes del sorteo, quién entró; después, quién vio su regalo. */
  function avance() {
    const base = s.personas.filter((p) => abierto() ? !p.responsable : regala(p));
    const hecho = (p) => abierto() ? p.validada : p.vio;
    const contar = (lista) => [lista.filter(hecho).length, lista.length];
    const filas = [[abierto() ? 'Adultos' : 'En total', '#0090ff', contar(base)]];
    if (base.some((p) => p.tipo === 'nino')) {
      filas.push(['Adultos', '#a855f7', contar(base.filter((p) => p.tipo === 'adulto'))]);
      filas.push(['Niños', '#00c9a0', contar(base.filter((p) => p.tipo === 'nino'))]);
    }
    return { titulo: abierto() ? 'Ya entraron' : robar ? 'Ya vieron su turno' : 'Ya vieron su regalo', filas, faltan: base.filter((p) => !hecho(p)) };
  }

  function arcos(filas) {
    const trazos = ['M22 20A100 100 0 0 1 22 220', 'M22 52A68 68 0 0 1 22 188', 'M22 84A36 36 0 0 1 22 156'];
    const fondo = trazos.map((d) => `<path d="${d}" stroke="#EEF1F8"/>`).join('');
    const valores = filas.map(([, color, [n, total]], i) =>
      n ? `<path d="${trazos[i]}" stroke="${color}" pathLength="100" stroke-dasharray="${Math.round(n / total * 100)} 200"/>` : '').join('');
    return dibujo('', `<svg viewBox="0 0 170 240" aria-hidden="true"><g fill="none" stroke-width="18" stroke-linecap="round">${fondo}${valores}</g></svg>`).firstChild;
  }

  function pintarResumen() {
    const e = s.evento;
    const a = avance();
    const aviso = zonaAviso();
    const conMail = s.personas.filter((p) => p.mail || p.correo).length;
    const sinMail = s.personas.some((p) => !p.responsable && !p.validada && !p.correo);
    const nombres = a.faltan.map((p) => p.nombre).join(', ');
    const suyo = robar ? 'su turno' : 'su regalo';
    const estado = !s.personas.length ? 'Empezá por sumar a los participantes.'
      : !abierto() ? (a.faltan.length ? `El sorteo está hecho. ${a.faltan.length === 1 ? 'Falta 1 persona' : `Faltan ${a.faltan.length} personas`} por ver ${suyo}.` : `El sorteo está hecho y todos vieron ${suyo}.`)
        : a.faltan.length ? `${a.faltan.length === 1 ? 'Falta entrar 1 persona' : `Faltan entrar ${a.faltan.length} personas`}. Podés sortear igual.` : 'Está todo listo para sortear.';

    const sortear = h('button', {
      type: 'button', class: 'boton', onclick: (ev) => ejecutar(ev.currentTarget, aviso, async () => {
        await cola;
        await matrizLista();
        if (s.propuestas.length) throw new Error('Hay exclusiones propuestas sin revisar: aceptalas o descartalas en Exclusiones.');
        if (eventoSinGuardar) throw new Error('Revisá los datos del evento: ' + eventoSinGuardar);
        const partes = ['¿Hacer el sorteo? Después los participantes quedan fijos.'];
        if (conMail) partes.push(`Se ${conMail === 1 ? 'envía 1 mail' : `envían ${conMail} mails`}.`);
        if (a.faltan.length) partes.push(`Todavía no entraron: ${nombres}.`);
        if (!confirm(partes.join(' '))) return;
        aviso.decir('Sorteando…', 'suave');
        await cambiar('sortear');
        festejo();
      })
    }, robar ? 'Sortear turnos' : 'Sortear');
    const repetir = h('button', {
      type: 'button', class: 'segundo', onclick: (ev) => {
        if (!confirm(robar ? '¿Anular el orden de turnos? Se borra también la partida anotada.' : '¿Anular el sorteo actual? Quienes ya vieron a quién le regalan van a tener otra persona.')) return;
        ejecutar(ev.currentTarget, aviso, () => cambiar('reabrir'));
      }
    }, 'Volver a sortear');
    const agregar = h('button', { type: 'button', class: 'boton', onclick: () => { ver('participantes'); formularioPersona(); } }, icono('mas'), 'Sumar participantes');

    zonas.resumen.replaceChildren(...[
      h('div', { class: 'cab' }, h('div', {}, h('h2', {}, 'Resumen'), h('p', { class: 'suave' }, estado)), !s.personas.length ? agregar : abierto() ? sortear : repetir),
      aviso,
      !abierto() && s.juego ? h('div', { class: 'grupo' }, h('h2', {}, 'Partida'), tablero(s.juego, [], (datos) => cambiar('jugar', datos))) : null,
      h('div', { class: 'datos' },
        a.filas[0][2][1] ? h('div', { class: 'tarjeta arcos' }, arcos(a.filas),
          h('div', { class: 'columna' }, h('h3', {}, a.titulo),
            a.filas.map(([texto, color, [n, total]]) => h('div', { class: 'dato', style: `--color:${color}` }, h('span', {}, h('span', { class: 'cifra' }, `${n}/${total}`), h('span', { class: 'chico suave' }, texto)))))) : null,
        h('div', { class: 'tarjeta' }, h('span', { class: 'chico suave' }, e.nombre), h('span', { class: 'cifra' }, parteFecha(e.fecha, { day: 'numeric' }), ' de ' + parteFecha(e.fecha, { month: 'long' })), h('span', { class: 'chico suave' }, parteFecha(e.fecha, { weekday: 'long' }))),
        h('div', { class: 'tarjeta' }, h('span', { class: 'chico suave' }, 'Presupuesto por regalo'), h('span', { class: 'cifra' }, e.presupuesto !== null ? importe(e.presupuesto) : 'Sin definir')),
        s.personas.length ? tarjetaCompartir() : null),
      a.faltan.length ? h('div', {},
        h('div', { class: 'cab' }, h('h3', {}, abierto() ? 'Falta que entren' : 'Falta que vean ' + suyo), enlace('Actualizar', (ev) => ejecutar(ev.currentTarget, aviso, () => cambiar('admin')))),
        a.faltan.slice(0, 4).map((p) => {
          const [texto, clase] = estadoPersona(p);
          return h('button', { type: 'button', class: 'fila', onclick: () => verPersona(p) }, h('span', {}, p.nombre), h('span', { class: clase }, texto, icono('seguir')));
        }),
        a.faltan.length > 4 ? enlace(`Ver ${a.faltan.length - 4} más`, () => ver('participantes')) : null) : null,
      sinMail && !abierto() ? h('p', { class: 'chico ambar' }, 'Hay nombres sin validar: quien conozca su teléfono podría entrar primero y ver ese regalo. Revisá en Participantes quién entró.') : null,
      abierto() || robar ? null : emergencia()].filter(Boolean));
  }

  /** Solo quien organiza: exige un PIN que llega a su mail y no queda en pantalla al salir. */
  function emergencia() {
    const aviso = zonaAviso();
    const zona = h('div', { class: 'plegado' });
    const cerrar = () => {
      aviso.decir('');
      zona.replaceChildren(h('button', { type: 'button', class: 'segundo', onclick: (ev) => {
        if (!confirm('¿Ver el sorteo completo? Vas a saber a quién le regala cada persona, incluso quién te regala a vos.')) return;
        ejecutar(ev.currentTarget, aviso, async () => {
          const r = await pedir('pedirEmergencia', { id, token });
          aviso.decir(`Te enviamos un PIN a ${r.mail}.`, 'verde');
          zona.replaceChildren(formulario(aviso, async (d) => {
            const lista = await pedir('verSorteo', { id, token, pin: d.pin });
            zona.replaceChildren(listaSorteo(lista), h('button', { type: 'button', class: 'segundo', onclick: cerrar }, 'Ocultar'));
          },
            campo('PIN', h('input', { class: 'num', name: 'pin', inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' })),
            h('div', { class: 'acciones' }, enviar('Ver sorteo completo'), enlace('Cancelar', cerrar))));
        });
      } }, 'Pedir PIN'));
    };
    cerrar();
    return h('details', {}, h('summary', {}, 'Acceso de emergencia'),
      h('div', { class: 'plegado' }, h('p', { class: 'suave' }, 'Muestra a quién le regala cada persona. Solo para quien organiza.'), zona, aviso));
  }

  function tarjetaCompartir() {
    const sinInvitar = s.personas.filter((p) => p.correo && !p.validada && p.envio !== 'enviado');
    const pendientes = sinInvitar.length;
    const nombres = sinInvitar.map((p) => p.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1');
    const aviso = zonaAviso();
    const url = linkGrupo(id);
    const texto = abierto()
      ? `${s.evento.nombre}: entrá, tocá tu nombre y validá tu PIN. ${url}`
      : `¡Ya se hizo el sorteo de ${s.evento.nombre}! Entrá para ver ${robar ? 'tu turno' : 'a quién le regalás'}. ${url}`;
    const copiar = (que, listo) => enlace(que, async () => {
      const t = listo();
      try { await navigator.clipboard.writeText(t); aviso.decir('Copiado', 'verde'); } catch { aviso.decir(t, 'mensaje'); }
    });
    return h('div', { class: 'tarjeta calido ancha' },
      h('h3', {}, abierto() ? 'Invitá a los participantes' : 'Avisá que ya se sorteó'),
      pendientes ? h('button', { type: 'button', class: 'boton', style: 'align-self: flex-start', onclick: (ev) => ejecutar(ev.currentTarget, aviso, () => cambiar('invitar')) }, pendientes > 3 ? `Enviar ${pendientes} invitaciones` : 'Enviar invitación a ' + nombres) : null,
      h('div', { class: 'acciones' },
        h('a', { class: 'enlace', href: 'https://wa.me/?text=' + encodeURIComponent(texto), target: '_blank', rel: 'noopener' }, 'WhatsApp'),
        copiar('Copiar invitación', () => [
          s.evento.nombre,
          'Fecha: ' + fechaCorta(s.evento.fecha),
          s.evento.presupuesto !== null ? 'Presupuesto: ' + importe(s.evento.presupuesto) : '',
          s.evento.mensaje,
          abierto() ? 'Entrá, tocá tu nombre y validá tu PIN:' : `Ya se hizo el sorteo. Entrá para ver ${robar ? 'tu turno' : 'a quién le regalás'}:`,
          url
        ].filter(Boolean).join('\n')),
        copiar('Copiar link', () => url)),
      aviso);
  }

  for (const [z, texto] of SECCIONES) botones[z] = h('button', { type: 'button', class: 'enlace', onclick: () => ver(z) }, texto);
  // Robar regalos no usa familias, exclusiones ni especiales.
  const pestanas = h('nav', { class: 'pestanas', 'aria-label': 'Secciones del sorteo' },
    Object.entries(botones).filter(([z]) => !robar || !['familias', 'exclusiones', 'especiales'].includes(z)).map(([, b]) => b));
  const cabeza = h('div', { class: 'fijo' });
  function pintarCabeza() {
    recordarme();
    const mia = sesiones.find((x) => x.id === id && !x.admin && !x.familia);
    cabeza.replaceChildren(cabeceraSorteo(id, 'administro', { nombre: s.evento.nombre, ocasion: s.evento.ocasion || 'navidad', fecha: s.evento.fecha, estado: s.estado },
      mia ? ['Ver mi regalo', `#/m/${id}/${mia.persona}`] : null), pestanas);
  }
  marcoGlobal('administro', [cabeza, ...Object.values(zonas)]);
  pintar(true);
  ver(zonas[abrir] && !(robar && ['familias', 'exclusiones', 'especiales'].includes(abrir)) ? abrir : 'resumen');
}

/* ---------- Participantes ---------- */

async function pantallaGrupo(id, extra, vigente) {
  const propias = sesiones.filter((s) => s.id === id && !s.admin && !s.familia);
  if (propias.some((s) => s.persona === extra)) return ir(`#/m/${id}/${extra}`);
  if (propias.length === 1 && !extra) return ir(`#/m/${id}/${propias[0].persona}`);
  cargando();
  const grupo = await pedir('grupo', { id });
  if (!vigente()) return;

  const elegida = grupo.personas.find((p) => p.id === extra);
  if (elegida) return pantallaPin(id, elegida, grupo.ingreso);

  mostrarNavidad(grupo.encuentro, `${grupo.organizador} te invitó a participar.`,
    h('div', {},
      h('h2', { style: 'margin-bottom: 8px' }, '¿Quién sos?'),
      grupo.personas.length
        ? grupo.personas.map((p) => {
          const recordada = propias.some((s) => s.persona === p.id);
          return h('button', { type: 'button', class: 'fila', onclick: () => recordada ? ir(`#/m/${id}/${p.id}`) : pantallaPin(id, p, grupo.ingreso) },
            h('span', {}, p.nombre), h('span', { class: 'suave' }, recordada ? 'En este dispositivo' : p.validada ? 'Ya entró' : '', icono('seguir')));
        })
        : h('p', {}, 'Todavía no hay nombres para elegir.')),
    h('p', { class: 'chico suave' }, 'Si no ves tu nombre, consultale a quien organiza. Los menores están a cargo de un adulto.'));
}

function pantallaPin(id, p, ingreso) {
  const aviso = zonaAviso();
  const zona = h('div');
  const otra = enlace('No soy ' + p.nombre, () => ir(`#/g/${id}/elegir`));
  otra.style.alignSelf = 'flex-start';
  const listo = (r) => { recordar({ id, persona: r.persona, nombre: r.nombre, token: r.token }); ir(`#/m/${id}/${r.persona}`); };

  // Ingreso por contraseña: la primera vez se crea; después se entra con ella.
  if (ingreso === 'clave') {
    const clave = (nombre, auto) => h('input', { name: nombre, type: 'password', maxlength: 100, autocomplete: auto });
    mostrarNavidad('Hola, ' + p.nombre, null,
      p.validada
        ? formulario(aviso, async (d) => listo(await pedir('entrarConClave', { id, persona: p.id, clave: d.clave })),
          campo('Tu contraseña', clave('clave', 'current-password')), aviso, enviar('Entrar'))
        : formulario(aviso, async (d) => {
          if (d.clave !== d.repetir) throw new Error('Las contraseñas no coinciden.');
          listo(await pedir('reclamar', { id, persona: p.id, clave: d.clave, mail: d.mail }));
        },
          h('p', { class: 'suave' }, `Para confirmar que sos ${p.nombre}, escribí tu mail y creá tu contraseña. Mínimo 8 caracteres. Guardala: la vas a usar para volver a entrar.`),
          campo('Tu mail', h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'email' })),
          campo('Contraseña', clave('clave', 'new-password')), campo('Repetir contraseña', clave('repetir', 'new-password')), aviso, enviar('Entrar')),
      h('p', { class: 'chico suave' }, p.validada ? 'Si no te acordás de la contraseña, pedile a quien organiza que libere tu nombre.' : 'Elegí solo tu propio nombre.'),
      otra);
    document.querySelector(p.validada ? 'input[type=password]' : 'input')?.focus();
    return;
  }
  if (p.validada) {
    const conClave = !p.conClave ? null : formulario(aviso, async (d) => {
      const r = await pedir('entrarConClave', { id, persona: p.id, mail: d.mail, clave: d.clave });
      recordar({ id, persona: r.persona, nombre: r.nombre, token: r.token });
      ir(`#/m/${id}/${r.persona}`);
    },
      campo('Tu mail', h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'email' })),
      campo('Tu contraseña', h('input', { name: 'clave', type: 'password', maxlength: 100, autocomplete: 'current-password' })),
      enviar('Entrar'));
    mostrarNavidad('Hola, ' + p.nombre, null,
      conClave ? [conClave, h('p', { class: 'suave', style: 'margin-top: 8px' }, '¿No te acordás de la contraseña? Te enviamos tu acceso al mail que validaste.')]
        : h('p', { class: 'suave' }, 'Este nombre ya entró y nadie más puede usarlo. Si cambiaste de dispositivo, te enviamos tu acceso al mail que validaste.'),
      h('button', {
        type: 'button', class: 'boton', onclick: (ev) => ejecutar(ev.currentTarget, aviso, async () => {
          const r = await pedir('pedirLink', { id, persona: p.id });
          aviso.decir(`Te enviamos el acceso a ${r.mail}.`, 'verde');
        })
      }, 'Enviarme mi acceso'),
      aviso, h('p', { class: 'chico suave' }, 'Si no fuiste vos, avisale a quien organiza.'), otra);
    return;
  }

  let mail = '';
  let telefono = '';
  function pasoMail() {
    zona.replaceChildren(formulario(aviso, async (d) => {
      const r = await pedir('pedirPin', { id, persona: p.id, telefono: d.telefono, mail: d.mail });
      telefono = d.telefono;
      mail = r.mail;
      pasoPin();
      aviso.decir(`Te enviamos un PIN a ${mail}. Si no llega, buscalo en correo no deseado.`, 'verde');
    },
      campo('Tu teléfono', h('input', { class: 'num', name: 'telefono', type: 'tel', maxlength: 25, autocomplete: 'tel', value: telefono })),
      campo('Tu mail', h('input', { name: 'mail', type: 'email', maxlength: 100, autocomplete: 'email', value: mail })),
      enviar('Enviarme el PIN')));
  }
  function pasoPin() {
    zona.replaceChildren(formulario(aviso, async (d) => {
      const r = await pedir('entrar', { id, persona: p.id, mail, pin: d.pin });
      recordar({ id, persona: r.persona, nombre: r.nombre, token: r.token });
      ir(`#/m/${id}/${r.persona}`);
    },
      campo('PIN', h('input', { class: 'num', name: 'pin', inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' })),
      enviar('Entrar'), p.conMail ? null : enlace('Cambiar mail o pedir otro PIN', () => { aviso.decir(''); pasoMail(); })));
    zona.querySelector('input').focus();
  }
  if (p.conMail) pasoPin(); else pasoMail();
  mostrarNavidad('Hola, ' + p.nombre, null,
    h('p', { class: 'suave' }, p.conMail ? 'Escribí el PIN que recibiste por mail. Si no te llegó, revisá correo no deseado o consultale a quien organiza.' : 'Escribí tu teléfono y tu mail. Te enviamos un PIN para confirmar que sos vos. Quien organiza ve con qué mail entraste.'),
    zona, aviso, otra);
  zona.querySelector('input').focus();
}

/** Link personal que manda quien organiza: la persona crea su contraseña y entra. */
async function pantallaLinkPersonal(id, persona, token, vigente) {
  cargando();
  const grupo = await pedir('grupo', { id });
  if (!vigente()) return;
  const p = grupo.personas.find((x) => x.id === persona);
  if (!p) return ir(`#/g/${id}`);
  const aviso = zonaAviso();
  const clave = (nombre) => h('input', { name: nombre, type: 'password', maxlength: 100, autocomplete: 'new-password' });
  mostrarNavidad('Hola, ' + p.nombre, null,
    formulario(aviso, async (d) => {
      if (d.clave !== d.repetir) throw new Error('Las contraseñas no coinciden.');
      const r = await pedir('claveConLink', { id, persona: p.id, token, clave: d.clave });
      recordar({ id, persona: r.persona, nombre: r.nombre, token: r.token });
      location.replace(`#/m/${id}/${r.persona}`);
    },
      h('p', { class: 'suave' }, `Creá tu contraseña para entrar como ${p.nombre}. Mínimo 8 caracteres. Guardala: la vas a usar para volver a entrar desde el link del grupo.`),
      campo('Contraseña', clave('clave')), campo('Repetir contraseña', clave('repetir')), aviso, enviar('Entrar')));
  document.querySelector('input[type=password]')?.focus();
}

async function abrirLink(id, token, vigente) {
  cargando();
  const yo = await pedir('yo', { id, token });
  if (!vigente()) return;
  recordar({ id, persona: yo.persona, nombre: yo.nombre, token });
  location.replace(`#/m/${id}/${yo.persona}`);
}

function datosEvento(e) {
  return h('dl', {},
    h('dt', {}, 'Encuentro'), h('dd', {}, e.nombre),
    h('dt', {}, 'Fecha'), h('dd', {}, fechaCorta(e.fecha)),
    e.presupuesto !== null ? [h('dt', {}, 'Presupuesto'), h('dd', {}, importe(e.presupuesto))] : [],
    e.mensaje ? [h('dt', {}, 'Mensaje'), h('dd', {}, e.mensaje)] : []);
}

/** Día completo, sin datos privados ni links de acceso. */
function calendario(e) {
  const dia = e.fecha.replaceAll('-', '');
  const fin = new Date(Date.parse(e.fecha) + 86400000).toISOString().slice(0, 10).replaceAll('-', '');
  const google = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.nombre) + `&dates=${dia}/${fin}`;
  const limpio = e.nombre.replace(/([\;,])/g, '\\$1').replace(/\s+/g, ' ');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//yori//ES', 'BEGIN:VEVENT', `UID:${dia}-${encodeURIComponent(e.nombre).slice(0, 30)}@yori`,
    `DTSTAMP:${dia}T000000Z`, `DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${fin}`, `SUMMARY:${limpio}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return h('div', { class: 'acciones' },
    h('span', { class: 'suave' }, 'Agregar al calendario'),
    h('a', { class: 'enlace', href: google, target: '_blank', rel: 'noopener' }, 'Google'),
    h('a', { class: 'enlace', href: 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics), download: 'encuentro.ics' }, 'Apple'));
}

/* ---------- Lista de deseos ---------- */

const TALLES = [['superior', 'Remera'], ['inferior', 'Pantalón'], ['calzado', 'Calzado'], ['otro', 'Otro talle']];
const GUSTOS = ['Decoración', 'Tecnología', 'Libros', 'Café', 'Belleza', 'Deportes', 'Plantas', 'Experiencias'];
const TEXTOS = [
  ['preferencias', 'Gustos y preferencias', 'Colores neutros, aromas cítricos, cosas prácticas'],
  ['recibir', 'Lo que me gustaría recibir', 'Una taza linda, una planta, algo para mi escritorio'],
  ['evitar', 'Lo que prefiero evitar', 'Perfumes dulces, ropa estampada'],
  ['pistas', 'Otra pista', 'Cualquier detalle que ayude a elegir'],
  ['personajes', 'Personajes favoritos', '¿Con quién sueña jugar?']
];
const MAX_TEXTO = 500;
const MAX_GUSTOS = 12;

/** Tolera listas vacías, incompletas o con el formato de texto anterior. */
function leerPerfil(x) {
  const o = typeof x === 'string' ? { recibir: x } : x && typeof x === 'object' ? x : {};
  const t = (v) => typeof v === 'string' ? v : '';
  return {
    id: t(o.id), nombre: t(o.nombre), compartir: o.compartir === undefined || o.compartir === true,
    talles: Object.fromEntries(TALLES.map(([k]) => [k, t(o.talles?.[k])])),
    gustos: Array.isArray(o.gustos) ? o.gustos.filter((g) => typeof g === 'string') : [],
    ...Object.fromEntries(TEXTOS.map(([k]) => [k, t(o[k])])),
    direccion: t(o.direccion),
    hijos: Array.isArray(o.hijos) ? o.hijos.map(leerPerfil) : []
  };
}

/** Formulario de un perfil. Todo es opcional; lo que se usa menos queda plegado. */
function formularioPerfil(perfil, deHijo, editable, alGuardar, alRevocar, extra, conDireccion) {
  const aviso = zonaAviso();
  const propios = perfil.gustos.filter((g) => !GUSTOS.includes(g));
  const cuenta = h('p', { class: 'chico suave', hidden: true });
  const grupo = (titulo, ...hijos) => h('div', { class: 'grupo' }, h('h3', {}, titulo), hijos);
  const area = (k, titulo) => h('textarea', { name: k, maxlength: MAX_TEXTO, 'aria-label': titulo, placeholder: deHijo && k === 'recibir' ? 'Un juego de mesa, libros, una pelota' : TEXTOS.find((t) => t[0] === k)[2], value: perfil[k] });
  const talle = ([k, texto]) => campo(texto, h('input', { name: 'talle-' + k, maxlength: 30, autocomplete: 'off', value: perfil.talles[k] }));
  const masTextos = TEXTOS.filter(([k]) => !['recibir', 'personajes'].includes(k));
  const form = formulario(aviso, async () => {
    const d = new FormData(form);
    const v = (k) => String(d.get(k) || '').trim();
    const otros = v('otros').split(',').map((g) => g.trim()).filter(Boolean);
    const gustos = [...new Set([...d.getAll('gusto'), ...otros])];
    const largo = TEXTOS.reduce((suma, [k]) => suma + v(k).length, 0);
    if (largo > MAX_TEXTO) throw new Error(`No se envió: los textos suman ${largo} caracteres y el máximo es ${MAX_TEXTO}. Acortá alguno.`);
    if (gustos.length > MAX_GUSTOS) throw new Error(`No se envió: elegiste ${gustos.length} gustos y el máximo es ${MAX_GUSTOS}.`);
    const gustoLargo = gustos.find((g) => g.length > 30);
    if (gustoLargo) throw new Error(`No se envió: "${gustoLargo}" supera los 30 caracteres por gusto.`);
    await alGuardar({
      compartir: d.get('compartir') === 'on',
      talles: Object.fromEntries(TALLES.map(([k]) => [k, v('talle-' + k)])),
      gustos,
      ...Object.fromEntries(TEXTOS.map(([k]) => [k, v(k)])),
      direccion: conDireccion ? v('direccion') : undefined
    }, v('nombre'));
    aviso.decir('Guardado', 'verde');
  },
    extra,
    deHijo ? grupo('Ideas para mis hijos', area('recibir', 'Ideas para mis hijos')) : null,
    grupo(deHijo ? 'Los talles de mis hijos' : 'Mis talles', h('div', { class: 'tres' }, TALLES.slice(0, 3).map(talle))),
    grupo(deHijo ? 'Sus gustos' : 'Mis gustos', h('div', { class: 'gustos' }, GUSTOS.map((g) => h('label', { class: 'gusto' }, h('input', { type: 'checkbox', name: 'gusto', value: g, checked: perfil.gustos.includes(g) }), g)))),
    deHijo ? h('label', { class: 'campo' }, h('h3', {}, 'Sus personajes favoritos'), h('input', { name: 'personajes', maxlength: 200, autocomplete: 'off', placeholder: '¿Con quién sueña jugar?', value: perfil.personajes }))
      : [grupo('Lo que me gustaría recibir', area('recibir', 'Lo que me gustaría recibir')), h('input', { type: 'hidden', name: 'personajes', value: perfil.personajes })],
    conDireccion ? grupo('Dirección de envío', h('input', { name: 'direccion', maxlength: 200, autocomplete: 'street-address', 'aria-label': 'Dirección de envío', placeholder: 'Calle, número, ciudad y código postal', value: perfil.direccion }), h('p', { class: 'chico suave' }, 'Solo la ve quien te regala, si compartís.')) : null,
    h('details', { open: !!(propios.length || perfil.talles.otro || masTextos.some(([k]) => perfil[k])) }, h('summary', {}, 'Sumar otra pista'), h('div', { class: 'plegado' },
      h('div', { class: 'dos' },
        campo('Otros gustos, separados por coma', h('input', { name: 'otros', maxlength: 200, autocomplete: 'off', value: propios.join(', ') })),
        talle(TALLES[3])),
      masTextos.map(([k, texto]) => campo(texto, area(k, texto))))),
    cuenta, aviso,
    h('div', { class: 'cierre' },
      opcion({ type: 'checkbox', name: 'compartir', checked: perfil.compartir }, deHijo ? 'Compartir estas pistas' : 'Compartir con quien me regala'),
      editable ? enviar('Guardar mis deseos') : h('p', { class: 'suave' }, 'El encuentro ya pasó: la lista no se puede editar.')));
  const contar = () => {
    const n = TEXTOS.reduce((suma, [k]) => suma + form.elements[k].value.trim().length, 0);
    cuenta.replaceChildren(...h('p', {}, `Textos: ${n} de ${MAX_TEXTO} caracteres`).childNodes);
    cuenta.className = 'chico ' + (n > MAX_TEXTO ? 'rojo' : 'suave');
    cuenta.hidden = n < MAX_TEXTO * .8; // solo cuando se acerca al límite
  };
  form.addEventListener('input', contar);
  contar();
  if (!editable) {
    for (const el of form.elements) el.disabled = true;
    if (perfil.compartir) {
      const revocar = h('button', {
        type: 'button', class: 'segundo', onclick: () => ejecutar(revocar, aviso, async () => {
          await alRevocar();
          form.elements.compartir.checked = false;
          revocar.remove();
          aviso.decir('Ya no se comparte.', 'verde');
        })
      }, 'Dejar de compartir');
      form.querySelector('.cierre').append(revocar);
    }
  }
  return form;
}

/** Lo que ve quien regala. */
function verPistas(pistas, adulto) {
  if (!pistas.length) return h('p', { class: 'suave chico' }, 'Todavía no dejó pistas. Podés volver más tarde o sorprender con algo simple.');
  return h('div', { class: 'pistas' }, pistas.map((x) => h('div', {},
    x.hijo ? h('h3', { style: 'margin-top: 14px' }, x.hijo + ', a cargo de ' + adulto) : null,
    h('dl', {},
      x.talles ? [h('dt', {}, 'Talles'), h('dd', {}, TALLES.filter(([k]) => x.talles[k]).map(([k, t]) => `${t}: ${x.talles[k]}`).join('\n'))] : [],
      x.gustos ? [h('dt', {}, 'Le gusta'), h('dd', {}, x.gustos.join(', '))] : [],
      [['personajes', 'Personajes favoritos'], ['preferencias', 'Preferencias'], ['recibir', 'Le gustaría recibir'], ['evitar', 'Prefiere evitar'], ['pistas', 'Otra pista'], ['direccion', 'Dirección de envío']]
        .map(([k, t]) => x[k] ? [h('dt', {}, t), h('dd', {}, x[k])] : [])))));
}

/** Robar regalos: a quién le toca, los regalos abiertos y el orden de turnos. Con "jugar", quien organiza anota cada jugada. */
function tablero(j, mios, jugar) {
  const aviso = zonaAviso();
  const terminado = !j.actual;
  const jugada = (ev, datos) => ejecutar(ev.currentTarget, aviso, () => jugar(datos));
  return h('div', { class: 'grupo tablero' },
    h('p', {}, terminado ? 'Terminó la partida.' : ['Le toca a ', h('b', {}, j.deActual), mios.includes(j.actual) ? ' (vos)' : '']),
    jugar && !terminado ? formulario(aviso, (d) => jugar({ jugada: 'abrir', regalo: d.regalo }),
      h('div', { class: 'cab' }, campo('Abrió un regalo nuevo', h('input', { name: 'regalo', maxlength: 60, autocomplete: 'off', placeholder: 'Ej.: taza azul' })), enviar('Anotar'))) : null,
    h('h3', {}, 'Regalos abiertos'),
    j.regalos.length ? j.regalos.map((r, i) => {
      const fijo = r.robos >= j.maxRobos;
      const puede = jugar && !terminado && !fijo && i !== j.bloqueado && r.tiene !== j.actual;
      return h('div', { class: 'fila' + (mios.includes(r.tiene) ? ' mia' : '') },
        h('span', {}, r.nombre, h('span', { class: 'suave' }, ' · ' + r.de)),
        h('span', { class: 'suave chico' }, fijo ? 'Queda fijo' : ['Robos ', h('span', { class: 'num' }, `${r.robos}/${j.maxRobos}`)],
          puede ? h('button', { type: 'button', class: 'segundo', onclick: (ev) => jugada(ev, { jugada: 'robar', regalo: i }) }, 'Robar') : null));
    }) : h('p', { class: 'suave' }, 'Todavía no se abrió ningún regalo.'),
    h('h3', {}, 'Turnos'),
    h('ol', { class: 'turnos' }, j.turnos.map((t) => h('li', { class: [t.id === j.actual ? 'actual' : '', mios.includes(t.id) ? 'mio' : ''].join(' ').trim() || null }, t.nombre))),
    jugar ? h('div', { class: 'acciones' },
      j.puedeDeshacer ? enlace('Deshacer la última jugada', (ev) => jugada(ev, { jugada: 'deshacer' })) : null,
      enlace('Reiniciar la partida', (ev) => { if (confirm('¿Reiniciar la partida? Se borran los regalos anotados; el orden de turnos queda igual.')) jugada(ev, { jugada: 'reiniciar' }); })) : null,
    aviso);
}

async function pantallaRegalo(id, persona, vigente, abrirEn) {
  const sesion = sesiones.find((s) => s.id === id && s.persona === persona && !s.admin && !s.familia);
  if (!sesion) return ir(`#/g/${id}/elegir`);
  cargando();
  const acceso = { id, token: sesion.token };
  let yo;
  try {
    yo = await pedir('yo', acceso);
  } catch (error) {
    if (error.sinAcceso) olvidar(id, persona);
    throw error;
  }
  if (!vigente()) return;
  recordar({ ...sesion, nombre: yo.nombre, encuentro: yo.evento.nombre, fecha: yo.evento.fecha, ocasion: yo.evento.ocasion || 'navidad', estado: yo.sorteado ? 'sorteado' : 'abierto' });
  const editable = yo.editable !== false;
  const dib = (estilo) => NAVIDAD.decoracion ? imagen('flota', NAVIDAD.regalo, estilo) : null;

  /* ---------- Revelaciones: qué regala cada uno y a quién ---------- */

  /** Lo que regala una persona (yo o un menor a cargo). La primera vez se mantiene para revelar; después se ve directo. */
  function regalosDe(quien, esYo) {
    const zona = h('div', { class: 'grupo' });
    const quienRegala = esYo ? 'Vos le regalás a' : `${quien.nombre} le regala a`;
    const caja = (...hijos) => zona.replaceChildren(h('div', { class: 'caja entra' }, hijos));

    function cerrado() {
      const aviso = zonaAviso();
      let reloj;
      const abrir = () => ejecutar(boton, aviso, async () => {
        boton.classList.remove('tocando');
        quien.vio = true;
        mostrar(await pedir('descubrir', { ...acceso, persona: quien.persona }), true);
      });
      const soltar = () => { clearTimeout(reloj); boton.classList.remove('tocando'); };
      const boton = h('button', {
        type: 'button', class: 'boton mantener',
        onpointerdown: () => { if (boton.disabled) return; boton.classList.add('tocando'); clearTimeout(reloj); reloj = setTimeout(abrir, 900); },
        onpointerup: soltar, onpointerleave: soltar, onpointercancel: soltar, oncontextmenu: (e) => e.preventDefault(),
        onkeydown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); abrir(); } }
      }, h('i'), h('span', {}, 'Mantener para revelar'));
      caja(dib(), h('h2', {}, esYo ? 'Tu asignación está lista' : `La asignación de ${quien.nombre} está lista`),
        h('p', { class: 'suave chico' }, 'Revelala cuando estés en un lugar privado. Después la vas a ver directo.'), boton, aviso);
    }

    function mostrar(lista, recien) {
      zona.replaceChildren(...lista.map((r) => h('div', { class: 'caja' + (recien ? ' entra' : '') },
        recien ? rafaga() : null,
        h('p', { class: r.especial ? 'violeta' : 'suave' }, (r.especial ? 'Regalo especial · ' : '') + quienRegala),
        h('p', { class: 'nombre' }, r.nombre),
        h('h3', { style: 'margin-top: 6px' }, 'Sus preferencias'),
        verPistas(r.pistas || [], r.nombre))),
        enlace('Ocultar', oculto));
    }

    /* Ya revelado: se oculta sin perderlo y se vuelve a ver con un toque. */
    function oculto() {
      zona.replaceChildren(h('button', { type: 'button', class: 'especial', onclick: verDirecto },
        dib('width: 44px'), h('span', {}, h('b', {}, quienRegala + '…'), h('span', { class: 'chico suave' }, 'Tocá para verlo')), icono('seguir')));
    }

    async function verDirecto() {
      zona.replaceChildren(h('p', { class: 'suave' }, 'Cargando…'));
      try { mostrar(await pedir('descubrir', { ...acceso, persona: quien.persona }), false); } catch (error) { zona.replaceChildren(h('p', { class: 'rojo' }, error.message)); }
    }

    if (!yo.sorteado) caja(dib(), h('p', {}, 'Todavía no se hizo el sorteo.'));
    else if (!quien.regala) caja(dib(), h('p', {}, esYo ? 'Sos destinatario adicional: recibís un regalo y no tenés asignación propia.' : `${quien.nombre} es destinatario adicional: recibe un regalo y no tiene asignación propia.`));
    else if (quien.vio) verDirecto();
    else cerrado();
    return zona;
  }

  /** Los especiales adicionales no son sorpresa para quien los da. */
  const filaEspecial = (r) => h('div', { class: 'caja' },
    h('p', { class: 'violeta' }, 'Regalo especial · Vos le regalás a'), h('p', { class: 'nombre' }, r.nombre),
    h('h3', { style: 'margin-top: 6px' }, 'Sus preferencias'), verPistas(r.pistas || [], r.nombre));

  /* ---------- Preferencias: una pestaña por persona ---------- */

  const vacioPerfil = (p) => !p.gustos.length && !Object.values(p.talles).some(Boolean) && !TEXTOS.some(([k]) => p[k]) && !p.direccion;
  const visible = (p) => ({
    talles: TALLES.some(([k]) => p.talles[k]) ? Object.fromEntries(TALLES.filter(([k]) => p.talles[k]).map(([k]) => [k, p.talles[k]])) : undefined,
    gustos: p.gustos.length ? p.gustos : undefined,
    ...Object.fromEntries(TEXTOS.filter(([k]) => p[k]).map(([k]) => [k, p[k]])),
    direccion: p.direccion || undefined
  });
  const pideDireccion = !!ocasionDe(yo.evento.ocasion).direccion;

  /** Siempre abre en consulta con lo último guardado. "Editar" abre el formulario; al guardar vuelve a la consulta y lo confirma. */
  function perfil(datos, deHijo, guardar, revocar, extra) {
    const zona = h('div', { class: 'grupo' });
    let actual = datos;
    function resumen(guardado) {
      const vacio = vacioPerfil(actual);
      zona.replaceChildren(...[
        guardado ? h('p', { class: 'verde', role: 'status' }, 'Cambios guardados.') : null,
        vacio ? h('p', { class: 'suave' }, 'Todavía no hay preferencias cargadas.') : verPistas([visible(actual)], ''),
        vacio ? null : h('p', { class: 'chico suave' }, actual.compartir ? 'Se comparte con quien regala.' : 'No se comparte con quien regala.'),
        editable ? h('button', { type: 'button', class: 'segundo', style: 'align-self: flex-start', onclick: formulario_ }, vacio ? 'Cargar preferencias' : 'Editar')
          : h('p', { class: 'chico suave' }, 'El encuentro ya pasó: no se puede editar.')].filter(Boolean));
    }
    function formulario_() {
      zona.replaceChildren(
        h('p', { class: 'chico suave' }, 'Editando. Los cambios se guardan al tocar Guardar.'),
        formularioPerfil(actual, deHijo, editable, async (d, nombre) => {
          await guardar(d, nombre);
          actual = { ...actual, ...d };
          resumen(true);
        }, revocar, extra && extra(), !deHijo && pideDireccion),
        enlace('Cancelar', () => resumen(false)));
    }
    // Un perfil nuevo de hijo necesita nombre: arranca en edición.
    if (editable && extra && !datos.nombre) formulario_(); else resumen(false);
    return zona;
  }

  const barra = h('div', { class: 'acciones', role: 'tablist', 'aria-label': 'Personas' });
  const paneles = h('div');
  const fichas = [];
  function ficha(rotulo, panel) {
    const f = { panel, boton: h('button', { type: 'button', class: 'enlace', role: 'tab', onclick: () => elegir(f) }, rotulo) };
    barra.insertBefore(f.boton, sumar);
    paneles.append(panel);
    fichas.push(f);
    return f;
  }
  function elegir(f) {
    for (const x of fichas) { x.panel.hidden = x !== f; x.boton.setAttribute('aria-selected', String(x === f)); }
  }

  /** Menor que no entra al sorteo: vive en la lista de su adulto. */
  function fichaExtra(hijo) {
    let idPerfil = hijo.id || 'nuevo';
    const aviso = zonaAviso();
    const cerrar = () => { f.boton.remove(); f.panel.remove(); fichas.splice(fichas.indexOf(f), 1); if (fichas.length) elegir(fichas[0]); };
    const quitar = enlace('Quitar', (ev) => {
      if (idPerfil === 'nuevo') return cerrar();
      if (!confirm('¿Quitar este perfil y sus deseos?')) return;
      ejecutar(ev.currentTarget, aviso, async () => { await pedir('quitarPerfil', { ...acceso, perfil: idPerfil }); cerrar(); });
    });
    const f = ficha(hijo.nombre || 'Nuevo', h('div', { class: 'grupo' },
      h('p', { class: 'chico suave' }, 'No participa del sorteo. Sus pistas las ve quien te regala a vos, si las compartís.'),
      perfil(hijo, true, async (datos, nombre) => {
        const r = await pedir('guardarPerfil', { ...acceso, perfil: idPerfil, nombre, datos });
        idPerfil = r.perfil;
        hijo.nombre = nombre;
        f.boton.textContent = nombre;
      }, () => pedir('dejarDeCompartir', { ...acceso, perfil: idPerfil }),
      () => campo('Nombre', h('input', { name: 'nombre', maxlength: 40, autocomplete: 'off', value: hijo.nombre }))),
      editable ? quitar : null, aviso));
    f.esNuevo = () => idPerfil === 'nuevo';
    return f;
  }

  const sumar = h('button', {
    type: 'button', class: 'enlace', hidden: !(yo.puedeSumarHijos && editable), onclick: () => {
      const f = fichas.find((x) => x.esNuevo?.()) || fichaExtra(leerPerfil({}));
      elegir(f);
      f.panel.querySelector('input')?.focus();
    }
  }, '+ Agregar');
  barra.append(sumar);

  const propia = perfil(leerPerfil(yo.lista || yo.deseos), false,
    (datos) => pedir('guardarPerfil', { ...acceso, persona: yo.persona, datos }), () => pedir('dejarDeCompartir', { ...acceso, persona: yo.persona }));
  for (const n of yo.aCargo) {
    const aviso = zonaAviso();
    ficha(n.nombre, h('div', { class: 'grupo' },
      n.otros ? h('p', { class: 'chico suave' }, `También a cargo: ${n.otros}.`) : null,
      perfil(leerPerfil(n.lista || n.deseos), !n.pareja,
        (datos) => pedir('guardarPerfil', { ...acceso, persona: n.persona, datos }), () => pedir('dejarDeCompartir', { ...acceso, persona: n.persona })),
      (n.compartible || []).map((c) => llave(`${c.nombre} también a cargo`, c.activo, async (activo, b) => {
        try { await pedir('compartirGestion', { ...acceso, persona: n.persona, con: c.persona, activo }); aviso.decir(activo ? `${c.nombre} ya está a cargo de ${n.nombre}.` : `${c.nombre} ya no está a cargo de ${n.nombre}.`, 'verde'); }
        catch (error) { aviso.decir(error.message, 'rojo'); b.setAttribute('aria-checked', String(!activo)); }
      })), aviso));
  }
  leerPerfil(yo.lista).hijos.forEach(fichaExtra);
  if (!fichas.length && sumar.hidden) barra.hidden = true;

  /** Salir de este sorteo, o sacar a un menor a cargo. La cuenta de yori sigue. */
  function salirDe(quien) {
    const propio = quien === yo;
    const despues = yo.sorteado ? ' Como el sorteo ya se hizo, queda solo el nombre para no cambiar los regalos.' : '';
    if (!confirm((propio ? '¿Salir de este sorteo? Dejás de participar.' : `¿Sacar a ${quien.nombre} de este sorteo?`) + despues + ' La cuenta de yori sigue. No se puede deshacer.')) return;
    pedir('salir', { ...acceso, persona: quien.persona }).then(() => {
      if (propio) { olvidar(id, persona); ir('#/inicio'); } else navegar();
    }, (error) => ventana('No se pudo', h('p', {}, error.message)));
  }
  yo.aCargo.forEach((n, i) => { if (!n.pareja) fichas[i].panel.append(enlace(`Sacar a ${n.nombre} del sorteo`, () => salirDe(n))); });
  if (fichas.length) elegir(fichas[0]);
  const deOtro = (yo.deOtro || []).length ? h('p', { class: 'chico suave' },
    yo.deOtro.map((x) => `${x.nombre} está a cargo de ${x.acargo}`).join('. ') + '. Te pueden sumar desde su Mi regalo.') : null;

  function avisoMail() {
    const aviso = zonaAviso();
    const caja = h('div', { class: 'tarjeta calido' },
      h('p', {}, `Quien organiza propone cambiar tu mail a ${yo.mailPropuesto}. Confirmalo solo si es tuyo.`),
      h('div', { class: 'acciones' },
        h('button', {
          type: 'button', class: 'segundo', onclick: (ev) => ejecutar(ev.currentTarget, aviso, async () => {
            await pedir('confirmarMail', { ...acceso, mail: yo.mailPropuesto });
            caja.replaceChildren(formulario(aviso, async (d) => {
              const r = await pedir('confirmarMail', { ...acceso, mail: yo.mailPropuesto, pin: d.pin });
              acceso.token = r.token;
              recordar({ id, persona: r.persona, nombre: r.nombre, token: r.token, encuentro: yo.evento.nombre, fecha: yo.evento.fecha });
              caja.replaceChildren(h('p', { class: 'verde' }, 'Tu mail se actualizó. El link anterior ya no sirve.'));
            },
              h('p', {}, `Te enviamos un código a ${yo.mailPropuesto}.`),
              campo('Código', h('input', { class: 'num', name: 'pin', inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code' })),
              aviso, enviar('Confirmar')));
          })
        }, 'Es mi mail, confirmar'),
        enlace('Rechazar', (ev) => ejecutar(ev.currentTarget, aviso, async () => {
          await pedir('rechazarMail', acceso);
          caja.remove();
        }))),
      aviso);
    return caja;
  }

  /* Pestañas, una sección por vez: a quién le regalo, preferencias y, en sorteos familiares, mi familia. */
  const chicos = yo.aCargo.length || !sumar.hidden;

  /** El núcleo familiar: a quién le regala cada uno, nunca quién le regala. Se pide recién al abrir la pestaña. */
  function vistaNucleo() {
    const zona = h('div', { class: 'grupo' }, h('p', { class: 'suave' }, 'Cargando…'));
    const aviso = zonaAviso();
    const fila = (r) => h('div', { class: 'caja' },
      h('p', { class: 'suave' }, r.yo ? 'Vos le regalás a' : `${r.de} le regala a`),
      r.a.map((x) => [h('p', { class: 'nombre' }, x.nombre), x.especial ? h('p', { class: 'violeta chico' }, 'Regalo especial') : null,
        enlace('Ver preferencias', () => ventana('Preferencias de ' + x.nombre, verPistas(x.pistas || [], x.nombre)))]));
    const mostrarNucleo = (n) => {
      if (!n.sorteado) return zona.replaceChildren(h('p', { class: 'suave' }, 'Todavía no se hizo el sorteo.'));
      if (!n.revelado) {
        const boton = h('button', { type: 'button', class: 'boton', style: 'align-self: flex-start',
          onclick: () => ejecutar(boton, aviso, async () => mostrarNucleo(await pedir('nucleo', { ...acceso, revelar: true }))) }, 'Revelar las asignaciones de mi familia');
        return zona.replaceChildren(h('p', { class: 'suave chico' }, 'Revelalas en un lugar privado. Después las vas a ver directo.'), boton, aviso);
      }
      zona.replaceChildren(...(n.regalos.length ? n.regalos.map(fila) : [h('p', { class: 'suave' }, 'Nadie de tu familia tiene asignación en este sorteo.')]));
    };
    return { zona, cargar: () => pedir('nucleo', acceso).then(mostrarNucleo, (error) => zona.replaceChildren(h('p', { class: 'rojo' }, error.message))) };
  }

  // Mi regalo o el de un familiar que gestiono: uno por vez, igual que en Mensajes.
  const miRegalo = h('div', { class: 'grupo' }, regalosDe(yo, true), (yo.especiales || []).map(filaEspecial));
  const deFamilia = yo.aCargo.filter((n) => n.regala).map((n) => [n.nombre, regalosDe(n, false)]);
  const elegirRegalo = h('div', { class: 'grupo' });
  function verRegalo(i) {
    miRegalo.hidden = i >= 0;
    deFamilia.forEach(([, z], j) => { z.hidden = j !== i; });
    const opcion = (valor, texto, activo) => h('button', { type: 'button', 'aria-pressed': String(activo), onclick: () => verRegalo(valor) }, texto);
    elegirRegalo.replaceChildren(
      h('p', { class: 'suave chico' }, '¿Qué querés consultar?'),
      h('div', { class: 'seg' }, opcion(-1, 'Mi regalo', i < 0), opcion(0, 'Mi familia', i >= 0)),
      i >= 0 ? h('div', { class: 'seg' }, deFamilia.map(([n], j) => opcion(j, n, j === i))) : null);
  }
  if (deFamilia.length) verRegalo(-1);
  const robar = yo.evento.ocasion === 'robar';
  const regalo = h('main', {}, h('div', { class: 'columna' },
    h('h2', {}, robar ? 'Mi turno' : 'A quién le regalo'),
    robar ? vistaTurno() : [deFamilia.length ? elegirRegalo : null, miRegalo, deFamilia.map(([, z]) => z), deOtro]));

  /** Robar regalos: mi turno (y el de los menores a cargo), las reglas y la partida a la vista. */
  function vistaTurno() {
    const j = yo.juego;
    const reglas = [h('h3', {}, 'Cómo se juega'), h('ul', { class: 'reglas-robar' }, REGLAS_ROBAR.map((t) => h('li', {}, t)))];
    if (!j) return h('div', { class: 'grupo' }, h('div', { class: 'caja' }, dib(), h('p', {}, 'Todavía no se sortearon los turnos.')), reglas);
    const n = (pid) => j.turnos.findIndex((t) => t.id === pid) + 1;
    const mios = [yo.persona, ...yo.aCargo.map((x) => x.persona)];
    return h('div', { class: 'grupo' },
      h('div', { class: 'caja' }, h('p', { class: 'suave' }, 'Tu turno'), h('p', { class: 'nombre' }, h('span', { class: 'num' }, n(yo.persona)), ' de ', h('span', { class: 'num' }, j.turnos.length)),
        yo.aCargo.map((x) => n(x.persona) ? h('p', { class: 'suave chico' }, x.nombre + ': turno ', h('span', { class: 'num' }, n(x.persona))) : null)),
      reglas,
      h('div', { class: 'cab' }, h('h3', {}, 'La partida'), enlace('Actualizar', navegar)),
      tablero(j, mios, null));
  }
  const preferencias = h('main', { hidden: true }, h('div', { class: 'columna' },
    h('div', {}, h('h2', {}, 'Mis preferencias'), h('p', { class: 'suave chico' }, 'Contale a yori qué te gusta. Todo es opcional.')),
    propia,
    chicos ? [h('h2', { style: 'margin-top: 18px' }, 'A tu cargo'), barra, paneles] : null));
  const nucleo = yo.familia && !robar ? vistaNucleo() : null;
  const familia = !nucleo ? null : h('main', { hidden: true }, h('div', { class: 'columna' },
    h('h2', {}, 'Mi familia'),
    yo.miFamilia.length ? h('p', { class: 'suave' }, yo.miFamilia.join(', ')) : null,
    nucleo.zona));

  const charla = yo.sorteado && !robar ? vistaMensajes() : null;
  const mensajes = !charla ? null : h('main', { hidden: true }, h('div', { class: 'columna' }, h('h2', {}, 'Mensajes'), charla.zona));
  const secciones = [[robar ? 'Mi turno' : 'A quién le regalo', regalo], ['Mis preferencias', preferencias], familia ? ['Mi familia', familia, nucleo.cargar] : null,
    charla ? [h('span', {}, 'Mensajes', charla.contador), mensajes, charla.cargar] : null].filter(Boolean);
  const vistas = h('div', { class: 'pestanas', role: 'tablist', 'aria-label': 'Secciones' });
  const cargadas = new Set();
  for (const [rotulo, vista, alAbrir] of secciones) {
    vistas.append(h('button', { type: 'button', class: 'enlace', role: 'tab', 'aria-selected': String(vista === regalo), onclick: (ev) => {
      for (const [, v] of secciones) v.hidden = v !== vista;
      for (const b of vistas.children) b.setAttribute('aria-selected', String(b === ev.currentTarget));
      if (alAbrir && !cargadas.has(vista)) { cargadas.add(vista); alAbrir(); }
    } }, rotulo));
  }
  const saludo = !yo.reinicio && !yo.mailPropuesto ? null : h('div', { class: 'columna avisos' },
    yo.reinicio ? h('p', { class: 'ambar chico' }, `Tu acceso se reinició el ${fechaCorta(yo.reinicio)} a las ${yo.reinicio.slice(11)}. Si no lo pediste, consultale a quien organiza.`) : null,
    yo.mailPropuesto ? avisoMail() : null);

  /** Mensajes anónimos: con quien le regalo (sabe que es su Amigo Invisible, no quién) y con mi Amigo Invisible. */
  function vistaMensajes() {
    const zona = h('div', { class: 'grupo' }, h('p', { class: 'suave' }, 'Cargando…'));
    const contador = h('span', { class: 'contador num', hidden: true });
    let hilos = [];
    const contar = () => {
      const n = hilos.reduce((t, x) => t + x.sinLeer, 0);
      contador.textContent = String(n);
      contador.hidden = !n;
    };
    const fila = (x) => h('button', { type: 'button', class: 'fila', onclick: () => abrirHilo(x) },
      h('span', {}, x.titulo,
        x.especial && x.lado === 'regala' ? h('span', { class: 'violeta' }, ' · Regalo especial') : null),
      h('span', { class: 'suave' }, x.sinLeer ? h('span', { class: 'contador num' }, String(x.sinLeer)) : null, icono('seguir')));
    // Mis mensajes o los de un familiar que gestiono: nunca mezclados.
    let quien = '';
    const suyos = () => hilos.filter((x) => (x.para || '') === quien);
    const sinLeerDe = (xs) => xs.reduce((t, x) => t + x.sinLeer, 0);
    const marcaN = (n) => n ? h('span', { class: 'contador num' }, String(n)) : null;
    const grupo = (lado, titulo, nota) => {
      const xs = suyos().filter((x) => x.lado === lado);
      return xs.length ? h('div', { class: 'grupo' }, h('h3', {}, titulo), h('p', { class: 'suave chico' }, nota), xs.map(fila)) : null;
    };
    const lista = () => {
      const familia = [...new Set(hilos.map((x) => x.para).filter(Boolean))];
      const elegir = (nuevo) => { quien = nuevo; lista(); };
      const opcion = (valor, texto, xs) => h('button', { type: 'button', 'aria-pressed': String(quien === valor), onclick: () => elegir(valor) }, texto, marcaN(sinLeerDe(xs)));
      zona.replaceChildren(
        familia.length ? h('div', { class: 'grupo' },
          h('p', { class: 'suave chico' }, '¿Qué querés consultar?'),
          h('div', { class: 'seg' },
            opcion('', 'Mis mensajes', hilos.filter((x) => !x.para)),
            h('button', { type: 'button', 'aria-pressed': String(quien !== ''), onclick: () => elegir(familia[0]) }, 'Mi familia', marcaN(sinLeerDe(hilos.filter((x) => x.para))))),
          quien ? h('div', { class: 'seg' }, familia.map((n) => opcion(n, n, hilos.filter((x) => x.para === n)))) : null) : null,
        grupo('regala', quien ? `Con quien le regala ${quien}` : 'Con quien le regalás', 'Preguntale talles, gustos o lo que necesites. No sabe quién le escribe.'),
        grupo('recibe', quien ? `El Amigo Invisible de ${quien}` : 'Tu Amigo Invisible', 'Escribe sin decir quién es. Respondé acá.'),
        suyos().length ? null : h('p', { class: 'suave' }, 'Todavía no hay conversaciones.'));
    };
    const cargar = () => pedir('mensajes', acceso).then((r) => { hilos = r.hilos; contar(); lista(); },
      (error) => zona.replaceChildren(h('p', { class: 'rojo' }, error.message)));

    function abrirHilo(x) {
      const aviso = zonaAviso();
      const charla = h('div', { class: 'charla' }, h('p', { class: 'suave' }, 'Cargando…'));
      const otro = x.lado === 'regala' ? x.titulo : x.especial ? 'Regalo especial' : 'Amigo Invisible';
      const pintar = (mensajes) => {
        charla.replaceChildren(...(mensajes.length ? mensajes.map((m) => h('div', { class: 'burbuja' + (m.mio ? ' mia' : '') },
          h('p', { class: 'chico suave' }, m.mio ? 'Vos' : otro, ' · ', h('span', { class: 'num' }, `${fechaCorta(m.fecha)} ${m.fecha.slice(11)}`)),
          h('p', { class: 'texto' }, m.texto))) : [h('p', { class: 'suave' }, x.lado === 'regala' ? 'Escribile el primer mensaje.' : 'Todavía no hay mensajes.')]));
        x.sinLeer = 0;
        contar();
      };
      const texto = h('textarea', { name: 'texto', maxlength: 500, 'aria-label': 'Mensaje', placeholder: x.lado === 'regala' ? '¿Qué talle de remera usás?' : 'Escribí tu respuesta' });
      zona.replaceChildren(
        Object.assign(enlace('← Volver', () => { lista(); }), { style: 'align-self: flex-start' }),
        h('h3', {}, x.lado === 'regala' ? 'Con ' + x.titulo : x.titulo, x.para ? h('span', { class: 'suave' }, (x.lado === 'regala' ? ' · regala ' : ' · para ') + x.para) : null),
        h('p', { class: 'suave chico' }, x.lado === 'regala' ? 'Tu nombre no aparece en ningún mensaje ni aviso.' : 'Quien te escribe no se identifica. Vos tampoco necesitás decir nada más que tu respuesta.'),
        charla,
        editable ? formulario(aviso, async (d) => {
          const r = await pedir('escribir', { ...acceso, clave: x.clave, texto: d.texto });
          texto.value = '';
          pintar(r.mensajes);
        }, texto, aviso, enviar('Enviar')) : h('p', { class: 'suave chico' }, 'El evento ya pasó.'));
      pedir('hilo', { ...acceso, clave: x.clave }).then((r) => pintar(r.mensajes), (error) => charla.replaceChildren(h('p', { class: 'rojo' }, error.message)));
    }
    cargar();
    return { zona, contador, cargar };
  }

  /** Vincula un chat de Telegram: ahí llegan el regalo, el link y los mensajes, que se contestan desde el chat. */
  function ventanaTelegram() {
    const zona = h('div', { class: 'grupo' }, h('p', { class: 'suave' }, 'Preparando…'));
    ventana('Conectar Telegram',
      h('p', { class: 'suave chico' }, 'En Telegram vas a recibir a quién le regalás, el link a yori y los mensajes de tu Amigo Invisible completos, y los vas a poder contestar desde ahí.'),
      zona);
    pedir('conectarTelegram', acceso).then(({ url }) => zona.replaceChildren(
      h('a', { class: 'boton', href: url, target: '_blank', rel: 'noopener', style: 'align-self: flex-start' }, 'Abrir Telegram'),
      h('p', { class: 'suave chico' }, 'En el chat tocá "Iniciar". El link vence en 30 minutos.')),
    (error) => zona.replaceChildren(h('p', { class: 'rojo' }, error.message)));
  }

  /** Contraseña opcional para volver a entrar con mail y contraseña desde el link del grupo. */
  function ventanaClave() {
    const aviso = zonaAviso();
    const cerrarla = ventana(yo.conClave ? 'Cambiar contraseña' : 'Crear contraseña',
      h('p', { class: 'suave chico' }, 'Con tu mail y esta contraseña vas a poder entrar desde el link del grupo, sin pedir PIN. Mínimo 8 caracteres.'),
      formulario(aviso, async (d) => {
        if (d.clave !== d.repetir) throw new Error('Las contraseñas no coinciden.');
        await pedir('guardarClave', { ...acceso, clave: d.clave });
        yo.conClave = true;
        aviso.decir('Contraseña guardada.', 'verde');
      },
        campo('Contraseña', h('input', { name: 'clave', type: 'password', maxlength: 100, autocomplete: 'new-password' })),
        campo('Repetir contraseña', h('input', { name: 'repetir', type: 'password', maxlength: 100, autocomplete: 'new-password' })),
        aviso, enviar('Guardar contraseña')));
    return cerrarla;
  }

  // Si también organiza este sorteo, el sorteo vive en Administro y se cambia de rol desde el encabezado.
  const admin = sesiones.find((x) => x.id === id && x.admin);
  marcoGlobal(admin ? 'administro' : 'participo', [
    h('div', { class: 'fijo' },
      cabeceraSorteo(id, admin ? 'administro' : 'participo',
        { nombre: yo.evento.nombre, ocasion: yo.evento.ocasion || 'navidad', fecha: yo.evento.fecha, estado: yo.sorteado ? 'sorteado' : 'abierto' },
        admin ? ['Administrar', `#/a/${id}/${admin.token}`] : null),
      vistas),
    saludo, regalo, preferencias, familia, mensajes,
    h('div', { class: 'acciones chico pie-sorteo' },
      enlace('Detalles del evento', () => ventana(yo.evento.nombre, h('p', { class: 'suave' }, 'Organiza ' + yo.organizador + '.'), datosEvento(yo.evento), calendario(yo.evento))),
      enlace(yo.conClave ? 'Cambiar contraseña' : 'Crear contraseña', ventanaClave),
      enlace('Conectar Telegram', ventanaTelegram),
      enlace('Salir del sorteo', () => salirDe(yo)))], 'mio');
  // Desde el aviso por mail o desde Mi Perfil: abre directo la pestaña pedida.
  if (abrirEn === 'mensajes' && mensajes) [...vistas.children].at(-1).click();
  if (abrirEn === 'preferencias') vistas.children[1]?.click();
}

/* ---------- Link familiar ---------- */

async function pantallaFamilia(id, token, vigente) {
  cargando();
  const ver = (revelar) => pedir('familia', { id, token, revelar });
  const f = await ver(false);
  if (!vigente()) return;
  const adultos = f.miembros.filter((m) => m.tipo === 'adulto').map((m) => m.nombre);
  recordar({ id, persona: 'familia', familia: true, token, encuentro: f.encuentro, fecha: f.fecha, ocasion: f.ocasion, estado: f.sorteado ? 'sorteado' : 'abierto', nombre: adultos.join(' y ') });
  const zona = h('div', { class: 'grupo' });
  const dib = (estilo) => NAVIDAD.decoracion ? imagen('flota', NAVIDAD.regalo, estilo) : null;

  function mostrar(d, recien) {
    zona.replaceChildren(recien ? rafaga() : null, ...d.regalos.flatMap((x) => x.a.map((y) => h('div', { class: 'tarjeta' + (recien ? ' entra' : '') },
      h('p', { style: 'display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 16px' },
        h('span', {}, x.de), icono('flecha'), h('b', { style: 'font-weight: 600' }, y.nombre), y.especial ? h('span', { class: 'violeta chico' }, 'Regalo especial') : null),
      h('details', {}, h('summary', {}, 'Sus preferencias'), verPistas(y.pistas || [], y.nombre))))),
      enlace('Ocultar', () => zona.replaceChildren(h('button', { type: 'button', class: 'especial', onclick: () => mostrar(d, false) },
        dib('width: 44px'), h('span', {}, h('b', {}, 'Los regalos de la familia'), h('span', { class: 'chico suave' }, 'Tocá para verlos')), icono('seguir')))));
  }

  if (!f.sorteado) zona.append(h('div', { class: 'caja' }, dib(), h('p', {}, 'Todavía no se hizo el sorteo.')));
  else if (f.revelado) mostrar(f, false);
  else {
    const aviso = zonaAviso();
    let reloj;
    const abrir = () => ejecutar(boton, aviso, async () => { boton.classList.remove('tocando'); mostrar(await ver(true), true); });
    const soltar = () => { clearTimeout(reloj); boton.classList.remove('tocando'); };
    const boton = h('button', {
      type: 'button', class: 'boton mantener',
      onpointerdown: () => { if (boton.disabled) return; boton.classList.add('tocando'); clearTimeout(reloj); reloj = setTimeout(abrir, 900); },
      onpointerup: soltar, onpointerleave: soltar, onpointercancel: soltar, oncontextmenu: (e) => e.preventDefault(),
      onkeydown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); abrir(); } }
    }, h('i'), h('span', {}, 'Mantener para revelar'));
    zona.append(h('div', { class: 'caja' }, dib(), h('h2', {}, 'Los regalos de tu familia están listos'),
      h('p', { class: 'suave chico' }, 'Revelalos cuando nadie más esté mirando. Después se ven directo.'), boton, aviso));
  }

  const admin = sesiones.find((x) => x.id === id && x.admin);
  marcoGlobal(admin ? 'administro' : 'participo', [
    h('div', { class: 'fijo' }, cabeceraSorteo(id, admin ? 'administro' : 'participo', { nombre: f.encuentro, ocasion: f.ocasion, fecha: f.fecha, estado: f.sorteado ? 'sorteado' : 'abierto' },
      admin ? ['Administrar', `#/a/${id}/${admin.token}`] : null)),
    h('div', { class: 'columna', style: 'max-width: 520px' },
      h('div', {}, h('h2', {}, 'Familia de ' + adultos.join(' y ')), h('p', { class: 'suave' }, f.miembros.map((m) => m.nombre).join(', ') + '.')),
      zona)]);
}

navegar();
