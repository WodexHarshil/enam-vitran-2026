export interface SelectOption {
  value: string;
  label: string;
  keywords: string;
}

const RAW_DEGREES: SelectOption[] = [
  { value: 'B.A.', label: 'B.A. (બી.એ. — બેચલર ઓફ આર્ટ્સ)', keywords: 'ba arts કલા બીએ' },
  { value: 'B.A.M.S.', label: 'B.A.M.S. (બી.એ.એમ.એસ. — આયુર્વેદ)', keywords: 'bams ayurveda આયુર્વેદ મેડિકલ' },
  { value: 'B.Arch', label: 'B.Arch (બી.આર્ક. — આર્કિટેક્ચર)', keywords: 'barch architecture આર્કિટેક્ચર વાસ્તુ' },
  { value: 'B.B.A.', label: 'B.B.A. (બી.બી.એ. — બિઝનેસ એડમિનિસ્ટ્રેશન)', keywords: 'bba business management મેનેજમેન્ટ' },
  { value: 'B.C.A.', label: 'B.C.A. (બી.સી.એ. — કોમ્પ્યુટર એપ્લિકેશન્સ)', keywords: 'bca computer કોમ્પ્યુટર' },
  { value: 'B.Com', label: 'B.Com (બી.કોમ. — વાણિજ્ય)', keywords: 'bcom commerce કોમર્સ વાણિજ્ય' },
  { value: 'B.E. / B.Tech', label: 'B.E. / B.Tech (બી.ઈ. / બી.ટેક. — એન્જિનિયરિંગ)', keywords: 'be btech engineering એન્જિનિયરિંગ' },
  { value: 'B.Ed', label: 'B.Ed (બી.એડ. — શિક્ષણશાસ્ત્ર)', keywords: 'bed education શિક્ષણ' },
  { value: 'B.H.M.S.', label: 'B.H.M.S. (બી.એચ.એમ.એસ. — હોમિયોપેથી)', keywords: 'bhms homeopathy હોમિયોપેથી મેડિકલ' },
  { value: 'B.Pharm', label: 'B.Pharm (બી.ફાર્મ. — ફાર્મસી)', keywords: 'bpharm pharmacy ફાર્મસી' },
  { value: 'B.Plan', label: 'B.Plan (બી.પ્લાન. — પ્લાનિંગ)', keywords: 'bplan planning પ્લાનિંગ' },
  { value: 'B.Sc', label: 'B.Sc (બી.એસસી. — વિજ્ઞાન)', keywords: 'bsc science વિજ્ઞાન સાયન્સ' },
  { value: 'Diploma', label: 'Diploma (ડિપ્લોમા — પોલિટેકનિક / ટેકનિકલ)', keywords: 'diploma polytechnic iti ડિપ્લોમા' },
  { value: 'LL.B.', label: 'LL.B. (એલ.એલ.બી. — કાયદો)', keywords: 'llb law કાયદો વકીલાત' },
  { value: 'M.A.', label: 'M.A. (એમ.એ. — માસ્ટર ઓફ આર્ટ્સ)', keywords: 'ma arts કલા' },
  { value: 'M.Arch', label: 'M.Arch (એમ.આર્ક. — માસ્ટર ઓફ આર્કિટેક્ચર)', keywords: 'march architecture આર્કિટેક્ચર' },
  { value: 'M.B.A.', label: 'M.B.A. (એમ.બી.એ. — માસ્ટર ઓફ બિઝનેસ એડમિનિસ્ટ્રેશન)', keywords: 'mba management મેનેજમેન્ટ' },
  { value: 'M.B.B.S.', label: 'M.B.B.S. (એમ.બી.બી.એસ. — મેડિસિન અને સર્જરી)', keywords: 'mbbs doctor medical ડોક્ટર મેડિકલ' },
  { value: 'M.C.A.', label: 'M.C.A. (એમ.સી.એ. — માસ્ટર ઓફ કોમ્પ્યુટર એપ્લિકેશન્સ)', keywords: 'mca computer કોમ્પ્યુટર' },
  { value: 'M.Com', label: 'M.Com (એમ.કોમ. — માસ્ટર ઓફ કોમર્સ)', keywords: 'mcom commerce કોમર્સ વાણિજ્ય' },
  { value: 'M.D.', label: 'M.D. (એમ.ડી. — ડૉક્ટર ઓફ મેડિસિન)', keywords: 'md doctor medical ડોક્ટર મેડિકલ' },
  { value: 'M.E. / M.Tech', label: 'M.E. / M.Tech (એમ.ઈ. / એમ.ટેક. — માસ્ટર ઓફ એન્જિનિયરિંગ)', keywords: 'me mtech engineering એન્જિનિયરિંગ' },
  { value: 'M.Ed', label: 'M.Ed (એમ.એડ. — માસ્ટર ઓફ એજ્યુકેશન)', keywords: 'med education શિક્ષણ' },
  { value: 'M.Pharm', label: 'M.Pharm (એમ.ફાર્મ. — માસ્ટર ઓફ ફાર્મસી)', keywords: 'mpharm pharmacy ફાર્મસી' },
  { value: 'M.Plan', label: 'M.Plan (એમ.પ્લાન. — માસ્ટર ઓફ પ્લાનિંગ)', keywords: 'mplan planning પ્લાનિંગ' },
  { value: 'M.Sc', label: 'M.Sc (એમ.એસસી. — માસ્ટર ઓફ સાયન્સ)', keywords: 'msc science વિજ્ઞાન સાયન્સ' },
  { value: 'Ph.D.', label: 'Ph.D. (પીએચ.ડી. — ડોક્ટરેટ / સંશોધન)', keywords: 'phd doctorate research પીએચડી' }
];

