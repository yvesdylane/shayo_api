import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { auth } from '../auth/betterAuth';
import { EmailDto } from '../dto/emailDto';
import { LoginDto } from '../dto/loginDto';
import { RegisterDto } from '../dto/registerDto';
import { ResetPasswordDto } from '../dto/resetPasswordDto';
import { UserResponseDto } from '../dto/userResponseDto';
import { VerifyCodeDto } from '../dto/verifyCodeDto';
import { UserModel } from '../models/userModel';
import { UserWalletModel } from '../models/userWalletModel';
import type { TokenPayload } from '../types/tokenPayload';
import { CodeDeliveryService } from './codeDeliveryService';
import { CodePurpose, CodeService } from './codeService';
import { LoginLimitService } from './loginLimitService';
import { PrismaService } from './prismaService';
import { TokenService } from './tokenService';

const BCRYPT_ROUNDS = 12;
// Compared against when the account does not exist, so that the response time
// does not reveal which emails are registered
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), 12);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly loginLimit: LoginLimitService,
    private readonly codes: CodeService,
    private readonly delivery: CodeDeliveryService,
  ) {}

  async register(dto: RegisterDto) {
    await this.assertAvailable(dto);

    const user = await this.createUser(
      new UserModel({
        email: dto.email,
        userName: dto.userName,
        password: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
        phone: dto.phone,
        firstName: dto.firstName,
        surName: dto.surName,
      }),
    );
    await this.sendCode(user, 'verify');

    return this.sessionFor(user);
  }

  async login(dto: LoginDto) {
    const user = await this.checkCredentials(dto);
    return this.sessionFor(await this.recordLogin(user));
  }

  /** The first step for platform admins: the password, answered by a code. */
  async adminLogin(dto: LoginDto) {
    const user = await this.checkCredentials(dto);
    if (!(await this.isAdmin(user))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    await this.sendCode(user, 'admin-login');
    return { message: 'Enter the code that we sent to your email' };
  }

  /** The second step. Only this one opens a session with admin power. */
  async verifyAdminLogin(dto: VerifyCodeDto) {
    await this.loginLimit.check(dto.email);
    const user = await this.findByEmail(dto);
    if (
      !user ||
      user.isBanned ||
      !this.codes.matches(user, 'admin-login', dto.code) ||
      !(await this.isAdmin(user))
    ) {
      throw new BadRequestException('Invalid or expired code');
    }
    // The condition on the code lets only one of two requests use it
    const { count } = await this.prisma.user.updateMany({
      where: { id: user.id, code: user.code },
      data: { code: null, codeExpireAt: null, lastLogin: new Date() },
    });
    if (!count) throw new BadRequestException('Invalid or expired code');

    return this.sessionFor(user, { isAdminSession: true });
  }

  /** Makes the token useless at once, also for someone who copied it. */
  async logout(token: TokenPayload): Promise<void> {
    await this.tokens.revoke(token);
  }

  async verify(dto: VerifyCodeDto) {
    const user = await this.findByEmail(dto);
    if (!user || !this.codes.matches(user, 'verify', dto.code)) {
      throw new BadRequestException('Invalid or expired code');
    }

    const verified = new UserModel(
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          verifiedAt: new Date(),
          code: null,
          codeExpireAt: null,
        },
      }),
    );
    return UserResponseDto.from(verified);
  }

  async resendCode(dto: EmailDto) {
    const user = await this.findByEmail(dto);
    if (user && !user.isVerified) await this.sendCode(user, 'verify');
    return {
      message: 'If this account needs verification, a new code was sent',
    };
  }

  async forgotPassword(dto: EmailDto) {
    const user = await this.findByEmail(dto);
    if (user && !user.isBanned) await this.sendCode(user, 'reset-password');
    return { message: 'If this account exists, a reset code was sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.findByEmail(dto);
    if (!user || !this.codes.matches(user, 'reset-password', dto.code)) {
      throw new BadRequestException('Invalid or expired code');
    }

    const now = new Date();
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS),
        passwordChangedAt: now,
        code: null,
        codeExpireAt: null,
        // Receiving the code proves that the address is theirs
        isVerified: true,
        verifiedAt: user.verifiedAt ?? now,
      },
    });
    return { message: 'Password updated, log in again' };
  }

  /** Exchanges the Better Auth cookie of a Google sign-in for our own token. */
  exchange(headers: Record<string, string | string[] | undefined>) {
    const cookie = headers.cookie;
    return this.signInWithGoogle(
      new Headers(typeof cookie === 'string' ? { cookie } : {}),
    );
  }

  /** Same as exchange, for mobile clients that hold the session token. */
  googleExchange(token: string) {
    return this.signInWithGoogle(
      new Headers({ authorization: `Bearer ${token}` }),
    );
  }

  private async signInWithGoogle(headers: Headers) {
    const session = await auth.api.getSession({ headers });
    if (!session?.user?.email || !session.user.emailVerified) {
      throw new UnauthorizedException('Invalid Google session');
    }
    // It has done its work. Left alone it could open a new session after a logout
    await this.prisma.authSession.deleteMany({
      where: { id: session.session.id },
    });

    const { name, image } = session.user;
    const email = session.user.email.toLowerCase();
    const existing = await this.findByEmail({ email });
    if (existing?.isBanned) {
      throw new UnauthorizedException('Invalid Google session');
    }
    if (existing) {
      return this.sessionFor(
        await this.recordLogin(await this.confirmOwnership(existing)),
      );
    }

    const [firstName, ...surNames] = name?.trim().split(/\s+/) ?? [];
    const user = await this.createUser(
      new UserModel({
        email,
        userName: this.userNameFrom(email),
        firstName: firstName?.slice(0, 50) || null,
        surName: surNames.join(' ').slice(0, 50) || null,
        image: image && image.length <= 255 ? image : null,
        isVerified: true,
        verifiedAt: new Date(),
        lastLogin: new Date(),
      }),
    );
    return this.sessionFor(user);
  }

  /**
   * An unverified account may have been opened by someone who does not own the
   * address. Once the owner arrives through Google, the old password must go.
   */
  private async confirmOwnership(user: UserModel): Promise<UserModel> {
    if (user.isVerified) return user;
    const now = new Date();
    return new UserModel(
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          verifiedAt: now,
          password: null,
          passwordChangedAt: now,
          code: null,
          codeExpireAt: null,
        },
      }),
    );
  }

  private async checkCredentials(dto: LoginDto): Promise<UserModel> {
    await this.loginLimit.check(dto.email);
    const user = await this.findByEmail(dto);
    const isValid = await bcrypt.compare(
      dto.password,
      user?.password ?? DUMMY_HASH,
    );
    if (!user?.password || !isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.isBanned) {
      throw new UnauthorizedException('This account is suspended');
    }
    return user;
  }

  private async isAdmin(user: UserModel): Promise<boolean> {
    return !!(await this.prisma.admin.findUnique({
      where: { userId: user.id },
    }));
  }

  private async recordLogin(user: UserModel): Promise<UserModel> {
    return new UserModel(
      await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() },
      }),
    );
  }

  /** Every account gets its wallet at the same time. */
  private async createUser(user: UserModel): Promise<UserModel> {
    return this.prisma.$transaction(async (tx) => {
      const created = new UserModel(await tx.user.create({ data: user }));
      await tx.userWallet.create({
        data: new UserWalletModel({ userId: created.id }),
      });
      return created;
    });
  }

  private async sendCode(user: UserModel, purpose: CodePurpose) {
    const { code, hash, expiresAt } = this.codes.issue(user.id, purpose);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { code: hash, codeExpireAt: expiresAt },
    });
    this.delivery.send(user.email, purpose, code);
  }

  private async findByEmail(user: Pick<UserModel, 'email'>) {
    const row = await this.prisma.user.findUnique({
      where: { email: user.email },
    });
    return row && new UserModel(row);
  }

  private async assertAvailable(
    user: Pick<RegisterDto, 'email' | 'userName' | 'phone'>,
  ) {
    const taken = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: user.email },
          { userName: user.userName },
          { phone: user.phone },
        ],
      },
    });
    if (!taken) return;
    if (taken.email === user.email) {
      throw new ConflictException('Email already registered');
    }
    if (taken.userName === user.userName) {
      throw new ConflictException('Username already taken');
    }
    throw new ConflictException('Phone number already registered');
  }

  private userNameFrom(email: string): string {
    const base = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '');
    return `${base.slice(0, 40) || 'user'}_${randomBytes(4).toString('hex')}`;
  }

  private sessionFor(user: UserModel, options?: { isAdminSession: boolean }) {
    return {
      user: UserResponseDto.from(user),
      token: this.tokens.sign(user.id, options),
    };
  }
}
