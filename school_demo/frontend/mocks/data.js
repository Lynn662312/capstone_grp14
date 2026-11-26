export const sections = {
  assistant: 'Care Assistant',
  care: 'Find Care',
  finance: 'Financial Assistance',
};

export const topics = {
  'Personal Care': ['Why does my mother refuse to bathe?', 'What can I do when medication is refused?', 'How can I help with getting dressed?'],
  Communication: ['How can I improve communication?', 'How should I respond to repeated questions?', 'How do I handle aggressive behaviour?'],
  'Daily Activities': ['How can I create a familiar daily routine?', 'What activities can we enjoy together?'],
  'Safety & Well-being': ['How can I make the home safer?', 'How can I look after my own well-being?'],
  'Understanding Dementia': ['Why might behaviour change?', 'What changes might I notice as dementia progresses?'],
};

export const suggestedQuestions = [
  'Why does my mother refuse to bathe?',
  'How do I handle aggressive behaviour?',
  'How can I improve communication?',
];

export const sampleChats = [
  { id: 'bathing', title: 'Bathing difficulties', turns: [{ question: 'My mother keeps refusing when I try to help her take a bath. Why does this happen and what should I do?', answer: 'bathing' }] },
  { id: 'medication', title: 'Medication refusal', turns: [{ question: 'What can I do when medication is refused?', answer: 'medication' }] },
];

const dementiaUK = ['Dementia UK', 'Information and support for families', 'https://www.dementiauk.org/information-and-support/'];
const alzheimers = ['Alzheimer’s Society', 'Dementia information and support', 'https://www.alzheimers.org.uk/about-dementia'];
const personalCare = ['Alzheimer’s Society', 'Washing and bathing guidance', 'https://www.alzheimers.org.uk/get-support/daily-living/washing-and-bathing'];

export const answers = {
  bathing: {
    explanation: 'A person with dementia may refuse bathing because they feel they can still manage independently. They may also feel confused, uncomfortable, embarrassed or threatened when someone tries to help them undress or touch them.',
    steps: ['Explain calmly that you are there to help.', 'Offer simple choices, such as choosing the time or type of bathing.', 'Respect their privacy and allow them to do what they can independently.', 'If they become upset, pause and try again later.'],
    sources: [dementiaUK, personalCare],
  },
  medication: {
    explanation: 'A person with dementia may refuse medicine because the routine is unfamiliar, they are unsure what it is for, or taking it is uncomfortable.',
    steps: ['Explain one step at a time in a calm, familiar setting.', 'Pause and check what is worrying them.', 'Ask their pharmacist or clinician for advice before changing how prescribed medication is given.'],
    sources: [dementiaUK, alzheimers],
  },
  communication: {
    explanation: 'Noise, fatigue, and having to process several instructions at once can make a conversation harder to follow.',
    steps: ['Use a calm voice and short sentences.', 'Give the person time to respond.', 'Acknowledge how they feel and offer one simple choice at a time.'],
    sources: [dementiaUK, alzheimers],
  },
  behaviour: {
    explanation: 'Changes in behaviour can be a sign of discomfort, frustration, confusion, or an unmet need.',
    steps: ['Give them space and speak calmly.', 'Look for practical triggers such as noise, discomfort, or a change in routine.', 'Ask a healthcare professional for help if the change is sudden or there are safety concerns.'],
    sources: [dementiaUK, alzheimers],
  },
  daily: {
    explanation: 'Familiar routines can make daily tasks easier to recognise and give the person more opportunities to participate.',
    steps: ['Choose an activity they already enjoy.', 'Break the task into single steps and allow time for breaks.', 'Adapt the routine to how they feel that day.'],
    sources: [dementiaUK, alzheimers],
  },
  safety: {
    explanation: 'Good lighting, clear walkways, and familiar surroundings can support everyday activities at home.',
    steps: ['Keep frequently used items easy to find.', 'Review loose rugs and clutter with the family.', 'Ask a qualified professional for an individual assessment if falls or safety are a concern.'],
    sources: [dementiaUK, alzheimers],
  },
};

export const carePrompt = 'I’m looking for a dementia nursing home in Petaling Jaya, Selangor. The caregiver should be able to communicate in Mandarin or Cantonese. I need 24-hour supervision, medication management and assistance with daily activities. My budget is around RM3,000–RM4,000 per month.';

