export enum AuditStatus {
  PASS = 'PASS',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
}

export interface AuditItem {
  id: string;
  label: string;
  value: string;
  status: AuditStatus;
  description: string;
  recommendation: string;
}

export interface AuditSectionData {
  title: string;
  score: number;
  items: AuditItem[];
}

export interface AuditReport {
  url: string;
  timestamp: string;
  overallScore: number;
  sections: {
    meta: AuditSectionData;
    content: AuditSectionData;
    performance: AuditSectionData;
    links: AuditSectionData;
  };
  sources?: { title: string; uri: string }[];
}

// Helper to get color for status
export const getStatusColor = (status: AuditStatus) => {
  switch (status) {
    case AuditStatus.PASS:
      return 'text-green-600 bg-green-50 border-green-200';
    case AuditStatus.WARNING:
      return 'text-orange-600 bg-orange-50 border-orange-200';
    case AuditStatus.ERROR:
      return 'text-red-600 bg-red-50 border-red-200';
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
};

export const getStatusIconColor = (status: AuditStatus) => {
  switch (status) {
    case AuditStatus.PASS: return '#16a34a';
    case AuditStatus.WARNING: return '#ea580c';
    case AuditStatus.ERROR: return '#dc2626';
    default: return '#9ca3af';
  }
};