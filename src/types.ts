export type Complaint = {
  id: string; complaintNo: string; date: string; customerId?: string;
  customerInstitution: string; customerName: string; brand: string; productType: string;
  instrumentId?: string; serialNumberId?: string; serialNumber: string; vld2: string;
  categoryCode: string; categoryName: string; complaintDetail: string; actionTaken: string;
  receivedBy: string; handoverTo: string; finalResolution: string; fsrDate: string;
  status: string; createdAt?: string; updatedAt?: string;
};
export type DashboardData = {
  totalComplaints: number; byCategory: Record<string, number>;
  byCustomer: Record<string, number>; byStatus: Record<string, number>;
};
export type ApiResult<T> = { ok: boolean; data?: T; total?: number; error?: string };
