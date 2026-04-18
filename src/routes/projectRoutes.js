const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middlewares/auth');

router.use(authMiddleware);

// Project Management
router.post('/projects', projectController.createProject);
router.get('/projects', projectController.getSubscribedProjects);
router.get('/projects/:id', projectController.getProject);
router.patch('/projects/:id', projectController.updateProject);
router.delete('/projects/:id', projectController.deleteProject);

// Project Members
router.get('/projects/:id/members', projectController.getMembers);
router.post('/projects/:id/members', projectController.addMember);
router.delete('/projects/:id/members/me', projectController.quitProject);
router.delete('/projects/:id/members/:userId', projectController.kickMember);

// Project Tasks (Consolidated here to avoid route mounting issues)
router.get('/projects/:id/tasks', taskController.getProjectTasks);
router.post('/projects/:id/tasks', taskController.createTask);

// AI Suggestions
router.post('/projects/:id/suggest-tasks', projectController.suggestTasks);
router.post('/projects/:id/suggestions/:suggestionId/accept', projectController.acceptSuggestion);
router.post('/projects/:id/suggestions/:suggestionId/reject', projectController.rejectSuggestion);

module.exports = router;
