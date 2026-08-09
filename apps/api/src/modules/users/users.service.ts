import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { AccountStatus, Prisma } from '@prisma/client';

import { PrismaService } from '@/prisma/prisma.service';
import { PaginatedDto } from '@/common/dto';
import { CreateUserDto, UpdateUserDto, UserResponseDto, UserQueryDto } from './dto';

/** Fields to select when returning user data — never includes passwordHash. */
const USER_SELECT = {
  id: true,
  email: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  role: {
    select: { id: true, slug: true, name: true },
  },
} as const;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** List users with pagination and optional filters. */
  async findAll(query: UserQueryDto): Promise<PaginatedDto<UserResponseDto>> {
    const { page = 1, limit = 20, status, roleId, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};
    if (status) where.status = status as AccountStatus;
    if (roleId) where.roleId = roleId;
    if (search) where.email = { contains: search, mode: 'insensitive' };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: USER_SELECT,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    const data = users.map((user) => this.toDto(user));
    return new PaginatedDto(data, total, page, limit);
  }

  /** Find a single user by ID. @throws NotFoundException if missing. */
  async findById(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: USER_SELECT });
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }
    return this.toDto(user);
  }

  /**
   * Create a new user. Hashes the password with argon2.
   * @throws ConflictException if the email is already taken.
   * @throws NotFoundException if the given roleId does not exist.
   */
  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException(`A user with email "${dto.email}" already exists`);
    }

    if (dto.roleId) {
      const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
      if (!role) {
        throw new NotFoundException(`Role with ID "${dto.roleId}" not found`);
      }
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        roleId: dto.roleId ?? null,
        status: AccountStatus.ACTIVE,
      },
      select: USER_SELECT,
    });

    this.logger.log(`Created user ${user.email}`);
    return this.toDto(user);
  }

  /**
   * Update an existing user. If a new password is provided, it is hashed.
   * @throws NotFoundException if the user does not exist.
   * @throws ConflictException if updating to an email that is already taken.
   */
  async update(id: string, dto: UpdateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    if (dto.email && dto.email !== existingUser.email) {
      const emailTaken = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (emailTaken) {
        throw new ConflictException(`A user with email "${dto.email}" already exists`);
      }
    }

    if (dto.roleId) {
      const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
      if (!role) {
        throw new NotFoundException(`Role with ID "${dto.roleId}" not found`);
      }
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (dto.email !== undefined) updateData.email = dto.email;
    if (dto.roleId !== undefined) updateData.role = { connect: { id: dto.roleId } };
    if (dto.password !== undefined) updateData.passwordHash = await argon2.hash(dto.password);

    const user = await this.prisma.user.update({
      where: { id },
      data: updateData,
      select: USER_SELECT,
    });

    this.logger.log(`Updated user ${user.email}`);
    return this.toDto(user);
  }

  /**
   * Disable a user (soft-delete) by setting status to DISABLED and revoking
   * all active sessions. Guards: cannot disable self.
   */
  async disable(id: string, requestingUserId: string): Promise<UserResponseDto> {
    if (id === requestingUserId) {
      throw new BadRequestException('Cannot disable your own account');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    const [disabled] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { status: AccountStatus.DISABLED },
        select: USER_SELECT,
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    this.logger.log(`Disabled user ${disabled.email}`);
    return this.toDto(disabled);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private toDto(user: any): UserResponseDto {
    return new UserResponseDto({
      id: user.id,
      email: user.email,
      status: user.status,
      role: user.role ? { id: user.role.id, slug: user.role.slug, name: user.role.name } : null,
      createdAt: user.createdAt,
    });
  }
}
