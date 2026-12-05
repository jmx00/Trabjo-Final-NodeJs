const { text, id: validateId } = require('../utils/validation');

class SocialNetwork {
  #id;
  #nombre;

  constructor({ id, nombre }) {
    this.#id = id === undefined ? undefined : validateId(id, 'id');
    this.nombre = nombre;
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(value) { this.#nombre = text(value, 'nombre'); }

  toJSON() {
    return { id: this.id, nombre: this.nombre };
  }
}

module.exports = SocialNetwork;
