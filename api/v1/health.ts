interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: unknown): void;
}

export default function handler(request: ApiRequest, response: ApiResponse): void {
  if (request.method !== 'GET') {
    response.status(405).json({
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Use GET for this endpoint.',
      },
    });
    return;
  }

  response.status(200).json({
    status: 'ok',
    service: 'tokenguard-api',
    timestamp: new Date().toISOString(),
  });
}
