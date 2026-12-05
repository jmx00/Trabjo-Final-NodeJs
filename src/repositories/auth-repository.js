const pool = require('../db');

async function createAccount({ email, passwordHash, name }) {
  const { rows } = await pool.query(
    `INSERT INTO authentication.accounts (email, password_hash, name, verified)
     VALUES ($1, $2, $3, false)
     RETURNING id, email, name, verified`,
    [email, passwordHash, name]
  );
  return rows[0];
}

async function findAccountByEmail(email) {
  const { rows } = await pool.query(
    'SELECT id, email, name, password_hash, verified FROM authentication.accounts WHERE email = $1',
    [email]
  );
  return rows[0] || null;
}

async function findAccountById(id) {
  const { rows } = await pool.query(
    'SELECT id, email, name, verified FROM authentication.accounts WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function saveVerification({ accountId, tokenHash, expiresAt }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE authentication.email_verifications SET used_at = NOW() WHERE account_id = $1 AND used_at IS NULL',
      [accountId]
    );
    await client.query(
      `INSERT INTO authentication.email_verifications (account_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [accountId, tokenHash, expiresAt]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function verifyEmailCode({ email, tokenHash }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `SELECT v.id, v.account_id, v.token_hash, v.expires_at, v.attempts, a.verified
       FROM authentication.email_verifications v
       JOIN authentication.accounts a ON a.id = v.account_id
       WHERE a.email = $1 AND v.used_at IS NULL
       ORDER BY v.created_at DESC LIMIT 1 FOR UPDATE OF v`,
      [email]
    );
    const verification = result.rows[0];
    if (!verification || verification.expires_at <= new Date() || verification.attempts >= 5) {
      await client.query('COMMIT');
      return false;
    }
    if (verification.token_hash !== tokenHash) {
      await client.query(
        'UPDATE authentication.email_verifications SET attempts = attempts + 1 WHERE id = $1',
        [verification.id]
      );
      await client.query('COMMIT');
      return false;
    }
    await client.query(
      'UPDATE authentication.email_verifications SET used_at = NOW() WHERE id = $1',
      [verification.id]
    );
    await client.query(
      'UPDATE authentication.accounts SET verified = true WHERE id = $1',
      [verification.account_id]
    );
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function saveOAuthState({ provider, stateHash, expiresAt }) {
  await pool.query(
    `INSERT INTO authentication.oauth_states (provider, state_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [provider, stateHash, expiresAt]
  );
}

async function consumeOAuthState({ provider, stateHash }) {
  const { rows } = await pool.query(
    `DELETE FROM authentication.oauth_states
     WHERE provider = $1 AND state_hash = $2 AND expires_at > NOW()
     RETURNING id`,
    [provider, stateHash]
  );
  return rows.length === 1;
}

async function findAccountByIdentity({ provider, providerUserId }) {
  const { rows } = await pool.query(
    `SELECT a.id, a.email, a.name, a.verified
     FROM authentication.oauth_identities i
     JOIN authentication.accounts a ON a.id = i.account_id
     WHERE i.provider = $1 AND i.provider_user_id = $2`,
    [provider, providerUserId]
  );
  return rows[0] || null;
}

async function linkOAuthAccount({ provider, providerUserId, email, name }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const identity = await client.query(
      `SELECT a.id, a.email, a.name, a.verified
       FROM authentication.oauth_identities i
       JOIN authentication.accounts a ON a.id = i.account_id
       WHERE i.provider = $1 AND i.provider_user_id = $2 FOR UPDATE OF a`,
      [provider, providerUserId]
    );
    if (identity.rows[0]) {
      await client.query('COMMIT');
      return identity.rows[0];
    }

    let account = (await client.query(
      'SELECT id, email, name, verified FROM authentication.accounts WHERE email = $1 FOR UPDATE',
      [email]
    )).rows[0];

    if (!account) {
      account = (await client.query(
        `INSERT INTO authentication.accounts (email, password_hash, name, verified)
         VALUES ($1, NULL, $2, true) RETURNING id, email, name, verified`,
        [email, name]
      )).rows[0];
    } else if (!account.verified) {
      account = (await client.query(
        `UPDATE authentication.accounts
         SET password_hash = NULL, verified = true, name = COALESCE(name, $2)
         WHERE id = $1 RETURNING id, email, name, verified`,
        [account.id, name]
      )).rows[0];
    }

    await client.query(
      `INSERT INTO authentication.oauth_identities (account_id, provider, provider_user_id)
       VALUES ($1, $2, $3)`,
      [account.id, provider, providerUserId]
    );
    await client.query('COMMIT');
    return account;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function saveOAuthCode({ accountId, codeHash, expiresAt }) {
  await pool.query(
    `INSERT INTO authentication.oauth_codes (account_id, code_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [accountId, codeHash, expiresAt]
  );
}

async function consumeOAuthCode(codeHash) {
  const { rows } = await pool.query(
    `DELETE FROM authentication.oauth_codes
     WHERE code_hash = $1 AND expires_at > NOW()
     RETURNING account_id`,
    [codeHash]
  );
  if (!rows[0]) return null;
  return pool.query(
    'SELECT id, email, name, verified FROM authentication.accounts WHERE id = $1',
    [rows[0].account_id]
  ).then((result) => result.rows[0] || null);
}

module.exports = {
  createAccount,
  findAccountByEmail,
  findAccountById,
  saveVerification,
  verifyEmailCode,
  saveOAuthState,
  consumeOAuthState,
  findAccountByIdentity,
  linkOAuthAccount,
  saveOAuthCode,
  consumeOAuthCode
};
