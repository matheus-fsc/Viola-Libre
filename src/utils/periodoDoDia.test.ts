import { describe, expect, it } from 'vitest';
import { periodoDoDia } from './periodoDoDia';

describe('periodoDoDia', () => {
  it.each([[0, 'noite'], [4, 'noite'], [5, 'manha'], [7, 'manha'], [8, 'dia'], [16, 'dia'], [17, 'tarde'], [18, 'tarde'], [19, 'noite'], [23, 'noite']] as const)(
    '%ih é %s', (hora, periodo) => expect(periodoDoDia(hora)).toBe(periodo),
  );
});
