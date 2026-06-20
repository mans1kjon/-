export interface VehicleData {
  brand: string;
  model: string;
  year: string;
  engineType: string;
  volume: string;
  symptoms: string;
  obdCode?: string;
}

export interface DiagnosticCause {
  title: string;
  reason: string;
  check: string;
  norms: string;
  recommendation: string;
  urgency: 'Низкая' | 'Средняя' | 'Критическая';
  parts: string[];
  costCategory: 'Бюджетный' | 'Средний' | 'Дорогой';
  videoSearchQuery?: string;
  videoTitle?: string;
}

export interface DiagnosticResponse {
  vehicle: string;
  system: string;
  safetyWarning?: string;
  causes: DiagnosticCause[];
  missingData?: boolean;
  requestMessage?: string;
}
