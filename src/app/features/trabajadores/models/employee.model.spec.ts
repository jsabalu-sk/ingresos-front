import { describe, expect, it } from 'vitest';
import {
  EmployeeBlock,
  blockStatus,
  blockStatusByEmployee,
  canResolveBlock,
  localToday,
} from './employee.model';

const block = (changes: Partial<EmployeeBlock> = {}): EmployeeBlock => ({
  id: 'b1',
  inicio: '2026-12-10T00:00:00.000Z',
  fin: '2026-12-20',
  motivo: 'Normas',
  resuelto: false,
  ...changes,
});

describe('blockStatus', () => {
  it('vigente entre inicio y fin (incluidos)', () => {
    expect(blockStatus(block(), '2026-12-10')).toBe('active');
    expect(blockStatus(block(), '2026-12-20')).toBe('active');
  });

  it('programado antes del inicio y terminado después del fin', () => {
    expect(blockStatus(block(), '2026-12-09')).toBe('scheduled');
    expect(blockStatus(block(), '2026-12-21')).toBe('expired');
  });

  it('levantado gana a las fechas', () => {
    expect(blockStatus(block({ resuelto: true }), '2026-12-15')).toBe('resolved');
  });
});

describe('canResolveBlock', () => {
  it('solo mientras no terminó', () => {
    expect(canResolveBlock('active')).toBe(true);
    expect(canResolveBlock('scheduled')).toBe(true);
    expect(canResolveBlock('expired')).toBe(false);
    expect(canResolveBlock('resolved')).toBe(false);
  });
});

describe('localToday', () => {
  it('usa la fecha local en yyyy-MM-dd', () => {
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('blockStatusByEmployee', () => {
  it('marca vigente sobre programado e ignora terminados y sin trabajador', () => {
    const map = blockStatusByEmployee(
      [
        { ...block({ inicio: '2026-12-25', fin: '2026-12-31' }), employeeId: '1' },
        { ...block(), employeeId: '1' },
        { ...block({ inicio: '2026-12-25', fin: '2026-12-31' }), employeeId: '2' },
        { ...block({ fin: '2026-12-11' }), employeeId: '3' },
        { ...block(), employeeId: '' },
      ],
      '2026-12-15',
    );
    expect([...map]).toEqual([
      ['1', 'active'],
      ['2', 'scheduled'],
    ]);
  });
});
