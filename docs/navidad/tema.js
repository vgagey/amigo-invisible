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

// Ocasiones que se pueden organizar. Definen nombre, dibujo y la propuesta de mensaje y monto al crear.
const OCASIONES = {
  navidad: {
    nombre: 'Navidad', evento: 'Navidad en familia', dibujo: 'img/arbol.svg', fecha: '12-24', presupuesto: 30000,
    mensaje: '¡Llega la Navidad! Este año nos regalamos entre todos: entrá, mirá a quién te toca sorprender y dejá tus pistas para que acierten con lo tuyo.'
  },
  amigo: {
    nombre: 'Amigo Invisible', evento: 'Amigo Invisible', dibujo: 'img/sobre.svg', presupuesto: 20000,
    mensaje: '¡Armamos un Amigo Invisible! Entrá, descubrí a quién le regalás y contá qué te gustaría recibir. Nadie sabe quién te regala hasta el día del encuentro.'
  },
  oficina: {
    nombre: 'Días especiales en la oficina', evento: 'Regalos en la oficina', dibujo: 'img/oficina.svg', presupuesto: 15000,
    mensaje: '¡Celebremos juntos en la oficina! Entrá, mirá a quién le regalás y dejá un par de pistas. Un detalle simple alcanza para alegrar el día.'
  }
};
const ocasionDe = (x) => OCASIONES[x] || OCASIONES.navidad;