export const facilities = [
  { id: 'deluxe', name: 'De Luxe Retirement Home', distance: 3, price: 2820, type: 'Nursing Home', dementia: true, area: 'Petaling Jaya, Selangor', address: '35, Jalan SS 3/39, Taman Universiti, 47300 Petaling Jaya, Selangor, Malaysia', phone: '+60 12-291 3336', hours: '24 Hours', languages: 'Mandarin, Cantonese', services: ['Nursing Care', 'Dementia Care', 'Assisted Living', 'Day Care'], rooms: [['Single Room', 4020], ['Twin Sharing', 3520], ['Shared Room (3 persons)', 2820]], x: 79, y: 42, color: '#2cab54' },
  { id: 'day', name: 'Petaling Jaya Day Care', distance: 5, price: 1600, type: 'Day Care', dementia: true, area: 'Petaling Jaya, Selangor', hours: 'Weekdays, 9 am–5 pm', languages: 'English, Malay', services: ['Day Care', 'Dementia Care'], rooms: [['Day care programme', 1600]], x: 31, y: 52, color: '#8b9417' },
  { id: 'home', name: 'Subang Home Nursing', distance: 7.5, price: 3200, type: 'Home Care', dementia: true, area: 'Subang Jaya, Selangor', hours: 'By appointment', languages: 'English, Mandarin', services: ['Home Nursing', 'Dementia Care'], rooms: [['Home nursing plan', 3200]], x: 77, y: 65, color: '#dd7c12' },
  { id: 'respite', name: 'Selangor Respite Centre', distance: 10, price: 2400, type: 'Respite Care', dementia: false, area: 'Selangor', hours: 'By appointment', languages: 'English, Malay', services: ['Respite Care', 'Assisted Living'], rooms: [['Respite care plan', 2400]], x: 24, y: 30, color: '#da4829' },
];

export const financeGroups = ['Government Financial Assistance', 'Insurance Coverage & Claims', 'Other Financial Support Schemes'];

export const programmes = [
  { id: 'bwe', group: 0, name: 'Bantuan Warga Emas (BWE)', subtitle: 'Government Assistance · JKM', summary: 'Malaysian citizens aged 60 and above who need financial support may qualify for monthly assistance.', amount: 'RM600 / month', eligibility: 'Malaysian residents aged 60 or older who meet JKM household income and living arrangement conditions.', steps: 'Apply through JKM or your District Welfare Office.', documents: 'Identification, household income information, and documents requested by JKM.', contact: 'Department of Social Welfare Malaysia (JKM)', url: 'https://www.jkm.gov.my/' },
  { id: 'manulife', group: 1, name: 'Manulife', subtitle: 'Private Insurance · Medical Coverage', summary: 'Eligible Manulife policyholders may claim for hospitalisation, medical expenses and follow-up treatment, subject to policy terms.', amount: 'Up to RM3,000,000', eligibility: 'Malaysian citizens with an eligible policy. Hospitalisation, medical expenses and follow-up must meet the policy terms.', steps: 'Download the required forms, ask the treating doctor to complete the medical report, and submit through the claims portal, by mail, at a branch, or through your servicing agent.', documents: 'Medical and Accident Claim Form (L5191), attending physician’s statement (LF5192), original hospital bill, receipts, itemised bills, reports, and a copy of NRIC or passport.', contact: 'MYCARE@manulife.com', url: 'https://www.manulife.com.my/' },
  { id: 'aia', group: 1, name: 'AIA Malaysia – Critical Illness Cover', url: 'https://www.aia.com.my/' },
  { id: 'great-eastern', group: 1, name: 'Great Eastern Malaysia – Living Assurance', url: 'https://www.greateasternlife.com/my/' },
  { id: 'multici', group: 1, name: 'Manulife Malaysia – MultiCI Enrich', url: 'https://www.manulife.com.my/' },
  { id: 'prudential', group: 1, name: 'Prudential Malaysia – Homecare Programme', url: 'https://www.prudential.com.my/' },
  { id: 'fwd', group: 1, name: 'FWD Malaysia – Hayaat', url: 'https://www.fwd.com.my/' },
  { id: 'epf', group: 2, name: 'KWSP / EPF', subtitle: 'Retirement Savings · Medical Expenses', summary: 'Eligible EPF members may withdraw retirement savings for approved medical expenses and healthcare equipment.', amount: 'Up to eligible medical costs', eligibility: 'EPF members below 55 with available Akaun Sejahtera savings and eligible expenses.', steps: 'Apply through EPF e-Pengeluaran or an EPF branch.', documents: 'Identification, proof of relationship if applicable, medical report and supporting bills.', contact: 'Employees Provident Fund (KWSP)', url: 'https://www.kwsp.gov.my/' },
];

export const sampleProfile = {
  city: 'Petaling Jaya, Selangor', age: '48', relationship: 'Parent', recipientAge: '65',
  stage: 'Middle', language: 'Mandarin', living: 'With Family',
};

export const asset = name => '/school-assets/assets/' + name + '.webp';
