import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '@/modules/auth/casl';
import { CurrentUser, JwtPayload } from '@/modules/auth/decorators/current-user.decorator';
import { ParseUUIDPipe } from '@/common/pipes';
import { DocumentsService } from './documents.service';
import { DocumentResponseDto } from './dto';

@ApiTags('dobby-pet-documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('api/v1/dobby-pet/animals')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get(':id/documents')
  @CheckPolicies((ability) => ability.can('read', 'Document'))
  @ApiOperation({
    summary: "List an animal's documents",
    description: 'Read-only seeded rows — no upload/OCR pipeline this round.',
  })
  @ApiOkResponse({ type: [DocumentResponseDto] })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DocumentResponseDto[]> {
    return this.documentsService.findAllForAnimal(user.userId, id);
  }
}
