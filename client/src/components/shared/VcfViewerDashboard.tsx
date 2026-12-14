"use client";

import { useState } from "react";
import ViewerShell from "./ViewerShell";
import { 
  MdTableView, 
  MdGroupOff, 
  MdPerson, 
  MdCall, 
  MdContentCopy, 
  MdCheck, 
  MdMail, 
  MdClose, 
  MdLocationOn 
} from "react-icons/md";

interface Telephone {
  value: string;
  types: string[];
}

interface Email {
  value: string;
  types: string[];
}

interface Contact {
  fullName: string;
  title: string;
  organization: string;
  telephones: Telephone[];
  emails: Email[];
  photo: string;
  addresses: string[];
  notes: string[];
}

interface VcfViewerDashboardProps {
  contacts: Contact[];
  filename: string;
  filesize: number;
  fileObject: File | null;
  onBack: () => void;
  viewingSample?: boolean;
}

export default function VcfViewerDashboard({
  contacts,
  filename,
  filesize,
  fileObject,
  onBack,
  viewingSample = false,
}: VcfViewerDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent modal trigger
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 1500);
  };

  // Filter contacts
  const filteredContacts = contacts.filter((c) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    
    return (
      c.fullName.toLowerCase().includes(query) ||
      c.title.toLowerCase().includes(query) ||
      c.organization.toLowerCase().includes(query) ||
      c.telephones.some((t) => t.value.toLowerCase().includes(query)) ||
      c.emails.some((em) => em.value.toLowerCase().includes(query))
    );
  });

  const handleExportCSV = () => {
    const headers = ["Name", "Phone", "Email", "Organization", "Title"];
    
    const escapeCSVField = (val: string) => {
      if (!val) return "";
      const s = String(val);
      if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const rows = contacts.map((c) => {
      const name = c.fullName;
      const phone = c.telephones.map((t) => t.value).join("; ");
      const email = c.emails.map((e) => e.value).join("; ");
      const org = c.organization;
      const title = c.title;

      return [
        escapeCSVField(name),
        escapeCSVField(phone),
        escapeCSVField(email),
        escapeCSVField(org),
        escapeCSVField(title),
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "exported_contacts.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <ViewerShell
      filename={filename}
      filesize={filesize}
      fileObject={fileObject}
      onBack={onBack}
      viewingSample={viewingSample}
      sidebarTitle="VCF Viewer"
      statsText={`${contacts.length} Contacts`}
      searchPlaceholder="Search contacts..."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      exportLabel="Export CSV"
      onExport={handleExportCSV}
      exportIcon={<MdTableView className="text-base" />}
    >
      {filteredContacts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-surface-container-low rounded-xl border border-outline-variant/30 min-h-[300px]">
          <MdGroupOff className="text-5xl text-on-surface-variant/40 mb-4 select-none" />
          <div className="text-lg font-bold text-on-surface mb-1">
            No contacts found
          </div>
          <p className="text-sm text-on-surface-variant">
            {searchQuery ? `No matches found for "${searchQuery}"` : "This VCF file appears to be empty."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
          {filteredContacts.map((contact, idx) => (
            <div
              key={idx}
              onClick={() => setSelectedContact(contact)}
              className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-4 hover:border-primary/50 hover:shadow-[0_4px_12px_rgba(0,0,0,0.03)] transition-all cursor-pointer flex flex-col relative group overflow-hidden"
            >
              {/* Card Header (Avatar + Name) */}
              <div className="flex items-start gap-4 mb-4">
                <div className="flex-none w-12 h-12 rounded-full overflow-hidden bg-primary/10 border border-primary/20 flex items-center justify-center select-none">
                  {contact.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={contact.photo}
                      alt={contact.fullName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // fallback if base64 photo is corrupted
                        (e.target as HTMLImageElement).src = "";
                        (e.target as HTMLImageElement).className = "hidden";
                      }}
                    />
                  ) : null}
                  <MdPerson className="text-primary text-2xl select-none group-photo-fallback" />
                </div>
                
                <div className="min-w-0">
                  <h3 className="font-bold text-on-surface text-base truncate group-hover:text-primary transition-colors leading-tight">
                    {contact.fullName}
                  </h3>
                  {contact.title && (
                    <p className="text-xs text-on-surface-variant font-medium truncate mt-0.5">
                      {contact.title}
                    </p>
                  )}
                  {contact.organization && (
                    <p className="text-xs text-on-surface-variant/80 truncate">
                      {contact.organization}
                    </p>
                  )}
                </div>
              </div>

              {/* Card Body (Tels & Emails) */}
              <div className="space-y-3 mt-auto pt-3 border-t border-outline-variant/20 flex-grow">
                {/* Telephones */}
                {contact.telephones.slice(0, 2).map((tel, tIdx) => (
                  <div key={tIdx} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MdCall className="text-on-surface-variant/70 text-sm select-none" />
                      <span className="text-on-surface truncate font-mono">
                        {tel.value}
                      </span>
                      {tel.types && tel.types.slice(0, 1).map((type, typeIdx) => (
                        <span key={typeIdx} className="px-1.5 py-0.2 bg-surface-container-highest text-on-surface-variant font-label-mono text-[9px] uppercase rounded">
                          {type}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={(e) => handleCopy(tel.value, e)}
                      title="Copy to clipboard"
                      className="text-on-surface-variant hover:text-primary p-1 rounded hover:bg-surface-container transition-all cursor-pointer border-0 bg-transparent flex"
                    >
                      {copiedText === tel.value ? (
                        <MdCheck className="text-sm select-none" />
                      ) : (
                        <MdContentCopy className="text-sm select-none" />
                      )}
                    </button>
                  </div>
                ))}

                {/* Emails */}
                {contact.emails.slice(0, 2).map((email, emIdx) => (
                  <div key={emIdx} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MdMail className="text-on-surface-variant/70 text-sm select-none" />
                      <span className="text-on-surface truncate font-mono">
                        {email.value}
                      </span>
                      {email.types && email.types.slice(0, 1).map((type, typeIdx) => (
                        <span key={typeIdx} className="px-1.5 py-0.2 bg-surface-container-highest text-on-surface-variant font-label-mono text-[9px] uppercase rounded">
                          {type}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={(e) => handleCopy(email.value, e)}
                      title="Copy to clipboard"
                      className="text-on-surface-variant hover:text-primary p-1 rounded hover:bg-surface-container transition-all cursor-pointer border-0 bg-transparent flex"
                    >
                      {copiedText === email.value ? (
                        <MdCheck className="text-sm select-none" />
                      ) : (
                        <MdContentCopy className="text-sm select-none" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expanded Contact Details Modal */}
      {selectedContact && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container border border-outline-variant/40 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative animate-scale-in">
            {/* Modal Header */}
            <div className="p-6 pb-4 flex items-start gap-4 border-b border-outline-variant/30">
              <div className="flex-none w-16 h-16 rounded-full overflow-hidden bg-primary/10 border border-primary/20 flex items-center justify-center select-none">
                {selectedContact.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedContact.photo}
                    alt={selectedContact.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <MdPerson className="text-primary text-3xl select-none" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-on-surface leading-tight">
                  {selectedContact.fullName}
                </h2>
                {selectedContact.title && (
                  <p className="text-sm font-semibold text-primary mt-0.5">
                    {selectedContact.title}
                  </p>
                )}
                {selectedContact.organization && (
                  <p className="text-sm text-on-surface-variant">
                    {selectedContact.organization}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedContact(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container-high transition-colors cursor-pointer border-0 bg-transparent flex"
              >
                <MdClose className="text-xl select-none" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {/* Telephones */}
              {selectedContact.telephones.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                    Phone Numbers
                  </div>
                  <div className="space-y-2">
                    {selectedContact.telephones.map((tel, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-surface-container-low border border-outline-variant/20 rounded-lg">
                        <div className="flex items-center gap-3">
                          <MdCall className="text-primary text-lg select-none" />
                          <span className="text-sm font-semibold text-on-surface font-mono">
                            {tel.value}
                          </span>
                          <div className="flex gap-1">
                            {tel.types.map((type, typeIdx) => (
                              <span key={typeIdx} className="px-1.5 py-0.5 bg-surface-container-high text-on-surface-variant text-[10px] font-label-mono uppercase rounded">
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={(e) => handleCopy(tel.value, e)}
                          className="text-on-surface-variant hover:text-primary p-1.5 rounded hover:bg-surface-container-high transition-colors cursor-pointer border-0 bg-transparent flex"
                        >
                          {copiedText === tel.value ? (
                            <MdCheck className="text-sm select-none" />
                          ) : (
                            <MdContentCopy className="text-sm select-none" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Emails */}
              {selectedContact.emails.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                    Email Addresses
                  </div>
                  <div className="space-y-2">
                    {selectedContact.emails.map((email, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-surface-container-low border border-outline-variant/20 rounded-lg">
                        <div className="flex items-center gap-3">
                          <MdMail className="text-primary text-lg select-none" />
                          <span className="text-sm font-semibold text-on-surface font-mono">
                            {email.value}
                          </span>
                          <div className="flex gap-1">
                            {email.types.map((type, typeIdx) => (
                              <span key={typeIdx} className="px-1.5 py-0.5 bg-surface-container-high text-on-surface-variant text-[10px] font-label-mono uppercase rounded">
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={(e) => handleCopy(email.value, e)}
                          className="text-on-surface-variant hover:text-primary p-1.5 rounded hover:bg-surface-container-high transition-colors cursor-pointer border-0 bg-transparent flex"
                        >
                          {copiedText === email.value ? (
                            <MdCheck className="text-sm select-none" />
                          ) : (
                            <MdContentCopy className="text-sm select-none" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Addresses */}
              {selectedContact.addresses.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                    Addresses
                  </div>
                  <div className="space-y-2">
                    {selectedContact.addresses.map((adr, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 bg-surface-container-low border border-outline-variant/20 rounded-lg text-sm text-on-surface">
                        <MdLocationOn className="text-primary text-lg select-none mt-0.5" />
                        <span className="leading-relaxed font-semibold">{adr}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedContact.notes.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-on-surface-variant uppercase tracking-wider font-label-mono">
                    Notes
                  </div>
                  <div className="space-y-2">
                    {selectedContact.notes.map((note, idx) => (
                      <div key={idx} className="p-3 bg-surface-container-low border border-outline-variant/20 rounded-lg text-sm text-on-surface-variant whitespace-pre-wrap leading-relaxed">
                        {note}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ViewerShell>
  );
}
