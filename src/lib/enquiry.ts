import { form } from "@/content/site";

/** The enquiry rules. The form uses them for instant feedback and the server uses them again before sending. */
export const FIELDS = ["name", "phone", "propertyType", "budget", "message"] as const;
export type Field = (typeof FIELDS)[number];
export type Enquiry = Record<Field, string> & { rooms?: string; callTime?: string; look?: string };

export const cleanPhone = (v: string) => v.replace(/[\s().-]/g, "").replace(/^0(?=\d{10}$)/, "");

const rules: Record<Field, (v: string) => string | false> = {
  name: (v) => (v.length < 2 ? "Please enter your name." : v.length > 80 && "Please shorten your name to 80 characters."),
  phone: (v) => {
    const p = cleanPhone(v);
    return !(/^(\+91)?[6-9]\d{9}$/.test(p) || /^\+(?!91)\d{8,15}$/.test(p)) && "Use 10 digits, or + and country code.";
  },
  propertyType: (v) => !form.propertyTypes.includes(v) && "Choose the type of property.",
  budget: (v) => !form.budgets.includes(v) && "Choose a budget range. “Not sure yet” is fine.",
  message: (v) => (v.length < 10 ? "Tell us a little more, in a sentence or two." : v.length > 2000 && "Please keep the message under 2,000 characters."),
};
export const check = (field: Field, value: string) => rules[field](value.trim()) || undefined;
