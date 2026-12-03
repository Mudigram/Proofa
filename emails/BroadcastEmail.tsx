import * as React from "react";
import { Heading, Text, Section, Button } from "@react-email/components";
import { ProofaLayout } from "./components/ProofaLayout";

interface BroadcastEmailProps {
  title: string;
  message: string;
  actionText?: string;
  actionUrl?: string;
  unsubscribeUrl?: string;
}

export function BroadcastEmail({
  title,
  message,
  actionText,
  actionUrl,
  unsubscribeUrl,
}: BroadcastEmailProps) {
  const paragraphs = message
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <ProofaLayout
      previewText={paragraphs[0]?.slice(0, 120) || title}
      badgeLabel="HQ"
      unsubscribeUrl={unsubscribeUrl}
    >
      <Heading style={headingStyle}>{title}</Heading>

      <Section style={messageWrapStyle}>
        {paragraphs.map((paragraph, idx) => {
          const lines = paragraph.split("\n");
          return (
            <Text key={idx} style={paragraphStyle}>
              {lines.map((line, lineIdx) => (
                <React.Fragment key={lineIdx}>
                  {line}
                  {lineIdx < lines.length - 1 ? <br /> : null}
                </React.Fragment>
              ))}
            </Text>
          );
        })}
      </Section>

      {actionText && actionUrl ? (
        <Section style={ctaWrapStyle}>
          <Button href={actionUrl} style={ctaButtonStyle}>
            {actionText}
          </Button>
        </Section>
      ) : null}
    </ProofaLayout>
  );
}

const headingStyle: React.CSSProperties = {
  fontSize: "22px",
  fontWeight: 900,
  color: "#111111",
  margin: "0 0 16px 0",
  lineHeight: "1.3",
};

const messageWrapStyle: React.CSSProperties = {
  marginBottom: "24px",
};

const paragraphStyle: React.CSSProperties = {
  fontSize: "14px",
  lineHeight: "1.6",
  color: "#374151",
  margin: "0 0 14px 0",
};

const ctaWrapStyle: React.CSSProperties = {
  textAlign: "center",
  marginBottom: "8px",
};

const ctaButtonStyle: React.CSSProperties = {
  backgroundColor: "#e8590c",
  color: "#ffffff",
  padding: "14px 24px",
  fontSize: "14px",
  fontWeight: 800,
  borderRadius: "14px",
  textDecoration: "none",
  display: "inline-block",
};
