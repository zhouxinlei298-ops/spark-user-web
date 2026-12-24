import { describe, expect, it } from 'vitest';
import { applicationIdError } from './application-id';

describe('optional creation application ID', () => {
  it.each([undefined, null, '', '   ', 'apollo-iam-introspection', ' a ', 'a'.repeat(64)])('accepts %s', (value) => {
    expect(applicationIdError(value)).toBeUndefined();
  });
  it.each(['AP123', 'ap123', 'App', 'app_id', '-app', 'app/id', 'a'.repeat(65), ['app']])('rejects %s', (value) => {
    expect(applicationIdError(value)).toBeTruthy();
  });
});
