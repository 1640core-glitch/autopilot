import { describe, it, expect } from 'vitest';
import { escapeString } from './client';

describe('escapeString', () => {
  it('should return empty string for empty input', () => {
    expect(escapeString('')).toBe('');
  });

  it('should return unchanged string for normal text', () => {
    expect(escapeString('hello world')).toBe('hello world');
  });

  it('should escape single quotes', () => {
    expect(escapeString("it's a test")).toBe("it\\'s a test");
  });

  it('should escape double quotes', () => {
    expect(escapeString('say "hello"')).toBe('say \\"hello\\"');
  });

  it('should escape backslashes', () => {
    expect(escapeString('path\\to\\file')).toBe('path\\\\to\\\\file');
  });

  it('should escape newlines', () => {
    expect(escapeString('line1\nline2')).toBe('line1\\nline2');
  });

  it('should escape carriage returns', () => {
    expect(escapeString('line1\rline2')).toBe('line1\\rline2');
  });

  it('should escape tabs', () => {
    expect(escapeString('col1\tcol2')).toBe('col1\\tcol2');
  });

  it('should escape multiple special characters', () => {
    expect(escapeString("it's a \"test\"\nwith\\path")).toBe(
      "it\\'s a \\\"test\\\"\\nwith\\\\path"
    );
  });
});
