const service = require('../services/personal-service');

module.exports = {
  people: async (req, res) => res.json({ usuarios: await service.people() }),
  person: async (req, res) => res.json({ usuario: await service.person(req.params.id) }),
  createPerson: async (req, res) => res.status(201).json({ usuario: await service.createPerson(req.body) }),
  updatePerson: async (req, res) => res.json({ usuario: await service.updatePerson(req.params.id, req.body) }),
  deletePerson: async (req, res) => res.json(await service.deletePerson(req.params.id)),
  reportPeople: async (req, res) => res.json({ usuarios: await service.reportPeople() }),
  phones: async (req, res) => res.json({ telefonos: await service.phones() }),
  phonesByPerson: async (req, res) => res.json({ telefonos: await service.phones(req.params.usuarioId) }),
  createPhone: async (req, res) => res.status(201).json({ telefono: await service.createPhone(req.body) }),
  updatePhone: async (req, res) => res.json({ telefono: await service.updatePhone(req.params.id, req.body) }),
  deletePhone: async (req, res) => res.json(await service.deletePhone(req.params.id)),
  socialNetworks: async (req, res) => res.json({ redesSociales: await service.socialNetworks() }),
  createSocialNetwork: async (req, res) => res.status(201).json({ redSocial: await service.createSocialNetwork(req.body) }),
  updateSocialNetwork: async (req, res) => res.json({ redSocial: await service.updateSocialNetwork(req.params.id, req.body) }),
  deleteSocialNetwork: async (req, res) => res.json(await service.deleteSocialNetwork(req.params.id)),
  profiles: async (req, res) => res.json({ perfilesSociales: await service.profiles() }),
  profilesByPerson: async (req, res) => res.json({ perfilesSociales: await service.profiles(req.params.usuarioId) }),
  createProfile: async (req, res) => res.status(201).json({ perfilSocial: await service.createProfile(req.body) }),
  updateProfile: async (req, res) => res.json({
    perfilSocial: await service.updateProfile(req.params.redSocialId, req.params.usuarioId, req.body)
  }),
  deleteProfile: async (req, res) => res.json(
    await service.deleteProfile(req.params.redSocialId, req.params.usuarioId)
  )
};
