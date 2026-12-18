import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

import {
  JsonFileViwerService,
  resolveJsonFilePath,
} from './json-file-viwer.service';

describe('resolveJsonFilePath', () => {
  const baseDir = resolve('/srv/app/json-files');

  it.each(['AMS-iii-C', 'AM0110_V_2', 'JICA_TCM_MS_P_V - trafic', 'v1.2'])(
    'accepts the plain file name %p',
    (name) => {
      expect(resolveJsonFilePath(name, baseDir)).toBe(
        join(baseDir, `${name}.json`),
      );
    },
  );

  it.each([
    '../package',
    '..',
    '...',
    'a/../../etc/passwd',
    'sub/file',
    'sub\\file',
    '/etc/passwd',
    '.hidden',
    '',
    'a\0b',
    'x'.repeat(200),
  ])('rejects %p with 400', (name) => {
    expect(() => resolveJsonFilePath(name, baseDir)).toThrow(
      BadRequestException,
    );
  });

  it('rejects a non-string name', () => {
    expect(() =>
      resolveJsonFilePath(['a'] as unknown as string, baseDir),
    ).toThrow(BadRequestException);
  });
});

describe('JsonFileViwerService', () => {
  const originalCwd = process.cwd();
  let workDir: string;
  let service: JsonFileViwerService;

  beforeAll(() => {
    workDir = mkdtempSync(join(tmpdir(), 'json-files-'));
    const filesDir = join(workDir, 'json-files');
    mkdirSync(filesDir);
    writeFileSync(
      join(filesDir, 'AMS-iii-C.json'),
      '{"methodology":{"code":"x"}}',
    );
    writeFileSync(join(workDir, 'secret.json'), '{"secret":true}');
    process.chdir(workDir);
    service = new JsonFileViwerService();
  });

  afterAll(() => {
    process.chdir(originalCwd);
    rmSync(workDir, { recursive: true, force: true });
  });

  it('returns the parsed file', async () => {
    await expect(service.selectJson('AMS-iii-C')).resolves.toEqual({
      methodology: { code: 'x' },
    });
  });

  it('returns 404 for a missing file', async () => {
    await expect(service.selectJson('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('does not read files outside json-files/', async () => {
    await expect(service.selectJson('../secret')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
