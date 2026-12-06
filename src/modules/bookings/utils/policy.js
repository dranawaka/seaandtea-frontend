export const ARRANGED_LABEL = 'Arranged';

export const DISCLAIMER =
  'Prices and payment are arranged directly with the guide or agency. Sea & Tea is not a party to the payment.';

export const HOW_STEPS = [
  'Send an enquiry with your date and group size. You get a reference and a chat thread.',
  'The guide or agency replies in that thread. Keep the conversation on Sea & Tea.',
  'When you both agree, mark the trip as arranged. Payment happens directly with them, not on this site.',
  'After the trip date you can leave a review.'
];

export const SYSTEM_TEXT = {
  ENQUIRY_CARD: 'Enquiry details',
  ARRANGEMENT_PROPOSED_BY_PROVIDER: 'Marked as arranged. Please confirm if that is right.',
  ARRANGEMENT_CLAIMED_BY_TRAVELLER: 'The traveller says this trip was arranged.',
  ARRANGEMENT_CONFIRMED: 'Both sides confirmed this trip is arranged.',
  ARRANGEMENT_DISPUTED: 'The traveller says this was not arranged.',
  COMPLETED: 'Marked as completed.',
  NOT_PROCEEDING: 'This enquiry is not proceeding.',
  REOPENED: 'This enquiry was reopened.',
  ENQUIRY_ASSIGNED: 'A guide was assigned to this enquiry.',
  ENQUIRY_REASSIGNED: 'This enquiry was reassigned.',
  MODERATION_NOTICE: 'An administrator opened this conversation to review a report.'
};

export function systemText(type) {
  return SYSTEM_TEXT[type] || 'Update';
}
