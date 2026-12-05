const { phone, phoneType, id: validateId } = require('../utils/validation');

class Phone {
  #id;
  #usuarioId;
  #numero;
  #tipo;
  #activo;

  constructor({ id, usuarioId, numero, tipo, activo }) {
    this.#id = id === undefined ? undefined : validateId(id, 'id');
    this.#usuarioId = validateId(usuarioId, 'usuarioId');
    this.numero = numero;
    this.tipo = tipo;
    this.activo = activo;
  }

  get id() { return this.#id; }
  get usuarioId() { return this.#usuarioId; }
  get numero() { return this.#numero; }
  set numero(value) { this.#numero = phone(value); }
  get tipo() { return this.#tipo; }
  set tipo(value) { this.#tipo = phoneType(value); }
  get activo() { return this.#activo; }
  set activo(value) {
    if (typeof value !== 'boolean') throw new TypeError('activo debe ser booleano');
    this.#activo = value;
  }

  toJSON() {
    return { id: this.id, usuarioId: this.usuarioId, numero: this.numero, tipo: this.tipo, activo: this.activo };
  }
}

module.exports = Phone;
