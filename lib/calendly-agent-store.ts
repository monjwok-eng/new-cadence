export interface CalendlyAgentRecord {
  agentId: string;
  schedulingUrl?: string;
  eventTypeName?: string;
  eventTypeDuration?: number;
  sealedToken?: string;
  eventTypeUri?: string;
}

const store = new Map<string, CalendlyAgentRecord>();

export function getCalendlyAgentRecord(agentId: string): CalendlyAgentRecord | null {
  if (!agentId) return null;
  return store.get(agentId) || null;
}

export function saveCalendlyAgentRecord(record: CalendlyAgentRecord): void {
  if (record?.agentId) {
    store.set(record.agentId, record);
  }
}

export function deleteCalendlyAgentRecord(agentId: string): void {
  if (agentId) {
    store.delete(agentId);
  }
}
