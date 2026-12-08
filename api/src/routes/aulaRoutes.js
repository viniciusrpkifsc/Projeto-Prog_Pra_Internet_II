const { Router } = require('express');
const controller = require('../controllers/AulaController');
const { auth } = require('../middlewares/auth');
const router = Router();
// Consultas públicas; alterações exigem token JWT.
router.get('/aulas', controller.list);
router.get('/aulas/:id', controller.get);
router.post('/aulas', auth, controller.create);
router.put('/aulas/:id', auth, controller.update);
router.delete('/aulas/:id', auth, controller.remove);
module.exports = router;
