const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

exports.register = async (req, res) => {
    const { name, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { name, email, password: hashedPassword },
            select: { id: true, name: true, email: true, createdAt: true },
        });
        res.status(201).json(user);
    } catch (err) {
        if (err.code === 'P2002') {
            return res.status(400).json({ error: { code: 'EMAIL_EXISTS', message: 'Email already exists' } });
        }
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
        }
        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'supersecretkey', {
            expiresIn: process.env.JWT_EXPIRES_IN || '24h',
        });
        res.json({ token, user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt } });
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.logout = (req, res) => {
    res.status(204).send();
};

exports.getProfile = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.userId },
            select: { id: true, name: true, email: true, createdAt: true },
        });
        if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.updateProfile = async (req, res) => {
    const { name, email } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;

    try {
        const user = await prisma.user.update({
            where: { id: req.userId },
            data: updateData,
            select: { id: true, name: true, email: true, createdAt: true },
        });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};

exports.resetPassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    try {
        const user = await prisma.user.findUnique({ where: { id: req.userId } });
        if (!(await bcrypt.compare(currentPassword, user.password))) {
            return res.status(400).json({ error: { code: 'INVALID_PASSWORD', message: 'Incorrect current password' } });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: req.userId },
            data: { password: hashedPassword },
        });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: { code: 'SERVER_ERROR', message: err.message } });
    }
};
