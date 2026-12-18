import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { readFile } from 'fs/promises';
import { resolve, sep } from 'path';

const SAFE_FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,127}$/;

export function resolveJsonFilePath(
  name: string,
  baseDir = resolve(process.cwd(), 'json-files'),
): string {
  if (
    typeof name !== 'string' ||
    !SAFE_FILE_NAME.test(name) ||
    name.includes('..')
  ) {
    throw new BadRequestException('Invalid file name');
  }

  const filePath = resolve(baseDir, `${name}.json`);
  if (!filePath.startsWith(baseDir + sep)) {
    throw new BadRequestException('Invalid file name');
  }
  return filePath;
}

@Injectable()
export class JsonFileViwerService {
  public async selectJson(name: string): Promise<unknown> {
    const filePath = resolveJsonFilePath(name);
    let data: string;
    try {
      data = await readFile(filePath, 'utf8');
    } catch (error) {
      // Don't send the fs error: it carries the server-side path.
      if (error?.code === 'ENOENT') {
        throw new NotFoundException('File not found');
      }
      throw error;
    }
    return JSON.parse(data);
  }
}
