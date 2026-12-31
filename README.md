<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

**Shayo** is a multi-branch restaurant ordering platform built with [NestJS](https://github.com/nestjs/nest). It features a points-based closed-loop payment system, mobile money integration (MTN MoMo / Orange Money), and a promotion engine.

## Tech Stack

- **Framework:** NestJS 11
- **Language:** TypeScript (ES2023, decorators enabled)
- **ORM:** Prisma 7
- **Database:** PostgreSQL 16
- **Package manager:** pnpm

## Prerequisites

- Node.js 20+
- pnpm
- PostgreSQL 16 running locally

## Quick Start

```bash
# Install dependencies
pnpm install

# Create environment file from template
cp .env.example .env

# Edit .env: set DATABASE_URL to your local PostgreSQL, and random secrets
# (openssl rand -hex 32) for JWT_SECRET and BETTER_AUTH_SECRET

# Apply database migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# Start dev server (watch mode)
pnpm start:dev
```

The server starts at `http://localhost:3000` (or `PORT` env variable).

### Behind a proxy

`TRUST_PROXY` is the number of proxies in front of the API. The request limits
depend on it: too low and all visitors share one limit, too high and anybody can
forge an address to escape it. The dashboard counts as a proxy, so let it reach
the API over the same number of proxies as everyone else.

### First admin

Register an account through `POST /auth/register`, then run:

```bash
pnpm admin:promote you@example.com
```

### Verification codes

No email provider is connected yet. Outside production the codes are written to
the server log. `src/services/codeDeliveryService.ts` is the only place to change.
Platform admins need a code for every login, so in production they cannot log in
until a provider is connected.

## How it works

- **Roles:** platform admins are `SA` (super) or `AD`. Staff are `RA` (restaurant
  admin), `BA` (branch admin) or `ST` (staff, no admin access). Only a super admin
  can change admins and system settings.
- **Sessions:** `POST /auth/logout` refuses the token at once. An admin logs in in
  two steps: `POST /admin/login` checks the password and sends a code, then
  `POST /admin/login/verify` returns the token. The token of a normal login opens
  no admin endpoint. One account takes at most 20 login attempts in 15 minutes.
- **Several restaurants or branches:** send `X-Restaurant-Id` or `X-Branch-Id` to
  choose one.
- **Lists:** every list takes `page` and `limit` (at most 100) and returns
  `{ data, meta }`.
- **Points:** `conversion_rate` is the number of FCFA per point. A user sends money
  to the platform number and submits the transaction id. The points arrive once an
  admin has verified it. Special points that expire first are spent first.
- **Orders:** paid with points when placed. Send an `Idempotency-Key` header to
  make a retry safe. The branch earns the full price once the order is delivered,
  and promotions are paid by the platform.
- **Fraud:** staff get no promotion at their own restaurant, admins cannot give
  points to themselves or review their own top-ups and payouts, and only an
  account with a verified email can become staff, owner or admin. A percentage
  promotion needs a maximum number of points.
- **Reviews:** only for a dish, a drink or a branch that the customer received in
  a delivered order.
- **Customer details:** a restaurant sees the name and phone of a customer only
  while the order is open. They are null once it is delivered or cancelled.
- **Payouts:** a `withdrawer` transaction. The amount leaves the balance when it
  is requested and comes back if an admin rejects it. The API does not send money
  itself: an admin sends it and records the operator's transaction id.
- **Reports:** sales count delivered orders, by the day they were placed in
  Cameroon time. A report covers at most 366 days.
- **Catalogue:** dishes and drinks are shared by every restaurant. One that is on a
  menu cannot be deleted, because the menus would lose it.
- **Models and DTOs:** `src/models` holds one class per table, used for every
  insert. `src/dto` holds what the API accepts and returns.

## Available Commands

| Action | Command |
|---|---|
| Dev server (watch) | `pnpm start:dev` |
| Build | `pnpm build` |
| Unit tests | `pnpm test` |
| E2E tests (needs `TEST_DATABASE_URL`) | `pnpm test:e2e` |
| Make a super admin | `pnpm admin:promote <email>` |
| Coverage | `pnpm test:cov` |
| Lint + fix | `pnpm lint` |
| Format | `pnpm format` |
| Prisma migrate | `npx prisma migrate dev` |
| Prisma generate | `npx prisma generate` |
| Prisma studio | `npx prisma studio` |

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
