const { text, date, age } = require('../utils/validation');

class Person {
  #id;
  #nombres;
  #apellidos;
  #fechaNacimiento;
  #ciudad;
  #estado;

  constructor({ id, nombres, apellidos, fecha_nacimiento, ciudad, estado = true }) {
    this.#id = id;
    this.nombres = nombres;
    this.apellidos = apellidos;
    this.fechaNacimiento = fecha_nacimiento;
    this.ciudad = ciudad;
    this.estado = estado;
  }

  get id() { return this.#id; }
  get nombres() { return this.#nombres; }
  set nombres(value) { this.#nombres = text(value, 'nombres'); }
  get apellidos() { return this.#apellidos; }
  set apellidos(value) { this.#apellidos = text(value, 'apellidos'); }
  get fechaNacimiento() { return this.#fechaNacimiento; }
  set fechaNacimiento(value) { this.#fechaNacimiento = date(value); }
  get ciudad() { return this.#ciudad; }
  set ciudad(value) { this.#ciudad = text(value, 'ciudad'); }
  get estado() { return this.#estado; }
  set estado(value) {
    if (typeof value !== 'boolean') throw new TypeError('estado debe ser booleano');
    this.#estado = value;
  }

  toJSON() {
    return {
      id: this.id,
      nombres: this.nombres,
      apellidos: this.apellidos,
      fechaNacimiento: this.fechaNacimiento,
      edad: age(this.fechaNacimiento),
      ciudad: this.ciudad,
      estado: this.estado
    };
  }
}

module.exports = Person;
