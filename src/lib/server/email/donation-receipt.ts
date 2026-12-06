import { campaignPath, money } from "$lib/campaign";

export interface DonationReceipt {
  status: "success";
  amount: number;
  currency: "NGN";
  donorName: string | null;
  isAnonymous: boolean;
  reference: string;
  paidAt: Date;
  channel: "card" | "bank" | "ussd" | "bank_transfer" | "manual_opay" | null;
  campaignTitle: string;
  campaignSlug: string;
}

const origin = "https://www.talkafricang.com";
const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]!,
  );

/** Rendering only. Delivery must be triggered from a confirmed donation on the server. */
export function renderDonationReceipt(
  receipt: DonationReceipt,
  preview = false,
) {
  if (
    receipt.status !== "success" ||
    receipt.currency !== "NGN" ||
    !Number.isSafeInteger(receipt.amount) ||
    receipt.amount < 10000 ||
    !Number.isFinite(receipt.paidAt.getTime()) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(receipt.campaignSlug) ||
    !receipt.reference ||
    !receipt.campaignTitle
  ) {
    throw new Error(
      "A receipt requires a confirmed donation with valid payment details",
    );
  }

  const amount = money(receipt.amount);
  const paidAt = new Intl.DateTimeFormat("en-NG", {
    timeZone: "Africa/Lagos",
    dateStyle: "long",
    timeStyle: "short",
  }).format(receipt.paidAt);
  const channels = {
    card: "Card · Paystack",
    bank: "Bank · Paystack",
    ussd: "USSD · Paystack",
    bank_transfer: "Bank transfer · Paystack",
    manual_opay: "OPay direct transfer",
  };
  const channel = receipt.channel
    ? channels[receipt.channel] || "Confirmed payment"
    : "Confirmed payment";
  const greeting =
    receipt.isAnonymous || !receipt.donorName?.trim()
      ? "Thank you, friend."
      : `Thank you, ${receipt.donorName.trim()}.`;
  const campaignUrl = `${origin}${campaignPath(receipt.campaignSlug)}`;
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(`I supported ${receipt.campaignTitle} with TalkAfrica. Help young Nigerian creators tell their stories: ${campaignUrl}`)}`;
  const privacy = receipt.isAnonymous
    ? "Your name and donation amount stay private on the public supporter wall."
    : "Your donation amount stays private on the public supporter wall.";
  const detail = (label: string, value: string) => `<tr>
    <td width="30%" valign="top" style="padding:14px 12px 14px 0;border-bottom:1px solid #deddd7;font-size:12px;line-height:20px;color:#65635d;">${escape(label)}</td>
    <td width="70%" valign="top" style="padding:14px 0;border-bottom:1px solid #deddd7;font-size:13px;line-height:20px;color:#171713;overflow-wrap:anywhere;word-break:break-word;">${escape(value)}</td>
  </tr>`;

  const subject = "Thank you for backing a story | TalkAfrica";
  const text = `${preview ? "DESIGN PREVIEW — SAMPLE DATA\n\n" : ""}${greeting}

You backed a story.
Your gift helps young Nigerian creators access tripods and lapel microphones to bring their ideas and stories to life.

DONATION RECEIPT
Amount: ${amount}
Campaign: ${receipt.campaignTitle}
Paid: ${paidAt} (Lagos time)
Payment: ${channel}
Reference: ${receipt.reference}

${privacy}

Visit the campaign: ${campaignUrl}
Share on WhatsApp: ${shareUrl}

Made in Naija. Heard everywhere.
TalkAfrica · ${origin}

