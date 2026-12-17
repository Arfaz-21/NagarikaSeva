import api from '../services/api'

export const FALLBACK_CERTIFICATES = [
  {
    id: 1,
    name: 'Income Certificate',
    nameKn: 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ',
    category: 'Government',
    website: 'https://ajsk.karnataka.gov.in/NK5_Online/Login/Login_Public?',
    processingTime: '7-15 days',
    validity: '1 year (or as specified)',
    requiredDocs: ['Aadhaar Card', 'Ration Card', 'Salary Slip / Self-Declaration'],
    procedure: {
      online: [
        'Visit ajsk.karnataka.gov.in (Nadakacheri) and log in with your mobile number and OTP.',
        'Select "Income Certificate" and fill in personal, family, and annual income details.',
        'Upload scanned copies of Aadhaar Card, Ration Card, and Salary Slip / Self-Declaration.',
        'Pay the nominal application fee online and save the acknowledgement number.',
        'Track status online and download the digitally signed certificate once approved.'
      ],
      offline: [
        'Visit your nearest Nadakacheri / Atalji Janasnehi Kendra (AJSK) or Taluk Office.',
        'Collect and fill out the Income Certificate application form.',
        'Attach self-attested copies of Aadhaar Card, Ration Card, and Salary Slip / Self-Declaration.',
        'Submit the form at the counter, pay the fee, and collect the acknowledgement slip.',
        'Collect the signed certificate after Revenue Inspector / Tahsildar verification.'
      ]
    }
  },
  {
    id: 2,
    name: 'Caste Certificate',
    nameKn: 'ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ',
    category: 'Government',
    website: 'https://ajsk.karnataka.gov.in/NK5_Online/Login/Login_Public?',
    processingTime: '5-10 days',
    validity: 'Lifetime / 5 years (for some categories)',
    requiredDocs: ['Aadhaar Card', 'Parents Caste Certificate', 'School Transfer Certificate'],
    procedure: {
      online: [
        'Log in to ajsk.karnataka.gov.in using your registered mobile number and OTP.',
        'Choose "Caste Certificate" and enter applicant and parent caste/sub-caste details.',
        'Upload Aadhaar Card, Parents Caste Certificate, and School Transfer Certificate.',
        'Pay the application fee online and note the RD/acknowledgement number.',
        'Download the verified certificate from the portal once approved.'
      ],
      offline: [
        'Visit the nearest Nadakacheri / AJSK center or Taluk Office.',
        'Fill out the Caste Certificate application form with family caste details.',
        'Attach copies of Aadhaar Card, Parents Caste Certificate, and School Transfer Certificate.',
        'Submit at the counter and obtain the acknowledgement receipt.',
        'Collect the certificate after local verification by the Revenue Inspector and Tahsildar.'
      ]
    }
  },
  {
    id: 3,
    name: 'Domicile Certificate',
    nameKn: 'ನಿವಾಸ ಪ್ರಮಾಣಪತ್ರ',
    category: 'Government',
    website: 'https://ajsk.karnataka.gov.in/NK5_Online/Login/Login_Public?',
    processingTime: '7-10 days',
    validity: '5 years',
    requiredDocs: ['Aadhaar Card', 'Address Proof', 'Ration Card'],
    procedure: {
      online: [
        'Log in at ajsk.karnataka.gov.in with your mobile number and OTP.',
        'Select "Domicile Certificate" and enter your duration of stay in Karnataka.',
        'Upload Aadhaar Card, Address Proof, and Ration Card.',
        'Pay the nominal fee online and save the acknowledgement number.',
        'Download the approved Domicile Certificate from the portal.'
      ],
      offline: [
        'Visit the nearest Nadakacheri / AJSK center or Taluk Office.',
        'Complete the Domicile Certificate form with residential history details.',
        'Attach self-attested copies of Aadhaar Card, Address Proof, and Ration Card.',
        'Submit the form at the counter and collect the receipt.',
        'Collect the issued certificate once field verification is completed.'
      ]
    }
  },
  {
    id: 4,
    name: 'Birth Certificate',
    nameKn: 'ಜನನ ಪ್ರಮಾಣಪತ್ರ',
    category: 'Identity',
    website: 'https://ejanma.karnataka.gov.in/frmDownloadCertificate.aspx?',
    processingTime: '3-7 days',
    validity: 'Lifetime',
    requiredDocs: ['Hospital Birth Record', 'Parents ID Proof'],
    procedure: {
      online: [
        'Visit ejanma.karnataka.gov.in and open the Birth Certificate / Download section.',
        'Enter the birth registration number or child/parent details and hospital reference.',
        'Upload Hospital Birth Record and Parents ID Proof if applying for registration/correction.',
        'Verify via mobile OTP and submit the request.',
        'Download the digitally signed Birth Certificate PDF.'
      ],
      offline: [
        'Visit the local Municipal Corporation, Town Panchayat, or Gram Panchayat Registrar office.',
        'Fill out the Birth Registration / Certificate request form.',
        'Submit the Hospital Birth Record and copies of Parents ID Proof.',
        'Pay the applicable fee at the counter and collect the receipt.',
        'Collect the printed Birth Certificate on the specified date.'
      ]
    }
  },
  {
    id: 5,
    name: 'Residence Certificate',
    nameKn: 'ವಾಸಸ್ಥಳ ಪ್ರಮಾಣಪತ್ರ',
    category: 'Government',
    website: 'https://ajsk.karnataka.gov.in/NK5_Online/Login/Login_Public?',
    processingTime: '7 days',
    validity: '3 years',
    requiredDocs: ['Aadhaar Card', 'Electricity / Water Bill', 'Ration Card'],
    procedure: {
      online: [
        'Log in to ajsk.karnataka.gov.in with your mobile number and OTP.',
        'Select "Residence Certificate" and fill in your current residential address.',
        'Upload Aadhaar Card, recent Electricity / Water Bill, and Ration Card.',
        'Pay the processing fee online and keep the acknowledgement number.',
        'Download the Residence Certificate once approved.'
      ],
      offline: [
        'Visit the nearest Nadakacheri / AJSK center or Taluk Office.',
        'Fill in the Residence Certificate application form.',
        'Attach copies of Aadhaar Card, Electricity / Water Bill, and Ration Card.',
        'Submit at the counter and collect the acknowledgement slip.',
        'Collect the signed certificate after address verification.'
      ]
    }
  },
  {
    id: 6,
    name: 'Adhar Card',
    nameKn: 'ಆಧಾರ್ ಕಾರ್ಡ್',
    category: 'Identity',
    website: 'https://uidai.gov.in/en/?',
    processingTime: '15-30 days',
    validity: 'Lifetime',
    requiredDocs: ['Proof of Identity', 'Proof of Address', 'Date of Birth Proof'],
    procedure: {
      online: [
        'Visit uidai.gov.in/en/ and book an appointment at an Aadhaar Seva Kendra (for new enrolment or biometrics).',
        'For address or document updates, log in to MyAadhaar with your Aadhaar number and OTP.',
        'Upload scanned Proof of Identity, Proof of Address, and Date of Birth Proof.',
        'Submit the request and note the Service Request Number (SRN).',
        'Download your e-Aadhaar PDF once the update/enrolment is processed.'
      ],
      offline: [
        'Visit the nearest Aadhaar Seva Kendra, Post Office, or designated Bank Aadhaar center.',
        'Carry original Proof of Identity, Proof of Address, and Date of Birth Proof.',
        'Fill out the Aadhaar Enrolment / Update form and submit it at the counter.',
        'Complete biometric capture (fingerprints, iris scan, and photograph).',
        'Collect the acknowledgement slip with Enrolment ID to track status and download/receive the card.'
      ]
    }
  },
  {
    id: 7,
    name: 'Ration Card',
    nameKn: 'ಪಡಿತರ ಚೀಟಿ',
    category: 'Government',
    website: 'https://www.ahara.karnataka.gov.in/Home/EServices?',
    processingTime: '15-30 days',
    validity: 'Lifetime',
    requiredDocs: ['Aadhaar Card', 'Address Proof', 'Income Certificate', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit ahara.karnataka.gov.in/Home/EServices and select New Ration Card / e-Services.',
        'Authenticate using the head of family Aadhaar number and OTP.',
        'Enter family member details and upload Aadhaar Card, Address Proof, Income Certificate, and photos.',
        'Submit the application and save the acknowledgement number.',
        'Track approval online and download the e-Ration Card once issued.'
      ],
      offline: [
        'Visit the nearest Food & Civil Supplies Office, Gram One, or Karnataka One center.',
        'Collect and fill out the New Ration Card application form.',
        'Attach copies of Aadhaar Cards for all family members, Address Proof, Income Certificate, and photos.',
        'Complete biometric / e-KYC verification at the center.',
        'Collect the acknowledgement receipt and receive the Ration Card after verification.'
      ]
    }
  },
  {
    id: 8,
    name: 'Record of Rights, Tenancy and Crops (RTC)',
    nameKn: 'ಪಹಣಿ / ಆರ್‌ಟಿಸಿ',
    category: 'Government',
    website: 'https://landrecords.karnataka.gov.in/Service2/?',
    processingTime: 'Instant / 1-3 days',
    validity: 'As per latest land record',
    requiredDocs: ['Survey Number', 'District / Taluk / Hobli / Village Details', 'Aadhaar Card'],
    procedure: {
      online: [
        'Visit landrecords.karnataka.gov.in/Service2/ (Bhoomi portal).',
        'Select District, Taluk, Hobli, Village, and enter the land Survey Number.',
        'Choose the year and period, then fetch and verify the owner/crop details.',
        'Pay the nominal fee online if downloading a digitally signed i-RTC.',
        'Download or print the RTC (Pahani) immediately.'
      ],
      offline: [
        'Visit the nearest Bhoomi Kendra, Nadakacheri, Taluk Office, or Gram One center.',
        'Provide District, Taluk, Hobli, Village, and Survey Number along with your Aadhaar Card.',
        'Pay the nominal government fee at the counter.',
        'Collect the official stamped and signed RTC (Pahani) printout.'
      ]
    }
  },
  {
    id: 9,
    name: 'PAN Card',
    nameKn: 'ಪ್ಯಾನ್ ಕಾರ್ಡ್',
    category: 'Identity',
    website: 'https://www.protean-tinpan.com/?',
    processingTime: '10-15 days',
    validity: 'Lifetime',
    requiredDocs: ['Aadhaar Card', 'Proof of Identity', 'Proof of Date of Birth', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit protean-tinpan.com and select "Online PAN Application" (Form 49A for Indian citizens).',
        'Fill in personal, contact, and AO code details and choose e-KYC / e-Sign or physical document submission.',
        'Upload scanned Aadhaar Card, Proof of Identity, Date of Birth Proof, and Passport Size Photo.',
        'Pay the application fee online and note the 15-digit acknowledgement number.',
        'Download the e-PAN once processed; the physical PAN card is delivered by post.'
      ],
      offline: [
        'Visit the nearest Protean (NSDL) TIN-FC / PAN Seva Kendra.',
        'Collect and fill out Form 49A with black ink and affix two passport-size photographs.',
        'Attach self-attested copies of Aadhaar Card, Proof of Identity, and Proof of Date of Birth.',
        'Submit the form at the counter, pay the prescribed fee, and collect the acknowledgement slip.',
        'Track status using the acknowledgement number until the PAN card arrives by post.'
      ]
    }
  },
  {
    id: 10,
    name: 'Driving Licence',
    nameKn: 'ಚಾಲನಾ ಪರವಾನಗಿ',
    category: 'Identity',
    website: 'https://sarathi.parivahan.gov.in/',
    processingTime: '15-30 days',
    validity: '20 years (or up to age 40/50)',
    requiredDocs: ["Learner's Licence", 'Aadhaar Card', 'Age Proof', 'Address Proof', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit sarathi.parivahan.gov.in, select Karnataka as your state, and choose "Apply for Driving Licence".',
        "Enter your Learner's Licence number and Date of Birth to auto-fill application details.",
        'Upload required documents, photograph/signature, and pay the driving test & licence fee online.',
        'Book a driving test slot at your selected RTO.',
        'Appear for the practical driving test at the RTO; once passed, download/receive your Driving Licence.'
      ],
      offline: [
        'Visit your jurisdictional RTO (Regional Transport Office) or Karnataka One center.',
        "Collect and fill out Form 4 along with your valid Learner's Licence.",
        'Attach self-attested copies of Aadhaar Card, Age Proof, Address Proof, and Passport Size Photos.',
        'Pay the driving test fee at the RTO counter and schedule your driving test.',
        'Complete the practical driving test with the RTO inspector; the Driving Licence is dispatched by post.'
      ]
    }
  },
  {
    id: 11,
    name: 'Disability Certificate / UDID Card',
    nameKn: 'ಅಂಗವಿಕಲ ಪ್ರಮಾಣಪತ್ರ / ಯುಡಿಐಡಿ ಕಾರ್ಡ್',
    category: 'Identity',
    website: 'https://www.swavlambancard.gov.in/?utm_source=chatgpt.com',
    processingTime: '15-30 days',
    validity: 'Permanent / As specified by Medical Board',
    requiredDocs: ['Aadhaar Card', 'Passport Size Photo', 'Address Proof', 'Medical Reports / Existing Disability Certificate'],
    procedure: {
      online: [
        'Visit swavlambancard.gov.in and select "Apply for Disability Certificate & UDID Card".',
        'Fill in personal, disability, employment, and identity details in the online form.',
        'Upload scanned Passport Size Photo, Signature/Thumb impression, Address Proof, Aadhaar Card, and Medical Reports.',
        'Submit the application to receive an Enrolment Number and scheduled medical assessment details.',
        'Appear before the District Medical Board for evaluation; once approved, download the e-UDID Card and Certificate.'
      ],
      offline: [
        'Visit the nearest District Hospital, Medical Board office, or Gram One / Karnataka One center.',
        'Collect and fill out the UDID / Disability Certificate application form.',
        'Attach copies of Aadhaar Card, Address Proof, Passport Size Photos, and relevant medical records.',
        'Undergo physical/medical assessment by the authorized District Medical Board.',
        'Collect the Disability Certificate and UDID Card once verified and issued.'
      ]
    }
  },
  {
    id: 12,
    name: 'Labour Card (Construction Workers)',
    nameKn: 'ಕಾರ್ಮಿಕ ಕಾರ್ಡ್ (ಕಟ್ಟಡ ಕಾರ್ಮಿಕರು)',
    category: 'Government',
    website: 'https://kbocwwb.karnataka.gov.in/?',
    processingTime: '15-30 days',
    validity: '1-3 years (renewable)',
    requiredDocs: ['Aadhaar Card', '90 Days Work Certificate', 'Bank Passbook', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit kbocwwb.karnataka.gov.in (or Seva Sindhu) and register/log in with your mobile number and Aadhaar.',
        'Select "Building and Other Construction Workers Registration" and fill in personal, work, and family details.',
        'Upload Aadhaar Card, 90 Days Work Certificate from employer/contractor, Bank Passbook, and Passport Size Photo.',
        'Pay the nominal registration fee online and save the acknowledgement number.',
        'Download the Labour Card once verified and approved by the Labour Inspector.'
      ],
      offline: [
        'Visit the nearest Senior Labour Inspector office, Gram One, or Karnataka One center.',
        'Collect and fill out the KBOCWWB Construction Worker registration form.',
        'Attach copies of Aadhaar Card, 90 Days Work Certificate, Bank Passbook, and Passport Size Photos.',
        'Pay the registration fee at the counter and collect the acknowledgement slip.',
        'Collect the Labour Card after verification by the Labour Department.'
      ]
    }
  },
  {
    id: 13,
    name: 'Farmer ID (FRUITS ID)',
    nameKn: 'ರೈತ ಗುರುತಿನ ಚೀಟಿ (FRUITS ID)',
    category: 'Government',
    website: 'https://fruits.karnataka.gov.in/OnlineUserRegistration.aspx?',
    processingTime: 'Instant / 3-7 days',
    validity: 'Lifetime',
    requiredDocs: ['Aadhaar Card', 'Land Record (RTC / Pahani)', 'Bank Passbook', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit fruits.karnataka.gov.in/OnlineUserRegistration.aspx and register as a citizen/farmer.',
        'Enter your Aadhaar number, name (as per Aadhaar), and verify via OTP.',
        'Log in and link your land survey numbers (RTC / Pahani), bank account, and caste/category details.',
        'Submit the registration for verification by the concerned Agriculture / Revenue officer.',
        'Once approved, your unique FRUITS Farmer ID (FID) is generated and can be downloaded.'
      ],
      offline: [
        'Visit the nearest Raitha Samparka Kendra (RSK), Gram One, or Bhoomi/Taluk Agriculture Office.',
        'Provide your Aadhaar Card, RTC (Pahani) copy, Bank Passbook, and Passport Size Photo.',
        'The operator enters your land and bank details on the FRUITS portal and completes e-KYC.',
        'Collect the acknowledgement slip with your FRUITS Farmer ID (FID) once verified.'
      ]
    }
  },
  {
    id: 14,
    name: 'Voter ID',
    nameKn: 'ಮತದಾರರ ಗುರುತಿನ ಚೀಟಿ',
    category: 'Identity',
    website: 'https://voters.eci.gov.in/?',
    processingTime: '15-30 days',
    validity: 'Lifetime',
    requiredDocs: ['Aadhaar Card', 'Age Proof', 'Address Proof', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit voters.eci.gov.in and sign up / log in with your mobile number and OTP.',
        'Select "New Registration for General Electors" (Form 6) and choose your State, District, and Assembly Constituency.',
        'Fill in personal, Aadhaar, and family/relative details and upload Age Proof, Address Proof, and Passport Size Photo.',
        'Submit Form 6 and save the Reference ID to track your application status.',
        'After BLO field verification, download your e-EPIC (digital Voter ID) or wait for physical delivery by post.'
      ],
      offline: [
        'Visit your local Booth Level Officer (BLO), Electoral Registration Office (ERO), or Gram One / Karnataka One center.',
        'Collect and fill out Form 6 for new voter registration and affix a Passport Size Photo.',
        'Attach self-attested copies of Aadhaar Card, Age Proof, and Address Proof.',
        'Submit the form to the BLO / ERO counter and collect the acknowledgement receipt.',
        'Receive your EPIC (Voter ID Card) after verification and inclusion in the electoral roll.'
      ]
    }
  },
  {
    id: 15,
    name: 'Crop Survey ID',
    nameKn: 'ಬೆಳೆ ಸಮೀಕ್ಷೆ ಗುರುತಿನ ಚೀಟಿ',
    category: 'Government',
    website: 'https://www.cropsurvey.karnataka.gov.in/?',
    processingTime: 'Instant / 3-7 days',
    validity: 'Seasonal (Kharif / Rabi / Summer)',
    requiredDocs: ['Aadhaar Card', 'FRUITS ID / Farmer ID', 'Land Record (RTC / Pahani)', 'Mobile Number'],
    procedure: {
      online: [
        'Visit cropsurvey.karnataka.gov.in or download the Karnataka Farmer Crop Survey mobile app.',
        'Log in / register using your Aadhaar-linked mobile number, OTP, and FRUITS ID.',
        'Select District, Taluk, Hobli, Village, and Survey / Hissa Number to fetch your land plot.',
        'Capture geo-tagged crop photos on the field and upload crop details for the current season.',
        'Submit the survey and note the Crop Survey ID / acknowledgement for verification and MSP/insurance benefits.'
      ],
      offline: [
        'Visit your nearest Raitha Samparka Kendra (RSK), Gram Panchayat, or contact the Village Private Resident (PR) / Agriculture Assistant.',
        'Provide your Aadhaar Card, FRUITS ID, and RTC (Pahani) survey number details.',
        'Request an on-field crop survey by the authorized Village Resident / Agriculture Officer.',
        'Verify the recorded crop details and collect your Crop Survey ID reference.'
      ]
    }
  },
  {
    id: 16,
    name: 'Minority Certificate / Community Proof',
    nameKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ಪ್ರಮಾಣಪತ್ರ',
    category: 'Government',
    website: 'https://nadakacheri.karnataka.gov.in/ajsk?',
    processingTime: '7-15 days',
    validity: '5 years (or as specified)',
    requiredDocs: ['Aadhaar Card', 'School Transfer / Study Certificate', 'Ration Card', 'Self-Declaration / Affidavit'],
    procedure: {
      online: [
        'Visit nadakacheri.karnataka.gov.in/ajsk and log in with your registered mobile number and OTP.',
        'Select "Minority Certificate" under Online Application and fill in personal and religion/community details.',
        'Upload scanned copies of Aadhaar Card, School Transfer / Study Certificate, Ration Card, and Self-Declaration.',
        'Pay the nominal processing fee online and save the acknowledgement number.',
        'Download the digitally signed Minority Certificate once approved by the Tahsildar.'
      ],
      offline: [
        'Visit your nearest Nadakacheri / Atalji Janasnehi Kendra (AJSK) or Taluk Office.',
        'Collect and fill out the Minority Certificate application form.',
        'Attach self-attested copies of Aadhaar Card, School Transfer / Study Certificate, Ration Card, and Affidavit.',
        'Submit the form at the counter, pay the fee, and collect the acknowledgement slip.',
        'Collect the signed certificate after Revenue Inspector / Tahsildar verification.'
      ]
    }
  },
  {
    id: 17,
    name: 'Orphan Certificate / Supporting Proof',
    nameKn: 'ಅನಾಥ ಪ್ರಮಾಣಪತ್ರ / ಬೆಂಬಲ ದಾಖಲೆ',
    category: 'Government',
    website: 'https://dwcd.karnataka.gov.in/?',
    processingTime: '15-30 days',
    validity: 'Lifetime / As per Government Order',
    requiredDocs: ['Aadhaar Card', 'Parents Death Certificates', 'Child Welfare Committee (CWC) / Institutional Report', 'Passport Size Photo'],
    procedure: {
      online: [
        'Visit dwcd.karnataka.gov.in (Department of Women and Child Development) or Seva Sindhu portal for orphan welfare/certificate services.',
        'Register/log in and fill in applicant details, guardian/child care institution info, and parental status.',
        'Upload Aadhaar Card, Parents Death Certificates, CWC / Institutional Report, and Passport Size Photo.',
        'Submit the application for field inquiry by the District Child Protection Unit (DCPU) / CDPO.',
        'Download or collect the official Orphan Certificate / Supporting Proof upon approval.'
      ],
      offline: [
        'Visit the nearest District Child Protection Unit (DCPU), Child Welfare Committee (CWC), or CDPO / DWCD office.',
        'Collect and fill out the Orphan Certificate / Supporting Proof request form.',
        'Attach copies of Aadhaar Card, Parents Death Certificates, school/institution letter, and Passport Size Photos.',
        'Undergo social investigation / verification by the Child Protection Officer.',
        'Collect the certified Orphan Certificate issued by the competent authority.'
      ]
    }
  },
  {
    id: 18,
    name: 'EWS Certificate (Income and Asset Certificate)',
    nameKn: 'ಆರ್ಥಿಕವಾಗಿ ದುರ್ಬಲ ವರ್ಗ (EWS) ಪ್ರಮಾಣಪತ್ರ',
    category: 'Government',
    website: 'https://nadakacheri.karnataka.gov.in/ajsk?utm_source=chatgpt.com',
    processingTime: '7-15 days',
    validity: '1 financial year',
    requiredDocs: ['Aadhaar Card', 'Income & Asset Self-Declaration', 'Ration Card', 'Property / Land Holding Details'],
    procedure: {
      online: [
        'Visit nadakacheri.karnataka.gov.in/ajsk and log in with your mobile number and OTP.',
        'Select "Economically Weaker Section (EWS) Certificate" and enter family income and asset details.',
        'Upload Aadhaar Card, Income & Asset Self-Declaration, Ration Card, and Property / Land Holding Details.',
        'Pay the nominal application fee online and save the acknowledgement number.',
        'Track status online and download the digitally signed EWS Certificate once approved.'
      ],
      offline: [
        'Visit the nearest Nadakacheri / AJSK center or Taluk Office.',
        'Fill out the EWS (Income and Asset) Certificate application form.',
        'Attach copies of Aadhaar Card, Ration Card, Property / Land Holding records, and Self-Declaration.',
        'Submit at the counter and collect the acknowledgement slip.',
        'Collect the signed EWS Certificate after Revenue Inspector and Tahsildar verification.'
      ]
    }
  }
]

