import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class JsonFileViwerService {
  public selectJson(name: string): any {
    const fs = require('fs');
    let data: string;
    try {
      data = fs.readFileSync('./json-files/' + name + '.json', 'utf8');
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
