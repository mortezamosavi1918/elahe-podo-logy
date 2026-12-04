import serverless from 'serverless-http';
import { createClinicApp } from '../../server/app.ts';

let clinicHandler: Promise<ReturnType<typeof serverless> | null> | undefined;

export const handler: ReturnType<typeof serverless> = async (event, context) => {
  clinicHandler ??= createClinicApp()
    .then(({ app }) => serverless(app, {
      basePath: '/.netlify/functions/clinic',
      binary: ['image/*'],
    }))
    .catch(() => {
      clinicHandler = undefined;
      return null;
    });

  const handleRequest = await clinicHandler;
  if (!handleRequest) {
    return {
      statusCode: 503,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      body: JSON.stringify({ error: 'سرویس موقتاً در دسترس نیست.' }),
    };
  }

  return handleRequest(event, context);
};
