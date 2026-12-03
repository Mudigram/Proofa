import * as React from "react";
import { Heading, Text, Section, Button } from "@react-email/components";
import { ProofaLayout } from "./components/ProofaLayout";

interface UpgradeEmailProps {
  businessName?: string;
  plan: string;
  amount: string;
  currency: string;
  unsubscribeUrl?: string;
}

export function UpgradeEmail({
  businessName,
  plan,
  amount,
  currency,
  unsubscribeUrl,
}: UpgradeEmailProps) {
  const planName = plan.toUpperCase();

  return (
    <ProofaLayout
      previewText={`Your Proofa ${planName} plan is now active.`}
      badgeLabel={`${planName} ACTIVE`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <Heading style={headingStyle}>Subscription Confirmed 🎉</Heading>

      <Text style={paragraphStyle}>
        Congratulations!{" "}
        <strong>{businessName || "Your business"}</strong> now has full access
        to <strong>Proofa {planName}</strong> ({currency} {amount}).
      </Text>

      <Section style={boxStyle}>
        <Text style={boxTitleStyle}>What&apos;s Included in Your Plan:</Text>
        <Text style={listStyle}>
          ✓ Proofa Watermark Removed from all receipts and invoices
          <br />
          ✓ Custom Brand Logo upload enabled
          <br />
          ✓ Custom Brand Colors applied to all templates
          <br />
          ✓ HD (2×) WhatsApp export enabled
          <br />✓ Bank Vault with multi-account storage
        </Text>
      </Section>

      <Section style={ctaWrapStyle}>
        <Button href="https://www.proofa.ng/receipt" style={ctaButtonStyle}>
          Launch Proofa Now →
        </Button>
      </Section>
    </ProofaLayout>
  );
}

const headingStyle: React.CSSProperties = {
  fontSize: "24px",
  fontWeight: 900,
  color: "#111111",
  margin: "0 0 16px 0",
};

const paragraphStyle: React.CSSProperties = {
  fontSize: "15px",
  lineHeight: "1.6",
  color: "#4b5563",
  margin: "0 0 20px 0",
};

const boxStyle: React.CSSProperties = {
  backgroundColor: "#f9fafb",
  border: "1px solid #e5e7eb",
  borderRadius: "16px",
  padding: "20px",
  marginBottom: "24px",
};

const boxTitleStyle: React.CSSProperties = {
  fontSize: "13px",
  fontWeight: 800,
  color: "#111111",
  margin: "0 0 10px 0",
};

const listStyle: React.CSSProperties = {
  fontSize: "13px",
  color: "#4b5563",
  lineHeight: "1.7",
  margin: 0,
};

const ctaWrapStyle: React.CSSProperties = {
  textAlign: "center",
};

const ctaButtonStyle: React.CSSProperties = {
  backgroundColor: "#111111",
  color: "#ffffff",
  padding: "16px 28px",
  fontSize: "14px",
  fontWeight: 800,
  borderRadius: "16px",
  textDecoration: "none",
  display: "inline-block",
};