This is a payment acknowledgement. Keep it for your records.`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${escape(subject)}</title>
  <style>
    body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
    table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}
    table{border-collapse:collapse}
    a:focus-visible{outline:3px solid #ad6000;outline-offset:4px}
    @media only screen and (max-width:480px){
      .outer{padding:0!important}.inset{padding-left:24px!important;padding-right:24px!important}
      .headline{font-size:46px!important;line-height:44px!important}.amount{font-size:38px!important}
      .brand{font-size:24px!important}.tagline{font-size:25px!important}
    }
  </style>
</head>
<body style="margin:0;padding:0;width:100%;background-color:#eeede8;font-family:Arial,Helvetica,sans-serif;color:#171713;">
  <div style="display:none;font-size:1px;line-height:1px;color:#eeede8;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">Your gift. Their next chapter. Thank you for supporting ${escape(receipt.campaignTitle)}.</div>
  <table role="presentation" width="100%" style="background-color:#eeede8;">
    <tr><td class="outer" align="center" style="padding:32px 12px;">
      <!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
      <table role="presentation" width="100%" style="max-width:600px;margin:0 auto;background-color:#fffdf7;table-layout:fixed;">
        ${preview ? '<tr><td align="center" style="padding:12px 20px;background-color:#171713;color:#fffdf7;font-size:10px;font-weight:700;letter-spacing:1.5px;line-height:16px;">DESIGN PREVIEW · SAMPLE DATA · NO EMAIL SENT</td></tr>' : ""}
        <tr><td class="inset" style="padding:28px 36px;background-color:#ff9d0a;">
          <table role="presentation" width="100%"><tr>
            <td class="brand" style="font-size:29px;line-height:34px;font-weight:900;letter-spacing:-1.3px;color:#171713;">TalkAfrica<span style="color:#fffdf7;">.</span></td>
            <td align="right" style="font-size:10px;line-height:15px;font-weight:700;letter-spacing:1.6px;color:#171713;">OUR STORIES.<br>OUR FUTURE.</td>
          </tr></table>
        </td></tr>
        <tr><td class="inset" style="padding:0 36px 36px;background-color:#ff9d0a;">
          <table role="presentation" width="100%"><tr><td style="padding-top:24px;border-top:1px solid #9e6008;">
            <p style="margin:0 0 22px;font-size:10px;line-height:17px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;">${escape(receipt.campaignTitle)}</p>
            <h1 class="headline" style="margin:0;font-size:62px;line-height:58px;letter-spacing:-3px;font-weight:900;">You backed<br>a story.</h1>
            <p style="margin:24px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:23px;line-height:30px;font-style:italic;">Na our stories. Na our future.</p>
          </td></tr></table>
        </td></tr>
        <tr><td style="height:8px;line-height:8px;font-size:0;background-color:#171713;">&nbsp;</td></tr>
        <tr><td class="inset" style="padding:32px 36px 0;">
          <p style="margin:0 0 12px;font-size:18px;line-height:26px;font-weight:700;">${escape(greeting)}</p>
          <p style="margin:0;font-size:15px;line-height:25px;color:#514e45;">Big ideas. Real voices. Your gift helps young Nigerian creators get the gear to bring their stories to life.</p>
        </td></tr>
        <tr><td class="inset" style="padding:30px 36px 0;">
          <table role="presentation" width="100%" style="table-layout:fixed;">
            <tr><td style="padding:22px 0 20px;border-top:2px solid #171713;border-bottom:1px solid #deddd7;">
              <p style="margin:0 0 10px;font-size:10px;font-weight:700;line-height:16px;letter-spacing:1.6px;">YOUR DONATION · RECEIVED WITH THANKS</p>
              <p class="amount" style="margin:0;font-size:48px;font-weight:900;line-height:1.2;letter-spacing:-2px;overflow-wrap:anywhere;">${escape(amount)}</p>
            </td></tr>
          </table>
          <table role="presentation" width="100%" style="table-layout:fixed;">
            ${detail("Campaign", receipt.campaignTitle)}
            ${detail("Date", `${paidAt} (Lagos time)`)}
            ${detail("Payment", channel)}
            ${detail("Reference", receipt.reference)}
          </table>
          <p style="margin:16px 0 0;font-size:12px;line-height:20px;color:#65635d;">${escape(privacy)}</p>
        </td></tr>
        <tr><td class="inset" style="padding:28px 36px;">
          <table role="presentation" width="100%"><tr><td style="padding:24px;background-color:#171713;color:#fffdf7;">
            <p style="margin:0 0 12px;font-size:10px;line-height:16px;letter-spacing:1.5px;font-weight:700;color:#ffce42;">THE GEAR. THE POSSIBILITY.</p>
            <p style="margin:0 0 12px;font-size:24px;line-height:28px;font-weight:900;letter-spacing:-.6px;">A steady shot.<br>A clearer voice.</p>
            <p style="margin:0;font-size:13px;line-height:22px;color:#e2e0d8;">Tripods &amp; lapel microphones.<br>Simple tools. More stories told.</p>
          </td></tr></table>
        </td></tr>
        <tr><td class="inset" style="padding:0 36px 32px;">
          <p style="margin:0 0 18px;font-size:15px;line-height:24px;">Know someone who believes in the next generation? Bring them into the story.</p>
          <table role="presentation"><tr><td align="center" bgcolor="#ff9d0a" style="border:1px solid #171713;mso-padding-alt:16px 22px;">
            <a href="${escape(shareUrl)}" style="display:inline-block;padding:16px 22px;font-size:14px;line-height:20px;font-weight:700;color:#171713;text-decoration:none;">Share the campaign</a>
          </td></tr></table>
          <p style="margin:18px 0 0;font-size:13px;line-height:22px;"><a href="${escape(campaignUrl)}" style="color:#171713;text-decoration:underline;">Visit the campaign</a></p>
        </td></tr>
        <tr><td class="inset" style="padding:26px 36px;background-color:#ffce42;border-top:2px solid #171713;">
          <p class="tagline" style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:29px;line-height:35px;font-style:italic;">Made in Naija.<br><strong>Heard everywhere.</strong></p>
        </td></tr>
        <tr><td class="inset" style="padding:24px 36px;background-color:#171713;color:#e2e0d8;">
          <p style="margin:0 0 12px;font-size:12px;line-height:20px;">With love,<br><strong style="color:#fffdf7;">The TalkAfrica community</strong></p>
          <p style="margin:0 0 12px;font-size:11px;line-height:19px;">This is a payment acknowledgement. Keep it for your records.</p>
          <a href="${origin}" style="font-size:11px;line-height:19px;color:#ffce42;text-decoration:underline;">talkafricang.com</a>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
  return { subject, text, html };
}
