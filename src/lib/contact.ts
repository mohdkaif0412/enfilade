import { studio } from "@/content/site";
export const whatsappLink = (text = `Hello ${studio.name}, I would like to book a consultation.`) =>
  `https://wa.me/${studio.whatsapp}?text=${encodeURIComponent(text)}`;
