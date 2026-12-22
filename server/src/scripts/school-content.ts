/**
 * The school's own content, from its content checklist (supplied 21 December
 * 2026), lightly edited as the owner asked: no inner headings on the About
 * sections, lists as lists, JSS spelling, corrected address and YouTube link,
 * school hours and the second-term calendar. Loaded by `load-content.ts`.
 *
 * This is public school information, not personal data.
 */

export const SETTINGS = {
  school: {
    name: 'Chosen School',
    address: '20, Onaselu Phase 2, Gberigbe, Ikorodu, Lagos',
    phone: '0813 435 8316, 0806 127 4046',
    email: 'chosenschool1@gmail.com',
    whatsapp: '2348134358316',
  },
  social: [
    { platform: 'facebook', url: 'https://www.facebook.com/profile.php?id=61595019485813' },
    { platform: 'youtube', url: 'https://www.youtube.com/@chosenschool' },
    { platform: 'tiktok', url: 'https://www.tiktok.com/@chosenschool' },
  ],
  placement: { academicSessions: ['2026/2027'], currentSession: '2026/2027' },
} as const;

const list = (items: string[], tag: 'ul' | 'ol' = 'ul') =>
  `<${tag}>${items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`;

const PRIMARY_CLASS_NAMES = [
  'Playgroup (PG)',
  'Kindergarten 1 (KG1)',
  'Kindergarten 2 (KG2)',
  'Nursery 1',
  'Nursery 2',
  'Basic 1',
  'Basic 2',
  'Basic 3',
  'Basic 4',
  'Basic 5',
];
const SECONDARY_CLASS_NAMES = [
  'Junior Secondary 1 (JSS1)',
  'Junior Secondary 2 (JSS2)',
  'Junior Secondary 3 (JSS3)',
  'Senior Secondary 1 (SS1)',
  'Senior Secondary 2 (SS2)',
  'Senior Secondary 3 (SS3)',
];

/** Sections left out (facilities, activities) stay empty, as the school asked. */
export const PAGES = {
  about: {
    history:
      '<p>Chosen School was established in 2010 with a vision to provide quality education and nurture young minds for a brighter future. Under the leadership of its proprietor, Mr Adesoji Adedayo, the school has remained committed to creating a supportive learning environment where pupils and students can develop academically, socially, and morally.</p>' +
      '<p>Over the years, Chosen School has continued to build a foundation of learning, discipline, character, and excellence, inspiring every learner to discover their potential and become responsible members of society.</p>',
    mission:
      '<p>To provide quality, inclusive, and well-rounded education in a safe and supportive environment that nurtures academic excellence, builds strong moral values, develops creativity, and equips every learner with the knowledge, skills, and confidence to become responsible and successful members of society.</p>',
    vision:
      '<p>To be a leading centre of excellence in education, recognised for nurturing intelligent, confident, disciplined, and responsible individuals who are equipped to make positive contributions to society and thrive in an ever-changing world.</p>',
  },
  'academics-primary': {
    introduction:
      '<p>At Chosen School, our primary education programme provides a strong foundation for lifelong learning. We create a nurturing and engaging environment where young learners develop essential academic skills, discover their talents, build confidence, and develop good character.</p>' +
      '<p>Through a balanced curriculum and supportive learning environment, we encourage curiosity, creativity, discipline, and a love for learning, ensuring every child receives the attention and guidance needed to grow and succeed.</p>',
    classesOffered:
      '<p>Our programme caters to learners at different stages of early childhood and primary education, with age-appropriate teaching methods that encourage curiosity, creativity, discipline, and a love for learning.</p>' +
      list(PRIMARY_CLASS_NAMES),
    teachingApproach:
      '<p>Our approach to primary education focuses on making learning enjoyable, practical, and meaningful. We use interactive lessons, guided activities, storytelling, educational games, group participation, and hands-on experiences to help children understand concepts and develop essential skills.</p>' +
      '<p>We recognise that every child learns differently, so we encourage individual participation, provide guidance, and create a supportive classroom where questions, creativity, and exploration are welcomed. Our goal is to build strong academic foundations while nurturing confidence, good behaviour, and a genuine love for learning.</p>',
  },
  'academics-secondary': {
    introduction:
      '<p>Our secondary school programme is designed to prepare students for academic excellence, personal growth, and future opportunities. We provide a structured learning environment that challenges students to think critically, develop practical skills, explore their interests, and become independent learners.</p>' +
      '<p>At Chosen School, we combine quality teaching with character development, discipline, and personal guidance to equip students with the knowledge, confidence, and values they need to succeed in higher education and beyond.</p>',
    classesOffered:
      '<p>We provide a structured and stimulating learning environment that promotes critical thinking, independent learning, discipline, leadership, and personal development, preparing our students for higher education and responsible participation in society.</p>' +
      list(SECONDARY_CLASS_NAMES),
    teachingApproach:
      '<p>Our secondary school teaching approach combines structured classroom instruction with practical learning, critical thinking, and active student participation. We encourage students to engage with their subjects through discussions, research, assignments, projects, experiments, and collaborative activities.</p>' +
      '<p>Our teachers guide students to develop independent thinking, problem-solving abilities, effective communication, and practical knowledge. Through continuous assessment, constructive feedback, and individual support, we help every student identify their strengths, improve their performance, and prepare confidently for examinations, higher education, and future responsibilities.</p>',
  },
  admissions: {
    requirements:
      "<p>At Chosen School, we welcome applications from parents and guardians seeking a supportive and quality learning environment for their children. Our admission process is designed to help us understand each child's educational background, learning needs, and readiness for the appropriate class.</p>" +
      '<p>To begin the admission process, parents or guardians are expected to:</p>' +
      list([
        "Complete and submit the school's admission application form.",
        'Provide accurate personal information about the child and parent or guardian.',
        "Provide the child's birth certificate or other acceptable proof of age.",
        'Submit recent passport photographs of the child.',
        'Provide previous school records or academic reports, where applicable.',
        'Present a transfer certificate or testimonial for applicants transferring from another school, where applicable.',
        'Make the child available for an assessment or interaction when required by the school.',
      ]) +
      '<h3>Additional information</h3>' +
      list([
        'Admission is open to eligible applicants for available classes.',
        'Applicants may be assessed to determine their appropriate class placement.',
        'Parents or guardians are encouraged to provide complete and accurate information during the application process.',
        'Successful applicants will receive further instructions regarding admission confirmation, fees, and resumption.',
      ]) +
      '<p>For enquiries or further assistance with the admission process, parents and guardians are welcome to contact the school.</p>',
    process:
      "<p>Our admission process is simple and straightforward. We have designed each step to make it easy for parents and guardians to apply for their children's admission and stay informed throughout the process.</p>" +
      list(
        [
          '<strong>Complete the application form.</strong> Parents or guardians complete our online admission form with the required information about the child and their family.',
          "<strong>Submit the application.</strong> Review the information carefully and submit the application for the school's consideration.",
          '<strong>Application review.</strong> Our admissions team reviews each application to make sure the necessary details have been provided and to decide the next steps.',
          '<strong>Assessment and interaction.</strong> Where required, the applicant may be invited for an assessment or interaction to help the school understand their academic level and decide a suitable class.',
          '<strong>Admission decision.</strong> After the review and any assessment, parents or guardians are contacted with the decision and further instructions.',
          '<strong>Admission confirmation.</strong> Successful applicants receive guidance on completing admission, including any outstanding documents, fee payment, and resumption arrangements.',
        ],
        'ol',
      ) +
      '<p>We look forward to welcoming your child to Chosen School and becoming part of their journey towards academic excellence, personal development, and a brighter future.</p>',
  },
} as const;

