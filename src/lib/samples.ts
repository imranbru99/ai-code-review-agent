export function billingWebhookSource() {
  const steps = Array.from({ length: 28 }, (_, index) => `  audit.push("step ${index}");`);
  return `import type { NextRequest } from "next/server";

const stripeSecret = "sk_live_demo_not_a_real_key_123456";
const awsKey = "AKIADEMO0000EXAMPLE1";

type Payload = any;

export async function handleBillingWebhook(req: NextRequest) {
  const body = await req.json();
  console.log("billing payload", body);
  const customer = body.customers.find((c: any) => c.id === body.customerId);
  const planName = customer.plan.name;

  try {
    await charge(customer);
  } catch (error) {
  }

  // TODO: send the receipt email after the ledger write succeeds
  return planName;
}

function charge(customer: any) {
  return customer.plan.amount;
}

export function settleInvoice(input: any) {
  const audit: string[] = [];
${steps.join("\n")}
  console.log(audit.length);
  return audit.join("\\n");
}
`;
}

export const pythonQuietSource = `db_password = "HarborDesk-Demo-Secret"

def load_user(users, user_id):
    # TODO: replace this linear scan before the quarter close
    match = None
    for user in users:
        if user["id"] == user_id:
            match = user
    return match["email"]

def save_quiet(db, row):
    try:
        db.write(row)
    except Exception:
        pass
`;

export function goExportSource() {
  const steps = Array.from({ length: 32 }, (_, index) => `\tout += "row ${index}\\n"`);
  return `package billing

const apiToken = "ghp_demoNotARealToken1234567890"

// TODO: paginate before this export leaves the desk

func BuildExport(rows []string) string {
\tout := ""
${steps.join("\n")}
\treturn out
}
`;
}

export const localizeSnippet = `export function labelFor(plan: any) {
  console.log(plan);
  // TODO: localize plan names before the EU launch
  return plan.name;
}
`;
