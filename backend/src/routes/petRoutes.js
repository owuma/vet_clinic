const express = require('express');
const router = express.Router();
const petController = require('../controllers/petController');

// 1. Статистика и справочники
router.get('/stats', petController.getStats);
router.get('/kinds', petController.getKinds);
router.get('/doctors', petController.getDoctors);

// 2. Приемы (СНАЧАЛА upcoming, ПОТОМ все остальные)
router.get('/appointments/upcoming', petController.getUpcomingAppointments); 
router.get('/appointments', petController.getAllAppointments);
router.post('/appointments', petController.createAppointment);
router.delete('/appointments/:id', petController.deleteAppointment);

// 3. Питомцы
router.get('/', petController.getAllPets);
router.post('/register-full', petController.registerFull);

module.exports = router;