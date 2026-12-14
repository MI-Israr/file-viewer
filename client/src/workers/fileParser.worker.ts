import PostalMime from "postal-mime";
import MsgReader from "@kenjiuno/msgreader";

// Add listener
addEventListener("message", async (e) => {
  const { file, format, action, index, startByte, endByte } = e.data;

  try {
    if (action === "parseSingleMboxMessage") {
      // Lazy parsing of a single MBOX message sliced from the file
      const slice = file.slice(startByte, endByte);
      const arrayBuffer = await slice.arrayBuffer();
      const text = new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer));
      
      // Clean MBOX "From " line prefix if present at the very beginning
      const emlContent = text.startsWith("From ") ? text.substring(text.indexOf("\n") + 1) : text;
      
      const parser = new PostalMime();
      const email = await parser.parse(emlContent);
      
      postMessage({
        status: "ready",
        data: formatEmailResult(email),
        index
      });
      return;
    }

    if (format === "VCF") {
      postMessage({ phase: "reading", percent: 10 });
      const text = await file.text();
      postMessage({ phase: "parsing", percent: 50 });
      const contacts = parseVCF(text);
      postMessage({ phase: "parsing", percent: 100 });
      postMessage({ status: "ready", data: contacts });
    } 
    else if (format === "EML") {
      postMessage({ phase: "reading", percent: 20 });
      const arrayBuffer = await file.arrayBuffer();
      postMessage({ phase: "parsing", percent: 60 });
      const parser = new PostalMime();
      const email = await parser.parse(new Uint8Array(arrayBuffer));
      postMessage({ phase: "parsing", percent: 100 });
      postMessage({ status: "ready", data: formatEmailResult(email) });
    } 
    else if (format === "MSG") {
      postMessage({ phase: "reading", percent: 20 });
      const arrayBuffer = await file.arrayBuffer();
      postMessage({ phase: "parsing", percent: 60 });
      const reader = new MsgReader(arrayBuffer);
      const info = reader.getFileData();
      postMessage({ phase: "parsing", percent: 90 });
      const formatted = formatMsgResult(reader, info);
      postMessage({ phase: "parsing", percent: 100 });
      postMessage({ status: "ready", data: formatted });
    } 
    else if (format === "MBOX") {
      await indexMBOX(file);
    } 
    else {
      postMessage({ status: "error", reason: "Unsupported file format." });
    }
  } catch (error: any) {
    postMessage({ status: "error", reason: error.message || "An error occurred while parsing." });
  }
});

/* ==================================================================
   1. VCF Parser (RFC 6350 Line Unfolding & Quoted Printable Decoder)
   ================================================================== */
