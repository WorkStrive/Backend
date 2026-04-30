const prisma = require('../config/prisma');
const axios = require('axios');
const { z } = require('zod');
const { PromptTemplate } = require('@langchain/core/prompts');
const { StructuredOutputParser } = require('@langchain/core/output_parsers');

const suggestionMemory = {}; // In-memory storage for AI context

const checkRole = async (projectId, userId, allowedRoles) => {
    const membership = await prisma.membership.findFirst({
        where: { projectId, userId, quitAt: null },
    });
    return membership && allowedRoles.includes(membership.role);
};

exports.createProject = async (req, res) => {
    const { name, description } = req.body;
    try {
        const project = await prisma.project.create({
            data: {
                name,
                description,
                ownerId: req.userId,
                memberships: {
                    create: { userId: req.userId, role: 'OWNER' },
                },
            },
        });
        res.status(201).json(project);
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.getSubscribedProjects = async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    try {
        const [memberships, total] = await Promise.all([
            prisma.membership.findMany({
                where: { userId: req.userId, quitAt: null },
                include: { project: true },
                skip,
                take,
            }),
            prisma.membership.count({ where: { userId: req.userId, quitAt: null } }),
        ]);

        res.json({
            data: memberships.map((m) => m.project),
            meta: { total, page: parseInt(page), limit: parseInt(limit) },
        });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.addMember = async (req, res) => {
    const { id } = req.params;
    const { email, role = 'MEMBER' } = req.body;
    const projectId = parseInt(id);

    try {
        const isAuthorized = await checkRole(projectId, req.userId, ['OWNER', 'ADMIN']);
        if (!isAuthorized) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only OWNER and ADMIN can add members' } });

        const userToAdd = await prisma.user.findUnique({ where: { email } });
        if (!userToAdd) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });

        const membership = await prisma.membership.upsert({
            where: { projectId_userId: { projectId, userId: userToAdd.id } },
            update: { role, quitAt: null },
            create: { projectId, userId: userToAdd.id, role },
        });
        res.status(201).json(membership);
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.quitProject = async (req, res) => {
    const { id } = req.params;
    const projectId = parseInt(id);
    try {
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (project.ownerId === req.userId) {
            return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Owner cannot quit. Delete the project instead.' } });
        }

        await prisma.membership.update({
            where: { projectId_userId: { projectId, userId: req.userId } },
            data: { quitAt: Math.floor(Date.now() / 1000) },
        });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.getMembers = async (req, res) => {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);
    const projectId = parseInt(id);

    try {
        const [memberships, total] = await Promise.all([
            prisma.membership.findMany({
                where: { projectId, quitAt: null },
                skip,
                take,
            }),
            prisma.membership.count({ where: { projectId, quitAt: null } }),
        ]);

        res.json({
            data: memberships,
            meta: { total, page: parseInt(page), limit: parseInt(limit) },
        });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.kickMember = async (req, res) => {
    const { id, userId } = req.params;
    const projectId = parseInt(id);
    const targetUserId = parseInt(userId);

    try {
        const isAuthorized = await checkRole(projectId, req.userId, ['OWNER', 'ADMIN']);
        if (!isAuthorized) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only OWNER and ADMIN can kick members' } });

        const targetMembership = await prisma.membership.findUnique({ where: { projectId_userId: { projectId, userId: targetUserId } } });
        if (targetMembership.role === 'OWNER') return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Cannot kick owner' } });

        await prisma.membership.update({
            where: { projectId_userId: { projectId, userId: targetUserId } },
            data: { quitAt: Math.floor(Date.now() / 1000) },
        });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.suggestTasks = async (req, res) => {
    const { id } = req.params;
    const projectId = parseInt(id);

    try {
        const project = await prisma.project.findUnique({
            where: { id: projectId },
            include: { tasks: { where: { deletedAt: null } } },
        });

        if (!project) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found' } });

        const existingTasks = project.tasks.map((t) => t.name).join(', ');
        const previousSuggestionsFromDB = await prisma.suggestedTask.findMany({
            where: { projectId },
            take: 10,
            orderBy: { suggestedAt: 'desc' },
        });
        const previousSuggestionsText = previousSuggestionsFromDB.map((t) => t.name).join(', ');

        const parser = StructuredOutputParser.fromZodSchema(
            z.object({
                suggestions: z.array(
                    z.object({
                        title: z.string().describe('Short task title'),
                        description: z.string().describe('Detailed task description'),
                    })
                ).length(3).describe('Exactly 3 task suggestions'),
            })
        );

        const formatInstructions = parser.getFormatInstructions();

        const promptTemplate = new PromptTemplate({
            template: `
                You are an AI project assistant.
                Project Name: {projectName}
                Project Description: {projectDescription}
                Existing Tasks: {existingTasks}
                Previously Suggested: {previousSuggestions}

                Task: Suggest exactly 3 new tasks for this project.
                Requirements:
                - Suggest exactly 3 new tasks.
                - Use "title" (not name) and "description" fields.
                - Avoid duplicates and repetitions.
                
                {formatInstructions}
            `,
            inputVariables: ["projectName", "projectDescription", "existingTasks", "previousSuggestions"],
            partialVariables: { formatInstructions },
        });

        let parsed = null;
        let attempts = 0;
        const maxAttempts = 3;

        while (attempts < maxAttempts && !parsed) {
            attempts++;
            const isFallback = (attempts > 1);
            const host = isFallback ? process.env.RAPIDAPI_FALLBACK_HOST : process.env.RAPIDAPI_HOST;
            const url = isFallback ? process.env.RAPIDAPI_FALLBACK_URL : `https://${host}/conversationgpt4-2`;

            try {
                const input = await promptTemplate.format({
                    projectName: project.name,
                    projectDescription: project.description || 'No description provided',
                    existingTasks: existingTasks || 'None',
                    previousSuggestions: previousSuggestionsText || 'None',
                });

                console.log(`AI suggestion attempt ${attempts} using ${host}...`);
                const response = await axios.post(
                    url,
                    {
                        messages: [{ role: "user", content: input }],
                        web_access: false,
                        ...(isFallback ? {} : { system_prompt: "", temperature: 0.9, max_tokens: 512 })
                    },
                    {
                        headers: {
                            'x-rapidapi-key': process.env.RAPIDAPI_KEY,
                            'x-rapidapi-host': host,
                            'Content-Type': 'application/json',
                        },
                    }
                );

                const aiOutput = response.data.result;
                console.log(`AI Output from ${host}:`, aiOutput.substring(0, 200) + "...");
                const result = await parser.parse(aiOutput);

                if (result.suggestions && Array.isArray(result.suggestions) && result.suggestions.length === 3) {
                    parsed = result;
                }
            } catch (err) {
                console.warn(`AI suggestion attempt ${attempts} failed (${err.response?.status || err.message})`);
                if (attempts === maxAttempts) {
                    return res.status(500).json({ error: { code: 'SERVER_ERROR', message: `AI failed after ${maxAttempts} attempts` } });
                }
            }
        }

        if (!parsed) {
            console.warn("AI failed completely. Using local fallback suggestions.");
            parsed = {
                suggestions: [
                    { title: "Define Project Milestones", description: "Break down the project into major phases and set deadlines for each." },
                    { title: "Setup CI/CD Pipeline", description: "Automate your testing and deployment process for better reliability." },
                    { title: "Write Documentation", description: "Initial setup for README and technical documentation for the team." }
                ]
            };
        }

        const savedSuggestions = await Promise.all(
            parsed.suggestions.map((s) =>
                prisma.suggestedTask.create({
                    data: {
                        name: s.title || s.name,
                        description: s.description,
                        projectId: projectId,
                        userId: req.userId,
                        status: 'PENDING',
                    },
                })
            )
        );

        res.json(savedSuggestions.map(s => ({ id: s.id, title: s.name, description: s.description })));
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.acceptSuggestion = async (req, res) => {
    const { id, suggestionId } = req.params;
    const projectId = parseInt(id);
    const sId = parseInt(suggestionId);

    try {
        const suggestion = await prisma.suggestedTask.findFirst({
            where: { id: sId, projectId, status: 'PENDING' },
        });

        if (!suggestion) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Pending suggestion not found' } });

        // Create the task
        const task = await prisma.task.create({
            data: {
                name: suggestion.name,
                description: suggestion.description,
                projectId,
                createdBy: req.userId,
            },
        });

        // Update suggestion status
        await prisma.suggestedTask.update({
            where: { id: sId },
            data: { status: 'ACCEPTED', taskId: task.id },
        });

        res.status(201).json({ ...task, title: task.name, status: 'TODO' });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.rejectSuggestion = async (req, res) => {
    const { id, suggestionId } = req.params;
    const projectId = parseInt(id);
    const sId = parseInt(suggestionId);

    try {
        const suggestion = await prisma.suggestedTask.findFirst({
            where: { id: sId, projectId, status: 'PENDING' },
        });

        if (!suggestion) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Pending suggestion not found' } });

        await prisma.suggestedTask.update({
            where: { id: sId },
            data: { status: 'REJECTED' },
        });

        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.getProject = async (req, res) => {
    const { id } = req.params;
    try {
        const project = await prisma.project.findFirst({
            where: { id: parseInt(id), deletedAt: null },
            include: { tasks: { where: { deletedAt: null } } },
        });
        if (!project) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found' } });

        const totalTasks = project.tasks.length;
        const completedTasks = project.tasks.filter((t) => t.doneAt).length;
        const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

        res.json({
            ...project,
            totalTasks,
            completedTasks,
            progress: parseFloat(progress.toFixed(2))
        });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.updateProject = async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;
    const projectId = parseInt(id);
    try {
        const isAuthorized = await checkRole(projectId, req.userId, ['OWNER', 'ADMIN']);
        if (!isAuthorized) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });

        const updated = await prisma.project.update({
            where: { id: projectId },
            data: { name, description },
        });
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.deleteProject = async (req, res) => {
    const { id } = req.params;
    const projectId = parseInt(id);
    try {
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found' } });
        if (project.ownerId !== req.userId) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only OWNER can delete project' } });

        await prisma.project.update({
            where: { id: projectId },
            data: { deletedAt: Math.floor(Date.now() / 1000) },
        });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};
