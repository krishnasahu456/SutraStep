import type { Request, Response } from 'express';

export default function handleHealthRequest(req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  res.status(200).json({ status: 'ok' });
}
