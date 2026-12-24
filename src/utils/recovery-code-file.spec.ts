import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildRecoveryCodesFileContent, buildRecoveryCodesFileName, downloadRecoveryCodesFile } from './recovery-code-file';

describe('recovery code file download', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('builds one-time response codes into a line-delimited text file', () => {
    expect(buildRecoveryCodesFileContent(['ABCDE-FGHJK-LMNPQ', 'RSTUV-WXYZ2-34567'])).toBe('ABCDE-FGHJK-LMNPQ\nRSTUV-WXYZ2-34567\n');
    expect(buildRecoveryCodesFileContent([])).toBe('');
  });

  it('uses the generation timestamp as a deterministic file name', () => {
    expect(buildRecoveryCodesFileName(new Date(2026, 8, 23, 9, 8, 7))).toBe('recovery-codes-20260923-090807.txt');
  });

  it('downloads in-memory response codes without requesting the server again', () => {
    const createObjectURL = vi.fn((_input: Blob): string => 'blob:recovery-codes');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    const anchor = {
      href: '',
      download: '',
      click: vi.fn(),
    };
    const appendChild = vi.fn();
    const removeChild = vi.fn();
    vi.stubGlobal('document', {
      createElement: vi.fn(() => anchor),
      body: { appendChild, removeChild },
    });

    const downloaded = downloadRecoveryCodesFile(['ABCDE-FGHJK-LMNPQ'], new Date(2026, 8, 23, 9, 8, 7));

    expect(downloaded).toBe(true);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/plain;charset=utf-8');
    expect(anchor.href).toBe('blob:recovery-codes');
    expect(anchor.download).toBe('recovery-codes-20260923-090807.txt');
    expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:recovery-codes');
  });

  it('does not create a download when the one-time response is empty', () => {
    const createObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });

    expect(downloadRecoveryCodesFile([])).toBe(false);
    expect(createObjectURL).not.toHaveBeenCalled();
  });
});