export const FALLBACK_USER_CERTIFICATES = [
  {
    id: 1,
    name: 'Income Certificate',
    certificateNumber: 'INC-2026-12345',
    issueDate: '2026-01-15',
    expiryDate: '2026-12-28'
  },
  {
    id: 2,
    name: 'Caste Certificate',
    certificateNumber: 'CAST-2026-67890',
    issueDate: '2026-03-20',
    expiryDate: '2031-03-20'
  }
]

export function computeCertificateStatus(expiryDateStr) {
  if (!expiryDateStr) {
    return { status: 'valid', daysLeft: null }
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const expiry = new Date(expiryDateStr)
  expiry.setHours(0, 0, 0, 0)

  const daysLeft = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (daysLeft < 0) return { status: 'expired', daysLeft }
  if (daysLeft <= 30) return { status: 'expiring', daysLeft }
  return { status: 'valid', daysLeft }
}

export function enrichUserCertificate(cert) {
  const { status, daysLeft } = computeCertificateStatus(cert.expiryDate)
  return { ...cert, status, daysLeft }
}

const DOC_KEYWORD_MAPPINGS = [
  { keywords: ['aadhaar', 'adhar', 'uidai'], certId: 6 },
  { keywords: ['income'], certId: 1 },
  { keywords: ['caste', 'sc/st', 'obc', 'cat-i', 'cat1'], certId: 2 },
  { keywords: ['pwbd', 'pwd', 'disability', 'udid'], certId: 11 },
  { keywords: ['domicile'], certId: 3 },
  { keywords: ['birth'], certId: 4 },
  { keywords: ['residence', 'address proof'], certId: 5 },
  { keywords: ['ration', 'bpl', 'antyodaya', 'aay'], certId: 7 },
  { keywords: ['rtc', 'pahani', 'land record', 'record of rights'], certId: 8 },
  { keywords: ['pan card', 'pan '], certId: 9 },
  { keywords: ['driving'], certId: 10 },
  { keywords: ['labour', 'labor', 'kbocwwb', 'construction worker'], certId: 12 },
  { keywords: ['fruits', 'farmer id'], certId: 13 },
  { keywords: ['voter', 'epic'], certId: 14 },
  { keywords: ['crop survey'], certId: 15 },
  { keywords: ['minority', 'muslim', 'christian', 'jain', 'sikh', 'buddhist', 'parsi'], certId: 16 },
  { keywords: ['orphan'], certId: 17 },
  { keywords: ['ews'], certId: 18 },
]

export function findMatchingCertificates(certificates = [], docQuery = '') {
  const q = String(docQuery || '').trim().toLowerCase()
  if (!q || !Array.isArray(certificates) || certificates.length === 0) return []

  const matchedIds = new Set()
  DOC_KEYWORD_MAPPINGS.forEach(({ keywords, certId }) => {
    if (keywords.some((kw) => q.includes(kw))) {
      matchedIds.add(certId)
    }
  })

  if (matchedIds.size > 0) {
    return certificates.filter((cert) => matchedIds.has(cert.id))
  }

  return certificates.filter((cert) => {
    const name = cert.name.toLowerCase()
    return name.includes(q) || q.includes(name)
  })
}

export const certificatesFeatureAPI = {
  async getCertificates() {
    const response = await api.get('/certificates')
    return response.data.certificates
  },

  async searchCertificates(query, category = 'all') {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (category && category !== 'all') params.set('category', category)
    const response = await api.get(`/certificates/search?${params.toString()}`)
    return response.data.certificates
  },

  async getUserCertificates() {
    const response = await api.get('/user-certificates')
    return response.data.userCertificates
  },

  async addUserCertificate(payload) {
    const response = await api.post('/user-certificates', payload)
    return response.data.userCertificate
  },

  async deleteUserCertificate(id) {
    await api.delete(`/user-certificates/${id}`)
  }
}
