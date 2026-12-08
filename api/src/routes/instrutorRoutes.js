const { Router } = require('express');
const controller = require('../controllers/InstrutorController');
const { auth } = require('../middlewares/auth');
const { upload } = require('../middlewares/uploadMiddleware');
const router = Router();
// Consultas públicas; alterações exigem token JWT.
router.get('/instrutores', controller.list);
router.get('/instrutores/:id', controller.get);
router.post('/instrutores', auth, upload.single('foto'), controller.create);
router.put('/instrutores/:id', auth, upload.single('foto'), controller.update);
router.delete('/instrutores/:id', auth, controller.remove);
module.exports = router;
