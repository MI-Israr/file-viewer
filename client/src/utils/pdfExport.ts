import { MessageData } from "../components/shared/MessageReader";

const formatDate = (dateStr: string): string => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return dateStr;
  }
};

const formatSize = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

function getPlainTextFromHtml(html: string): string {
  if (typeof window === "undefined") return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  
  // Remove non-content elements
  const scripts = doc.querySelectorAll("script, style, head, iframe, link, meta");
  scripts.forEach(s => s.remove());
  
  // Recursively extract formatted plain text
  const processNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || "";
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const tagName = (node as Element).tagName.toUpperCase();
      let childrenText = "";
      node.childNodes.forEach(child => {
        childrenText += processNode(child);
      });
      
      if (tagName === "BR") {
        return "\n";
      }
      if (["P", "DIV", "TR", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "PRE", "BLOCKQUOTE"].includes(tagName)) {
        return "\n" + childrenText.trim() + "\n";
      }
      return childrenText;
    }
    return "";
  };

  return processNode(doc.body).replace(/\n{3,}/g, "\n\n").trim();
}

export async function exportMessageToPDF(email: MessageData, filename: string = "email_message.pdf") {
  const { jsPDF } = await import("jspdf");
  // Ensure correct file extension
  const saveName = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const margin = 20;
  const contentWidth = 210 - (margin * 2); // 170mm
  const pageHeight = 297;
  const bottomMargin = 20;
  const topMargin = 20;

  let y = topMargin;

  const checkPageBoundary = (lineHeight: number) => {
    if (y + lineHeight > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
    }
  };

  // 1. Subject Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(26, 33, 31); // Dark charcoal
  
  const subjectText = email.subject || "(No Subject)";
  const subjectLines = doc.splitTextToSize(subjectText, contentWidth);
  subjectLines.forEach((line: string) => {
    checkPageBoundary(8);
    doc.text(line, margin, y);
    y += 8;
  });
  y += 4; // spacing

  // 2. Metadata Block
  doc.setFontSize(10);
  
  const addMetaRow = (label: string, value: string) => {
    checkPageBoundary(6);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(80, 80, 80);
    doc.text(label, margin, y);
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(26, 33, 31);
    
    const valLines = doc.splitTextToSize(value, contentWidth - 20);
    valLines.forEach((valLine: string, idx: number) => {
      if (idx > 0) {
        checkPageBoundary(6);
      }
      doc.text(valLine, margin + 20, y);
      if (idx < valLines.length - 1) {
        y += 6;
      }
    });
    y += 6;
  };

  if (email.from) {
    addMetaRow("From:", email.from);
  }
  if (email.date) {
    addMetaRow("Date:", formatDate(email.date));
  }
  if (email.to && email.to.length > 0) {
    addMetaRow("To:", email.to.join(", "));
  }
  if (email.cc && email.cc.length > 0) {
    addMetaRow("Cc:", email.cc.join(", "));
  }

  y += 2;
  checkPageBoundary(2);
  doc.setDrawColor(220, 225, 223);
  doc.setLineWidth(0.5);
  doc.line(margin, y, 210 - margin, y);
  y += 8;

  let bodyText = email.text || "";
  if (!bodyText && email.html) {
    bodyText = getPlainTextFromHtml(email.html);
  }
  if (!bodyText.trim()) {
    bodyText = "(No Message Body)";
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(26, 33, 31);
  const paragraphs = bodyText.split(/\r?\n/);
  paragraphs.forEach((para: string) => {
    if (para.trim() === "") {
      y += 4;
      return;
    }

    const lines = doc.splitTextToSize(para, contentWidth);
    lines.forEach((line: string) => {
      checkPageBoundary(6);
      doc.text(line, margin, y);
      y += 6;
    });
  });

  if (email.attachments && email.attachments.length > 0) {
    y += 8;
    checkPageBoundary(12);
    
    doc.setDrawColor(240, 243, 241);
    doc.setLineWidth(0.3);
    doc.line(margin, y, 210 - margin, y);
    y += 8;

    checkPageBoundary(10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(`Attachments (${email.attachments.length}):`, margin, y);
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(26, 33, 31);

    email.attachments.forEach((att) => {
      checkPageBoundary(6);
      doc.text(`- ${att.filename} (${formatSize(att.size)})`, margin + 4, y);
      y += 6;
    });
  }

  doc.save(saveName);
}
