import { describe, expect, it } from 'vitest';
import { closestIcon, fixDiagramIcons, logosHas, shapeFor } from './diagram-icons';

const known = (n: string) => ['aws-lambda', 'opensearch', 'openai-icon', 'aws-s3', 'kafka', 'kafka-icon'].includes(n);

describe('diagram icons', () => {
  it('finds the closest real name', () => {
    expect(closestIcon('aws-lambda', known)).toBe('aws-lambda');
    expect(closestIcon('aws-opensearch', known)).toBe('opensearch');
    expect(closestIcon('openai', known)).toBe('openai-icon');
    expect(closestIcon('s3', known)).toBe('aws-s3');
    expect(closestIcon('nope', known)).toBeNull();
    expect(closestIcon('kafka', known)).toBe('kafka-icon');
  });

  it('falls back to a shape that reads like it', () => {
    expect(shapeFor('aws-aurora-x', 'Orders DB')).toBe('database');
    expect(shapeFor('foo', 'Uploads bucket')).toBe('disk');
    expect(shapeFor('foo', 'Users')).toBe('internet');
    expect(shapeFor('foo', 'Worker')).toBe('server');
  });

  it('fixes only architecture blocks', () => {
    const text = [
      'Intro (not:this)',
      '```mermaid',
      'architecture-beta',
      '  group cloud(logos:aws)[AWS] ',
      '  service os(logos:aws-opensearch)[Search] in cloud',
      '  service fn(logos:aws-lambda)[Fn] in cloud',
      '  service db(database)[DB]',
      '  service w(logos:zzz)[Worker]',
      '  fn:R --> L:os',
      '```',
      '```mermaid',
      'flowchart LR',
      '  service x(logos:zzz)[A]',
      '```',
    ].join('\n');
    const out = fixDiagramIcons(text, known);
    expect(out).toContain('group cloud(cloud)[AWS]');
    expect(out).toContain('service os(logos:opensearch)[Search] in cloud');
    expect(out).toContain('service fn(logos:aws-lambda)[Fn] in cloud');
    expect(out).toContain('service db(database)[DB]');
    expect(out).toContain('service w(server)[Worker]');
    expect(out).toContain('fn:R --> L:os');
    expect(out).toContain('  service x(logos:zzz)[A]');
    expect(out.startsWith('Intro (not:this)')).toBe(true);
  });

  it('fixes flowchart icon nodes', () => {
    const text = [
      '```mermaid',
      'flowchart LR',
      '  subgraph app[App]',
      '    fn@{ icon: "logos:aws-lambda", form: "square", label: "Fn", pos: "b" }',
      '    q@{ icon: "logos:kafka", form: "square", label: "Logs", pos: "b" }',
      '    z@{ icon: "logos:zustand", form: "square", label: "UI state", pos: "b" }',
      '  end',
      '  fn --> q',
      '```',
    ].join('\n');
    const out = fixDiagramIcons(text, known);
    expect(out).toContain('fn@{ icon: "logos:aws-lambda", form: "square", label: "Fn", pos: "b" }');
    expect(out).toContain('q@{ icon: "logos:kafka-icon"');
    expect(out).toContain('z@{ shape: rounded, label: "UI state" }');
    expect(out).toContain('  fn --> q');
  });

  it('reads the real logos set', () => {
    expect(logosHas('aws-lambda')).toBe(true);
    expect(logosHas('not-an-icon-xyz')).toBe(false);
    expect(logosHas('nextjs-icon')).toBe(false); // drawn with a mask: blank
    expect(logosHas('nextjs')).toBe(true);
  });
});
