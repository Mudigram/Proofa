import * as React from "react";
import { Heading, Text, Section, Button } from "@react-email/components";
import { ProofaLayout } from "./components/ProofaLayout";

interface WelcomeEmailProps {
  businessName?: string;
  unsubscribeUrl?: string;
}

export function WelcomeEmail({
  businessName,
  unsubscribeUrl,
}: WelcomeEmailProps) {
  const name = businessName || "Fellow Seller";

  return (
    <ProofaLayout
      previewText="Create your first branded receipt or invoice for WhatsApp in under 60 seconds."
      badgeLabel="HQ"
      unsubscribeUrl={unsubscribeUrl}
    >
      <Heading style={headingStyle}>{`Welcome to Proofa, ${name}! 👋`}</Heading>

      <Text style={paragraphStyle}>
        Every receipt or invoice you send is a first impression. Proofa makes
        sure your business looks like an established, trusted brand from day
        one.
      </Text>

      <Section style={bentoStyle}>
        <Text style={bentoLabelStyle}>3 Quick Steps to Get Started</Text>

        <Text style={stepTitleStyle}>1. Save Your Bank Account in Vault 🏦</Text>
        <Text style={stepDescStyle}>
          Never retype your account number again. Your bank details will
          automatically populate on every bill.
        </Text>

        <Text style={stepTitleStyle}>
          2. Issue a Receipt or Invoice in 30 Seconds 🧾
        </Text>
        <Text style={stepDescStyle}>
          Select your template, add items, and preview live on your phone.
        </Text>

        <Text style={stepTitleStyle}>3. Share Directly via WhatsApp 📲</Text>
        <Text style={{ ...stepDescStyle, marginBottom: 0 }}>
          One tap generates an HD image ready to send into your buyer&apos;s
          WhatsApp chat.
        </Text>
      </Section>

      <Section style={ctaWrapStyle}>
        <Button href="https://www.proofa.ng/receipt" style={ctaButtonStyle}>
          Create Your First Receipt →
        </Button>
      </Section>

      <Text style={noteStyle}>
        Have questions or need help setting up your brand logo? Just reply
        directly to this email—our founders read and respond to every note.
      </Text>
    </ProofaLayout>
  );
}

const headingStyle: React.CSSProperties = {
  fontSize: "24px",
  fontWeight: 900,
  color: "#111111",
  margin: "0 0 16px 0",
  letterSpacing: "-0.5px",
  lineHeight: "1.25",
};

const paragraphStyle: React.CSSProperties = {
  fontSize: "15px",
  lineHeight: "1.6",
  color: "#4b5563",
  margin: "0 0 24px 0",
};

const bentoStyle: React.CSSProperties = {
  backgroundColor: "#f9fafb",
  border: "1px solid #e5e7eb",
  borderRadius: "18px",
  padding: "20px",
  marginBottom: "28px",
};

const bentoLabelStyle: React.CSSProperties = {
  fontSize: "11px",
  fontWeight: 800,
  color: "#6b7280",
  textTransform: "uppercase",
  letterSpacing: "1px",
  margin: "0 0 14px 0",
};

const stepTitleStyle: React.CSSProperties = {
  fontSize: "14px",
  fontWeight: 700,
  color: "#111111",
  margin: "0 0 2px 0",
};

const stepDescStyle: React.CSSProperties = {
  fontSize: "13px",
  color: "#6b7280",
  lineHeight: "1.4",
  margin: "0 0 16px 0",
};

const ctaWrapStyle: React.CSSProperties = {
  textAlign: "center",
  marginBottom: "24px",
};

const ctaButtonStyle: React.CSSProperties = {
  backgroundColor: "#e8590c",
  color: "#ffffff",
  padding: "16px 28px",
  fontSize: "14px",
  fontWeight: 800,
  borderRadius: "16px",
  textDecoration: "none",
  display: "inline-block",
};

const noteStyle: React.CSSProperties = {
  fontSize: "14px",
  lineHeight: "1.5",
  color: "#6b7280",
  margin: 0,
};
