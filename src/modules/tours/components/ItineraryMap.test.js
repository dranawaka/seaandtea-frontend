import { buildItineraryStops } from './ItineraryMap';

const grandTour = {
  title: 'Grand Sri Lanka Discovery',
  destination: 'Negombo, Pinnawala, Dambulla, Sigiriya, Kandy, Colombo',
  meetingPoint: 'Bandaranaike Airport',
  itinerary: [
    { day: 1, places: ['Negombo'] },
    { day: 2, places: ['Sigiriya', 'Dambulla'] }
  ]
};

describe('buildItineraryStops', () => {
  test('builds the full route from the itinerary, not the destination list', () => {
    const stops = buildItineraryStops(grandTour);
    const queries = stops.map((stop) => stop.query);

    expect(queries).toContain('Sigiriya, Sri Lanka');
    expect(queries).toContain('Negombo, Sri Lanka');
    expect(queries.some((query) => query.includes('Pinnawala'))).toBe(false);
    expect(queries.join(' | ')).not.toContain('Negombo, Pinnawala');
  });
});
