import { answerQuestion, buildSystemPrompt, leadFromSearch, parsePromptCatalog } from './guideChat';

const ella = {
  id: 12,
  title: 'Ella tea country train',
  destination: 'Ella, Nuwara Eliya',
  category: 'TEA_TOURS',
  pricePerPerson: 40,
  guideName: 'Anjali',
  guideIsVerified: true
};

const yala = {
  id: 18,
  title: 'Yala leopard safari',
  destination: 'Yala',
  category: 'WILDLIFE_TOURS',
  pricePerPerson: 80,
  guideName: 'Sunil',
  guideIsVerified: true
};

const verified = {
  id: 3,
  verificationStatus: 'VERIFIED',
  userFirstName: 'Nimal',
  userLastName: 'Perera',
  address: 'Negombo',
  averageRating: 4.8,
  specialties: [{ specialty: 'Coast and city routes' }]
};

const pending = {
  id: 9,
  verificationStatus: 'PENDING',
  userFirstName: 'Hidden',
  userLastName: 'Guide',
  address: 'Colombo',
  averageRating: 5
};

test('the system prompt carries regions, pricing rules, and only the live tours', () => {
  const prompt = buildSystemPrompt({ tours: [ella], guides: [verified, pending] });

  expect(prompt).toContain('Ella & Tea Country');
  expect(prompt).toContain('Sigiriya');
  expect(prompt).toContain('Galle');
  expect(prompt).toContain('Wilpattu');
  expect(prompt).toContain('Kandy');
  expect(prompt).toContain('300 LKR per 1 USD');
  expect(prompt).toContain('stored in USD');
  expect(prompt).toContain('arranged directly with the guide');
  expect(prompt).toContain('onboarding fee');
  expect(prompt).toContain('"/tour/12"');
  expect(prompt).toContain('USD 40');
  expect(prompt).toContain('LKR 12,000');
  expect(prompt).not.toContain('Yala leopard safari');
  expect(prompt).toContain('"id":3');
  expect(prompt).not.toContain('"id":9');

  const catalog = parsePromptCatalog(prompt);
  expect(catalog.tours.map((tour) => tour.href)).toEqual(['/tour/12']);
  expect(catalog.guides.map((guide) => guide.id)).toEqual([3]);
});

test('a region question recommends the matching listing and no other tour', () => {
  const answer = answerQuestion('Ella and tea country', { tours: [ella, yala], guides: [verified] });

  expect(answer.listings.map((listing) => listing.href)).toEqual(['/tour/12']);
  expect(answer.text).toContain('Ella & Tea Country');
  expect(answer.text).toContain('300 per dollar');
});

test('a tour left out of the prompt cannot be recommended', () => {
  const prompt = buildSystemPrompt({ tours: [ella], guides: [verified] });
  const answer = answerQuestion('Yala safari and Ella tea', { prompt, tours: [ella, yala], guides: [verified, pending] });

  expect(answer.listings.map((listing) => listing.href)).toEqual(['/tour/12']);
  expect(answer.text).not.toContain('Yala leopard');
});

test('a custom route opens search and a message to one verified guide', () => {
  const answer = answerQuestion('15 nights Negombo to Colombo for 4 guests', {
    tours: [ella, yala],
    guides: [pending, verified]
  });
  const action = answer.actions[0];
  const params = new URLSearchParams(action.href.split('?')[1]);
  const lead = leadFromSearch(params);
  const message = new URLSearchParams(lead.messageHref.split('?')[1]);

  expect(action.type).toBe('custom_trip');
  expect(action.label).toBe('Ask Nimal Perera to arrange this trip');
  expect(params.get('destination')).toBe('Negombo');
  expect(params.get('guests')).toBe('4');
  expect(params.get('nights')).toBe('15');
  expect(params.get('from')).toBe('Negombo');
  expect(params.get('to')).toBe('Colombo');
  expect(params.get('operator')).toBe('guide');
  expect(params.get('guideId')).toBe('3');
  expect(lead.summary).toBe('15 nights Negombo to Colombo for 4 guests');
  expect(lead.messageHref.startsWith('/messages/new?')).toBe(true);
  expect(message.get('providerType')).toBe('GUIDE');
  expect(message.get('providerId')).toBe('3');
  expect(message.get('draft')).toContain('15 nights Negombo to Colombo for 4 guests');
  expect(message.get('draft')).toContain('USD or LKR');
  expect(answer.listings).toEqual([]);
});
