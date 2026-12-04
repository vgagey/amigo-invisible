'use strict';
// Ambientación de la experiencia. Con decoracion: false desaparecen los adornos
// sin afectar la marca ni el funcionamiento.
const NAVIDAD = {
  nombre: 'Navidad',
  titulo: 'Compartí la magia de regalar.',
  frase: '¡Organicemos un regalo entre todos!',
  fecha: '12-24',
  decoracion: true,
  regalo: 'navidad/regalo-violeta.svg',
  regaloAzul: 'navidad/regalo-azul.svg',
  estrella: 'navidad/estrella.svg',
  copo: 'navidad/copo.svg'
};

// Modalidades de juego (la clave es la ocasión guardada en el servidor). Definen nombre, reglas, dibujo y la propuesta al crear.
const OCASIONES = {
  navidad: {
    nombre: 'Familiar', evento: 'Navidad en familia', dibujo: 'img/arbol.svg', fecha: '12-24', presupuesto: 30000,
    descripcion: 'Toda la familia en un sorteo, con parejas, hijos y menores a cargo.',
    reglas: ['Cada adulto regala a un adulto y a un niño, o adultos entre sí y niños entre sí.', 'Cargás las familias una vez: yori propone que parejas, padres e hijos no se regalen entre sí.', 'Los menores quedan a cargo de un adulto, que ve su regalo y sus mensajes.', 'Podés sumar regalos especiales, aparte del sorteo.', 'Hacen falta al menos 3 adultos.'],
    mensaje: '¡Llega la Navidad! Este año nos regalamos entre todos: entrá, mirá a quién te toca sorprender y dejá tus pistas para que acierten con lo tuyo.'
  },
  amigo: {
    nombre: 'Amigo Invisible', evento: 'Amigo Invisible', dibujo: 'img/sobre.svg', presupuesto: 20000,
    descripcion: 'El clásico: cada persona saca un nombre y le regala en secreto.',
    reglas: ['Cada persona le regala a otra, en secreto.', 'Podés marcar quién no le regala a quién.', 'Con mensajes anónimos se preguntan talles y gustos.'],
    mensaje: '¡Armamos un Amigo Invisible! Entrá, descubrí a quién le regalás y contá qué te gustaría recibir. Nadie sabe quién te regala hasta el día del encuentro.'
  },
  oficina: {
    nombre: 'Oficina', evento: 'Regalos en la oficina', dibujo: 'img/oficina.svg', presupuesto: 15000,
    descripcion: 'Para el equipo: fin de año o un día especial. Un detalle simple alcanza.',
    reglas: ['Cada persona le regala a otra del equipo, en secreto.', 'Un detalle simple alcanza: el monto sugerido es bajo.', 'Podés marcar quién no le regala a quién.'],
    mensaje: '¡Celebremos juntos en la oficina! Entrá, mirá a quién le regalás y dejá un par de pistas. Un detalle simple alcanza para alegrar el día.'
  },
  distancia: {
    nombre: 'A distancia', evento: 'Amigo Invisible a distancia', dibujo: 'img/distancia.svg', presupuesto: 20000, direccion: true,
    descripcion: 'Para quienes viven lejos: cada uno deja su dirección y el regalo llega por envío.',
    reglas: ['Cada persona le regala a otra, en secreto.', 'Cada uno deja su dirección de envío; solo la ve quien le regala.', 'Podés marcar quién no le regala a quién.'],
    mensaje: '¡Nos regalamos aunque estemos lejos! Entrá, mirá a quién le regalás y dejá tu dirección de envío en tus preferencias para que el regalo te llegue a casa.'
  }
};
// Robar regalos no tiene asignaciones: se sortea el orden de turnos y se juega en el encuentro.
OCASIONES.robar = {
  nombre: 'Robar regalos', evento: 'Robar regalos', dibujo: 'img/robar.svg', presupuesto: 15000,
  descripcion: 'Cada uno trae un regalo y se juega por turnos: abrís uno nuevo o le robás uno a otro.',
  mensaje: '¡Jugamos a Robar regalos! Traé un regalo envuelto. En el encuentro, por turnos, cada uno abre uno nuevo o le roba uno a otro. Entrá para ver tu turno.'
};
const REGLAS_ROBAR = [
  'Cada uno trae un regalo envuelto, del monto acordado.',
  'En tu turno abrís un regalo nuevo o le robás uno ya abierto a otra persona.',
  'A quien le roban, vuelve a jugar: abre uno nuevo o roba otro, pero no el que le acaban de sacar.',
  'Un regalo se roba hasta 3 veces; después queda fijo.',
  'Termina cuando se abre el último regalo.'
];
OCASIONES.robar.reglas = REGLAS_ROBAR;
const ocasionDe = (x) => OCASIONES[x] || OCASIONES.navidad;
