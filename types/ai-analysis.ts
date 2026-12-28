export interface AIAnalysisEntry {
  label: string;
  value: string;
  note?: string;
}

export interface AIAnalysisSummary {
  childSummary: string;
  anthropometry: {
    examinationDate: string;
    weight: number;
    height: number;
    measurementMethod: string;
    clinicalStatus: string;
  };
  reportedInformation: AIAnalysisEntry[];
  educationalInterpretation: string[];
  potentialFactors: AIAnalysisEntry[];
  potentialImpacts: string;
  recommendations: string[];
  questionsToVerify: string[];
  conversationSummary: string;
}