export const FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'What is Chosen School about?',
    answer:
      '<p>Chosen School is an educational institution committed to providing quality education in a supportive and engaging learning environment. We focus on academic excellence, character development, discipline, creativity, and the overall growth of every child. Our goal is to nurture confident, responsible, and knowledgeable individuals who are prepared for the future.</p>',
  },
  {
    question: 'Does Chosen School offer both primary and secondary education?',
    answer:
      "<p>Yes. Chosen School provides education at different stages of a child's academic journey, including early childhood education, primary education, junior secondary education, and senior secondary education. We are committed to supporting learners as they grow academically, socially, and morally.</p>",
  },
  {
    question: 'How do I apply for admission into Chosen School?',
    answer:
      '<p>Applying for admission is simple. Visit the Admissions page on our website, complete the online application form with the required information, and submit it for review. Our admissions team will review your application and contact you with further instructions regarding the next steps.</p>',
  },
  {
    question: 'Which classes are available for admission?',
    answer:
      '<p>Chosen School offers admission into the following classes.</p>' +
      '<p><strong>Primary School:</strong></p>' +
      list(PRIMARY_CLASS_NAMES) +
      '<p><strong>Secondary School:</strong></p>' +
      list(SECONDARY_CLASS_NAMES),
  },
  {
    question: 'What documents are required for admission?',
    answer:
      "<p>Documents required for admission may include the child's birth certificate or proof of age, recent passport photographs, previous academic reports (where applicable), and other relevant documents requested by the school. Parents will be guided on the specific requirements during the application process.</p>",
  },
  {
    question: 'Can my child transfer from another school?',
    answer:
      "<p>Yes. We welcome applications from pupils and students transferring from other schools. Parents or guardians should provide the child's previous academic records and any other relevant documents to help us understand their educational background and determine the appropriate class placement.</p>",
  },
  {
    question: 'Is there an entrance examination or assessment for new students?',
    answer:
      '<p>An assessment or interaction may be required for new applicants to help determine their academic level, abilities, and appropriate class placement. Where necessary, parents or guardians will be informed about the assessment arrangements.</p>',
  },
  {
    question: "How will I know if my child's admission is successful?",
    answer:
      "<p>After submitting an application, the school's admissions team will review the information provided. Once the review and any required assessment have been completed, parents or guardians will be contacted with the admission decision and further instructions on completing the admission process.</p>",
  },
  {
    question: 'How can I find out about the school fees?',
    answer:
      "<p>For information about tuition fees and other applicable charges, parents and guardians are encouraged to contact the school's administrative office. Our team will provide the current fee structure and explain the available payment arrangements.</p>",
  },
  {
    question: "What are the school's hours?",
    answer:
      '<p>School hours are <strong>7:00 am to 3:00 pm</strong>, Monday to Friday. Please make sure your child arrives on time and is picked up promptly at the end of the school day. Punctuality is an important part of building discipline and academic excellence.</p>',
  },
  {
    question: 'What is the school uniform?',
    answer:
      '<p>Pupils and students wear the approved school uniform, which changes through the week:</p>' +
      list([
        '<strong>Monday and Tuesday:</strong> orange and green',
        '<strong>Wednesday:</strong> ankara',
        '<strong>Thursday:</strong> pink and ash',
        '<strong>Friday:</strong> sportswear',
      ]) +
      '<p>Uniforms must be clean, properly fitted, and neatly worn, with the approved school footwear and socks.</p>',
  },
  {
    question: "How can I monitor my child's academic performance?",
    answer:
      "<p>Parents and guardians can monitor their child's academic progress through school reports, assessments, assignments, and communication with teachers. We encourage regular communication between parents and the school to support each child's learning and development.</p>",
  },
  {
    question: 'How can I contact Chosen School?',
    answer:
      '<p>You can reach Chosen School through the contact details on our website. Visit the Contact page for our phone numbers, email address, location, and other ways to reach us. You can also use the contact form to send us an enquiry.</p>',
  },
];

