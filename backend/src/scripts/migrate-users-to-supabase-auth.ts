import { createClient } from '@supabase/supabase-js';
import pool from '../config/database';

interface LegacyUser {
  email: string;
  password_hash: string;
}

const pageSize = 1000;
const bcryptHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be configured');
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  const result = await pool.query<LegacyUser>(
    `SELECT email, password_hash
     FROM users
     WHERE is_active = true
     ORDER BY id`
  );
  const activeEmails = new Set<string>();
  const duplicateEmailCount = result.rows.filter((user) => {
    const email = user.email.trim().toLowerCase();
    if (activeEmails.has(email)) return true;
    activeEmails.add(email);
    return false;
  }).length;
  if (duplicateEmailCount > 0) {
    throw new Error(`${duplicateEmailCount} duplicate active email address(es) must be resolved before migration`);
  }

  const invalidHashCount = result.rows.filter((user) => !bcryptHashPattern.test(user.password_hash)).length;
  if (invalidHashCount > 0) {
    throw new Error(`${invalidHashCount} active account(s) have a password hash that is not supported by this migration`);
  }

  const existingEmails = new Set<string>();
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: pageSize });
    if (error) throw new Error(`Unable to list Supabase Auth users: ${error.message}`);

    for (const user of data.users) {
      if (user.email) existingEmails.add(user.email.trim().toLowerCase());
    }

    if (data.users.length < pageSize) break;
  }
  const usersToImport = result.rows.filter(
    (user) => !existingEmails.has(user.email.trim().toLowerCase())
  );
  const skippedCount = result.rows.length - usersToImport.length;

  if (!process.argv.includes('--apply')) {
    console.log(
      `Dry run complete: ${usersToImport.length} active account(s) would be imported; ${skippedCount} already exist.`
    );
    console.log('No accounts were changed. Pass --apply to import the missing accounts.');
    return;
  }

  for (const user of usersToImport) {
    const { error } = await supabase.auth.admin.createUser({
      email: user.email,
      password_hash: user.password_hash,
      email_confirm: true,
    });
    if (error) {
      throw new Error(`Failed to import an account into Supabase Auth: ${error.message}`);
    }
  }

  console.log(`Imported ${usersToImport.length} account(s); ${skippedCount} already existed.`);
}

main()
  .catch((error: unknown) => {
    console.error('Supabase Auth user migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
