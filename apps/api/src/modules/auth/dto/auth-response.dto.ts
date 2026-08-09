import { ApiProperty } from '@nestjs/swagger';

class RoleInfoDto {
  @ApiProperty({ example: 'admin' })
  slug: string;

  @ApiProperty({ example: 'Administrator' })
  name: string;
}

class PermissionDto {
  @ApiProperty({ example: 'read' })
  action: string;

  @ApiProperty({ example: 'User' })
  subject: string;
}

class AuthUserDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiProperty({ example: 'ACTIVE' })
  status: string;

  @ApiProperty({ description: 'User role info', type: RoleInfoDto, nullable: true })
  role: RoleInfoDto | null;

  @ApiProperty({ description: 'Granted permissions', type: [PermissionDto] })
  permissions: PermissionDto[];
}

export class AuthResponseDto {
  @ApiProperty({ description: 'JWT access token (RS256)' })
  accessToken: string;

  @ApiProperty({ description: 'Opaque refresh token for token rotation' })
  refreshToken: string;

  @ApiProperty({ description: 'Authenticated user profile', type: AuthUserDto })
  user: AuthUserDto;
}

export class TokenResponseDto {
  @ApiProperty({ description: 'New JWT access token (RS256)' })
  accessToken: string;

  @ApiProperty({ description: 'New refresh token (rotated)' })
  refreshToken: string;
}
