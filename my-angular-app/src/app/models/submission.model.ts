export type StudentType = 'SCHOOL' | 'COLLEGE';

export interface SubmissionResponse {
  id: number;
  submissionCode: string;
  studentName: string;
  studentSurname: string;
  studentType: StudentType;
  resultYear: number;
  resultYearLabel?: string;
  grade?: string | null;
  createdAt: string;
  message: string;
}

export interface SubmissionSummary {
  id: number;
  submissionCode: string;
  studentName: string;
  studentSurname: string;
  fatherName: string;
  fatherMobile: string;
  address: string;
  studentType: StudentType;
  schoolStandard: number | null;
  schoolPercentage: number | null;
  schoolPercentile: number | null;
  collegeDegree: string | null;
  collegeCourse: string | null;
  collegeCgpa: number | null;
  grade?: string | null;
  resultYear: number;
  resultYearLabel?: string;
  marksheetOriginalFilename: string;
  marksheetContentType?: string;
  marksheetSizeBytes: number;
  marksheetToken: string;
  createdAt: string;
}

export interface PagedSubmissionsResponse {
  items: SubmissionSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface AdminStatsResponse {
  totalSubmissions: number;
  schoolSubmissions: number;
  collegeSubmissions: number;
  registrationsOpen: boolean;
  availableDegrees: string[];
  availableCourses: string[];
  availableYears: number[];
}

export interface RegistrationStatusResponse {
  open: boolean;
  updatedAt: string;
}

export interface AdminLoginResponse {
  token: string;
  expiresAt: string;
}

export interface DeleteResultResponse {
  deletedCount: number;
  message: string;
}

export interface MarksheetPublicView {
  id: number;
  submissionCode: string;
  studentName: string;
  studentSurname: string;
  fatherName: string;
  fatherMobile: string;
  studentType: StudentType;
  schoolStandard: number | null;
  schoolPercentage: number | null;
  schoolPercentile: number | null;
  collegeDegree: string | null;
  collegeCourse: string | null;
  collegeCgpa: number | null;
  grade?: string | null;
  resultYear: number;
  resultYearLabel?: string;
  marksheetOriginalFilename: string;
  marksheetContentType: string;
  marksheetSizeBytes: number;
  createdAt: string;
}
