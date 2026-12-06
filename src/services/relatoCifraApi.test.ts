import { describe, expect, it } from 'vitest';
import { navegadorResumido } from './relatoCifraApi';

describe('navegadorResumido', () => {
  it('resume o agente sem guardar a versão nem o aparelho', () => {
    expect(navegadorResumido('Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'))
      .toBe('Chrome / Android');
    expect(navegadorResumido('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'))
      .toBe('Safari / iOS');
    expect(navegadorResumido('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox / Linux');
    expect(navegadorResumido('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0'))
      .toBe('Edge / Windows');
  });
});
