export interface SelectOption {
  value: string;
  label: string;
  keywords: string;
}

const RAW_DEGREES: SelectOption[] = [
  { value: 'B.A.', label: 'બી.એ. — બેચલર ઓફ આર્ટ્સ', keywords: 'b.a. ba arts કલા બીએ' },
  { value: 'B.A.M.S.', label: 'બી.એ.એમ.એસ. — આયુર્વેદ', keywords: 'b.a.m.s. bams ayurveda આયુર્વેદ મેડિકલ' },
  { value: 'B.Arch', label: 'બી.આર્ક. — આર્કિટેક્ચર', keywords: 'b.arch barch architecture આર્કિટેક્ચર વાસ્તુ' },
  { value: 'B.B.A.', label: 'બી.બી.એ. — બિઝનેસ એડમિનિસ્ટ્રેશન', keywords: 'b.b.a. bba business management મેનેજમેન્ટ' },
  { value: 'B.C.A.', label: 'બી.સી.એ. — કોમ્પ્યુટર એપ્લિકેશન્સ', keywords: 'b.c.a. bca computer કોમ્પ્યુટર' },
  { value: 'B.Com', label: 'બી.કોમ. — વાણિજ્ય', keywords: 'b.com bcom commerce કોમર્સ વાણિજ્ય' },
  { value: 'B.E. / B.Tech', label: 'બી.ઈ. / બી.ટેક. — એન્જિનિયરિંગ', keywords: 'b.e. b.tech be btech engineering એન્જિનિયરિંગ' },
  { value: 'B.Ed', label: 'બી.એડ. — શિક્ષણશાસ્ત્ર', keywords: 'b.ed bed education શિક્ષણ' },
  { value: 'B.H.M.S.', label: 'બી.એચ.એમ.એસ. — હોમિયોપેથી', keywords: 'b.h.m.s. bhms homeopathy હોમિયોપેથી મેડિકલ' },
  { value: 'B.Pharm', label: 'બી.ફાર્મ. — ફાર્મસી', keywords: 'b.pharm bpharm pharmacy ફાર્મસી' },
  { value: 'B.Plan', label: 'બી.પ્લાન. — પ્લાનિંગ', keywords: 'b.plan bplan planning પ્લાનિંગ' },
  { value: 'B.Sc', label: 'બી.એસસી. — વિજ્ઞાન', keywords: 'b.sc bsc science વિજ્ઞાન સાયન્સ' },
  { value: 'Diploma', label: 'ડિપ્લોમા — પોલિટેકનિક / ટેકનિકલ', keywords: 'diploma polytechnic iti ડિપ્લોમા' },
  { value: 'LL.B.', label: 'એલ.એલ.બી. — કાયદો', keywords: 'll.b. llb law કાયદો વકીલાત' },
  { value: 'M.A.', label: 'એમ.એ. — માસ્ટર ઓફ આર્ટ્સ', keywords: 'm.a. ma arts કલા' },
  { value: 'M.Arch', label: 'એમ.આર્ક. — માસ્ટર ઓફ આર્કિટેક્ચર', keywords: 'm.arch march architecture આર્કિટેક્ચર' },
  { value: 'M.B.A.', label: 'એમ.બી.એ. — માસ્ટર ઓફ બિઝનેસ એડમિનિસ્ટ્રેશન', keywords: 'm.b.a. mba management મેનેજમેન્ટ' },
  { value: 'M.B.B.S.', label: 'એમ.બી.બી.એસ. — મેડિસિન અને સર્જરી', keywords: 'm.b.b.s. mbbs doctor medical ડોક્ટર મેડિકલ' },
  { value: 'M.C.A.', label: 'એમ.સી.એ. — માસ્ટર ઓફ કોમ્પ્યુટર એપ્લિકેશન્સ', keywords: 'm.c.a. mca computer કોમ્પ્યુટર' },
  { value: 'M.Com', label: 'એમ.કોમ. — માસ્ટર ઓફ કોમર્સ', keywords: 'm.com mcom commerce કોમર્સ વાણિજ્ય' },
  { value: 'M.D.', label: 'એમ.ડી. — ડૉક્ટર ઓફ મેડિસિન', keywords: 'm.d. md doctor medical ડોક્ટર મેડિકલ' },
  { value: 'M.E. / M.Tech', label: 'એમ.ઈ. / એમ.ટેક. — માસ્ટર ઓફ એન્જિનિયરિંગ', keywords: 'm.e. m.tech me mtech engineering એન્જિનિયરિંગ' },
  { value: 'M.Ed', label: 'એમ.એડ. — માસ્ટર ઓફ એજ્યુકેશન', keywords: 'm.ed med education શિક્ષણ' },
  { value: 'M.Pharm', label: 'એમ.ફાર્મ. — માસ્ટર ઓફ ફાર્મસી', keywords: 'm.pharm mpharm pharmacy ફાર્મસી' },
  { value: 'M.Plan', label: 'એમ.પ્લાન. — માસ્ટર ઓફ પ્લાનિંગ', keywords: 'm.plan mplan planning પ્લાનિંગ' },
  { value: 'M.Sc', label: 'એમ.એસસી. — માસ્ટર ઓફ સાયન્સ', keywords: 'm.sc msc science વિજ્ઞાન સાયન્સ' },
  { value: 'Ph.D.', label: 'પીએચ.ડી. — ડોક્ટરેટ / સંશોધન', keywords: 'ph.d. phd doctorate research પીએચડી' }
];

