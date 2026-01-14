import { describe, it, expect } from 'vitest';
import { splitTextIntoChunks } from './chunking.js';

describe('Text Chunking', () => {
  it('should handle short text without splitting', () => {
    const text = 'Hello, this is a short text.';
    const chunks = splitTextIntoChunks(text);
    expect(chunks).toEqual(['Hello, this is a short text.']);
    expect(chunks[0].length).toBeLessThan(4000);
  });

  it('should split long text at paragraph boundaries', () => {
    const text = 'First paragraph.\n\nSecond paragraph.\n\nThird paragraph.';
    const chunks = splitTextIntoChunks(text, 20); // Small chunk size for testing
    expect(chunks.length).toBe(3);
    expect(chunks[0]).toBe('First paragraph.');
    expect(chunks[1]).toBe('Second paragraph.');
    expect(chunks[2]).toBe('Third paragraph.');
  });

  it('should split long text at sentence boundaries', () => {
    const text = 'This is sentence one. This is sentence two. This is sentence three.';
    const chunks = splitTextIntoChunks(text, 30); // Small chunk size for testing
    expect(chunks.length).toBe(3);
  });

  it('should handle very long text by splitting at boundaries', () => {
    const text = 'A'.repeat(10000);
    const chunks = splitTextIntoChunks(text, 4000);
    expect(chunks.length).toBe(3);
    expect(chunks[0].length).toBe(4000);
    expect(chunks[1].length).toBe(4000);
    expect(chunks[2].length).toBe(2000);
  });

  it('should preserve text content when splitting and joining', () => {
    const originalText = 'Paragraph one.\n\nParagraph two.\n\nParagraph three.';
    const chunks = splitTextIntoChunks(originalText, 20);
    const rejoined = chunks.join(' ');
    expect(rejoined).toContain('Paragraph one.');
    expect(rejoined).toContain('Paragraph two.');
    expect(rejoined).toContain('Paragraph three.');
  });

  it('should handle edge case of exactly chunkSize length', () => {
    const text = 'A'.repeat(4000);
    const chunks = splitTextIntoChunks(text, 4000);
    expect(chunks.length).toBe(1);
    expect(chunks[0].length).toBe(4000);
  });

  it('should handle edge case of text longer than chunkSize by 1', () => {
    const text = 'A'.repeat(4001);
    const chunks = splitTextIntoChunks(text, 4000);
    expect(chunks.length).toBe(2);
    expect(chunks[0].length).toBe(4000);
    expect(chunks[1].length).toBe(1);
  });
});