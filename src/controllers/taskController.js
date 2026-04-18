const prisma = require('../config/prisma');

// Helper to check permissions
const checkTaskPermissions = async (taskId, userId, allowedRoles) => {
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: { project: { include: { memberships: { where: { userId, quitAt: null } } } } }
    });
    if (!task) return null;

    const isCreator = task.createdBy === userId;
    const membership = task.project.memberships[0];
    const isAuthorized = isCreator || (membership && allowedRoles.includes(membership.role));

    return { task, isAuthorized };
};

exports.getProjectTasks = async (req, res) => {
    const { id } = req.params;
    const { page = 1, limit = 10, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);
    const projectId = parseInt(id);

    const where = { projectId, deletedAt: null };
    if (status === 'DONE') where.doneAt = { not: null };
    if (status === 'TODO') where.doneAt = null;

    try {
        const [tasks, total] = await Promise.all([
            prisma.task.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.task.count({ where }),
        ]);

        res.json({
            data: tasks.map(t => ({ ...t, title: t.name, status: t.doneAt ? 'DONE' : 'TODO' })),
            meta: { total, page: parseInt(page), limit: parseInt(limit) },
        });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.getAllTasks = async (req, res) => {
    const { page = 1, limit = 10, status, project } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {
        deletedAt: null,
        project: { memberships: { some: { userId: req.userId, quitAt: null } } }
    };
    if (project) where.projectId = parseInt(project);
    if (status === 'DONE') where.doneAt = { not: null };
    if (status === 'TODO') where.doneAt = null;

    try {
        const [tasks, total] = await Promise.all([
            prisma.task.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.task.count({ where }),
        ]);

        res.json({
            data: tasks.map(t => ({ ...t, title: t.name, status: t.doneAt ? 'DONE' : 'TODO' })),
            meta: { total, page: parseInt(page), limit: parseInt(limit) },
        });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.getTask = async (req, res) => {
    const { id } = req.params;
    try {
        const task = await prisma.task.findFirst({
            where: { id: parseInt(id), deletedAt: null },
        });
        if (!task) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
        res.json({ ...task, title: task.name, status: task.doneAt ? 'DONE' : 'TODO' });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.createTask = async (req, res) => {
    const { id } = req.params;
    const { title, description, status, assignedToId } = req.body;
    const projectId = parseInt(id);

    try {
        const task = await prisma.task.create({
            data: {
                name: title,
                description,
                projectId,
                createdBy: req.userId,
                assignedToId: assignedToId ? parseInt(assignedToId) : null,
                doneAt: status === 'DONE' ? Math.floor(Date.now() / 1000) : null,
                doneBy: status === 'DONE' ? req.userId : null,
            },
        });
        res.status(201).json({ ...task, title: task.name, status: task.doneAt ? 'DONE' : 'TODO' });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.updateTask = async (req, res) => {
    const { id } = req.params;
    const { title, description, status, assignedToId } = req.body;
    const taskId = parseInt(id);

    try {
        const { task, isAuthorized } = await checkTaskPermissions(taskId, req.userId, ['OWNER', 'ADMIN', 'MEMBER']);
        if (!task) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
        if (!isAuthorized) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });

        const data = {};
        if (title) data.name = title;
        if (description !== undefined) data.description = description;
        if (assignedToId !== undefined) data.assignedToId = assignedToId ? parseInt(assignedToId) : null;

        if (status === 'DONE' && !task.doneAt) {
            data.doneAt = Math.floor(Date.now() / 1000);
            data.doneBy = req.userId;
        } else if (status === 'TODO' && task.doneAt) {
            data.doneAt = null;
            data.doneBy = null;
        }

        const updated = await prisma.task.update({
            where: { id: taskId },
            data,
        });
        res.json({ ...updated, title: updated.name, status: updated.doneAt ? 'DONE' : 'TODO' });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.deleteTask = async (req, res) => {
    const { id } = req.params;
    const taskId = parseInt(id);
    try {
        const { task, isAuthorized } = await checkTaskPermissions(taskId, req.userId, ['OWNER', 'ADMIN']);
        if (!task) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
        if (!isAuthorized) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only creator or project admin can delete' } });

        await prisma.task.update({
            where: { id: taskId },
            data: { deletedAt: Math.floor(Date.now() / 1000) },
        });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};