function parseVCF(text: string): any[] {
  // Step 1: Unfold lines
  // Continuation lines start with space or horizontal tab
  const unfoldedText = text.replace(/\r?\n[ \t]/g, "");
  
  // Step 2: Split into VCARD blocks
  const cards = unfoldedText.split(/BEGIN:VCARD/i);
  const contacts: any[] = [];

  for (const card of cards) {
    if (!card.toUpperCase().includes("END:VCARD")) continue;
    
    const lines = card.split(/\r?\n/);
    const contact: any = {
      fullName: "",
      title: "",
      organization: "",
      telephones: [],
      emails: [],
      photo: "",
      addresses: [],
      notes: []
    };

    for (const line of lines) {
      const colonIdx = line.indexOf(":");
      if (colonIdx <= 0) continue;

      const keyPart = line.substring(0, colonIdx);
      let valuePart = line.substring(colonIdx + 1).trim();

      // Split key and parameters
      const params = keyPart.split(";");
      const name = params[0].toUpperCase();
      const paramMap: Record<string, string[]> = {};

      for (let i = 1; i < params.length; i++) {
        const eqIdx = params[i].indexOf("=");
        if (eqIdx > 0) {
          const pName = params[i].substring(0, eqIdx).toUpperCase();
          const pVal = params[i].substring(eqIdx + 1).replace(/"/g, "").split(",");
          paramMap[pName] = pVal;
        } else {
          paramMap[params[i].toUpperCase()] = ["TRUE"];
        }
      }

      // Decode Quoted-Printable values
      if (paramMap["ENCODING"] && paramMap["ENCODING"].includes("QUOTED-PRINTABLE")) {
        valuePart = decodeQuotedPrintable(valuePart);
      }

      // Populate details
      if (name === "FN") {
        contact.fullName = valuePart;
      } else if (name === "TITLE") {
        contact.title = valuePart;
      } else if (name === "ORG") {
        contact.organization = valuePart.replace(/;/g, " - ");
      } else if (name === "TEL") {
        const types = paramMap["TYPE"] || ["voice"];
        contact.telephones.push({ value: valuePart, types });
      } else if (name === "EMAIL") {
        const types = paramMap["TYPE"] || ["internet"];
        contact.emails.push({ value: valuePart, types });
      } else if (name === "NOTE") {
        contact.notes.push(valuePart.replace(/\\n/g, "\n"));
      } else if (name === "ADR") {
        // Address has semi-colon separated components
        const parts = valuePart.split(";").filter(Boolean).map(p => p.trim());
        if (parts.length > 0) {
          contact.addresses.push(parts.join(", "));
        }
      } else if (name === "PHOTO") {
        // Construct standard base64 data URL if needed
        if (valuePart.startsWith("data:")) {
          contact.photo = valuePart;
        } else {
          const type = paramMap["TYPE"] ? paramMap["TYPE"][0].toLowerCase() : "jpeg";
          contact.photo = `data:image/${type};base64,${valuePart}`;
        }
      }
    }

    // Default contact name if FN is empty
    if (!contact.fullName) {
      if (contact.emails.length > 0) {
        contact.fullName = contact.emails[0].value;
      } else if (contact.telephones.length > 0) {
        contact.fullName = contact.telephones[0].value;
      } else {
        contact.fullName = "Unnamed Contact";
      }
    }

    contacts.push(contact);
  }

  return contacts;
}

function decodeQuotedPrintable(str: string): string {
  // Replaces soft line breaks
  const temp = str.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  
  for (let i = 0; i < temp.length; i++) {
    if (temp[i] === "=" && i + 2 < temp.length) {
      const hex = temp.substring(i + 1, i + 3);
      if (/^[0-9A-F]{2}$/i.test(hex)) {
        bytes.push(parseInt(hex, 16));
        i += 2;
        continue;
      }
    }
    bytes.push(temp.charCodeAt(i));
  }
  
  try {
    return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
  } catch (e) {
    return temp;
  }
}

/* ==================================================================
   2. EML Parser Format Formatter
   ================================================================== */
function formatEmailResult(email: any): any {
  return {
    from: formatEmailAddress(email.from),
    to: formatEmailAddresses(email.to),
    cc: formatEmailAddresses(email.cc),
    bcc: formatEmailAddresses(email.bcc),
    subject: email.subject || "(No Subject)",
    date: email.date || new Date().toISOString(),
    text: email.text || "",
    html: email.html || "",
    attachments: (email.attachments || []).map((att: any, idx: number) => {
      // Convert buffer content to ArrayBuffer transferable if needed
      const buffer = att.content instanceof Uint8Array ? att.content.buffer : att.content;
      return {
        id: idx.toString(),
        filename: att.filename || `attachment_${idx}`,
        mimeType: att.mimeType || "application/octet-stream",
        size: att.size || (buffer ? buffer.byteLength : 0),
        content: buffer // ArrayBuffer
      };
    })
  };
}

function formatEmailAddress(addr: any): string {
  if (!addr) return "Unknown";
  if (typeof addr === "string") return addr;
  if (addr.name) return `${addr.name} <${addr.address}>`;
  return addr.address || "Unknown";
}

function formatEmailAddresses(addrs: any): string[] {
  if (!addrs) return [];
  if (Array.isArray(addrs)) {
    return addrs.map(formatEmailAddress);
  }
  return [formatEmailAddress(addrs)];
}

/* ==================================================================
   3. MSG Parser Format Formatter
   ================================================================== */
function formatMsgResult(reader: MsgReader, info: any): any {
  const attachments: any[] = [];
  if (info.attachments && info.attachments.length > 0) {
    for (let i = 0; i < info.attachments.length; i++) {
      const att = info.attachments[i];
      const content = reader.getAttachment(att);
      let buffer: ArrayBuffer | null = null;
      
      if (content instanceof Uint8Array) {
        buffer = content.buffer as ArrayBuffer;
      } else if (content && content.content instanceof Uint8Array) {
        buffer = content.content.buffer as ArrayBuffer;
      }
      
      attachments.push({
        id: i.toString(),
        filename: att.fileName || att.name || `attachment_${i}`,
        mimeType: att.mimeType || "application/octet-stream",
        size: buffer ? buffer.byteLength : (att.contentLength || 0),
        content: buffer
      });
    }
  }

  const recipients = info.recipients || [];
  const toList = recipients.filter((r: any) => r.recipType === "to" || !r.recipType).map((r: any) => r.name || r.email);
  const ccList = recipients.filter((r: any) => r.recipType === "cc").map((r: any) => r.name || r.email);
  
  return {
    from: info.senderName ? `${info.senderName} <${info.senderEmail}>` : info.senderEmail || "Unknown",
    to: toList,
    cc: ccList,
    bcc: [],
    subject: info.subject || "(No Subject)",
    date: info.clientSubmitTime || info.headersDate || new Date().toISOString(),
    text: info.body || "",
    html: info.htmlBody || "",
    attachments,
    isMsg: true
  };
}

/* ==================================================================
   4. MBOX Parser (Incremental Chunked Streaming & Indexing)
   ================================================================== */
async function indexMBOX(file: File): Promise<void> {
  const fileSize = file.size;
  const stream = file.stream();
  const reader = stream.getReader();
  const index: any[] = [];

  let position = 0;
  let leftover = new Uint8Array(0);
  let msgStartByte = -1;
  let messageCount = 0;
  
  // Decoding helper
  const decoder = new TextDecoder("utf-8");

  postMessage({ phase: "reading", percent: 0 });

  while (true) {
    const { done, value } = await reader.read();
    
    let chunk = value;
    if (chunk) {
      // Concatenate leftover
      const newChunk = new Uint8Array(leftover.length + chunk.length);
      newChunk.set(leftover);
      newChunk.set(chunk, leftover.length);
      chunk = newChunk;
    } else {
      chunk = leftover;
    }

    if (chunk.length === 0 && done) {
      break;
    }

    // Process chunk buffer
    let i = 0;
    while (i < chunk.length) {
      // Search for boundaries:
      // Case 1: Start of file (index 0)
      if (position === 0 && i === 0) {
        if (chunk[0] === 70 && chunk[1] === 114 && chunk[2] === 111 && chunk[3] === 109 && chunk[4] === 32) { // "From "
          msgStartByte = 0;
        }
      }

      // Case 2: Newline separator
      // Check \nFrom  (bytes: 10, 70, 114, 111, 109, 32)
      // or \r\nFrom  (bytes: 13, 10, 70, 114, 111, 109, 32)
      let foundBoundary = false;
      let boundaryLen = 0;

      if (chunk[i] === 10 && i + 5 < chunk.length) { // \n
        if (chunk[i+1] === 70 && chunk[i+2] === 114 && chunk[i+3] === 111 && chunk[i+4] === 109 && chunk[i+5] === 32) {
          foundBoundary = true;
          boundaryLen = 6;
        }
      } else if (chunk[i] === 13 && i + 6 < chunk.length && chunk[i+1] === 10) { // \r\n
        if (chunk[i+2] === 70 && chunk[i+3] === 114 && chunk[i+4] === 111 && chunk[i+5] === 109 && chunk[i+6] === 32) {
          foundBoundary = true;
          boundaryLen = 7;
        }
      }

      if (foundBoundary) {
        const boundaryByteIndex = position + i;
        if (msgStartByte !== -1) {
          // Finish previous message
          const msgEndByte = boundaryByteIndex;
          const headers = await readMboxHeaders(file, msgStartByte, msgEndByte);
          index.push({
            id: messageCount.toString(),
            startByte: msgStartByte,
            endByte: msgEndByte,
            from: headers.from,
            subject: headers.subject,
            date: headers.date,
            hasAttachments: headers.hasAttachments
          });
          messageCount++;
        }
        msgStartByte = boundaryByteIndex + (boundaryLen === 7 ? 2 : 1); // Point past newline
        i += boundaryLen - 1; // skip ahead
      }

      i++;
    }

    position += chunk.length;
    
    // Save leftover (last 10 bytes to preserve boundary split check)
    const keepLen = Math.min(10, chunk.length);
    leftover = chunk.slice(chunk.length - keepLen);
    position -= keepLen; // rollback position since we re-read leftover

    // Report progress periodically
    const percent = Math.min(99, Math.round((position / fileSize) * 100));
    postMessage({ phase: "parsing", percent });

    if (done) {
      break;
    }
  }

  // Finish last message
  if (msgStartByte !== -1 && file.size > msgStartByte) {
    const headers = await readMboxHeaders(file, msgStartByte, file.size);
    index.push({
      id: messageCount.toString(),
      startByte: msgStartByte,
      endByte: file.size,
      from: headers.from,
      subject: headers.subject,
      date: headers.date,
      hasAttachments: headers.hasAttachments
    });
  }

  postMessage({ phase: "parsing", percent: 100 });
  postMessage({ status: "ready", data: index });
}

// Read only the headers of a message (stops at double newline)
async function readMboxHeaders(file: File, start: number, end: number): Promise<any> {
  // Read a maximum of 8KB for headers
  const maxHeaderSize = Math.min(8192, end - start);
  const slice = file.slice(start, start + maxHeaderSize);
  const arrayBuffer = await slice.arrayBuffer();
  const text = new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer));
  
  // Find double newline boundary
  let headerBlock = text;
  const doubleNewlineIndex = text.search(/\r?\n\r?\n/);
  if (doubleNewlineIndex > 0) {
    headerBlock = text.substring(0, doubleNewlineIndex);
  }

  return parseMboxHeaders(headerBlock);
}

