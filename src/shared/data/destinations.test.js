import { destinationSummary, splitDestinations } from './destinations';

describe('destination lists', () => {
  test('splits a comma-separated route into places', () => {
    expect(splitDestinations('Negombo, Kandy, Galle, Colombo')).toEqual([
      'Negombo',
      'Kandy',
      'Galle',
      'Colombo'
    ]);
  });

  test('summarizes a long route as first to last', () => {
    expect(destinationSummary('Negombo, Pinnawala, Dambulla, Sigiriya, Kandy, Colombo')).toBe('Negombo to Colombo');
    expect(destinationSummary('Ella')).toBe('Ella');
    expect(destinationSummary('')).toBe('');
  });
});
