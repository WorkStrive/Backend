const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Project Management API',
            version: '1.0.0',
            description: `Production-grade project management API for SaaS platforms.
            
### Security Documentation
- **Authentication**: JWT-based Bearer Auth. Tokens expire in 24 hours. A refresh token strategy is recommended for production (via /auth/refresh).
- **Rate Limiting**:
  - \`/auth/login\`: Limit to 5 attempts per 15 minutes per IP.
  - \`/auth/register\`: Limit to 3 attempts per 1 hour per IP.
  - \`/projects/{id}/suggestions\`: AI processing limit of 10 requests per hour per user.
            `,
        },
        servers: [
            {
                url: '/api/v1',
                description: 'v1 API server (Staging/Production)'
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
            schemas: {
                User: {
                    type: 'object',
                    properties: {
                        id: { type: 'integer' },
                        name: { type: 'string', minLength: 3, maxLength: 100 },
                        email: { type: 'string', format: 'email' },
                        createdAt: { type: 'string', format: 'date-time' }
                    },
                    required: ['id', 'name', 'email']
                },
                Project: {
                    type: 'object',
                    properties: {
                        id: { type: 'integer' },
                        name: { type: 'string', minLength: 3, maxLength: 100 },
                        description: { type: 'string', maxLength: 1000, nullable: true },
                        ownerId: { type: 'integer' },
                        totalTasks: { type: 'integer', description: 'Total number of tasks in project' },
                        completedTasks: { type: 'integer', description: 'Number of completed tasks' },
                        progress: { type: 'number', minimum: 0, maximum: 100, description: 'Percentage of project completion' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' },
                        deletedAt: { type: 'string', format: 'date-time', nullable: true, description: 'Soft delete timestamp' }
                    },
                    required: ['id', 'name', 'ownerId']
                },
                Task: {
                    type: 'object',
                    properties: {
                        id: { type: 'integer' },
                        title: { type: 'string', minLength: 3, maxLength: 150 },
                        description: { type: 'string', maxLength: 1000, nullable: true },
                        status: { $ref: '#/components/schemas/TaskStatus' },
                        assignedToId: { type: 'integer', nullable: true, description: 'User ID assigned to this task' },
                        projectId: { type: 'integer' },
                        createdById: { type: 'integer' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' },
                        deletedAt: { type: 'string', format: 'date-time', nullable: true, description: 'Soft delete timestamp' }
                    },
                    required: ['id', 'title', 'status', 'projectId']
                },
                TaskStatus: {
                    type: 'string',
                    enum: ['TODO', 'IN_PROGRESS', 'DONE'],
                    default: 'TODO'
                },
                Membership: {
                    type: 'object',
                    properties: {
                        userId: { type: 'integer' },
                        projectId: { type: 'integer' },
                        role: { $ref: '#/components/schemas/Role' },
                        joinedAt: { type: 'string', format: 'date-time' },
                        deletedAt: { type: 'string', format: 'date-time', nullable: true, description: 'Soft delete timestamp' }
                    },
                    required: ['userId', 'projectId', 'role']
                },
                Role: {
                    type: 'string',
                    enum: ['OWNER', 'ADMIN', 'MEMBER']
                },
                Error: {
                    type: 'object',
                    properties: {
                        error: {
                            type: 'object',
                            properties: {
                                code: { type: 'string' },
                                message: { type: 'string' }
                            },
                            required: ['code', 'message']
                        }
                    },
                    required: ['error']
                },
                PaginationMeta: {
                    type: 'object',
                    properties: {
                        page: { type: 'integer' },
                        limit: { type: 'integer' },
                        total: { type: 'integer' }
                    },
                    required: ['page', 'limit', 'total']
                },
                TaskListResponse: {
                    type: 'object',
                    properties: {
                        data: { type: 'array', items: { $ref: '#/components/schemas/Task' } },
                        meta: { $ref: '#/components/schemas/PaginationMeta' }
                    },
                    required: ['data', 'meta']
                },
                ProjectListResponse: {
                    type: 'object',
                    properties: {
                        data: { type: 'array', items: { $ref: '#/components/schemas/Project' } },
                        meta: { $ref: '#/components/schemas/PaginationMeta' }
                    },
                    required: ['data', 'meta']
                },
                MemberListResponse: {
                    type: 'object',
                    properties: {
                        data: { type: 'array', items: { $ref: '#/components/schemas/Membership' } },
                        meta: { $ref: '#/components/schemas/PaginationMeta' }
                    },
                    required: ['data', 'meta']
                },
                AiSuggestion: {
                    type: 'object',
                    properties: {
                        id: { type: 'integer' },
                        projectId: { type: 'integer' },
                        title: { type: 'string', minLength: 3, maxLength: 150 },
                        description: { type: 'string', maxLength: 1000 },
                        status: { type: 'string', enum: ['PENDING', 'ACCEPTED', 'REJECTED'], default: 'PENDING' }
                    },
                    required: ['id', 'projectId', 'title', 'status']
                }
            }
        },
    },
    apis: ['./src/routes/*.js', './src/controllers/*.js'],
};
const fs = require("fs");

fs.writeFileSync(
    "./swagger-output.json",
    JSON.stringify(swaggerJsdoc(options), null, 2)
);
module.exports = swaggerJsdoc(options);
