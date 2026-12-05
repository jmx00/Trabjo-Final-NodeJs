const express = require('express');
const controller = require('../controllers/personal-controller');
const asyncHandler = require('../utils/async-handler');
const router = express.Router();

router.get('/usuarios/reporte', asyncHandler(controller.reportPeople));
router.get('/usuarios', asyncHandler(controller.people));
router.get('/usuarios/:id', asyncHandler(controller.person));
router.post('/usuarios', asyncHandler(controller.createPerson));
router.put('/usuarios/:id', asyncHandler(controller.updatePerson));
router.delete('/usuarios/:id', asyncHandler(controller.deletePerson));

router.get('/telefonos', asyncHandler(controller.phones));
router.get('/telefonos/usuario/:usuarioId', asyncHandler(controller.phonesByPerson));
router.post('/telefonos', asyncHandler(controller.createPhone));
router.put('/telefonos/:id', asyncHandler(controller.updatePhone));
router.delete('/telefonos/:id', asyncHandler(controller.deletePhone));

router.get('/redes-sociales', asyncHandler(controller.socialNetworks));
router.post('/redes-sociales', asyncHandler(controller.createSocialNetwork));
router.put('/redes-sociales/:id', asyncHandler(controller.updateSocialNetwork));
router.delete('/redes-sociales/:id', asyncHandler(controller.deleteSocialNetwork));

router.get('/perfiles-sociales', asyncHandler(controller.profiles));
router.get('/perfiles-sociales/usuario/:usuarioId', asyncHandler(controller.profilesByPerson));
router.post('/perfiles-sociales', asyncHandler(controller.createProfile));
router.put('/perfiles-sociales/:redSocialId/:usuarioId', asyncHandler(controller.updateProfile));
router.delete('/perfiles-sociales/:redSocialId/:usuarioId', asyncHandler(controller.deleteProfile));

module.exports = router;
