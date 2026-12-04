import { Request, Response, NextFunction } from 'express';
import pool from '../config/database';
import { getSupabaseAuthClient } from '../config/supabase-auth';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    productionLineId?: number;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const token = authHeader.substring(7);
  let authEmail: string | null = null;
  let emailConfirmed = false;
  try {
    const { data, error } = await getSupabaseAuthClient().auth.getUser(token);
    if (error) {
      if (error.status === 401 || error.status === 403) {
        res.status(401).json({ error: 'Invalid or expired token' });
        return;
      }
      console.error('Supabase Auth token verification failed:', error);
      res.status(503).json({ error: 'Authentication service unavailable' });
      return;
    }
    authEmail = data.user?.email ?? null;
    emailConfirmed = Boolean(data.user?.email_confirmed_at);
  } catch (error) {
    console.error('Supabase Auth token verification failed:', error);
    res.status(503).json({ error: 'Authentication service unavailable' });
    return;
  }

  if (!authEmail || !emailConfirmed) {
    res.status(403).json({ error: 'A confirmed email address is required' });
    return;
  }

  try {
    const result = await pool.query<{
      id: number;
      email: string;
      default_production_line_id: number | null;
    }>(
      `SELECT id, email, default_production_line_id
       FROM users
       WHERE lower(email) = lower($1) AND is_active = true
       LIMIT 2`,
      [authEmail]
    );

    if (result.rows.length === 0) {
      res.status(403).json({ error: 'No active CARTIS account is linked to this email' });
      return;
    }

    if (result.rows.length > 1) {
      console.error('Multiple active CARTIS accounts match a Supabase Auth email');
      res.status(500).json({ error: 'Account mapping is ambiguous' });
      return;
    }

    const user = result.rows[0];
    req.user = {
      id: user.id,
      email: user.email,
      productionLineId: user.default_production_line_id ?? undefined,
    };
    next();
  } catch (error) {
    console.error('CARTIS account lookup failed:', error);
    res.status(500).json({ error: 'Unable to load account' });
  }
};