const RAW_COURSES: SelectOption[] = [
  { value: 'Accounting & Finance', label: 'Accounting & Finance (એકાઉન્ટિંગ અને ફાઇનાન્સ — વાણિજ્ય)', keywords: 'commerce accounts finance કોમર્સ એકાઉન્ટ' },
  { value: 'Agriculture', label: 'Agriculture (કૃષિ વિજ્ઞાન / એગ્રીકલ્ચર — વિજ્ઞાન)', keywords: 'science agriculture farming કૃષિ' },
  { value: 'Architecture', label: 'Architecture (આર્કિટેક્ચર / વાસ્તુશાસ્ત્ર)', keywords: 'architecture barch march આર્કિટેક્ચર' },
  { value: 'Artificial Intelligence & Data Science', label: 'Artificial Intelligence & Data Science (AI અને ડેટા સાયન્સ)', keywords: 'ai ml data science computer વિજ્ઞાન કોમ્પ્યુટર' },
  { value: 'Automobile Engineering', label: 'Automobile Engineering (ઓટોમોબાઇલ એન્જિનિયરિંગ)', keywords: 'engineering automobile ઓટોમોબાઇલ' },
  { value: 'Ayurveda', label: 'Ayurveda (આયુર્વેદ — B.A.M.S.)', keywords: 'medical ayurveda bams આયુર્વેદ' },
  { value: 'Banking & Insurance', label: 'Banking & Insurance (બેંકિંગ અને વીમા — વાણિજ્ય)', keywords: 'commerce banking insurance બેંકિંગ કોમર્સ' },
  { value: 'Biochemistry', label: 'Biochemistry (બાયોકેમિસ્ટ્રી — વિજ્ઞાન)', keywords: 'science biochemistry બાયોકેમિસ્ટ્રી' },
  { value: 'Biotechnology', label: 'Biotechnology (બાયોટેકનોલોજી — વિજ્ઞાન)', keywords: 'science biotech બાયોટેક' },
  { value: 'Botany', label: 'Botany (વનસ્પતિશાસ્ત્ર — વિજ્ઞાન)', keywords: 'science botany વનસ્પતિશાસ્ત્ર' },
  { value: 'Business Administration', label: 'Business Administration (બિઝનેસ એડમિનિસ્ટ્રેશન — વાણિજ્ય)', keywords: 'commerce bba mba management બિઝનેસ' },
  { value: 'Chartered Accountancy (CA)', label: 'Chartered Accountancy (CA — ચાર્ટર્ડ એકાઉન્ટન્સી)', keywords: 'commerce ca chartered accountant સીએ' },
  { value: 'Chemical Engineering', label: 'Chemical Engineering (કેમિકલ એન્જિનિયરિંગ)', keywords: 'engineering chemical કેમિકલ' },
  { value: 'Chemistry', label: 'Chemistry (રસાયણશાસ્ત્ર — વિજ્ઞાન)', keywords: 'science chemistry રસાયણશાસ્ત્ર' },
  { value: 'Civil Engineering', label: 'Civil Engineering (સિવિલ એન્જિનિયરિંગ)', keywords: 'engineering civil સિવિલ' },
  { value: 'Commerce (General)', label: 'Commerce (General) (વાણિજ્ય — સામાન્ય)', keywords: 'commerce bcom mcom વાણિજ્ય કોમર્સ' },
  { value: 'Company Secretary (CS)', label: 'Company Secretary (CS — કંપની સેક્રેટરી)', keywords: 'commerce cs company secretary' },
  { value: 'Computer Applications', label: 'Computer Applications (કોમ્પ્યુટર એપ્લિકેશન્સ — BCA/MCA)', keywords: 'bca mca computer કોમ્પ્યુટર' },
  { value: 'Computer Engineering / Computer Science', label: 'Computer Engineering / Computer Science (કોમ્પ્યુટર એન્જિનિયરિંગ / CS)', keywords: 'computer science engineering cse કોમ્પ્યુટર' },
  { value: 'Cost & Management Accountancy (CMA)', label: 'Cost & Management Accountancy (CMA — કોસ્ટ એકાઉન્ટન્સી)', keywords: 'commerce cma icwa કોમર્સ' },
  { value: 'Cyber Security', label: 'Cyber Security (સાયબર સિક્યુરિટી — IT)', keywords: 'cyber security it computer સાયબર' },
  { value: 'Data Analytics', label: 'Data Analytics (ડેટા એનાલિટિક્સ — વિજ્ઞાન/IT)', keywords: 'data analytics science ડેટા' },
  { value: 'Diploma in Automobile Engineering', label: 'Diploma in Automobile Engineering (ડિપ્લોમા ઓટોમોબાઇલ એન્જિનિયરિંગ)', keywords: 'diploma automobile ડિપ્લોમા' },
  { value: 'Diploma in Chemical Engineering', label: 'Diploma in Chemical Engineering (ડિપ્લોમા કેમિકલ એન્જિનિયરિંગ)', keywords: 'diploma chemical ડિપ્લોમા' },
  { value: 'Diploma in Civil Engineering', label: 'Diploma in Civil Engineering (ડિપ્લોમા સિવિલ એન્જિનિયરિંગ)', keywords: 'diploma civil ડિપ્લોમા સિવિલ' },
  { value: 'Diploma in Computer Engineering', label: 'Diploma in Computer Engineering (ડિપ્લોમા કોમ્પ્યુટર એન્જિનિયરિંગ)', keywords: 'diploma computer ડિપ્લોમા કોમ્પ્યુટર' },
  { value: 'Diploma in Electrical Engineering', label: 'Diploma in Electrical Engineering (ડિપ્લોમા ઇલેક્ટ્રિકલ એન્જિનિયરિંગ)', keywords: 'diploma electrical ડિપ્લોમા ઇલેક્ટ્રિકલ' },
  { value: 'Diploma in Electronics & Communication', label: 'Diploma in Electronics & Communication (ડિપ્લોમા EC એન્જિનિયરિંગ)', keywords: 'diploma ec electronics ડિપ્લોમા' },
  { value: 'Diploma in Information Technology', label: 'Diploma in Information Technology (ડિપ્લોમા IT)', keywords: 'diploma it ડિપ્લોમા' },
  { value: 'Diploma in Mechanical Engineering', label: 'Diploma in Mechanical Engineering (ડિપ્લોમા મિકેનિકલ એન્જિનિયરિંગ)', keywords: 'diploma mechanical ડિપ્લોમા મિકેનિકલ' },
  { value: 'Diploma in Nursing (GNM / ANM)', label: 'Diploma in Nursing (GNM / ANM) (ડિપ્લોમા નર્સિંગ)', keywords: 'diploma nursing gnm anm નર્સિંગ' },
  { value: 'Diploma in Pharmacy (D.Pharm)', label: 'Diploma in Pharmacy (D.Pharm) (ડિપ્લોમા ફાર્મસી)', keywords: 'diploma pharmacy dpharm ફાર્મસી' },
  { value: 'E-Commerce & Digital Marketing', label: 'E-Commerce & Digital Marketing (ઇ-કોમર્સ અને ડિજિટલ માર્કેટિંગ)', keywords: 'commerce digital marketing કોમર્સ' },
  { value: 'Economics', label: 'Economics (અર્થશાસ્ત્ર — કલા/વાણિજ્ય)', keywords: 'arts commerce economics અર્થશાસ્ત્ર' },
  { value: 'Education', label: 'Education (શિક્ષણશાસ્ત્ર — B.Ed/M.Ed)', keywords: 'arts education bed med શિક્ષણ' },
  { value: 'Electrical Engineering', label: 'Electrical Engineering (ઇલેક્ટ્રિકલ એન્જિનિયરિંગ)', keywords: 'engineering electrical ઇલેક્ટ્રિકલ' },
  { value: 'Electronics & Communication Engineering', label: 'Electronics & Communication Engineering (EC એન્જિનિયરિંગ)', keywords: 'engineering ec electronics ઇલેક્ટ્રોનિક્સ' },
  { value: 'English Literature', label: 'English Literature (અંગ્રેજી સાહિત્ય — કલા)', keywords: 'arts english literature અંગ્રેજી' },
  { value: 'Environmental Science', label: 'Environmental Science (પર્યાવરણ વિજ્ઞાન)', keywords: 'science environment પર્યાવરણ' },
  { value: 'Financial Markets', label: 'Financial Markets (ફાઇનાન્શિયલ માર્કેટ્સ — વાણિજ્ય)', keywords: 'commerce finance stock market કોમર્સ' },
  { value: 'Forensic Science', label: 'Forensic Science (ફોરેન્સિક સાયન્સ — વિજ્ઞાન)', keywords: 'science forensic ફોરેન્સિક' },
  { value: 'Geography', label: 'Geography (ભૂગોળ — કલા)', keywords: 'arts geography ભૂગોળ' },
  { value: 'Gujarati Literature', label: 'Gujarati Literature (ગુજરાતી સાહિત્ય — કલા)', keywords: 'arts gujarati ગુજરાતી સાહિત્ય' },
  { value: 'Hindi Literature', label: 'Hindi Literature (હિન્દી સાહિત્ય — કલા)', keywords: 'arts hindi હિન્દી' },
  { value: 'History', label: 'History (ઇતિહાસ — કલા)', keywords: 'arts history ઇતિહાસ' },
  { value: 'Homeopathy', label: 'Homeopathy (હોમિયોપેથી — B.H.M.S.)', keywords: 'medical homeopathy bhms હોમિયોપેથી' },
  { value: 'Information Technology (IT)', label: 'Information Technology (IT) (ઇન્ફોર્મેશન ટેકનોલોજી)', keywords: 'it engineering computer science આઈટી' },
  { value: 'Journalism & Mass Communication', label: 'Journalism & Mass Communication (પત્રકારત્વ અને માસ કોમ્યુનિકેશન — કલા)', keywords: 'arts journalism media પત્રકારત્વ' },
  { value: 'Law', label: 'Law (કાયદાશાસ્ત્ર — LL.B. / LL.M.)', keywords: 'arts law llb કાયદો' },
  { value: 'Mathematics', label: 'Mathematics (ગણિત — વિજ્ઞાન)', keywords: 'science maths mathematics ગણિત' },
  { value: 'Mechanical Engineering', label: 'Mechanical Engineering (મિકેનિકલ એન્જિનિયરિંગ)', keywords: 'engineering mechanical મિકેનિકલ' },
  { value: 'Medicine & Surgery', label: 'Medicine & Surgery (મેડિસિન અને સર્જરી — MBBS / MD)', keywords: 'medical mbbs md doctor ડોક્ટર' },
  { value: 'Microbiology', label: 'Microbiology (માઇક્રોબાયોલોજી — વિજ્ઞાન)', keywords: 'science microbiology માઇક્રોબાયોલોજી' },
  { value: 'Nursing', label: 'Nursing (નર્સિંગ — B.Sc / M.Sc Nursing)', keywords: 'medical nursing નર્સિંગ' },
  { value: 'Pharmacy', label: 'Pharmacy (ફાર્મસી — B.Pharm / M.Pharm)', keywords: 'science medical pharmacy ફાર્મસી' },
  { value: 'Physics', label: 'Physics (ભૌતિકશાસ્ત્ર — વિજ્ઞાન)', keywords: 'science physics ભૌતિકશાસ્ત્ર' },
  { value: 'Physiotherapy', label: 'Physiotherapy (ફિઝિયોથેરાપી — B.P.T.)', keywords: 'medical physiotherapy bpt ફિઝિયોથેરાપી' },
  { value: 'Political Science', label: 'Political Science (રાજ્યશાસ્ત્ર — કલા)', keywords: 'arts political science રાજ્યશાસ્ત્ર' },
  { value: 'Psychology', label: 'Psychology (મનોવિજ્ઞાન — કલા)', keywords: 'arts psychology મનોવિજ્ઞાન' },
  { value: 'Public Administration', label: 'Public Administration (જાહેર વહીવટ — કલા)', keywords: 'arts public administration જાહેર વહીવટ' },
  { value: 'Sanskrit', label: 'Sanskrit (સંસ્કૃત — કલા)', keywords: 'arts sanskrit સંસ્કૃત' },
  { value: 'Social Work', label: 'Social Work (સામાજિક કાર્ય — BSW / MSW)', keywords: 'arts social work bsw msw સામાજિક' },
  { value: 'Sociology', label: 'Sociology (સમાજશાસ્ત્ર — કલા)', keywords: 'arts sociology સમાજશાસ્ત્ર' },
  { value: 'Statistics', label: 'Statistics (આંકડાશાસ્ત્ર — વિજ્ઞાન/વાણિજ્ય)', keywords: 'science commerce statistics આંકડાશાસ્ત્ર' },
  { value: 'Taxation & Auditing', label: 'Taxation & Auditing (ટેક્સેશન અને ઓડિટિંગ — વાણિજ્ય)', keywords: 'commerce tax audit gst કોમર્સ' },
  { value: 'Urban & Regional Planning', label: 'Urban & Regional Planning (અર્બન અને રિજનલ પ્લાનિંગ)', keywords: 'bplan mplan planning પ્લાનિંગ' },
  { value: 'Zoology', label: 'Zoology (પ્રાણીશાસ્ત્ર — વિજ્ઞાન)', keywords: 'science zoology પ્રાણીશાસ્ત્ર' }
];

const OTHER_DEGREE_OPTION: SelectOption = {
  value: 'OTHER',
  label: 'અન્ય (સ્પષ્ટ કરો) — Other',
  keywords: 'other અન્ય બીજી'
};

const OTHER_COURSE_OPTION: SelectOption = {
  value: 'OTHER',
  label: 'અન્ય (સ્પષ્ટ કરો) — Other',
  keywords: 'other અન્ય બીજો'
};

export const DEGREE_OPTIONS: SelectOption[] = [
  ...RAW_DEGREES.sort((a, b) => a.value.localeCompare(b.value, 'en', { sensitivity: 'base' })),
  OTHER_DEGREE_OPTION
];

export const COURSE_OPTIONS: SelectOption[] = [
  ...RAW_COURSES.sort((a, b) => a.value.localeCompare(b.value, 'en', { sensitivity: 'base' })),
  OTHER_COURSE_OPTION
];

export const SCHOOL_STANDARDS: { value: number; label: string }[] = Array.from({ length: 12 }, (_, idx) => {
  const std = idx + 1;
  return { value: std, label: `ધોરણ ${std}` };
});

export const RESULT_YEARS: number[] = [2026, 2025, 2024, 2023, 2022, 2021, 2020];
