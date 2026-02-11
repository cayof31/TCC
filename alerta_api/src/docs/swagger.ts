import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Alerta UFMT API',
      version: '1.0.0',
      description: 'API para o sistema de alertas da UFMT - Permite gerenciar usuários e reports de problemas no campus',
      contact: {
        name: 'Alerta UFMT',
        email: 'contato@alertaufmt.com',
      },
      license: {
        name: 'ISC',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de Desenvolvimento',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT obtido no login',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'ID único do usuário',
              example: 1,
            },
            nome: {
              type: 'string',
              description: 'Nome completo do usuário',
              example: 'João Silva',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email institucional do usuário',
              example: 'joao@sou.ufmt.br',
            },
            rga: {
              type: 'string',
              nullable: true,
              description: 'RGA do aluno (opcional)',
              example: '202311234001',
            },
            senha: {
              type: 'string',
              description: 'Senha do usuário (hash bcrypt)',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Data de criação',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Data da última atualização',
            },
          },
        },
        UserCreate: {
          type: 'object',
          required: ['nome', 'email', 'senha'],
          properties: {
            nome: {
              type: 'string',
              description: 'Nome completo do usuário',
              example: 'João Silva',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email institucional (@sou.ufmt.br)',
              example: 'joao@sou.ufmt.br',
            },
            senha: {
              type: 'string',
              minLength: 6,
              description: 'Senha do usuário (mínimo 6 caracteres)',
              example: 'senha123',
            },
            rga: {
              type: 'string',
              nullable: true,
              description: 'RGA do aluno (opcional)',
              example: '202311234001',
            },
          },
        },
        UserUpdate: {
          type: 'object',
          properties: {
            nome: {
              type: 'string',
              example: 'João Silva Santos',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'joao.santos@sou.ufmt.br',
            },
            senha: {
              type: 'string',
              minLength: 6,
              example: 'novasenha123',
            },
          },
        },
        UserResponse: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nome: { type: 'string', example: 'João Silva' },
            email: { type: 'string', example: 'joao@sou.ufmt.br' },
            rga: { type: 'string', nullable: true, example: null },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'senha'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              example: 'joao@sou.ufmt.br',
            },
            senha: {
              type: 'string',
              example: 'senha123',
            },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            token: {
              type: 'string',
              description: 'JWT Token para autenticação',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
            },
            user: {
              $ref: '#/components/schemas/UserResponse',
            },
          },
        },
        Report: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'ID único do report',
              example: 1,
            },
            titulo: {
              type: 'string',
              description: 'Título do alerta',
              example: 'Buraco na rua',
            },
            descricao: {
              type: 'string',
              nullable: true,
              description: 'Descrição detalhada do problema',
              example: 'Grande buraco na Avenida Principal próximo ao semáforo',
            },
            categoria: {
              type: 'string',
              description: 'Categoria do problema',
              enum: ['Hidráulico', 'Elétrico', 'Animal', 'infraestrutura', 'seguranca', 'iluminacao', 'urgente', 'outros'],
              example: 'infraestrutura',
            },
            fotoUrl: {
              type: 'string',
              nullable: true,
              description: 'URL da foto do problema (Firebase/Cloudinary)',
              example: 'https://res.cloudinary.com/exemplo/foto.jpg',
            },
            userId: {
              type: 'integer',
              description: 'ID do usuário que criou o report',
              example: 1,
            },
            latitude: {
              type: 'number',
              format: 'double',
              description: 'Latitude da localização',
              example: -15.601413,
            },
            longitude: {
              type: 'number',
              format: 'double',
              description: 'Longitude da localização',
              example: -56.097891,
            },
            status: {
              type: 'string',
              enum: ['Pendente', 'Em andamento', 'Resolvido'],
              description: 'Status atual do report',
              example: 'Pendente',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        ReportCreate: {
          type: 'object',
          required: ['userId', 'titulo', 'categoria', 'latitude', 'longitude'],
          properties: {
            userId: {
              type: 'integer',
              description: 'ID do usuário',
              example: 1,
            },
            titulo: {
              type: 'string',
              description: 'Título do alerta',
              example: 'Buraco na rua',
            },
            descricao: {
              type: 'string',
              description: 'Descrição detalhada',
              example: 'Grande buraco na Avenida Principal',
            },
            categoria: {
              type: 'string',
              enum: ['Hidráulico', 'Elétrico', 'Animal', 'infraestrutura', 'seguranca', 'iluminacao', 'urgente', 'outros'],
              example: 'infraestrutura',
            },
            latitude: {
              type: 'number',
              format: 'double',
              example: -15.601413,
            },
            longitude: {
              type: 'number',
              format: 'double',
              example: -56.097891,
            },
            fotoUrl: {
              type: 'string',
              nullable: true,
              example: 'https://exemplo.com/foto.jpg',
            },
          },
        },
        ReportUpdate: {
          type: 'object',
          properties: {
            userId: { type: 'integer', example: 1 },
            titulo: { type: 'string', example: 'Titulo Atualizado' },
            descricao: { type: 'string', example: 'Nova descrição' },
            categoria: { type: 'string', example: 'urgente' },
            latitude: { type: 'number', format: 'double', example: -15.601413 },
            longitude: { type: 'number', format: 'double', example: -56.097891 },
            fotoUrl: { type: 'string', nullable: true },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Mensagem de erro',
              example: 'Erro ao processar requisição',
            },
          },
        },
      },
    },
    tags: [
      {
        name: 'Autenticação',
        description: 'Endpoints de login e registro',
      },
      {
        name: 'Usuários',
        description: 'CRUD de usuários',
      },
      {
        name: 'Reports',
        description: 'CRUD de alertas/reports',
      },
    ],
  },
  apis: ['./src/docs/*.ts'],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;