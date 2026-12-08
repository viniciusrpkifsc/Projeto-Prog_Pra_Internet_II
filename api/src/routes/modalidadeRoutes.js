const { Router } = require('express');
const controller = require('../controllers/ModalidadeController');
const { auth } = require('../middlewares/auth');
const router = Router();
// Consultas públicas; alterações exigem token JWT.
router.get('/modalidades', controller.list);
router.get('/modalidades/:id', controller.get);
router.post('/modalidades', auth, controller.create);
router.put('/modalidades/:id', auth, controller.update);
router.delete('/modalidades/:id', auth, controller.remove);
module.exports = router;
