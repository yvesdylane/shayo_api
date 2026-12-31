import { LoginLimitService } from '../src/services/loginLimitService';
import { Account, TestApp } from './testApp';

const PASSWORD = ' p<b>ass</b>word ';

describe('authentication', () => {
  let app: TestApp;
  let count = 0;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());

  const input = () => {
    const n = `${process.pid}${++count}`;
    return {
      email: `Auth${n}@Example.com`,
      password: PASSWORD,
      userName: `auth_${n}`,
      phone: `+2376${n.padStart(8, '0').slice(-8)}`,
      firstName: '<b>Ama</b>',
    };
  };
  const register = async () => {
    const body = input();
    const response = await app.call('post', '/auth/register', undefined, body);
    expect(response.status).toBe(201);
    const { user, token } = response.body as {
      user: Record<string, unknown>;
      token: string;
    };
    const email = body.email.toLowerCase();
    const account: Account = { id: user.id as string, email, token };
    return { body, user, email, account };
  };
  const login = (email: string, password: string) =>
    app.call('post', '/auth/login', undefined, { email, password });

  it('registers with a wallet and never returns secrets', async () => {
    const { user, account, email } = await register();
    expect(user).toMatchObject({ email, firstName: 'Ama', isVerified: false });
    for (const key of ['password', 'code', 'codeExpireAt', 'isBanned']) {
      expect(user).not.toHaveProperty(key);
    }
    const wallet = await app.call('get', '/wallet', account).expect(200);
    expect(wallet.body).toMatchObject({ currentPoint: 0, specialPoint: 0 });
  });

  it('refuses duplicates, unknown fields and weak input', async () => {
    const { body } = await register();
    const send = (data: object) =>
      app.call('post', '/auth/register', undefined, data);
    const refusals = await Promise.all(
      (['email', 'userName', 'phone'] as const).map((field) =>
        send({ ...input(), [field]: body[field] }).expect(409),
      ),
    );
    const messages = refusals.map(
      (answer) => (answer.body as { message: string }).message,
    );
    // The same words whatever is taken
    expect(new Set(messages).size).toBe(1);
    await send({ ...input(), isVerified: true }).expect(400);
    await send({ ...input(), password: 'short' }).expect(400);
    await send({ ...input(), email: 'nope' }).expect(400);
  });

  it('logs in with the exact password only, in any email case', async () => {
    const { body, email } = await register();
    await login(body.email, PASSWORD).expect(200);
    await login(email, PASSWORD.trim()).expect(401);
    await login('nobody@example.com', PASSWORD).expect(401);
  });

  it('verifies the account once', async () => {
    const { email, account } = await register();
    const send = (code: string) =>
      app.call('post', '/auth/verify', undefined, { email, code });
    await app.call('post', '/wallet/top-up', account, {}).expect(403);
    await send('AAAAAAAA').expect(400);
    const code = app.codes.get(email)!;
    await send(code.toLowerCase()).expect(200);
    await send(code).expect(400);
    const me = await app.call('get', '/auth/me', account).expect(200);
    expect(me.body).toMatchObject({ isVerified: true });
  });

  it('resets the password, ends old sessions and hides unknown emails', async () => {
    const { email, account } = await register();
    const forgot = (address: string) =>
      app.call('post', '/auth/forgot-password', undefined, { email: address });
    const known = await forgot(email).expect(200);
    const unknown = await forgot('nobody@example.com').expect(200);
    expect(known.body).toEqual(unknown.body);

    const code = app.codes.get(email)!;
    // A reset code is not a verification code
    await app
      .call('post', '/auth/verify', undefined, { email, code })
      .expect(400);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const newPassword = 'another password';
    await app
      .call('post', '/auth/reset-password', undefined, {
        email,
        code,
        newPassword,
      })
      .expect(200);
    await app.call('get', '/auth/me', account).expect(401);
    await login(email, PASSWORD).expect(401);
    await login(email, newPassword).expect(200);
  });

  it('updates the profile, but not protected fields', async () => {
    const { account } = await register();
    const patch = (body: object) =>
      app.call('patch', '/auth/me', account, body);
    const updated = await patch({ bio: 'hi', dob: '2000-01-31' }).expect(200);
    expect(updated.body).toMatchObject({
      bio: 'hi',
      dob: '2000-01-31T00:00:00.000Z',
    });
    await patch({ bio: null }).expect(200);
    await patch({ userName: null }).expect(400);
    await patch({ isVerified: true }).expect(400);
    await patch({ dob: '2999-01-01' }).expect(400);
    const other = await register();
    await patch({ userName: other.body.userName }).expect(409);
  });

  it('refuses a forged token and a banned account', async () => {
    const { account, email } = await register();
    await app
      .call('get', '/auth/me', { ...account, token: `${account.token}x` })
      .expect(401);
    await app.prisma.user.update({
      where: { id: account.id },
      data: { isBanned: true },
    });
    await app.call('get', '/auth/me', account).expect(401);
    await login(email, PASSWORD).expect(401);
  });

  it('refuses a token from the moment it is logged out', async () => {
    const { email, account } = await register();
    const { body } = await login(email, PASSWORD).expect(200);
    const other = { ...account, token: (body as { token: string }).token };
    await app.call('post', '/auth/logout', account).expect(204);
    await app.call('get', '/auth/me', account).expect(401);
    await app.call('post', '/auth/logout', account).expect(401);
    await app.call('get', '/auth/me', other).expect(200);
  });

  it('keeps every logout that comes at the same time', async () => {
    const { email } = await register();
    const accounts = await Promise.all(
      Array.from({ length: 5 }, async () => {
        const { body } = await login(email, PASSWORD).expect(200);
        return { id: '', email, token: (body as { token: string }).token };
      }),
    );
    await Promise.all(
      accounts.map((a) => app.call('post', '/auth/logout', a).expect(204)),
    );
    for (const account of accounts) {
      await app.call('get', '/auth/me', account).expect(401);
    }
  });

  it('forgets a revoked token once it has expired', async () => {
    const { account } = await register();
    await app.prisma.user.update({
      where: { id: account.id },
      data: { revokedTokens: ['1.old', '9999999999.new'] },
    });
    await app.call('post', '/auth/logout', account).expect(204);
    const { revokedTokens } = await app.prisma.user.findUniqueOrThrow({
      where: { id: account.id },
    });
    expect(revokedTokens).toHaveLength(2);
    expect(revokedTokens).not.toContain('1.old');
  });

  it('lets only admins use the admin login', async () => {
    const { body, email, account } = await register();
    const adminLogin = () =>
      app.call('post', '/admin/login', undefined, {
        email,
        password: body.password,
      });
    await adminLogin().expect(401);
    await app.prisma.admin.create({ data: { userId: account.id, rank: 'AD' } });
    const { body: answer } = await adminLogin().expect(200);
    expect(answer).not.toHaveProperty('token');

    const code = app.codes.get(email)!;
    const verify = (value: string) =>
      app.call('post', '/admin/login/verify', undefined, {
        email,
        code: value,
      });
    await verify('AAAAAAAA').expect(400);
    // A code for one purpose is worth nothing for another
    await app
      .call('post', '/auth/reset-password', undefined, {
        email,
        code,
        newPassword: 'Password123',
      })
      .expect(400);
    const answers = await Promise.all([verify(code), verify(code)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 400]);
    const opened = answers.find(({ status }) => status === 200)!;
    const { token } = opened.body as { token: string };

    const admin = { ...account, token };
    await app.call('get', '/admin/dashboard', admin).expect(200);
    const access = await app.call('get', '/auth/me/access', admin).expect(200);
    expect(access.body).toMatchObject({ adminRank: 'AD' });
    await app.prisma.admin.delete({ where: { userId: account.id } });
    await app.call('get', '/admin/dashboard', admin).expect(403);
  });

  it('gives no admin power to a login without the code', async () => {
    const { email, account } = await register();
    await app.prisma.admin.create({ data: { userId: account.id, rank: 'SA' } });
    const { body } = await login(email, PASSWORD).expect(200);
    const normal = { ...account, token: (body as { token: string }).token };
    await app.call('get', '/admin/dashboard', normal).expect(403);
    const access = await app.call('get', '/auth/me/access', normal).expect(200);
    expect(access.body).toMatchObject({ adminRank: null });
  });

  describe('google', () => {
    const session = async (email: string, emailVerified = true) => {
      const token = `token-${process.pid}-${++count}`;
      await app.prisma.authUser.create({
        data: {
          id: token,
          name: 'Ama Ngo Bell',
          email,
          emailVerified,
          sessions: {
            create: {
              id: token,
              token,
              expiresAt: new Date(Date.now() + 60_000),
            },
          },
        },
      });
      return app.call('post', '/auth/google', undefined, { token });
    };

    it('creates an account from a better auth session', async () => {
      const { status, body } = await session(`g${process.pid}@gmail.com`);
      expect(status).toBe(200);
      expect((body as { user: object }).user).toMatchObject({
        firstName: 'Ama',
        surName: 'Ngo Bell',
        isVerified: true,
      });
    });

    it('uses a better auth session only once', async () => {
      const { status } = await session(`once${process.pid}@gmail.com`);
      expect(status).toBe(200);
      await app
        .call('post', '/auth/google', undefined, {
          token: `token-${process.pid}-${count}`,
        })
        .expect(401);
    });

    it('drops the password of someone who squatted the address', async () => {
      const { email, account } = await register();
      const { status, body } = await session(email);
      expect(status).toBe(200);
      expect((body as { user: { id: string } }).user.id).toBe(account.id);
      await login(email, PASSWORD).expect(401);
    });

    it('refuses unknown sessions and unverified addresses', async () => {
      await app
        .call('post', '/auth/google', undefined, { token: 'nope' })
        .expect(401);
      const { status } = await session(`h${process.pid}@gmail.com`, false);
      expect(status).toBe(401);
    });
  });
});

describe('rate limits', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await TestApp.start({ throttle: true });
  });
  afterAll(() => app.stop());

  it('cannot be escaped with a forged X-Forwarded-For', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const response = await app
        .call('post', '/admin/login', undefined, {
          email: 'a@b.cm',
          password: 'x',
        })
        .set('X-Forwarded-For', `10.0.0.${i}`);
      statuses.push(response.status);
    }
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses.slice(5)).toEqual([429, 429]);
  });

  it('counts the attempts on one account from every address', async () => {
    const limit = app.app.get(LoginLimitService);
    const email = 'target@example.com';
    for (let i = 0; i < 20; i++) await limit.check(email);
    for (const [path, written] of [
      ['/auth/login', 'Target@Example.com'],
      ['/auth/login', '<b>target@example.com</b>'],
    ]) {
      const { status, body } = await app.call('post', path, undefined, {
        email: written,
        password: 'x',
      });
      expect(status).toBe(429);
      expect(body).toMatchObject({
        message: expect.stringContaining('this account') as string,
      });
    }
    await app
      .call('post', '/auth/login', undefined, {
        email: 'someone.else@example.com',
        password: 'x',
      })
      .expect(401);
  });
});
