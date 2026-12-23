"use server";
import { describeLook, parseLook } from "@/content/looks";
import { form } from "@/content/site";
import { deliver } from "@/lib/deliver";
import { FIELDS, check, cleanPhone, type Field } from "@/lib/enquiry";

export type FormState = {
  status: "idle" | "invalid" | "sent" | "unsent";
  errors?: Partial<Record<Field, string>>;
  values?: Record<string, string>;
};

export async function sendEnquiry(_: FormState, data: FormData): Promise<FormState> {
  const text = (k: string) => String(data.get(k) ?? "").slice(0, 4000);
  const rooms = data.getAll("rooms").filter((r) => form.rooms.includes(String(r))).join(", ");
  const callTime = form.callTimes.includes(text("callTime")) ? text("callTime") : "";
  const required = Object.fromEntries(FIELDS.map((k) => [k, text(k).trim()])) as Record<Field, string>;
  const picked = parseLook((k) => data.get(k) as string | null), look = picked ? describeLook(picked) : "";
  const values = { ...required, rooms, callTime, look };
  // hidden field that people never see; bots fill it in
  if (data.get("website")) return { status: "sent" };

  const errors: FormState["errors"] = {};
  for (const k of FIELDS) { const e = check(k, required[k]); if (e) errors[k] = e; }
  if (Object.keys(errors).length) return { status: "invalid", errors, values };

  const delivered = await deliver({
    ...required,
    phone: cleanPhone(required.phone),
    ...(rooms && { rooms }),
    ...(callTime && { callTime }),
    ...(look && { look }),
  });
  return delivered ? { status: "sent", values: { name: required.name } } : { status: "unsent", values };
}
