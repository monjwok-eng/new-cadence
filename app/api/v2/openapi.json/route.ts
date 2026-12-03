import { NextResponse } from 'next/server';

export async function GET() {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'Cadence API v2',
      version: '2.0.0',
      description:
        'REST API for managing Cadence voice & text chatbots, knowledge sources, leads, and agent tokens.',
    },
    servers: [
      {
        url: 'https://api.cadence.ai/v2',
        description: 'Cadence Production API',
      },
    ],
    security: [{ bearerAuth: [] }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'Cadence API Token',
        },
      },
    },
    paths: {
      '/chatbots': {
        get: {
          summary: 'List chatbots',
          operationId: 'listChatbots',
          responses: {
            '200': { description: 'Paginated list of workspace chatbots' },
          },
        },
        post: {
          summary: 'Create chatbot',
          operationId: 'createChatbot',
          responses: {
            '201': { description: 'Newly created chatbot resource' },
          },
        },
      },
      '/chatbots/{chatbotId}/knowledge': {
        get: {
          summary: 'List knowledge sources',
          operationId: 'listKnowledgeSources',
          responses: {
            '200': { description: 'Knowledge sources synced to the chatbot' },
          },
        },
        post: {
          summary: 'Add knowledge source or trigger auto-sync',
          operationId: 'addKnowledgeSource',
          responses: {
            '202': { description: 'Knowledge crawl job queued' },
          },
        },
      },
      '/chatbots/{chatbotId}/conversations/{threadId}/messages': {
        post: {
          summary: 'Send message',
          operationId: 'sendMessage',
          responses: {
            '200': { description: 'Grounded assistant reply and citations' },
          },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: {
      'Cache-Control': 'public, max-age=300',
    },
  });
}
