import { apiClient } from './client';

export interface Shipment {
  id: string;
  trackingNumber: string;
  status: string;
  origin: string;
  destination: string;
  createdAt: string;
  updatedAt: string;
}

export interface MilestoneAmendment {
  id: string;
  milestoneId: string;
  timestamp: string;
  changedFields: string[];
  amendedBy: string;
  previousValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
}

export interface PartialDispute {
  id: string;
  milestoneId: string;
  shipmentId?: string;
  disputedAmount: string;
  undisputedAmount: string;
  totalAmount?: string;
  currency?: string;
  status?: string;
  reason?: string;
  openedBy?: string;
  openedAt?: string;
  resolvedAt?: string | null;
}

export interface Milestone {
  id: string;
  shipmentId?: string;
  title?: string;
  description?: string;
  amount?: string;
  status?: string;
  disputedAmount?: string;
  undisputedAmount?: string;
  partialDispute?: PartialDispute | null;
}

export async function getShipments(): Promise<Shipment[]> {
  const response = await apiClient.get<Shipment[]>('/shipments');
  return response.data;
}

export async function getShipment(id: string): Promise<Shipment> {
  const response = await apiClient.get<Shipment>(`/shipments/${id}`);
  return response.data;
}

export async function getMilestoneAmendmentHistory(
  shipmentId: string,
): Promise<MilestoneAmendment[]> {
  const response = await apiClient.get<MilestoneAmendment[]>(
    `/shipments/${shipmentId}/milestones/amendments`,
  );
  return response.data;
}

export async function getShipmentMilestones(
  shipmentId: string,
): Promise<Milestone[]> {
  const response = await apiClient.get<Milestone[]>(
    `/shipments/${shipmentId}/milestones`,
  );
  return response.data;
}

export async function getMilestone(
  shipmentId: string,
  milestoneId: string,
): Promise<Milestone> {
  const response = await apiClient.get<Milestone>(
    `/shipments/${shipmentId}/milestones/${milestoneId}`,
  );
  return response.data;
}

export async function getPartialDispute(
  shipmentId: string,
  milestoneId: string,
): Promise<PartialDispute> {
  const response = await apiClient.get<PartialDispute>(
    `/shipments/${shipmentId}/milestones/${milestoneId}/partial-dispute`,
  );
  return response.data;
}

export async function getPartialDisputes(
  shipmentId: string,
): Promise<PartialDispute[]> {
  const response = await apiClient.get<PartialDispute[]>(
    `/shipments/${shipmentId}/partial-disputes`,
  );
  return response.data;
}