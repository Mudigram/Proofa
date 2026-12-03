import * as React from "react";
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Text,
  Link,
  Hr,
} from "@react-email/components";

interface ProofaLayoutProps {
  previewText: string;
  badgeLabel?: string;
  unsubscribeUrl?: string;
  children: React.ReactNode;
}

export function ProofaLayout({
  previewText,
  badgeLabel = "HQ",
  unsubscribeUrl,
  children,
}: ProofaLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={bodyStyle}>
        <Container style={outerContainerStyle}>
          <Section style={cardStyle}>
            {/* Top Proofa Orange Accent Bar */}
            <div style={topBarStyle} />

            {/* Header / Brand Pill */}
            <Section style={headerStyle}>
              <div style={brandBadgeStyle}>
                <span style={brandNameStyle}>PROOFA</span>
                <span style={brandTagStyle}>{badgeLabel}</span>
              </div>
            </Section>

            {/* Email Content */}
            <Section style={contentStyle}>{children}</Section>

            {/* Footer with Unsubscribe */}
            <Section style={footerStyle}>
              <Hr style={footerDividerStyle} />
              <Text style={footerTextStyle}>
                Proofa HQ · The instant receipt &amp; invoice generator for modern sellers
              </Text>
              <Text style={footerLinksStyle}>
                <Link href="https://www.proofa.ng" style={footerLinkStyle}>
                  www.proofa.ng
                </Link>
                {" · "}
                Lagos, Nigeria
                {unsubscribeUrl ? (
                  <>
                    {" · "}
                    <Link href={unsubscribeUrl} style={unsubscribeLinkStyle}>
                      Unsubscribe
                    </Link>
                  </>
                ) : null}
              </Text>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle: React.CSSProperties = {
  margin: 0,
  padding: "32px 16px",
  backgroundColor: "#fafafa",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  color: "#111111",
};

const outerContainerStyle: React.CSSProperties = {
  maxWidth: "560px",
  margin: "0 auto",
};

const cardStyle: React.CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: "24px",
  border: "1px solid #eaeaea",
  overflow: "hidden",
};

const topBarStyle: React.CSSProperties = {
  height: "6px",
  backgroundColor: "#e8590c",
  width: "100%",
};

const headerStyle: React.CSSProperties = {
  padding: "32px 36px 16px 36px",
};

const brandBadgeStyle: React.CSSProperties = {
  display: "inline-block",
  backgroundColor: "#fff4ed",
  border: "1px solid #fed7aa",
  borderRadius: "14px",
  padding: "8px 16px",
};

const brandNameStyle: React.CSSProperties = {
  fontSize: "16px",
  fontWeight: 900,
  color: "#e8590c",
  letterSpacing: "-0.5px",
};

const brandTagStyle: React.CSSProperties = {
  fontSize: "11px",
  fontWeight: 700,
  color: "#9a3412",
  marginLeft: "6px",
  textTransform: "uppercase",
  letterSpacing: "1px",
};

const contentStyle: React.CSSProperties = {
  padding: "0 36px 28px 36px",
};

const footerStyle: React.CSSProperties = {
  padding: "0 36px 24px 36px",
  backgroundColor: "#fafafa",
  textAlign: "center",
};

const footerDividerStyle: React.CSSProperties = {
  borderColor: "#f3f4f6",
  margin: "0 0 20px 0",
};

const footerTextStyle: React.CSSProperties = {
  fontSize: "11px",
  fontWeight: 600,
  color: "#9ca3af",
  margin: "0 0 6px 0",
};

const footerLinksStyle: React.CSSProperties = {
  fontSize: "11px",
  color: "#9ca3af",
  margin: 0,
};

const footerLinkStyle: React.CSSProperties = {
  color: "#9ca3af",
  textDecoration: "underline",
};

const unsubscribeLinkStyle: React.CSSProperties = {
  color: "#71717a",
  textDecoration: "underline",
  fontWeight: 600,
};
