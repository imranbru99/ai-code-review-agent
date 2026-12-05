"use server";

import { writeAudit } from "@/lib/audit";
import { field } from "@/lib/form";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { done } from "@/lib/redirects";

function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function sendContact(formData: FormData) {
  if (field(formData, "companyWebsite")) {
    done("/contact", "Message received. We reply to the address you entered.");
  }
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const subject = field(formData, "subject");
  const message = field(formData, "message");
  if (name.length < 2 || !emailOk(email) || subject.length < 3 || message.length < 20) {
    done("/contact", "Enter your name, a real email, a subject, and a message of at least 20 characters.");
  }
  const row = await prisma.contactMessage.create({
    data: { name, email, subject, message: message.slice(0, 5000) },
  });
  const session = await getSession();
  await writeAudit({
    userId: session?.sub,
    action: "contact.create",
    entity: "ContactMessage",
    entityId: row.id,
    meta: subject,
  });
  done("/contact", "Message received. We reply to the address you entered.", ["/admin/contacts"]);
}
