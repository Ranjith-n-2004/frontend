import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'tests' || entry.name === 'node_modules') continue;
      files.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe('Data Integrity and Zero-Dummy-Data Policy', () => {
  const srcRoot = path.resolve(process.cwd(), 'src');
  const productionFiles = collectSourceFiles(srcRoot);

  it('does not contain Faker, random data generation for records, or hardcoded sample records', () => {
    for (const file of productionFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/faker/i);
      if (!file.endsWith('AppContext.tsx')) {
        // AppContext uses Math.random strictly for toast UI ID uniqueness, never for records
        expect(content).not.toMatch(/Math\.random\s*\(/);
      }
      expect(content).not.toMatch(/sampleVessels|mockVessels|dummyData|seedData/i);
    }
  });
});
