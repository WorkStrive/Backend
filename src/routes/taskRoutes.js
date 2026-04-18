const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middlewares/auth');

router.use(authMiddleware);

// Global Task management (not tied to a specific project context in the URL)
router.get('/tasks', taskController.getAllTasks);
router.get('/tasks/:id', taskController.getTask);
router.patch('/tasks/:id', taskController.updateTask);
router.delete('/tasks/:id', taskController.deleteTask);

module.exports = router;
