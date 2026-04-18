const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
    try {
        const project = await prisma.project.findFirst();
        process.stdout.write(JSON.stringify(project, null, 2) + '\n');
    } catch (e) {
        process.stderr.write(e.message + '\n');
    } finally {
        await prisma.$disconnect();
    }
}

test();