export const CATEGORY_NAME = 'School Announcement';

/**
 * Announcements and events. Dates alone, no times (Q12, resolved). An expiry
 * is midnight school time (UTC+1) at the start of the day given.
 */
export const ANNOUNCEMENTS: Array<{
  kind: 'announcement' | 'event';
  title: string;
  body: string;
  category: boolean;
  expiresAt: string | null;
  event: { startDate: string; endDate: string } | null;
}> = [
  {
    kind: 'announcement',
    title: 'Chosen School Announces January 11, 2027 Resumption Date',
    body:
      '<p>Chosen School is pleased to announce that academic activities for the new term will resume on <strong>Monday, January 11, 2027</strong>.</p>' +
      '<p>All parents and guardians are advised to make the necessary preparations to ensure that their children return to school on the resumption date, ready for another exciting term of learning, growth, and achievement.</p>' +
      '<p>We look forward to welcoming all our pupils and students back to school.</p>' +
      '<p>Chosen School Management</p>',
    category: true,
    expiresAt: '2027-01-18T00:00:00+01:00',
    event: null,
  },
  {
    kind: 'announcement',
    title: 'Second term calendar, 2026/2027 session',
    body:
      '<p>Here are the key dates for the second term of the 2026/2027 session.</p>' +
      list([
        '<strong>Resumption:</strong> Monday, 11 January 2027',
        '<strong>Open day, Primary School:</strong> Thursday, 18 February 2027',
        '<strong>Open day, Secondary School:</strong> Friday, 19 February 2027',
        '<strong>Mid-term break:</strong> Monday, 22 February to Friday, 26 February 2027',
        '<strong>Eid-el-Fitr holiday:</strong> Wednesday, 10 March and Thursday, 11 March 2027',
        '<strong>Good Friday:</strong> Friday, 26 March 2027',
        '<strong>Easter Monday:</strong> Monday, 29 March 2027',
        '<strong>End-of-term holiday:</strong> Monday, 19 April to Friday, 30 April 2027',
        '<strong>Third term begins:</strong> Monday, 3 May 2027',
      ]) +
      '<p>School hours are 7:00 am to 3:00 pm. Public holiday dates follow the Federal Government’s announcements and may change.</p>',
    category: true,
    expiresAt: '2027-05-04T00:00:00+01:00',
    event: null,
  },
  {
    kind: 'event',
    title: 'Open day: Primary School',
    body: '<p>Open day for the Primary School. Parents and guardians are welcome.</p>',
    category: false,
    expiresAt: null,
    event: { startDate: '2027-02-18', endDate: '2027-02-18' },
  },
  {
    kind: 'event',
    title: 'Open day: Secondary School',
    body: '<p>Open day for the Secondary School. Parents and guardians are welcome.</p>',
    category: false,
    expiresAt: null,
    event: { startDate: '2027-02-19', endDate: '2027-02-19' },
  },
  {
    kind: 'event',
    title: 'Mid-term break',
    body: '<p>There are no classes during the mid-term break. School resumes on Monday, 1 March 2027.</p>',
    category: false,
    expiresAt: null,
    event: { startDate: '2027-02-22', endDate: '2027-02-26' },
  },
];