const RAW_COURSES: SelectOption[] = [
  { value: 'Accounting & Finance', label: 'એકાઉન્ટિંગ અને ફાઇનાન્સ — વાણિજ્ય', keywords: 'accounting finance commerce accounts કોમર્સ એકાઉન્ટ' },
  { value: 'Agriculture', label: 'કૃષિ વિજ્ઞાન / એગ્રીકલ્ચર — વિજ્ઞાન', keywords: 'agriculture farming science કૃષિ' },
  { value: 'Architecture', label: 'આર્કિટેક્ચર / વાસ્તુશાસ્ત્ર', keywords: 'architecture barch march આર્કિટેક્ચર' },
  { value: 'Artificial Intelligence & Data Science', label: 'એ.આઈ. અને ડેટા સાયન્સ', keywords: 'artificial intelligence ai ml data science computer વિજ્ઞાન કોમ્પ્યુટર' },
  { value: 'Automobile Engineering', label: 'ઓટોમોબાઇલ એન્જિનિયરિંગ', keywords: 'engineering automobile ઓટોમોબાઇલ' },
  { value: 'Ayurveda', label: 'આયુર્વેદ — બી.એ.એમ.એસ.', keywords: 'medical ayurveda bams આયુર્વેદ' },
  { value: 'Banking & Insurance', label: 'બેંકિંગ અને વીમા — વાણિજ્ય', keywords: 'commerce banking insurance બેંકિંગ કોમર્સ' },
  { value: 'Biochemistry', label: 'બાયોકેમિસ્ટ્રી — વિજ્ઞાન', keywords: 'science biochemistry બાયોકેમિસ્ટ્રી' },
  { value: 'Biotechnology', label: 'બાયોટેકનોલોજી — વિજ્ઞાન', keywords: 'science biotech બાયોટેક' },
  { value: 'Botany', label: 'વનસ્પતિશાસ્ત્ર — વિજ્ઞાન', keywords: 'science botany વનસ્પતિશાસ્ત્ર' },
  { value: 'Business Administration', label: 'બિઝનેસ એડમિનિસ્ટ્રેશન — વાણિજ્ય', keywords: 'commerce bba mba business administration management બિઝનેસ' },
  { value: 'Chartered Accountancy (CA)', label: 'ચાર્ટર્ડ એકાઉન્ટન્સી — સી.એ.', keywords: 'commerce ca chartered accountant સીએ' },
  { value: 'Chemical Engineering', label: 'કેમિકલ એન્જિનિયરિંગ', keywords: 'engineering chemical કેમિકલ' },
  { value: 'Chemistry', label: 'રસાયણશાસ્ત્ર — વિજ્ઞાન', keywords: 'science chemistry રસાયણશાસ્ત્ર' },
  { value: 'Civil Engineering', label: 'સિવિલ એન્જિનિયરિંગ', keywords: 'engineering civil સિવિલ' },
  { value: 'Commerce (General)', label: 'વાણિજ્ય — સામાન્ય', keywords: 'commerce general bcom mcom વાણિજ્ય કોમર્સ' },
  { value: 'Company Secretary (CS)', label: 'કંપની સેક્રેટરી — સી.એસ.', keywords: 'commerce cs company secretary' },
  { value: 'Computer Applications', label: 'કોમ્પ્યુટર એપ્લિકેશન્સ — બી.સી.એ. / એમ.સી.એ.', keywords: 'bca mca computer applications કોમ્પ્યુટર' },
  { value: 'Computer Engineering / Computer Science', label: 'કોમ્પ્યુટર એન્જિનિયરિંગ / કોમ્પ્યુટર સાયન્સ', keywords: 'computer science engineering cse કોમ્પ્યુટર' },
  { value: 'Cost & Management Accountancy (CMA)', label: 'કોસ્ટ અને મેનેજમેન્ટ એકાઉન્ટન્સી', keywords: 'commerce cma icwa કોમર્સ' },
  { value: 'Cyber Security', label: 'સાયબર સિક્યુરિટી — આઈ.ટી.', keywords: 'cyber security it computer સાયબર' },
  { value: 'Data Analytics', label: 'ડેટા એનાલિટિક્સ — વિજ્ઞાન / આઈ.ટી.', keywords: 'data analytics science ડેટા' },
  { value: 'Diploma in Automobile Engineering', label: 'ડિપ્લોમા ઓટોમોબાઇલ એન્જિનિયરિંગ', keywords: 'diploma automobile ડિપ્લોમા' },
  { value: 'Diploma in Chemical Engineering', label: 'ડિપ્લોમા કેમિકલ એન્જિનિયરિંગ', keywords: 'diploma chemical ડિપ્લોમા' },
  { value: 'Diploma in Civil Engineering', label: 'ડિપ્લોમા સિવિલ એન્જિનિયરિંગ', keywords: 'diploma civil ડિપ્લોમા સિવિલ' },
  { value: 'Diploma in Computer Engineering', label: 'ડિપ્લોમા કોમ્પ્યુટર એન્જિનિયરિંગ', keywords: 'diploma computer ડિપ્લોમા કોમ્પ્યુટર' },
  { value: 'Diploma in Electrical Engineering', label: 'ડિપ્લોમા ઇલેક્ટ્રિકલ એન્જિનિયરિંગ', keywords: 'diploma electrical ડિપ્લોમા ઇલેક્ટ્રિકલ' },
  { value: 'Diploma in Electronics & Communication', label: 'ડિપ્લોમા ઇલેક્ટ્રોનિક્સ અને કોમ્યુનિકેશન', keywords: 'diploma ec electronics ડિપ્લોમા' },
  { value: 'Diploma in Information Technology', label: 'ડિપ્લોમા ઇન્ફોર્મેશન ટેકનોલોજી', keywords: 'diploma it ડિપ્લોમા' },
  { value: 'Diploma in Mechanical Engineering', label: 'ડિપ્લોમા મિકેનિકલ એન્જિનિયરિંગ', keywords: 'diploma mechanical ડિપ્લોમા મિકેનિકલ' },
  { value: 'Diploma in Nursing (GNM / ANM)', label: 'ડિપ્લોમા નર્સિંગ — જી.એન.એમ. / એ.એન.એમ.', keywords: 'diploma nursing gnm anm નર્સિંગ' },
  { value: 'Diploma in Pharmacy (D.Pharm)', label: 'ડિપ્લોમા ફાર્મસી — ડી.ફાર્મ.', keywords: 'diploma pharmacy dpharm ફાર્મસી' },
  { value: 'E-Commerce & Digital Marketing', label: 'ઇ-કોમર્સ અને ડિજિટલ માર્કેટિંગ', keywords: 'commerce digital marketing ecommerce કોમર્સ' },
  { value: 'Economics', label: 'અર્થશાસ્ત્ર — કલા / વાણિજ્ય', keywords: 'arts commerce economics અર્થશાસ્ત્ર' },
  { value: 'Education', label: 'શિક્ષણશાસ્ત્ર — બી.એડ. / એમ.એડ.', keywords: 'arts education bed med શિક્ષણ' },
  { value: 'Electrical Engineering', label: 'ઇલેક્ટ્રિકલ એન્જિનિયરિંગ', keywords: 'engineering electrical ઇલેક્ટ્રિકલ' },
  { value: 'Electronics & Communication Engineering', label: 'ઇલેક્ટ્રોનિક્સ અને કોમ્યુનિકેશન એન્જિનિયરિંગ', keywords: 'engineering ec electronics ઇલેક્ટ્રોનિક્સ' },
  { value: 'English Literature', label: 'અંગ્રેજી સાહિત્ય — કલા', keywords: 'arts english literature અંગ્રેજી' },
  { value: 'Environmental Science', label: 'પર્યાવરણ વિજ્ઞાન', keywords: 'science environment પર્યાવરણ' },
  { value: 'Financial Markets', label: 'ફાઇનાન્શિયલ માર્કેટ્સ — વાણિજ્ય', keywords: 'commerce finance financial markets stock market કોમર્સ' },
  { value: 'Forensic Science', label: 'ફોરેન્સિક સાયન્સ — વિજ્ઞાન', keywords: 'science forensic ફોરેન્સિક' },
  { value: 'Geography', label: 'ભૂગોળ — કલા', keywords: 'arts geography ભૂગોળ' },
  { value: 'Gujarati Literature', label: 'ગુજરાતી સાહિત્ય — કલા', keywords: 'arts gujarati ગુજરાતી સાહિત્ય' },
  { value: 'Hindi Literature', label: 'હિન્દી સાહિત્ય — કલા', keywords: 'arts hindi હિન્દી' },
  { value: 'History', label: 'ઇતિહાસ — કલા', keywords: 'arts history ઇતિહાસ' },
  { value: 'Homeopathy', label: 'હોમિયોપેથી — બી.એચ.એમ.એસ.', keywords: 'medical homeopathy bhms હોમિયોપેથી' },
  { value: 'Information Technology (IT)', label: 'ઇન્ફોર્મેશન ટેકનોલોજી — આઈ.ટી.', keywords: 'it information technology engineering computer science આઈટી' },
  { value: 'Journalism & Mass Communication', label: 'પત્રકારત્વ અને માસ કોમ્યુનિકેશન — કલા', keywords: 'arts journalism media પત્રકારત્વ' },
  { value: 'Law', label: 'કાયદાશાસ્ત્ર — એલ.એલ.બી. / એલ.એલ.એમ.', keywords: 'arts law llb કાયદો' },
  { value: 'Mathematics', label: 'ગણિત — વિજ્ઞાન', keywords: 'science maths mathematics ગણિત' },
  { value: 'Mechanical Engineering', label: 'મિકેનિકલ એન્જિનિયરિંગ', keywords: 'engineering mechanical મિકેનિકલ' },
  { value: 'Medicine & Surgery', label: 'મેડિસિન અને સર્જરી — એમ.બી.બી.એસ. / એમ.ડી.', keywords: 'medical mbbs md doctor ડોક્ટર' },
  { value: 'Microbiology', label: 'માઇક્રોબાયોલોજી — વિજ્ઞાન', keywords: 'science microbiology માઇક્રોબાયોલોજી' },
  { value: 'Nursing', label: 'નર્સિંગ — બી.એસસી. / એમ.એસસી. નર્સિંગ', keywords: 'medical nursing નર્સિંગ' },
  { value: 'Pharmacy', label: 'ફાર્મસી — બી.ફાર્મ. / એમ.ફાર્મ.', keywords: 'science medical pharmacy ફાર્મસી' },
  { value: 'Physics', label: 'ભૌતિકશાસ્ત્ર — વિજ્ઞાન', keywords: 'science physics ભૌતિકશાસ્ત્ર' },
  { value: 'Physiotherapy', label: 'ફિઝિયોથેરાપી — બી.પી.ટી.', keywords: 'medical physiotherapy bpt ફિઝિયોથેરાપી' },
  { value: 'Political Science', label: 'રાજ્યશાસ્ત્ર — કલા', keywords: 'arts political science રાજ્યશાસ્ત્ર' },
  { value: 'Psychology', label: 'મનોવિજ્ઞાન — કલા', keywords: 'arts psychology મનોવિજ્ઞાન' },
  { value: 'Public Administration', label: 'જાહેર વહીવટ — કલા', keywords: 'arts public administration જાહેર વહીવટ' },
  { value: 'Sanskrit', label: 'સંસ્કૃત — કલા', keywords: 'arts sanskrit સંસ્કૃત' },
  { value: 'Social Work', label: 'સામાજિક કાર્ય — બી.એસ.ડબલ્યુ. / એમ.એસ.ડબલ્યુ.', keywords: 'arts social work bsw msw સામાજિક' },
  { value: 'Sociology', label: 'સમાજશાસ્ત્ર — કલા', keywords: 'arts sociology સમાજશાસ્ત્ર' },
  { value: 'Statistics', label: 'આંકડાશાસ્ત્ર — વિજ્ઞાન / વાણિજ્ય', keywords: 'science commerce statistics આંકડાશાસ્ત્ર' },
  { value: 'Taxation & Auditing', label: 'ટેક્સેશન અને ઓડિટિંગ — વાણિજ્ય', keywords: 'commerce tax audit gst કોમર્સ' },
  { value: 'Urban & Regional Planning', label: 'અર્બન અને રિજનલ પ્લાનિંગ', keywords: 'bplan mplan planning પ્લાનિંગ' },
  { value: 'Zoology', label: 'પ્રાણીશાસ્ત્ર — વિજ્ઞાન', keywords: 'science zoology પ્રાણીશાસ્ત્ર' }
];

const OTHER_DEGREE_OPTION: SelectOption = {
  value: 'OTHER',
  label: 'અન્ય (સ્પષ્ટ કરો)',
  keywords: 'other અન્ય બીજી'
};

const OTHER_COURSE_OPTION: SelectOption = {
  value: 'OTHER',
  label: 'અન્ય (સ્પષ્ટ કરો)',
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

const GUJARATI_DIGITS = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];

export function toGujaratiDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => GUJARATI_DIGITS[Number(d)] ?? d);
}

export const SCHOOL_STANDARDS: { value: number; label: string }[] = Array.from({ length: 12 }, (_, idx) => {
  const std = idx + 1;
  return { value: std, label: `ધોરણ ${toGujaratiDigits(std)}` };
});

export const COMPULSORY_RESULT_YEAR_VALUE = '2025-2026';
export const COMPULSORY_RESULT_YEAR_GUJARATI = '૨૦૨૫-૨૦૨૬';

export const RESULT_YEARS: { value: number; label: string }[] = [
  { value: 2026, label: '૨૦૨૫-૨૦૨૬' }
];
