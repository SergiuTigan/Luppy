import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { validate as uuidValidate, version as uuidVersion } from 'uuid';

@Injectable()
export class ParseUUIDPipe implements PipeTransform<string, string> {
  transform(value: string, metadata: ArgumentMetadata): string {
    if (!uuidValidate(value) || uuidVersion(value) !== 4) {
      throw new BadRequestException(
        `Validation failed: "${metadata.data}" must be a valid UUID v4`,
      );
    }
    return value;
  }
}
