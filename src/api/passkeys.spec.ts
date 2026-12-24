import { describe, expect, it, vi } from 'vitest';

import { browserPublicKeyCreationOptions, disablePasskey, enablePasskey, passkeyRegistrationProof } from './passkeys';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: { post } }));

describe('passkey management helpers', () => {
  it('posts lifecycle transitions to owner-scoped credential endpoints', async () => {
    post.mockResolvedValue(true);

    await expect(disablePasskey(7)).resolves.toBe(true);
    await expect(enablePasskey(8)).resolves.toBe(true);

    expect(post).toHaveBeenNthCalledWith(1, { url: '/me/passkeys/7/disable' });
    expect(post).toHaveBeenNthCalledWith(2, { url: '/me/passkeys/8/enable' });
  });

  it('decodes registration options for the browser', () => {
    const options = browserPublicKeyCreationOptions({
      challenge: 'AQID',
      rp: { id: 'console.example.test', name: 'Console' },
      user: { id: 'BAU', name: 'user', displayName: 'User' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      excludeCredentials: [{ type: 'public-key', id: 'Bgc' }],
    });
    expect(Array.from(options.challenge as Uint8Array)).toEqual([1, 2, 3]);
    expect(Array.from(options.user.id as Uint8Array)).toEqual([4, 5]);
    expect(Array.from(options.excludeCredentials?.[0].id as Uint8Array)).toEqual([6, 7]);
  });

  it('builds a registration proof without exposing binary fields in errors', () => {
    const credential = {
      id: 'credential-id',
      type: 'public-key',
      rawId: Uint8Array.from([1]).buffer,
      response: {
        clientDataJSON: Uint8Array.from([2]).buffer,
        attestationObject: Uint8Array.from([3]).buffer,
        getTransports: vi.fn(() => ['internal']),
      },
    } as unknown as PublicKeyCredential;
    expect(passkeyRegistrationProof(credential, 'challenge-1', 'Laptop')).toEqual({
      deviceName: 'Laptop',
      challengeId: 'challenge-1',
      id: 'credential-id',
      rawId: 'AQ',
      type: 'public-key',
      clientDataJson: 'Ag',
      attestationObject: 'Aw',
      transports: 'internal',
    });
  });
});
