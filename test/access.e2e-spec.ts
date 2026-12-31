import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AdminRank } from '../src/types/ranks';
import { Account, TestApp } from './testApp';

/** The task file is the source of truth for the endpoints and their roles. */
const endpoints = readFileSync(join(__dirname, '../tasks.md'), 'utf8')
  .split('\n')
  .map((line) => line.split('|').map((cell) => cell.trim()))
  .filter((cells) => /^\d+$/.test(cells[1] ?? ''))
  .map((cells) => ({
    method: cells[2].toLowerCase() as 'get' | 'post' | 'patch' | 'delete',
    path: cells[3].replaceAll('`', ''),
    role: cells[5],
  }));

const urlOf = (path: string) =>
  path
    .replace(
      ':id',
      path.startsWith('/admin/users')
        ? '00000000-0000-4000-8000-000000000000'
        : '999999',
    )
    .replace(':type', 'dish');

describe('access to every endpoint', () => {
  let app: TestApp;
  let user: Account;

  beforeAll(async () => {
    app = await TestApp.start();
    user = await app.createAccount();
  });
  afterAll(() => app.stop());

  it('covers the 108 endpoints of the task file', () => {
    expect(endpoints).toHaveLength(108);
  });

  it.each(endpoints)('$method $path exists', async ({ method, path }) => {
    const { body } = await app.call(method, urlOf(path));
    // Nest answers "Cannot GET /x" when no route matches
    expect(String((body as { message: unknown }).message)).not.toMatch(
      /^Cannot /,
    );
  });

  const isPublic = (role: string, path: string) =>
    role === 'Public' || path.startsWith('/admin/login');

  it.each(endpoints.filter((e) => !isPublic(e.role, e.path)))(
    '$method $path needs a token',
    async ({ method, path }) => {
      await app.call(method, urlOf(path)).expect(401);
    },
  );

  it.each(
    endpoints.filter((e) => /Admin/.test(e.role) && !isPublic(e.role, e.path)),
  )('$method $path refuses a normal user', async ({ method, path }) => {
    await app.call(method, urlOf(path), user).expect(403);
  });

  it('keeps standard admins away from admins and settings', async () => {
    const admin = await app.createAdmin(AdminRank.Standard);
    await app.call('get', '/admin/admins', admin).expect(200);
    await app
      .call('post', '/admin/admins', admin, { userId: user.id })
      .expect(403);
    await app.call('delete', '/admin/admins/1', admin).expect(403);
    await app
      .call('patch', '/admin/system-settings', admin, { conversionRate: 2 })
      .expect(403);
  });
});
