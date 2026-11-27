import { z } from "zod";
import { infrai } from "./infrai_client.js";

export const WorkOrder = z.object({
  id: z.string().min(1),
  site: z.string().min(1),
  photoUrls: z.array(z.string().url()).min(1),
  dispatchStatus: z.enum(["queued", "en_route", "on_site", "complete"]),
  technicianFollowUp: z.string().min(1)
});

export type WorkOrderInput = z.infer<typeof WorkOrder>;

export function parseWorkOrder(input: unknown): WorkOrderInput {
  return WorkOrder.parse(input);
}

export async function onboardSendingDomain(domain: string) {
  const zone = await infrai.dns.domain.add(domain);
  await infrai.dns.record.upsert({ zone_id: zone.zone_id, record_type: "TXT", name: "@", content: "v=spf1 include:infrai.cc ~all", ttl: 3600 });
  await infrai.dns.record.upsert({ zone_id: zone.zone_id, record_type: "CNAME", name: "infrai._domainkey", content: "dkim.infrai.cc", ttl: 3600 });
  await infrai.dns.record.upsert({ zone_id: zone.zone_id, record_type: "TXT", name: "_dmarc", content: "v=DMARC1; p=quarantine", ttl: 3600 });
  const emailCheck = await infrai.email.domain.verify(domain);
  const dnsCheck = await infrai.dns.domain.verify(domain);
  return { domain, zone_id: zone.zone_id, email_status: emailCheck.status, dns_status: dnsCheck.status };
}

export async function sendTechnicianFollowUp(workOrder: WorkOrderInput, to: string) {
  return infrai.email.send({
    to,
    subject: `Work order ${workOrder.id} follow-up`,
    body: `Site: ${workOrder.site}\nDispatch: ${workOrder.dispatchStatus}\nPhotos: ${workOrder.photoUrls.length}\nNext: ${workOrder.technicianFollowUp}`
  });
}
