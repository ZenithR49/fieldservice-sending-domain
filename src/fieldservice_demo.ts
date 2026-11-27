import { parseWorkOrder, onboardSendingDomain, sendTechnicianFollowUp } from "./fieldservice_domain.js";

const workOrder = parseWorkOrder({
  id: "WO-1042",
  site: "North plant",
  photoUrls: ["https://cdn.example.test/wo-1042/front.jpg"],
  dispatchStatus: "complete",
  technicianFollowUp: "Confirm the replacement part after the morning check."
});

const domain = process.env.SENDING_DOMAIN;
const recipient = process.env.FOLLOW_UP_TO;
if (!domain || !recipient) throw new Error("SENDING_DOMAIN and FOLLOW_UP_TO are required");

const setup = await onboardSendingDomain(domain);
const message = await sendTechnicianFollowUp(workOrder, recipient);
console.log({ setup, message_id: message.message_id, work_order: workOrder.id });
