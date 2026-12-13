import CreateTour from '../pages/CreateTour';
import GuideTours from '../pages/GuideTours';
import TourDetail from '../pages/TourDetail';
import {
  applyTemplate,
  assignRoles,
  durationWarning,
  guideGate,
  moveStop,
  publishIssues,
  routeCardLabel,
  setAsStart,
  stepIssues,
  stopsForSave
} from './tourListing';

function readyForm() {
  const form = applyTemplate('galle-fort');
  form.routeStops = form.routeStops.map((stop) => ({ ...stop, pinConfirmed: true }));
  form.images = [{ url: 'https://example.com/fort.jpg', alt: 'Galle Fort ramparts', cover: true, width: 1600, height: 900 }];
  form.guidelinesAccepted = true;
  form.languages = ['English'];
  return form;
}

describe('tour listing wizard', () => {
  test('wizard pages load', () => {
    expect(typeof CreateTour).toBe('function');
    expect(typeof GuideTours).toBe('function');
    expect(typeof TourDetail).toBe('function');
  });

  test('reorder keeps the start stop at index 0', () => {
    const stops = assignRoles([
      { name: 'Harbour', formattedAddress: 'A' },
      { name: 'Beach', formattedAddress: 'B' },
      { name: 'Hill', formattedAddress: 'C' }
    ], false);
    const moved = moveStop(stops, 2, 1, false);
    expect(moved[0].name).toBe('Harbour');
    expect(moved[0].role).toBe('START');
    expect(moved[2].role).toBe('END');
  });

  test('set as start swaps roles', () => {
    const stops = assignRoles([
      { name: 'Harbour', formattedAddress: 'A' },
      { name: 'Beach', formattedAddress: 'B' },
      { name: 'Hill', formattedAddress: 'C' }
    ], false);
    const next = setAsStart(stops, 2, false);
    expect(next[0].name).toBe('Hill');
    expect(next[0].role).toBe('START');
    expect(next.map((stop) => stop.role)).toEqual(['START', 'WAYPOINT', 'END']);
  });

  test('round trip end mirrors the start', () => {
    const stops = assignRoles([
      { name: 'Harbour', formattedAddress: 'Gate', lat: 1, lng: 2, pinConfirmed: true },
      { name: 'Beach', formattedAddress: 'Cove', lat: 3, lng: 4, pinConfirmed: true },
      { name: 'Other', formattedAddress: 'X', lat: 9, lng: 9, pinConfirmed: false }
    ], true);
    expect(stops[2].name).toBe('Harbour');
    expect(stops[2].lat).toBe(1);
    expect(stops[2].pinConfirmed).toBe(true);
  });

  test('duration warning does not block publish', () => {
    const form = readyForm();
    form.durationHours = '4';
    form.routeStops = [{
      ...form.routeStops[0],
      arrivalOffsetMinutes: 200,
      dwellMinutes: 100,
      pinConfirmed: true
    }];
    expect(durationWarning(form.durationHours, form.routeStops)).toMatch(/longer than/);
    expect(publishIssues(form).some((issue) => issue.includes('longer than'))).toBe(false);
  });

  test('card label counts stops from the start name', () => {
    const stops = assignRoles([
      { name: 'Mirissa Harbour', formattedAddress: 'Harbour' },
      { name: 'Secret Beach', formattedAddress: 'Beach' },
      { name: 'Coconut Tree Hill', formattedAddress: 'Hill' }
    ], false);
    expect(routeCardLabel(stops)).toBe('Mirissa Harbour · 3 stops');
  });

  test('unconfirmed pins block publish and blank rows are dropped', () => {
    const form = readyForm();
    form.routeStops = [
      { ...form.routeStops[0], pinConfirmed: false },
      { name: '', formattedAddress: '', lat: null, lng: null }
    ];
    expect(stopsForSave(form.routeStops, false)).toHaveLength(1);
    expect(stepIssues(form, 3).some((issue) => issue.includes('confirmed pin'))).toBe(true);
  });

  test('guide gate maps verification to publish rights', () => {
    expect(guideGate({ listing: { status: 'VERIFIED', feeStatus: 'PAID' } }).canPublish).toBe(true);
    expect(guideGate({ listing: { status: 'PENDING', feeStatus: 'DUE' } })).toMatchObject({
      state: 'PENDING',
      canPublish: false,
      canSubmit: true
    });
    expect(guideGate(null, true)).toMatchObject({ state: 'UNVERIFIED', canSubmit: false, unknown: true });
  });

  test('templates prefill a known category and destination', () => {
    const form = applyTemplate('yala-safari');
    expect(form.category).toBe('WILDLIFE_TOURS');
    expect(form.destinations).toEqual(['Yala']);
    expect(form.routeStops[0].role).toBe('START');
    expect(form.routeStops[0].name).toBe('Yala Palatupana gate');
  });

  test('a small cover photo blocks publish', () => {
    const form = readyForm();
    form.images = [{ url: 'https://example.com/small.jpg', alt: 'Small', cover: true, tooSmall: true }];
    expect(stepIssues(form, 5).some((issue) => issue.includes('1200'))).toBe(true);
  });
});
