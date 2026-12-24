import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { AccountAccessService } from '../lib/account-access.service';
import { DocumentResponseDto } from './dto';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccountAccessService,
  ) {}

  /** Documents are read-only seeded rows this round — no upload/OCR pipeline. */
  async findAllForAnimal(userId: string, animalId: string): Promise<DocumentResponseDto[]> {
    const { accountIds } = await this.access.resolve(userId);
    await this.access.assertAnimalAccess(animalId, accountIds);

    const rows = await this.prisma.document.findMany({
      where: { animalId },
      orderBy: { addedOn: 'desc' },
    });

    return rows.map(
      (d) =>
        new DocumentResponseDto({
          id: d.id,
          animalId: d.animalId,
          filename: d.filename,
          kind: d.kind,
          pages: d.pages,
          sizeKb: d.sizeKb,
          addedOn: d.addedOn,
          extraction: d.extraction,
          recordsCreated: d.recordsCreated,
          confidence: d.confidence,
          failureReason: d.failureReason,
          note: d.note,
        }),
    );
  }
}
