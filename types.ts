export interface CoursePartial {
  code: string;
  name: string;
  academic_units: number;
}

export interface CourseSchedule {
  type: string;
  group: string;
  day: string;
  time: string; // e.g., "1030-1130"
  venue: string;
  remark: string;
}

export interface CourseCommonInfo {
  type: string;
  group: string;
  day: string;
  time: string;
  venue: string;
  remark: string;
}

export interface CourseIndex {
  index: string;
  schedules: CourseSchedule[];
  get_filtered_information?: CourseSchedule[];
}

export interface CourseFull {
  code: string;
  name: string;
  academic_units: number;
  indexes: CourseIndex[];
  common_schedule?: string;
  get_common_information?: CourseCommonInfo[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface CourseOptimizerInput {
  code: string;
  include?: string[]; // Array of index strings
  exclude?: string[]; // Array of index strings
}

export interface OptimizerInputSerializer {
  courses: CourseOptimizerInput[];
  occupied: string; // Pattern ^[OX]{288}$ (6 days * 48 slots of 30min from 00:00 to 24:00)
}

// Result is typically a list of maps: { "CZ2006": "10123", "CZ1001": "20123" }
export interface OptimizerResult {
  [key: string]: any;
}

export enum ApiEndpoint {
  Local = 'http://localhost:8080',
  Production = 'https://backend.ntumods.org'
}