function parseMboxHeaders(headerText: string): any {
  const headers: Record<string, string> = {};
  
  // Unfold headers (unfold CRLF followed by space/tab)
  const lines = headerText.replace(/\r?\n[ \t]/g, " ").split(/\r?\n/);
  
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const name = line.substring(0, colonIdx).trim().toLowerCase();
      const value = line.substring(colonIdx + 1).trim();
      headers[name] = value;
    }
  }

  const decodeHeader = (val: string) => {
    if (!val) return "";
    // Replaces RFC 2047 encoded words: =?UTF-8?B?...?= or =?UTF-8?Q?...?=
    return val.replace(/=\?([^?]+)\?([QB])\?([^?]+)\?=/gi, (match, charset, encoding, text) => {
      try {
        if (encoding.toUpperCase() === "B") {
          const binary = atob(text);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          return new TextDecoder(charset).decode(bytes);
        } else if (encoding.toUpperCase() === "Q") {
          const qText = text.replace(/_/g, " ");
          const bytes: number[] = [];
          for (let i = 0; i < qText.length; i++) {
            if (qText[i] === "=" && i + 2 < qText.length) {
              const hex = qText.substring(i + 1, i + 3);
              bytes.push(parseInt(hex, 16));
              i += 2;
            } else {
              bytes.push(qText.charCodeAt(i));
            }
          }
          return new TextDecoder(charset).decode(new Uint8Array(bytes));
        }
      } catch (e) {
        return val;
      }
      return val;
    });
  };

  const fromRaw = headers["from"] || "Unknown";
  const fromClean = fromRaw.replace(/^From /i, ""); // Clean MBOX From line prefix if present

  const hasAttachments = headerText.toLowerCase().includes("content-disposition: attachment") || 
                         headerText.toLowerCase().includes("multipart/mixed");

  return {
    from: decodeHeader(fromClean),
    subject: decodeHeader(headers["subject"] || "(No Subject)"),
    date: headers["date"] || "",
    hasAttachments
  };
}
